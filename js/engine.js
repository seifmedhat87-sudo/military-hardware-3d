import * as THREE from 'three';

/* ---------- palette ---------- */
export const LAYER_COLORS = { fuel:'#ffd166', hyd:'#34d399', elec:'#a78bfa', cool:'#38bdf8', data:'#f472b6', struct:'#94a3b8', heat:'#fb923c' };
export const LAYER_NAMES = { fuel:'وقود', hyd:'هيدروليك', elec:'كهرباء', cool:'تبريد', data:'بيانات', struct:'هيكل', heat:'حرارة' };

/* ---------- materials ---------- */
function mat(color, opt = {}) {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    metalness: opt.metalness ?? 0.55,
    roughness: opt.roughness ?? 0.45,
    emissive: new THREE.Color(opt.emissive ?? 0x000000),
    emissiveIntensity: opt.emissiveIntensity ?? 1,
    transparent: !!opt.transparent,
    opacity: opt.opacity ?? 1,
    side: opt.side ?? THREE.FrontSide,
    flatShading: !!opt.flatShading,
  });
}

export function createMaterials() {
  return {
    hull:     mat('#c2ccdb', { metalness: .62, roughness: .42 }),
    hull2:    mat('#93a0b4', { metalness: .6, roughness: .5 }),
    stealth:  mat('#78849a', { metalness: .45, roughness: .78 }),
    stealth2: mat('#5b6678', { metalness: .4, roughness: .82 }),
    dark:     mat('#2f3a4d', { metalness: .5, roughness: .6 }),
    black:    mat('#1b2230', { metalness: .35, roughness: .7 }),
    glass:    mat('#8fd6ff', { metalness: .95, roughness: .08, transparent: true, opacity: .55 }),
    canopy:   mat('#bfe9ff', { metalness: .98, roughness: .05, transparent: true, opacity: .32 }),
    gold:     mat('#b08c46', { metalness: .75, roughness: .38 }),
    copper:   mat('#c07a45', { metalness: .85, roughness: .4 }),
    rubber:   mat('#1a1e26', { metalness: .1, roughness: .95 }),
    metal:    mat('#cbd5e3', { metalness: .85, roughness: .28 }),
    steel:    mat('#a2aebe', { metalness: .8, roughness: .4 }),
    glow:     mat('#2f7bff', { metalness: .2, roughness: .3, emissive: 0x2f7bff, emissiveIntensity: 1.6 }),
    hot:      mat('#ff7a3c', { metalness: .3, roughness: .4, emissive: 0xff5a1f, emissiveIntensity: 1.8 }),
    fuel:     mat('#ffd166', { metalness: .1, roughness: .6, emissive: 0xffb020, emissiveIntensity: .35, transparent: true, opacity: .55 }),
    hyd:      mat('#34d399', { metalness: .2, roughness: .5, emissive: 0x10b981, emissiveIntensity: .3, transparent: true, opacity: .8 }),
    elec:     mat('#a78bfa', { metalness: .2, roughness: .5, emissive: 0x8b5cf6, emissiveIntensity: .35, transparent: true, opacity: .85 }),
    cool:     mat('#38bdf8', { metalness: .2, roughness: .5, emissive: 0x0ea5e9, emissiveIntensity: .3, transparent: true, opacity: .8 }),
    data:     mat('#f472b6', { metalness: .2, roughness: .5, emissive: 0xec4899, emissiveIntensity: .35, transparent: true, opacity: .85 }),
    ground:   mat('#0b1018', { metalness: .1, roughness: 1 }),
  };
}

