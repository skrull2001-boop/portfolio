// Effetti pronti da montare in un <canvas> (ognuno ritorna { update(t, dt), resize() }).
// Uso: const fx = [glassTitle(canvas, {...}), ...]; un solo ciclo: fx.forEach(f => visibile(canvas) && f.update(t, dt)).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const fit = (r, cam, c) => { const w = c.clientWidth, h = c.clientHeight; r.setSize(w, h, false); if (cam && cam.isPerspectiveCamera) { cam.aspect = w / h; cam.updateProjectionMatrix(); } };
export const visible = el => { const b = el.getBoundingClientRect(); return b.bottom > 0 && b.top < innerHeight; };

// Vetro iridescente davanti a un titolo (due righe, la seconda col gradiente del brand)
export function glassTitle(canvas, { lines = ['ANDREA', 'VACCHINI'], shape = 'knot' } = {}) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true }); r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.toneMapping = THREE.ACESFilmicToneMapping;
  const s = new THREE.Scene(); s.background = new THREE.Color('#05060f'); s.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), .04).texture;
  const cam = new THREE.PerspectiveCamera(35, 1, .1, 100); cam.position.z = 14;
  const tc = document.createElement('canvas'); tc.width = 2048; tc.height = 1024; const g = tc.getContext('2d');
  g.fillStyle = '#05060f'; g.fillRect(0, 0, 2048, 1024); g.textAlign = 'center'; g.textBaseline = 'middle';
  const font = t => { let f = 260; g.font = '800 ' + f + 'px Sora, Arial, sans-serif'; while (g.measureText(t).width > 1500 && f > 60) { f -= 8; g.font = '800 ' + f + 'px Sora, Arial, sans-serif'; } };
  font(lines[0]); g.fillStyle = '#f4f6ff'; g.fillText(lines[0], 1024, lines[1] ? 380 : 512);
  if (lines[1]) { const gr = g.createLinearGradient(300, 0, 1750, 0); gr.addColorStop(0, '#22e3ff'); gr.addColorStop(.5, '#8b5cff'); gr.addColorStop(1, '#ff4fd8'); font(lines[1]); g.fillStyle = gr; g.fillText(lines[1], 1024, 650); }
  const tex = new THREE.CanvasTexture(tc); tex.colorSpace = THREE.SRGBColorSpace;
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(20, 10), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); plane.position.set(0, .6, -3); s.add(plane);
  const geo = shape === 'sphere' ? new THREE.IcosahedronGeometry(2.1, 8) : shape === 'torus' ? new THREE.TorusGeometry(1.9, .7, 64, 160) : new THREE.TorusKnotGeometry(1.5, .5, 260, 48);
  const glass = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ transmission: 1, thickness: 1.6, roughness: .04, ior: 1.45, clearcoat: 1, dispersion: 5, iridescence: .6, iridescenceIOR: 1.3, attenuationColor: '#bfe9ff', attenuationDistance: 6 }));
  s.add(glass); const pl = new THREE.PointLight('#22e3ff', 40, 30); pl.position.set(4, 3, 6); s.add(pl);
  let mx = 0, my = 0, tx = 0, ty = 0; addEventListener('pointermove', e => { tx = (e.clientX / innerWidth - .5) * 2; ty = (e.clientY / innerHeight - .5) * 2; });
  let k = 1;
  const resize = () => { fit(r, cam, canvas); const vh = 2 * 17 * Math.tan(THREE.MathUtils.degToRad(17.5)), vw = vh * cam.aspect; k = Math.min(1, vw / 15.5); plane.scale.setScalar(k); glass.scale.setScalar(Math.max(.55, k)); }; resize();
  return { resize, update(t, dt) { mx += (tx - mx) * Math.min(1, dt * 4); my += (ty - my) * Math.min(1, dt * 4); glass.position.set(mx * 4.2 * k, -my * 2.2 + .4 * k, 1.5); glass.rotation.set(t * .25 + my * .6, t * .35 + mx * .8, 0); r.render(s, cam); } };
}

