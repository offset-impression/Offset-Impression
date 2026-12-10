"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";

import { Environment, Intro, fitDistance, span, useStartClock, type SceneState } from "./kit";
import {
  NET,
  SHEET,
  cylinderTexture,
  dieBoardTexture,
  dieSheetTextures,
  netArtCanvas,
  panelTexture,
  shadowTexture,
} from "./textures";

/**
 * Our platen die-cutting machine (the green one in the workshop), modelled simply. As you
 * scroll: a printed sheet goes onto the platen, the platen closes against the cutting die,
 * opens again, and the cut carton lifts out and folds into a box.
 */

const GREEN = "#1f8f45";
const GREEN_DARK = "#17703a";
const STEEL = "#8d9296";
const PIVOT = new THREE.Vector3(0, 1.2, -0.1);
const OPEN = 0.95; // platen angle when open (radians, tilted towards the operator)
const T = 0.015; // board thickness of the carton

const X = new THREE.Vector3(1, 0, 0);
const FLIP = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
const FLAT = new THREE.Quaternion().setFromAxisAngle(X, -Math.PI / 2);
const TABLE = new THREE.Vector3(3.3, 1.34, 0.9);
const SHOW = new THREE.Vector3(2.9, 2.05, 1.35);
// Scratch values reused every frame (one scene per page).
const tmp = {
  pos: new THREE.Vector3(),
  quat: new THREE.Quaternion(),
  pos2: new THREE.Vector3(),
  quat2: new THREE.Quaternion(),
  euler: new THREE.Euler(),
};

/** Platen angle for scroll progress p: open, closes, holds, opens again. */
function platenAngle(p: number) {
  return OPEN * (1 - span(p, 0.14, 0.3) * (1 - span(p, 0.36, 0.5)));
}

/** Pose of a point lying on the platen's working face, `lift` units off it. */
function onPlaten(theta: number, lift: number, pos: THREE.Vector3, quat: THREE.Quaternion) {
  quat.setFromAxisAngle(X, theta);
  pos
    .set(0, 1, 0.035 - lift)
    .applyQuaternion(quat)
    .add(PIVOT);
  quat.multiply(FLIP);
}

function Carton({
  fold,
  lid,
  centre,
}: {
  fold: RefObject<number>;
  lid: RefObject<number>;
  centre: RefObject<THREE.Group | null>;
}) {
  const sideR = useRef<THREE.Group>(null);
  const back = useRef<THREE.Group>(null);
  const sideL = useRef<THREE.Group>(null);
  const top = useRef<THREE.Group>(null);
  const base = useRef<THREE.Group>(null);

  const mats = useMemo(() => {
    const art = netArtCanvas();
    const kraft = new THREE.MeshStandardMaterial({ color: "#d8c3a0", roughness: 0.95 });
    const edge = new THREE.MeshStandardMaterial({ color: "#efe9dc", roughness: 0.9 });
    const face = (x0: number, y0: number, x1: number, y1: number) => [
      edge,
      edge,
      edge,
      edge,
      new THREE.MeshStandardMaterial({ map: panelTexture(art, x0, y0, x1, y1), roughness: 0.6 }),
      kraft,
    ];
    return {
      front: face(-0.5, -0.7, 0.5, 0.7),
      sideR: face(0.5, -0.7, 1.1, 0.7),
      back: face(1.1, -0.7, 2.1, 0.7),
      sideL: face(2.1, -0.7, 2.7, 0.7),
      lid: face(-0.5, 0.7, 0.5, 1.3),
      base: face(-0.5, -1.3, 0.5, -0.7),
    };
  }, []);

  useFrame(() => {
    const a = (fold.current * Math.PI) / 2;
    const b = (lid.current * Math.PI) / 2;
    for (const g of [sideR.current, back.current, sideL.current]) g?.rotation.set(0, a, 0);
    top.current?.rotation.set(-b, 0, 0);
    base.current?.rotation.set(b, 0, 0);
    // Keep the turning point in the middle of the carton, flat or folded.
    const f = fold.current;
    centre.current?.position.set(-(1.1 * (1 - f)), 0, (NET.d / 2) * f);
  });

  const { w, h, d } = NET;
  return (
    <group ref={centre}>
      <mesh material={mats.front}>
        <boxGeometry args={[w, h, T]} />
      </mesh>
      <group ref={sideR} position={[w / 2, 0, 0]}>
        <mesh position={[d / 2, 0, 0]} material={mats.sideR}>
          <boxGeometry args={[d, h, T]} />
        </mesh>
        <group ref={back} position={[d, 0, 0]}>
          <mesh position={[w / 2, 0, 0]} material={mats.back}>
            <boxGeometry args={[w, h, T]} />
          </mesh>
          <group ref={sideL} position={[w, 0, 0]}>
            <mesh position={[d / 2, 0, 0]} material={mats.sideL}>
              <boxGeometry args={[d, h, T]} />
            </mesh>
          </group>
        </group>
      </group>
      <group ref={top} position={[0, h / 2, 0]}>
        <mesh position={[0, d / 2, 0]} material={mats.lid}>
          <boxGeometry args={[w, d, T]} />
        </mesh>
      </group>
      <group ref={base} position={[0, -h / 2, 0]}>
        <mesh position={[0, -d / 2, 0]} material={mats.base}>
          <boxGeometry args={[w, d, T]} />
        </mesh>
      </group>
    </group>
  );
}

