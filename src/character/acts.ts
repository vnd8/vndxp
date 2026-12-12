// What he does when the visitor stays with him in the hero: dances, stretches, has a tea or a coffee.
// Each act is a function of the seconds since it began; it returns the arms and the body numbers it wants.
import * as THREE from 'three';
import { clamp, G, K, lerp, seg, ss, type Gesture } from './puppet';

export type ActKind = 'dance' | 'tea' | 'stretch' | 'clap' | 'coffee';
export const ACT_LEN: Record<ActKind, number> = { dance: 6.6, tea: 6.6, stretch: 3.8, clap: 6.6, coffee: 6.6 };
// The first round always opens with a dance; later rounds are shuffled.
export const FIRST_ROUND: ActKind[] = ['dance', 'tea', 'stretch', 'clap', 'coffee'];

export interface ActOut {
  far?: Gesture; // the arm away from what he presents
  near?: Gesture;
  crouch: number;
  hipX: number;
  hipRoll: number;
  chestYaw: number;
  lean: number;
  headYaw: number | null; // null = keep watching the pointer
  headPitch: number;
  headRoll: number;
  cup: { kind: 'tea' | 'coffee'; show: number; tip: number; steam: number } | null;
}

const mixG = (a: Gesture, b: Gesture, t: number) => a.map((x, i) => lerp(x, b[i], t));
const BPS = 2.1; // beats per second

const POINT_UP = K(0.12, 0.43, 0.05, { pron: 1.45, flex: -0.1, curl: 1.45, idx: 0.02, th: 1.1 });
const FIST = (y: number) => K(0.12, y, 0.2, { pron: 1.57, curl: 1.45, idx: 1.45, th: 1.0 });
const OVER = (x: number) => K(x, 0.31, 0.04, { pron: 1.2, flex: -0.15, curl: 0.06, spr: 0.22, th: 0.04 });
const CLAP = (x: number) => K(x, -0.02, 0.21, { pron: 0.15, flex: -0.15, curl: 0.05, spr: 0.08, th: 0.05 });
const STRETCH = K(0.05, 0.37, -0.02, { pron: 2.5, flex: -0.35, curl: 0.08, spr: 0.25, th: 0.05 });
// holding a cup: thumb up, fingers wrapped round it
const HOLD = K(0.1, -0.12, 0.2, { pron: 1.57, flex: 0.05, curl: 1.15, idx: 1.1, th: 0.85 });
const MOUTH = K(-0.08, 0.26, 0.29, { pron: 1.57, flex: 0.3, curl: 1.15, idx: 1.1, th: 0.85 });

export function actPose(kind: ActKind, el: number, t: number): ActOut {
  const dur = ACT_LEN[kind];
  const env = ss(seg(el, 0, 0.45)) * (1 - ss(seg(el, dur - 0.55, dur)));
  const o: ActOut = { crouch: 0, hipX: 0, hipRoll: 0, chestYaw: 0, lean: 0, headYaw: null, headPitch: 0, headRoll: 0, cup: null };

  if (kind === 'dance' || kind === 'clap') {
    const u = el * BPS; // beats so far
    const dip = 0.5 - 0.5 * Math.cos(2 * Math.PI * u); // down on every beat
    const side = Math.sin(Math.PI * u); // one side per beat
    o.crouch = env * 0.03 * dip;
    o.hipX = env * 0.045 * side;
    o.hipRoll = -env * 0.14 * side;
    o.chestYaw = env * 0.2 * Math.sin(Math.PI * u + 0.5);
    o.headRoll = env * 0.12 * Math.sin(Math.PI * u + 0.9);
    o.headPitch = env * 0.07 * dip;
    o.headYaw = 0.12 * Math.sin(Math.PI * u * 0.5);
    if (kind === 'dance') {
      const move = Math.floor(u / 4) % 3;
      if (move === 0) {
        // disco: point up, swap hands every two beats
        const up = Math.floor(u / 2) % 2 === 0;
        o.far = up ? POINT_UP : G.hip;
        o.near = up ? G.hip : POINT_UP;
      } else if (move === 1) {
        // pump both fists, one after the other
        o.far = FIST(-0.06 + 0.34 * Math.max(0, Math.sin(Math.PI * u)));
        o.near = FIST(-0.06 + 0.34 * Math.max(0, -Math.sin(Math.PI * u)));
      } else {
        // both arms up, swaying
        o.far = OVER(0.13 + 0.07 * side);
        o.near = OVER(0.13 - 0.07 * side);
      }
    } else {
      // clap on every beat, shoulders bouncing
      const c = Math.pow(Math.abs(Math.cos(Math.PI * u)), 3);
      o.far = o.near = CLAP(lerp(0.13, -0.035, c));
    }
    if (env < 1) {
      o.far = mixG(G.hang, o.far!, env);
      o.near = mixG(G.hang, o.near!, env);
    }
    return o;
  }

  if (kind === 'stretch') {
    const up = ss(seg(el, 0, 1.0)) * (1 - ss(seg(el, 2.7, 3.7)));
    const g = mixG(G.hang, STRETCH, up);
    o.far = o.near = g;
    o.lean = -0.15 * up;
    o.headPitch = -0.32 * up;
    o.headYaw = 0;
    o.headRoll = 0.05 * up * Math.sin(el * 7) * seg(el, 1.2, 2.6);
    o.crouch = -0.006 * up;
    return o;
  }

  // a tea or a coffee
  const show = ss(seg(el, 0.1, 0.55)) * (1 - ss(seg(el, dur - 0.6, dur - 0.1)));
  const lift = ss(seg(el, 0.9, 1.7)) * (1 - ss(seg(el, 3.5, 4.3)));
  const sip = ss(seg(el, 1.7, 2.1)) * (1 - ss(seg(el, 3.1, 3.5)));
  o.far = mixG(mixG(G.hang, HOLD, show), MOUTH, lift);
  o.near = G.hang;
  o.headPitch = -0.22 * sip + 0.06 * (1 - lift) * show;
  o.headYaw = 0;
  // the satisfied nod afterwards
  o.headRoll = 0.08 * seg(el, 4.3, 4.6) * (1 - seg(el, 5.3, 5.8)) * Math.sin(el * 6);
  o.lean = -0.04 * sip;
  o.cup = { kind, show, tip: sip, steam: show * (1 - lift) };
  return o;
}

