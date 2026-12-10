"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";

import {
  Environment,
  Grille,
  Intro,
  Roller,
  ease,
  fitDistance,
  useStartClock,
  type SceneState,
} from "./kit";
import { INKS, INK_ORDER, cylinderTexture, shadowTexture, sheetTextures } from "./textures";

/**
 * Our single-colour offset press, modelled on the machine in our workshop: feeder pile on
 * the left, one printing unit (plate, blue blanket, impression cylinder) with its ink and
 * water rollers, delivery pile on the right. A single-colour press prints one ink per pass,
 * so scrolling runs four passes: cyan, magenta, yellow, black.
 */

export type PressState = SceneState;

const PAPER_Y = 1.5;
const R = 0.36; // plate, blanket and impression cylinders
const LEN = 2.3; // roller length (across the paper)
const PASSES = INK_ORDER.length;

const BODY = "#5d6468"; // machine grey
const BODY_DARK = "#3a3f43";
const BLANKET = "#2f4f86";
const WATER = "#6f8b82";

// Cylinder centres: impression below the paper, blanket above, plate up and back.
const IMP = [0, PAPER_Y - R] as const;
const BLK = [0, PAPER_Y + R] as const;
const PLT = [-0.4, BLK[1] + Math.sqrt((2 * R) ** 2 - 0.16)] as const;
const FORM_R = 0.17;
const FORM_A = [PLT[0] - 0.27, PLT[1] + 0.46] as const;
const FORM_B = [PLT[0] + 0.27, PLT[1] + 0.46] as const;
const DIST = [PLT[0], PLT[1] + 0.72] as const;

/** Where a sheet is for t in [0, 1): up the feed board, through the unit, onto the pile. */
function sheetPose(t: number, out: THREE.Vector3) {
  if (t < 0.3) {
    const k = ease(t / 0.3);
    out.set(-3 + 2.2 * k, 1.05 + (PAPER_Y - 1.05) * k, 0);
  } else if (t < 0.8) {
    const k = (t - 0.3) / 0.5;
    out.set(-0.8 + 3.4 * k, PAPER_Y, 0);
  } else {
    const k = ease((t - 0.8) / 0.2);
    out.set(2.6 + 0.4 * k, PAPER_Y - (PAPER_Y - 0.86) * k, 0);
  }
  return out;
}

