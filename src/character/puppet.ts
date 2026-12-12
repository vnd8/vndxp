// Turns a few live numbers (walk, look direction, hand gestures, jump) into a full-body pose.
// Legs and arms are solved from foot and wrist targets, so feet stay planted and elbows bend the right way.
import * as THREE from 'three';
import type { Character, Pose } from './rig';

export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const ss = (t: number) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const X = V(1, 0, 0);
const Y = V(0, 1, 0);
const Z = V(0, 0, 1);
const qa = (ax: THREE.Vector3, a: number) => new THREE.Quaternion().setFromAxisAngle(ax, a);
const euler = (yaw: number, pitch: number, roll: number) => qa(Y, yaw).multiply(qa(X, pitch)).multiply(qa(Z, roll));

function frameQ(d: THREE.Vector3, p: THREE.Vector3) {
  const dd = d.clone().normalize();
  const pp = p.clone().addScaledVector(dd, -p.dot(dd));
  if (pp.lengthSq() < 1e-8) pp.set(dd.y, dd.z, dd.x).addScaledVector(dd, -dd.dot(V(dd.y, dd.z, dd.x)));
  pp.normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(dd, pp, dd.clone().cross(pp)));
}
// Rotation that carries the rest frame (direction, pole) onto the wanted one.
const aim = (rd: THREE.Vector3, rp: THREE.Vector3, d: THREE.Vector3, p: THREE.Vector3) => frameQ(d, p).multiply(frameQ(rd, rp).invert());

function ik2(R: THREE.Vector3, T: THREE.Vector3, a: number, b: number, pole: THREE.Vector3) {
  const v = T.clone().sub(R);
  const L = clamp(v.length(), Math.abs(a - b) + 1e-3, (a + b) * 0.999);
  const dir = v.normalize();
  const x = (a * a - b * b + L * L) / (2 * L);
  const h = Math.sqrt(Math.max(0, a * a - x * x));
  const pp = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize();
  return { mid: R.clone().addScaledVector(dir, x).addScaledVector(pp, h), end: R.clone().addScaledVector(dir, L), bend: pp };
}
const softmin = (k: number, ...xs: number[]) => -Math.log(xs.reduce((s, x) => s + Math.exp(-k * x), 0)) / k;

// A hand gesture for a +X arm, in chest space: wrist position (out, up, forward) and the hand's shape.
//   pron  how far the palm is turned: 0 = palm away from the elbow, 1.57 = thumb up, 3 = palm down
//   flex  wrist bend towards the palm (negative = bent back)      free  1 = the arm swings with the walk
//   curl  the three outer fingers, idx the index finger, th the thumb (0 straight .. 1.5 closed)      spr  fingers fanned apart
export type Gesture = number[];
interface Hand {
  pron?: number;
  flex?: number;
  free?: number;
  curl?: number;
  idx?: number;
  th?: number;
  spr?: number;
}
export const K = (x: number, y: number, z: number, o: Hand = {}): Gesture => [
  x,
  y,
  z,
  o.pron ?? 1.5,
  o.flex ?? 0,
  o.free ?? 0,
  o.curl ?? 0.25,
  o.idx ?? o.curl ?? 0.25,
  o.th ?? 0.3,
  o.spr ?? 0.04,
];

