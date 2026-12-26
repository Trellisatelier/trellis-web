'use strict';
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const menu = $('#menu');
const nav = $('nav');
function setMenu(open) {
  nav.classList.toggle('visible', open);
  menu.setAttribute('aria-expanded', String(open));
}
menu.addEventListener('click', () => setMenu(!nav.classList.contains('visible')));
document.addEventListener('click', (e) => {
  if (!menu.contains(e.target)) setMenu(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('visible')) {
    menu.focus();
    setMenu(false);
  }
});
// Layout adapted from the Trellis desktop app, src/ui/layout.ts (MIT).
const WIDTH = 1400,
  ROW = 125,
  PORT = 17,
  BEND = 190;
function spots(steps, grid) {
  const col = {},
    groups = [];
  for (const s of steps) {
    const c = grid ? grid.col(s.id) : Math.max(-1, ...s.needs.map((n) => col[n])) + 1;
    col[s.id] = c;
    (groups[c] ??= []).push(s.id);
  }
  const rows = Math.max(1, ...groups.filter(Boolean).map((g) => g.length - 1)),
    out = {};
  groups.forEach((g, c) =>
    g.forEach((id, i) => {
      out[id] = {
        col: c,
        lane: g.length === 1 ? rows / 2 : (i * rows) / (g.length - 1),
      };
    }),
  );
  return out;
}
function weave(steps, below = false, grid) {
  const at = spots(steps, grid),
    all = Object.values(at),
    cols = grid?.cols ?? Math.max(...all.map((p) => p.col)),
    rows = Math.max(1, ...all.map((p) => p.lane));
  const gapX = cols ? Math.min(1220 / cols, 560) : 0,
    X = (c) => WIDTH / 2 + (c - cols / 2) * gapX;
  const gap = (c) => [Math.max(X(c - 1) + 50, X(c) - 52 - BEND), X(c) - 52];
  const strands = [],
    nodes = [],
    passing = [];
  const tall = steps.map((s) => ({
    ...at[s.id],
    half: (Math.max(0, s.needs.length - 1) * PORT) / ROW / 2,
  }));
  const free = (c, lane, from) => {
    const ok = (l, far) =>
      !tall.some((p) => p.col === c && Math.abs(p.lane - l) < far + p.half) &&
      !passing.some((p) => p.col === c && p.from !== from && Math.abs(p.lane - l) < 0.2);
    if (ok(lane, 0.4)) return lane;
    const tries = Array.from(
      {
        length: 8 * rows + 8,
      },
      (_, i) => lane + (Math.floor(i / 2) + 1) * 0.25 * ((i % 2 === 0) === below ? 1 : -1),
    );
    return tries.find((l) => l >= 0 && l <= rows && ok(l, 0.45)) ?? tries.find((l) => ok(l, 0.45));
  };
  const routes = steps.map((s) => {
    const me = at[s.id];
    return {
      s,
      me,
      ways: s.needs
        .map((from) => {
          const a = at[from],
            turns = [];
          let lane = a.lane;
          for (let c = a.col + 1; c < me.col; c++) {
            const l = free(c, lane, from);
            if (l !== lane) turns.push([c, (lane = l)]);
            passing.push({
              col: c,
              lane,
              from,
            });
          }
          return {
            from,
            a,
            lane,
            turns,
          };
        })
        .sort((m, n) => m.lane - n.lane || m.a.col - n.a.col),
    };
  });
  const low = Math.min(0, ...passing.map((p) => p.lane)),
    high = Math.max(rows, ...passing.map((p) => p.lane)),
    height = (high - low) * ROW,
    Y = (l) => (l - low) * ROW;
  for (const { s, me, ways } of routes) {
    ways.forEach((w, i) => {
      const port = (i - (ways.length - 1) / 2) * PORT,
        bends = [...w.turns.map(([c, l]) => [c, Y(l)]), [me.col, Y(me.lane) + port]],
        x0 = X(w.a.col),
        y0 = Y(w.a.lane);
      const thread = (o) => {
        let y = y0,
          t = o,
          d = `M${x0.toFixed(0)} ${(y + t).toFixed(1)}`;
        for (const [c, to] of bends) {
          const [p, q] = gap(c),
            m = ((p + q) / 2).toFixed(0),
            n = to === y ? t : -t;
          d += `H${p.toFixed(0)}C${m} ${(y + t).toFixed(1)} ${m} ${(to + n).toFixed(1)} ${q.toFixed(0)} ${(to + n).toFixed(1)}`;
          y = to;
          t = n;
        }
        return `${d}H${X(me.col).toFixed(0)}`;
      };
      strands.push({
        from: w.from,
        to: s.id,
        threads: [-2, -1, 0, 1, 2].map((j) => thread(j * 3.1)),
        casing: thread(0),
        length: Math.round((X(me.col) - x0 + Math.abs(Y(me.lane) - y0) + w.turns.length * ROW) * 1.9),
      });
    });
    nodes.push({
      id: s.id,
      left: (X(me.col) / WIDTH) * 100,
      top: (Y(me.lane) / height) * 100,
      stretch: ((Math.max(0, ways.length - 1) * PORT) / height) * 100,
      delay: me.col * 0.16,
    });
  }
  return {
    width: WIDTH,
    height,
    gap: ((gapX || WIDTH) / WIDTH) * 100,
    strands,
    nodes,
  };
}
const root = document.documentElement;
const toggleTheme = $('#theme');
toggleTheme.addEventListener('click', () => {
  const dark = root.toggleAttribute('data-loom');
  toggleTheme.title = dark ? 'Switch to Linen' : 'Switch to Loom';
  toggleTheme.setAttribute('aria-label', toggleTheme.title + (dark ? ' light theme' : ' dark theme'));
});
const motion = $('#motion');
motion.addEventListener('click', () => {
  const paused = root.toggleAttribute('data-paused');
  motion.title = paused ? 'Resume animation' : 'Pause animation';
  motion.setAttribute('aria-label', motion.title);
  motion.setAttribute('aria-pressed', String(paused));
  motion.querySelector('path').setAttribute('d', paused ? 'M7 5l11 7-11 7z' : 'M8 5v14m8-14v14');
});
function svgElement(tag, attrs) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) element.setAttribute(k, v);
  return element;
}
function el(tag, text, cls) {
  const n = document.createElement(tag);
  if (text != null) n.textContent = text;
  if (cls) n.className = cls;
  return n;
}
// The coordinator knot uses the same loop order and moving highlights as Logo.tsx.
const loopPaths = [
  'M3 12 12 3',
  'M3 24 24 3',
  'M12 33 33 12',
  'M24 33 33 24',
  'M3 12 24 33',
  'M12 3 33 24',
  'M3 24 12 33',
  'M24 3 33 12',
];
const knot = $('.knot');
for (const [i, d] of loopPaths.entries()) {
  knot.append(svgElement('path', { d, stroke: i < 4 ? 'var(--k1)' : 'var(--k2)', 'stroke-width': 4.4 }));
}
for (const [i, d] of loopPaths.entries()) {
  const path = svgElement('path', {
    d,
    class: 'shine',
    stroke: ['#fff', '#ffb796', '#7fe6d2', '#ffdb7d'][(i + (i >> 2)) % 4],
    'stroke-width': 2.2,
  });
  path.style.animationDelay = -i * 0.7 + 's';
  knot.append(path);
}
// Reuse the logo geometry above. Each strand travels 100 units in one closed loop.
// Draw the four rising diagonals last to preserve the over-under crossings.
for (const image of $$('.brand img')) {
  const mark = svgElement('svg', { class: 'brand-mark', viewBox: '0 0 36 36', 'aria-hidden': 'true' });
  const loops = [
    [
      [4, 0],
      [3, 35],
      [5, 50],
      [0, 85],
    ],
    [
      [6, 0],
      [2, 15],
      [7, 50],
      [1, 65],
    ],
  ];
  const layers = [svgElement('g', {}), svgElement('g', {})];
  loops.forEach((segments, loop) => {
    segments.forEach(([i, start], j) => {
      const points = loopPaths[i].slice(1).split(' ');
      const d = 'M' + (j < 2 ? points : points.slice(2).concat(points.slice(0, 2))).join(' ');
      const front = i < 4;
      const attr = { d, pathLength: (segments[j + 1]?.[1] ?? 100) - start };
      const ink = svgElement('path', {
        ...attr,
        class: 'thread-ink',
        stroke: front ? '#8c77fc' : '#5441d9',
        'stroke-width': 4.55,
      });
      const light = svgElement('path', {
        ...attr,
        class: 'thread-light',
        stroke: loop ? '#aaffea' : '#ffdfb6',
        'stroke-width': 2.2,
      });
      for (const path of [ink, light]) {
        path.style.setProperty('--start', start + 'px');
        path.style.setProperty('--lag', loop * 0.22 + 's');
      }
      layers[Number(front)].append(ink, light);
    });
  });
  mark.append(...layers);
  image.replaceWith(mark);
}
$('header .brand').classList.add('woven');
// The Trellis lattice and strand timing are adapted from the app’s Opening.tsx (MIT).
const intro = $('.intro');
const field = $('.field');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const mobile = matchMedia('(max-width: 760px)');
function motionEnabled() {
  return !root.hasAttribute('data-paused') && !reduced.matches;
}
function createField() {
  const ctx = window.CanvasRenderingContext2D && field.getContext('2d');
  if (!ctx) return () => {};
  const { sin, min, max } = Math;
  let w = 0,
    h = 0,
    unit = 0,
    knots = [],
    strokes = [],
    palette = [];
  let clock = 0,
    previous = 0,
    frame = 0,
    visible = true,
    impulse = 0,
    offset = 0;
  let px = 0,
    py = 0,
    inside = false,
    strength = 0;
  function smooth(a, b, x) {
    const n = min(1, max(0, (x - a) / (b - a)));
    return n * n * (3 - 2 * n);
  }
  function colors() {
    const style = getComputedStyle(field);
    palette = ['purple', 'violet', 'teal', 'gold', 'orange'].map((name) =>
      style.getPropertyValue('--' + name).trim(),
    );
    paintField();
  }
  function fit() {
    w = field.clientWidth;
    h = field.clientHeight;
    if (!w || !h) return;
    const scale = min(2, window.devicePixelRatio || 1, Math.sqrt(4000000 / (w * h)));
    field.width = Math.round(w * scale);
    field.height = Math.round(h * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.lineCap = 'round';
    const compact = mobile.matches;
    const columns = compact ? max(6, Math.round(w / 48)) : max(8, Math.round(w / 153));
    const pitch = w / columns;
    unit = pitch / 30;
    strokes = [];
    knots = [];
    // The opening screen's two sets of diagonal threads. Every other crossing
    // has a gap in the lower thread. A unit here is one unit in the logo.
    const cx = pitch * 0.5,
      cy = compact ? 44 + pitch * 0.5 : h * 0.48;
    const padding = 90;
    const nmax = Math.ceil((w + h + padding * 3) / pitch) + 2;
    const cut = 2.2 / Math.SQRT2;
    for (const slope of [-1, 1]) {
      for (let n = -nmax; n <= nmax; n++) {
        for (let i = 0; i < 2; i++) {
          const c = 30 * n + (i ? -9 : -21);
          const gapAt = slope < 0 ? (c + (i ? 21 : 9)) / 2 : ((i ? -9 : -21) - c) / 2;
          let at = gapAt + 15 * Math.floor(((-padding - cx) / unit - gapAt) / 15);
          for (; cx + at * unit < w + padding; at += 15) {
            const x = cx + at * unit,
              y = cy + (c + slope * at) * unit;
            if (y < -padding - pitch || y > h + padding + pitch) continue;
            const x1 = x + cut * unit,
              x2 = x + (15 - cut) * unit;
            const y1 = y + slope * cut * unit,
              y2 = y + slope * (15 - cut) * unit;
            const mid = (x1 + x2) * 0.5;
            const ink = mid < w / 2 ? (i ? 1 : 0) : i ? 2 : 1;
            strokes.push({ x1, y1, x2, y2, slope, ink, phase: n * 0.51 + i * 1.9 });
          }
        }
      }
    }
    // Locate the eight segments of the mark on the same lattice. As in Opening.tsx,
    // a highlight enters along a strand before drawing tight around its final length.
    for (let index = 0; index < 4; index++) {
      const col = compact ? [0.5, 0, 1.5, 0][index] : [1, 0.5, 1.5, 0][index];
      const row = compact ? [-0.5, 3, -0.5, 6][index] : [0, 0.5, -0.5, 0][index];
      const x = w - (col + 0.5) * pitch;
      const y = cy + (compact ? row : -row) * pitch;
      const parts = loopPaths.map((d, i) => {
        const [a, b, end] = d.slice(1).split(' ').map(Number);
        const slope = i < 4 ? -1 : 1;
        return {
          a: x + (a - 19.3) * unit,
          b: x + (end - 16.7) * unit,
          c: y + (b - 18) * unit - slope * (x + (a - 18) * unit),
          slope,
          back: i % 4 > 1,
          delay: [4, 0, 2, 6, 1, 3, 7, 5][i] * 0.095,
        };
      });
      knots.push({
        x,
        y,
        parts,
        time: index * 3.8,
        ink: [1, 2, 0, 2][index],
      });
    }
    paintField();
  }
  function paintField() {
    if (!w || !h || !palette.length) return;
    ctx.clearRect(0, 0, w, h);
    const quiet = !motionEnabled() && reduced.matches;
    const t = (quiet ? 0 : clock) * (mobile.matches ? 0.68 : 1);
    const compact = mobile.matches;
    const shift = offset * 0.105;
    const flutter = sin(t * 0.48);
    const active = [],
      finished = [];
    function exposure(x, y) {
      const edge = x / w;
      const textEdge = 0.714 - 0.165 * smooth(0.43, 0.69, y / h);
      const outer = compact ? smooth(0.66, 0.99, edge) : smooth(textEdge - 0.072, textEdge + 0.145, edge);
      const zone = compact ? smooth(0.15, 0.29, y / h) * (1 - smooth(0.58, 0.78, y / h)) : 0;
      const center = compact ? 0.035 : 0.015;
      const ramp = compact ? smooth(0, 0.09, y / h) : smooth(0, 0.18, y / h);
      return (center + (1 - center) * outer) * (1 - 0.88 * zone) * ramp * (1 - smooth(0.68, 0.96, y / h));
    }
    function drift(x, y) {
      const dx = x - px,
        dy = y - py;
      const near = strength * max(0, 1 - (dx * dx + dy * dy) / 24025) ** 2;
      return [
        x + sin(y / 170 + t * 0.43) * unit * 1.12 + near * dx * 0.07,
        y + unit * 1.6 * sin(x / 170 + flutter + y / 130) + near * dy * 0.07,
        near,
      ];
    }
    for (const knot of knots) {
      const age = quiet ? (knot.time < 3 ? 3 : 8) : (t + 18.12 - knot.time) % 15.2;
      const near = strength * max(0, 1 - ((knot.x - px) ** 2 + (knot.y - py) ** 2) / 21025);
      if (age > 5.4 && !near) continue;
      const pulse = smooth(0, 1, age) * (1 - smooth(3.55, 5.4, age));
      const lock = max(near, smooth(2.05, 2.82, age) * pulse);
      if (lock > 0.01) finished.push({ knot, lock });
      for (const part of knot.parts) {
        const { slope, c, delay, back } = part;
        const elapsed = age - delay;
        const sweep = smooth(0, 0.97, elapsed);
        const tighten = smooth(0.89, 2.02, elapsed);
        const length = unit * 46 * (1 - tighten);
        const start = part.a - length,
          end = part.b + length;
        const a = back ? end - (end - start) * sweep : start;
        const b = back ? end : start + (end - start) * sweep;
        active.push({
          slope,
          c,
          a: near > pulse ? part.a : a,
          b: near > pulse ? part.b : b,
          opacity: max(pulse * smooth(0, 0.45, elapsed), near) * (1 - lock),
          ink: knot.ink,
        });
      }
    }
    for (const line of strokes) {
      const { x1, y1, x2, y2, slope, ink, phase } = line;
      const mx = (x1 + x2) / 2,
        my = (y1 + y2) / 2 + shift;
      const depth = exposure(mx, my);
      if (depth < 0.009) continue;
      const [x, y, near] = drift(mx, my);
      const stream = 0.5 + 0.5 * sin(phase + t * 0.72 + (slope * mx) / 114 + my / 175);
      const xShift = x - mx,
        yShift = y - my + shift;
      const weight = depth * (0.155 + 0.13 * stream + 0.14 * near);
      const intercept = y1 - slope * x1;
      function strand(lo, hi, tone, alpha, width) {
        if (hi <= lo) return;
        ctx.globalAlpha = min(0.87, alpha);
        ctx.strokeStyle = palette[tone];
        ctx.lineWidth = width;
        for (const lane of [-1, 0, 1]) {
          const off = (lane * unit * 0.95) / Math.SQRT2;
          const x = off + xShift,
            y = -slope * off + yShift;
          ctx.beginPath();
          ctx.moveTo(lo + x, y1 + (lo - x1) * slope + y);
          ctx.lineTo(hi + x, y2 + (hi - x2) * slope + y);
          ctx.stroke();
        }
      }
      strand(x1, x2, ink, weight, max(0.55, unit * 0.205));
      for (const part of active) {
        if (part.slope !== slope || Math.abs(intercept - part.c) > 1 || part.b < x1 || part.a > x2) continue;
        strand(max(x1, part.a), min(x2, part.b), part.ink, depth * part.opacity * 0.56, unit * 0.66);
      }
    }
    // Once the threads meet, the eight segments resolve into the app's two loops.
    for (const { knot, lock } of finished) {
      const [cx, cy] = drift(knot.x, knot.y + shift);
      const clear = compact && cy < 75 ? 0.74 : exposure(cx, cy);
      if (clear < 0.1 || (compact && cy >= 75)) continue;
      for (const part of knot.parts) {
        const a = part.a + 1.3 * unit,
          b = part.b - 1.3 * unit;
        ctx.globalAlpha = clear * lock * (part.slope === 1 ? 0.37 : 0.57);
        ctx.strokeStyle = palette[knot.ink];
        ctx.lineWidth = unit * 4.4;
        ctx.beginPath();
        ctx.moveTo(cx + (a - knot.x), cy + (a * part.slope + part.c - knot.y));
        ctx.lineTo(cx + (b - knot.x), cy + (b * part.slope + part.c - knot.y));
        ctx.stroke();
      }
    }
  }
  function tick(now) {
    frame = 0;
    if (!visible || document.hidden || !motionEnabled()) return;
    if (!previous || now - previous >= 32) {
      const dt = previous ? min(0.075, (now - previous) / 1000) : 0;
      previous = now;
      const ease = 1 - Math.exp(-dt * 6);
      clock += dt + impulse * ease;
      impulse *= 1 - ease;
      strength += ((inside ? 1 : 0) - strength) * ease;
      offset = min(h, max(0, window.scrollY));
      paintField();
    }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    if (frame) cancelAnimationFrame(frame);
    frame = previous = 0;
    if (!motionEnabled()) {
      impulse = 0;
      if (reduced.matches) {
        strength = offset = 0;
        paintField();
      }
      return;
    }
    if (visible && !document.hidden) frame = requestAnimationFrame(tick);
  }
  intro.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || !motionEnabled()) return;
    const b = field.getBoundingClientRect();
    px = e.clientX - b.left;
    py = e.clientY - b.top;
    inside = true;
  });
  intro.addEventListener('pointerleave', () => {
    inside = false;
  });
  toggleTheme.addEventListener('click', colors);
  motion.addEventListener('click', sync);
  reduced.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  if ('IntersectionObserver' in window) {
    const view = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    view.observe(field);
  }
  if ('ResizeObserver' in window) new ResizeObserver(fit).observe(field);
  window.addEventListener('resize', fit);
  colors();
  fit();
  sync();
  return () => {
    if (motionEnabled()) impulse = 1.5;
  };
}
const shiftField = createField();
if ('IntersectionObserver' in window) {
  // Elements stay visible by default, including when opening a deep link or using the keyboard.
  const reveal = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const n = entry.target;
        reveal.unobserve(n);
        if (!motionEnabled() || entry.boundingClientRect.top < 0 || n.matches(':focus-within')) continue;
        if (n.matches('.brand')) {
          n.classList.add('woven');
          continue;
        }
        n.classList.add('arrive');
        const finish = () => n.classList.remove('arrive');
        n.addEventListener('animationend', finish, { once: true });
        n.addEventListener('animationcancel', finish, { once: true });
        n.addEventListener('focusin', finish, { once: true });
      }
    },
    { rootMargin: '0px 0px -3% 0px' },
  );
  $$(
    '.block > h2, .block > .lead, .tour-grid > *, .features article, .limits, .setup > *, #faq details, footer .brand',
  ).forEach((n) => {
    if (n.matches('article, .setup > *, .tour-grid > *, #faq details')) {
      const index = Array.from(n.parentNode.children).indexOf(n);
      n.style.setProperty('--stagger', (index % 3) * 0.075 + 's');
    }
    reveal.observe(n);
  });
}

