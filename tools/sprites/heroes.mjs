import { INK, S, T, bangs, biped, byFrame, face, f, limb, motes, sample, smear, star } from './rig.mjs';

const cape = (c, dark, len = 0) => ({ p }) => `<path d="M-20-86Q${-44 - p.sway} -50 ${-46 - p.sway * 1.6} ${-10 + len}q14 8 26 0 12 8 26 0 10 5 18-1L20-86z" fill="${c}" ${S}/><path d="M-10-80Q${-22 - p.sway} -46 ${-22 - p.sway * 1.4} ${-9 + len}" fill="none" stroke="${dark}" stroke-width="5" stroke-linecap="round"/>`;
/** 몸통: 옷 + 벨트 + 음영 */
const tunic = (c, dark, belt, buckle = '#ffe08a', extra = '', hem = 8) => () => `<path d="M-22-88Q0-96 22-88L27-${42 - hem}Q0-${26 - hem} -27-${42 - hem}z" fill="${c}" ${S}/><path d="M8-90q8 0 13 3l5 ${46 + hem - 1}q-9 4-17 5z" fill="${dark}"/>${extra}<path d="M-25-55Q0-46 25-55l1 9Q0-37-26-46z" fill="${belt}" ${T}/><rect x="-1" y="-53" width="12" height="11" rx="3" fill="${buckle}" ${T}/>`;

/* ── 공통 동작 ── */
const idle = (o = {}) => sample([[0, { bob: 0, sway: 0, ...o }], [0.5, { bob: 4, head: 2.5, sway: 7, a1: (o.a1 ?? 20) - 5, b1: (o.b1 ?? 25) + 5, w: (o.w ?? 20) + 4 }], [1, { bob: 0, head: 0, sway: 0, ...o }]], 6, true)
  .map((p, i) => ({ ...p, eyes: i === 5 ? 'closed' : 'open' }));
const hit = (o = {}) => [{ ...o, eyes: 'hurt', mouth: 'shout', dx: -7, torso: -15, head: -10, bob: 5, a1: -25, b1: 60, sway: -10 }, { ...o, eyes: 'hurt', mouth: 'flat', dx: -4, torso: -7, head: -4, bob: 2, sway: -4 }];
const leave = (o = {}, color = '#ffe9a0') => byFrame([
  [0, { ...o, eyes: 'hurt', mouth: 'shout', torso: -14, head: -12 }],
  [2, { eyes: 'closed', mouth: 'flat', bob: 17, torso: 13, head: 16, a1: 5, a2: 30, b1: 8, b2: 12, w: 96, fx: 0.15 }],
  [3, { bob: 19, alpha: 0.85, fx: 0.35 }], [5, { alpha: 0, bob: 14, dy: -16, sy: 1.12, sx: 0.85, fx: 1 }],
], 6).map((p) => ({ ...p, over: motes(p.fx, color), fx: 0 }));
const make = (spec, clips) => ({
  frames: Object.fromEntries(Object.entries(clips).map(([k, poses]) => [k, poses.map((p) => biped({ ...spec, over: (c) => (spec.over?.(c) ?? '') + (p.over ?? '') }, p))])),
});