// Anello di schermate curve; progress 0..1 -> rotazione; onIndex(i) quando cambia il progetto davanti
export function ring(canvas, { images, onIndex = () => {} }) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); r.setPixelRatio(Math.min(devicePixelRatio, 2));
  const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, .1, 100); cam.position.z = 12;
  const RAD = 7.2, G = new THREE.Group(); s.add(G); const mats = [];
  images.forEach((u, i) => { const t = new THREE.TextureLoader().load(u); t.colorSpace = THREE.SRGBColorSpace; const g = new THREE.PlaneGeometry(4.6, 3, 48, 1), pos = g.attributes.position;
    for (let k = 0; k < pos.count; k++) { const x = pos.getX(k), a = x / RAD; pos.setXYZ(k, Math.sin(a) * RAD, pos.getY(k), Math.cos(a) * RAD - RAD); }
    const m = new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, transparent: true }); const mesh = new THREE.Mesh(g, m); const h = new THREE.Group(); h.rotation.y = i / images.length * Math.PI * 2; mesh.position.z = RAD; h.add(mesh); G.add(h); mats.push(m); });
  [-2, 2].forEach((y, k) => { const t = new THREE.Mesh(new THREE.TorusGeometry(RAD + .2, .012, 6, 200), new THREE.MeshBasicMaterial({ color: k ? '#8b5cff' : '#22e3ff' })); t.rotation.x = Math.PI / 2; t.position.y = y; G.add(t); });
  G.position.set(0, 1, -RAD + 3.2);
  let progress = 0, rot = 0, cur = -1; const n = images.length;
  const resize = () => { fit(r, cam, canvas); cam.position.z = cam.aspect < 1 ? 12 / Math.max(.42, cam.aspect) * .62 : 12; }; resize();
  return { resize, set progress(v) { progress = v; }, update(t, dt) { rot += (-progress * Math.PI * 2 * (n - 1) / n - rot) * Math.min(1, dt * 3.5); G.rotation.y = rot;
    const f = (-rot / (Math.PI * 2)) * n, idx = ((Math.round(f) % n) + n) % n; mats.forEach((m, i) => { const d = Math.abs(((f - i) % n + n * 1.5) % n - n / 2); m.color.setScalar(.4 + .6 * Math.max(0, 1 - d * 1.2)); });
    if (idx !== cur) { cur = idx; onIndex(idx); } r.render(s, cam); } };
}

