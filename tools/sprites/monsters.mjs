import { INK, S, T, biped, byFrame, f, sample, smear, star } from './rig.mjs';

const eye = (x, y, r, c, mode) => mode === 'x'
  ? `<path d="M${x - r * 0.7} ${y - r * 0.7}l${r * 1.4} ${r * 1.4}M${x + r * 0.7} ${y - r * 0.7}l${-r * 1.4} ${r * 1.4}" ${S}/>`
  : mode === 'hurt' ? `<path d="M${x - r * 0.7} ${y - r * 0.6}l${r * 1.3} ${r * 0.6}-${r * 1.3} ${r * 0.6}" fill="none" ${S}/>`
  : `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" ${T}/><circle cx="${x + r * 0.34}" cy="${y + 1}" r="${r * 0.52}" fill="${c}"/><circle cx="${x + r * 0.5}" cy="${y - r * 0.2}" r="${r * 0.18}" fill="#fff"/>`;
const puff = (t, w = 60) => t <= 0 ? '' : [0, 1, 2, 3, 4, 5].map((i) => `<circle cx="${f(Math.cos(i * 1.05) * w * (0.35 + t * 0.6))}" cy="${f(-22 - Math.abs(Math.sin(i * 1.7)) * 46 * t)}" r="${f((17 - i) * (1.15 - t * 0.7))}" fill="${i % 2 ? '#fff' : '#d9d2e6'}" opacity="${f(0.95 - t * 0.6)}"/>`).join('');

/* 걷기: 두 발을 번갈아 디딘다 */
const walk = (o, { step = 13, lift = 9, bob = 5, swing = 24, torso = 5 } = {}) => Array.from({ length: 8 }, (_, i) => {
  const a = (i / 8) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a);
  return { ...o, f1: s * step, u1: Math.max(0, c) * lift, f2: -s * step, u2: Math.max(0, -c) * lift, bob: (o.bob ?? 0) + Math.abs(s) * bob, torso: torso + s * 2, head: -s * 3, a1: (o.a1 ?? 20) - s * swing, b1: (o.b1 ?? 20) + s * swing, sway: s * 9 };
});
const idle = (o) => sample([[0, o], [0.5, { bob: (o.bob ?? 0) + 5, head: 3, sway: 7 }], [1, { ...o, head: 0, sway: 0, bob: o.bob ?? 0 }]], 4, true);
const hit = (o) => [{ ...o, eyes: 'hurt', torso: -20, head: -14, dx: -9, bob: 5, a1: -40, b1: 80 }, { ...o, eyes: 'hurt', torso: -9, head: -6, dx: -5, bob: 2 }];
const death = (o) => byFrame([[0, { ...o, eyes: 'x', torso: -24, head: -20, dx: -8, a1: 150, b1: 130 }], [1, { bob: 16, torso: -30, sy: 0.9, fx: 0 }], [2, { sy: 0.6, sx: 1.2, fx: 0.3, alpha: 0.95 }], [3, { sy: 0.3, sx: 1.35, fx: 0.9, alpha: 0.15 }]], 4).map((p) => ({ ...p, over: puff(p.fx), fx: 0 }));
const attack = (o, [w0, w1] = [-50, 105]) => byFrame([[0, { ...o, eyes: 'angry' }], [2, { a1: -160, a2: -20, w: w0, torso: -18, dx: -8, bob: 4 }], [3, { a1: 84, a2: 4, w: w1, torso: 22, dx: 18, f2: 16, bob: 7, fx: 0.9 }], [4, { fx: 0.2 }], [5, { ...o, torso: 4, dx: 4, f2: 4, fx: 0 }]], 6);
const make = (spec, rest, opts = {}) => {
  const clips = { walk: walk(rest, opts.walk), idle: idle(rest), attack: attack(rest, opts.swing), hit: hit(rest), death: death(rest) };
  return { frames: Object.fromEntries(Object.entries(clips).map(([k, ps]) => [k, ps.map((p) => biped({ ...spec, over: (c) => (spec.over?.(c) ?? '') + (p.over ?? '') }, p))])) };
};

