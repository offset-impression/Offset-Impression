"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";

import { Environment, fitDistance } from "@/components/site/press/kit";

import { panelArt, type PanelKind } from "./art";
import type { BoxDesign } from "./options";

export type BoxView = { yaw: number; pitch: number; open: boolean; idle: boolean };

const T = 0.02; // board thickness
const FOV = 32;

type Panel = {
  kind: PanelKind;
  w: number;
  h: number;
  /** Size on paper, in centimetres. */
  cm: [number, number];
};

function useFonts() {
  return useMemo(() => {
    const css = getComputedStyle(document.documentElement);
    const read = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
    return {
      display: read("--font-instrument-serif", "Georgia, serif"),
      sans: read("--font-inter", "sans-serif"),
    };
  }, []);
}

/** One board panel: print outside (+z), plain board inside. */
function Board({
  panel,
  design,
  logo,
}: {
  panel: Panel;
  design: BoxDesign;
  logo: ImageBitmap | null;
}) {
  const fonts = useFonts();
  const { kind, w, h, cm } = panel;
  const [cmW, cmH] = cm;
  const art = useMemo(
    () => panelArt(kind, cmW, cmH, design, logo, fonts),
    [kind, cmW, cmH, design, logo, fonts],
  );
  useEffect(
    () => () => {
      art.map.dispose();
      art.surface.dispose();
    },
    [art],
  );
  const inside = design.finish === "kraft" ? "#b98f60" : "#efe9dc";
  return (
    <mesh>
      <boxGeometry args={[w, h, T]} />
      {[0, 1, 2, 3, 5].map((i) => (
        <meshStandardMaterial key={i} attach={`material-${i}`} color={inside} roughness={0.95} />
      ))}
      <meshPhysicalMaterial
        key={`${design.finish}-face`}
        attach="material-4"
        map={art.map}
        metalnessMap={art.surface}
        roughnessMap={art.surface}
        metalness={1}
        roughness={1}
        clearcoat={design.finish === "gloss" ? 1 : 0}
        clearcoatRoughness={0.08}
      />
    </mesh>
  );
}