function Flywheel({ spin }: { spin: RefObject<number> }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    if (g.current) g.current.rotation.x = spin.current;
  });
  const green = <meshStandardMaterial color={GREEN} metalness={0.3} roughness={0.45} />;
  return (
    <group position={[1.75, 1.55, -0.25]}>
      <group ref={g}>
        <mesh rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.95, 0.12, 12, 48]} />
          {green}
        </mesh>
        {Array.from({ length: 6 }, (_, i) => (
          <mesh key={i} rotation={[(i * Math.PI) / 3, 0, 0]}>
            <boxGeometry args={[0.08, 1.8, 0.14]} />
            {green}
          </mesh>
        ))}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.3, 0.3, 0.22, 24]} />
          <meshStandardMaterial color="#e0a040" metalness={0.3} roughness={0.4} />
        </mesh>
      </group>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.08, 0.08, 0.6, 12]} />
        <meshStandardMaterial color={STEEL} metalness={0.8} roughness={0.3} />
      </mesh>
    </group>
  );
}

function DieCutter({ state }: { state: RefObject<SceneState> }) {
  const smooth = useRef(0);
  const spin = useRef(0);
  const fold = useRef(0);
  const lid = useRef(0);
  const platen = useRef<THREE.Group>(null);
  const sheet = useRef<THREE.Mesh>(null);
  const carrier = useRef<THREE.Group>(null);
  const centre = useRef<THREE.Group>(null);
  const gear = useRef<THREE.Mesh>(null);
  const maps = useMemo(() => {
    const sheets = dieSheetTextures(netArtCanvas());
    const mat = (map: THREE.Texture) =>
      new THREE.MeshStandardMaterial({
        map,
        roughness: 0.85,
        transparent: true,
        side: THREE.DoubleSide,
      });
    return {
      printed: mat(sheets.printed),
      cut: mat(sheets.cut),
      waste: mat(sheets.waste),
      die: dieBoardTexture(),
      gear: cylinderTexture("#9aa0a4", "#3d4246"),
      shadow: shadowTexture(),
    };
  }, []);

  useFrame(({ clock }, dt) => {
    const s = state.current;
    smooth.current += (s.progress - smooth.current) * Math.min(1, dt * 5);
    const p = smooth.current;
    spin.current = (s.reduced ? 0 : clock.elapsedTime * 0.7) + p * 30;
    if (gear.current) gear.current.rotation.x = -spin.current * 2;

    const theta = platenAngle(p);
    platen.current?.rotation.set(theta, 0, 0);

    // The sheet: from the feed table onto the platen, cut, then the waste slides away.
    if (sheet.current) {
      const m = sheet.current;
      onPlaten(theta, 0, tmp.pos, tmp.quat);
      const k = span(p, 0, 0.12);
      tmp.pos2.copy(TABLE).lerp(tmp.pos, k);
      tmp.pos2.y += Math.sin(k * Math.PI) * 0.4;
      tmp.quat2.copy(FLAT).slerp(tmp.quat, k);
      const out = span(p, 0.56, 0.7);
      tmp.pos2.x -= out * 2.4;
      m.position.copy(tmp.pos2);
      m.quaternion.copy(tmp.quat2);
      m.material = p < 0.3 ? maps.printed : p < 0.5 ? maps.cut : maps.waste;
      if (m.material instanceof THREE.MeshStandardMaterial) m.material.opacity = 1 - out;
      m.visible = out < 1;
    }

    // The carton: lifts off the platen, turns to face you and folds up.
    if (carrier.current) {
      const c = carrier.current;
      c.visible = p >= 0.5;
      onPlaten(OPEN, 0.012, tmp.pos, tmp.quat);
      const k = span(p, 0.5, 0.64);
      const turn = 0.25 + span(p, 0.9, 1) * 0.5;
      tmp.euler.set(0.12, turn, 0);
      tmp.quat2.setFromEuler(tmp.euler);
      c.position.copy(tmp.pos).lerp(SHOW, k);
      c.position.y += Math.sin(k * Math.PI) * 0.6;
      c.quaternion.copy(tmp.quat).slerp(tmp.quat2, k);
      c.scale.setScalar(SHEET.scale + (1 - SHEET.scale) * k);
    }
    fold.current = span(p, 0.64, 0.8);
    lid.current = span(p, 0.8, 0.92);
  });

  const green = <meshStandardMaterial color={GREEN} metalness={0.3} roughness={0.45} />;
  const greenDark = <meshStandardMaterial color={GREEN_DARK} metalness={0.3} roughness={0.5} />;
  const steel = <meshStandardMaterial color={STEEL} metalness={0.7} roughness={0.35} />;

  return (
    <group position={[-0.6, -1.6, 0]}>
      <mesh position={[0.6, 0.02, 0.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[9, 5]} />
        <meshBasicMaterial map={maps.shadow} transparent depthWrite={false} />
      </mesh>

      <Intro delay={0} from={[0, -3, 0]} state={state}>
        {/* Base, lower body and side frames */}
        <mesh position={[0, 0.25, -0.2]}>
          <boxGeometry args={[3.2, 0.5, 2.3]} />
          {greenDark}
        </mesh>
        <mesh position={[0, 0.85, -0.35]}>
          <boxGeometry args={[2.7, 0.8, 1.5]} />
          {green}
        </mesh>
        {[-1.32, 1.32].map((x) => (
          <mesh key={x} position={[x, 1.9, -0.4]}>
            <boxGeometry args={[0.16, 2.9, 1.2]} />
            {green}
          </mesh>
        ))}
      </Intro>

      <Intro delay={0.25} from={[0, 3, -2]} state={state}>
        {/* The chase holding the cutting die, and the top beam */}
        <mesh position={[0, 2.2, -0.3]}>
          <boxGeometry args={[2.5, 2.1, 0.3]} />
          {steel}
        </mesh>
        <mesh position={[0, 2.2, -0.145]}>
          <planeGeometry args={[SHEET.w, SHEET.h]} />
          <meshStandardMaterial map={maps.die} roughness={0.7} />
        </mesh>
        <mesh position={[0, 3.42, -0.4]}>
          <boxGeometry args={[3.0, 0.24, 0.5]} />
          {greenDark}
        </mesh>
        <mesh position={[0, 3.7, -0.2]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.04, 0.04, 3.2, 8]} />
          {steel}
        </mesh>
      </Intro>

      {/* The platen: swings up against the die and back */}
      <Intro delay={0.5} from={[0, 0, 3]} state={state}>
        <group ref={platen} position={PIVOT.toArray()}>
          <mesh position={[0, 1, 0.15]}>
            <boxGeometry args={[2.4, 2.0, 0.2]} />
            {greenDark}
          </mesh>
          <mesh position={[0, 1, 0.045]}>
            <boxGeometry args={[2.25, 1.85, 0.02]} />
            {steel}
          </mesh>
          {/* Sheet grippers along the bottom edge */}
          {[-0.8, -0.3, 0.3, 0.8].map((x) => (
            <mesh key={x} position={[x, 0.1, 0.02]}>
              <boxGeometry args={[0.12, 0.08, 0.08]} />
              <meshStandardMaterial color="#202224" />
            </mesh>
          ))}
        </group>
        <mesh position={[0, 1.2, -0.1]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.1, 0.1, 2.8, 16]} />
          {steel}
        </mesh>
      </Intro>

      <Intro delay={0.75} from={[3, 0, 0]} spin={2} state={state}>
        <Flywheel spin={spin} />
        <mesh ref={gear} position={[-1.55, 1.55, -0.25]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.45, 0.45, 0.16, 32]} />
          <meshStandardMaterial map={maps.gear} metalness={0.6} roughness={0.35} />
        </mesh>
      </Intro>

      {/* Wooden feed table beside the machine */}
      <Intro delay={0.95} from={[3, 0, 0]} state={state}>
        <group position={[TABLE.x, 0, TABLE.z]}>
          <mesh position={[0, 1.25, 0]}>
            <boxGeometry args={[1.5, 0.1, 1.6]} />
            <meshStandardMaterial color="#a86e3e" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.62, 0]}>
            <boxGeometry args={[1.4, 1.15, 1.5]} />
            <meshStandardMaterial color="#8f5a30" roughness={0.85} />
          </mesh>
          <mesh position={[0, 1.33, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.3, 1.1]} />
            <meshStandardMaterial color="#f3efe6" roughness={0.95} />
          </mesh>
        </group>
      </Intro>

      <Intro delay={1.1} from={[0, 0, 0]} state={state}>
        <mesh ref={sheet}>
          <planeGeometry args={[SHEET.w, SHEET.h]} />
        </mesh>
        <group ref={carrier} visible={false}>
          <Carton fold={fold} lid={lid} centre={centre} />
        </group>
      </Intro>
    </group>
  );
}