export const G = {
  hang: K(0.07, -0.3, 0.03, { pron: 1.35, free: 1, curl: 0.55, idx: 0.4, th: 0.35 }),
  run: K(0.1, -0.17, 0.1, { pron: 1.5, free: 1.7, curl: 1.2, idx: 1.2, th: 0.8 }),
  // open hand out to the side, palm up: "here is the work"
  present: K(0.3, -0.02, 0.07, { pron: 0.25, flex: -0.28, curl: 0.08, spr: 0.14, th: 0.08 }),
  // hand up beside the head, palm to the visitor
  wave: K(0.2, 0.17, 0.1, { pron: 1.35, flex: -0.1, curl: 0.04, spr: 0.2, th: 0.02 }),
  thumb: K(0.15, -0.05, 0.27, { pron: 1.57, flex: 0.05, curl: 1.5, idx: 1.5, th: -0.15 }),
  up: K(0.2, 0.3, 0.04, { pron: 1.3, flex: -0.15, curl: 0.08, spr: 0.2, th: 0.05 }),
  hip: K(0.13, -0.2, 0.0, { pron: 2.6, flex: 0.5, curl: 0.5, idx: 0.4, th: 0.3 }),
  grab: K(0.03, 0.36, 0.02, { pron: 1.5, flex: 0, curl: 1.45, idx: 1.45, th: 1.0 }),
};

export interface Drive {
  t: number; // seconds
  dt: number;
  walk: number; // 0 standing .. 1 walking
  phase: number; // steps taken so far
  headYaw: number;
  headPitch: number;
  headRoll: number;
  chestYaw: number;
  lean: number; // forward lean of the chest
  crouch: number; // metres the hips drop (knees bend)
  air: number; // 0..1 in the air: the legs tuck up
  hang: number; // 0..1 held by the playhead: the legs dangle
  armL: Gesture; // his left arm (+X, the visitor's right)
  armR: Gesture;
  wave: number; // 0..1 how much the waving arm rocks
  waveSide: number; // which arm waves: 1 = his left, -1 = his right
  hipX?: number; // metres the hips shift sideways (dancing), feet stay planted
  hipRoll?: number; // hips tilt side to side
}

const STANCE = 0.62; // share of a step cycle the foot is on the ground
const STRIDE = 0.2; // metres a foot travels under the body in one stance

