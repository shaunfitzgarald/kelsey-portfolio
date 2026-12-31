import {
  DoubleSide,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import type { FormationName } from '../content/profile';
import { buildFormation, FONT, type Formation } from './formations';

const STAGGER = 0.7;
const FOV = 30;

const vertexShader = /* glsl */ `
  attribute vec3 aFrom, aTo, aColFrom, aColTo;
  attribute vec4 aRand;
  uniform float uT, uTime, uArc, uCalm, uScaleA, uScaleB, uSizeA, uSizeB, uSpinA, uSpinB, uFree, uPush;
  uniform vec3 uCenterA, uCenterB;
  uniform vec2 uPointer, uView;
  varying vec3 vColor;
  varying float vLight;
  varying float vAlong;

  mat3 rot(vec3 a) {
    vec3 s = sin(a), c = cos(a);
    return mat3(c.z, s.z, 0., -s.z, c.z, 0., 0., 0., 1.)
         * mat3(c.y, 0., -s.y, 0., 1., 0., s.y, 0., c.y)
         * mat3(1., 0., 0., 0., c.x, s.x, 0., -s.x, c.x);
  }
  vec2 turn(vec2 p, float a) { float s = sin(a), c = cos(a); return vec2(c*p.x - s*p.y, s*p.x + c*p.y); }

  void main() {
    float t = clamp(uT * (1. + ${STAGGER.toFixed(2)}) - aRand.x * ${STAGGER.toFixed(2)}, 0., 1.);
    float e = t * t * (3. - 2. * t);
    float air = sin(3.14159 * t);

    vec3 a = aFrom, b = aTo;
    a.xy = turn(a.xy, uSpinA * uTime * (.7 + aRand.y));
    b.xy = turn(b.xy, uSpinB * uTime * (.7 + aRand.y));
    vec3 p = mix(uCenterA + a * uScaleA, uCenterB + b * uScaleB, e);
    vec3 drift = vec3(aRand.y - .5, aRand.z - .35, aRand.w - .3) * 2.;
    p += drift * air * uArc;

    float size = mix(uSizeA, uSizeB, e) * (.75 + aRand.w * .5);
    float wave = uTime * (.6 + aRand.z) + aRand.y * 40.;
    p.xy += vec2(sin(wave), cos(wave * .8)) * size * .12 * uCalm;

    // A few petals never settle. They keep falling past the page.
    float free = step(aRand.x, uFree);
    if (free > .5) {
      float span = uView.y * 1.25;
      float seed = aRand.x / max(uFree, .0001);
      p.x = (seed - .5) * uView.x * 1.1 + sin(uTime * .5 + aRand.y * 30.) * 46.;
      p.y = span * .5 - mod(uTime * (26. + aRand.w * 34.) + aRand.z * span, span);
      p.z = -40.;
      size = (9. + aRand.w * 9.) * clamp(uView.x / 1100., .62, 1.);
    }

    // The cursor is a breeze.
    vec2 away = p.xy - uPointer;
    float near = exp(-dot(away, away) / 9000.) * uPush * (1. - free);
    p.xy += normalize(away + .001) * near * (50. + aRand.z * 60.);
    p.z += near * 120. * aRand.w;

    vec3 spinny = vec3(
      (aRand.y - .5) * 1.7 + sin(wave * .7) * .35 * uCalm,
      (aRand.z - .5) * 1.7 + cos(wave * .6) * .35 * uCalm,
      aRand.w * 6.283
    );
    spinny += (air + near + free * uTime * .25) * vec3(5., 4., 3.) * (aRand.yzw - .3);
    mat3 r = rot(spinny);

    float along = uv.y;
    float half_ = pow(sin(3.14159 * clamp(along * .93 + .035, 0., 1.)), .72) * .5;
    vec3 local = vec3((uv.x - .5) * 2. * half_, (along - .5) * 1.5, 0.);
    local.z = local.x * local.x * 1.1 + (along - .5) * (along - .5) * .7;
    vec3 normal_ = normalize(vec3(-2.2 * local.x, -.9 * (along - .5), 1.));

    vec3 n = r * normal_;
    vLight = abs(dot(n, normalize(vec3(.35, .6, .72))));
    vColor = mix(aColFrom, aColTo, e);
    if (free > .5) vColor = vec3(.46, .39, .86);
    vAlong = along;
    gl_Position = projectionMatrix * viewMatrix * vec4(p + r * local * size, 1.);
  }
`;

const fragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vLight;
  varying float vAlong;
  void main() {
    vec3 c = vColor * mix(.74, 1.16, vLight);
    c = mix(c, vec3(1.), smoothstep(.45, 0., vAlong) * .22);
    gl_FragColor = vec4(c, 1.);
  }
`;

interface Anchor { center: Vector3; scale: number }

export class PetalField {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(FOV, 1, 10, 8000);
  private geometry = new InstancedBufferGeometry();
  private material: ShaderMaterial;
  private count: number;
  private rand: Float32Array;
  private from!: Formation;
  private to!: Formation;
  private fromEl: Element | null = null;
  private toEl: Element | null = null;
  private current: FormationName | null = null;
  private progress = 1;
  private duration = 1.5;
  private last = 0;
  private frame = 0;
  private push = 0;
  private pushTarget = 0;
  private readonly still: boolean;
  private readonly cleanup: (() => void)[] = [];

  static async create(canvas: HTMLCanvasElement): Promise<PetalField> {
    // The name is drawn with the page font, so it has to be loaded first.
    await document.fonts.load(`800 100px ${FONT}`, 'Kelsey$30K92%');
    return new PetalField(canvas);
  }

  private constructor(canvas: HTMLCanvasElement) {
    this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const small = Math.min(innerWidth, innerHeight) < 640;
    this.count = small ? 4200 : 9500;
    this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 2 : 1.75));

    this.rand = Float32Array.from({ length: this.count * 4 }, Math.random);
    const plane = new PlaneGeometry(1, 1, 2, 4);
    this.geometry.index = plane.index;
    this.geometry.setAttribute('position', plane.getAttribute('position'));
    this.geometry.setAttribute('uv', plane.getAttribute('uv'));
    this.geometry.instanceCount = this.count;
    this.geometry.setAttribute('aRand', new InstancedBufferAttribute(this.rand, 4));
    for (const name of ['aFrom', 'aTo']) this.attribute(name, new Float32Array(this.count * 3), false);
    for (const name of ['aColFrom', 'aColTo']) this.attribute(name, new Uint8Array(this.count * 3), true);

    this.material = new ShaderMaterial({
      vertexShader,
      fragmentShader,
      side: DoubleSide,
      uniforms: {
        uT: { value: 0 }, uTime: { value: 0 }, uArc: { value: 160 }, uCalm: { value: this.still ? 0 : 1 },
        uScaleA: { value: 1 }, uScaleB: { value: 1 }, uSizeA: { value: 10 }, uSizeB: { value: 10 },
        uSpinA: { value: 0 }, uSpinB: { value: 0 },
        uFree: { value: this.still ? -1 : (small ? 11 : 26) / this.count }, uPush: { value: 0 },
        uCenterA: { value: new Vector3() }, uCenterB: { value: new Vector3() },
        uPointer: { value: new Vector2(9999, 9999) }, uView: { value: new Vector2(1, 1) },
      },
    });
    const mesh = new Mesh(this.geometry, this.material);
    mesh.frustumCulled = false;
    this.scene.add(mesh);

    this.resize();
    this.listen(window, 'resize', () => this.resize());
    if (!this.still && matchMedia('(hover: hover)').matches) {
      this.listen(window, 'pointermove', (e) => {
        const { clientX, clientY } = e as PointerEvent;
        this.material.uniforms.uPointer.value.set(clientX - innerWidth / 2, innerHeight / 2 - clientY);
        this.pushTarget = 1;
      });
      this.listen(document.documentElement, 'pointerleave', () => { this.pushTarget = 0; });
    }
    this.frame = requestAnimationFrame(this.tick);
  }

  /** Fly the petals into a shape that fills `el`, and keep it there as the page scrolls. */
  show(name: FormationName, el: Element) {
    if (name === this.current && el === this.toEl) return;
    const next = buildFormation(name, this.count);
    const aFrom = this.geometry.getAttribute('aFrom') as InstancedBufferAttribute;
    const aTo = this.geometry.getAttribute('aTo') as InstancedBufferAttribute;
    const cFrom = this.geometry.getAttribute('aColFrom') as InstancedBufferAttribute;
    const cTo = this.geometry.getAttribute('aColTo') as InstancedBufferAttribute;

    if (!this.current) {
      // Opening: a tree's worth of petals comes down from above the window.
      const s = this.place(el, next).scale;
      for (let i = 0; i < this.count; i++) {
        aFrom.setXYZ(
          i,
          ((Math.random() - 0.5) * innerWidth * 1.3) / s,
          (innerHeight * (0.75 + Math.random() * 0.7)) / s,
          ((Math.random() - 0.5) * 400) / s,
        );
      }
      (cFrom.array as Uint8Array).set(next.colors);
      this.from = next;
      this.fromEl = el;
      this.duration = 3.1;
    } else {
      this.bake(aFrom, aTo, cFrom, cTo);
      this.from = this.to;
      this.fromEl = this.toEl;
      this.duration = name === 'thinking' ? 0.9 : 1.6;
    }

    (aTo.array as Float32Array).set(next.points);
    (cTo.array as Uint8Array).set(next.colors);
    for (const a of [aFrom, aTo, cFrom, cTo]) a.needsUpdate = true;
    this.to = next;
    this.toEl = el;
    this.current = name;
    this.progress = this.still ? 1 : 0;
  }

  dispose() {
    cancelAnimationFrame(this.frame);
    this.cleanup.forEach((fn) => fn());
    this.geometry.dispose();
    this.material.dispose();
    this.renderer.dispose();
  }

  /** Freeze where every petal is right now, so a new shape can interrupt smoothly. */
  private bake(aFrom: InstancedBufferAttribute, aTo: InstancedBufferAttribute, cFrom: InstancedBufferAttribute, cTo: InstancedBufferAttribute) {
    const A = this.place(this.fromEl, this.from);
    const B = this.place(this.toEl, this.to);
    const u = this.material.uniforms;
    const [f, g] = [aFrom.array as Float32Array, aTo.array as Float32Array];
    const [cf, cg] = [cFrom.array as Uint8Array, cTo.array as Uint8Array];
    const [spinA, spinB, time, arc] = [u.uSpinA.value, u.uSpinB.value, u.uTime.value, u.uArc.value];
    for (let i = 0; i < this.count; i++) {
      const [rx, ry, rz, rw] = [this.rand[i * 4], this.rand[i * 4 + 1], this.rand[i * 4 + 2], this.rand[i * 4 + 3]];
      const t = Math.min(1, Math.max(0, this.progress * (1 + STAGGER) - rx * STAGGER));
      const e = t * t * (3 - 2 * t);
      const air = Math.sin(Math.PI * t) * arc * 2;
      const k = i * 3;
      const aa = spinA * time * (0.7 + ry);
      const bb = spinB * time * (0.7 + ry);
      const ax = f[k] * Math.cos(aa) - f[k + 1] * Math.sin(aa);
      const ay = f[k] * Math.sin(aa) + f[k + 1] * Math.cos(aa);
      const bx = g[k] * Math.cos(bb) - g[k + 1] * Math.sin(bb);
      const by = g[k] * Math.sin(bb) + g[k + 1] * Math.cos(bb);
      const mix = (a: number, b: number) => a + (b - a) * e;
      const x = mix(A.center.x + ax * A.scale, B.center.x + bx * B.scale) + (ry - 0.5) * air;
      const y = mix(A.center.y + ay * A.scale, B.center.y + by * B.scale) + (rz - 0.35) * air;
      const z = mix(f[k + 2] * A.scale, g[k + 2] * B.scale) + (rw - 0.3) * air;
      // Undo the target's spin, because the shader will apply it again as "from".
      const ux = (x - B.center.x) / B.scale;
      const uy = (y - B.center.y) / B.scale;
      f[k] = ux * Math.cos(-bb) - uy * Math.sin(-bb);
      f[k + 1] = ux * Math.sin(-bb) + uy * Math.cos(-bb);
      f[k + 2] = z / B.scale;
      for (let n = 0; n < 3; n++) cf[k + n] = mix(cf[k + n], cg[k + n]);
    }
  }

  /** Where a formation sits in world space. One world unit is one CSS pixel. */
  private place(el: Element | null, f: Formation): Anchor {
    const r = el?.getBoundingClientRect();
    if (!r || !r.width || !r.height) return { center: new Vector3(0, innerHeight, 0), scale: 0.5 };
    return {
      center: new Vector3(r.left + r.width / 2 - innerWidth / 2, innerHeight / 2 - (r.top + r.height / 2), 0),
      scale: Math.min(r.width / f.width, r.height / f.height),
    };
  }

  private petalSize(f: Formation, scale: number) {
    return Math.min(30, Math.max(3.4, Math.sqrt((f.area * scale * scale * 3.1) / this.count)));
  }

  private tick = (now: number) => {
    this.frame = requestAnimationFrame(this.tick);
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    if (this.current) this.step(dt);
  };

  step(dt: number) {
    this.progress = Math.min(1, this.progress + dt / this.duration);
    this.push += (this.pushTarget - this.push) * Math.min(1, dt * 5);
    const A = this.place(this.fromEl, this.from);
    const B = this.place(this.toEl, this.to);
    const u = this.material.uniforms;
    u.uT.value = this.progress;
    if (!this.still) u.uTime.value += dt;
    u.uCenterA.value.copy(A.center);
    u.uCenterB.value.copy(B.center);
    u.uScaleA.value = A.scale;
    u.uScaleB.value = B.scale;
    u.uSizeA.value = this.petalSize(this.from, A.scale);
    u.uSizeB.value = this.petalSize(this.to, B.scale);
    u.uSpinA.value = this.from.spin;
    u.uSpinB.value = this.to.spin;
    u.uPush.value = this.push;
    this.renderer.render(this.scene, this.camera);
  }

  private resize() {
    this.renderer.setSize(innerWidth, innerHeight, false);
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.position.z = innerHeight / 2 / Math.tan((FOV * Math.PI) / 360);
    this.camera.updateProjectionMatrix();
    this.material.uniforms.uView.value.set(innerWidth, innerHeight);
    this.material.uniforms.uArc.value = Math.min(170, innerWidth * 0.16);
  }

  private attribute(name: string, array: Float32Array | Uint8Array, normalized: boolean) {
    const a = new InstancedBufferAttribute(array, 3, normalized);
    a.setUsage(DynamicDrawUsage);
    this.geometry.setAttribute(name, a);
  }

  private listen(target: EventTarget, type: string, fn: (e: Event) => void) {
    target.addEventListener(type, fn, { passive: true });
    this.cleanup.push(() => target.removeEventListener(type, fn));
  }
}
