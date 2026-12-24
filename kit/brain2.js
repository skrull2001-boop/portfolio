// Cervello 3D per sfondi chiari: superficie con pieghe ben definita, nodi interni, sinapsi che si accendono da sole.
// brain2(canvas) -> { update(t, dt), resize(), fire(n, len), set focus(v), set x(v) }
import * as THREE from 'three';

export function brain2(canvas, { nodes: NN = 1500, dark = false } = {}) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setClearColor(0x000000, 0);
  const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, .1, 200); cam.position.set(0, 0, 34);
  const G = new THREE.Group(); s.add(G);
  const nodes = [], surf = [];
  const fold = (x, y, z) => .07 * Math.sin(x * 2.6 + Math.sin(y * 3.1) * 1.4) * Math.cos(z * 2.2 + x) + .04 * Math.sin(y * 7 + z * 5);
  for (let i = 0; i < NN; i++) {
    const inner = i % 5 === 0; const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, sq = Math.sqrt(1 - u * u);
    let x = sq * Math.cos(th), y = u, z = sq * Math.sin(th); const side = x >= 0 ? 1 : -1;
    const k = inner ? .35 + Math.random() * .55 : 1 + fold(x, y, z);
    x = (x * 5.6 * k) + side * .55; y = y * 5.2 * k * (y < 0 ? .85 : 1) + .6; z = z * 7.4 * k;
    if (Math.abs(x) < .45 && !inner) x = side * .45;
    nodes.push(new THREE.Vector3(x, y, z)); surf.push(!inner);
  }
  for (let i = 0; i < 160; i++) { const a = Math.random() * Math.PI * 2, rr = Math.random(); nodes.push(new THREE.Vector3(Math.cos(a) * 2.4 * rr, -4.3 + Math.random() * 1.2, -5 + Math.sin(a) * 1.6 * rr)); surf.push(true); }
  const N = nodes.length;
  const sideOf = nodes.map(p => p.x >= 0 ? 1 : -1), aSide = new Float32Array(N); sideOf.forEach((v, i) => aSide[i] = v);
  const C = dark ? { node: '#8ea4ff', edge: '#4a5cff', fire: ['#ffd27a', '#22e3ff'] } : { node: '#4338ca', edge: '#6366f1', fire: ['#d946ef', '#06b6d4'] };
  const npos = new Float32Array(N * 3), nsz = new Float32Array(N), nheat = new Float32Array(N);
  nodes.forEach((p, i) => { npos.set([p.x, p.y, p.z], i * 3); nsz[i] = surf[i] ? .8 + Math.random() * .9 : .5 + Math.random() * .6; });
  const ng = new THREE.BufferGeometry(); ng.setAttribute('position', new THREE.BufferAttribute(npos, 3)); ng.setAttribute('aS', new THREE.BufferAttribute(nsz, 1)); ng.setAttribute('aH', new THREE.BufferAttribute(nheat, 1)); ng.setAttribute('aSd', new THREE.BufferAttribute(aSide, 1));
  const U = { uPx: { value: Math.min(devicePixelRatio, 2) }, uN: { value: new THREE.Color(C.node) }, uF: { value: new THREE.Color(C.fire[0]) }, uF2: { value: new THREE.Color(C.fire[1]) }, uSep: { value: 0 } };
  G.add(new THREE.Points(ng, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false,
    vertexShader: 'attribute float aS, aH, aSd; uniform float uPx, uSep; varying float vH; void main(){ vH=aH; vec3 p=position; p.x+=aSd*uSep; vec4 mv=modelViewMatrix*vec4(p,1.); gl_PointSize=uPx*aS*(1.+aH*2.2)*(70./-mv.z); gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'uniform vec3 uN,uF,uF2; varying float vH; void main(){ vec2 q=gl_PointCoord-.5; float d=length(q); if(d>.5) discard; vec3 c=mix(uN, mix(uF2,uF,vH), smoothstep(0.,.6,vH)); float a=(1.-smoothstep(.3,.5,d))*(.6+vH*.4); gl_FragColor=vec4(c,a); }' })));
  const edges = [], adj = nodes.map(() => []);
  const cell = 2.2, grid = new Map(), key = (x, y, z) => x + ',' + y + ',' + z;
  nodes.forEach((p, i) => { const k = key(Math.floor(p.x / cell), Math.floor(p.y / cell), Math.floor(p.z / cell)); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); });
  nodes.forEach((p, i) => { const cx = Math.floor(p.x / cell), cy = Math.floor(p.y / cell), cz = Math.floor(p.z / cell), near = [];
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) (grid.get(key(cx + a, cy + b, cz + c)) || []).forEach(j => { if (j !== i) near.push([p.distanceToSquared(nodes[j]), j]); });
    near.sort((u, v) => u[0] - v[0]).slice(0, 3).forEach(([, j]) => { if (i < j && !adj[i].some(e => e[0] === j)) { const k = edges.length; edges.push([i, j]); adj[i].push([j, k]); adj[j].push([i, k]); } }); });
  const lp = new Float32Array(edges.length * 6); edges.forEach(([a, b], k) => lp.set([nodes[a].x, nodes[a].y, nodes[a].z, nodes[b].x, nodes[b].y, nodes[b].z], k * 6));
  const lside = new Float32Array(edges.length * 2); edges.forEach(([a, b], k) => { lside[k * 2] = sideOf[a]; lside[k * 2 + 1] = sideOf[b]; });
  const lgB = new THREE.BufferGeometry(); lgB.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lgB.setAttribute('aSd', new THREE.BufferAttribute(lside, 1));
  const EC = new THREE.Color(C.edge);
  G.add(new THREE.LineSegments(lgB, new THREE.ShaderMaterial({ uniforms: { uSep: U.uSep, uC: { value: EC }, uO: { value: dark ? .16 : .14 } }, transparent: true, depthWrite: false,
    vertexShader: 'attribute float aSd; uniform float uSep; void main(){ vec3 p=position; p.x+=aSd*uSep; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
    fragmentShader: 'uniform vec3 uC; uniform float uO; void main(){ gl_FragColor=vec4(uC,uO); }' })));
  // ponti tra i due emisferi (si vedono quando si separano)
  const L = [], R = []; nodes.forEach((p, i) => { if (Math.abs(p.x) < 2.2 && p.y > -2) (sideOf[i] < 0 ? L : R).push(i); });
  const bridges = []; for (let k = 0; k < 46; k++) bridges.push([L[(Math.random() * L.length) | 0], R[(Math.random() * R.length) | 0]]);
  const bp = new Float32Array(bridges.length * 6), bs = new Float32Array(bridges.length * 2), bh = new Float32Array(bridges.length * 2);
  bridges.forEach(([a, b], k) => { bp.set([nodes[a].x, nodes[a].y, nodes[a].z, nodes[b].x, nodes[b].y, nodes[b].z], k * 6); bs[k * 2] = -1; bs[k * 2 + 1] = 1; });
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(bp, 3)); bg.setAttribute('aSd', new THREE.BufferAttribute(bs, 1)); bg.setAttribute('aH', new THREE.BufferAttribute(bh, 1));
  const BU = { uSep: U.uSep, uC: { value: new THREE.Color(C.fire[1]) }, uC2: { value: new THREE.Color(C.fire[0]) } };
  G.add(new THREE.LineSegments(bg, new THREE.ShaderMaterial({ uniforms: BU, transparent: true, depthWrite: false, blending: dark ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: 'attribute float aSd, aH; uniform float uSep; varying float vA, vH; void main(){ vec3 p=position; p.x+=aSd*uSep; vA=clamp(uSep/2.5,0.,1.); vH=aH; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
    fragmentShader: 'uniform vec3 uC,uC2; varying float vA, vH; void main(){ gl_FragColor=vec4(mix(uC,uC2,vH), vA*(.22+vH*.78)); }' })));
  const eheat = new Float32Array(edges.length), lcol = new Float32Array(edges.length * 4 * 2);
  const lgH = new THREE.BufferGeometry(); lgH.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lgH.setAttribute('color', new THREE.BufferAttribute(lcol, 4)); lgH.setAttribute('aSd', new THREE.BufferAttribute(lside, 1));
  G.add(new THREE.LineSegments(lgH, new THREE.ShaderMaterial({ uniforms: { uSep: U.uSep }, transparent: true, depthWrite: false, blending: dark ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: 'attribute vec4 color; attribute float aSd; uniform float uSep; varying vec4 vC; void main(){ vC=color; vec3 p=position; p.x+=aSd*uSep; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
    fragmentShader: 'varying vec4 vC; void main(){ if(vC.a<.02) discard; gl_FragColor=vC; }' })));
  const PN = 520, pp = new Float32Array(PN * 3), pc = new Float32Array(PN * 3), pulses = [...Array(PN)].map(() => ({ path: null, k: 0, t: 0, v: 1.6 + Math.random() * 1.4 }));
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('color', new THREE.BufferAttribute(pc, 3));
  G.add(new THREE.Points(pg, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexColors: true,
    vertexShader: 'uniform float uPx; varying vec3 vC; void main(){ vC=color; vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=uPx*3.*(70./-mv.z); gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'varying vec3 vC; void main(){ vec2 q=gl_PointCoord-.5; float d=length(q); if(d>.5) discard; gl_FragColor=vec4(vC, 1.-smoothstep(.15,.5,d)); }' })));
  const F1 = new THREE.Color(C.fire[0]), F2 = new THREE.Color(C.fire[1]);
  const walk = (start, len) => { const path = [start]; let cur = start, prevE = -1; for (let i = 0; i < len; i++) { const opts = adj[cur].filter(([, e]) => e !== prevE); if (!opts.length) break; const [nx, e] = opts[(Math.random() * opts.length) | 0]; path.push(nx); prevE = e; cur = nx; } return path; };
  const edgeOf = (a, b) => { const f = adj[a].find(([n]) => n === b); return f ? f[1] : -1; };
  const fire = (n = 6, len = 14) => { for (let k = 0; k < n; k++) { const st = (Math.random() * N) | 0, path = walk(st, len + ((Math.random() * 8) | 0)); if (path.length < 3) continue; const col = Math.random() < .5 ? F1 : F2; let used = 0; for (const p of pulses) { if (p.path) continue; p.path = path; p.k = 0; p.t = -used * .35; p.col = col; p.br = undefined; if (++used >= 3) break; } } };
  const fireBridge = (n = 4) => { for (let k = 0; k < n; k++) { const bi = (Math.random() * bridges.length) | 0, [a, b] = Math.random() < .5 ? bridges[bi] : [...bridges[bi]].reverse(); const path = [a, ...walk(b, 10 + ((Math.random() * 6) | 0))]; const col = Math.random() < .5 ? F1 : F2; let used = 0; for (const p of pulses) { if (p.path) continue; p.path = path; p.k = 0; p.t = -used * .3; p.col = col; p.br = bi; if (++used >= 2) break; } } };
  let focus = 0, offX = 0, auto = 0, rate = 1, sep = 0, tsep = 0, yaw = 0, tyaw = 0, pitch = -.1, tpitch = -.1, autoBr = 0;
  const resize = () => { const w = canvas.clientWidth, h = canvas.clientHeight; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  resize();
  return { resize, fire, fireBridge, set focus(v) { focus = v; }, set x(v) { offX = v; }, set rate(v) { rate = v; }, set sep(v) { tsep = v; }, set yaw(v) { tyaw = v; }, set pitch(v) { tpitch = v; },
    update(t, dt) {
      auto -= dt * rate; if (auto <= 0) { fire(3, 12); auto = .45 + Math.random() * .5; }
      sep += (tsep - sep) * Math.min(1, dt * 2.2); yaw += (tyaw - yaw) * Math.min(1, dt * 1.8); pitch += (tpitch - pitch) * Math.min(1, dt * 1.8); U.uSep.value = sep;
      if (sep > .8) { autoBr -= dt; if (autoBr <= 0) { fireBridge(3); autoBr = .25 + Math.random() * .25; } }
      for (let k = 0; k < bh.length; k++) bh[k] *= Math.pow(.3, dt); bg.attributes.aH.needsUpdate = true;
      const dn = Math.pow(.3, dt), de = Math.pow(.4, dt); for (let i = 0; i < N; i++) nheat[i] *= dn; for (let k = 0; k < edges.length; k++) eheat[k] *= de;
      pulses.forEach((p, i) => { if (!p.path || p.t < 0) { if (p.path) p.t += dt * p.v; pp[i * 3 + 2] = -999; return; } p.t += dt * p.v;
        while (p.path && p.t >= 1) { p.t -= 1; p.k++; if (p.k >= p.path.length - 1) p.path = null; }
        if (!p.path) { pp[i * 3 + 2] = -999; return; }
        const a = p.path[p.k], b = p.path[p.k + 1], A = nodes[a], B = nodes[b], ax = A.x + sideOf[a] * sep, bx = B.x + sideOf[b] * sep; pp.set([ax + (bx - ax) * p.t, A.y + (B.y - A.y) * p.t, A.z + (B.z - A.z) * p.t], i * 3);
        if (p.br !== undefined && p.k === 0) { bh[p.br * 2] = bh[p.br * 2 + 1] = 1; } pc.set([p.col.r, p.col.g, p.col.b], i * 3);
        nheat[a] = Math.max(nheat[a], 1 - p.t * .5); nheat[b] = Math.max(nheat[b], p.t); const e = edgeOf(a, b); if (e >= 0) eheat[e] = 1; });
      for (let k = 0; k < edges.length; k++) { const h = eheat[k], c = k % 2 ? F1 : F2, o = k * 8; lcol[o] = lcol[o + 4] = c.r; lcol[o + 1] = lcol[o + 5] = c.g; lcol[o + 2] = lcol[o + 6] = c.b; lcol[o + 3] = lcol[o + 7] = Math.min(1, h * 1.1); }
      lgH.attributes.color.needsUpdate = true; ng.attributes.aH.needsUpdate = true; pg.attributes.position.needsUpdate = pg.attributes.color.needsUpdate = true;
      G.rotation.y = yaw + t * .04; G.rotation.x = pitch + Math.sin(t * .2) * .05; G.position.x += (offX - G.position.x) * Math.min(1, dt * 2);
      cam.position.z += (((cam.aspect < 1 ? 50 : 34) - focus * 9) - cam.position.z) * Math.min(1, dt * 2); r.render(s, cam);
    } };
}