const agents = { You: 'violet', Claude: 'orange', Codex: 'teal', Gemini: 'gold' };
const examples = {
  launch: {
    title: 'Announce shared folders',
    what: 'The launch email is ready for your review.',
    inputs: [
      ['Brief', 'Introduce shared folders to existing customers. Keep the announcement under 60 words.'],
      ['Feedback', 'Customers want to share a folder once instead of inviting people to every file.'],
    ],
    steps: [
      [
        'Key themes',
        'Codex',
        'Group requests by the problem customers want to solve.',
        'Customers want simpler sharing. Lead with the time saved when a project grows.',
      ],
      [
        'Email draft',
        'Claude',
        'Draft an announcement using the brief and the customer themes.',
        'Share a folder once. Your team can open the files inside, including the ones you add later. Choose a folder and select Share to get started.',
      ],
      [
        'Fact check',
        'Gemini',
        'Compare the draft with the original brief and feedback.',
        'The promise about future files is missing from the brief. Remove that sentence before sending.',
      ],
    ],
    decision: 'Use the shorter version that sticks to the confirmed feature?',
    finish: [
      'Launch email',
      'Claude',
      'Prepare the approved copy as a local file.',
      'Share a folder once. Give your team access to the files inside without inviting everyone to each one. Choose a folder and select Share to get started.',
    ],
  },
  meeting: {
    title: 'Release planning meeting',
    what: 'The team recap needs your approval.',
    inputs: [
      ['Agenda', 'Resolve the release date and assign testing.'],
      [
        'Notes',
        'Sam will test the import tool by Thursday. Priya will share the results on Friday. No release date yet.',
      ],
    ],
    steps: [
      [
        'Decisions',
        'Claude',
        'Separate agreed actions from open questions.',
        'Import testing goes ahead this week. The release date is still open.',
      ],
      [
        'Action items',
        'Codex',
        'Turn the decisions and notes into a list of owners and dates.',
        'Sam · Test imports by Thursday. Priya · Share test results on Friday.',
      ],
      [
        'Check dates',
        'Gemini',
        'Compare names, deadlines, and open items against the meeting notes.',
        'Friday is the date for sharing results. Keep the release date open.',
      ],
    ],
    decision: 'Keep the release date open in the recap?',
    finish: [
      'Team recap',
      'Claude',
      'Prepare a summary for the next meeting.',
      'Sam will test imports by Thursday. Priya will share the results on Friday. We’ll decide the release date after reviewing the tests.',
    ],
  },
  data: {
    title: 'Paid orders in May and June',
    what: 'Review the sales comparison before the report is finalized.',
    inputs: [
      ['Question', 'How did paid orders change from May to June?'],
      [
        'Orders',
        'May had 120 orders with 20 canceled. June had 132 orders with 12 canceled. All others were paid.',
      ],
    ],
    steps: [
      [
        'Clean rows',
        'Codex',
        'Exclude cancellations before comparing the two months.',
        'Paid orders totaled 100 in May and 120 in June.',
      ],
      [
        'Compare',
        'Claude',
        'Calculate the change relative to May.',
        'The difference was 20 paid orders. Dividing 20 by 100 gives a 20% increase.',
      ],
      [
        'Verify totals',
        'Gemini',
        'Recalculate from the raw counts and check the denominator.',
        'Confirmed. The growth rate for all orders was 10%. Paid orders grew by 20%.',
      ],
    ],
    decision: 'Use paid orders as the primary metric?',
    finish: [
      'Sales report',
      'Codex',
      'Write a short report with the calculation.',
      'Paid orders rose 20% from May to June, from 100 to 120. The calculation excludes cancellations in both months.',
    ],
  },
  research: {
    title: 'School start times and attendance',
    what: 'Next step is a choice, and it is yours. The options are ready.',
    inputs: [
      ['Question', 'How did attendance change at schools that moved to a later start?'],
      ['attendance', 'In attendance.csv, three schools moved to a later start and three kept their schedule. Each row has attendance before and after the change.'],
    ],
    steps: [
      ['Study plan', 'Codex', 'Define the comparison and its limits.',
        'Compare the average change in each group. Give each school equal weight.'],
      ['Analysis', 'Claude', 'Run two independent programs on the same six rows.',
        'Both programs agree. Attendance rose by 2.0 percentage points at schools that started later and by 0.4 points at the others.'],
      ['Findings', 'Codex', 'Explain what the data show.',
        'The gain was 1.6 percentage points larger at schools that started later. Other changes could explain the gap.'],
    ],
    decision: 'What should the school board do next?',
    reviewAgent: 'Claude',
    checkers: ['Claude', 'Codex', 'Claude', 'Codex', 'Claude', 'Codex'],
    options: [
      ['Share a brief', 'Report the comparison now. Readers may infer a cause.', 'Share the comparison now and explain its limits.'],
      ['Add schools', 'Claude suggests a broader sample. New records take time to collect.', 'Repeat the comparison with more schools before drawing conclusions.'],
      ['Track changes', 'Codex suggests checking bus routes and calendars. Some records may be missing.', 'Investigate changes in bus routes and school calendars.'],
    ],
    finish: ['Brief', 'Codex', 'Summarize the findings and the next step.',
      'Attendance rose in both groups. Schools with later starts gained 1.6 percentage points more.'],
    slides: ['Slides', 'Claude', 'Present the findings to the school board.',
      'Mean gains · Later start +2.0 points · Same start +0.4 points. The cause remains open.'],
  },
};
let current = 'launch',
  plan = examples.launch,
  approved = false,
  choice = null,
  steps = [],
  selected = 0;