/* ── 1. 견습 기사: 검 휘두르기 ── */
const sword = `<path d="M-6-8v-62l6-13 6 13v62z" fill="url(#steel)" ${S}/><path d="M0-70v58" stroke="#8aa3ba" stroke-width="3"/><rect x="-16" y="-12" width="32" height="8" rx="4" fill="url(#gold)" ${S}/><rect x="-4" y="-5" width="8" height="18" rx="3" fill="#7a4c33" ${T}/>`;
const roundShield = `<path d="M-23-24Q0-20 23-26 27 14 1 30-25 16-23-24z" fill="url(#red)" ${S}/><path d="M1-22Q12-22 22-25 26 13 1 28z" fill="#a82a30"/>${star(0, 1, 12, 'url(#gold)')}`;
const squireRest = { a1: -22, a2: 42, w: -58, b1: 34, b2: 52 };
export const squire = make({
  boots: '#7a4c33', leg: '#e9dcc4', legDark: '#cbbb9e', sleeve: '#5aa9f0', sleeveDark: '#3b7fc6', glove: '#8a5a3a',
  back: cape('#e8533f', '#b5362e'),
  torso: tunic('url(#blue)', '#3a78c0', '#7a4c33', '#ffe08a', `<path d="M-14-90q14 10 30 0l-3 12q-12 7-24 0z" fill="#e8f0f8" ${T}/>`),
  head: (c) => face(c, '#3f8be0') + bangs('url(#brown)', '#e0a56c') + `<path d="M-4-52q-8-16 8-22 0 10 14 16-6 8-14 8z" fill="#a8673a" ${S}/>`,
  weapon: () => sword, off: () => roundShield,
  over: ({ p }) => (p.fx > 0 ? smear(8, -72, 98, 20, 138, 40, '#cfeaff', p.fx) : ''),
}, {
  idle: idle(squireRest),
  attack: byFrame([
    [0, { ...squireRest, eyes: 'angry' }], [3, { a1: -150, a2: -40, w: -62, torso: -16, head: 6, dx: -8, bob: 4, f1: -7, sway: -10, mouth: 'flat' }], [4, { a1: -160, w: -70, torso: -18 }],
    [5, { a1: 88, a2: 4, w: 112, torso: 18, head: -8, dx: 16, bob: 6, f2: 17, f1: -10, sway: 22, mouth: 'shout', fx: 0.95 }],
    [6, { a1: 60, w: 126, fx: 0.4 }], [7, { fx: 0, a1: 52, a2: 14, w: 130, torso: 12, dx: 10 }], [9, { ...squireRest, torso: 0, head: 0, dx: 0, bob: 0, f1: 0, f2: 0, sway: 0, mouth: 'smile' }]], 10),
  hit: hit(squireRest), death: leave(squireRest),
});

/* ── 2. 숲 궁수: 활 당겨 쏘기 ── */
const archRest = { a1: 12, a2: 60, w: 0, b1: 50, b2: 28, ow: 8 };
const bowAndString = ({ p, near, far }) => {
  const [x, y] = far.hand, k = p.draw, bend = 10 + k * 9, a = (p.ow * Math.PI) / 180;
  const R = (u, v) => [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)];
  const top = R(-bend, -46), bot = R(-bend, 46), c1 = R(16, -26), c2 = R(16, 26), m = R(3, 0);
  const nock = k > 0.05 ? near.hand : [(top[0] + bot[0]) / 2, (top[1] + bot[1]) / 2];
  const d = `M${f(top[0])} ${f(top[1])}Q${f(c1[0])} ${f(c1[1])} ${f(m[0])} ${f(m[1])}Q${f(c2[0])} ${f(c2[1])} ${f(bot[0])} ${f(bot[1])}`;
  const tip = [x + 26, y + (y - nock[1]) * 0.35];
  return `<path d="M${f(top[0])} ${f(top[1])}L${f(nock[0])} ${f(nock[1])}L${f(bot[0])} ${f(bot[1])}" fill="none" stroke="#fff6dc" stroke-width="2.5"/>
    <path d="${d}" fill="none" stroke="${INK}" stroke-width="14" stroke-linecap="round"/><path d="${d}" fill="none" stroke="url(#wood)" stroke-width="7" stroke-linecap="round"/>
    ${k > 0.05 ? `<path d="M${f(nock[0])} ${f(nock[1])}L${f(tip[0])} ${f(tip[1])}" stroke="${INK}" stroke-width="7"/><path d="M${f(nock[0])} ${f(nock[1])}L${f(tip[0])} ${f(tip[1])}" stroke="#e8c48a" stroke-width="3"/><path d="M${f(tip[0] - 3)} ${f(tip[1] - 8)}l16 8-16 8z" fill="#eef6fc" ${T}/>` : ''}`;
};
export const archer = make({
  boots: '#8a5a35', leg: '#d8b98a', legDark: '#b8965f', sleeve: '#5cbf6c', sleeveDark: '#3c8f4c', glove: '#a56b3b',
  back: (c) => `<g transform="rotate(-24 -20 -70)"><rect x="-34" y="-100" width="21" height="54" rx="7" fill="url(#wood)" ${S}/>${[-29, -23, -17].map((x, i) => `<path d="M${x}-100v-14" ${T}/><path d="M${x - 4}-112l4-9 4 9v6h-8z" fill="${i % 2 ? '#fff' : '#ff7766'}" ${T}/>`).join('')}</g>` + cape('#3f9c52', '#2a7038', -14)(c),
  torso: tunic('url(#green)', '#3b8f4b', '#8a5a35', '#ffe08a', `<path d="M-20-86L18-50" stroke="#8a5a35" stroke-width="6"/>`),
  head: (c) => `<path d="M-40 0q-20 28-8 58 14-2 18-24z" fill="url(#blond)" ${S}/>` + face(c, '#3fa055') + bangs('url(#blond)', '#fff0b8') +
    `<path d="M-52-14Q-46-64 4-64q50 2 50 46-28-12-52-12t-54 16z" fill="url(#green)" ${S}/><path d="M-56-12Q-24-32 4-32t56 12q1 9-6 9-26-8-50-8t-54 14q-7-1-6-7z" fill="#2f7a40" ${S}/><path d="M-30-46Q${-54 - c.p.sway} -72 ${-62 - c.p.sway} -88q30 4 46 32z" fill="#ff6f61" ${S}/>`,
  mid: bowAndString,
}, {
  idle: idle(archRest),
  attack: byFrame([[0, { ...archRest, eyes: 'angry', mouth: 'flat' }], [2, { b1: 84, b2: 6, a1: 78, a2: 14, ow: 0, draw: 0.1 }],
    [4, { a1: 20, a2: 96, draw: 1, torso: -8, dx: -5, b1: 88, b2: 2, f1: -8, f2: 8, sway: -4 }],
    [5, { a1: -48, a2: 60, draw: 0, torso: 3, dx: 2, sway: 9, eyes: 'open' }], [6, { b1: 80, a1: -60, ow: 10 }], [9, { ...archRest, torso: 0, dx: 0, f1: 0, f2: 0, sway: 0, mouth: 'smile' }]], 10),
  hit: hit(archRest), death: leave(archRest, '#b8f0a0'),
});

