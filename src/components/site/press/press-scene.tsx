"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

import { INKS, INK_ORDER, cylinderTexture, shadowTexture, sheetTextures } from "./textures";

/** Paper height through the press, and where each of the four printing units sits. */
const PAPER_Y = 1.22;
const UNIT_X = [-2.7, -0.9, 0.9, 2.7];
const R = 0.42; // main cylinder radius
const INK_R = 0.2;
const LEN = 2.5; // cylinder length (across the paper)
const SHEETS = 3;

const ease = (t: number) => 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 3);
const easeBack = (t: number) => {
  const x = Math.min(Math.max(t, 0), 1);
  const c = 1.4;
  return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
};

/** Shared state between the page (scroll) and the scene. */
export type PressState = { progress: number; reduced: boolean; start: number };

/** A part that flies into place when the page opens ("the machine builds itself"). */
function Intro({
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
  state: RefObject<PressState>;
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

function Cylinder({
  x,
  y,
  r,
  dir,
  map,
  turn,
  metal = 0.65,
}: {
  x: number;
  y: number;
  r: number;
  dir: 1 | -1;
  map: THREE.Texture;
  turn: RefObject<number>;
  metal?: number;
}) {
  const m = useRef<THREE.Group>(null);
  useFrame(() => {
    if (m.current) m.current.rotation.z = (dir * turn.current) / r;
  });
  return (
    <group position={[x, y, 0]}>
      <group ref={m}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[r, r, LEN, 48, 1]} />
          <meshStandardMaterial map={map} metalness={metal} roughness={0.32} />
        </mesh>
      </group>
      {/* Shaft ends */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[r * 0.28, r * 0.28, LEN + 0.5, 16]} />
        <meshStandardMaterial color="#8a8780" metalness={0.8} roughness={0.3} />
      </mesh>
    </group>
  );
}

/** One printing unit: impression cylinder below the paper, blanket and plate above, then ink. */
function Unit({
  x,
  ink,
  turn,
  maps,
}: {
  x: number;
  ink: (typeof INK_ORDER)[number];
  turn: RefObject<number>;
  maps: { steel: THREE.Texture; blanket: THREE.Texture; plate: THREE.Texture; ink: THREE.Texture };
}) {
  return (
    <group>
      <Cylinder x={x} y={PAPER_Y - R} r={R} dir={-1} map={maps.steel} turn={turn} />
      <Cylinder x={x} y={PAPER_Y + R} r={R} dir={1} map={maps.blanket} turn={turn} metal={0.1} />
      <Cylinder x={x} y={PAPER_Y + 3 * R} r={R} dir={-1} map={maps.plate} turn={turn} />
      <Cylinder
        x={x + 0.18}
        y={PAPER_Y + 4 * R + INK_R - 0.03}
        r={INK_R}
        dir={1}
        map={maps.ink}
        turn={turn}
        metal={0.2}
      />
      {/* Ink duct */}
      <mesh position={[x + 0.5, PAPER_Y + 4 * R + 0.42, 0]}>
        <boxGeometry args={[0.5, 0.36, LEN]} />
        <meshStandardMaterial color="#2a2825" metalness={0.4} roughness={0.5} />
      </mesh>
      <mesh position={[x + 0.5, PAPER_Y + 4 * R + 0.61, 0]}>
        <boxGeometry args={[0.42, 0.04, LEN - 0.1]} />
        <meshStandardMaterial color={INKS[ink]} roughness={0.25} />
      </mesh>
    </group>
  );
}

/** Where a sheet is for t in [0, 1): lifted off the feeder, through four units, onto the pile. */
function sheetPose(t: number, out: THREE.Vector3) {
  const startX = -5.1;
  const endX = 5.1;
  if (t < 0.08) {
    const k = ease(t / 0.08);
    out.set(startX + 0.9 * k, 0.98 + (PAPER_Y - 0.98) * k, 0);
  } else if (t < 0.9) {
    const k = (t - 0.08) / 0.82;
    out.set(startX + 0.9 + (endX - startX - 1.8) * k, PAPER_Y, 0);
  } else {
    const k = ease((t - 0.9) / 0.1);
    out.set(endX - 0.9 + 0.9 * k, PAPER_Y - (PAPER_Y - 1.0) * k, 0);
  }
  return out;
}

function Sheets({ travel, textures }: { travel: RefObject<number>; textures: THREE.Texture[] }) {
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  const mats = useMemo(
    () => textures.map((map) => new THREE.MeshStandardMaterial({ map, roughness: 0.9 })),
    [textures],
  );
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    refs.current.forEach((m, i) => {
      if (!m) return;
      const t = (((travel.current + i / SHEETS) % 1) + 1) % 1;
      sheetPose(t, v);
      m.position.copy(v);
      m.position.y += 0.004 + i * 0.001;
      const printed = UNIT_X.filter((x) => v.x > x).length;
      m.material = mats[printed];
    });
  });
  return (
    <>
      {Array.from({ length: SHEETS }, (_, i) => (
        <mesh
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          rotation={[-Math.PI / 2, 0, 0]}
          material={mats[0]}
        >
          <planeGeometry args={[1.5, 2.1]} />
        </mesh>
      ))}
    </>
  );
}