const board = $('#weave'),
  paths = $('.strands'),
  nodes = $('.steps');
const panel = $('#inspect'),
  editor = $('#editor');
// Each example has its own data dependencies. Custom steps use the prior result.
const routes = {
  launch: [
    [0, 1],
    [0, 2],
    [0, 1, 3],
  ],
  meeting: [
    [0, 1],
    [1, 2],
    [1, 3],
  ],
  data: [[0, 1], [2], [0, 1, 3]],
  research: [[0, 1], [2, 1], [0, 3], [2, 4], [4, 5], [3, 6]],
};
function buildSteps() {
  const rows = [];
  function append([name, agent, task, sample], needs, kind) {
    const stepIndex = rows.length - plan.inputs.length;
    const inputs = routes[current]?.[stepIndex] ?? needs;
    const checker = plan.checkers?.[stepIndex];
    rows.push({ id: String(rows.length), name, agent, checker, task, sample, needs: inputs.map(String), kind });
  }
  plan.inputs.forEach(([name, content]) =>
    append([name, 'You', 'An input you provide at the start.', content], [], 'input'),
  );
  plan.steps.forEach((row, i) => {
    const needs =
      i === 0 ? [0, 1] : i === plan.steps.length - 1 ? [0, 1, i + 1] : [0, i + 1];
    append(row, needs, 'task');
  });
  const last = rows.length - 1;
  const review = plan.options ? 'Next step' : 'Draft review';
  append(
    [review, plan.reviewAgent ?? plan.finish[1], plan.decision, plan.steps.at(-1)[3]],
    last > 2 ? [last - 1, last] : [last],
    'approval',
  );
  append(plan.finish, [Math.max(2, last - 1), last + 1], 'output');
  if (plan.slides) append(plan.slides, [last + 2], 'output');
  return rows;
}
function statusOf(step) {
  if (step.kind === 'input') return 'Input ready';
  if (!approved && step.kind === 'output') return 'Not started';
  if (!approved && step.kind === 'approval') return 'Needs approval';
  return 'Approved';
}
function badge(step) {
  const status = statusOf(step);
  return el('strong', status, 'badge ' + status.split(' ')[0].toLowerCase());
}
const list = $('#step-list');
const views = $$('.views button');
for (const button of views) {
  button.onclick = () => {
    views.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    list.hidden = button.getAttribute('aria-controls') !== list.id;
    board.hidden = $('.legend').hidden = !list.hidden;
  };
}
function showSteps(gate) {
  $('#demo-title').textContent = plan.title || 'My workflow';
  const inputs = plan.inputs.length;
  const done = (approved ? steps.length : gate) - inputs;
  $('#demo-count').textContent = done + ' of ' + (steps.length - inputs) + ' steps done · ' +
    inputs + ' of ' + inputs + ' inputs ready';
  const models = new Set(steps.map(s => s.agent));
  $('#models').replaceChildren(...Array.from(models, agent => {
    const label = el('span', agent === 'You' ? 'Your input' : agent);
    label.style.setProperty('--color', 'var(--' + agents[agent] + ')');
    return label;
  }));
  $('#step-list tbody').replaceChildren(...steps.map((step, i) => {
    const tr = el('tr');
    tr.style.setProperty('--color', 'var(--' + agents[step.agent] + ')');
    const status = el('td'), action = el('td'), open = el('button', 'Open');
    open.setAttribute('aria-label', 'Open ' + step.name);
    open.onclick = () => openStep(i);
    status.append(badge(step));
    action.append(open);
    const needs = step.needs.map(n => steps[n].name).join(', ') || 'Provided input';
    const assigned = step.checker ? step.agent + ' / ' + step.checker : step.agent;
    tr.append(el('th', step.name), status, el('td', needs), el('td', assigned), action);
    return tr;
  }));
}
function paint() {
  steps = buildSteps();
  const graph = weave(steps);
  const vertical = mobile.matches;
  const side = vertical ? graph.height : graph.width,
    length = vertical ? graph.width : graph.height;
  paths.setAttribute('viewBox', '0 0 ' + side + ' ' + length);
  const group = svgElement('g', vertical ? { transform: 'matrix(0 1 1 0 0 0)' } : {});
  const gate = steps.findIndex(step => step.kind === 'approval');
  board.style.setProperty('--span', graph.height + 'px');
  board.style.setProperty('--count', steps.length - 1);
  for (const item of graph.strands) {
    const from = steps[item.from],
      to = steps[item.to];
    const waiting = to.kind === 'output' && !approved;
    const strand = svgElement('g', { class: 'strand' + (waiting ? ' waiting' : '') });
    strand.style.setProperty('--color', 'var(--' + agents[from.agent] + ')');
    strand.dataset.from = from.id;
    strand.dataset.to = to.id;
    strand.append(svgElement('path', { class: 'under', d: item.casing }));
    for (const d of item.threads) strand.append(svgElement('path', { class: 'thread', d }));
    if (!waiting) {
      const bead = svgElement('path', { d: item.casing, class: 'bead', pathLength: 100 });
      bead.style.animationDelay = String(-0.37 * Number(from.id)) + 's';
      strand.append(bead);
    }
    group.append(strand);
  }
  paths.replaceChildren(group);
  nodes.replaceChildren();
  for (const item of graph.nodes) {
    const step = steps[item.id],
      waiting = step.kind === 'output' && !approved,
      asking = step.kind === 'approval' && !approved;
    const button = el(
      'button',
      null,
      'node ' + step.kind + (waiting ? ' waiting' : '') + (asking ? ' asking' : ''),
    );
    const ink = 'var(--' + agents[step.agent] + ')';
    button.style.setProperty('--color', ink);
    button.style.setProperty('--delay', item.delay * 0.7 + 's');
    button.style.left = (vertical ? item.top : item.left) + '%';
    button.style.top = (vertical ? item.left : item.top) + '%';
    button.style.setProperty('--size', 20 + Math.max(0, step.needs.length - 1) * (vertical ? 14 : 17) + 'px');
    const label = el('b', step.name);
    const info = el('span');
    info.append(badge(step));
    button.append(el('i'), label, info);
    button.setAttribute('aria-haspopup', 'dialog');
    button.title = step.name + ' · ' + step.agent;
    button.setAttribute('aria-label', 'Open ' + button.title + ' · ' + statusOf(step));
    button.onkeydown = e => {
      const next = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!next && e.key !== 'Home' && e.key !== 'End') return;
      e.preventDefault();
      const idx = next ? (Number(item.id) + next + steps.length) % steps.length : e.key === 'Home' ? 0 : steps.length - 1;
      nodes.children[idx].focus();
    };
    button.addEventListener('click', () => openStep(Number(item.id)));
    nodes.append(button);
    const highlight = (on) => {
      for (const [i, node] of Array.from(nodes.children).entries()) {
        const adjacent = step.needs.includes(String(i)) || steps[i].needs.includes(step.id);
        node.classList.toggle('dim', on && node !== button && !adjacent);
      }
      for (const line of group.children) {
        const adjacent = line.dataset.from === step.id || line.dataset.to === step.id;
        line.classList.toggle('dim', on && !adjacent);
        line.classList.toggle('linked', on && adjacent);
      }
    };
    button.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse') highlight(true);
    });
    button.addEventListener('pointerleave', () => highlight(false));
    button.addEventListener('focus', () => highlight(true));
    button.addEventListener('blur', () => highlight(false));
  }
  $$('[data-example]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.example === current)));
  showSteps(gate);
  $('#progress').textContent = approved
    ? plan.slides ? 'Your choice is saved. The brief and slides are ready in this demo.'
      : 'Approved. ' + steps.at(-1).name + ' is ready in this demo.'
    : plan.what;
  $('#review').textContent = approved ? 'View result' : plan.options ? 'See the options' : 'Review draft';
  $('#review').onclick = () => openStep(approved ? steps.length - 1 : gate);
}
function startExample(name) {
  if (!examples[name]) return;
  if (current !== name) shiftField();
  current = name;
  plan = examples[name];
  approved = false;
  choice = null;
  paint();
}
$$('[data-example]').forEach((b) => b.addEventListener('click', () => startExample(b.dataset.example)));
mobile.addEventListener('change', paint);
for (const d of [panel, editor]) {
  d.querySelector('.dismiss').onclick = () => d.close();
  d.addEventListener('click', (e) => {
    if (e.target === d) {
      const r = d.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
    }
  });
}
function openStep(i) {
  selected = i;
  const s = steps[i],
    gate = s.kind === 'approval',
    output = s.kind === 'output';
  panel.style.setProperty('--color', 'var(--' + agents[s.agent] + ')');
  const by = s.checker ? s.agent + ' checked by ' + s.checker : s.agent;
  $('#owner').textContent = 'Demo  /  ' + by + '  /  ' + statusOf(s);
  $('#step-title').textContent = s.name;
  $('#dependencies').replaceChildren();
  if (s.needs.length) {
    $('#dependencies').append(el('small', 'Uses'));
    for (const id of s.needs) {
      const b = el('button', steps[id].name);
      b.onclick = () => openStep(Number(id));
      $('#dependencies').append(b);
    }
  }
  $('#summary').textContent = output && !approved ? 'This step waits for your approval.' : s.task;
  const sample = $('#sample');
  sample.replaceChildren();
  const advance = $('#continue');
  advance.hidden = !!(gate && plan.options && !approved);
  if (gate && plan.options) {
    sample.append(el('p', s.sample));
    for (const [name, detail, next] of plan.options) {
      if (approved && next !== choice) continue;
      const pick = el('button', name, 'pick');
      pick.append(el('span', detail));
      pick.disabled = approved;
      pick.onclick = () => {
        choice = next;
        approved = true;
        paint();
        openStep(i + 1);
      };
      sample.append(pick);
    }
  } else if (gate && current !== 'custom') {
    sample.append(
      el('small', steps.at(-3).name),
      el('p', s.sample),
      el('small', 'Proposed ' + steps.at(-1).name.toLowerCase()),
      el('p', plan.finish[3]),
    );
  } else if (s.sample && (!output || approved)) {
    sample.append(el('p', s.sample));
    if (output && choice) sample.append(el('small', 'Next step'), el('p', choice));
  }
  const replay = output && approved && i === steps.length - 1;
  advance.textContent = replay ? 'Replay demo' : output && !approved ? 'Review first'
    : gate ? (approved ? 'View result' : 'Approve') : 'Next step';
  advance.onclick = () => {
    if (replay) {
      panel.close();
      startExample(current);
      $('#review').focus({ preventScroll: true });
      return;
    }
    if (gate && !approved) {
      approved = true;
      paint();
    }
    openStep(output && !approved ? steps.findIndex(step => step.kind === 'approval') : i + 1);
  };
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
  panel.querySelector('.dismiss').focus({ preventScroll: true });
}
function nameInput(value, label) {
  const box = el('input');
  box.value = value;
  box.maxLength = 18;
  box.required = true;
  box.pattern = '.*\\S.*';
  box.autocomplete = 'off';
  box.setAttribute('aria-label', label);
  return box;
}
function row([name, agent], removable) {
  const div = el('div', null, 'edit-row'),
    select = el('select');
  for (const a of ['Claude', 'Codex', 'Gemini']) select.append(el('option', a));
  select.value = agent;
  div.append(nameInput(name, 'Step name'), select);
  if (removable) {
    const remove = el('button', '×', 'remove');
    remove.type = 'button';
    remove.onclick = () => {
      div.remove();
      refreshEditor();
      $('#add-step').focus();
    };
    div.append(remove);
  } else {
    div.firstChild.setAttribute('aria-label', 'Output name');
    select.setAttribute('aria-label', 'Output agent');
  }
  return div;
}
function refreshEditor() {
  const rows = $$('#assignments .edit-row');
  rows.forEach((r, i) => {
    r.querySelector('input').setAttribute('aria-label', 'Step ' + (i + 1) + ' name');
    r.querySelector('select').setAttribute('aria-label', 'Step ' + (i + 1) + ' agent');
    r.querySelector('button').setAttribute('aria-label', 'Remove step ' + (i + 1));
    r.querySelector('button').disabled = rows.length === 1;
  });
  $('#add-step').disabled = rows.length >= 4;
  $('#add-step').textContent = rows.length >= 4 ? 'Demo limit of four steps' : '+ Add a step';
}
function customize(i = 0) {
  if (panel.open) panel.close();
  $('#inputs').replaceChildren(...plan.inputs.map(([v], n) => nameInput(v, 'Input ' + (n + 1))));
  $('#assignments').replaceChildren(...plan.steps.map((s) => row(s, true)));
  $('#delivery').replaceChildren(row(plan.finish, false));
  refreshEditor();
  editor.showModal();
  const target = steps[i].kind === 'approval' ? 0 : steps[i].kind === 'output' ? plan.steps.length + plan.inputs.length : i;
  editor.querySelectorAll('input')[target].select();
}
$('#customize').onclick = () => customize();
$('#edit-step').onclick = () => customize(selected);
$('#cancel').onclick = () => editor.close();
$('#add-step').onclick = () => {
  const item = row(['', 'Claude'], true);
  $('#assignments').append(item);
  refreshEditor();
  item.querySelector('input').focus();
};
$('#edit-form').onsubmit = (e) => {
  e.preventDefault();
  const read = (r) => [r.querySelector('input').value.trim(), r.querySelector('select').value];
  const named = $$('#assignments .edit-row').map(read),
    finish = read($('#delivery .edit-row'));
  plan = {
    inputs: $$('#inputs input').map((i) => [i.value.trim(), '']),
    steps: named.map(([name, a]) => [
      name,
      a,
      a + ' uses the connected inputs for “' + name + '”. Open an input above to follow the workflow back.',
      '',
    ]),
    decision:
      'Approve this handoff from ' + named.at(-1)[1] + ' to ' + finish[1] + ' for “' + finish[0] + '”?',
    finish: [
      ...finish,
      'The workflow ends with “' +
        finish[0] +
        '”. This preview simulates the handoff without running a model or creating a file.',
      '',
    ],
    what: 'Your custom workflow is ready for review.',
  };
  examples.custom = plan;
  const saved = $('#saved');
  saved.hidden = false;
  current = 'custom';
  approved = false;
  choice = null;
  editor.close();
  paint();
  (list.hidden ? board : list).scrollIntoView({ block: 'nearest' });
};
paint();
const buttons = $$('.chapters button');
const description = document.createElement('p');
description.className = 'description';
description.setAttribute('aria-live', 'polite');
$('.chapters').append(description);
const viewer = $('#gallery');
let index = 0;
function select(i) {
  index = (i + buttons.length) % buttons.length;
  const active = buttons[index];
  buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === active)));
  description.textContent = active.querySelector('span span').textContent;
  for (const img of $$('.preview img,.zoom img')) {
    if (img.closest('dialog') && !viewer.open) continue;
    const source = active.dataset.image;
    if (img.getAttribute('src') !== source) img.src = source;
    img.alt = active.dataset.alt;
  }
  const title = active.querySelector('span').firstChild.textContent.trim();
  $('.viewer strong').textContent = title;
  $('.preview').setAttribute('aria-label', 'Enlarge screenshot · ' + title);
  $('.zoom').scrollLeft = 0;
  $('.zoom').scrollTop = 0;
}
buttons.forEach((button, i) => button.addEventListener('click', () => select(i)));
select(0);
$('.preview').addEventListener('click', () => {
  viewer.showModal();
  select(index);
  $('.viewer button:last-child').focus();
});
$('.viewer button:first-child').addEventListener('click', () => select(index - 1));
$('.viewer button:nth-of-type(2)').addEventListener('click', () => select(index + 1));
$('.viewer button:last-child').addEventListener('click', () => viewer.close());
viewer.addEventListener('click', (e) => {
  if (e.target === viewer) viewer.close();
});
viewer.addEventListener('keydown', (e) => {
  if (e.target.matches('.zoom')) return;
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault();
    select(index + (e.key === 'ArrowRight' ? 1 : -1));
  }
});
let reset;
$('#copy').addEventListener('click', async () => {
  const code = $('#install-command'),
    label = $('#copy span');
  clearTimeout(reset);
  try {
    await navigator.clipboard.writeText(code.textContent);
    label.textContent = 'Copied!';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(code);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    label.textContent = 'Select Copy or press ⌘C';
  }
  reset = setTimeout(() => (label.textContent = 'Copy'), 3000);
});
