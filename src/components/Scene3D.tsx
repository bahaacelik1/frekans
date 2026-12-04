/*
 * 3D sahne: dönen plak + frekans parçacıkları. Telefonlarda akıcı kalması için
 * düşük poligon ve sınırlı piksel oranı kullanılır.
 */
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

function makeVinylTexture(accent: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 1024;
  const g = c.getContext("2d")!;
  const cx = 512;
  // plak gövdesi
  const body = g.createRadialGradient(cx, cx, 0, cx, cx, 512);
  body.addColorStop(0, "#1a1a22");
  body.addColorStop(1, "#050507");
  g.fillStyle = body;
  g.beginPath(); g.arc(cx, cx, 512, 0, Math.PI * 2); g.fill();
  // oluklar
  for (let r = 200; r < 505; r += 3) {
    g.strokeStyle = `rgba(255,255,255,${0.025 + Math.random() * 0.035})`;
    g.lineWidth = 1;
    g.beginPath(); g.arc(cx, cx, r, 0, Math.PI * 2); g.stroke();
  }
  // parlama
  const sheen = g.createConicGradient(0, cx, cx);
  sheen.addColorStop(0, "rgba(255,255,255,0)");
  sheen.addColorStop(0.12, "rgba(255,255,255,0.10)");
  sheen.addColorStop(0.25, "rgba(255,255,255,0)");
  sheen.addColorStop(0.62, "rgba(255,255,255,0)");
  sheen.addColorStop(0.75, "rgba(255,255,255,0.08)");
  sheen.addColorStop(0.88, "rgba(255,255,255,0)");
  g.fillStyle = sheen;
  g.beginPath(); g.arc(cx, cx, 505, 0, Math.PI * 2); g.arc(cx, cx, 190, 0, Math.PI * 2, true); g.fill();
  // etiket
  const lab = g.createLinearGradient(cx - 190, cx - 190, cx + 190, cx + 190);
  lab.addColorStop(0, "#8b5cf6");
  lab.addColorStop(1, accent);
  g.fillStyle = lab;
  g.beginPath(); g.arc(cx, cx, 185, 0, Math.PI * 2); g.fill();
  g.fillStyle = "rgba(7,7,15,0.85)";
  g.font = "64px Righteous, Poppins, sans-serif";
  g.textAlign = "center";
  g.fillText("FREKANS", cx, cx - 50);
  g.font = "600 26px Poppins, sans-serif";
  g.fillText("MÜZİK EŞİNİ BUL", cx, cx + 90);
  g.beginPath(); g.arc(cx, cx, 16, 0, Math.PI * 2); g.fillStyle = "#050507"; g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  // silindir kapağındaki ayna etkisini düzelt
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.x = -1;
  return t;
}

function Vinyl({ accent, position, scale }: { accent: string; position: [number, number, number]; scale: number }) {
  const spin = useRef<THREE.Group>(null);
  const tilt = useRef<THREE.Group>(null);
  const tex = useMemo(() => makeVinylTexture(accent), [accent]);
  const { pointer } = useThree();
  useFrame((s, d) => {
    if (spin.current) spin.current.rotation.y -= d * 0.9;
    if (tilt.current) {
      const t = s.clock.elapsedTime;
      tilt.current.rotation.x = THREE.MathUtils.lerp(tilt.current.rotation.x, 1.05 + pointer.y * 0.25 + Math.sin(t * 0.6) * 0.05, 0.06);
      tilt.current.rotation.z = THREE.MathUtils.lerp(tilt.current.rotation.z, -0.25 - pointer.x * 0.3, 0.06);
      tilt.current.position.y = position[1] + Math.sin(t * 0.9) * 0.08;
    }
  });
  return (
    <group ref={tilt} position={position} scale={scale}>
      <group ref={spin}>
        <mesh>
          <cylinderGeometry args={[2, 2, 0.05, 96, 1]} />
          <meshStandardMaterial attach="material-0" color="#0b0b10" metalness={0.6} roughness={0.4} />
          <meshStandardMaterial attach="material-1" map={tex} metalness={0.35} roughness={0.32} />
          <meshStandardMaterial attach="material-2" map={tex} metalness={0.35} roughness={0.32} />
        </mesh>
      </group>
    </group>
  );
}

function dotTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, "rgba(255,255,255,1)");
  grd.addColorStop(0.35, "rgba(255,255,255,0.8)");
  grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function Particles({ count = 700 }: { count?: number }) {
  const ref = useRef<THREE.Points>(null);
  const dot = useMemo(dotTexture, []);
  const [pos, col] = useMemo(() => {
    const p = new Float32Array(count * 3);
    const c = new Float32Array(count * 3);
    const a = new THREE.Color("#22c55e");
    const b = new THREE.Color("#8b5cf6");
    const k = new THREE.Color("#f472b6");
    for (let i = 0; i < count; i++) {
      const r = 3.5 + Math.random() * 6;
      const th = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.5) * 5;
      p.set([Math.cos(th) * r, y, Math.sin(th) * r - 2], i * 3);
      const m = Math.random();
      const cc = m < 0.45 ? a : m < 0.85 ? b : k;
      c.set([cc.r, cc.g, cc.b], i * 3);
    }
    return [p, c];
  }, [count]);
  useFrame((s, d) => {
    if (!ref.current) return;
    ref.current.rotation.y += d * 0.05;
    ref.current.position.y = Math.sin(s.clock.elapsedTime * 0.3) * 0.2;
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[pos, 3]} />
        <bufferAttribute attach="attributes-color" args={[col, 3]} />
      </bufferGeometry>
      <pointsMaterial map={dot} size={0.09} vertexColors transparent opacity={0.85} sizeAttenuation depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

function Rig() {
  const { camera, pointer } = useThree();
  useFrame(() => {
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, pointer.x * 0.6, 0.04);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, 0.4 + pointer.y * 0.3, 0.04);
    camera.lookAt(0, 0, 0);
  });
  return null;
}

export default function Scene3D({
  vinyl = true,
  accent = "#22c55e",
  vinylPos = [0, 0, 0],
  vinylScale = 1,
  particles = 700,
}: {
  vinyl?: boolean;
  accent?: string;
  vinylPos?: [number, number, number];
  vinylScale?: number;
  particles?: number;
}) {
  return (
    <div className="bg-canvas" aria-hidden="true">
      <Canvas dpr={[1, 1.6]} camera={{ position: [0, 0.4, 7], fov: 45 }} gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}>
        <ambientLight intensity={0.5} />
        <pointLight position={[4, 5, 5]} intensity={60} color="#a78bfa" />
        <pointLight position={[-5, -2, 4]} intensity={40} color="#22c55e" />
        <directionalLight position={[0, 6, 3]} intensity={1.2} />
        <Particles count={particles} />
        {vinyl && <Vinyl accent={accent} position={vinylPos} scale={vinylScale} />}
        <Rig />
      </Canvas>
    </div>
  );
}