/* ── 3. 꼬마 마법사: 지팡이 마법탄 ── */
const mageRest = { a1: -62, a2: 26, w: -7, b1: 18, b2: 40 };
export const apprentice = make({
  boots: '#5b3f8f', leg: '#f3e2ff', legDark: '#d3bce8', sleeve: '#a988f2', sleeveDark: '#7c5cc8', glove: 'url(#skin)',
  back: ({ p }) => `<path d="M-34-132Q${-66 - p.sway}-90 ${-52 - p.sway}-40q20 4 30-12l30-60z" fill="url(#aqua)" ${S}/>`,
  torso: tunic('url(#violet)', '#7350c4', '#ffd35c', '#7de3ff', `<path d="M-8-92l8 14 9-14" fill="#fff" ${T}/>${star(-10, -28, 6, '#ffe58a', '')}${star(12, -34, 5, '#ffe58a', '')}`, 20),
  head: (c) => face(c, '#7a4be0') + bangs('url(#aqua)', '#e4fbff') +
    `<path d="M-36-28Q-26-84 ${-34 - c.p.sway}-100q-6-16 16-10 40 12 52 68z" fill="url(#violet)" ${S}/><path d="M-66-14Q-6-52 72-28 62-10 2-14-50-14-66-14z" fill="#8d68e4" ${S}/><path d="M-37-30q34-18 70-10l3 11q-38-8-76 9z" fill="#ffd35c" ${T}/>${star(4, -36, 10, '#fff3b8')}`,
  weapon: ({ p }) => `<path d="M0 34V-54" stroke="${INK}" stroke-width="14" stroke-linecap="round"/><path d="M0 34V-54" stroke="#b57a48" stroke-width="6" stroke-linecap="round"/><path d="M-14-56q-4-24 14-30 18 6 14 30-6-10-14-10t-14 10z" fill="url(#gold)" ${S}/>
    ${p.fx > 0 ? `<circle cy="-72" r="${f(16 + p.fx * 26)}" fill="#c08bff" opacity=".4"/>` : ''}<circle cy="-72" r="${f(12 + p.fx * 6)}" fill="${p.fx > 0 ? '#e7ccff' : '#6fe3ff'}" ${S}/><circle cx="-4" cy="-76" r="4" fill="#fff"/>`,
}, {
  idle: idle(mageRest),
  attack: byFrame([[0, { ...mageRest, eyes: 'closed', mouth: 'flat' }], [2, { a1: -30, a2: 60, w: -28, torso: -8, bob: 4, fx: 0.4 }], [4, { a1: -36, w: -40, torso: -13, dy: -6, fx: 1, b1: 80, b2: 30, sway: -8, eyes: 'angry' }],
    [5, { a1: 82, a2: 10, w: 62, torso: 13, dx: 8, dy: 0, bob: 5, fx: 0.8, mouth: 'shout', sway: 14, f2: 9 }], [6, { fx: 0.15 }], [7, { a1: 74, w: 50, fx: 0 }], [9, { ...mageRest, torso: 0, dx: 0, bob: 0, sway: 0, f2: 0, eyes: 'open', mouth: 'smile' }]], 10),
  hit: hit(mageRest), death: leave(mageRest, '#d8b4ff'),
});

