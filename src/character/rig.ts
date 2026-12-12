// The skeleton character: loads /skeleton.glb, gives it the ink outline and a live flame,
// and poses its bones from absolute rotations.
// Character space: +Y up, he faces +Z, his left hand is +X (so the flame, on his right, is at -X).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const INK = '#141118';
const FIRE_INK = '#9A1F08';
// One-bone parts become plain meshes on that bone.
const RIGID: Record<string, string> = { Skull: 'head', Flame: 'head', FlameGlow: 'head' };
const lin = (h: string) => new THREE.Color(h);

const NOISE = `
float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(mix(h3(i), h3(i+vec3(1,0,0)), f.x), mix(h3(i+vec3(0,1,0)), h3(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i+vec3(0,0,1)), h3(i+vec3(1,0,1)), f.x), mix(h3(i+vec3(0,1,1)), h3(i+vec3(1,1,1)), f.x), f.y), f.z); }`;
// The tongues lick: tips move, bases stay; the whole flame grows with uPow.
const WOBBLE = `
uniform float uT, uPow; uniform vec3 uBase;
vec3 lick(vec3 p, float heat){
  float w = 1. - heat; w = w*w*(.55 + .45*w);
  vec3 q = p;
  q.y = uBase.y + (p.y - uBase.y) * (1. + .22*(uPow - 1.)*smoothstep(0., .5, w));
  q.x += w * (.040*sin(uT*8.3 + p.y*13.) + .022*sin(uT*13.7 + p.y*21. + 1.7) - .030*(uPow - 1.));
  q.z += w * (.032*sin(uT*9.9 + p.y*16. + .6) + .016*sin(uT*17.1 + p.x*19.));
  q.y += w * (.030*sin(uT*6.7 + p.x*11. + p.z*7.));
  return q;
}`;

type U = Record<string, THREE.IUniform>;