/* ---------- geometry DSL ---------- */
function wingGeo(span, rootChord, tipChord, sweep, thickness, dihedral = 0) {
  const s = new THREE.Shape();
  const half = span / 2, sw = Math.tan(THREE.MathUtils.degToRad(sweep)) * half;
  s.moveTo(0, -rootChord / 2);
  s.lineTo(half, sw - tipChord / 2);
  s.lineTo(half, sw + tipChord / 2);
  s.lineTo(0, rootChord / 2);
  s.lineTo(0, -rootChord / 2);
  const g = new THREE.ExtrudeGeometry(s, { depth: thickness, bevelEnabled: true, bevelSize: thickness * .25, bevelThickness: thickness * .2, bevelSegments: 1, steps: 1 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, thickness / 2, 0);
  const geo = g.clone();
  // mirror half
  const m = g.clone().scale(-1, 1, 1);
  const merged = mergeGeos([geo, m]);
  if (dihedral) merged.rotateZ(THREE.MathUtils.degToRad(0));
  return merged;
}

function mergeGeos(list) {
  const pos = [], nor = [], idx = [];
  let offset = 0;
  for (const g of list) {
    const p = g.attributes.position, n = g.attributes.normal, ix = g.index;
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); }
    if (ix) for (let i = 0; i < ix.count; i++) idx.push(ix.getX(i) + offset);
    else for (let i = 0; i < p.count; i++) idx.push(i + offset);
    offset += p.count;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

function loftGeo(sections, seg = 20) {
  // sections: [[z, width, height, yOffset], ...]
  const rings = [];
  for (const [z, w, h, yo = 0] of sections) {
    const ring = [];
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      ring.push(new THREE.Vector3(Math.cos(a) * w / 2, Math.sin(a) * h / 2 + yo, z));
    }
    rings.push(ring);
  }
  const pos = [], idx = [];
  for (const r of rings) for (const v of r) pos.push(v.x, v.y, v.z);
  for (let s = 0; s < rings.length - 1; s++) {
    for (let i = 0; i < seg; i++) {
      const a = s * seg + i, b = s * seg + (i + 1) % seg, c = (s + 1) * seg + i, d = (s + 1) * seg + (i + 1) % seg;
      idx.push(a, b, c, b, d, c);
    }
  }
  // caps
  const firstC = pos.length / 3; pos.push(0, rings[0][0].y, sections[0][0]);
  for (let i = 0; i < seg; i++) idx.push(firstC, i, (i + 1) % seg);
  const lastStart = (rings.length - 1) * seg;
  const lastC = pos.length / 3;
  const lastSec = sections[sections.length - 1];
  pos.push(0, (lastSec[3] || 0), lastSec[0]);
  for (let i = 0; i < seg; i++) idx.push(lastC, lastStart + (i + 1) % seg, lastStart + i);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function bladeGeo(len, chord, thick) {
  const g = new THREE.BoxGeometry(chord, len, thick);
  g.translate(0, len / 2, 0);
  return g;
}

export function geoFromSpec(spec) {
  const [t, a = []] = [spec.t, spec.a];
  switch (t) {
    case 'box': return new THREE.BoxGeometry(a[0], a[1], a[2]);
    case 'cyl': return new THREE.CylinderGeometry(a[0], a[1] ?? a[0], a[2], a[3] ?? 24);
    case 'sph': return new THREE.SphereGeometry(a[0], a[1] ?? 24, a[2] ?? 16);
    case 'cone': return new THREE.ConeGeometry(a[0], a[1], a[2] ?? 24);
    case 'torus': return new THREE.TorusGeometry(a[0], a[1], a[2] ?? 12, a[3] ?? 32);
    case 'wing': { const k = 0.62; return wingGeo(a[0] * k, a[1] * k, a[2] * k, a[3], a[4], a[5] ?? 0); }
    case 'loft': return loftGeo(a[0], a[1] ?? 20);
    case 'pair': {
      const [w, h, d, gap] = a;
      const g1 = new THREE.BoxGeometry(w, h, d); g1.translate(gap, 0, 0);
      const g2 = new THREE.BoxGeometry(w, h, d); g2.translate(-gap, 0, 0);
      return mergeGeos([g1, g2]);
    }
    case 'fin': { const k = 0.62; const g = wingGeo(a[0] * k, a[1] * k, a[2] * k, a[3], a[4] ?? 0.08); g.rotateZ(Math.PI / 2); return g; }
    case 'blade': return bladeGeo(a[0], a[1], a[2]);
    case 'disc': { const g = new THREE.CylinderGeometry(a[0], a[0], a[1] ?? 0.04, a[2] ?? 32); return g; }
    default: return new THREE.BoxGeometry(1, 1, 1);
  }
}

/* ---------- orbit controls ---------- */
class Orbit {
  constructor(camera, dom) {
    this.cam = camera; this.dom = dom;
    this.target = new THREE.Vector3();
    this.theta = Math.PI * 0.25; this.phi = Math.PI * 0.36;
    this.radius = 6; this.minR = 1.5; this.maxR = 40;
    this.tTheta = this.theta; this.tPhi = this.phi; this.tRadius = this.radius;
    this.dragging = false; this.px = 0; this.py = 0; this.autoSpeed = 0.12; this.auto = true;
    this.pointers = new Map(); this.lastDist = 0;
    this._bind();
    this.apply(true);
  }
  _bind() {
    const d = this.dom;
    d.addEventListener('pointerdown', e => {
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size === 1) { this.dragging = true; this.px = e.clientX; this.py = e.clientY; d.setPointerCapture(e.pointerId); }
    });
    d.addEventListener('pointermove', e => {
      if (!this.pointers.has(e.pointerId)) return;
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size >= 2) {
        const p = [...this.pointers.values()];
        const dist = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
        if (this.lastDist) this.tRadius = THREE.MathUtils.clamp(this.tRadius * (this.lastDist / dist), this.minR, this.maxR);
        this.lastDist = dist;
        return;
      }
      if (!this.dragging) return;
      const dx = e.clientX - this.px, dy = e.clientY - this.py;
      this.px = e.clientX; this.py = e.clientY;
      this.tTheta -= dx * 0.008;
      this.tPhi = THREE.MathUtils.clamp(this.tPhi - dy * 0.006, 0.08, Math.PI - 0.08);
      this.auto = false;
    });
    const up = e => {
      this.pointers.delete(e.pointerId);
      if (this.pointers.size < 2) this.lastDist = 0;
      if (this.pointers.size === 0) this.dragging = false;
    };
    d.addEventListener('pointerup', up); d.addEventListener('pointercancel', up);
    d.addEventListener('wheel', e => {
      e.preventDefault();
      this.tRadius = THREE.MathUtils.clamp(this.tRadius * (1 + Math.sign(e.deltaY) * 0.09), this.minR, this.maxR);
    }, { passive: false });
  }
  setFrame(radius, target) {
    this.minR = radius * 0.42; this.maxR = radius * 3.4;
    this.tRadius = this.radius = radius; this.target.copy(target);
    this.tPhi = this.phi = Math.PI * 0.38; this.tTheta = this.theta = Math.PI * 0.32;
    this.apply(true);
  }
  apply(instant) {
    const k = instant ? 1 : 0.12;
    this.theta += (this.tTheta - this.theta) * k;
    this.phi += (this.tPhi - this.phi) * k;
    this.radius += (this.tRadius - this.radius) * k;
    const sp = Math.sin(this.phi);
    this.cam.position.set(
      this.target.x + this.radius * sp * Math.sin(this.theta),
      this.target.y + this.radius * Math.cos(this.phi),
      this.target.z + this.radius * sp * Math.cos(this.theta)
    );
    this.cam.lookAt(this.target);
  }
  update(dt) {
    if (this.auto) this.tTheta += this.autoSpeed * dt;
    this.apply(false);
  }
}

