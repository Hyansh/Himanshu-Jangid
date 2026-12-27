/* HVAC project record: counters, card light and the 3D duct fan (plain WebGL). */
(() => {
  'use strict';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const all = s => [...document.querySelectorAll(s)];

  /* Counters start when the row comes into view. The real figures are in the HTML. */
  if (!calm) {
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const el = e.target, end = +el.dataset.count, t0 = performance.now();
      const step = t => {
        const k = Math.min(1, Math.max(0, (t - t0) / 1900));
        el.textContent = Math.round(end * (1 - (1 - k) ** 4));
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }), { threshold: 0.4 });
    all('[data-count]').forEach(el => {
      el.style.minWidth = el.offsetWidth + 'px';
      if (el.getBoundingClientRect().bottom > 0) { el.dataset.count = el.textContent; el.textContent = '0'; io.observe(el); }
    });
    document.fonts?.ready.then(() => all('[data-count]').forEach(el => { el.style.minWidth = 'calc(2ch - .09em)'; }));

    /* The light follows the pointer, and the drawing runs faster under it */
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) all('.rec-cards article').forEach(card => {
      const pace = rate => card.querySelector('.ill').getAnimations({ subtree: true })
        .forEach(a => a instanceof CSSAnimation && a.updatePlaybackRate(rate));
      card.addEventListener('pointerenter', () => pace(2.4));
      card.addEventListener('pointerleave', () => pace(1));
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', e.clientX - r.left + 'px');
        card.style.setProperty('--my', e.clientY - r.top + 'px');
      });
    });
  }

  /* ---------- Axial fan in a round duct ---------- */
  const canvas = document.querySelector('.rec-fan');
  const gl = canvas.getContext('webgl', { antialias: true, alpha: true });
  if (!gl) { canvas.remove(); return; }

  const { cos, sin, PI } = Math;
  const verts = { still: [], spin: [], air: [] };
  /* Surface f(u, v) with 0..1 inputs, turned into triangles with normals */
  const surface = (to, nu, nv, f) => {
    const at = (u, v) => {
      const p = f(u, v), a = f(u + 1e-3, v), b = f(u, v + 1e-3);
      const [x, y, z] = a.map((q, i) => q - p[i]), [m, n, o] = b.map((q, i) => q - p[i]);
      return [...p, y * o - z * n, z * m - x * o, x * n - y * m];
    };
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => at(a / nu, b / nv));
      to.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]);
    }
  };
  /* Ring made by turning an outline of [radius, depth] points around the axis */
  const ring = (to, outline, n = 96) => outline.slice(1).forEach((b, i) => {
    const a = outline[i];
    surface(to, n, 1, (u, v) => {
      const r = a[0] + (b[0] - a[0]) * v, t = u * 2 * PI;
      return [r * cos(t), r * sin(t), a[1] + (b[1] - a[1]) * v];
    });
  });
  ring(verts.still, [[1.2, .46], [1.05, .46], [1.05, -.62], [1.2, -.62], [1.2, -.56], [1.1, -.56], [1.1, .4], [1.2, .4], [1.2, .46]]);
  for (let k = 0; k < 4; k++) surface(verts.still, 1, 1, (u, v) => {
    const t = k * PI / 2 + PI / 4, r = .2 + u * .85, d = (v - .5) * .16;
    return [r * cos(t), r * sin(t), -.42 + d];
  });
  ring(verts.still, [[.2, -.2], [.2, -.56], [0, -.6]], 40);
  ring(verts.spin, [[.001, .36], [.09, .35], [.17, .3], [.235, .22], [.27, .1], [.28, -.16], [.001, -.16]], 48);
  for (let k = 0; k < 9; k++) surface(verts.spin, 14, 10, (u, v) => {
    const r = .26 + u * .75, c = (v - .5) * (.4 + .12 * u), pitch = 1.02 - .56 * u;
    const t = k * 2 * PI / 9 + c * cos(pitch) / r + u * u * .22, camber = .05 * (1 - (2 * v - 1) ** 2);
    return [r * cos(t), r * sin(t), c * sin(pitch) + camber];
  });
  /* Air: straight on the way in, twisting once it has passed the blades */
  for (let k = 0; k < 64; k++) {
    const r = .34 + .66 * ((k * .618) % 1), a = k * 2.4, seed = (k * .377) % 1, n = 90;
    const at = i => {
      const z = 2.6 - 4.9 * i / n, w = Math.max(0, -z), t = a - w * 1.1, R = r * (1 + Math.max(0, z - .5) * .32 + Math.max(0, w - .6) * .2);
      return [R * cos(t), R * sin(t), z, i / n, seed, 0];
    };
    for (let i = 0; i < n; i++) verts.air.push(...at(i), ...at(i + 1));
  }

  const program = (vs, fs) => {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([type, src]) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, 'precision highp float;' + src);
      gl.compileShader(s);
      gl.attachShader(p, s);
    });
    gl.bindAttribLocation(p, 0, 'p');
    gl.bindAttribLocation(p, 1, 'n');
    gl.linkProgram(p);
    const at = {};
    ['spin', 'view', 'time'].forEach(k => { at[k] = gl.getUniformLocation(p, k); });
    return { p, at };
  };
  const place = `uniform float spin,time;uniform vec2 view;
    vec3 turn(vec3 q){float a=cos(spin),b=sin(spin);q.xy=mat2(a,b,-b,a)*q.xy;a=cos(view.x);b=sin(view.x);q.xz=mat2(a,-b,b,a)*q.xz;a=cos(view.y);b=sin(view.y);q.yz=mat2(a,b,-b,a)*q.yz;return q;}
    vec4 lens(vec3 q){float d=5.2-q.z;return vec4(q.xy*3.15,(d-5.2)*.6,d);}`;
  const metal = program(`attribute vec3 p,n;varying vec3 N,P;${place}
    void main(){P=turn(p);N=turn(n);gl_Position=lens(P);}`,
  `varying vec3 N,P;void main(){
    vec3 v=normalize(vec3(0.,0.,5.2)-P),n=normalize(N);if(dot(n,v)<0.)n=-n;
    vec3 l=normalize(vec3(-.5,.8,.75)),r=normalize(vec3(.9,-.35,.25));
    float d=max(dot(n,l),0.),b=max(dot(n,r),0.),s=pow(max(dot(n,normalize(l+v)),0.),42.),f=pow(1.-max(dot(n,v),0.),2.6);
    vec3 c=vec3(.02,.045,.12)+vec3(.15,.22,.4)*d+vec3(.04,.22,1.)*b*.6+vec3(.75,.86,1.)*s*.7+vec3(.16,.42,1.)*f*.6;
    float e=reflect(-v,n).y;c+=vec3(.42,.58,.92)*(smoothstep(.22,.34,e)*smoothstep(.62,.5,e)*.42+smoothstep(-.5,-.42,e)*smoothstep(-.2,-.3,e)*.16);
    gl_FragColor=vec4(c*mix(.45,1.,smoothstep(-1.4,.7,P.z)),1.);}`);
  const air = program(`attribute vec3 p,n;varying vec3 T;${place}
    void main(){T=n;gl_Position=lens(turn(p));}`,
  `uniform float time;varying vec3 T;void main(){
    float k=fract(T.x-time*(.2+.12*T.y)-T.y),a=smoothstep(.72,1.,k)*smoothstep(0.,.18,T.x)*smoothstep(1.,.7,T.x);
    gl_FragColor=vec4(vec3(.45,.68,1.)*a,a)*.85;}`);
  const load = data => {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    return { b, n: data.length / 6 };
  };
  const still = load(verts.still), spin = load(verts.spin), flow = load(verts.air);
  gl.enableVertexAttribArray(0);
  gl.enableVertexAttribArray(1);
  gl.enable(gl.DEPTH_TEST);
  gl.blendFunc(gl.ONE, gl.ONE);

  let aim = [0, 0], view = [0, 0], clock = 0, last = 0, on = false, frame = 0;
  const draw = () => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const pass = ({ p, at }, mesh, angle, mode) => {
      gl.useProgram(p);
      gl.uniform1f(at.spin, angle);
      gl.uniform1f(at.time, clock);
      gl.uniform2f(at.view, -.62 + view[0], .24 + view[1]);
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.b);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
      gl.drawArrays(mode, 0, mesh.n);
    };
    pass(metal, still, 0, gl.TRIANGLES);
    pass(metal, spin, -clock * 1.5, gl.TRIANGLES);
    gl.enable(gl.BLEND);
    gl.depthMask(false);
    pass(air, flow, 0, gl.LINES);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  };
  const size = () => {
    const w = Math.round(canvas.clientWidth * Math.min(devicePixelRatio || 1, 1.5));
    if (w && w !== canvas.width) { canvas.width = canvas.height = w; }
    draw();
  };
  const loop = t => {
    if (!on) return;
    frame = requestAnimationFrame(loop);
    clock += Math.min(.05, (t - last) / 1000);
    last = t;
    const r = canvas.getBoundingClientRect();
    const slide = (r.top + r.height / 2) / innerHeight - .5;
    view[0] += (aim[0] + slide * .45 - view[0]) * .05;
    view[1] += (aim[1] - view[1]) * .05;
    draw();
  };
  clock = 2;
  size();
  addEventListener('resize', size);
  if (calm) return;
  let seen = false;
  const run = () => {
    const go = seen && !document.hidden;
    if (go === on) return;
    on = go;
    cancelAnimationFrame(frame);
    if (on) { last = performance.now(); frame = requestAnimationFrame(loop); }
  };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }).observe(canvas);
  document.addEventListener('visibilitychange', run);
  canvas.addEventListener('webglcontextlost', () => { canvas.style.display = 'none'; });
  document.querySelector('.rec').addEventListener('pointermove', e => {
    aim = [(e.clientX / innerWidth - .5) * .5, (e.clientY / innerHeight - .5) * .3];
  }, { passive: true });
})();
