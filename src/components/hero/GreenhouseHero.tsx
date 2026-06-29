import { Suspense, useRef, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Play, ArrowsOutCardinal, CaretDown } from "@phosphor-icons/react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  Environment,
  Cloud,
  Clouds,
  Sky,
  ContactShadows,
  useGLTF,
  Html,
} from "@react-three/drei";
import { useReducedMotion, useScroll, useTransform, useMotionValueEvent, motion, MotionValue } from "motion/react";
import * as THREE from "three";
import glbAsset from "@/assets/greenhouse.glb.asset.json";
import { useT } from "@/i18n";

useGLTF.preload(glbAsset.url);

/* ---------- Scroll-driven progress shared with R3F ---------- */
type ProgressRef = { current: number };

function Greenhouse({ progress, manualRef }: { progress: ProgressRef; manualRef: ProgressRef }) {
  const { scene } = useGLTF(glbAsset.url);
  const ref = useRef<THREE.Group>(null);

  useEffect(() => {
    scene.traverse((o: any) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        if (o.material) o.material.envMapIntensity = 0.95;
      }
    });
  }, [scene]);

  useFrame((_, dt) => {
    if (!ref.current) return;
    // base auto-rotate + scroll-coupled spin
    const idle = manualRef.current ? 0 : dt * 0.08;
    ref.current.rotation.y += idle + progress.current * dt * 0.4;
    // subtle lift as we zoom in
    const target = -0.4 + progress.current * 0.25;
    ref.current.position.y += (target - ref.current.position.y) * 0.08;
  });

  return (
    <group ref={ref} position={[0, -0.4, 0]}>
      <primitive object={scene} scale={1.2} />
    </group>
  );
}

function Field() {
  const tex = useRef<THREE.CanvasTexture | null>(null);
  if (!tex.current && typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 512;
    const ctx = c.getContext("2d")!;
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, "#7fa86b"); g.addColorStop(1, "#5a8a48");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 32; i++) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(60,95,45,0.55)" : "rgba(120,160,90,0.25)";
      ctx.fillRect(0, i * 16, 512, 8);
    }
    for (let i = 0; i < 2200; i++) {
      ctx.fillStyle = `rgba(${40 + Math.random() * 60},${80 + Math.random() * 70},${30 + Math.random() * 40},${Math.random() * 0.35})`;
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(14, 14); t.anisotropy = 8;
    tex.current = t;
  }
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 0]} receiveShadow>
      <planeGeometry args={[140, 140, 1, 1]} />
      <meshStandardMaterial map={tex.current ?? undefined} color="#83a86a" roughness={1} />
    </mesh>
  );
}

function DriftingClouds({ progress }: { progress: ProgressRef }) {
  const group = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (!group.current) return;
    group.current.position.x += dt * 0.15;
    if (group.current.position.x > 25) group.current.position.x = -25;
    // sink with zoom so we punch through the cloud layer
    group.current.position.y = 8 - progress.current * 4.5;
  });
  return (
    <group ref={group}>
      <Clouds material={THREE.MeshBasicMaterial} limit={120}>
        <Cloud seed={1} segments={28} bounds={[10, 2, 4]} volume={6} position={[-8, 0, -10]} color="#ffffff" />
        <Cloud seed={2} segments={22} bounds={[8, 2, 3]} volume={4} position={[6, 1, -14]} color="#f7fbff" />
        <Cloud seed={3} segments={20} bounds={[6, 1.5, 2.5]} volume={3} position={[12, -1, -6]} color="#ffffff" />
        <Cloud seed={4} segments={24} bounds={[9, 2, 3]} volume={5} position={[-14, 0, -4]} color="#fdfeff" />
      </Clouds>
    </group>
  );
}

function ScrollCamera({ progress }: { progress: ProgressRef }) {
  const { camera } = useThree();
  useFrame(() => {
    const p = progress.current;
    // Dolly from wide → close, slight orbit + lower pitch as we approach
    const radius = 9.5 - p * 6.0;       // 9.5 → 3.5
    const height = 3.2 - p * 1.4;       // 3.2 → 1.8
    const angle  = 0.35 + p * 0.9;      // sweep around
    const tx = Math.sin(angle) * radius;
    const tz = Math.cos(angle) * radius;
    camera.position.x += (tx - camera.position.x) * 0.08;
    camera.position.z += (tz - camera.position.z) * 0.08;
    camera.position.y += (height - camera.position.y) * 0.08;
    camera.lookAt(0, 0.2 + p * 0.4, 0);
  });
  return null;
}

