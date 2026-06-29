import { useEffect, useMemo, useRef, useState } from "react";
import { Stage, Layer, Rect, Line, Circle, Text, Group, Ring } from "react-konva";
import type Konva from "konva";
import {
  usePlannerStore,
  findBedForPoint,
  isInsideBed,
  minDistanceOk,
  type PlantedCrop,
} from "@/store/plannerStore";
import { plantBySlug } from "@/data/plants";
import { relationBetween } from "@/data/companions";
import { phaseAt, phaseLabel, timelineFor } from "@/lib/plannerCalendar";

const CANVAS_BG = "#E8E4DE";
const BED_FILL = "#5C3A1E";
const PATH_FILL = "#B8B3A8";
const SELECTION = "#1B4332";

type Props = {
  width: number;
  height: number;
};

export function PlannerCanvas({ width, height }: Props) {
  const stageRef = useRef<Konva.Stage | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const ghWidth = usePlannerStore((s) => s.width);
  const ghDepth = usePlannerStore((s) => s.depth);
  const beds = usePlannerStore((s) => s.beds);
  const year = usePlannerStore((s) => s.year);
  const crops = usePlannerStore((s) => s.cropsByYear[year] ?? []);
  const zoom = usePlannerStore((s) => s.zoom);
  const setZoom = usePlannerStore((s) => s.setZoom);
  const pan = usePlannerStore((s) => s.pan);
  const setPan = usePlannerStore((s) => s.setPan);
  const snap = usePlannerStore((s) => s.snap);
  const showGrid = usePlannerStore((s) => s.showGrid);
  const showRoof = usePlannerStore((s) => s.showRoof);
  const tool = usePlannerStore((s) => s.tool);
  const selectedIds = usePlannerStore((s) => s.selectedIds);
  const selectOnly = usePlannerStore((s) => s.selectOnly);
  const toggleSelect = usePlannerStore((s) => s.toggleSelect);
  const addPlant = usePlannerStore((s) => s.addPlant);
  const movePlant = usePlannerStore((s) => s.movePlant);
  const removePlants = usePlannerStore((s) => s.removePlants);
  const hoveredSlug = usePlannerStore((s) => s.hoveredSlug);
  const duplicate = usePlannerStore((s) => s.duplicateSelected);
  const undo = usePlannerStore((s) => s.undo);
  const redo = usePlannerStore((s) => s.redo);

  // px per metre at zoom=1.
  const basePxPerM = useMemo(() => {
    const fitX = (width - 80) / ghWidth;
    const fitY = (height - 80) / ghDepth;
    return Math.min(fitX, fitY);
  }, [width, height, ghWidth, ghDepth]);
  const pxPerM = basePxPerM * zoom;

  const originX = 40 + pan.x;
  const originY = 40 + pan.y;

  // dropped-ghost from sidebar drag
  const [ghost, setGhost] = useState<{ x: number; y: number; slug: string; ok: boolean } | null>(
    null,
  );

  // pointer -> world (metres) translation
  function clientToWorld(clientX: number, clientY: number) {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const x = (clientX - rect.left - originX) / pxPerM;
    const y = (clientY - rect.top - originY) / pxPerM;
    return { x, y };
  }

  function snapPoint(x: number, y: number) {
    if (!snap) return { x, y };
    const g = 0.1; // 10 cm
    return { x: Math.round(x / g) * g, y: Math.round(y / g) * g };
  }

  // HTML5 drag-drop bridging into the Konva canvas.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onDragOver = (e: DragEvent) => {
      e.preventDefault();
      const slug = (e.dataTransfer?.getData("text/plain") ?? "") || ghost?.slug || "";
      if (!slug) return;
      const w = clientToWorld(e.clientX, e.clientY);
      if (!w) return;
      const s = snapPoint(w.x, w.y);
      const p = plantBySlug(slug);
      if (!p) return;
      const r = p.spacingCm / 200;
      const bed = findBedForPoint(beds, s.x, s.y);
      const ok = !!bed && isInsideBed(bed, s.x, s.y, r) && minDistanceOk(s.x, s.y, slug, crops);
      setGhost({ x: s.x, y: s.y, slug, ok });
    };
    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      const slug = e.dataTransfer?.getData("text/plain");
      if (!slug) return setGhost(null);
      const w = clientToWorld(e.clientX, e.clientY);
      if (!w) return setGhost(null);
      const s = snapPoint(w.x, w.y);
      const p = plantBySlug(slug);
      if (!p) return setGhost(null);
      const r = p.spacingCm / 200;
      const bed = findBedForPoint(beds, s.x, s.y);
      if (!bed || !isInsideBed(bed, s.x, s.y, r) || !minDistanceOk(s.x, s.y, slug, crops)) {
        setGhost(null);
        return;
      }
      addPlant({
        slug,
        bedId: bed.id,
        x: s.x,
        y: s.y,
        sowDate: new Date().toISOString().slice(0, 10),
      });
      setGhost(null);
    };
    const onLeave = () => setGhost(null);
    el.addEventListener("dragover", onDragOver);
    el.addEventListener("drop", onDrop);
    el.addEventListener("dragleave", onLeave);
    return () => {
      el.removeEventListener("dragover", onDragOver);
      el.removeEventListener("drop", onDrop);
      el.removeEventListener("dragleave", onLeave);
    };
  }, [beds, crops, snap, originX, originY, pxPerM, ghost?.slug, addPlant]);

  // keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if ((e.key === "Delete" || e.key === "Backspace") && selectedIds.length) {
        removePlants(selectedIds);
      } else if ((e.ctrlKey || e.metaKey) && e.key === "d") {
        e.preventDefault();
        duplicate();
      } else if ((e.ctrlKey || e.metaKey) && e.key === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((e.ctrlKey || e.metaKey) && (e.key === "y" || (e.key === "z" && e.shiftKey))) {
        e.preventDefault();
        redo();
      } else if (e.key === "Escape") {
        selectOnly([]);
      } else if (e.key === "+" || e.key === "=") {
        setZoom(zoom * 1.15);
      } else if (e.key === "-") {
        setZoom(zoom / 1.15);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [selectedIds, duplicate, removePlants, undo, redo, selectOnly, setZoom, zoom]);

  function handleWheel(e: Konva.KonvaEventObject<WheelEvent>) {
    e.evt.preventDefault();
    const dir = e.evt.deltaY < 0 ? 1.1 : 1 / 1.1;
    setZoom(zoom * dir);
  }

  // background panning when "pan" tool, or middle-button.
  const isPanning = useRef(false);
  const panStart = useRef<{ x: number; y: number; pan: { x: number; y: number } } | null>(null);
  function onStageMouseDown(e: Konva.KonvaEventObject<MouseEvent>) {
    if (tool === "pan" || e.evt.button === 1 || e.evt.shiftKey) {
      isPanning.current = true;
      panStart.current = { x: e.evt.clientX, y: e.evt.clientY, pan: { ...pan } };
    } else if (e.target === e.target.getStage()) {
      selectOnly([]);
    }
  }
  function onStageMouseMove(e: Konva.KonvaEventObject<MouseEvent>) {
    if (!isPanning.current || !panStart.current) return;
    setPan({
      x: panStart.current.pan.x + (e.evt.clientX - panStart.current.x),
      y: panStart.current.pan.y + (e.evt.clientY - panStart.current.y),
    });
  }
  function onStageMouseUp() {
    isPanning.current = false;
    panStart.current = null;
  }

  // grid lines
  const gridLines = useMemo(() => {
    if (!showGrid) return [];
    const lines: number[][] = [];
    const minorStep = 1; // every metre
    for (let x = 0; x <= ghWidth + 0.001; x += minorStep) {
      lines.push([x, 0, x, ghDepth]);
    }
    for (let y = 0; y <= ghDepth + 0.001; y += minorStep) {
      lines.push([0, y, ghWidth, y]);
    }
    return lines;
  }, [showGrid, ghWidth, ghDepth]);

  // ruler labels every 1 m
  const rulerLabels = useMemo(() => {
    const a: { axis: "x" | "y"; m: number }[] = [];
    for (let m = 0; m <= ghWidth; m++) a.push({ axis: "x", m });
    for (let m = 0; m <= ghDepth; m++) a.push({ axis: "y", m });
    return a;
  }, [ghWidth, ghDepth]);

  const now = new Date();

  function renderPlant(c: PlantedCrop) {
    const plant = plantBySlug(c.slug);
    if (!plant) return null;
    const rPx = (plant.spacingCm / 100) * pxPerM * 0.5;
    const cx = originX + c.x * pxPerM;
    const cy = originY + c.y * pxPerM;
    const selected = selectedIds.includes(c.id);
    const t = timelineFor(c);
    const phase = t ? phaseLabel(phaseAt(t, now)) : "GROW";

    // hover halo: red/green if related to hovered slug
    let halo: "good" | "bad" | null = null;
    if (hoveredSlug && hoveredSlug !== c.slug) {
      const rel = relationBetween(hoveredSlug, c.slug);
      if (rel) halo = rel.relation === "companion" ? "good" : "bad";
    }
    // companion glow: if a selected plant exists, show good/bad within 1m
    if (!halo && selectedIds.length === 1) {
      const sel = crops.find((x) => x.id === selectedIds[0]);
      if (sel && sel.id !== c.id) {
        const dx = sel.x - c.x;
        const dy = sel.y - c.y;
        if (dx * dx + dy * dy <= 1) {
          const rel = relationBetween(sel.slug, c.slug);
          if (rel) halo = rel.relation === "companion" ? "good" : "bad";
        }
      }
    }

    return (
      <Group
        key={c.id}
        x={cx}
        y={cy}
        draggable={tool === "select"}
        onClick={(e) => {
          e.cancelBubble = true;
          if (e.evt.shiftKey) toggleSelect(c.id);
          else selectOnly([c.id]);
        }}
        onDragEnd={(e) => {
          const nx = (e.target.x() - originX) / pxPerM;
          const ny = (e.target.y() - originY) / pxPerM;
          const s = snapPoint(nx, ny);
          const r = plant.spacingCm / 200;
          const bed = findBedForPoint(beds, s.x, s.y);
          if (bed && isInsideBed(bed, s.x, s.y, r) && minDistanceOk(s.x, s.y, c.slug, crops, c.id)) {
            movePlant(c.id, s.x, s.y);
            e.target.position({ x: originX + s.x * pxPerM, y: originY + s.y * pxPerM });
          } else {
            e.target.position({ x: cx, y: cy });
          }
        }}
      >
        {halo && (
          <Circle
            radius={rPx + 12}
            fill={halo === "good" ? "rgba(76,175,80,0.35)" : "rgba(244,67,54,0.35)"}
            listening={false}
          />
        )}
        <Circle radius={rPx} fill={plant.color} opacity={0.85} shadowBlur={selected ? 12 : 0} shadowColor={SELECTION} />
        <Circle radius={rPx} stroke="white" strokeWidth={1} opacity={0.6} />
        {selected && <Ring innerRadius={rPx + 3} outerRadius={rPx + 5} fill={SELECTION} />}
        {rPx > 16 && (
          <Text
            text={phase}
            fontSize={9}
            fontFamily="Geist Mono, monospace"
            fill="white"
            align="center"
            verticalAlign="middle"
            x={-rPx}
            y={-4}
            width={rPx * 2}
          />
        )}
      </Group>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden rounded-2xl shadow-card"
      style={{ background: CANVAS_BG }}
    >
      <Stage
        ref={stageRef}
        width={width}
        height={height}
        onWheel={handleWheel}
        onMouseDown={onStageMouseDown}
        onMouseMove={onStageMouseMove}
        onMouseUp={onStageMouseUp}
      >
        {/* Floor + beds + path */}
        <Layer listening={false}>
          <Rect x={originX} y={originY} width={ghWidth * pxPerM} height={ghDepth * pxPerM} fill={CANVAS_BG} stroke="#9c9588" strokeWidth={1} />
          {/* Central gravel path between beds */}
          <Rect
            x={originX + 1.5 * pxPerM}
            y={originY}
            width={7 * pxPerM}
            height={ghDepth * pxPerM}
            fill={PATH_FILL}
            opacity={0.7}
          />
          {beds.map((b) => (
            <Group key={b.id}>
              <Rect
                x={originX + b.x * pxPerM}
                y={originY + b.y * pxPerM}
                width={b.width * pxPerM}
                height={b.depth * pxPerM}
                fill={BED_FILL}
                opacity={0.92}
                cornerRadius={4}
              />
              <Text
                x={originX + b.x * pxPerM + 4}
                y={originY + b.y * pxPerM + 4}
                text={b.name}
                fontFamily="Geist Mono, monospace"
                fontSize={10}
                fill="rgba(255,255,255,0.85)"
              />
            </Group>
          ))}
        </Layer>

        {/* Glass roof diagonal hatch */}
        {showRoof && (
          <Layer listening={false} opacity={0.18}>
            {Array.from({ length: 60 }).map((_, i) => {
              const offset = i * 22 - 200;
              return (
                <Line
                  key={i}
                  points={[
                    originX + offset,
                    originY,
                    originX + offset + ghDepth * pxPerM,
                    originY + ghDepth * pxPerM,
                  ]}
                  stroke="#E8F1F2"
                  strokeWidth={1}
                />
              );
            })}
          </Layer>
        )}

        {/* Grid + rulers */}
        {showGrid && (
          <Layer listening={false} opacity={0.35}>
            {gridLines.map((p, i) => (
              <Line
                key={i}
                points={[
                  originX + p[0] * pxPerM,
                  originY + p[1] * pxPerM,
                  originX + p[2] * pxPerM,
                  originY + p[3] * pxPerM,
                ]}
                stroke="rgba(0,0,0,0.18)"
                strokeWidth={0.5}
              />
            ))}
          </Layer>
        )}

        <Layer listening={false}>
          {rulerLabels.map(({ axis, m }, i) =>
            axis === "x" ? (
              <Text
                key={`rx${i}`}
                x={originX + m * pxPerM - 6}
                y={originY - 18}
                text={`${m}m`}
                fontSize={9}
                fontFamily="Geist Mono, monospace"
                fill="rgba(0,0,0,0.55)"
              />
            ) : (
              <Text
                key={`ry${i}`}
                x={originX - 30}
                y={originY + m * pxPerM - 4}
                text={`${m}m`}
                fontSize={9}
                fontFamily="Geist Mono, monospace"
                fill="rgba(0,0,0,0.55)"
              />
            ),
          )}
        </Layer>

        {/* Plants */}
        <Layer>{crops.map((c) => renderPlant(c))}</Layer>

        {/* Drag ghost */}
        {ghost && (
          <Layer listening={false}>
            {(() => {
              const p = plantBySlug(ghost.slug);
              if (!p) return null;
              const rPx = (p.spacingCm / 100) * pxPerM * 0.5;
              return (
                <Group x={originX + ghost.x * pxPerM} y={originY + ghost.y * pxPerM}>
                  <Circle
                    radius={rPx}
                    fill={p.color}
                    opacity={0.55}
                    stroke={ghost.ok ? SELECTION : "#c62828"}
                    strokeWidth={2}
                    dash={[4, 4]}
                  />
                  {!ghost.ok && (
                    <>
                      <Line points={[-rPx, -rPx, rPx, rPx]} stroke="#c62828" strokeWidth={3} />
                      <Line points={[-rPx, rPx, rPx, -rPx]} stroke="#c62828" strokeWidth={3} />
                    </>
                  )}
                </Group>
              );
            })()}
          </Layer>
        )}
      </Stage>
    </div>
  );
}