/* ── 4. 폭탄병: 폭탄 투척 ── */
const bomb = (lit, r = 17) => `<circle cy="-13" r="${r}" fill="url(#iron)" ${S}/><path d="M-10-19q2-8 9-9" fill="none" stroke="#b9b2dc" stroke-width="5" stroke-linecap="round"/><path d="M5-28q0-10 9-12" fill="none" stroke="#e6cfa0" stroke-width="5" stroke-linecap="round"/>${star(15, -41, lit ? 13 : 8, lit ? '#fff2a0' : '#ffb62e', T, 0.42)}`;
const bombRest = { a1: -30, a2: 40, w: -8, b1: 22, b2: 46 };
export const bomber = make({
  dims: { legW: 17, foot: 14 },
  boots: '#5a4636', leg: '#7d6a58', legDark: '#62523f', sleeve: '#f4a050', sleeveDark: '#cc7a2e', glove: '#5a4636',
  back: () => `<rect x="-42" y="-86" width="30" height="42" rx="8" fill="#8a5a3a" ${S}/><path d="M-42-68h26" ${T}/><circle cx="-30" cy="-92" r="11" fill="url(#iron)" ${S}/>`,
  torso: tunic('url(#orange)', '#cf742a', '#5a4a72', '#ffe08a', `<path d="M-16-90v36M15-90v36" stroke="#6b4a2e" stroke-width="7"/>`),
  head: (c) => face(c, '#8a5a2c') + bangs('url(#darkbrown)', '#a47d62') + `<path d="M-52-6Q-52-64 4-64q50 2 50 50-28-14-52-14-28 0-54 22z" fill="url(#wood)" ${S}/><path d="M-50-14q-10 26 4 40 10-4 8-18z" fill="#a56632" ${S}/><path d="M-48-28Q0-50 52-28" stroke="${INK}" stroke-width="12" fill="none"/><path d="M-48-28Q0-50 52-28" stroke="#5a4a72" stroke-width="6" fill="none"/>${[0, 31].map((x) => `<circle cx="${x}" cy="-38" r="14" fill="#8fe0ff" ${S}/><path d="M${x - 7}-41q3-6 8-6" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`).join('')}`,
  weapon: ({ p }) => (p.draw > 0.5 ? '' : bomb(p.fx > 0.3)),
}, {
  idle: idle(bombRest),
  attack: byFrame([[0, { ...bombRest, eyes: 'open', fx: 0.4 }], [3, { a1: -135, a2: -30, w: -20, torso: -20, head: 8, dx: -8, bob: 6, u2: 12, f2: 6, fx: 1, eyes: 'angry', mouth: 'flat' }], [4, { a1: -160, torso: -23, u2: 14 }],
    [5, { a1: 112, a2: 4, w: 60, torso: 20, head: -6, dx: 12, bob: 7, u2: 0, f2: 18, f1: -10, draw: 1, mouth: 'shout', fx: 0 }], [6, { a1: 62, torso: 24 }], [8, { a1: 24, a2: 30, torso: 4, dx: 3, f2: 5 }],
    [9, { ...bombRest, draw: 0, torso: 0, head: 0, dx: 0, bob: 0, f1: 0, f2: 0, mouth: 'smile' }]], 10),
  hit: hit(bombRest), death: leave(bombRest, '#ffc980'),
});

