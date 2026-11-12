"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/** Una pieza elegida: id de la opción (p. ej. "viento") y color hex. */
export interface Piece {
  id: string;
  hex: string;
}
export interface Spec {
  top?: Piece | null;
  bottom?: Piece | null;
  sleeves?: Piece | null;
  cap?: Piece | null;
}

type P = [number, number][]; // [coordenada, radio]

// ───────── Perfiles del cuerpo (metros; figura de ~1.72 m) ─────────
const TORSO: P = [[0.8, 0.152], [0.86, 0.168], [0.93, 0.18], [1.0, 0.162], [1.07, 0.135], [1.14, 0.14], [1.22, 0.158], [1.28, 0.172], [1.335, 0.182], [1.385, 0.17], [1.42, 0.115], [1.44, 0.07]];
const LEG: P = [[0.02, 0.03], [0.08, 0.031], [0.15, 0.04], [0.28, 0.05], [0.38, 0.044], [0.48, 0.046], [0.55, 0.054], [0.65, 0.07], [0.76, 0.082], [0.86, 0.088], [0.95, 0.09]];
const ARM: P = [[-0.62, 0.031], [-0.54, 0.034], [-0.42, 0.043], [-0.32, 0.046], [-0.12, 0.057], [0, 0.058], [0.03, 0.052], [0.055, 0.034], [0.068, 0.0]];
const TORSO_DEPTH = 0.68;

// Altura del ruedo (short/legging) y del borde del top, por opción
const HEM: Record<string, number> = { alba: 0.66, viento: 0.58, biker: 0.47, capri: 0.36, luna: 0.07 };
const TOP: Record<string, [number, number]> = { estela: [1.2, 1.335], brisa: [1.12, 1.335], sol: [1.05, 1.335] };
const SLEEVE_END: Record<string, number> = { halo: -0.62, luz: -0.24 };

function dense(pts: P, n = 90): THREE.Vector2[] {
  return new THREE.SplineCurve(pts.map(([y, r]) => new THREE.Vector2(r, y))).getPoints(n);
}
function radiusAt(d: THREE.Vector2[], y: number): number {
  if (y <= d[0].y) return d[0].x;
  for (let i = 1; i < d.length; i++) {
    if (d[i].y >= y) {
      const a = d[i - 1], b = d[i];
      const t = (y - a.y) / Math.max(1e-6, b.y - a.y);
      return a.x + (b.x - a.x) * t;
    }
  }
  return d[d.length - 1].x;
}
const DT = dense(TORSO), DL = dense(LEG), DA = dense(ARM);

function bodyGeo(d: THREE.Vector2[], seg = 72) {
  return new THREE.LatheGeometry(d, seg);
}
function shellGeo(d: THREE.Vector2[], y0: number, y1: number, grow: number, off: number, steps = 30, seg = 72) {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= steps; i++) {
    const y = y0 + ((y1 - y0) * i) / steps;
    pts.push(new THREE.Vector2(radiusAt(d, y) * grow + off, y));
  }
  return new THREE.LatheGeometry(pts, seg);
}

const SKIN = "#a8714f";
const fabric = (hex: string) =>
  new THREE.MeshPhysicalMaterial({
    color: hex,
    roughness: 0.62,
    sheen: 0.8,
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color(hex).lerp(new THREE.Color("#ffffff"), 0.35),
    side: THREE.DoubleSide,
  });
const GOLD = new THREE.MeshStandardMaterial({ color: "#d9a58f", metalness: 0.9, roughness: 0.32 });

function starGeo(size: number) {
  const s = new THREE.Shape();
  const R = size, r = size * 0.18;
  s.moveTo(0, R);
  const k = 0.55;
  s.quadraticCurveTo(r * k, r * k, R, 0);
  s.quadraticCurveTo(r * k, -r * k, 0, -R);
  s.quadraticCurveTo(-r * k, -r * k, -R, 0);
  s.quadraticCurveTo(-r * k, r * k, 0, R);
  return new THREE.ShapeGeometry(s, 12);
}

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, shadows = true) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = shadows;
  m.receiveShadow = shadows;
  return m;
}

// ───────── Figura ─────────
interface Rig {
  figure: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  garments: THREE.Group;
  bun: THREE.Mesh;
  hair: THREE.Mesh;
}