/* ---------- environment ---------- */
function makeEnv(renderer) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#8fb4e6'); grad.addColorStop(0.42, '#33435c');
  grad.addColorStop(0.52, '#141b26'); grad.addColorStop(1, '#05070c');
  g.fillStyle = grad; g.fillRect(0, 0, 512, 256);
  const glow = g.createRadialGradient(150, 60, 4, 150, 60, 130);
  glow.addColorStop(0, 'rgba(255,255,255,.95)'); glow.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = glow; g.fillRect(0, 0, 512, 256);
  const glow2 = g.createRadialGradient(380, 90, 4, 380, 90, 110);
  glow2.addColorStop(0, 'rgba(90,150,255,.75)'); glow2.addColorStop(1, 'rgba(90,150,255,0)');
  g.fillStyle = glow2; g.fillRect(0, 0, 512, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromEquirectangular(tex).texture;
  tex.dispose(); pmrem.dispose();
  return env;
}

/* ---------- viewer ---------- */
export class Viewer {
  constructor(container, opts = {}) {
    this.container = container;
    this.opts = opts;
    this.mats = createMaterials();
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(38, 1, 0.05, 400);
    this.scene.environment = makeEnv(this.renderer);
    this.scene.environmentIntensity = 0.85;

    const hemi = new THREE.HemisphereLight(0xbcd6ff, 0x0a0f18, 0.75);
    this.scene.add(hemi);
    const key = new THREE.DirectionalLight(0xffffff, 2.3); key.position.set(5, 8, 6); this.scene.add(key);
    const rim = new THREE.DirectionalLight(0x5b9cff, 1.25); rim.position.set(-7, 4, -6); this.scene.add(rim);
    const fill = new THREE.DirectionalLight(0xbfe4ff, 0.55); fill.position.set(0, -5, 4); this.scene.add(fill);

    this.grid = new THREE.GridHelper(28, 28, 0x1b3a6b, 0x122238);
    this.grid.material.transparent = true; this.grid.material.opacity = .55;
    this.grid.position.y = -0.01;
    this.scene.add(this.grid);

    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.parts = [];
    this.byId = new Map();
    this.explode = 0;
    this.layers = { fuel: true, hyd: true, elec: true, cool: true, data: true, heat: true, struct: true };
    this.selected = null;
    this.sim = null;
    this.simT = 0;
    this.subsystem = null;
    this.sectionZ = 1;
    this.clipPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1000);
    this.renderer.localClippingEnabled = true;
    this.orbit = new Orbit(this.camera, this.renderer.domElement);
    this.clock = new THREE.Clock();
    this._resize = this.resize.bind(this);
    window.addEventListener('resize', this._resize);
    if (window.ResizeObserver) { this.ro = new ResizeObserver(this._resize); this.ro.observe(container); }
    this.resize();
    this.raf = requestAnimationFrame(this.loop.bind(this));
  }

  resize() {
    const w = this.container.clientWidth || 1, h = this.container.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  setModel(parts, opts = {}) {
    this.clear();

    this.modelOpts = opts;
    const group = new THREE.Group();
    let count = 0;
    for (const p of parts) {
      const geo = geoFromSpec(p.g);
      const m = (this.mats[p.m] || this.mats.hull).clone();
      const mesh = new THREE.Mesh(geo, m);
      const pos = p.p || [0, 0, 0];
      mesh.position.set(pos[0], pos[1], pos[2]);
      if (p.r) mesh.rotation.set(...p.r.map(v => THREE.MathUtils.degToRad(v)));
      if (p.s) mesh.scale.set(p.s[0], p.s[1], p.s[2]);
      mesh.castShadow = false; mesh.receiveShadow = false;
      mesh.userData = { part: p, base: mesh.position.clone(), explode: new THREE.Vector3(...(p.ex || [0, 0, 0])), layers: p.lay || [] };
      mesh.name = p.id;
      group.add(mesh);
      this.parts.push(mesh);
      this.byId.set(p.id, mesh);
      count++;
    }
    this.root.add(group);
    this.group = group;
    if (opts.scale) group.scale.setScalar(opts.scale);
    group.rotation.y = opts.rotY ?? -0.5;
    this.baseRotY = group.rotation.y;
    this.frame();
    return count;
  }

  frame() {
    const box = new THREE.Box3().setFromObject(this.root);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const fov = this.camera.fov * Math.PI / 180;
    const aspect = this.camera.aspect || 1;
    const fit = aspect < 1.05 ? 1.12 : (aspect < 1.4 ? 1.3 : 1.55);
    const dist = (maxDim / 2) / Math.tan(fov / 2) * fit;
    this.orbit.target.copy(center);
    this.orbit.setFrame(dist, center);
    this.grid.position.y = box.min.y - 0.02;
  }

  clear() {
    if (this.group) { this.root.remove(this.group); }
    for (const m of this.parts) { if (m.geometry) m.geometry.dispose(); }
    this.parts = []; this.byId.clear(); this.selected = null; this.sim = null; this.simT = 0;
    this.group = null;
  }

  setExplode(v) {
    this.explode = v;
    for (const m of this.parts) {
      const d = m.userData.explode;
      m.position.copy(m.userData.base).addScaledVector(d, v);
    }
  }

  setLayer(name, on) {
    this.layers[name] = on;
    for (const m of this.parts) {
      const p = m.userData.part;
      const ls = m.userData.layers;
      if (!ls.length) continue;
      m.visible = this.layerVisible(p);
    }
  }

  setSection(v) {
    // v: 0..1 -> clip along Z (0 = full, 1 = fully cut)
    this.sectionZ = v;
    const box = new THREE.Box3().setFromObject(this.root);
    const zmin = box.min.z, zmax = box.max.z;
    const z = zmin + (zmax - zmin) * (0.02 + v * 0.98);
    this.clipPlane.constant = z;
    for (const m of this.parts) {
      const mat = m.material;
      mat.clippingPlanes = v > 0.005 ? [this.clipPlane] : null;
      mat.needsUpdate = true;
    }
  }

  setSubsystem(id) {
    this.subsystem = id;
    for (const m of this.parts) {
      const p = m.userData.part;
      const inSub = !id || (p.sub && p.sub.includes(id));
      m.visible = inSub ? (this.layerVisible(p) ? true : false) : true;
      m.userData.dim = !inSub;
      const mat = m.material;
      if (!mat.userData._base) mat.userData._base = { e: mat.emissive.getHex(), i: mat.emissiveIntensity, o: mat.opacity, t: mat.transparent };
      const b = mat.userData._base;
      if (m.userData.dim) {
        if (mat.transparent && b.o < 0.4) { mat.opacity = b.o; } else { mat.transparent = true; mat.opacity = 0.1; }
      } else {
        mat.opacity = b.o; mat.transparent = b.t;
      }
    }
  }

  highlight(ids, dimOthers = true) {
    const set = new Set(ids || []);
    for (const m of this.parts) {
      const mat = m.material;
      if (!mat.userData._base) mat.userData._base = { e: mat.emissive.getHex(), i: mat.emissiveIntensity, o: mat.opacity, t: mat.transparent };
      const b = mat.userData._base;
      if (!set.size) { mat.emissive.setHex(b.e); mat.emissiveIntensity = b.i; mat.opacity = b.o; mat.transparent = b.t; continue; }
      if (set.has(m.name)) {
        mat.emissive.setHex(0x2f7bff); mat.emissiveIntensity = 1.0;
        mat.opacity = b.o; mat.transparent = b.t;
      } else if (dimOthers) {
        mat.emissive.setHex(b.e); mat.emissiveIntensity = b.i * 0.3;
        mat.transparent = true; mat.opacity = Math.min(b.o, 0.12);
      }
    }
  }

  layerVisible(p) {
    const ls = p.lay || [];
    if (!ls.length) return true;
    return ls.some(l => this.layers[l] !== false);
  }

  select(id) {
    this.selected = id;
    for (const m of this.parts) {
      const isSel = m.name === id;
      const mat = m.material;
      if (!mat.userData._base) mat.userData._base = { e: mat.emissive.getHex(), i: mat.emissiveIntensity, o: mat.opacity, t: mat.transparent };
      if (isSel) {
        mat.emissive.setHex(0x2f7bff); mat.emissiveIntensity = 1.1;
        if (!mat.transparent) { mat.transparent = true; mat.opacity = 1; }
      } else {
        const b = mat.userData._base;
        mat.emissive.setHex(b.e); mat.emissiveIntensity = b.i;
        mat.opacity = b.o; mat.transparent = b.t;
      }
    }
  }

  setSim(sim) { this.sim = sim; this.simT = 0; }

  loop() {
    this.raf = requestAnimationFrame(this.loop.bind(this));
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.orbit.update(dt);
    if (this.sim) {
      this.simT += dt;
      for (const m of this.parts) {
        const p = m.userData.part;
        if (p.spin) {
          m.rotation.x += THREE.MathUtils.degToRad(p.spin[0] || 0) * dt * 60;
          m.rotation.y += THREE.MathUtils.degToRad(p.spin[1] || 0) * dt * 60;
          m.rotation.z += THREE.MathUtils.degToRad(p.spin[2] || 0) * dt * 60;
        }
        if (p.pulse) {
          const mat = m.material;
          const base = mat.userData._base || { i: 1 };
          mat.emissiveIntensity = (base.i || 1) * (0.75 + 0.45 * Math.sin(this.simT * (p.pulse || 3)));
        }
      }
      if (this.group && this.opts.spinSim) this.group.rotation.y = this.baseRotY + Math.sin(this.simT * 0.6) * 0.06;
    }
    this.renderer.render(this.scene, this.camera);
  }

  resetView() { this.frame(); }
  setAuto(v) { this.orbit.auto = v; }

  dispose() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this._resize);
    if (this.ro) this.ro.disconnect();
    this.clear();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode) this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
  }
}