function Box({
  design,
  logo,
  viewRef,
}: {
  design: BoxDesign;
  logo: ImageBitmap | null;
  viewRef: RefObject<BoxView>;
}) {
  const turn = useRef<THREE.Group>(null);
  const lid = useRef<THREE.Group>(null);
  const tuck = useRef<THREE.Group>(null);
  const flapL = useRef<THREE.Group>(null);
  const flapR = useRef<THREE.Group>(null);
  const lidOpen = useRef(0);

  // The longest side is always the same size on screen; the proportions are the real ones.
  const k = 2.6 / Math.max(design.length, design.width, design.height);
  const L = design.length * k;
  const W = design.width * k;
  const H = design.height * k;
  const tuckH = Math.min(W * 0.45, H * 0.6, 0.55);
  const flapW = Math.min(L * 0.45, W * 0.7);

  useFrame((_, dt) => {
    const v = viewRef.current;
    const ease = 1 - Math.exp(-Math.min(dt, 0.1) * 7);
    if (v.idle) v.yaw += Math.min(dt, 0.1) * 0.25;
    if (turn.current) {
      turn.current.rotation.y += (v.yaw - turn.current.rotation.y) * ease;
      turn.current.rotation.x += (v.pitch - turn.current.rotation.x) * ease;
      // An open lid needs head room.
      turn.current.scale.setScalar(1 - 0.2 * lidOpen.current);
      turn.current.position.y = -0.55 * lidOpen.current;
    }
    lidOpen.current += ((v.open ? 1 : 0) - lidOpen.current) * ease * 0.6;
    const o = lidOpen.current;
    // Lid first, side flaps after it: they sit under the lid when the box is closed.
    if (lid.current) lid.current.rotation.x = -1.95 * o;
    if (tuck.current) tuck.current.rotation.x = Math.PI / 2 - 0.85 * o;
    const f = Math.min(1, Math.max(0, (o - 0.35) / 0.65)) * 2;
    if (flapL.current) flapL.current.rotation.z = f;
    if (flapR.current) flapR.current.rotation.z = -f;
  });

  const face = (kind: PanelKind, w: number, h: number): Panel => ({
    kind,
    w,
    h,
    cm: [w / k, h / k],
  });
  const board = (panel: Panel) => <Board panel={panel} design={design} logo={logo} />;

  return (
    <group ref={turn} rotation={[0.28, -0.6, 0]}>
      <group position={[0, -H / 2, 0]}>
        <group position={[0, H / 2, W / 2]}>{board(face("front", L, H))}</group>
        <group position={[0, H / 2, -W / 2]} rotation={[0, Math.PI, 0]}>
          {board(face("front", L, H))}
        </group>
        <group position={[L / 2, H / 2, 0]} rotation={[0, Math.PI / 2, 0]}>
          {board(face("side", W, H))}
        </group>
        <group position={[-L / 2, H / 2, 0]} rotation={[0, -Math.PI / 2, 0]}>
          {board(face("side", W, H))}
        </group>
        <group rotation={[Math.PI / 2, 0, 0]}>{board(face("plain", L, W))}</group>

        {/* Lid: hinged along the back edge, with a tuck flap at the front */}
        <group ref={lid} position={[0, H + T, -W / 2]}>
          <group position={[0, 0, W / 2]} rotation={[-Math.PI / 2, 0, 0]}>
            {board(face("top", L, W))}
          </group>
          <group ref={tuck} position={[0, -T, W - T * 1.6]} rotation={[Math.PI / 2, 0, 0]}>
            <group position={[0, 0, tuckH / 2]} rotation={[-Math.PI / 2, 0, 0]}>
              {board(face("plain", L * 0.94, tuckH))}
            </group>
          </group>
        </group>

        {/* Dust flaps on the short sides */}
        <group ref={flapL} position={[-L / 2 + T, H - T, 0]}>
          <group position={[flapW / 2, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            {board(face("plain", flapW, W * 0.88))}
          </group>
        </group>
        <group ref={flapR} position={[L / 2 - T, H - T, 0]}>
          <group position={[-flapW / 2, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            {board(face("plain", flapW, W * 0.88))}
          </group>
        </group>
      </group>
    </group>
  );
}

/** Keeps the whole box in view, on any screen shape. */
function Rig() {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    camera.position.set(0, 0.25, Math.max(7.6, fitDistance(4.1, aspect, FOV)));
    camera.lookAt(0, 0.12, 0);
  }, [camera, size]);
  return null;
}

/** Lets the page take a picture of the current frame. */
function Shutter({ takePictureRef }: { takePictureRef: RefObject<(() => string) | null> }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    takePictureRef.current = () => {
      gl.render(scene, camera);
      return gl.domElement.toDataURL("image/png");
    };
    return () => {
      takePictureRef.current = null;
    };
  }, [gl, scene, camera, takePictureRef]);
  return null;
}

export default function BoxScene({
  design,
  logo,
  viewRef,
  active,
  takePictureRef,
}: {
  design: BoxDesign;
  logo: ImageBitmap | null;
  viewRef: RefObject<BoxView>;
  active: boolean;
  takePictureRef: RefObject<(() => string) | null>;
}) {
  return (
    <Canvas
      // No tone mapping: the colour on the box should match the colour that was picked.
      flat
      scene={{ environmentIntensity: 0.5 }}
      dpr={[1, 1.75]}
      frameloop={active ? "always" : "never"}
      camera={{ fov: FOV, position: [0, 0.25, 9], near: 0.3, far: 60 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      aria-hidden="true"
    >
      <Environment />
      <directionalLight position={[4, 7, 6]} intensity={1.25} color="#fff3e0" />
      <directionalLight position={[-6, 2, 3]} intensity={0.35} color="#d9e4ff" />
      <Box design={design} logo={logo} viewRef={viewRef} />
      <Rig />
      <Shutter takePictureRef={takePictureRef} />
    </Canvas>
  );
}