/** Camera: the machine first, then closer in on the finished box. */
function Rig({ state }: { state: RefObject<SceneState> }) {
  const { camera, pointer, size } = useThree();
  const p = useRef(0);
  const target = useMemo(() => new THREE.Vector3(), []);
  const start = useMemo(() => new THREE.Vector3(0.2, 0.5, 0.2), []);
  const end = useMemo(() => SHOW.clone().add(new THREE.Vector3(-0.6, -1.6, 0)), []);
  useStartClock(state);
  useFrame((_, dt) => {
    p.current += (state.current.progress - p.current) * Math.min(1, dt * 3);
    const aspect = size.width / Math.max(1, size.height);
    const c = span(p.current, 0.5, 0.72);
    const far = Math.min(26, Math.max(8.5, fitDistance(6.8, aspect)));
    const near = Math.min(16, Math.max(6.5, fitDistance(4.2, aspect)));
    const dist = far + (near - far) * c;
    const still = state.current.reduced;
    const angle = 0.5 - c * 0.15 + (still ? 0 : pointer.x * 0.06);
    const h = 2.6 - c * 1.2 + (still ? 0 : pointer.y * 0.2);
    target.copy(start).lerp(end, c);
    camera.position.set(
      target.x + Math.sin(angle) * dist,
      target.y + h,
      target.z + Math.cos(angle) * dist,
    );
    camera.lookAt(target);
  });
  return null;
}

export default function DieCutScene({
  state,
  active,
}: {
  state: RefObject<SceneState>;
  active: boolean;
}) {
  return (
    <Canvas
      dpr={[1, 1.75]}
      frameloop={active ? "always" : "never"}
      camera={{ fov: 32, position: [3, 4, 12], near: 0.3, far: 60 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      aria-hidden="true"
    >
      <Environment />
      <hemisphereLight args={["#fff8ee", "#3a3328", 0.9]} />
      <directionalLight position={[4, 8, 6]} intensity={1.6} color="#fff3e0" />
      <directionalLight position={[-6, 3, -4]} intensity={0.5} color="#d9e4ff" />
      <DieCutter state={state} />
      <Rig state={state} />
    </Canvas>
  );
}