/* ── 5. 성기사: 방패를 세우고 신성 마법 ── */
const palRest = { a1: -26, a2: 44, w: -52, b1: 42, b2: 50 };
export const paladin = make({
  dims: { legW: 18, armW: 15, foot: 14, hand: 10 },
  boots: '#aebfd2', leg: '#dfe8f2', legDark: '#b4c4d6', sleeve: '#eef3f9', sleeveDark: '#b7c6d8', glove: '#f2b93b',
  back: cape('#3c6fd0', '#2a4f9c', 2),
  torso: tunic('url(#plate)', '#aebfd4', '#f2b93b', '#fff3b8', `<path d="M-1-88v32M-13-74h25" stroke="#f2b93b" stroke-width="7" stroke-linecap="round"/><path d="M-30-90q-5 16 4 22 14-4 14-22zM30-90q5 16-4 22-14-4-14-22z" fill="url(#gold)" ${S}/>`),
  head: (c) => face(c, '#3d6fd0') + bangs('url(#blond)', '#fff3c8') + `<path d="M-50 14Q-58-66 4-66q56 4 50 62l-9 4Q42-20 28-26L0-20l-26-4q-10 6-12 38z" fill="url(#plate)" ${S}/><path d="M4-68q-4 24-9 47h20q-7-23-11-47z" fill="url(#gold)" ${T}/><path d="M-40-30Q-76-32-88-62-74-58-68-60-82-72-80-86-62-74-56-74-60-84-54-92-36-76-34-52z" fill="#fff" ${S}/><path d="M-46-44q-14-4-24-16M-44-56q-8-6-14-16" fill="none" stroke="#b9c9dc" stroke-width="4" stroke-linecap="round"/><path d="M44-46Q64-52 68-80 54-72 50-72 50-84 44-88 32-76 32-60z" fill="#fff" ${S}/>`,
  weapon: ({ p }) => `<path d="M0 26V-46" stroke="${INK}" stroke-width="14" stroke-linecap="round"/><path d="M0 26V-46" stroke="#b57a48" stroke-width="6" stroke-linecap="round"/>${p.fx > 0 ? `<circle cy="-54" r="${f(30 + p.fx * 20)}" fill="#ffe98a" opacity="${f(p.fx * 0.55)}"/>` : ''}<rect x="-27" y="-72" width="54" height="33" rx="7" fill="url(#plate)" ${S}/><path d="M-15-71h9v31h-9zM7-71h9v31H7z" fill="#f2b93b"/>`,
  off: ({ p }) => `${p.draw > 0 ? `<ellipse rx="44" ry="50" fill="#fff2a8" opacity="${f(p.draw * 0.5)}"/>` : ''}<path d="M-26-34Q0-28 28-36 34 14 2 38-30 20-26-34z" fill="url(#royal)" ${S}/><path d="M2-31Q16-30 27-34 32 13 2 35z" fill="#2f58ac"/><path d="M1-20v38M-14-4h30" stroke="#ffe08a" stroke-width="9" stroke-linecap="round"/>`,
}, {
  idle: idle(palRest),
  attack: byFrame([[0, { ...palRest, eyes: 'angry', mouth: 'flat' }], [2, { b1: 74, b2: 16, draw: 0.7, torso: 5, bob: 6, f2: 8 }], [4, { a1: 158, a2: 14, w: 8, b1: 78, torso: -7, bob: 0, dy: -5, fx: 1, draw: 1, eyes: 'closed', sway: -5 }],
    [5, { a1: 74, a2: 10, w: 92, torso: 11, dy: 0, bob: 7, fx: 0.9, draw: 1, eyes: 'angry', mouth: 'shout', sway: 15 }], [7, { fx: 0, draw: 0.3, a1: 60, w: 84 }], [9, { ...palRest, draw: 0, torso: 0, bob: 0, f2: 0, sway: 0, eyes: 'open', mouth: 'smile' }]], 10),
  hit: hit(palRest), death: leave(palRest, '#fff0a0'),
});