// Cervello di note collegate con impulsi; .lit (0..1) accende un percorso dorato
export function brain(canvas, { offsetX = 8 } = {}) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true }); r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setClearColor('#05060f');
  const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(45, 1, .1, 200); cam.position.z = 30; const G = new THREE.Group(); s.add(G);
  const nodes = []; for (let i = 0; i < 800; i++) { let p; do { p = new THREE.Vector3(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1); } while (p.length() > 1); const sd = p.x > 0 ? 1 : -1; p.x = p.x * 7 + sd * 1.2; p.y *= 6.4; p.z *= 8.5; nodes.push(p); }
  G.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(nodes), new THREE.PointsMaterial({ color: '#8ea4ff', size: .24, transparent: true, opacity: .95, blending: THREE.AdditiveBlending, depthWrite: false })));
  const edges = []; for (let i = 0; i < nodes.length; i++) { const near = []; for (let j = 0; j < nodes.length; j++) if (j !== i) { const d = nodes[i].distanceToSquared(nodes[j]); if (d < 6) near.push([d, j]); } near.sort((a, b) => a[0] - b[0]).slice(0, 3).forEach(([, j]) => { if (i < j) edges.push([i, j]); }); }
  const lp = []; edges.forEach(([a, b]) => lp.push(nodes[a], nodes[b])); G.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(lp), new THREE.LineBasicMaterial({ color: '#4a5cff', transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false })));
  const PN = 300, pp = new Float32Array(PN * 3), pulses = [...Array(PN)].map(() => ({ e: (Math.random() * edges.length) | 0, t: Math.random(), v: .4 + Math.random() * .8 }));
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); G.add(new THREE.Points(pg, new THREE.PointsMaterial({ color: '#22e3ff', size: .32, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })));
  // percorso da sinistra a destra
  let curN = nodes.reduce((b, p, i) => p.x < nodes[b].x ? i : b, 0); const target = nodes.reduce((b, p, i) => p.x > nodes[b].x ? i : b, 0), path = [curN];
  for (let k = 0; k < 16; k++) { let best = -1, bd = 1e9; for (let j = 0; j < nodes.length; j++) { if (path.includes(j)) continue; const d = nodes[curN].distanceTo(nodes[j]); const sc = d * 1.2 + nodes[j].distanceTo(nodes[target]) * .35; if (d < 4.5 && sc < bd) { bd = sc; best = j; } } if (best < 0) break; path.push(best); curN = best; }
  const hg = new THREE.BufferGeometry().setFromPoints(path.map(i => nodes[i])); hg.setDrawRange(0, 0); G.add(new THREE.Line(hg, new THREE.LineBasicMaterial({ color: '#ffd27a' })));
  // "domanda": tanti percorsi da note diverse verso una nota-risposta, più i collegamenti vicini che si accendono a onda
  const adj = nodes.map(() => []); edges.forEach(([a, b], k) => { adj[a].push([b, k]); adj[b].push([a, k]); });
  const bfs = (a, b) => { const prev = new Map([[a, null]]), q = [a]; while (q.length) { const x = q.shift(); if (x === b) break; for (const [y, k] of adj[x]) if (!prev.has(y)) { prev.set(y, [x, k]); q.push(y); } } if (!prev.has(b)) return null; const out = []; let c = b; while (prev.get(c)) { const [x, k] = prev.get(c); out.unshift([x, c, k]); c = x; } return out; };
  const LMAX = 1400, lpos = new Float32Array(LMAX * 6), lcol = new Float32Array(LMAX * 6), lord = new Float32Array(LMAX * 2);
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lpos, 3)); lg.setAttribute('color', new THREE.BufferAttribute(lcol, 3)); lg.setAttribute('aO', new THREE.BufferAttribute(lord, 1));
  const LU = { uLit: { value: 0 }, uT: { value: 0 } };
  const litLines = new THREE.LineSegments(lg, new THREE.ShaderMaterial({ uniforms: LU, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute float aO; varying vec3 vC; varying float vA; uniform float uLit, uT; void main(){ vC=color; float on=smoothstep(aO, aO+.06, uLit); vA=on*(.75+.25*sin(uT*6.+aO*30.)); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 vC; varying float vA; void main(){ if(vA<.01) discard; gl_FragColor=vec4(vC*1.6, vA); }' }));
  lg.setDrawRange(0, 0); G.add(litLines);
  const nlit = new Float32Array(300 * 3), nord = new Float32Array(300); const ngl = new THREE.BufferGeometry(); ngl.setAttribute('position', new THREE.BufferAttribute(nlit, 3)); ngl.setAttribute('aO', new THREE.BufferAttribute(nord, 1)); ngl.setDrawRange(0, 0);
  G.add(new THREE.Points(ngl, new THREE.ShaderMaterial({ uniforms: LU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute float aO; uniform float uLit; varying float vA; void main(){ vA=smoothstep(aO, aO+.05, uLit); vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=(2.+vA*4.)*(60./-mv.z); gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'varying float vA; void main(){ vec2 q=gl_PointCoord-.5; float d=length(q); if(d>.5||vA<.01) discard; gl_FragColor=vec4(1.,.85,.5,(1.-d*2.)*vA); }' })));
  let litEdges = [];
  const ask = (nPaths = 9) => {
    const center = nodes.reduce((b, p, i) => (p.lengthSq() < nodes[b].lengthSq() && adj[i].length > 1) ? i : b, 0), ans = center;
    const dist = new Map([[ans, 0]]), prevN = new Map(), q = [ans]; while (q.length) { const x = q.shift(); for (const [y, k] of adj[x]) if (!dist.has(y)) { dist.set(y, dist.get(x) + 1); prevN.set(y, [x, k]); q.push(y); } }
    const far = [...dist.entries()].sort((u, v) => v[1] - u[1]).slice(0, Math.max(40, dist.size / 3 | 0));
    const main = new Map(), order = new Map(), nodeOrd = new Map();
    for (let k = 0; k < nPaths && far.length; k++) { const st = far[(Math.random() * far.length) | 0][0]; const pth = []; let cN = st; while (prevN.has(cN)) { const [x, e] = prevN.get(cN); pth.push([cN, x, e]); cN = x; }
      pth.forEach(([a2, b2, e], i) => { const o = i / Math.max(1, pth.length) * .7; if (!order.has(e) || order.get(e) > o) order.set(e, o); main.set(e, true); [a2, b2].forEach((n, j) => { const v = o + j * .7 / Math.max(1, pth.length); if (!nodeOrd.has(n) || nodeOrd.get(n) > v) nodeOrd.set(n, v); }); }); }
    // vicini a 2 salti (ciano)
    [...nodeOrd.entries()].forEach(([n, o]) => adj[n].forEach(([m, e]) => { if (!order.has(e)) order.set(e, Math.min(.95, o + .06 + Math.random() * .06)); adj[m].forEach(([m2, e2]) => { if (!order.has(e2) && Math.random() < .6) order.set(e2, Math.min(.98, o + .14 + Math.random() * .08)); }); }));
    let i = 0; litEdges = [];
    for (const [e, o] of order) { if (i >= LMAX) break; const [a, b] = edges[e], A = nodes[a], B = nodes[b], gold = main.has(e);
      lpos.set([A.x, A.y, A.z, B.x, B.y, B.z], i * 6); const c = gold ? [1, .82, .45] : [.13, .89, 1]; lcol.set([...c, ...c], i * 6); lord.set([o, o], i * 2); if (gold) litEdges.push(e); i++; }
    lg.setDrawRange(0, i * 2); lg.attributes.position.needsUpdate = lg.attributes.color.needsUpdate = lg.attributes.aO.needsUpdate = true;
    let j = 0; for (const [n, o] of nodeOrd) { if (j >= 300) break; nlit.set([nodes[n].x, nodes[n].y, nodes[n].z], j * 3); nord[j] = o; j++; }
    ngl.setDrawRange(0, j); ngl.attributes.position.needsUpdate = ngl.attributes.aO.needsUpdate = true; LU.uLit.value = 0;
  };
  let progress = 0, lit = 0, baseZ = 30;
  const resize = () => { fit(r, cam, canvas); const portrait = cam.aspect < 1; G.position.x = portrait ? 0 : offsetX; G.position.y = portrait ? -4 : 0; baseZ = portrait ? 46 : 30; }; resize();
  return { resize, ask, set progress(v) { progress = v; }, set lit(v) { lit = v; }, set wave(v) { LU.uLit.value = v; }, update(t, dt) {
    LU.uT.value = t;
    pulses.forEach((p, i) => { p.t += dt * p.v * (litEdges.length && i % 2 ? 2.2 : 1); if (p.t > 1) { p.t = 0; p.e = litEdges.length && i % 2 && LU.uLit.value > .3 ? litEdges[(Math.random() * litEdges.length) | 0] : (Math.random() * edges.length) | 0; } const [a, b] = edges[p.e]; pp.set([nodes[a].x + (nodes[b].x - nodes[a].x) * p.t, nodes[a].y + (nodes[b].y - nodes[a].y) * p.t, nodes[a].z + (nodes[b].z - nodes[a].z) * p.t], i * 3); });
    pg.attributes.position.needsUpdate = true; hg.setDrawRange(0, Math.round(lit * path.length)); G.rotation.y = -.5 + progress * 1.4 + t * .03; cam.position.z = baseZ - progress * 8; r.render(s, cam); } };
}

// Blob cromati in raymarching (seguono il mouse)
export function blob(canvas, { dim = .55 } = {}) {
  const r = new THREE.WebGLRenderer({ canvas }); r.setPixelRatio(Math.min(devicePixelRatio, 1.25));
  const s = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const U = { uT: { value: 0 }, uR: { value: new THREE.Vector2(1, 1) }, uM: { value: new THREE.Vector2() }, uD: { value: dim } };
  s.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position,1.); }',
    fragmentShader: `precision highp float; varying vec2 v; uniform float uT,uD; uniform vec2 uR,uM;
    float smin(float a,float b,float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }
    float map(vec3 p){ float d=length(p-vec3(uM,0.))-.35; for(int i=0;i<7;i++){ float f=float(i),t=uT*.4; vec3 c=vec3(sin(t*(.7+f*.13)+f*1.7)*1.6,cos(t*(.6+f*.11)+f*2.3)*.9,sin(t*.5+f)*.4); d=smin(d,length(p-c)-(.26+.06*float(i%3)),.45); } return d; }
    vec3 nor(vec3 p){ vec2 e=vec2(.0015,0.); return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx))); }
    vec3 env(vec3 d){ vec3 c=mix(vec3(.02,.025,.06),vec3(.04,.08,.19),d.y*.5+.5); c+=vec3(.13,.89,1.)*pow(max(0.,dot(d,normalize(vec3(.6,.5,.6)))),12.)*2.2; c+=vec3(.55,.36,1.)*pow(max(0.,dot(d,normalize(vec3(-.7,.2,.5)))),8.)*1.6; c+=vec3(1.,.31,.85)*pow(max(0.,dot(d,normalize(vec3(0.,-.8,.4)))),10.)*1.3; return c; }
    void main(){ vec2 uv=(v-.5)*vec2(uR.x/uR.y,1.)*2.; vec3 ro=vec3(0,0,3.2),rd=normalize(vec3(uv,-2.2)); float t=0.; bool hit=false; for(int i=0;i<80;i++){ float d=map(ro+rd*t); if(d<.001){hit=true;break;} t+=d; if(t>8.)break; }
      vec3 col=vec3(.02,.024,.06); if(hit){ vec3 p=ro+rd*t,n=nor(p); vec3 rf=reflect(rd,n); float fr=pow(1.-max(0.,dot(n,-rd)),3.); col=env(rf)*(.45+fr*.8); } gl_FragColor=vec4(col*uD,1.); }` })));
  addEventListener('pointermove', e => { const b = canvas.getBoundingClientRect(); window.gsap.to(U.uM.value, { x: ((e.clientX - b.left) / b.width - .5) * 2 * b.width / b.height, y: -((e.clientY - b.top) / b.height - .5) * 2, duration: .9 }); });
  const resize = () => { r.setSize(canvas.clientWidth, canvas.clientHeight, false); U.uR.value.set(canvas.clientWidth, canvas.clientHeight); }; resize();
  return { resize, update(t) { U.uT.value = t; r.render(s, cam); } };
}

