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
  if (!e.target.closest('[data-step], .hint')) closeHint();
});

const nodes = $$('.trail button');
const tips = [
  'Describe a research question and add files. Review the plan Trellis proposes or start with a template.',
  'Search OpenAlex, Crossref, and the web for related work. Keep copies of papers when available.',
  'Run analysis code on your Mac. Ask a second agent to solve the same problem independently.',
  'Inspect the measurements behind a claim and see which statements still need support.',
  'Draft a paper in LaTeX, review the PDF, and ask another model to check the draft.',
];
const hint = $('.hint');
function closeHint() {
  hint.hidden = true;
  nodes.forEach((n) => n.setAttribute('aria-expanded', 'false'));
}
closeHint();
nodes.forEach((node, i) =>
  node.addEventListener('click', () => {
    const wasOpen = node.getAttribute('aria-expanded') === 'true';
    closeHint();
    if (wasOpen) return;
    node.setAttribute('aria-expanded', 'true');
    $('.hint strong').textContent = node.textContent;
    $('.hint p').textContent = tips[i];
    hint.hidden = false;
    hint.style.left =
      Math.max(
        12,
        Math.min(
          node.offsetLeft - hint.offsetWidth / 2,
          hint.parentElement.clientWidth - hint.offsetWidth - 12,
        ),
      ) + 'px';
    hint.style.top = node.offsetTop - hint.offsetHeight - 42 + 'px';
  }),
);
function dismiss() {
  $('.trail [aria-expanded=true]')?.focus({ preventScroll: true });
  closeHint();
}
$('.hint button').addEventListener('click', dismiss);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    dismiss();
    if (nav.classList.contains('visible')) menu.focus();
    setMenu(false);
  }
});