/* ── 6. 그림자 암살자: 쌍단검 2연격 (타격 프레임 3, 6) ── */
const dagger = `<path d="M-6-6q-6-32 6-48 10 18 5 48z" fill="url(#shadowsteel)" ${S}/><rect x="-11" y="-9" width="22" height="7" rx="3" fill="#c44b8c" ${T}/><rect x="-4" y="-3" width="8" height="14" rx="3" fill="#352f50" ${T}/>`;
const assRest = { a1: 2, a2: 62, w: 62, b1: 40, b2: 60, ow: 64, bob: 6, torso: 7 };
export const assassin = make({
  boots: '#2f2a45', leg: '#4a4468', legDark: '#353050', sleeve: '#5b5480', sleeveDark: '#3c3658', glove: '#c44b8c',
  back: ({ p }) => cape('#4d2f70', '#36204f', -8)({ p }) + `<path d="M-16-92q${-30 - p.sway}-6 ${-52 - p.sway * 1.5} ${8 - p.sway}q10 2 8 12 26-2 48-10z" fill="#c44b8c" ${S}/>`,
  torso: tunic('url(#night)', '#2f2a48', '#c44b8c', '#e6d4ff', `<path d="M-18-86l36 32M18-86l-36 32" stroke="#7d6ab0" stroke-width="4"/>`),
  head: (c) => face(c, '#d050f0', { mask: true }) + `<path d="M-42 14Q4 28 47 12 46 40 6 42-36 42-42 14z" fill="#5b4a86" ${S}/>` + bangs('url(#silver)', '#fff') + `<path d="M-50 22Q-66-62 4-64q60 2 50 66l-8 4Q46-28 24-36-2-44-24-34-42-22-38 24z" fill="url(#night)" ${S}/><path d="M-40-42l-14-30q26 0 36 14zM34-46l20-28q-28-4-38 14z" fill="#4a4468" ${S}/>`,
  weapon: () => dagger, offBehind: () => dagger,
  over: ({ p }) => (p.fx > 0 ? smear(10, -66, 88, 25, 140, 30, '#e6a8ff', p.fx) : '') + (p.draw > 0 ? smear(14, -62, 92, 60, 165, 28, '#b48cff', p.draw) : ''),
}, {
  idle: idle(assRest),
  attack: byFrame([[0, { ...assRest, eyes: 'angry' }], [2, { a1: -120, a2: -30, w: -30, torso: -10, dx: -8, bob: 9, sway: -8 }], [3, { a1: 92, a2: 6, w: 100, torso: 20, dx: 12, f2: 18, f1: -14, fx: 0.95, sway: 24 }], [4, { fx: 0.25, b1: 140, b2: 30, ow: 10, a1: 40 }],
    [5, { fx: 0, b1: 158, torso: 2, dx: 14 }], [6, { b1: 70, b2: 0, ow: 118, torso: 24, dx: 14, draw: 0.95, a1: -30, sway: 24 }], [7, { draw: 0.2 }], [8, { draw: 0, torso: 14, dx: 9 }], [9, { ...assRest, dx: 0, f1: 0, f2: 0, sway: 0, eyes: 'open' }]], 10),
  hit: hit(assRest), death: leave(assRest, '#c48cff'),
});