/* ── 슬라임: 통통 튀는 젤리 ── */
function slimeFrame({ sx = 1, sy = 1, dy = 0, dx = 0, e = 'open', open = 0.4, fx = 0, a = 1, shear = 0 }) {
  return `<ellipse cx="${dx}" cy="-2" rx="${f(50 * sx * (1 + dy / 160))}" ry="9" fill="#1c1026" opacity="${f(0.3 * a)}"/>
  <g opacity="${a}" transform="translate(${f(dx)} ${f(dy)}) skewX(${shear}) scale(${sx} ${sy})">
    <path d="M-58-18Q-62-92 4-106q62 14 58 88-4 18-60 18t-60-18z" fill="url(#slime)" ${S}/><path d="M34-90q24 22 20 70-2 12-24 14 16-36 4-84z" fill="#2f8a34" opacity=".55"/>
    <ellipse cx="6" cy="-20" rx="38" ry="11" fill="#d8ffb0" opacity=".45"/><path d="M-42-58q6-24 28-32" fill="none" stroke="#f0ffd8" stroke-width="9" stroke-linecap="round"/><circle cx="-44" cy="-42" r="5" fill="#f0ffd8"/>
    <circle cx="-22" cy="-28" r="6" fill="#d8ffb0" opacity=".7"/><circle cx="40" cy="-34" r="4" fill="#d8ffb0" opacity=".7"/>
    ${eye(8, -58, 14, INK, e)}${eye(42, -58, 12, INK, e)}${e === 'open' || e === 'angry' ? `<path d="M-8-80l24 7M56-79l-20 7" ${S}/>` : ''}
    <path d="M8-36q18 8 34 0-2 ${f(12 + open * 22)}-17 ${f(12 + open * 22)}T8-36z" fill="#6a1f3c" ${T}/><path d="M14-34l4 8 5-7zM33-34l3 7 4-8z" fill="#fff"/></g>${puff(fx)}`;
}
export const slime = { frames: {
  walk: [[1.12, 0.84, 0], [1.02, 0.98, 0], [0.9, 1.14, -12], [0.92, 1.1, -24], [0.97, 1.04, -26], [0.95, 1.08, -14], [1.05, 0.95, 0], [1.16, 0.8, 0]].map(([sx, sy, dy], i) => slimeFrame({ sx, sy, dy, shear: [0, -4, -6, -3, 2, 4, 3, 0][i] })),
  idle: [[1, 1], [1.05, 0.95], [1.08, 0.91], [1.04, 0.96]].map(([sx, sy]) => slimeFrame({ sx, sy })),
  attack: [[1.1, 0.88, 0, -4], [1.24, 0.7, 0, -10], [0.84, 1.22, -26, 4], [1.1, 0.94, -10, 26], [1.16, 0.84, 0, 18], [1.02, 0.98, 0, 5]].map(([sx, sy, dy, dx], i) => slimeFrame({ sx, sy, dy, dx, e: 'angry', open: i === 2 || i === 3 ? 1 : 0.4, shear: i === 3 ? -12 : 0 })),
  hit: [slimeFrame({ sx: 0.84, sy: 1.1, dx: -9, e: 'hurt', shear: 12, open: 0.7 }), slimeFrame({ sx: 1.1, sy: 0.9, dx: -4, e: 'hurt', shear: 5 })],
  death: [slimeFrame({ sx: 1.15, sy: 0.85, e: 'x' }), slimeFrame({ sx: 1.35, sy: 0.55, e: 'x' }), slimeFrame({ sx: 1.55, sy: 0.3, e: 'x', fx: 0.3, a: 0.9 }), slimeFrame({ sx: 1.7, sy: 0.12, e: 'x', fx: 0.9, a: 0.3 })],
} };