function flameMaterial(u: U) {
  const stops: [number, string][] = [
    [0.05, '#C2260F'],
    [0.24, '#F2401A'],
    [0.42, '#FF8A12'],
    [0.58, '#FFA81E'],
    [0.76, '#FFCF24'],
    [0.97, '#FFE45C'],
  ];
  return new THREE.ShaderMaterial({
    uniforms: { ...u, uCol: { value: stops.map((s) => lin(s[1])) }, uPos: { value: stops.map((s) => s[0]) } },
    vertexShader: `attribute float _heat; varying float vHeat; varying vec3 vN, vV, vP; ${WOBBLE}
      void main(){ vec3 p = lick(position, _heat); vHeat = _heat; vP = position;
        vec4 mv = modelViewMatrix * vec4(p, 1.); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uCol[6]; uniform float uPos[6]; uniform float uT, uPow; varying float vHeat; varying vec3 vN, vV, vP; ${NOISE}
      void main(){ float facing = abs(dot(normalize(vN), normalize(vV)));
        float n = vn(vec3(vP.x*15., vP.y*4.5 - uT*2.2, vP.z*15.));
        float t = vHeat*.44 + facing*.40 + n*.26 - .13 + .10*(uPow - 1.);
        vec3 c = uCol[0];
        for (int i = 0; i < 5; i++) c = mix(c, uCol[i+1], smoothstep(uPos[i], uPos[i+1], t));
        gl_FragColor = vec4(c * (1.05 + .25*(uPow - 1.)), 1.);
        #include <colorspace_fragment>
      }`,
  });
}
function flameHull(u: U, thick: number) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { ...u, uThick: { value: thick }, uInk: { value: lin(FIRE_INK) } },
    vertexShader: `attribute float _heat, _ow; uniform float uThick; ${WOBBLE}
      void main(){ vec3 p = lick(position, _heat) + normal * (uThick * _ow); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    fragmentShader: `uniform vec3 uInk; void main(){ gl_FragColor = vec4(uInk, 1.);
      #include <colorspace_fragment>
    }`,
  });
}
// Soft halo shell round the flame: clear in the middle, strongest in a ring, gone at the edge.
function glowMaterial(u: U) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { ...u, uGlow: { value: lin('#FFB04A') } },
    vertexShader: `varying vec3 vN, vV; ${WOBBLE}
      void main(){ vec3 p = lick(position, .55); vec4 mv = modelViewMatrix * vec4(p, 1.); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uGlow; uniform float uPow; varying vec3 vN, vV;
      void main(){ float w = 1. - abs(dot(normalize(vN), normalize(vV)));
        float a = smoothstep(.30, .56, w) * pow(1. - w, 1.2) * .8 * (.8 + .5*(uPow - 1.));
        gl_FragColor = vec4(uGlow * 1.15, clamp(a, 0., 1.));
        #include <colorspace_fragment>
      }`,
  });
}
// Inverted hull: back faces pushed out along the normal by thickness x the per-vertex outline weight.
// Weight 0 means no ink (the eye holes).
function hullMaterial(color: string, thick: number) {
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uThick = { value: thick };
    sh.vertexShader =
      'attribute float _ow; uniform float uThick; varying float vOw;\n' +
      sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * (uThick * _ow); vOw = _ow;');
    sh.fragmentShader =
      'varying float vOw;\n' +
      sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if (vOw < .04) discard;');
  };
  return m;
}

export type Pose = Record<string, THREE.Quaternion>;

export interface Character {
  group: THREE.Group;
  bones: Record<string, THREE.Bone>;
  restP: Record<string, THREE.Vector3>;
  applyPose(D: Pose, hipsOff?: THREE.Vector3): void;
  flame(t: number, power: number): void;
  dispose(): void;
}

export async function loadCharacter(url: string, thick = 0.011): Promise<Character> {
  const gltf = await new GLTFLoader().loadAsync(url);
  const group = new THREE.Group();
  group.add(gltf.scene);
  group.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const rel = (o: THREE.Object3D) => new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
  const bones: Record<string, THREE.Bone> = {};
  const restQ: Record<string, THREE.Quaternion> = {};
  const restP: Record<string, THREE.Vector3> = {};
  const parentQ: Record<string, THREE.Quaternion | null> = {};
  const restLocalP: Record<string, THREE.Vector3> = {};
  gltf.scene.traverse((o) => {
    if ((o as THREE.Bone).isBone) {
      o.name = o.name.replace(/[._]/g, '');
      bones[o.name] = o as THREE.Bone;
    }
  });
  const dec = (m: THREE.Matrix4) => {
    const p = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    m.decompose(p, q, s);
    return [p, q, s] as const;
  };
  const isBone = (o: THREE.Object3D | null): o is THREE.Bone => !!o && (o as THREE.Bone).isBone;
  for (const [n, b] of Object.entries(bones)) {
    const [p, q] = dec(rel(b));
    restP[n] = p;
    restQ[n] = q;
    // Only the root bone hangs from a non-bone.
    parentQ[n] = isBone(b.parent) ? null : dec(rel(b.parent!))[1];
    restLocalP[n] = b.position.clone();
  }
  const fu: U = { uT: { value: 0 }, uPow: { value: 1 }, uBase: { value: new THREE.Vector3(-0.12, 1.22, 0.13) } };
  const skinned: THREE.SkinnedMesh[] = [];
  gltf.scene.traverse((o) => {
    if ((o as THREE.SkinnedMesh).isSkinnedMesh) skinned.push(o as THREE.SkinnedMesh);
  });
  const made: THREE.Mesh[] = [];
  for (const sm of skinned) {
    const geo = sm.geometry;
    const name = sm.name;
    let mat: THREE.Material;
    let hmat: THREE.Material | null;
    if (name === 'Flame') {
      mat = flameMaterial(fu);
      hmat = flameHull(fu, thick * 0.75);
    } else if (name === 'FlameGlow') {
      mat = glowMaterial(fu);
      hmat = null;
    } else {
      const map = (sm.material as THREE.MeshStandardMaterial).map;
      mat = new THREE.MeshBasicMaterial({ map });
      hmat = hullMaterial(INK, thick);
    }
    const bone = RIGID[name] ? bones[RIGID[name]] : undefined;
    const make = (m: THREE.Material) => {
      let o: THREE.Mesh;
      if (bone) {
        // Rigid: a plain mesh parented to the bone, placed so it sits where it was bound.
        o = new THREE.Mesh(geo, m);
        const [p, q, s] = dec(new THREE.Matrix4().multiplyMatrices(new THREE.Matrix4().copy(bone.matrixWorld).invert(), sm.matrixWorld));
        o.position.copy(p);
        o.quaternion.copy(q);
        o.scale.copy(s);
        bone.add(o);
      } else {
        const k = new THREE.SkinnedMesh(geo, m);
        k.position.copy(sm.position);
        k.quaternion.copy(sm.quaternion);
        k.scale.copy(sm.scale);
        sm.parent!.add(k);
        k.bind(sm.skeleton, sm.bindMatrix);
        o = k;
      }
      o.frustumCulled = false;
      made.push(o);
      return o;
    };
    const main = make(mat);
    if (name === 'FlameGlow') main.renderOrder = 5;
    if (hmat) make(hmat);
    sm.parent!.remove(sm);
  }
  // Sparks: small teardrops that rise from the flame and shrink, looping; they ride on the head.
  const sparkGeo = new THREE.LatheGeometry(
    [
      [0, -0.5],
      [0.24, -0.36],
      [0.36, -0.1],
      [0.26, 0.2],
      [0.1, 0.42],
      [0, 0.5],
    ].map((p) => new THREE.Vector2(p[0], p[1])),
    8,
  );
  sparkGeo.setAttribute('_ow', new THREE.BufferAttribute(new Float32Array(sparkGeo.attributes.position.count).fill(1), 1));
  const sparkMat = new THREE.MeshBasicMaterial({ color: lin('#FFB22A') });
  const sparkHull = hullMaterial(FIRE_INK, 0.09);
  const sparks: THREE.Group[] = [];
  const headInv = new THREE.Matrix4().copy(bones.head.matrixWorld).invert().multiply(group.matrixWorld);
  const holder = new THREE.Group();
  {
    const [p, q, s] = dec(headInv);
    holder.position.copy(p);
    holder.quaternion.copy(q);
    holder.scale.copy(s);
    bones.head.add(holder);
  }
  for (let i = 0; i < 9; i++) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(sparkGeo, sparkMat), new THREE.Mesh(sparkGeo, sparkHull));
    holder.add(g);
    sparks.push(g);
  }
  const hsh = (n: number) => {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  const depth = (b: THREE.Object3D) => {
    let d = 0;
    while (isBone(b.parent)) {
      b = b.parent;
      d++;
    }
    return d;
  };
  const order = Object.keys(bones).sort((a, b) => depth(bones[a]) - depth(bones[b]));
  const q1 = new THREE.Quaternion();
  const v0 = new THREE.Vector3();
  const ID = new THREE.Quaternion();
  const abs: Pose = {};

  return {
    group,
    bones,
    restP,
    // D: bone name -> absolute rotation in character space (missing = follows its parent).
    // hipsOff is added to the hips.
    applyPose(D, hipsOff) {
      for (const n of order) {
        const b = bones[n];
        const pn = isBone(b.parent) ? b.parent.name : null;
        const Dp = pn ? abs[pn] : ID;
        abs[n] = D[n] ? D[n] : Dp;
        const Rp = pn ? restQ[pn] : parentQ[n]!;
        // local = Rp^-1 * Dp^-1 * D * Rb
        b.quaternion.copy(Rp).invert().multiply(q1.copy(Dp).invert()).multiply(abs[n]).multiply(restQ[n]);
        b.position.copy(restLocalP[n]);
        if (n === 'hips' && hipsOff) b.position.add(v0.copy(hipsOff).applyQuaternion(q1.copy(Rp).invert()));
      }
    },
    // t seconds, power 1 = calm; the flame grows and brightens above 1.
    flame(t, power) {
      fu.uT.value = t;
      fu.uPow.value = power;
      for (let i = 0; i < sparks.length; i++) {
        const life = 1.15 + 0.5 * hsh(i * 3.1);
        const ph = (t / life + hsh(i * 7.7)) % 1;
        const k = Math.floor(t / life + hsh(i * 7.7));
        const r = (j: number) => hsh(i * 13.3 + k * 5.9 + j);
        const s = (0.022 + 0.02 * r(1)) * Math.sin(Math.PI * Math.min(1, ph * 1.15)) * (0.8 + 0.5 * (power - 1));
        sparks[i].position.set(-0.25 + 0.26 * r(2) + 0.05 * Math.sin(ph * 6 + i), 1.43 + 0.1 * r(3) + ph * (0.34 + 0.2 * r(4)), 0.16 * r(5));
        sparks[i].scale.setScalar(Math.max(1e-4, s));
        sparks[i].rotation.z = 0.5 * Math.sin(ph * 5 + i);
      }
    },
    dispose() {
      for (const o of made) {
        o.geometry.dispose();
        const m = o.material as THREE.Material & { map?: THREE.Texture | null };
        m.map?.dispose();
        m.dispose();
      }
      sparkGeo.dispose();
      sparkMat.dispose();
      sparkHull.dispose();
    },
  };
}