export function makePuppet(ch: Character) {
  const R = ch.restP;
  const b = (n: string) => R[n];
  const restDir = (a: string, c: string) => b(c).clone().sub(b(a));
  const LEG = (s: number) => {
    const n = s > 0 ? 'L' : 'R';
    return { th: 'thigh' + n, sh: 'shin' + n, ft: 'foot' + n };
  };
  const ARM = (s: number) => {
    const n = s > 0 ? 'L' : 'R';
    return { up: 'upperarm' + n, fo: 'forearm' + n, ha: 'hand' + n };
  };
  // The arm targets trail the gesture a little, the fingers a little more.
  const prev: Record<number, { g: Gesture; gf: Gesture; off: THREE.Vector3 | null }> = {
    1: { g: [...G.hang], gf: [...G.hang], off: null },
    [-1]: { g: [...G.hang], gf: [...G.hang], off: null },
  };

  return function pose(d: Drive): { D: Pose; hipsOff: THREE.Vector3 } {
    const { t, walk: wa } = d;
    const ph = d.phase;
    const cs = Math.cos(Math.PI * ph);
    const sn = Math.sin(Math.PI * ph);
    const stand = 1 - wa;
    const D: Pose = {};

    // hips
    const hipYaw = 0.1 * cs * wa + 0.08 * d.headYaw + 0.25 * d.chestYaw;
    const Dh = euler(hipYaw, 0.05 * wa + 0.3 * d.lean, -0.045 * sn * wa + (d.hipRoll ?? 0));
    const hp = b('hips')
      .clone()
      .add(V(-0.014 * sn * wa + stand * 0.01 * Math.sin(t * 0.9) + (d.hipX ?? 0), 0, 0.012 * wa));

    // feet: each walks its own cycle, half a cycle apart
    const feet: Record<number, { a: THREE.Vector3; pitch: number; la: number; lb: number }> = {};
    const reach: number[] = [];
    for (const s of [1, -1]) {
      const n = LEG(s);
      const u = (((ph / 2 + (s > 0 ? 0 : 0.5)) % 1) + 1) % 1;
      let z: number;
      let lift = 0;
      let pitch: number;
      if (u < STANCE) {
        z = STRIDE * (0.5 - u / STANCE);
        pitch = 0.3 * ss(seg(u, STANCE - 0.16, STANCE)) - 0.2 * (1 - ss(seg(u, 0, 0.1)));
      } else {
        const v = (u - STANCE) / (1 - STANCE);
        z = STRIDE * (-0.5 + ss(v));
        lift = 0.05 * Math.sin(Math.PI * Math.pow(v, 0.85));
        pitch = lerp(0.3, -0.2, ss(v)) + 0.25 * Math.sin(Math.PI * v);
      }
      const a = b(n.ft).clone();
      a.z += z * wa;
      a.y += lift * wa;
      pitch *= wa;
      // in the air the knees come up; held by the playhead the legs hang and swing
      a.y += 0.1 * d.air;
      a.z += 0.07 * d.air * (s > 0 ? 1 : 0.4);
      a.z += d.hang * 0.05 * Math.sin(t * 3.1 + s);
      pitch += 0.55 * d.hang + 0.35 * d.air;
      const j = hp.clone().add(restDir('hips', n.th).applyQuaternion(Dh));
      const la = restDir(n.th, n.sh).length();
      const lb = restDir(n.sh, n.ft).length();
      const h2 = (a.x - j.x) ** 2 + (a.z - j.z) ** 2;
      reach.push(a.y + Math.sqrt(Math.max(1e-4, ((la + lb) * 0.985) ** 2 - h2)) - (j.y - hp.y));
      feet[s] = { a, pitch, la, lb };
    }
    const nominal = b('hips').y - 0.014 - 0.018 * wa + wa * 0.009 * Math.cos(2 * Math.PI * ph) - d.crouch + stand * 0.003 * Math.sin(t * 1.9);
    const loose = Math.max(d.air, d.hang);
    hp.y = lerp(softmin(70, nominal, reach[0], reach[1]), nominal, loose);
    D.hips = Dh;

    // spine and chest
    const Dc = euler(-0.05 * cs * wa + 0.3 * d.headYaw + d.chestYaw, 0.12 * wa + d.lean + 0.012 * Math.sin(t * 1.9 + 1), 0.018 * sn * wa);
    D.chest = Dc;
    D.spine = Dh.clone().slerp(Dc, 0.5);
    const pSpine = hp.clone().add(restDir('hips', 'spine').applyQuaternion(Dh));
    const pChest = pSpine.clone().add(restDir('spine', 'chest').applyQuaternion(D.spine));

    // head
    const Dhead = euler(d.headYaw, d.headPitch + 0.02 * wa, d.headRoll + stand * 0.035 * Math.sin(t * 1.7 + 0.4));
    D.head = Dhead;
    D.neck = Dc.clone().slerp(Dhead, 0.5);

    // legs
    for (const s of [1, -1]) {
      const { a, pitch, la, lb } = feet[s];
      const n = LEG(s);
      const j = hp.clone().add(restDir('hips', n.th).applyQuaternion(Dh));
      const pole = V(s * 0.12, 0, 1).applyAxisAngle(Y, 0.4 * hipYaw);
      const k = ik2(j, a, la, lb, pole);
      D[n.th] = aim(restDir(n.th, n.sh), Z, k.mid.clone().sub(j), k.bend);
      D[n.sh] = aim(restDir(n.sh, n.ft), Z, k.end.clone().sub(k.mid), k.bend);
      D[n.ft] = euler(0, pitch, 0);
    }

    // arms, hands and fingers
    const kArm = 1 - Math.exp(-d.dt * 11);
    const kFin = 1 - Math.exp(-d.dt * 8);
    for (const s of [1, -1]) {
      const target = s > 0 ? d.armL : d.armR;
      const st = prev[s];
      for (let i = 0; i < target.length; i++) {
        st.g[i] += (target[i] - st.g[i]) * kArm;
        st.gf[i] += (target[i] - st.gf[i]) * kFin;
      }
      const g = st.g;
      const gf = st.gf;
      const n = ARM(s);
      const N = s > 0 ? 'L' : 'R';
      const sw = s * cs * wa * g[5];
      const off = V(s * g[0], g[1] + 0.02 * Math.abs(sw), g[2] + 0.1 * sw);
      if (s === d.waveSide && d.wave > 0) {
        // the wave: the wrist rocks side to side over the elbow
        off.x += d.wave * 0.07 * Math.sin(t * 9.5);
        off.z += 0;
        off.y += d.wave * 0.012 * Math.cos(t * 19);
      }
      // how fast the wrist moves: the hand trails behind it
      const vel = st.off && d.dt > 0 ? off.clone().sub(st.off).multiplyScalar(1 / d.dt).applyQuaternion(Dc) : V();
      st.off = off.clone();
      const S = pChest.clone().add(restDir('chest', n.up).applyQuaternion(Dc));
      const W = S.clone().add(off.applyQuaternion(Dc));
      const hi = clamp((g[1] + 0.12) / 0.25);
      const pole = V(s * (0.45 + 0.5 * hi), -0.8 + 0.5 * hi, -0.5).applyQuaternion(Dc);
      const la = restDir(n.up, n.fo).length();
      const lb = restDir(n.fo, n.ha).length();
      const k = ik2(S, W, la, lb, pole);
      const dF = k.end.clone().sub(k.mid).normalize();
      D[n.up] = aim(restDir(n.up, n.fo), V(0, 0, -1), k.mid.clone().sub(S), k.bend);
      const Df = aim(restDir(n.fo, n.ha), V(0, 0, -1), dF, k.bend);
      D[n.fo] = Df;
      // the hand at rest: fingers along dR, thumb edge up (eR), palm facing forward (nR)
      const dR = restDir(n.fo, n.ha).normalize();
      const nR = V(0, 0, 1);
      const eR = Y.clone().addScaledVector(dR, -dR.y).normalize();
      const Db = qa(dF, s * g[3]).multiply(Df); // turn the palm
      const nW = nR.clone().applyQuaternion(Db);
      const eW = eR.clone().applyQuaternion(Db);
      const dW = dR.clone().applyQuaternion(Db);
      const drag = clamp(0.3 * vel.dot(nW), -0.5, 0.5);
      const dragE = clamp(0.22 * vel.dot(eW), -0.3, 0.3);
      const Dhand = qa(dW.clone().cross(nW).normalize(), g[4] - drag)
        .multiply(qa(dW.clone().cross(eW).normalize(), -dragE))
        .multiply(Db);
      D[n.ha] = Dhand;
      // fingers: f3 is the index, f0 the little finger
      const sprAx = dR.clone().cross(eR).normalize();
      for (let i = 0; i < 4; i++) {
        const fd = restDir('f' + i + 'a' + N, 'f' + i + 'b' + N).normalize();
        const ax = fd.clone().cross(nR).normalize();
        const c = clamp((i === 3 ? gf[7] : gf[6] * (1 + 0.12 * (2 - i))) - 0.5 * drag + 0.03 * Math.sin(t * 2.3 + i * 1.3 + s), -0.15, 1.6);
        const base = Dhand.clone().multiply(qa(sprAx, (gf[9] * (i - 1.5)) / 1.5));
        D['f' + i + 'a' + N] = base.clone().multiply(qa(ax, c * 0.85));
        D['f' + i + 'b' + N] = base.clone().multiply(qa(ax, c * 1.85));
      }
      const td = restDir('tha' + N, 'thb' + N).normalize();
      const tx = td.clone().cross(nR.clone().addScaledVector(eR, -0.5).addScaledVector(dR, 0.4)).normalize();
      D['tha' + N] = Dhand.clone().multiply(qa(tx, gf[8] * 0.7));
      D['thb' + N] = Dhand.clone().multiply(qa(tx, gf[8] * 1.5));
    }
    return { D, hipsOff: hp.clone().sub(b('hips')) };
  };
}