function Pile({ x, sheets, printed }: { x: number; sheets: number; printed?: THREE.Texture }) {
  return (
    <group position={[x, 0, 0]}>
      <mesh position={[0, 0.55, 0]}>
        <boxGeometry args={[1.9, 0.5, 2.6]} />
        <meshStandardMaterial color="#2a2825" metalness={0.3} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.8 + sheets / 2, 0]}>
        <boxGeometry args={[1.5, sheets, 2.1]} />
        <meshStandardMaterial color="#f3efe6" roughness={0.95} />
      </mesh>
      {printed && (
        <mesh position={[0, 0.81 + sheets, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.5, 2.1]} />
          <meshStandardMaterial map={printed} roughness={0.9} />
        </mesh>
      )}
    </group>
  );
}

function Machine({ state }: { state: RefObject<PressState> }) {
  const travel = useRef(0);
  const turn = useRef(0);
  const smooth = useRef(0);
  const maps = useMemo(() => {
    const sheet = sheetTextures();
    return {
      sheet,
      units: INK_ORDER.map((ink) => ({
        steel: cylinderTexture("#b9b6ae"),
        blanket: cylinderTexture("#3b4149", "#15171a", INKS[ink]),
        plate: cylinderTexture("#c9c3b5", "#55524c", INKS[ink]),
        ink: cylinderTexture(INKS[ink], "#000000"),
      })),
      shadow: shadowTexture(),
    };
  }, []);

  useFrame(({ clock }, dt) => {
    const s = state.current;
    // Follow the scroll smoothly; idle slowly so the press never looks switched off.
    smooth.current += (s.progress - smooth.current) * Math.min(1, dt * 4);
    const idle = s.reduced ? 0 : Math.max(0, clock.elapsedTime - s.start - 2.2) * 0.035;
    travel.current = smooth.current * 2 + idle;
    // Paper travel along the straight part = 8.4 units for t in 0.82 of the cycle.
    turn.current = travel.current * (8.4 / 0.82);
  });

  const frameMat = <meshStandardMaterial color="#1f1e1b" metalness={0.35} roughness={0.55} />;
  const accent = <meshStandardMaterial color="#b4532a" metalness={0.5} roughness={0.4} />;

  return (
    <group position={[0, -1.4, 0]}>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[14, 6]} />
        <meshBasicMaterial map={maps.shadow} transparent depthWrite={false} />
      </mesh>
      <Intro delay={0} from={[0, -3, 0]} state={state}>
        {/* Base */}
        <mesh position={[0, 0.3, 0]}>
          <boxGeometry args={[8.2, 0.6, 3.3]} />
          {frameMat}
        </mesh>
        <mesh position={[0, 0.61, 1.66]}>
          <boxGeometry args={[8.2, 0.05, 0.02]} />
          {accent}
        </mesh>
      </Intro>
      <Intro delay={0.25} from={[0, -2.5, -3]} state={state}>
        {/* Back frame (full height) and low front frame, so the cylinders stay visible */}
        <mesh position={[0, 2.35, -1.45]}>
          <boxGeometry args={[7.8, 3.5, 0.18]} />
          {frameMat}
        </mesh>
        <mesh position={[0, 3.98, -1.35]}>
          <boxGeometry args={[7.8, 0.06, 0.04]} />
          {accent}
        </mesh>
      </Intro>
      <Intro delay={0.4} from={[0, -2, 3]} state={state}>
        <mesh position={[0, 0.85, 1.45]}>
          <boxGeometry args={[7.8, 0.5, 0.18]} />
          {frameMat}
        </mesh>
        {UNIT_X.map((x) => (
          <mesh key={x} position={[x, 1.6, 1.45]}>
            <boxGeometry args={[0.14, 1.0, 0.18]} />
            {frameMat}
          </mesh>
        ))}
      </Intro>
      {UNIT_X.map((x, i) => (
        <Intro key={x} delay={0.7 + i * 0.15} from={[0, 4, 0]} spin={2} state={state}>
          <Unit x={x} ink={INK_ORDER[i]} turn={turn} maps={maps.units[i]} />
        </Intro>
      ))}
      <Intro delay={1.4} from={[-3, 0, 0]} state={state}>
        <Pile x={-5.1} sheets={0.18} />
      </Intro>
      <Intro delay={1.5} from={[3, 0, 0]} state={state}>
        <Pile x={5.1} sheets={0.1} printed={maps.sheet[4]} />
      </Intro>
      <Intro delay={1.8} from={[0, 0, 0]} state={state}>
        <Sheets travel={travel} textures={maps.sheet} />
      </Intro>
    </group>
  );
}