// Dissolvenza a fuoco tra immagini; progress 0..(n-1)
export function burn(canvas, { images }) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true }); r.setPixelRatio(Math.min(devicePixelRatio, 2));
  const s = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const T = images.map(u => { const t = new THREE.TextureLoader().load(u); t.colorSpace = THREE.SRGBColorSpace; return t; });
  const U = { uA: { value: T[0] }, uB: { value: T[1] || T[0] }, uP: { value: 0 }, uT: { value: 0 } };
  s.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position,1.); }',
    fragmentShader: `uniform sampler2D uA,uB; uniform float uP,uT; varying vec2 v; float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p*=2.1; a*=.5; } return s; }
    void main(){ float nz=fbm(v*vec2(4.,2.5)+uT*.05)*.75+v.x*.25; float e=uP*1.35-.15; float m=smoothstep(e-.02,e+.02,nz); vec2 off=(nz-e)*vec2(.04,.02);
      vec3 c=mix(texture2D(uB,v).rgb,texture2D(uA,v+off*(1.-m)).rgb,m); float edge=1.-smoothstep(0.,.06,abs(nz-e));
      c+=mix(vec3(.13,.89,1.),vec3(.55,.36,1.),smoothstep(-.05,.05,nz-e))*3.*edge*step(.001,uP)*step(uP,.999); gl_FragColor=vec4(c,1.); }` })));
  let seg = -1, progress = 0;
  const resize = () => r.setSize(canvas.clientWidth, canvas.clientHeight, false); resize();
  return { resize, set progress(p) { progress = p; }, update(t) { const k = Math.min(T.length - 2, Math.max(0, Math.floor(progress))); if (k !== seg) { seg = k; U.uA.value = T[k]; U.uB.value = T[k + 1]; } U.uP.value = Math.min(1, Math.max(0, progress - k)); U.uT.value = t; r.render(s, cam); } };
}