function Scene({ progress, manualRef }: { progress: ProgressRef; manualRef: ProgressRef }) {
  return (
    <>
      <Sky distance={450000} sunPosition={[10, 8, 6]} inclination={0.49} azimuth={0.25}
           turbidity={6} rayleigh={1.2} mieCoefficient={0.005} mieDirectionalG={0.8} />
      <ambientLight intensity={0.55} />
      <directionalLight
        position={[10, 12, 6]} intensity={1.6} castShadow
        shadow-mapSize-width={2048} shadow-mapSize-height={2048}
        shadow-camera-left={-15} shadow-camera-right={15}
        shadow-camera-top={15} shadow-camera-bottom={-15}
      />
      <Field />
      <ContactShadows position={[0, -0.49, 0]} opacity={0.55} scale={20} blur={2.2} far={8} />
      <Greenhouse progress={progress} manualRef={manualRef} />
      <DriftingClouds progress={progress} />
      <Environment preset="park" />
      <ScrollCamera progress={progress} />
    </>
  );
}

function Loader() {
  return (
    <Html center>
      <div className="rounded-full border border-zinc-900/10 bg-white/80 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.22em] text-zinc-700 backdrop-blur">
        Loading greenhouse…
      </div>
    </Html>
  );
}

/* ---------- Scroll facts overlay (left rail) ---------- */
const FACTS = [
  { key: "fact1", stat: "−65%" },
  { key: "fact2", stat: "24/7" },
  { key: "fact3", stat: "3.4×" },
] as const;

function FactCard({ index, progress }: { index: number; progress: MotionValue<number> }) {
  const { t } = useT();
  const n = FACTS.length;
  const start = index / n;
  const end = (index + 1) / n;
  const mid = (start + end) / 2;
  const span = (end - start) * 0.55;

  const opacity = useTransform(progress, [start, mid - span / 2, mid + span / 2, end], [0, 1, 1, 0]);
  const y = useTransform(progress, [start, mid, end], [40, 0, -40]);

  const k = FACTS[index].key;
  return (
    <motion.div
      style={{ opacity, y }}
      className="absolute inset-0 flex flex-col justify-center"
    >
      <div className="font-mono text-[10px] uppercase tracking-[0.28em] text-primary">
        {t(`hero.${k}.kicker`)}
      </div>
      <h2
        className="font-display mt-3 max-w-[18ch] leading-[0.98] text-zinc-900"
        style={{ fontSize: "clamp(2rem, 4.6vw, 3.75rem)", letterSpacing: "-0.03em", fontWeight: 400 }}
      >
        {t(`hero.${k}.title`)}
      </h2>
      <p className="mt-4 max-w-[42ch] text-base text-zinc-800 md:text-lg">
        {t(`hero.${k}.body`)}
      </p>
      <div className="mt-6 flex items-end gap-4">
        <div
          className="text-zinc-900"
          style={{ fontFamily: "'Instrument Serif', serif", fontSize: "clamp(2.6rem, 5vw, 4rem)", lineHeight: 1 }}
        >
          {FACTS[index].stat}
        </div>
        <div className="pb-2 font-mono text-[10px] uppercase tracking-[0.22em] text-zinc-600">
          {t(`hero.${k}.statLabel`)}
        </div>
      </div>
    </motion.div>
  );
}