/* ── 박쥐: 날갯짓 ── */
function batFrame({ flap = 0, dy = 0, dx = 0, e = 'angry', rot = 0, bite = 0, a = 1, fx = 0, s = 1 }) {
  const wing = (sgn) => `<g transform="translate(${sgn * 26} -78) scale(${sgn} 1) rotate(${f(flap)})"><path d="M0 0Q22-44 66-40 58-24 66-8 54-6 50 8 38 0 30 14 18 8 4 20z" fill="${sgn > 0 ? '#5a3798' : 'url(#batp)'}" ${S}/><path d="M4 4Q30-24 60-34M6 10q22-10 44-6" fill="none" stroke="#4a2c80" stroke-width="3.5" stroke-linecap="round"/></g>`;
  return `<ellipse cx="${dx}" cy="-2" rx="34" ry="7" fill="#1c1026" opacity="${f(0.25 * a)}"/><g opacity="${a}" transform="translate(${f(dx)} ${f(dy)}) rotate(${rot} 0 -76) scale(${s})">${wing(1)}${wing(-1)}
    <path d="M-28-98l-6-36 27 20zM18-106l20-28 4 36z" fill="url(#batp)" ${S}/><ellipse cx="2" cy="-76" rx="38" ry="36" fill="url(#batp)" ${S}/><path d="M24-104q26 24 8 56 14-14 8-36-4-14-16-20z" fill="#5a3798" opacity=".6"/>
    <path d="M-12-44l-3 12 10-4M12-44l3 12 8-8" fill="none" ${S}/>${eye(6, -82, 12, '#e0243c', e)}${eye(32, -82, 10, '#e0243c', e)}${e === 'angry' ? `<path d="M-10-100l22 8M44-99l-16 8" ${S}/>` : ''}
    <path d="M4-60q14 6 28-1-2 ${f(8 + bite * 18)}-14 ${f(8 + bite * 18)}T4-60z" fill="#4a0f2c" ${T}/><path d="M8-58l4 11 5-10zM23-58l4 10 4-11z" fill="#fff"/></g>${puff(fx, 46)}`;
}
export const bat = { frames: {
  walk: [-38, -18, 10, 34, 42, 22, -4, -28].map((flap, i) => batFrame({ flap, dy: -14 + Math.sin((i / 8) * Math.PI * 2) * 11, rot: 6 })),
  idle: [-30, 12, 38, 4].map((flap, i) => batFrame({ flap, dy: -12 + [6, 0, -6, 0][i] })),
  attack: [[-44, -26, -12, -10, 0], [-50, -34, -18, -16, 0.5], [30, -10, 6, 10, 1], [44, 10, 26, 24, 1], [10, 0, 16, 12, 0.3], [-20, -10, 4, 4, 0]].map(([flap, dy, dx, rot, bite]) => batFrame({ flap, dy, dx, rot, bite })),
  hit: [batFrame({ flap: 50, dx: -10, dy: -4, rot: -22, e: 'hurt', bite: 0.6 }), batFrame({ flap: 20, dx: -5, dy: -8, rot: -10, e: 'hurt' })],
  death: [batFrame({ flap: 60, dy: 0, rot: -40, e: 'x' }), batFrame({ flap: 70, dy: 24, rot: -80, e: 'x' }), batFrame({ flap: 76, dy: 48, rot: -110, e: 'x', a: 0.85, fx: 0.3 }), batFrame({ flap: 76, dy: 54, rot: -120, e: 'x', a: 0.15, fx: 0.9 })],
} };