// Landscape coordinates share one frame with the five HTML controls.
// Each ridge is a family of cubic curves, interpolated from summit to valley.
const canvas = $('canvas');
function draw() {
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  const scale = Math.min(2, window.devicePixelRatio || 1);
  const compact = w <= 760;
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  const points = (
    compact
      ? [
          [0.1, 0.44],
          [0.29, 0.65],
          [0.5, 0.53],
          [0.71, 0.67],
          [0.9, 0.4],
        ]
      : [
          [0.115, 0.43],
          [0.302, 0.635],
          [0.5, 0.73],
          [0.698, 0.56],
          [0.885, 0.38],
        ]
  ).map(([x, y]) => [x * w, y * h]);
  nodes.forEach((n, i) => {
    n.style.left = points[i][0] + 'px';
    n.style.top = points[i][1] + 'px';
  });
  // A faint field of registration marks, kept clear of the central text.
  for (let x = (w / 2) % 24; x < w; x += 24) {
    for (let y = 10; y < h; y += 24) {
      const a = Math.min(1, Math.max(0, Math.abs(x / w - 0.5) * 3 + y / h - 1));
      ctx.fillStyle = 'rgba(98,77,188,' + 0.3 * a * Math.min(1, y / 80) + ')';
      ctx.fillRect(x, y, 1.3, 1.3);
    }
  }
  for (const [x, y] of [
    [0.063, 0.19],
    [0.222, 0.29],
    [0.81, 0.2],
    [0.95, 0.08],
    [0.389, 0.61],
    [0.59, 0.54],
  ]) {
    ctx.strokeStyle = '#a095de';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(x * w - 4, y * h);
    ctx.lineTo(x * w + 4, y * h);
    ctx.moveTo(x * w, y * h - 4);
    ctx.lineTo(x * w, y * h + 4);
    ctx.stroke();
  }
  function ridge(top, bottom, count, intensity) {
    function contour(t) {
      const v = top.map((n, i) => (n * (1 - t) + bottom[i] * t) * (i % 2 ? h : w));
      ctx.beginPath();
      ctx.moveTo(v[0], v[1]);
      for (let i = 2; i < v.length; i += 6) ctx.bezierCurveTo(...v.slice(i, i + 6));
    }
    contour(0);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    const base = ctx.createLinearGradient(0, 0, 0, h);
    base.addColorStop(0, '#d1c8ff');
    base.addColorStop(0.7, '#f2efff');
    base.addColorStop(1, '#fdfcf9');
    ctx.fillStyle = base;
    ctx.globalAlpha = intensity * 0.74;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.lineWidth = compact ? 0.65 : 0.85;
    for (let i = 0; i < count; i++) {
      const t = i / count;
      contour(t);
      ctx.strokeStyle = 'rgba(107,79,221,' + intensity * (0.72 - 0.55 * t) + ')';
      ctx.stroke();
    }
  }
  const n = compact ? 28 : 54;
  ridge(
    [
      -0.04, 0.17, 0.08, -0.03, 0.17, 0.61, 0.32, 0.61, 0.47, 0.61, 0.51, 0.76, 0.64, 0.57, 0.82, 0.31, 0.86,
      0.02, 1.04, 0.23,
    ],
    [
      -0.04, 0.88, 0.11, 0.7, 0.12, 0.53, 0.32, 0.89, 0.49, 1.2, 0.61, 0.58, 0.76, 0.7, 0.91, 0.82, 0.98,
      0.85, 1.04, 0.93,
    ],
    n,
    0.34,
  );
  ridge(
    [
      -0.04, 0.46, 0.14, 0.54, 0.1, 0.18, 0.26, 0.516, 0.43, 0.9, 0.51, 0.42, 0.71, 0.67, 0.89, 0.9, 0.91,
      0.28, 1.04, 0.31,
    ],
    [
      -0.04, 1.09, 0.08, 0.64, 0.22, 1.1, 0.37, 0.89, 0.58, 0.55, 0.6, 1.17, 0.75, 0.96, 0.84, 0.85, 0.96,
      0.91, 1.04, 0.93,
    ],
    n,
    0.63,
  );
  ridge(
    [
      -0.04, 0.24, 0.09, 0.26, 0.12, 0.76, 0.295, 0.69, 0.4, 0.65, 0.47, 0.98, 0.67, 0.69, 0.79, 0.52, 0.83,
      0.15, 1.04, 0.5,
    ],
    [
      -0.04, 0.96, 0.08, 1.19, 0.24, 0.69, 0.36, 0.88, 0.5, 1.1, 0.62, 1.05, 0.75, 0.91, 0.87, 0.78, 0.91,
      0.94, 1.04, 0.68,
    ],
    n,
    0.86,
  );
  ridge(
    [
      -0.04, 0.61, 0.09, 0.4, 0.21, 0.83, 0.36, 0.77, 0.53, 0.7, 0.65, 0.53, 0.79, 0.72, 0.89, 0.85, 0.98,
      0.59, 1.04, 0.54,
    ],
    [
      -0.04, 1.24, 0.05, 1, 0.3, 0.86, 0.39, 1.12, 0.59, 1.41, 0.67, 0.91, 0.8, 0.98, 0.95, 1.07, 0.98, 1.04,
      1.04, 0.95,
    ],
    n,
    0.66,
  );
  const fade = ctx.createLinearGradient(0, h * 0.58, 0, h);
  fade.addColorStop(0, '#fdfcf900');
  fade.addColorStop(0.55, '#fdfcf95c');
  fade.addColorStop(1, '#fdfcf9');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, w, h);

  const line = [[-0.05 * w, h * 0.55], ...points, [1.05 * w, h * 0.46]];
  ctx.beginPath();
  ctx.moveTo(...line[0]);
  for (let i = 1; i < line.length; i++) {
    const [x, y] = line[i - 1],
      [x2, y2] = line[i];
    const dx = (x2 - x) * 0.42;
    const slope = (j) => (line[j + 1]?.[1] - line[j - 1]?.[1]) * 0.18 || 0;
    ctx.bezierCurveTo(x + dx, y + slope(i - 1), x2 - dx, y2 - slope(i), x2, y2);
  }
  ctx.strokeStyle = '#ffffffbc';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = '#8165ef';
  ctx.lineWidth = compact ? 1.6 : 2.1;
  ctx.stroke();
}
new ResizeObserver(() => {
  closeHint();
  draw();
}).observe(canvas);

const buttons = $$('.chapters button');
const description = document.createElement('p');
description.className = 'description';
description.setAttribute('aria-live', 'polite');
$('.chapters').append(description);
const viewer = $('dialog');
let index = 0;
function select(i) {
  index = (i + buttons.length) % buttons.length;
  const active = buttons[index];
  buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === active)));
  description.textContent = active.querySelector('span span').textContent;
  for (const img of $$('.preview img,.zoom img')) {
    if (img.closest('dialog') && !viewer.open) continue;
    const source = 'assets/' + active.dataset.image + '.png';
    if (img.getAttribute('src') !== source) img.src = source;
    img.alt = active.dataset.alt;
  }
  $('.viewer strong').textContent = active.querySelector('span').firstChild.textContent.trim();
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
  const code = $('code'),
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