export function GreenhouseHero() {
  const reduced = useReducedMotion();
  const [interacted, setInteracted] = useState(false);
  const [overlayHidden, setOverlayHidden] = useState(false);
  const { t } = useT();

  const wrapRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: wrapRef,
    offset: ["start start", "end end"],
  });

  // Shared refs so R3F can read progress per-frame without re-renders
  const progressRef = useRef<number>(0);
  const manualRef = useRef<number>(0);
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    progressRef.current = v;
    // Latch the hero overlay off once the user has scrolled past the fade — it
    // should not reappear when they scroll back up over the sticky stage.
    if (v > 0.035 && !overlayHidden) setOverlayHidden(true);
  });
  useEffect(() => {
    manualRef.current = interacted ? 1 : 0;
  }, [interacted]);

  // Quick fade so the overlay clears before the fact rail starts.
  const ctaOpacity = useTransform(scrollYProgress, [0, 0.025], [1, 0]);
  const hintOpacity = useTransform(scrollYProgress, [0, 0.03], [1, 0]);
  const titleOpacity = useTransform(scrollYProgress, [0, 0.03], [1, 0]);
  const titleY = useTransform(scrollYProgress, [0, 0.03], [0, -20]);
  const skyTint = useTransform(scrollYProgress, [0, 1], [0, 0.25]);

  return (
    // Tall scroll container — sticky canvas inside
    <section
      ref={wrapRef}
      className="relative bg-gradient-to-b from-[#cfe3f2] via-[#e6efe4] to-[#eef1ea]"
      style={{ height: "360vh" }}
    >
      {/* Sticky stage */}
      <div className="sticky top-0 h-[100dvh] w-full overflow-hidden">
        {/* 3D scene */}
        <div className="absolute inset-0">
          <Canvas
            shadows
            dpr={[1, 2]}
            camera={{ position: [6, 3.2, 7.5], fov: 38 }}
            gl={{ antialias: true, alpha: true }}
            onPointerDown={() => setInteracted(true)}
          >
            <Suspense fallback={<Loader />}>
              <Scene progress={progressRef} manualRef={manualRef} />
            </Suspense>
          </Canvas>
        </div>

        {/* Sky tint that deepens as we descend */}
        <motion.div
          className="pointer-events-none absolute inset-0 bg-[#0b1f2a]"
          style={{ opacity: skyTint }}
        />

        {/* Bottom legibility gradient */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-[#eef1ea] via-[#eef1ea]/65 to-transparent" />

        {/* Hero overlay (fades on scroll, then unmounts so it never reappears) */}
        {!overlayHidden && (
          <motion.div
            style={{ opacity: titleOpacity, y: titleY }}
            className="pointer-events-none absolute inset-0 z-10"
          >
            <div className="mx-auto flex h-full max-w-7xl flex-col justify-between px-6 pt-28 pb-12 md:px-10 md:pb-16">
              <div className="font-mono text-[10px] uppercase tracking-[0.28em] text-primary">
                {t("hero.eyebrow")}
              </div>
              <div className="lg:grid lg:grid-cols-2 lg:items-end lg:gap-12">
                <div className="pointer-events-auto">
                  <h1
                    className="font-display max-w-[14ch] leading-[0.95] text-zinc-900"
                    style={{ fontSize: "clamp(2.75rem, 8vw, 6.5rem)", letterSpacing: "-0.035em", fontWeight: 400 }}
                  >
                    {t("hero.title1")}
                    <br />
                    {t("hero.title2")}
                  </h1>
                  <p className="mt-5 max-w-[48ch] text-base text-zinc-800 md:text-lg">
                    {t("hero.lede1")}{" "}
                    <em className="italic" style={{ fontFamily: "'Instrument Serif', serif" }}>
                      {t("hero.lede2")}
                    </em>{" "}
                    {t("hero.lede3")}
                  </p>
                  <motion.div style={{ opacity: ctaOpacity }} className="mt-7 flex flex-wrap items-center gap-3">
                    <Link
                      to="/"
                      hash="tiers"
                      className="group inline-flex items-center gap-2 rounded-full bg-zinc-900 px-7 py-3 text-sm font-medium text-white transition-transform duration-300 ease-[var(--ease-spring-out)] hover:bg-zinc-800 active:scale-[0.97]"
                    >
                      {t("hero.cta.chat")}
                      <ArrowRight size={14} weight="bold" className="transition-transform group-hover:translate-x-0.5" />
                    </Link>
                    <Link
                      to="/pitch"
                      className="inline-flex items-center gap-2 rounded-full border border-zinc-900/15 bg-white/70 px-7 py-3 text-sm font-medium text-zinc-900 backdrop-blur transition-colors hover:bg-white"
                    >
                      <Play size={13} weight="fill" />
                      {t("hero.cta.pitch")}
                    </Link>
                  </motion.div>
                </div>

                <motion.div style={{ opacity: hintOpacity }} className="mt-10 flex items-end justify-start lg:mt-0 lg:justify-end">
                  <div className="pointer-events-none rounded-2xl border border-zinc-900/10 bg-white/70 px-5 py-3 backdrop-blur">
                    <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-zinc-700">
                      <ArrowsOutCardinal size={14} weight="duotone" />
                      {t("hero.hint")}
                    </div>
                  </div>
                </motion.div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Scrolling facts rail (left) */}
        <div className="pointer-events-none absolute inset-y-0 left-0 z-20 hidden w-[46%] max-w-[640px] md:block">
          <div className="relative mx-auto h-full max-w-xl px-10 lg:px-14">
            <div className="relative h-full">
              {FACTS.map((_, i) => (
                <FactCard key={i} index={i} progress={scrollYProgress} />
              ))}
            </div>
          </div>
        </div>

        {/* Scroll hint */}
        {!overlayHidden && (
          <motion.div
            style={{ opacity: hintOpacity }}
            className="pointer-events-none absolute bottom-5 left-1/2 z-30 -translate-x-1/2"
          >
            <div className="flex flex-col items-center gap-1 font-mono text-[10px] uppercase tracking-[0.28em] text-zinc-700">
              {t("hero.scroll")}
              <CaretDown size={14} weight="bold" className="animate-bounce" />
            </div>
          </motion.div>
        )}

        {/* Vertical progress indicator */}
        <div className="pointer-events-none absolute right-5 top-1/2 z-30 hidden h-40 w-px -translate-y-1/2 bg-zinc-900/15 md:block">
          <motion.div
            className="absolute left-0 top-0 w-px origin-top bg-zinc-900"
            style={{ height: "100%", scaleY: scrollYProgress }}
          />
        </div>
      </div>
    </section>
  );
}