/* ── 고블린 ── */
export const goblin = make({
  dims: { hip: 34, sh: 68, head: 108, foot: 13, shadow: 44, legW: 14 }, boots: '#5a4636', leg: '#7f9e44', legDark: '#64803a', sleeve: '#a2cc5c', sleeveDark: '#7a9e44', glove: '#94c456',
  torso: () => `<path d="M-23-76Q0-84 23-76l6 46Q0-14-29-30z" fill="url(#wood)" ${S}/><path d="M-27-46Q0-36 28-46" stroke="${INK}" stroke-width="13" fill="none"/><path d="M-27-46Q0-36 28-46" stroke="#ffd35c" stroke-width="6" fill="none"/><path d="M-10-28l6 12 7-12 7 11 6-13" fill="#7a4a2c" ${T}/>`,
  head: ({ p }) => `<path d="M-36-8Q-74-34-90-22q8 28 54 34z" fill="url(#goblin)" ${S}/><path d="M-46-10q-18-8-30-6 10 12 28 14z" fill="#e89a8a"/><path d="M-46 0Q-44-44 4-46q46 4 46 46Q46 36 4 38-42 36-46 0z" fill="url(#goblin)" ${S}/><path d="M44-14q26-22 40-12-6 22-36 26z" fill="url(#goblin)" ${S}/>
    <path d="M-48-6Q-46-54 4-56q48 4 48 46-24-16-50-16T-48-6z" fill="url(#gold)" ${S}/><path d="M6-58l-6 34h13z" fill="#fff1c0" ${T}/><circle cx="-26" cy="-26" r="4" fill="#a56a18"/><circle cx="36" cy="-28" r="4" fill="#a56a18"/>
    ${eye(6, 2, 11, INK, p.eyes)}${eye(34, 2, 10, INK, p.eyes)}<path d="M22 8q12 0 14 9-8 5-15 0z" fill="#7fae4a" ${T}/><path d="M-2 21q20 11 38 0-4 13-19 13T-2 21z" fill="#6a1f3c" ${T}/><path d="M4 23l4 8 5-6zM26 25l4 7 4-9z" fill="#fff"/>`,
  weapon: () => `<path d="M-6 10l-7-56Q0-66 13-46L6 10z" fill="url(#wood)" ${S}/><path d="M-11-38l-11-5 10-7zM11-32l12-3-9-9zM0-54l-3-12 10 7z" fill="#eef4fa" ${T}/>`,
  over: ({ p }) => (p.fx > 0 ? smear(8, -62, 84, 20, 140, 30, '#fff0c0', p.fx) : ''),
}, { a1: -26, a2: 50, w: -52, b1: 20, b2: 40, eyes: 'open' }, { walk: { step: 15, lift: 12, bob: 6, swing: 20, torso: 9 } });

/* ── 해골 병사 ── */
export const skeleton = make({
  dims: { hip: 40, sh: 78, head: 122, foot: 12, legW: 8, armW: 7, shadow: 42, hand: 8 }, boots: '#6b6480', leg: '#f4efe0', legDark: '#cfc6ae', sleeve: '#f4efe0', sleeveDark: '#cfc6ae', glove: '#e9e2cc',
  back: ({ p }) => `<path d="M-18-84Q${-40 - p.sway}-50 ${-40 - p.sway}-12l12 6 8-10 10 10 10-10 14 6 4-76z" fill="#7a2f4c" ${S}/>`,
  torso: () => `<path d="M-20-86Q0-94 20-86l3 24q-22 12-46 0z" fill="#5a5370" ${S}/><path d="M-13-78h26M-14-69h28" stroke="url(#bone)" stroke-width="6" stroke-linecap="round"/><path d="M0-60v20" stroke="${INK}" stroke-width="14"/><path d="M0-60v20" stroke="#f4efe0" stroke-width="6"/><path d="M-20-46Q0-36 20-46l3 12Q0-22-23-34z" fill="#6b6480" ${S}/>`,
  head: ({ p }) => { const hurt = p.eyes === 'hurt' || p.eyes === 'x'; return `<path d="M-42-2Q-44-46 2-46q48 2 46 44 0 20-12 27v12q-20 10-42 0V26Q-40 20-42-2z" fill="url(#bone)" ${S}/>
    ${[6, 34].map((x, i) => `<ellipse cx="${x}" cy="4" rx="${12 - i * 2}" ry="13" fill="${INK}"/>${hurt ? `<path d="M${x - 5}-1l9 9M${x + 4}-1l-9 9" stroke="#ff8a7a" stroke-width="4"/>` : `<circle cx="${x + 2}" cy="5" r="5.5" fill="#ff4a3c"/><circle cx="${x + 3}" cy="4" r="2" fill="#ffe0a0"/>`}`).join('')}
    <path d="M23 14l-5 8h9z" fill="${INK}"/><path d="M4 28v9M13 29v10M22 29v10M31 28v9" stroke="${INK}" stroke-width="3.5"/><path d="M-46-6Q-50-58 4-58q50 2 48 48L36-18H-28z" fill="url(#rock)" ${S}/><path d="M4-58l-8 38h17z" fill="#d8344a" ${T}/><path d="M2-58Q${-20 - p.sway}-84 ${-44 - p.sway}-66q22 0 32 16z" fill="#d8344a" ${S}/>`; },
  weapon: () => `<path d="M-6-8v-58l6-13 6 13v58z" fill="url(#steel)" ${S}/><path d="M3-60l-5 12 6 8" fill="none" ${T}/><rect x="-14" y="-12" width="28" height="7" rx="3" fill="#8a7a5a" ${T}/>`,
  off: () => `<circle r="22" fill="url(#wood)" ${S}/><circle r="13" fill="none" ${T}/><circle r="6" fill="url(#steel)" ${T}/>`,
  over: ({ p }) => (p.fx > 0 ? smear(8, -70, 92, 20, 138, 30, '#ffd0c8', p.fx) : ''),
}, { a1: -20, a2: 42, w: -56, b1: 36, b2: 56 }, { walk: { step: 13, lift: 8, bob: 3, swing: 16, torso: 3 } });

