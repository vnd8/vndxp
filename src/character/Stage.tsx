// The live character. He stands wherever the page gives him a spot (`[data-char-anchor]`: in front of the name
// in the hero, on top of the booking form), watches the pointer and presents what is beside him; when no spot
// is on screen he hops down onto the timeline and walks along with the playhead.
//
// One canvas, moved between three places so it never lags behind the page:
//   - inside the hero (scrolls with the page) while he stands there,
//   - a strip over the dock while he rides the playhead,
//   - the whole window only for the second the hop between them takes.
// The camera is one window-sized view; setViewOffset shows the part of it the canvas covers.
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { loadCharacter } from './rig';
import { clamp, G, lerp, makePuppet, ss, type Drive, type Gesture } from './puppet';
import { ACT_LEN, ACT_SAY, actPose, FIRST_ROUND, makeCups, type ActKind, type ActOut } from './acts';

const CHAR_H = 1.56; // model units from the soles to the tip of the flame
const HEAD_AT = 0.72; // where the face is, as a share of that height
const FOV = 18;
const HOP = 0.85; // seconds for the jump between hero and dock

// 'dock', or the name of the spot he stands on ('hero', 'book').
export type CharMode = string;

interface Props {
  hidden: boolean;
  onReady: () => void;
  onMode: (m: CharMode) => void;
  onPoke: () => void;
  onFail: () => void;
  onSay?: (text: string, hold: number) => void;
}

interface Spot {
  x: number; // client px of the point between the feet
  y: number;
  h: number; // height in px
}

