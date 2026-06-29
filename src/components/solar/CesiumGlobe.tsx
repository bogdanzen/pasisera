import { useEffect, useRef } from "react";
import { ensureCesiumCss, ION_TOKEN } from "./cesium-bootstrap";
import { useSolarStore } from "@/store/solarStore";

type Props = {
  onViewer?: (v: any) => void;
};

export function CesiumGlobe({ onViewer }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<any>(null);
  const lat = useSolarStore((s) => s.lat);
  const lng = useSolarStore((s) => s.lng);
  const showBuildings = useSolarStore((s) => s.showBuildings);
  const showShadows = useSolarStore((s) => s.showShadows);
  const quality = useSolarStore((s) => s.quality);
  const setLocation = useSolarStore((s) => s.setLocation);

  useEffect(() => {
    ensureCesiumCss();
    let canceled = false;
    let buildingsTileset: any = null;

    (async () => {
      const Cesium = await import("cesium");
      if (canceled || !ref.current) return;

      if (ION_TOKEN) Cesium.Ion.defaultAccessToken = ION_TOKEN;

      let terrainProvider: any;
      try {
        terrainProvider = ION_TOKEN
          ? await Cesium.createWorldTerrainAsync()
          : new Cesium.EllipsoidTerrainProvider();
      } catch {
        terrainProvider = new Cesium.EllipsoidTerrainProvider();
      }

      // Free OSM imagery — no token required.
      const imageryProvider = new Cesium.OpenStreetMapImageryProvider({
        url: "https://tile.openstreetmap.org/",
      });

      const viewer = new Cesium.Viewer(ref.current, {
        terrainProvider,
        baseLayer: Cesium.ImageryLayer.fromProviderAsync(Promise.resolve(imageryProvider)),
        timeline: false,
        animation: false,
        baseLayerPicker: false,
        geocoder: false,
        homeButton: false,
        sceneModePicker: false,
        navigationHelpButton: false,
        fullscreenButton: false,
        infoBox: false,
        selectionIndicator: false,
        shouldAnimate: true,
      });

      // Lighting + shadows
      viewer.scene.globe.enableLighting = true;
      viewer.scene.globe.depthTestAgainstTerrain = true;
      viewer.shadows = true;
      viewer.scene.shadowMap.darkness = 0.35;
      viewer.scene.shadowMap.softShadows = quality !== "low";
      viewer.scene.shadowMap.size = quality === "high" ? 4096 : quality === "medium" ? 2048 : 1024;
      if (viewer.scene.skyAtmosphere) viewer.scene.skyAtmosphere.show = true;
      // Remove the Cesium ion credit watermark clutter when no token
      try {
        (viewer.cesiumWidget.creditContainer as HTMLElement).style.display = "none";
      } catch {
        /* noop */
      }

      // Initial camera
      viewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(lng, lat, 600),
        orientation: {
          heading: 0,
          pitch: Cesium.Math.toRadians(-35),
          roll: 0,
        },
        duration: 0,
      });

      // Click to set location
      const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
      handler.setInputAction((evt: any) => {
        const ray = viewer.camera.getPickRay(evt.position);
        const pos = ray ? viewer.scene.globe.pick(ray, viewer.scene) : undefined;
        if (pos) {
          const carto = Cesium.Cartographic.fromCartesian(pos);
          setLocation(Cesium.Math.toDegrees(carto.latitude), Cesium.Math.toDegrees(carto.longitude));
        }
      }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

      viewerRef.current = viewer;
      onViewer?.(viewer);

      // Optional OSM buildings (needs ion token to be useful)
      if (showBuildings && ION_TOKEN) {
        try {
          buildingsTileset = await Cesium.createOsmBuildingsAsync();
          viewer.scene.primitives.add(buildingsTileset);
        } catch {
          /* noop */
        }
      }
    })();

    return () => {
      canceled = true;
      const v = viewerRef.current;
      if (v && !v.isDestroyed?.()) v.destroy();
      viewerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-fly when location changes (after user picks a search/pin elsewhere).
  useEffect(() => {
    (async () => {
      const v = viewerRef.current;
      if (!v) return;
      const Cesium = await import("cesium");
      v.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(lng, lat, 600),
        orientation: { heading: 0, pitch: Cesium.Math.toRadians(-35), roll: 0 },
        duration: 1.5,
      });
    })();
  }, [lat, lng]);

  return (
    <div
      ref={ref}
      className="relative h-full w-full overflow-hidden rounded-2xl bg-surface shadow-card"
    />
  );
}