/* ── 바위 골렘: 묵직한 걸음 ── */
export const golem = make({
  dims: { hip: 36, sh: 92, head: 110, foot: 24, legW: 30, armW: 26, L1: 30, L2: 28, near: -44, far: 42, shadow: 66, hand: 21 }, headX: 6, boots: '#6f768c', leg: '#8a92a8', legDark: '#666e84', sleeve: '#9ba4ba', sleeveDark: '#6f778e', glove: 'url(#rock)',
  torso: ({ p }) => `<path d="M-50-104L-22-126H28L56-100 52-46 24-24H-26L-50-48z" fill="url(#rock)" ${S}/><path d="M28-124l26 24-4 54-24 20q18-46 2-98z" fill="#565e76" opacity=".6"/><path d="M-40-92l16-8M-44-60l14 12M30-114l-8 18 12 10" fill="none" ${T}/>
    <circle cx="4" cy="-58" r="${f(14 + p.fx * 5)}" fill="#ff9a2e" ${S}/><circle cx="4" cy="-58" r="${f(7 + p.fx * 4)}" fill="#fff2a0"/><path d="M-46-108q14-22 34-18 14-12 34 0-6 16-24 14-24 14-44 4z" fill="#6fae52" ${S}/>`,
  head: ({ p }) => { const h = p.eyes === 'hurt' || p.eyes === 'x'; return `<path d="M-28-18L-14-34H22L38-16 34 18 16 28H-16L-28 14z" fill="url(#rock)" ${S}/>${h ? `<path d="M-6-6l12 8M22-6l12 8" stroke="#ffb62e" stroke-width="6" stroke-linecap="round"/>` : `<rect x="-6" y="-9" width="16" height="12" rx="3" fill="${INK}"/><rect x="18" y="-9" width="15" height="12" rx="3" fill="${INK}"/><rect x="-2" y="-6" width="10" height="7" rx="2" fill="#ffc23c"/><rect x="21" y="-6" width="9" height="7" rx="2" fill="#ffc23c"/>`}<path d="M2 14l8-4 8 4 8-4" fill="none" ${S}/><path d="M-12-34q8-16 16-6 10-8 14 6z" fill="#8fd06a" ${T}/>`; },
  over: ({ p }) => (p.fx > 0 ? `<path d="M50-6l14-22 6 18 18-10-6 16zM40-4q30-14 62 0z" fill="#d8c8a8" ${T} opacity="${f(p.fx)}"/>` : ''),
}, { a1: 8, a2: 14, w: 0, b1: 8, b2: 16 }, { walk: { step: 12, lift: 12, bob: 7, swing: 14, torso: 3 } });