function buildFigure(): Rig {
  const figure = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: SKIN, roughness: 0.58, metalness: 0 });

  const torso = mesh(bodyGeo(DT), skin);
  torso.scale.z = TORSO_DEPTH;
  figure.add(torso);

  const neck = mesh(new THREE.CylinderGeometry(0.043, 0.05, 0.14, 32), skin);
  neck.position.y = 1.47;
  figure.add(neck);

  const head = mesh(new THREE.SphereGeometry(1, 48, 32), skin);
  head.scale.set(0.088, 0.112, 0.098);
  head.position.set(0, 1.59, 0.004);
  figure.add(head);

  const hairMat = new THREE.MeshStandardMaterial({ color: "#2b1a12", roughness: 0.55 });
  const hair = mesh(new THREE.SphereGeometry(1, 48, 32, 0, Math.PI * 2, 0, Math.PI * 0.64), hairMat);
  hair.scale.set(0.094, 0.12, 0.106);
  hair.position.set(0, 1.598, -0.004);
  figure.add(hair);
  const bun = mesh(new THREE.SphereGeometry(0.046, 32, 24), hairMat);
  bun.position.set(0, 1.69, -0.05);
  figure.add(bun);

  for (const sx of [-1, 1]) {
    const leg = mesh(bodyGeo(DL), skin);
    leg.position.set(sx * 0.092, 0, 0);
    leg.scale.z = 0.95;
    figure.add(leg);
    const shoe = mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.MeshStandardMaterial({ color: "#f3efea", roughness: 0.5 }));
    shoe.scale.set(0.046, 0.036, 0.115);
    shoe.position.set(sx * 0.094, 0.036, 0.04);
    figure.add(shoe);
    const sole = mesh(new THREE.BoxGeometry(0.09, 0.012, 0.22), new THREE.MeshStandardMaterial({ color: "#b89a84", roughness: 0.8 }));
    sole.position.set(sx * 0.094, 0.006, 0.04);
    figure.add(sole);
  }

  const mkArm = (sx: number) => {
    const g = new THREE.Group();
    g.position.set(sx * 0.205, 1.365, 0);
    g.rotation.z = sx * 0.1;
    const arm = mesh(bodyGeo(DA, 48), skin);
    g.add(arm);
    const hand = mesh(new THREE.SphereGeometry(1, 24, 18), skin);
    hand.scale.set(0.032, 0.06, 0.02);
    hand.position.set(0, -0.665, 0);
    g.add(hand);
    figure.add(g);
    return g;
  };
  const armL = mkArm(-1), armR = mkArm(1);

  const garments = new THREE.Group();
  figure.add(garments);
  return { figure, armL, armR, garments, bun, hair };
}

function disposeGroup(g: THREE.Object3D) {
  g.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    const mat = m.material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
    else mat?.dispose();
  });
}