/* ── 7. 빙결술사: 얼음 마법 ── */
const flake = (x, y, r, o = 1) => `<g transform="translate(${f(x)} ${f(y)})" opacity="${f(o)}" fill="none" stroke-linecap="round">${[[INK, 8], ['#e6fbff', 4]].map(([c, w]) => `<path d="${[0, 60, 120].map((a) => { const k = (a * Math.PI) / 180; return `M${f(-r * Math.cos(k))} ${f(-r * Math.sin(k))}L${f(r * Math.cos(k))} ${f(r * Math.sin(k))}`; }).join('')}" stroke="${c}" stroke-width="${w}"/>`).join('')}</g>`;
const frostRest = { a1: -62, a2: 26, w: -7, b1: 30, b2: 60 };
export const frostmage = make({
  boots: '#4a6fa8', leg: '#eaf4ff', legDark: '#c4d8ec', sleeve: '#7accf6', sleeveDark: '#4a9cd0', glove: 'url(#skin)',
  back: ({ p }) => `<path d="M-34-134Q${-72 - p.sway}-80 ${-56 - p.sway}-18q22 6 36-10l30-70z" fill="url(#silver)" ${S}/>`,
  torso: tunic('url(#ice)', '#3d98d4', '#fff', '#3a93f0', `<path d="M-26-90Q0-78 26-90l3 14Q0-60-29-76z" fill="#fff" ${S}/>`, 22),
  head: (c) => face(c, '#2f8fe0') + bangs('url(#silver)', '#fff') + `<path d="M-46-26l-6-36 24 15 10-38 22 28 24-28 8 38 22-14-6 36Q4-46-46-26z" fill="url(#ice)" ${S}/><path d="M4-62l8 12-8 12-8-12z" fill="#2f7fe8" ${T}/>`,
  weapon: ({ p }) => `<path d="M0 34V-50" stroke="${INK}" stroke-width="14" stroke-linecap="round"/><path d="M0 34V-50" stroke="#b9e2fb" stroke-width="6" stroke-linecap="round"/>${p.fx > 0 ? `<circle cy="-70" r="${f(22 + p.fx * 26)}" fill="#a8f0ff" opacity=".45"/>` : ''}<path d="M0-98l17 26L0-46l-17-26z" fill="url(#ice)" ${S}/><path d="M0-98l17 26H0z" fill="#e8fcff"/><path d="M-20-58l-9-12M20-58l9-12" ${S}/>`,
  front: ({ p, far }) => (p.draw > 0 ? [0, 1, 2, 3].map((i) => { const a = i * 1.57 + p.draw * 2; return flake(far.hand[0] + Math.cos(a) * 32 * p.draw, far.hand[1] - 8 + Math.sin(a) * 24 * p.draw, 8, p.draw); }).join('') : ''),
}, {
  idle: idle(frostRest),
  attack: byFrame([[0, { ...frostRest, eyes: 'closed', mouth: 'flat' }], [2, { a1: 100, a2: 40, w: -8, b1: 70, b2: 40, dy: -5, draw: 0.6, fx: 0.4 }], [4, { a1: 140, a2: 20, w: -14, b1: 40, b2: 90, torso: -9, dy: -10, draw: 1, fx: 1, sway: -8 }],
    [5, { a1: 76, a2: 12, w: 48, b1: 96, b2: 0, torso: 10, dx: 7, dy: 0, bob: 4, draw: 0.5, fx: 0.9, eyes: 'angry', mouth: 'shout', sway: 16 }], [7, { fx: 0, draw: 0, b1: 88 }], [9, { ...frostRest, torso: 0, dx: 0, bob: 0, sway: 0, eyes: 'open', mouth: 'smile' }]], 10),
  hit: hit(frostRest), death: leave(frostRest, '#a8ecff'),
});