// ---------- the cups ----------

// Flat colour with one hard shadow step, like the painted character.
function toon(hex: string, opacity = 1) {
  return new THREE.ShaderMaterial({
    transparent: opacity < 1,
    depthWrite: opacity >= 1,
    uniforms: { uC: { value: new THREE.Color(hex) }, uA: { value: opacity } },
    vertexShader:
      'varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 uC; uniform float uA; varying vec3 vN;
      void main(){ float l = dot(normalize(vN), normalize(vec3(-.45, .6, .7)));
        vec3 c = uC * mix(.7, 1., smoothstep(.05, .2, l)) + .08 * smoothstep(.75, .85, l);
        gl_FragColor = vec4(c, uA);
        #include <colorspace_fragment>
      }`,
  });
}
const INK = new THREE.MeshBasicMaterial({ color: '#1b0f1f', side: THREE.BackSide });

function inked(geo: THREE.BufferGeometry, mat: THREE.Material, grow = 0.07) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(geo, mat));
  const hull = new THREE.Mesh(geo, INK);
  hull.scale.setScalar(1 + grow);
  g.add(hull);
  return g;
}

// Both cups are one unit tall, standing on the origin; the caller scales them.
export function makeCups() {
  const lathe = (pts: [number, number][]) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 28);

  // Tea in a little waisted glass, the way it is poured at home.
  const tea = new THREE.Group();
  const glassPts: [number, number][] = [
    [0.001, 0],
    [0.27, 0],
    [0.3, 0.05],
    [0.235, 0.42],
    [0.26, 0.62],
    [0.36, 1],
  ];
  const glass = new THREE.Mesh(lathe(glassPts), toon('#f7efe1', 0.55));
  const hull = new THREE.Mesh(lathe(glassPts), INK);
  hull.scale.set(1.08, 1.03, 1.08);
  hull.position.y = -0.015;
  const teaPts: [number, number][] = [
    [0.001, 0.05],
    [0.26, 0.06],
    [0.215, 0.42],
    [0.24, 0.62],
    [0.31, 0.84],
    [0.001, 0.84],
  ];
  const liquid = new THREE.Mesh(lathe(teaPts), toon('#c0461f'));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.025, 6, 28), toon('#fbc344'));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 1;
  tea.add(hull, liquid, glass, rim);

  // Coffee in a fat mug with the site's maroon band.
  const coffee = new THREE.Group();
  const body = inked(new THREE.CylinderGeometry(0.4, 0.37, 0.92, 28), toon('#f7efe1'));
  body.position.y = 0.46;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.405, 0.39, 0.2, 28), toon('#952f3c'));
  band.position.y = 0.52;
  const top = new THREE.Mesh(new THREE.CircleGeometry(0.36, 28), toon('#4a2516'));
  top.rotation.x = -Math.PI / 2;
  top.position.y = 0.86;
  const handle = inked(new THREE.TorusGeometry(0.2, 0.065, 8, 20, Math.PI * 1.25), toon('#f7efe1'), 0.18);
  handle.rotation.z = -Math.PI * 0.62;
  handle.position.set(0.4, 0.48, 0);
  coffee.add(body, band, top, handle);

  // three puffs of steam
  const steam = new THREE.Group();
  const puffs: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), toon('#f7efe1', 0.5));
    puffs.push(m);
    steam.add(m);
  }

  const root = new THREE.Group();
  root.add(tea, coffee, steam);
  root.visible = false;

  return {
    root,
    tea,
    coffee,
    steamAt(t: number, amount: number, topY: number) {
      steam.visible = amount > 0.02;
      puffs.forEach((m, i) => {
        const u = (t * 0.7 + i / 3) % 1;
        m.position.set(0.12 * Math.sin(u * 7 + i * 2), topY + 0.15 + u * 1.1, 0.05 * Math.cos(u * 5 + i));
        m.scale.setScalar((0.5 + u * 1.1) * amount);
        (m.material as THREE.ShaderMaterial).uniforms.uA.value = 0.55 * amount * Math.sin(Math.PI * u);
      });
    },
    dispose() {
      root.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material as THREE.Material | undefined;
        if (mat && mat !== INK) mat.dispose();
      });
    },
  };
}
