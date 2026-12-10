/** True when the browser can draw 3D (WebGL). Kept apart from three.js so it loads instantly. */
export function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}
