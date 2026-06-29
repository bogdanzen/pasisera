// Cesium bootstrap — must run BEFORE any `import "cesium"` in the same module graph chunk.
// We point Cesium at the jsDelivr CDN so Workers/Assets/Widgets load without vite asset copy.
const CESIUM_VERSION = "1.142.0";
const CESIUM_CDN = `https://cdn.jsdelivr.net/npm/cesium@${CESIUM_VERSION}/Build/Cesium/`;

declare global {
  interface Window {
    CESIUM_BASE_URL?: string;
  }
}

if (typeof window !== "undefined" && !window.CESIUM_BASE_URL) {
  window.CESIUM_BASE_URL = CESIUM_CDN;
}

export function ensureCesiumCss() {
  if (typeof document === "undefined") return;
  const id = "cesium-widgets-css";
  if (document.getElementById(id)) return;
  const link = document.createElement("link");
  link.id = id;
  link.rel = "stylesheet";
  link.href = `${CESIUM_CDN}Widgets/widgets.css`;
  document.head.appendChild(link);
}

export const ION_TOKEN = (import.meta.env.VITE_CESIUM_ION_TOKEN as string | undefined) ?? "";