/* ── 8. 용기사: 화염 대검 ── */
const flames = (k) => k <= 0 ? '' : `<path d="M-15-14Q${f(-34 - k * 6)}-50 ${f(-14 - k * 4)}-72 -18-92 ${f(2 - k * 8)} ${f(-112 - k * 12)} 8-98 14-92 ${f(24 + k * 6)}-84 18-66 ${f(36 + k * 4)}-44 15-14z" fill="#ff5a1f" opacity="${f(0.55 + k * 0.4)}"/><path d="M-9-16Q-20-50-6-68 -8-84 2-98 6-84 12-76 20-50 9-16z" fill="#ffc83a" opacity="${f(0.5 + k * 0.45)}"/>`;
const wing = (sgn, c, d) => ({ p }) => { const u = p.sway; return `<g transform="translate(${sgn * 12} -78) rotate(${f(sgn * -u * 0.9)}) scale(${sgn} 1)"><path d="M0 8Q22-52 82-58q-10 18-6 34 10 3 12 16-15 0-18 13 3 9 0 18-12-6-22 2-6 12-20 13-16-8-28-14z" fill="${c}" ${S}/><path d="M4 8Q34-32 74-50M8 14q30-20 64-20M10 20q24-6 46 0" fill="none" stroke="${d}" stroke-width="4" stroke-linecap="round"/></g>`; };
const dragRest = { a1: -24, a2: 40, w: -56, b1: 30, b2: 46 };
export const dragonknight = make({
  dims: { legW: 18, armW: 15, foot: 14, hand: 10 },
  boots: '#c23a4a', leg: '#f4c04a', legDark: '#cf9428', sleeve: '#ffd35c', sleeveDark: '#d89a2c', glove: '#c23a4a',
  back: (c) => wing(1, '#a82c44', '#7a1c34')(c) + wing(-1, 'url(#red)', '#8d2440')(c),
  torso: tunic('url(#gold)', '#d8962a', '#c23a4a', '#fff3b8', `<path d="M0-86l9 13-9 13-9-13z" fill="#ff4d5e" ${T}/><path d="M-32-92q-5 18 5 24 14-4 15-24zM32-92q5 18-5 24-14-4-15-24z" fill="url(#red)" ${S}/>`),
  head: (c) => face(c, '#e09010') + bangs('#fff1cf', '#fff') + `<path d="M-50 14Q-58-66 4-66q56 4 50 60l-10 5Q42-22 26-28L4-18l-24-8q-14 6-18 40z" fill="url(#gold)" ${S}/><path d="M-30-52Q-66-54-66-92q20 22 48 24zM30-58q32-6 34-40-18 20-44 24z" fill="#fff3dc" ${S}/><path d="M6-62l12 18-12 18-12-18z" fill="#ff4d5e" ${S}/><path d="M2-48l4-6" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`,
  weapon: ({ p }) => `${flames(p.fx)}<path d="M-11-10v-66L0-94l11 18v66z" fill="#fff4d6" ${S}/><path d="M0-86v74h9v-62z" fill="#ffc35c"/><path d="M0-72v52" stroke="#ff4d2e" stroke-width="5" stroke-linecap="round"/><path d="M-25-16Q0-4 25-16v12Q0 8-25-4z" fill="#c23a4a" ${S}/><rect x="-5" y="0" width="10" height="20" rx="4" fill="#7a2a3a" ${T}/>`,
  over: ({ p }) => (p.draw > 0 ? smear(8, -76, 116, -10, 135, 62, '#ff7a24', p.draw) + smear(8, -76, 104, 20, 132, 34, '#ffd84a', p.draw) : ''),
}, {
  idle: idle({ ...dragRest, fx: 0.25 }),
  attack: byFrame([[0, { ...dragRest, eyes: 'angry', mouth: 'flat', fx: 0.4 }], [3, { a1: 190, a2: 20, w: -30, b1: 170, b2: 20, torso: -14, dy: -14, bob: 0, fx: 1, sway: -26, u1: 6, u2: 10 }], [4, { w: -44, torso: -18, dy: -18 }],
    [5, { a1: 70, a2: 8, w: 104, b1: 78, b2: 0, torso: 22, dx: 14, dy: 0, bob: 9, u1: 0, u2: 0, f2: 18, f1: -14, draw: 0.95, sway: 24, mouth: 'shout' }], [6, { draw: 0.45, fx: 0.8 }], [7, { draw: 0, fx: 0.5 }],
    [9, { ...dragRest, torso: 0, dx: 0, bob: 0, f1: 0, f2: 0, sway: 0, fx: 0.25, eyes: 'open', mouth: 'smile' }]], 10),
  hit: hit(dragRest), death: leave(dragRest, '#ffb060'),
});

export const HERO_SHEETS = { squire, archer, apprentice, bomber, paladin, assassin, frostmage, dragonknight };
export { limb };