function Press({ state }: { state: RefObject<PressState> }) {
  const turn = useRef(0);
  const smooth = useRef(0);
  const sheet = useRef<THREE.Mesh>(null);
  const feedTop = useRef<THREE.Mesh>(null);
  const deliveryTop = useRef<THREE.Mesh>(null);
  const inkA = useRef<THREE.MeshStandardMaterial>(null);
  const inkB = useRef<THREE.MeshStandardMaterial>(null);
  const inkDuct = useRef<THREE.MeshStandardMaterial>(null);
  const v = useMemo(() => new THREE.Vector3(), []);
  const inkColors = useMemo(() => INK_ORDER.map((k) => new THREE.Color(INKS[k])), []);

  const maps = useMemo(() => {
    const stages = sheetTextures();
    return {
      stages,
      sheetMats: stages.map((map) => new THREE.MeshStandardMaterial({ map, roughness: 0.9 })),
      steel: cylinderTexture("#b9b6ae"),
      plate: cylinderTexture("#c9c3b5", "#55524c"),
      blanket: cylinderTexture(BLANKET, "#15171a"),
      black: cylinderTexture("#202224", "#000000"),
      shadow: shadowTexture(),
    };
  }, []);

  useFrame(({ clock }, dt) => {
    const s = state.current;
    smooth.current += (s.progress - smooth.current) * Math.min(1, dt * 4);
    // Scrolling chooses the pass; at rest the press keeps feeding sheets slowly.
    const pass = Math.min(PASSES - 1, Math.floor(smooth.current * PASSES + 1e-6));
    const idle = s.reduced ? 0.55 : Math.max(0, clock.elapsedTime - s.start - 2.4) * 0.22;
    const run = smooth.current * PASSES * 1.5 + idle;
    const t = ((run % 1) + 1) % 1;
    turn.current = run * 4.2;

    // The ink colour of this pass on the ink duct and rollers.
    for (const m of [inkA.current, inkB.current, inkDuct.current])
      m?.color.lerp(inkColors[pass], Math.min(1, dt * 6));

    if (sheet.current) {
      sheetPose(t, v);
      sheet.current.position.set(v.x, v.y + 0.005, 0);
      sheet.current.material = maps.sheetMats[v.x > 0 ? pass + 1 : pass];
    }
    if (feedTop.current) feedTop.current.material = maps.sheetMats[pass];
    if (deliveryTop.current) deliveryTop.current.material = maps.sheetMats[pass + 1];
  });

  const body = <meshStandardMaterial color={BODY} metalness={0.35} roughness={0.5} />;
  const dark = <meshStandardMaterial color={BODY_DARK} metalness={0.35} roughness={0.55} />;

  return (
    <group position={[0, -1.5, 0]}>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[11, 5.5]} />
        <meshBasicMaterial map={maps.shadow} transparent depthWrite={false} />
      </mesh>

      {/* Base and lower body */}
      <Intro delay={0} from={[0, -3, 0]} state={state}>
        <mesh position={[0, 0.12, 0]}>
          <boxGeometry args={[3.6, 0.24, 2.9]} />
          {dark}
        </mesh>
        <mesh position={[0.1, 0.62, 0]}>
          <boxGeometry args={[2.4, 0.8, 2.5]} />
          {body}
        </mesh>
      </Intro>

      {/* Tall side frame at the back, with the rounded top of the machine's side cover */}
      <Intro delay={0.2} from={[0, -2.5, -3]} state={state}>
        <mesh position={[0, 1.95, -1.32]}>
          <boxGeometry args={[2.6, 2.7, 0.16]} />
          {body}
        </mesh>
        <mesh position={[0, 3.3, -1.32]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[1.3, 1.3, 0.16, 40, 1, false, Math.PI / 2, Math.PI]} />
          {body}
        </mesh>
      </Intro>

      {/* Front: low frame so the rollers show, and the tall rounded cover on the delivery side */}
      <Intro delay={0.35} from={[0, -2, 3]} state={state}>
        <mesh position={[-0.2, 1.15, 1.32]}>
          <boxGeometry args={[2.2, 0.9, 0.16]} />
          {body}
        </mesh>
        <mesh position={[1.1, 2.1, 1.32]}>
          <boxGeometry args={[0.7, 2.8, 0.16]} />
          {body}
        </mesh>
        <mesh position={[1.1, 3.5, 1.32]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.35, 0.35, 0.16, 24, 1, false, Math.PI / 2, Math.PI]} />
          {body}
        </mesh>
        {/* Hand wheel on the cover */}
        <mesh position={[1.1, 2.4, 1.45]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.18, 0.03, 8, 24]} />
          <meshStandardMaterial color="#8a8780" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[1.1, 1.3, 1.42]}>
          <boxGeometry args={[0.3, 0.12, 0.04]} />
          <meshStandardMaterial color="#c9c3b5" metalness={0.6} roughness={0.3} />
        </mesh>
      </Intro>

      {/* Printing unit */}
      <Intro delay={0.6} from={[0, 4, 0]} spin={1.5} state={state}>
        <Roller x={IMP[0]} y={IMP[1]} r={R} len={LEN} dir={-1} turn={turn}>
          <meshStandardMaterial map={maps.steel} metalness={0.7} roughness={0.3} />
        </Roller>
        <Roller x={BLK[0]} y={BLK[1]} r={R} len={LEN} dir={1} turn={turn}>
          <meshStandardMaterial map={maps.blanket} metalness={0.1} roughness={0.45} />
        </Roller>
        <Roller x={PLT[0]} y={PLT[1]} r={R} len={LEN} dir={-1} turn={turn}>
          <meshStandardMaterial map={maps.plate} metalness={0.7} roughness={0.28} />
        </Roller>
      </Intro>

      {/* Ink rollers: they carry the colour of the current pass */}
      <Intro delay={0.85} from={[0, 4, 0]} spin={2} state={state}>
        <Roller x={FORM_A[0]} y={FORM_A[1]} r={FORM_R} len={LEN} dir={1} turn={turn}>
          <meshStandardMaterial ref={inkA} color={INKS.cyan} roughness={0.3} />
        </Roller>
        <Roller x={FORM_B[0]} y={FORM_B[1]} r={FORM_R} len={LEN} dir={1} turn={turn}>
          <meshStandardMaterial ref={inkB} color={INKS.cyan} roughness={0.3} />
        </Roller>
        <Roller x={DIST[0]} y={DIST[1]} r={0.2} len={LEN} dir={-1} turn={turn}>
          <meshStandardMaterial map={maps.steel} metalness={0.75} roughness={0.25} />
        </Roller>
        <Roller x={DIST[0] - 0.36} y={DIST[1] + 0.25} r={0.15} len={LEN} dir={1} turn={turn}>
          <meshStandardMaterial map={maps.black} roughness={0.35} />
        </Roller>
        <Roller x={DIST[0] + 0.36} y={DIST[1] + 0.25} r={0.15} len={LEN} dir={1} turn={turn}>
          <meshStandardMaterial map={maps.black} roughness={0.35} />
        </Roller>
        {/* Ink duct with this pass's ink */}
        <mesh position={[DIST[0] - 0.85, DIST[1] + 0.35, 0]}>
          <boxGeometry args={[0.5, 0.34, LEN]} />
          {dark}
        </mesh>
        <mesh position={[DIST[0] - 0.85, DIST[1] + 0.53, 0]}>
          <boxGeometry args={[0.42, 0.04, LEN - 0.1]} />
          <meshStandardMaterial ref={inkDuct} color={INKS.cyan} roughness={0.2} />
        </mesh>
        {/* Water (dampening) rollers and bottle */}
        <Roller x={PLT[0] + 0.55} y={PLT[1] + 0.12} r={0.13} len={LEN} dir={1} turn={turn}>
          <meshStandardMaterial color="#4b6ea8" roughness={0.4} />
        </Roller>
        <group position={[0.75, 2.75, 1.6]}>
          <mesh>
            <cylinderGeometry args={[0.24, 0.24, 0.7, 24]} />
            <meshStandardMaterial color={WATER} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.35, 0]}>
            <sphereGeometry args={[0.24, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color={WATER} roughness={0.5} />
          </mesh>
        </group>
      </Intro>

      {/* Safety guard over the rollers */}
      <Intro delay={1.05} from={[0, 3, 0]} state={state}>
        <group position={[-0.3, 3.55, 0]} rotation={[0, Math.PI / 2, -0.35]}>
          <Grille w={2.5} h={0.9} bars={16} />
        </group>
      </Intro>

      {/* Feeder: pile, feed board and suction bar */}
      <Intro delay={1.2} from={[-3, 0, 0]} state={state}>
        <group position={[-3, 0, 0]}>
          <mesh position={[0, 0.45, 0]}>
            <boxGeometry args={[1.5, 0.12, 2.1]} />
            {dark}
          </mesh>
          <mesh position={[0, 0.74, 0]}>
            <boxGeometry args={[1.25, 0.46, 1.75]} />
            <meshStandardMaterial color="#f3efe6" roughness={0.95} />
          </mesh>
          <mesh ref={feedTop} position={[0, 0.975, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.25, 1.75]} />
          </mesh>
          {[-1, 1].map((z) => (
            <mesh key={z} position={[0, 0.25, z * 0.9]}>
              <boxGeometry args={[0.1, 0.5, 0.1]} />
              {dark}
            </mesh>
          ))}
          <mesh position={[0.35, 1.35, 0]}>
            <boxGeometry args={[0.12, 0.12, 2.3]} />
            {dark}
          </mesh>
          {[-0.6, -0.2, 0.2, 0.6].map((z) => (
            <mesh key={z} position={[0.35, 1.2, z]}>
              <cylinderGeometry args={[0.05, 0.07, 0.18, 12]} />
              <meshStandardMaterial color="#1b1c1e" roughness={0.6} />
            </mesh>
          ))}
        </group>
        <mesh position={[-1.55, 1.28, 0]} rotation={[0, 0, 0.18]}>
          <boxGeometry args={[1.5, 0.04, 2.0]} />
          <meshStandardMaterial color="#4a3a30" roughness={0.8} />
        </mesh>
      </Intro>

      {/* Delivery pile */}
      <Intro delay={1.35} from={[3, 0, 0]} state={state}>
        <group position={[3, 0, 0]}>
          <mesh position={[0, 0.35, 0]}>
            <boxGeometry args={[1.5, 0.1, 2.1]} />
            {dark}
          </mesh>
          <mesh position={[0, 0.58, 0]}>
            <boxGeometry args={[1.25, 0.36, 1.75]} />
            <meshStandardMaterial color="#f3efe6" roughness={0.95} />
          </mesh>
          <mesh ref={deliveryTop} position={[0, 0.765, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.25, 1.75]} />
          </mesh>
          {[-1, 1].map((z) => (
            <mesh key={z} position={[-0.7, 1.1, z * 0.95]}>
              <boxGeometry args={[0.08, 1.5, 0.08]} />
              {dark}
            </mesh>
          ))}
        </group>
        {/* Delivery rails from the unit */}
        {[-1, 1].map((z) => (
          <mesh key={z} position={[1.65, 1.82, z * 1.05]}>
            <boxGeometry args={[2.3, 0.08, 0.08]} />
            {dark}
          </mesh>
        ))}
      </Intro>

      <Intro delay={1.6} from={[0, 0, 0]} state={state}>
        <mesh ref={sheet} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.25, 1.75]} />
        </mesh>
      </Intro>
    </group>
  );
}

/** Camera: a slow turn around the press as you scroll, plus a little pointer parallax. */
function Rig({ state }: { state: RefObject<PressState> }) {
  const { camera, pointer, size } = useThree();
  const p = useRef(0);
  useStartClock(state);
  useFrame((_, dt) => {
    p.current += (state.current.progress - p.current) * Math.min(1, dt * 3);
    const fit = fitDistance(8.4, size.width / Math.max(1, size.height));
    const still = state.current.reduced;
    const angle = -0.6 + p.current * 0.95 + (still ? 0 : pointer.x * 0.06);
    const dist = Math.min(30, Math.max(9.5, fit)) * (1 - p.current * 0.15);
    const h = 3.6 + p.current * 1.6 + (still ? 0 : pointer.y * 0.25);
    camera.position.set(Math.sin(angle) * dist, h, Math.cos(angle) * dist);
    camera.lookAt(0, 0.45, 0);
  });
  return null;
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
      <Press state={state} />
      <Rig state={state} />
    </Canvas>
  );
}
