"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/** Shared helpers for the 3D machine scenes. */

export const clamp01 = (t: number) => Math.min(Math.max(t, 0), 1);
export const ease = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
export const easeInOut = (t: number) => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
export const easeBack = (t: number) => {
  const x = clamp01(t);
  const c = 1.4;
  return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
};
/** 0 before a, 1 after b, eased in between. */
export const span = (p: number, a: number, b: number) => easeInOut((p - a) / (b - a));

/** State shared between the page (scroll position) and a scene. */
export type SceneState = { progress: number; reduced: boolean; start: number };

/** The state lives in a ref owned by the page; frames update it outside render. */
export function markStart(state: RefObject<SceneState>, at: number) {
  state.current.start = at;
}

/**
 * Starts the "build" animation once the first frames are drawn (slow phones compile the
 * 3D first; otherwise the animation would be over before anything showed).
 */
export function useStartClock(state: RefObject<SceneState>) {
  const frames = useRef(0);
  useFrame(({ clock }, dt) => {
    frames.current += 1;
    if (frames.current < 3 || (frames.current < 30 && dt > 0.25))
      markStart(state, clock.elapsedTime + 0.15);
  });
}

/** A part that flies into place when the scene starts ("the machine builds itself"). */
export function Intro({
  delay,
  from,
  spin = 0,
  children,
  state,
}: {
  delay: number;
  from: [number, number, number];
  spin?: number;
  children: ReactNode;
  state: RefObject<SceneState>;
}) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!g.current) return;
    const t = clock.elapsedTime - state.current.start;
    const k = state.current.reduced ? 1 : easeBack((t - delay) / 0.9);
    g.current.position.set(from[0] * (1 - k), from[1] * (1 - k), from[2] * (1 - k));
    g.current.rotation.z = spin * (1 - k);
    const s = state.current.reduced ? 1 : 0.6 + 0.4 * ease((t - delay) / 0.6);
    g.current.scale.setScalar(s);
    g.current.visible = state.current.reduced || t > delay;
  });
  return <group ref={g}>{children}</group>;
}

/** A roller lying across the machine (along z) that turns with `turn`. */
export function Roller({
  x,
  y,
  r,
  len,
  dir,
  turn,
  children,
}: {
  x: number;
  y: number;
  r: number;
  len: number;
  dir: 1 | -1;
  turn: RefObject<number>;
  children: ReactNode;
}) {
  const m = useRef<THREE.Group>(null);
  useFrame(() => {
    if (m.current) m.current.rotation.z = (dir * turn.current) / r;
  });
  return (
    <group position={[x, y, 0]}>
      <group ref={m}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[r, r, len, 40, 1]} />
          {children}
        </mesh>
      </group>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[r * 0.3, r * 0.3, len + 0.3, 12]} />
        <meshStandardMaterial color="#8a8780" metalness={0.8} roughness={0.3} />
      </mesh>
    </group>
  );
}

/** Soft studio reflections, generated on the device (no image download). */
export function Environment() {
  const gl = useThree((s) => s.gl);
  const env = useMemo(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const texture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    return texture;
  }, [gl]);
  useEffect(() => () => env.dispose(), [env]);
  return <primitive object={env} attach="environment" />;
}

/** Fits a model about `width` units wide into the canvas, whatever the screen shape. */
export function fitDistance(width: number, aspect: number, fov = 32) {
  return width / 2 / (Math.tan(((fov / 2) * Math.PI) / 180) * Math.max(0.3, aspect));
}

/** A wire safety guard: a frame with thin bars. */
export function Grille({
  w,
  h,
  bars = 12,
  color = "#3d4246",
}: {
  w: number;
  h: number;
  bars?: number;
  color?: string;
}) {
  const mat = <meshStandardMaterial color={color} metalness={0.6} roughness={0.4} />;
  return (
    <group>
      {[-h / 2, h / 2].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <boxGeometry args={[w, 0.05, 0.05]} />
          {mat}
        </mesh>
      ))}
      {Array.from({ length: bars + 1 }, (_, i) => (
        <mesh key={i} position={[-w / 2 + (w * i) / bars, 0, 0]}>
          <boxGeometry args={[0.025, h, 0.025]} />
          {mat}
        </mesh>
      ))}
      <mesh>
        <boxGeometry args={[w, 0.025, 0.025]} />
        {mat}
      </mesh>
    </group>
  );
}