/** The shared state lives in a ref owned by the hero; frames update it outside render. */
function markStart(state: RefObject<PressState>, at: number) {
  state.current.start = at;
}

/** Camera: a slow turn around the press as you scroll, plus a little pointer parallax. */
function Rig({ state }: { state: RefObject<PressState> }) {
  const { camera, pointer, size } = useThree();
  const p = useRef(0);
  const frames = useRef(0);
  useFrame(({ clock }, dt) => {
    // Start the "build" animation once the first frames are drawn (slow phones compile
    // the 3D first; otherwise the animation would be over before anything showed).
    frames.current += 1;
    if (frames.current < 3 || (frames.current < 30 && dt > 0.25))
      markStart(state, clock.elapsedTime + 0.15);
    p.current += (state.current.progress - p.current) * Math.min(1, dt * 3);
    // Fit the press (about 11 units wide) to the canvas width, whatever the screen.
    const aspect = size.width / Math.max(1, size.height);
    const fit = 5.6 / (Math.tan(((32 / 2) * Math.PI) / 180) * aspect);
    const angle = -0.55 + p.current * 0.9 + (state.current.reduced ? 0 : pointer.x * 0.06);
    const dist = Math.min(34, Math.max(11, fit)) * (1 - p.current * 0.18);
    const h = 4.2 + p.current * 1.5 + (state.current.reduced ? 0 : pointer.y * 0.25);
    camera.position.set(Math.sin(angle) * dist, h, Math.cos(angle) * dist);
    camera.lookAt(0, 0.3, 0);
  });
  return null;
}

function Environment() {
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

export default function PressScene({
  state,
  active,
}: {
  state: RefObject<PressState>;
  active: boolean;
}) {
  return (
    <Canvas
      dpr={[1, 1.75]}
      frameloop={active ? "always" : "never"}
      camera={{ fov: 32, position: [0, 4, 12], near: 0.5, far: 60 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      aria-hidden="true"
    >
      <Environment />
      <hemisphereLight args={["#fff8ee", "#3a3328", 0.9]} />
      <directionalLight position={[4, 8, 6]} intensity={1.6} color="#fff3e0" />
      <directionalLight position={[-6, 3, -4]} intensity={0.5} color="#d9e4ff" />
      <Machine state={state} />
      <Rig state={state} />
    </Canvas>
  );
}