function addGarments(rig: Rig, spec: Spec) {
  const gar = rig.garments;
  while (gar.children.length) {
    const c = gar.children[0];
    gar.remove(c);
    disposeGroup(c);
  }
  [rig.armL, rig.armR].forEach((a) => {
    a.children.filter((c) => c.userData.sleeve).forEach((c) => { a.remove(c); disposeGroup(c); });
  });

  // Parte de abajo: cadera + piernas hasta el ruedo
  if (spec.bottom) {
    const mat = fabric(spec.bottom.hex);
    const hem = HEM[spec.bottom.id] ?? 0.5;
    const hips = mesh(shellGeo(DT, 0.8, 1.07, 1.04, 0.003), mat);
    hips.scale.z = TORSO_DEPTH;
    gar.add(hips);
    const band = mesh(shellGeo(DT, 1.03, 1.075, 1.062, 0.004, 6), mat);
    band.scale.z = TORSO_DEPTH;
    gar.add(band);
    for (const sx of [-1, 1]) {
      const leg = mesh(shellGeo(DL, hem, 0.95, 1.05, 0.003, 36), mat);
      leg.position.set(sx * 0.092, 0, 0);
      leg.scale.z = 0.95;
      gar.add(leg);
    }
    const star = new THREE.Mesh(starGeo(0.016), GOLD);
    star.position.set(0.085, 0.995, 0.127);
    gar.add(star);
  }

  // Parte de arriba
  if (spec.top) {
    const mat = fabric(spec.top.hex);
    const [y0, y1] = TOP[spec.top.id] ?? TOP.estela;
    const t = mesh(shellGeo(DT, y0, y1, 1.045, 0.003, 30), mat);
    t.scale.z = TORSO_DEPTH;
    gar.add(t);
    for (const sx of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.075, y1 - 0.012, 0.118),
        new THREE.Vector3(sx * 0.1, 1.43, 0.034),
        new THREE.Vector3(sx * 0.098, 1.335, -0.105),
      ]);
      gar.add(mesh(new THREE.TubeGeometry(curve, 24, 0.0075, 8), mat));
    }
    const star = new THREE.Mesh(starGeo(0.018), GOLD);
    star.position.set(0, y1 - 0.05, 0.131);
    gar.add(star);
  }

  // Mangas (hijas de cada brazo para que lo acompañen)
  if (spec.sleeves) {
    const end = SLEEVE_END[spec.sleeves.id] ?? -0.6;
    for (const a of [rig.armL, rig.armR]) {
      const s = mesh(shellGeo(DA, end, 0.068, 1.08, 0.004, 28, 48), fabric(spec.sleeves.hex));
      s.userData.sleeve = true;
      a.add(s);
    }
  }

  // Gorra
  rig.bun.visible = !spec.cap;
  rig.hair.visible = !(spec.cap && (spec.cap.id === "clasica" || spec.cap.id === "bucket"));
  if (spec.cap) {
    const mat = fabric(spec.cap.hex);
    const cap = new THREE.Group();
    cap.position.set(0, 1.615, 0.002);
    const id = spec.cap.id;
    if (id === "bucket") {
      const crown = mesh(new THREE.CylinderGeometry(0.1, 0.114, 0.15, 48, 1, true), mat);
      crown.position.y = 0.03;
      cap.add(crown);
      const top = mesh(new THREE.CircleGeometry(0.1, 40), mat);
      top.rotation.x = -Math.PI / 2;
      top.position.y = 0.105;
      cap.add(top);
      const brim = mesh(new THREE.CylinderGeometry(0.2, 0.114, 0.035, 56, 1, true), mat);
      brim.position.y = -0.052;
      cap.add(brim);
    } else {
      if (id === "clasica") {
        const crown = mesh(new THREE.SphereGeometry(1, 48, 28, 0, Math.PI * 2, 0, Math.PI * 0.53), mat);
        crown.scale.set(0.112, 0.106, 0.12);
        crown.position.y = -0.012;
        cap.add(crown);
        const btn = mesh(new THREE.SphereGeometry(0.011, 16, 12), mat);
        btn.position.y = 0.092;
        cap.add(btn);
        const cs = new THREE.Mesh(starGeo(0.016), GOLD);
        cs.position.set(0, 0.03, 0.126);
        cap.add(cs);
      } else {
        const band = mesh(new THREE.CylinderGeometry(0.108, 0.108, 0.04, 48, 1, true), mat);
        band.position.y = -0.026;
        band.scale.z = 1.08;
        cap.add(band);
      }
      const brim = mesh(new THREE.CylinderGeometry(0.112, 0.112, 0.007, 48, 1, false, -Math.PI / 2, Math.PI), mat);
      brim.scale.set(1, 1, 1.22);
      brim.position.set(0, -0.026, 0.05);
      brim.rotation.x = 0.14;
      cap.add(brim);
    }
    gar.add(cap);
  }
}

const VIEWS = { frente: 0, perfil: Math.PI / 2, espalda: Math.PI } as const;

