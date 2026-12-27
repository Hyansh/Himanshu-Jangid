/* Himanshu Jangid portfolio. No dependencies. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- Small facts ---------- */
  $('#year').textContent = new Date().getFullYear();
  const clock = $('#ist');
  const tick = () => {
    clock.textContent = new Intl.DateTimeFormat('en-IN', {
      hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Kolkata'
    }).format(new Date()) + ' IST';
  };
  tick();
  setInterval(tick, 20000);

  /* ---------- Text splitting ---------- */
  const splitWords = (el, wrap) => {
    const words = el.textContent.trim().split(/\s+/);
    el.textContent = '';
    words.forEach((word, i) => {
      const inner = document.createElement('span');
      inner.textContent = word;
      if (wrap) {
        const outer = document.createElement('span');
        outer.className = 'w';
        inner.style.setProperty('--i', i);
        outer.append(inner);
        el.append(outer, ' ');
      } else {
        el.append(inner, ' ');
      }
    });
    return $$('span:not(.w)', el);
  };
  $$('[data-title]').forEach(el => splitWords(el, true));
  const lit = $('[data-lit]');
  const litWords = calm ? [] : splitWords(lit, false);

  const rows = $$('.name-row').map((row, r) => {
    const letters = [...row.textContent].map((ch, i) => {
      const s = document.createElement('span');
      s.textContent = ch;
      s.style.setProperty('--i', i + r * 3);
      return s;
    });
    row.replaceChildren(...letters);
    return { row, letters };
  });

  /* ---------- Reveal on scroll ---------- */
  const reveal = new IntersectionObserver(entries => {
    entries.forEach(({ isIntersecting, target }) => {
      if (!isIntersecting) return;
      target.classList.add('in');
      if (target.matches('.louvre')) setTimeout(() => target.classList.add('done'), 1400);
      reveal.unobserve(target);
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.05 });
  $$('[data-reveal],[data-stagger],[data-title],.louvre').forEach(el => reveal.observe(el));

  /* Looping drawings only run while they are on screen */
  const live = new IntersectionObserver(entries => entries.forEach(e => {
    e.target.classList.toggle('live', e.isIntersecting);
    e.target.classList.toggle('paused', !e.isIntersecting);
  }));
  $$('.draw,.tech,.ill').forEach(el => live.observe(el));

  /* ---------- Navigation ---------- */
  const nav = $('#nav');
  const toggle = $('.nav-toggle');
  const links = $$('#menu a');
  const mark = $('.nav-mark');
  /* Sections without their own menu entry count towards a related one */
  const sections = [...links.map((a, i) => [$(a.hash), i]), [$('#hvac-projects'), 3], [$('#systems'), 3], [$('#academic'), 2]]
    .sort((a, b) => (a[0].compareDocumentPosition(b[0]) & 4 ? -1 : 1));
  let current = -1;
  links.forEach((a, i) => a.style.setProperty('--i', i));

  const moveMark = () => {
    const a = links[current];
    if (a) mark.style.transform = `translateX(${a.offsetLeft}px) scaleX(${a.offsetWidth})`;
  };
  const setCurrent = i => {
    if (i === current) return;
    links[current]?.classList.remove('on');
    links[current]?.removeAttribute('aria-current');
    current = i;
    links[i].classList.add('on');
    links[i].setAttribute('aria-current', 'true');
    moveMark();
  };
  const setMenu = open => {
    nav.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', open);
    document.body.style.overflow = open ? 'hidden' : '';
  };
  toggle.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  links.forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); toggle.focus(); }
  });
  matchMedia('(min-width: 1101px)').addEventListener('change', e => e.matches && setMenu(false));

  /* ---------- Experience: the task in view lights up its part of the system ---------- */
  const duties = $$('.duties li');
  const parts = $$('.system [data-p], .system [data-l]');
  const extras = $$('.system .extra');
  const figure = $('.system-fig');
  let duty = -1;
  const setDuty = i => {
    if (i === duty) return;
    duties[duty]?.classList.remove('on');
    duty = i;
    const li = duties[i];
    li.classList.add('on');
    const on = li.dataset.on.split(' ');
    parts.forEach(p => p.classList.toggle('lit', on.includes(p.dataset.p || p.dataset.l)));
    extras.forEach(x => x.classList.toggle('lit', x.dataset.x === li.dataset.x));
  };
  const small = matchMedia('(max-width: 760px)');

  /* ---------- Scroll-linked work, one frame at a time ---------- */
  const drift = calm ? [] : $$('[data-parallax]');
  const onScroll = () => {
    const H = innerHeight;
    nav.classList.toggle('stuck', scrollY > 40);

    let i = 0;
    sections.forEach(([s, n]) => { if (s.getBoundingClientRect().top < H * 0.45) i = n; });
    if (scrollY + H >= document.documentElement.scrollHeight - 4) i = links.length - 1;
    setCurrent(i);

    const box = lit.getBoundingClientRect();
    if (litWords.length && box.bottom > -H && box.top < H * 1.5) {
      const p = clamp((H * 0.88 - box.top) / (box.height + H * 0.3), 0, 1) * (litWords.length + 6);
      litWords.forEach((w, n) => w.style.setProperty('--o', clamp((p - n) / 6, 0, 1).toFixed(2)));
    }

    drift.forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.bottom > -200 && r.top < H + 200) {
        const now = parseFloat(el.dataset.y || 0);
        const y = (r.top - now + r.height / 2 - H / 2) * parseFloat(el.dataset.parallax);
        el.dataset.y = y;
        el.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`;
      }
    });

    const line = small.matches ? figure.getBoundingClientRect().bottom + 90 : H * 0.5;
    let d = 0;
    duties.forEach((li, n) => { if (li.getBoundingClientRect().top < line) d = n; });
    setDuty(d);
  };
  let queued = false;
  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; onScroll(); });
  };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', () => { queue(); moveMark(); });
  document.fonts?.ready.then(() => { moveMark(); resize(); });
  onScroll();

  /* ---------- Hero: air flowing around the pointer ----------
     Streamlines of ideal flow past a cylinder. For a line that starts at height
     y0, each point solves  y - a²y / (x² + y²) = y0  (a = cylinder radius). */
  const hero = $('.hero');
  const canvas = $('.hero-air');
  const ctx = canvas.getContext('2d');
  let W = 0, HH = 0, heroOn = false, frame = 0;
  const ptr = { x: 0, y: 0, active: false };
  const body = { x: 0, y: 0 };
  const quiet = document.createElement('canvas');

  const resize = () => {
    const r = hero.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 1.75);
    const first = !W;
    W = r.width; HH = r.height;
    canvas.width = W * dpr; canvas.height = HH * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (first) { body.x = W * 0.7; body.y = HH * 0.36; }
    /* Soft mask that keeps the streaks away from small text */
    quiet.width = W / 2; quiet.height = HH / 2;
    const q = quiet.getContext('2d');
    q.scale(0.5, 0.5);
    $$('.nav-name,.nav-toggle,#menu,.status,.place,.hero-role,.hero-side > *').forEach(el => {
      if (el.id === 'menu' && innerWidth <= 1100) return;
      const b = el.getBoundingClientRect();
      if (!b.width) return;
      const top = b.top - (el.closest('.nav') ? 0 : r.top);
      for (let k = 0; k < 7; k++) {
        const p = 30 - k * 4;
        q.fillStyle = 'rgba(0,0,0,.42)';
        q.beginPath();
        q.roundRect(b.left - p, top - p, b.width + p * 2, b.height + p * 2, p);
        q.fill();
      }
    });
    if (calm) drawAir(0);
  };
  const lineY = (x, y0, a2) => {
    const r2 = x * x + y0 * y0;
    if (r2 > a2 * 36) return y0 + a2 * y0 / r2;
    const s = Math.sign(y0), h = Math.abs(y0);
    let y = (h + Math.sqrt(h * h + 4 * a2)) / 2;
    for (let k = 0; k < 6; k++) {
      const q = x * x + y * y;
      y -= (y - a2 * y / q - h) / (1 - a2 * (x * x - y * y) / (q * q));
    }
    return s * y;
  };
  function drawAir(t) {
    const a = clamp(W * 0.07, 46, 105), a2 = a * a;
    const gap = W < 760 ? 24 : 27, step = W < 760 ? 11 : 15;
    ctx.clearRect(0, 0, W, HH);
    ctx.lineWidth = 1;
    const shift = ((body.y % gap) + gap) % gap;
    for (let n = 0, y = shift - gap / 2; y < HH + gap; y += gap, n++) {
      const y0 = y - body.y;
      const path = new Path2D();
      for (let x = -step; x <= W + step; x += step) {
        path.lineTo(x, body.y + lineY(x - body.x, y0, a2));
      }
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(255,255,255,.085)';
      ctx.stroke(path);
      const seed = (n * 137) % 420;
      ctx.setLineDash([54, 366]);
      ctx.lineDashOffset = seed - t * (0.09 + (n % 5) * 0.012);
      ctx.strokeStyle = 'rgba(255,255,255,.5)';
      ctx.stroke(path);
    }
    ctx.globalCompositeOperation = 'destination-out';
    ctx.drawImage(quiet, 0, 0, W, HH);
    ctx.globalCompositeOperation = 'source-over';
  }

  /* The name behaves like a duct: letters near the air stream widen and the
     rest narrow, so each line keeps roughly the same total width. */
  const breathe = t => {
    const gust = ((t / 1000) % 8) / 3.2;
    rows.forEach(({ row, letters }) => {
      const r = row.getBoundingClientRect();
      const near = ptr.active && ptr.y > r.top - 60 && ptr.y < r.bottom + 60;
      const cx = near ? ptr.x : r.left + r.width * (gust * 1.8 - 0.4);
      const g = letters.map((l, i) => {
        const x = r.left + r.width * (i + 0.5) / letters.length;
        return Math.exp(-(((x - cx) / (W * 0.13)) ** 2));
      });
      const mean = g.reduce((s, v) => s + v, 0) / g.length;
      letters.forEach((l, i) => {
        const target = clamp(104 + (near ? 44 : 26) * (g[i] - mean), 64, 125);
        l.w = (l.w || 104) + (target - (l.w || 104)) * 0.09;
        const w = l.w.toFixed(1);
        if (w !== l.last) { l.style.fontStretch = w + '%'; l.last = w; }
      });
    });
  };
  const loop = t => {
    if (!heroOn) return;
    frame = requestAnimationFrame(loop);
    const auto = !ptr.active;
    const tx = auto ? W * (0.68 + 0.12 * Math.sin(t / 4200)) : ptr.x;
    const ty = auto ? HH * (0.34 + 0.06 * Math.sin(t / 2900)) : ptr.y + scrollY;
    body.x += (tx - body.x) * 0.06;
    body.y += (ty - body.y) * 0.06;
    drawAir(t);
    if (t > 1900) breathe(t);
  };
  resize();
  addEventListener('resize', resize);
  if (!calm) {
    const run = on => {
      if (on === heroOn) return;
      heroOn = on;
      cancelAnimationFrame(frame);
      if (on) frame = requestAnimationFrame(loop);
    };
    let seen = true;
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(seen && !document.hidden); }).observe(hero);
    document.addEventListener('visibilitychange', () => run(seen && !document.hidden));
    if (mouse) {
      hero.addEventListener('pointermove', e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.active = true; });
      hero.addEventListener('pointerleave', () => { ptr.active = false; });
    }
  }

  /* ---------- Pointer effects, desktop only ---------- */
  if (mouse && !calm) {
    const ring = $('.cursor');
    let x = 0, y = 0, rx = 0, ry = 0, moving = false;
    const follow = () => {
      rx += (x - rx) * 0.2; ry += (y - ry) * 0.2;
      ring.style.transform = `translate3d(${rx}px,${ry}px,0)`;
      if (Math.abs(x - rx) + Math.abs(y - ry) > 0.2) requestAnimationFrame(follow);
      else moving = false;
    };
    addEventListener('pointermove', e => {
      x = e.clientX; y = e.clientY;
      ring.style.opacity = 1;
      ring.classList.toggle('on', !!e.target.closest?.('a,button,input,.card'));
      if (!moving) { moving = true; requestAnimationFrame(follow); }
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { ring.style.opacity = 0; });

    $$('[data-magnet]').forEach(el => {
      const label = $('span', el);
      const pull = (dx, dy, time) => {
        el.animate({ transform: `translate(${dx}px,${dy}px)` }, { duration: time, fill: 'forwards', easing: 'cubic-bezier(.2,.8,.2,1)' });
        label.animate({ transform: `translate(${dx * 0.4}px,${dy * 0.4}px)` }, { duration: time, fill: 'forwards', easing: 'cubic-bezier(.2,.8,.2,1)' });
      };
      let r;
      el.addEventListener('pointerenter', () => { r = el.getBoundingClientRect(); });
      el.addEventListener('pointermove', e => {
        r ||= el.getBoundingClientRect();
        pull((e.clientX - r.left - r.width / 2) * 0.22, (e.clientY - r.top - r.height / 2) * 0.32, 250);
      });
      el.addEventListener('pointerleave', () => pull(0, 0, 600));
    });

    $$('[data-tilt]').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const dx = (e.clientX - r.left) / r.width - 0.5, dy = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = `perspective(1100px) rotateY(${dx * 4}deg) rotateX(${-dy * 4}deg)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }

  /* ---------- Company project panels ---------- */
  const panels = $$('.panel');
  const openPanel = p => panels.forEach(x => x.classList.toggle('on', x === p));
  panels.forEach(p => {
    if (mouse) p.addEventListener('pointerenter', () => openPanel(p));
    p.addEventListener('focus', () => openPanel(p));
    p.addEventListener('click', () => showScene(p.dataset.scene));
  });

  /* ---------- Interactive systems ---------- */
  const tabs = $$('.tabs [role=tab]');
  const scenes = $$('.scene');
  function showScene(name, focus) {
    tabs.forEach(t => {
      const on = t.id === 't-' + name;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      if (on) {
        const bar = t.parentElement;
        bar.scrollTo({ left: t.offsetLeft - bar.offsetLeft - 20, behavior: calm ? 'auto' : 'smooth' });
        if (focus) t.focus({ preventScroll: true });
      }
    });
    scenes.forEach(s => s.classList.toggle('on', s.id === 's-' + name));
    setSpeed($('#s-' + name));
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => showScene(t.id.slice(2)));
    t.addEventListener('keydown', e => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      showScene(tabs[(i + step + tabs.length) % tabs.length].id.slice(2), true);
    });
  });

  /* The sliders and mode switches change how fast the air and water move */
  function setSpeed(scene) {
    const dial = $('input', scene);
    const rate = dial ? dial.value / 100 : scene.dataset.mode === 'b' ? 1.8 : 1;
    $('.tech', scene).getAnimations({ subtree: true }).forEach(a => a.updatePlaybackRate(rate));
  }
  scenes.forEach(scene => {
    const tip = $('.tip', scene);
    let idle = tip.textContent;
    const first = idle;
    const chips = $$('.chips button', scene);
    const marks = $$('[data-p],[data-l]', scene);
    let pinned = null;
    const light = name => {
      const chip = chips.find(c => c.dataset.part === name);
      marks.forEach(m => m.classList.toggle('lit', !!name && (m.dataset.p || m.dataset.l) === name));
      chips.forEach(c => c.classList.toggle('lit', c === chip));
      tip.textContent = chip ? chip.dataset.text : idle;
    };
    chips.forEach(c => {
      const name = c.dataset.part;
      c.addEventListener('click', () => { pinned = pinned === name ? null : name; light(pinned); });
      if (mouse) {
        c.addEventListener('pointerenter', () => light(name));
        c.addEventListener('pointerleave', () => light(pinned));
      }
    });
    $$('.tech [data-p]', scene).forEach(g => {
      const name = g.dataset.p;
      if (!chips.some(c => c.dataset.part === name)) return;
      g.addEventListener('click', () => { pinned = name; light(name); });
      if (mouse) {
        g.addEventListener('pointerenter', () => light(name));
        g.addEventListener('pointerleave', () => light(pinned));
      }
    });
    $$('.modes button', scene).forEach(b => b.addEventListener('click', () => {
      scene.dataset.mode = b.dataset.set;
      idle = b.dataset.tip || first;
      pinned = null;
      light(null);
      $$('.modes button', scene).forEach(x => x.setAttribute('aria-pressed', x === b));
      requestAnimationFrame(() => setSpeed(scene));
    }));
    $('input', scene)?.addEventListener('input', () => setSpeed(scene));
  });
  showScene('building');

  /* ---------- Project gallery ---------- */
  $$('[data-gallery]').forEach(box => {
    const imgs = $$('img', box), tabs = $$('button', box);
    const show = i => {
      imgs.forEach((m, n) => m.classList.toggle('on', n === i));
      tabs.forEach((b, n) => b.setAttribute('aria-pressed', n === i));
    };
    tabs.forEach((b, i) => b.addEventListener('click', () => show(i)));
    /* Moving across the picture steps through the views */
    if (mouse) box.addEventListener('pointermove', e => {
      if (e.target.closest('.gallery-tabs')) return;
      const r = box.getBoundingClientRect();
      show(clamp(Math.floor((e.clientX - r.left) / r.width * imgs.length), 0, imgs.length - 1));
    });
  });

  /* ---------- Project sheets ---------- */
  $$('[data-clone]').forEach(slot => {
    const art = $('.draw.' + slot.dataset.clone).cloneNode(true);
    slot.append(art);
    live.observe(art);
  });
  $$('[data-open]').forEach(b => b.addEventListener('click', () => {
    const sheet = document.getElementById(b.dataset.open);
    sheet.showModal();
    sheet.scrollTop = 0;
  }));
  $$('[data-close]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));

  /* ---------- Steering demo: all four wheels aim around one turning centre ---------- */
  const steer = $('.steer');
  const wheels = $$('.steer-w', steer);
  const guide = $('.steer-lines', steer);
  const slider = $('input', steer);
  const spots = [[180, 110], [310, 110], [180, 310], [310, 310]];
  const turn = () => {
    const k = slider.value / 100;
    const cx = k < 0.02 ? 1e6 : 245 + 170 / (0.02 + k * 0.42), cy = 210;
    let svg = '';
    spots.forEach(([x, y], i) => {
      const deg = Math.atan2(cy - y, cx - x) * 180 / Math.PI;
      wheels[i].setAttribute('transform', `translate(${x} ${y}) rotate(${deg.toFixed(2)})`);
      if (cx < 1e5) svg += `<line x1="${x}" y1="${y}" x2="${cx}" y2="${cy}"/>`;
    });
    if (cx < 1e5) svg += `<circle cx="${cx}" cy="${cy}" r="${cx - 245}"/>`;
    guide.innerHTML = svg;
    const c = $('.steer-c', steer);
    c.setAttribute('cx', cx); c.setAttribute('cy', cy);
  };
  slider.addEventListener('input', turn);
  turn();
})();