/* ── 보스: 마왕 바르가스 (프레임 384) ── */
const demonWing = (sgn, c) => ({ p }) => `<g transform="translate(${sgn * 16} -84) rotate(${f(-sgn * p.sway * 1.1)}) scale(${sgn} 1)"><path d="M0 8Q16-52 72-66 64-46 74-28 88-26 88-8 72-8 68 8 72 20 64 30 52 22 42 32 34 44 16 42z" fill="${c}" ${S}/><path d="M6 10Q34-28 66-54M8 18q34-18 70-16M10 26q28-6 48 0" fill="none" stroke="#2a0c20" stroke-width="4" stroke-linecap="round"/></g>`;
export const demonlord = make({
  dims: { scale: 1.42, hip: 40, sh: 84, head: 126, foot: 18, legW: 21, armW: 18, L1: 23, L2: 21, near: -28, far: 28, shadow: 56, hand: 12 }, boots: '#33203c', leg: '#54406e', legDark: '#3e2f55', sleeve: '#ee5862', sleeveDark: '#b0344a', glove: '#4b3a6a',
  back: (c) => demonWing(1, '#3a142c')(c) + demonWing(-1, '#5a1f40')(c) + `<path d="M-24-88Q${f(-46 - c.p.sway)}-50 ${f(-48 - c.p.sway)}-6l14 4 10-10 12 10 12-10 14 8 14-8 4-76z" fill="#6a1a34" ${S}/>`,
  torso: ({ p }) => `<path d="M-34-94Q0-104 34-94l2 44Q0-26-36-46z" fill="url(#night)" ${S}/><path d="M-18-88L0-60 20-88" fill="none" stroke="#ffc247" stroke-width="6"/><circle cx="1" cy="-62" r="9" fill="${p.fx > 0 ? '#fff2a0' : '#ff4d5e'}" ${S}/><path d="M-36-48Q0-34 36-50l2 12Q0-20-37-34z" fill="url(#gold)" ${S}/><path d="M-46-98q-6 22 6 28 20-4 22-28-14-10-28 0zM46-98q6 22-6 28-20-4-22-28 14-10 28 0z" fill="#4b3a6a" ${S}/><path d="M-44-100l-8-16 18 8zM44-100l8-16-18 8z" fill="#f4e6c8" ${T}/>`,
  head: ({ p }) => `<path d="M-30-26Q-70-22-74-70q20 24 52 22zM32-34q36-4 40-48-18 22-48 24z" fill="#f4e6c8" ${S}/><path d="M-44 0Q-46-46 2-48q50 2 48 46Q46 38 6 40-42 36-44 0z" fill="url(#demon)" ${S}/><path d="M-24-40l4-28 16 14L8-76l12 22 16-14 2 28Q8-54-24-40z" fill="url(#gold)" ${S}/><circle cx="8" cy="-54" r="5" fill="#7de3ff" ${T}/>
    ${p.eyes === 'hurt' || p.eyes === 'x' ? `<path d="M-6 0l14 6-14 6M44 0l-14 6 14 6" fill="none" ${S}/>` : `<path d="M-12-10l26 10q-4 13-14 11-11-3-12-21zM48-12L26 0q4 13 12 10 9-3 10-22z" fill="#fff36a" ${S}/><circle cx="6" cy="3" r="4" fill="${INK}"/><circle cx="35" cy="2" r="4" fill="${INK}"/>`}
    <path d="M-4 ${p.fx > 0 || p.eyes === 'angry' ? '19q22 10 42 0 0 20-20 20T-4 19z' : '20q22 9 42 0-4 13-20 13T-4 20z'}" fill="#4a0f24" ${T}/><path d="M2 22l5 10 5-8zM24 24l5 9 5-11z" fill="#fff"/>`,
  weapon: () => `<path d="M0 34V-66" stroke="${INK}" stroke-width="15" stroke-linecap="round"/><path d="M0 34V-66" stroke="#6b4a6e" stroke-width="7" stroke-linecap="round"/><path d="M4-72Q46-92 50-46 40-22 4-34 14-54 4-72zM-4-72Q-34-84-40-54-34-32-4-38-12-54-4-72z" fill="url(#shadowsteel)" ${S}/><path d="M0-92l8 20H-8z" fill="url(#shadowsteel)" ${S}/><circle cy="-54" r="8" fill="#ff4d5e" ${T}/>`,
  over: ({ p }) => (p.fx > 0 ? smear(8, -76, 108, 0, 138, 52, '#ff5a3c', p.fx) + smear(8, -76, 96, 25, 134, 26, '#ffd84a', p.fx) : ''),
}, { a1: -40, a2: 36, w: -42, b1: 24, b2: 40 }, { walk: { step: 14, lift: 9, bob: 6, swing: 14, torso: 3 }, swing: [-40, 100] });

export const MONSTER_SHEETS = { slime, bat, goblin, skeleton, golem, demonlord };
export { star };