export default function Mannequin3D({ spec }: { spec: Spec }) {
  const host = useRef<HTMLDivElement>(null);
  const rigRef = useRef<Rig | null>(null);
  const ctl = useRef({ yaw: 0.35, target: null as number | null, auto: true, dragging: false, lastX: 0, vel: 0, idleAt: 0 });
  const [auto, setAuto] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.appendChild(renderer.domElement);
    renderer.domElement.style.cssText = "width:100%;height:100%;display:block;touch-action:pan-y;cursor:grab";

    const scene = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.55;

    const key = new THREE.DirectionalLight(0xfff1e6, 2.3);
    key.position.set(2.2, 3.2, 3);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -1.2, right: 1.2, top: 2.2, bottom: -0.4, near: 0.5, far: 9 });
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xffc9d6, 1.5);
    rim.position.set(-2.5, 2, -2.5);
    scene.add(rim);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xe7d4c6, 0.5));

    // Plataforma de pasarela
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.05, 80), new THREE.MeshStandardMaterial({ color: "#eadccf", roughness: 0.75 }));
    pod.position.y = -0.025;
    pod.receiveShadow = true;
    scene.add(pod);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.008, 12, 96), new THREE.MeshStandardMaterial({ color: "#c48b76", metalness: 0.9, roughness: 0.3 }));
    ring.rotation.x = Math.PI / 2;
    scene.add(ring);

    const rig = buildFigure();
    rig.figure.traverse((o) => ((o as THREE.Mesh).isMesh ? ((o as THREE.Mesh).castShadow = true) : undefined));
    scene.add(rig.figure);
    rigRef.current = rig;
    addGarments(rig, spec);

    const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 50);
    camera.position.set(0, 0.98, 5.0);
    camera.lookAt(0, 0.84, 0);

    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();

    // Interacción: arrastrar para girar
    const c = ctl.current;
    const dom = renderer.domElement;
    const down = (e: PointerEvent) => { c.dragging = true; c.lastX = e.clientX; c.vel = 0; c.target = null; dom.setPointerCapture(e.pointerId); dom.style.cursor = "grabbing"; };
    const move = (e: PointerEvent) => { if (!c.dragging) return; const dx = e.clientX - c.lastX; c.lastX = e.clientX; c.yaw += dx * 0.011; c.vel = dx * 0.011; };
    const up = () => { c.dragging = false; c.idleAt = performance.now() + 2500; dom.style.cursor = "grab"; };
    dom.addEventListener("pointerdown", down);
    dom.addEventListener("pointermove", move);
    dom.addEventListener("pointerup", up);
    dom.addEventListener("pointercancel", up);

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const clock = new THREE.Clock();
    let raf = 0;
    const loop = () => {
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      if (c.target !== null) {
        let d = c.target - c.yaw;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        c.yaw += d * Math.min(1, dt * 5);
        if (Math.abs(d) < 0.005) c.target = null;
      } else if (!c.dragging) {
        c.yaw += c.vel; c.vel *= 0.93;
        if (c.auto && !reduce && performance.now() > c.idleAt) c.yaw += dt * 0.55;
      }
      rig.figure.rotation.y = c.yaw;
      if (!reduce) {
        rig.figure.position.y = Math.sin(t * 2.2) * 0.004;
        rig.figure.rotation.z = Math.sin(t * 1.1) * 0.012;
        rig.armL.rotation.x = Math.sin(t * 1.6) * 0.06;
        rig.armR.rotation.x = -Math.sin(t * 1.6) * 0.06;
      }
      renderer.render(scene, camera);
      raf = requestAnimationFrame(loop);
    };
    loop();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      dom.removeEventListener("pointerdown", down);
      dom.removeEventListener("pointermove", move);
      dom.removeEventListener("pointerup", up);
      dom.removeEventListener("pointercancel", up);
      disposeGroup(scene);
      pm.dispose();
      renderer.dispose();
      el.removeChild(renderer.domElement);
      rigRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const key = JSON.stringify(spec);
  useEffect(() => {
    if (rigRef.current) addGarments(rigRef.current, spec);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => { ctl.current.auto = auto; }, [auto]);

  const snap = (to: number) => { ctl.current.target = to; ctl.current.auto = false; setAuto(false); };

  if (failed) {
    return <div className="flex h-full w-full items-center justify-center p-6 text-center text-sm text-bordo/70">Tu dispositivo no puede mostrar la vista 3D. Usa la vista con foto.</div>;
  }
  return (
    <div className="relative h-full w-full">
      <div ref={host} className="h-full w-full" />
      <div className="absolute inset-x-0 bottom-1 flex flex-wrap items-center justify-center gap-1.5 text-[0.65rem] font-semibold uppercase tracking-[0.14em]">
        {(Object.keys(VIEWS) as (keyof typeof VIEWS)[]).map((v) => (
          <button key={v} type="button" onClick={() => snap(VIEWS[v])} className="rounded-full border border-bordo/25 bg-white/75 px-3 py-1.5 text-bordo backdrop-blur transition hover:bg-bordo hover:text-white">{v}</button>
        ))}
        <button type="button" onClick={() => setAuto((a) => !a)} aria-pressed={auto} className={`rounded-full border px-3 py-1.5 backdrop-blur transition ${auto ? "border-bordo bg-bordo text-white" : "border-bordo/25 bg-white/75 text-bordo"}`}>
          {auto ? "Pasarela ▶" : "Pasarela ❚❚"}
        </button>
      </div>
    </div>
  );
}