export default function Stage({ hidden, onReady, onMode, onPoke, onFail, onSay }: Props) {
  const hiddenRef = useRef(hidden);
  hiddenRef.current = hidden;
  const cb = useRef({ onReady, onMode, onPoke, onFail, onSay });
  cb.current = { onReady, onMode, onPoke, onFail, onSay };

  useEffect(() => {
    let dead = false;
    let raf = 0;
    const cleanups: (() => void)[] = [];
    const root = document.documentElement;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
    } catch {
      cb.current.onFail();
      return;
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    const canvas = renderer.domElement;
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none';
    canvas.setAttribute('aria-hidden', 'true');

    // The floating layer: the dock strip, or the whole window during a hop.
    const float = document.createElement('div');
    float.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:45;pointer-events:none;display:none';
    document.body.appendChild(float);
    cleanups.push(() => float.remove());

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(FOV, 1, 10, 10000);
    const tilt = new THREE.Group();
    scene.add(tilt);

    // Soft contact shadow, a little behind the feet so they cover it.
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uA: { value: 0.4 } },
        vertexShader: 'varying vec2 vU; void main(){ vU = uv - .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader:
          'uniform float uA; varying vec2 vU; void main(){ float d = length(vU) * 2.; gl_FragColor = vec4(.04, .02, .08, uA * smoothstep(1., .25, d)); }',
      }),
    );
    scene.add(shadow);

    // --- pointer ---
    const ptr = { x: innerWidth / 2, y: innerHeight / 2, at: -1e9, has: false };
    const onMove = (e: PointerEvent) => {
      ptr.x = e.clientX;
      ptr.y = e.clientY;
      ptr.at = performance.now();
      ptr.has = true;
    };
    addEventListener('pointermove', onMove, { passive: true });
    addEventListener('pointerdown', onMove, { passive: true });
    cleanups.push(() => {
      removeEventListener('pointermove', onMove);
      removeEventListener('pointerdown', onMove);
    });

    // --- state ---
    const S = {
      born: 0, // when he appeared
      mix: -1, // 0 = hero, 1 = dock, -1 = not placed yet
      target: 0,
      mode: '' as CharMode | '',
      host: null as HTMLElement | null,
      anchor: null as HTMLElement | null, // the spot he stands on, or last stood on
      arrive: -1, // when he last landed on a spot
      greeted: false, // he waves hello only the first time
      hostW: 0,
      hostH: 0,
      look: { yaw: 0, pitch: 0 },
      spin: 0, // extra yaw from dragging him round
      spinV: 0,
      dragging: false,
      poke: -1e9, // time of the last jump
      cheer: 0, // 0..1 thumbs up
      cheerOn: false,
      walk: 0,
      phase: 0,
      dockX: NaN,
      dockV: 0,
      face: 0, // body yaw while walking
      scrub: 0,
      crouchLand: -1e9,
      last: 0,
      // what he does to pass the time on the hero: a dance, a tea, a stretch...
      act: null as { kind: ActKind; at: number } | null,
      nextAct: Infinity,
      queue: [] as ActKind[],
      here: null as HTMLElement | null, // the spot whose hit button is live
    };
    const nextKind = (): ActKind => {
      if (!S.queue.length) S.queue = [...FIRST_ROUND].sort(() => Math.random() - 0.5);
      return S.queue.shift()!;
    };
    let firstRound = true;
    const cups = makeCups();
    const cupAt = new THREE.Vector3();
    const cupTip = new THREE.Vector3();
    const cupBase = new THREE.Vector3();
    const cupHead = new THREE.Vector3();
    const qTip = new THREE.Quaternion();
    const qYaw = new THREE.Quaternion();
    const Yup = new THREE.Vector3(0, 1, 0);

    const place = (host: HTMLElement) => {
      if (S.host === host) return;
      S.host = host;
      host.appendChild(canvas);
      S.hostW = S.hostH = 0;
    };

    const spotOf = (el: HTMLElement | null): Spot | null => {
      if (!el || !el.isConnected) return null;
      const r = el.getBoundingClientRect();
      if (r.width < 4) return null;
      return { x: r.left + r.width / 2, y: r.bottom, h: r.height };
    };
    const dockSpot = (): Spot | null => {
      const el = document.querySelector<HTMLElement>('[data-playhead]');
      const nav = el?.closest('nav');
      if (!el || !nav) return null;
      const r = el.getBoundingClientRect();
      const top = nav.getBoundingClientRect().top;
      return { x: r.left + r.width / 2, y: top + 7, h: innerWidth < 640 ? 86 : 108 };
    };

    let char: Awaited<ReturnType<typeof loadCharacter>> | null = null;
    let pose: ReturnType<typeof makePuppet> | null = null;
    const yawG = new THREE.Group();
    tilt.add(yawG);

    const hipsOff = new THREE.Vector3();
    const arms: { L: Gesture; R: Gesture } = { L: G.hang, R: G.hang };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!char || !pose) return;
      const t = now / 1000;
      const dt = Math.min(0.05, S.last ? t - S.last : 0.016);
      S.last = t;
      const vw = innerWidth;
      const vh = innerHeight;
      const dock = dockSpot();

      // --- where should he be? On a spot while it is comfortably on screen, otherwise on the timeline. ---
      const dockTop = dock ? dock.y : vh;
      // A spot he is already on keeps him until it has nearly left; a new one must be well inside the window.
      const comfy = (el: HTMLElement, staying: boolean) => {
        const sp = spotOf(el);
        if (!sp) return false;
        const mid = sp.y - sp.h / 2;
        if (staying) return mid > vh * 0.16 && sp.y < dockTop + sp.h * 0.3;
        const low = el.dataset.charAnchor === 'hero' ? dockTop + sp.h * 0.3 - vh * 0.05 : dockTop - sp.h * 0.2;
        return mid > vh * 0.21 && sp.y < low;
      };
      let want = 1;
      if (S.target === 0 && S.anchor && comfy(S.anchor, true)) want = 0;
      else if (S.mix < 0 || S.mix === 1 || !dock) {
        // He only leaves for another spot from the timeline, never straight from spot to spot.
        const next = [...document.querySelectorAll<HTMLElement>('[data-char-anchor]')].find((el) => comfy(el, false));
        if (next) {
          S.anchor = next;
          want = 0;
        }
      }
      const hero = spotOf(S.anchor);
      if (!hero && !dock) return;
      if (!hero) want = 1;
      if (S.mix < 0) {
        S.mix = want;
        if (want === 0) S.arrive = t;
      }
      S.target = want;
      const mode: CharMode = want === 0 ? S.anchor?.dataset.charAnchor || 'hero' : 'dock';
      if (mode !== S.mode) {
        S.mode = mode;
        cb.current.onMode(mode);
      }
      const before = S.mix;
      S.mix = S.mix < S.target ? Math.min(S.target, S.mix + dt / HOP) : Math.max(S.target, S.mix - dt / HOP);
      if ((before > 0 && before < 1) !== (S.mix > 0 && S.mix < 1) && (S.mix === 0 || S.mix === 1)) S.crouchLand = t;
      const hopping = S.mix > 0 && S.mix < 1;
      if (S.mix === 0 && before !== 0) S.arrive = t;
      // Only the spot he is standing on can be clicked; the others are empty space.
      const here = S.mix === 0 ? S.anchor : null;
      if (here !== S.here) {
        S.here?.removeAttribute('data-char-here');
        here?.setAttribute('data-char-here', '');
        S.here = here;
      }
      // Standing on the hero long enough, he finds something to do. Leaving or a click stops it.
      const onHero = S.mix === 0 && S.anchor?.dataset.charAnchor === 'hero';
      if (!onHero) {
        S.act = null;
        S.nextAct = Infinity;
      } else if (S.nextAct === Infinity && S.greeted) {
        S.nextAct = t + 7;
      }

      // --- canvas placement ---
      const heroHost = S.anchor?.querySelector<HTMLElement>('[data-char-host]') ?? null;
      if (hopping || (S.mix === 0 && !heroHost)) {
        float.style.display = 'block';
        float.style.top = '0';
        float.style.height = 'auto';
        place(float);
      } else if (S.mix === 0 && heroHost) {
        float.style.display = 'none';
        place(heroHost);
      } else {
        float.style.display = 'block';
        float.style.top = 'auto';
        float.style.height = `${Math.round((dock?.h ?? 100) * 2.4)}px`;
        place(float);
      }
      const show = !hiddenRef.current;
      canvas.style.visibility = show ? 'visible' : 'hidden';
      if (!show || !S.host) return;
      const rect = S.host.getBoundingClientRect();
      const w = Math.round(rect.width);
      const h = Math.round(rect.height);
      if (w < 2 || h < 2) return;
      if (w !== S.hostW || h !== S.hostH) {
        S.hostW = w;
        S.hostH = h;
        renderer.setSize(w, h, false);
      }

      // --- dock: follow the playhead, walking ---
      const scrubbing = root.dataset.scrub === '1';
      S.scrub += ((scrubbing ? 1 : 0) - S.scrub) * (1 - Math.exp(-dt * 12));
      if (dock) {
        const dx = Number.isNaN(S.dockX) ? 0 : dock.x - S.dockX;
        S.dockX = dock.x;
        const v = dt > 0 ? dx / dt : 0;
        S.dockV += (v - S.dockV) * (1 - Math.exp(-dt * 10));
      }
      const onDock = S.mix > 0.5;
      const speed = Math.abs(S.dockV);
      const scale1 = (dock?.h ?? 100) / CHAR_H;
      const wantWalk = onDock && !scrubbing ? clamp(speed / 30) : 0;
      S.walk += (wantWalk - S.walk) * (1 - Math.exp(-dt * (wantWalk > S.walk ? 14 : 6)));
      // steps per second, from how far he really travels, capped so the legs never blur
      S.phase += Math.min(7.5, speed / (0.16 * scale1)) * dt * (S.walk > 0.02 ? 1 : 0);
      const run = clamp((speed - 160) / 300);
      const wantFace = onDock && S.walk > 0.15 && !scrubbing ? Math.sign(S.dockV) * 1.2 : 0;
      S.face += (wantFace - S.face) * (1 - Math.exp(-dt * 9));

      // --- position and size ---
      const e = ss(S.mix);
      const a = hero ?? dock!;
      const b = dock ?? hero!;
      const air = Math.sin(Math.PI * S.mix);
      let px = lerp(a.x, b.x, e);
      let py = lerp(a.y, b.y, e) - air * Math.min(vh * 0.2, 170);
      let ph = Math.exp(lerp(Math.log(a.h), Math.log(b.h), e));

      // the pop when he first appears
      const age = t - S.born;
      const pop = age < 1.6 ? 1 - Math.exp(-6.5 * age) * Math.cos(11 * age) : 1;
      ph *= Math.max(0.001, pop);

      // a click makes him jump and spin once
      const pk = t - S.poke;
      const jumpU = clamp((pk - 0.1) / 0.55);
      const jumping = pk >= 0 && pk < 0.65;
      const jumpAir = jumping && pk > 0.1 ? Math.sin(Math.PI * jumpU) : 0;
      py -= jumpAir * ph * 0.17;
      const crouch =
        (pk >= 0 && pk < 0.1 ? Math.sin((Math.PI * pk) / 0.1) * 0.05 : 0) +
        (pk >= 0.65 && pk < 0.95 ? Math.sin((Math.PI * (pk - 0.65)) / 0.3) * 0.05 : 0) +
        (t - S.crouchLand < 0.3 ? Math.sin((Math.PI * (t - S.crouchLand)) / 0.3) * 0.06 : 0);
      // held by the playhead: lifted off the track
      py -= S.scrub * e * 12;

      // drag to turn him; he swings back when let go
      if (!S.dragging) {
        S.spinV += (-S.spin * 60 - S.spinV * 9) * dt;
        S.spin += S.spinV * dt;
      }

      const scale = ph / CHAR_H;
      const yaw = S.spin + S.face * e + (hopping ? (S.target === 1 ? 1 : -1) * Math.PI * 2 * e : 0) + (jumping ? Math.PI * 2 * ss(jumpU) : 0);

      // --- look at the pointer ---
      const headX = px;
      const headY = py - ph * HEAD_AT;
      const idle = !ptr.has || now - ptr.at > 5000;
      if (S.act && (t - S.act.at > ACT_LEN[S.act.kind] || t - S.poke < 0.7)) {
        S.act = null;
        S.nextAct = t + 4.5 + Math.random() * 3;
      }
      if (!S.act && onHero && t >= S.nextAct && !S.cheerOn && !S.dragging && t - S.poke > 1) {
        if (firstRound && !S.queue.length) S.queue = [...FIRST_ROUND];
        firstRound = false;
        S.act = { kind: nextKind(), at: t };
        const line = ACT_SAY[S.act.kind];
        if (line) cb.current.onSay?.(line, ACT_LEN[S.act.kind] * 1000 - 300);
      }
      const act: ActOut | null = S.act ? actPose(S.act.kind, t - S.act.at, t) : null;
      let ly = idle ? 0.22 * Math.sin(t * 0.55) : clamp((ptr.x - headX) / (ph * 2.2), -1, 1) * 0.95;
      let lp = idle ? 0.04 * Math.sin(t * 0.8) : clamp((ptr.y - headY) / (ph * 2.4), -0.7, 1) * 0.38;
      if (S.walk > 0.2) {
        ly = S.face * 0.25;
        lp = 0.03;
      }
      if (act && act.headYaw !== null) {
        ly = act.headYaw;
        lp = 0;
      }
      const kLook = 1 - Math.exp(-dt * 8);
      S.look.yaw += (ly - S.look.yaw) * kLook;
      S.look.pitch += (lp - S.look.pitch) * kLook;

      // --- hands ---
      // Each spot says which side of him the thing he presents is on. His left arm is on the visitor's right.
      const rtl = root.dir === 'rtl';
      const side = (S.anchor?.dataset.charPresent === 'end' ? 1 : -1) * (rtl ? -1 : 1); // +1 = the visitor's right
      const near: 'L' | 'R' = side > 0 ? 'L' : 'R'; // the arm beside it
      const far: 'L' | 'R' = side > 0 ? 'R' : 'L';
      S.cheer += ((S.cheerOn ? 1 : 0) - S.cheer) * (1 - Math.exp(-dt * 10));
      arms.L = arms.R = S.walk > 0.1 ? (run > 0.4 ? G.run : G.hang) : G.hang;
      let wave = 0;
      if (hopping || jumpAir > 0) {
        arms.L = arms.R = G.up;
      } else if (S.scrub > 0.5 && onDock) {
        arms[far] = G.grab;
      } else if (!onDock) {
        // The first time he lands anywhere he waves hello; after that he goes straight to presenting.
        const since = S.arrive < 0 ? 0 : t - S.arrive + (S.greeted ? 3.1 : 0);
        const greeting = !S.greeted && since > 0.5 && since < 3.1;
        if (!S.greeted && since >= 3.1) {
          S.greeted = true;
          S.arrive = t;
        }
        const cycle = (since - 3.1) % 11;
        if (greeting) {
          arms[far] = G.wave;
          wave = 1;
        } else if (S.cheerOn) {
          arms[far] = G.thumb;
        } else if (act) {
          if (act.far) arms[far] = act.far;
          if (act.near) arms[near] = act.near;
        } else if (since > 3.1 && cycle < 4.5) {
          arms[near] = G.point;
          if (idle && cycle > 0.4 && cycle < 4) S.look.yaw += (0.75 * side - S.look.yaw) * kLook * 0.9;
        }
      }

      const d: Drive = {
        t,
        dt,
        walk: S.walk,
        phase: S.phase,
        headYaw: clamp(S.look.yaw - S.face * e * 0.4, -1.15, 1.15),
        headPitch: S.look.pitch + (act?.headPitch ?? 0),
        headRoll: 0.06 * Math.sin(t * 0.7) * (1 - S.walk) + (act?.headRoll ?? 0),
        chestYaw: act?.chestYaw ?? 0,
        lean: 0.16 * run * S.walk + (act?.lean ?? 0),
        crouch: crouch + (act?.crouch ?? 0),
        hipX: act?.hipX ?? 0,
        hipRoll: act?.hipRoll ?? 0,
        air: Math.max(air, jumpAir),
        hang: S.scrub * e,
        armL: arms.L,
        armR: arms.R,
        wave,
        waveSide: far === 'L' ? 1 : -1,
      };
      const out = pose(d);
      hipsOff.copy(out.hipsOff);
      char.applyPose(out.D, hipsOff);

      // The cup sits against the palm, inside the curled fingers, upright; to sip, its rim tips to his teeth.
      const cup = act?.cup;
      cups.root.visible = !!cup && cup.show > 0.01;
      if (cup && cups.root.visible) {
        const n = far;
        const toLocal = (bone: string, v: THREE.Vector3) => char!.group.worldToLocal(char!.bones[bone].getWorldPosition(v));
        char.group.updateMatrixWorld(true);
        toLocal('hand' + n, cupBase);
        toLocal('f1a' + n, cupAt);
        toLocal('f1b' + n, cupTip);
        toLocal('head', cupHead);
        // The cup is held from the side: it sits just inside the hand, towards his middle, so the hand stays
        // on its outer side and never covers it, and at his mouth the cup is in front of his teeth.
        const palm = new THREE.Vector3(n === 'L' ? -1 : 1, 0, 0);
        const tall = cup.kind === 'tea' ? 0.13 : 0.12;
        const knuckle = cupBase.clone().lerp(cupAt, 0.6);
        cups.root.position.copy(knuckle).addScaledVector(palm, tall * 0.45);
        cups.root.position.z += 0.01;
        cups.tea.visible = cup.kind === 'tea';
        cups.coffee.visible = cup.kind === 'coffee';
        // the mug's handle points at the hand that holds it
        qYaw.setFromAxisAngle(Yup, Math.atan2(palm.z, -palm.x));
        const toFace = cupHead.sub(cups.root.position);
        toFace.y = 0;
        const axis = Yup.clone().cross(toFace.normalize());
        qTip.setFromAxisAngle(axis.lengthSq() > 1e-6 ? axis.normalize() : new THREE.Vector3(1, 0, 0), 1.05 * cup.tip);
        cups.root.quaternion.copy(qTip).multiply(qYaw);
        cups.root.scale.setScalar(tall * ss(cup.show));
        cups.steamAt(t, cup.steam, cup.kind === 'tea' ? 0.95 : 0.9);
      }
      char.flame(t, 1 + 0.7 * S.cheer + 0.9 * Math.max(air, jumpAir) + 0.5 * run + (age < 1 ? 1 - age : 0));

      // --- draw ---
      const dist = vh / 2 / Math.tan((FOV * Math.PI) / 360);
      camera.aspect = vw / vh;
      camera.near = dist * 0.3;
      camera.far = dist * 2;
      camera.position.set(vw / 2, vh / 2, dist);
      camera.lookAt(vw / 2, vh / 2, 0);
      camera.setViewOffset(vw, vh, rect.left, rect.top, rect.width, rect.height);
      camera.updateProjectionMatrix();

      tilt.position.set(px, vh - py, 0);
      tilt.scale.setScalar(scale);
      yawG.rotation.y = yaw;
      const up = Math.max(air, jumpAir);
      shadow.position.set(px, vh - lerp(a.y, b.y, e) - 0.02 * ph, -0.24 * ph);
      shadow.scale.set(ph * (0.62 - 0.25 * up), ph * (0.11 - 0.04 * up), 1);
      (shadow.material as THREE.ShaderMaterial).uniforms.uA.value = (0.5 - 0.3 * up) * clamp(pop);
      shadow.visible = !hopping || S.mix < 0.12 || S.mix > 0.88;
      renderer.render(scene, camera);
    };

    loadCharacter('/skeleton.glb')
      .then((c) => {
        if (dead) {
          c.dispose();
          return;
        }
        char = c;
        pose = makePuppet(c);
        yawG.add(c.group);
        c.group.add(cups.root);
        S.born = performance.now() / 1000;
        root.dataset.char = 'on';
        cb.current.onReady();

        // clicking and dragging him, on whichever spot he stands
        const jump = () => {
          S.poke = performance.now() / 1000;
        };
        document.querySelectorAll<HTMLElement>('[data-char-hit]').forEach((hit) => {
          let start: { x: number; spin: number; moved: boolean; id: number } | null = null;
          const down = (e: PointerEvent) => {
            start = { x: e.clientX, spin: S.spin, moved: false, id: e.pointerId };
            hit.setPointerCapture(e.pointerId);
          };
          const move = (e: PointerEvent) => {
            if (!start || e.pointerId !== start.id) return;
            const dx = e.clientX - start.x;
            if (Math.abs(dx) > 5) {
              start.moved = true;
              S.dragging = true;
            }
            if (start.moved) {
              const next = start.spin + dx * 0.012;
              S.spinV = (next - S.spin) / 0.016;
              S.spin = next;
            }
          };
          const up = (e: PointerEvent) => {
            if (!start || e.pointerId !== start.id) return;
            if (!start.moved) {
              jump();
              cb.current.onPoke();
            } else {
              // keep whole turns out of the swing back
              S.spin = ((((S.spin + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
              S.spinV = clamp(S.spinV, -14, 14);
            }
            S.dragging = false;
            start = null;
          };
          const key = (e: KeyboardEvent) => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            e.preventDefault();
            jump();
            cb.current.onPoke();
          };
          hit.addEventListener('pointerdown', down);
          hit.addEventListener('pointermove', move);
          hit.addEventListener('pointerup', up);
          hit.addEventListener('pointercancel', up);
          hit.addEventListener('keydown', key);
          cleanups.push(() => {
            hit.removeEventListener('pointerdown', down);
            hit.removeEventListener('pointermove', move);
            hit.removeEventListener('pointerup', up);
            hit.removeEventListener('pointercancel', up);
            hit.removeEventListener('keydown', key);
          });
        });
        // local testing only: start an act by hand
        if (import.meta.env.DEV) {
          (window as unknown as { charAct?: (k: ActKind, from?: number) => void }).charAct = (k, from = 0) => {
            S.greeted = true;
            S.act = { kind: k, at: performance.now() / 1000 - from };
            const line = ACT_SAY[k];
            if (line) cb.current.onSay?.(line, 3000);
          };
          (window as unknown as { charDbg?: unknown }).charDbg = { char: c, cups, THREE };
        }
        // the page can make him jump for joy (a request was sent)
        addEventListener('char:jump', jump);
        cleanups.push(() => removeEventListener('char:jump', jump));
        // a thumbs up while the visitor is on a button that books an edit
        const over = (e: Event) => {
          const el = e.target as Element | null;
          S.cheerOn = !!el?.closest?.('[data-cheer]');
        };
        document.addEventListener('pointerover', over, { passive: true });
        cleanups.push(() => document.removeEventListener('pointerover', over));

        raf = requestAnimationFrame(frame);
      })
      .catch((err) => {
        console.error('character failed to load', err);
        if (!dead) cb.current.onFail();
      });

    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      cleanups.forEach((f) => f());
      delete root.dataset.char;
      cups.dispose();
      S.here?.removeAttribute('data-char-here');
      char?.dispose();
      shadow.geometry.dispose();
      (shadow.material as THREE.Material).dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, []);

  return null;
}
