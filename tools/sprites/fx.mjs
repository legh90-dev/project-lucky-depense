import { INK, S, T, f, star } from './rig.mjs';

/** 이펙트 시트: 192px 칸, 한 줄에 최대 8장. 줄 순서는 src/config/animations.ts 의 FX 와 같아야 한다. */
export const FX_CELL = 192;
const N = (n, fn) => Array.from({ length: n }, (_, i) => fn(i / (n - 1), i));
const polar = (a, r) => `${f(Math.cos(a) * r)} ${f(Math.sin(a) * r)}`;
const fade = (t, from = 0.55) => f(t < from ? 1 : Math.max(0, 1 - (t - from) / (1 - from) * 0.85));

const spikes = (n, r0, r1, color, rot = 0, w = 0.16) => Array.from({ length: n }, (_, i) => {
  const a = rot + (i / n) * Math.PI * 2, R = r1 * (i % 2 ? 0.7 : 1);
  return `<path d="M${polar(a - w, r0)}L${polar(a, R)}L${polar(a + w, r0)}z" fill="${color}"/>`;
}).join('');
const blob = (t, r, n, colors, seed) => Array.from({ length: n }, (_, i) => {
  const a = i * 2.4 + seed, d = r * (0.25 + 0.6 * ((i * 7 + seed) % 5) / 5) * (0.5 + t * 0.6), q = r * (0.5 - (i % 3) * 0.08) * (1.05 - t * 0.55);
  return [f(Math.cos(a) * d), f(Math.sin(a) * d - t * 10), f(q), colors[i % colors.length]];
});
const cloud = (list, o) => `<g opacity="${o}">${list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r + 4}" fill="${INK}"/>`).join('')}${list.map(([x, y, r, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('')}</g>`;

/* 0: 검격 */
const slash = N(5, (t, i) => { const w = [16, 26, 20, 11, 4][i], l = [44, 80, 88, 90, 92][i]; return `<g transform="rotate(-34)" opacity="${fade(t, 0.5)}"><path d="M${-l} 8Q0 ${-w * 1.9} ${l} 0Q0 ${w * 0.4} ${-l} 8z" fill="${INK}"/><path d="M${-l * 0.93} 6Q0 ${-w * 1.55} ${l * 0.93} 0Q0 ${w * 0.1} ${-l * 0.93} 6z" fill="#bfe4ff"/><path d="M${-l * 0.8} 3Q0 ${-w * 1.2} ${l * 0.85} 0Q0 ${-w * 0.35} ${-l * 0.8} 3z" fill="#fff"/></g>${i < 3 ? spikes(8, 8, 30 + i * 18, '#fff3b0', 0.3) : ''}`; });
/* 1: 폭탄 폭발 */
const explosion = N(8, (t, i) => i === 0 ? `<circle r="34" fill="#fff"/>${spikes(10, 20, 66, '#fff2a0')}` : i < 4
  ? cloud(blob(t, 78, 9, ['#ff7a24', '#ffb02e', '#ff5a1f'], 1), 1) + `<circle r="${46 - i * 9}" fill="#fff2a0"/>` + spikes(12, 40, 60 + i * 11, '#ffd84a', i * 0.2, 0.1)
  : cloud(blob(t, 84, 9, i < 6 ? ['#6b5a72', '#8d7a90', '#ff8a34'] : ['#8d8298', '#aaa0b4', '#c4bccb'], 1), fade(t, 0.55)));
/* 2: 마법 폭발 */
const magic = N(7, (t, i) => `<g opacity="${fade(t, 0.45)}"><circle r="${f(18 + t * 68)}" fill="none" stroke="#a45cff" stroke-width="${f(17 - t * 14)}"/><circle r="${f(14 + t * 58)}" fill="none" stroke="#f0d4ff" stroke-width="${f(6 - t * 4)}"/>${i < 4 ? `<circle r="${34 - i * 7}" fill="#f6e6ff"/>${spikes(8, 14, 46 + i * 12, '#d9a8ff', i * 0.25, 0.14)}` : ''}${[0, 1, 2, 3, 4, 5].map((k) => { const a = k * 1.05 + t; return star(Math.cos(a) * (24 + t * 58), Math.sin(a) * (24 + t * 58), 13 - t * 6, k % 2 ? '#fff' : '#c78cff', T, 0.4); }).join('')}</g>`);
/* 3: 얼음 결정이 솟았다가 깨진다 */
const crystal = (x, y, a, l, w) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})"><path d="M${-w} 0L${-w * 0.8} ${-l * 0.68} 0 ${-l} ${w} ${-l * 0.6} ${w} 0z" fill="url(#ice)" ${S}/><path d="M0 ${-l}L${w} ${-l * 0.6} ${w} 0H${w * 0.2}z" fill="#3a9cdc" opacity=".5"/><path d="M${-w * 0.45} ${-l * 0.6}V${-l * 0.15}" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g>`;
const ICE = [[-46, 34, -34, 62, 11], [42, 34, 32, 66, 11], [-24, 42, -14, 92, 14], [24, 44, 13, 84, 13], [0, 50, 0, 116, 17]];
const ice = N(8, (t, i) => i < 5 ? `<ellipse cy="46" rx="${f(40 + t * 80)}" ry="${f(12 + t * 18)}" fill="#c8f4ff" opacity=".6"/>${ICE.map(([x, y, a, l, w]) => crystal(x, y, a, l * [0.35, 0.8, 1.08, 1, 1][i], w)).join('')}${i > 0 && i < 4 ? spikes(8, 10, 74 + i * 5, '#ffffff', 0.4, 0.05) : ''}`
  : `<g opacity="${[0.95, 0.65, 0.3][i - 5]}">${[...Array(11)].map((_, k) => { const a = k * 0.571, d = 26 + (i - 4) * 19 + (k % 3) * 6; return `<g transform="translate(${f(Math.cos(a) * d)} ${f(Math.sin(a) * d * 0.8)}) rotate(${k * 47 + i * 20})"><path d="M0-14L8 5-6 9z" fill="${k % 2 ? '#e8fcff' : '#7fd4f6'}" ${T}/></g>`; }).join('')}</g>`);
/* 4: 신성한 빛기둥 (바닥 기준 y=+70) */
const holy = N(7, (t, i) => { const w = [10, 34, 44, 38, 26, 14, 5][i], o = fade(t, 0.5); return `<g opacity="${o}"><ellipse cy="70" rx="${f(26 + t * 60)}" ry="${f(8 + t * 14)}" fill="none" stroke="#ffd84a" stroke-width="7"/><path d="M${-w * 0.7}-96H${w * 0.7}L${w} 72H${-w}z" fill="#ffe27a" opacity=".75"/><path d="M${-w * 0.35}-96H${w * 0.35}L${w * 0.5} 74H${-w * 0.5}z" fill="#fffbe0"/>${i > 0 && i < 6 ? `<path d="M0 ${-6 - i * 4}V44M-20 ${10 - i * 2}H20" stroke="#fff" stroke-width="12" stroke-linecap="round"/><path d="M0 ${-6 - i * 4}V44M-20 ${10 - i * 2}H20" stroke="#ffb62e" stroke-width="5" stroke-linecap="round"/>` : ''}${[0, 1, 2, 3, 4, 5].map((k) => star(Math.sin(k * 2.1) * 62, 58 - ((k * 23) % 60) - t * 70, 9, '#fff6c0', '', 0.35)).join('')}</g>`; });
/* 5: 용의 화염: 위로 치솟는 불길 */
const LICK = [[-66, 40, 0.62], [-44, 26, 1.02], [-20, 34, 0.84], [2, 22, 1.3], [26, 34, 0.92], [46, 26, 1.08], [68, 42, 0.58]];
const lick = (x, y, h, w, bend, c) => `<path d="M${f(x - w)} ${f(y)}Q${f(x - w * 1.15)} ${f(y - h * 0.45)} ${f(x - w * 0.1 + bend * 0.4)} ${f(y - h * 0.62)}Q${f(x + bend * 0.2)} ${f(y - h * 0.82)} ${f(x + bend)} ${f(y - h)}Q${f(x + w * 0.7 + bend)} ${f(y - h * 0.6)} ${f(x + w)} ${f(y - h * 0.34)}Q${f(x + w * 1.1)} ${f(y - 4)} ${f(x + w * 0.6)} ${f(y + 8)}Q${f(x)} ${f(y + 16)} ${f(x - w)} ${f(y)}z" fill="${c}"/>`;
const fire = N(8, (t, i) => {
  const grow = [0.45, 0.85, 1.05, 1.1, 1, 0.85, 0.62, 0.4][i], o = [1, 1, 1, 1, 0.95, 0.85, 0.65, 0.35][i], lift = Math.max(0, t - 0.5) * 34;
  const layer = (q, c, dy) => LICK.map(([x, y, h], k) => lick(x * (0.6 + grow * 0.4) * (0.55 + q * 0.45), y + dy - lift, 84 * h * grow * q * (1 + ((i + k) % 3) * 0.09), 23 * q * (0.7 + grow * 0.3), ((i + k) % 2 ? 9 : -9) * q, c)).join('');
  const embers = [0, 1, 2, 3, 4, 5, 6].map((k) => `<circle cx="${f(Math.sin(k * 2.3) * 78)}" cy="${f(24 - ((k * 31) % 50) - t * 66)}" r="${f(6 * (1 - t * 0.7))}" fill="${k % 2 ? '#ffd84a' : '#ff8a2a'}"/>`).join('');
  return `<g opacity="${o}"><ellipse cy="44" rx="${f(88 * Math.min(1, grow + 0.1))}" ry="${f(24 * Math.min(1, grow + 0.1))}" fill="#7a1a16" opacity=".55"/>${layer(1, '#c4231f', 0)}${layer(0.8, '#ff6a1f', 4)}${i < 7 ? layer(0.56, '#ffb62e', 8) : ''}${i < 5 ? layer(0.32, '#fff2a8', 10) : ''}${embers}</g>`;
});
/* 6: 일반 타격 5장 + 치명타 3장은 다음 줄 */
const spark = N(5, (t, i) => `<g opacity="${fade(t, 0.5)}">${spikes(8, 24 - i * 3, [42, 66, 72, 74, 74][i], INK, 0.2, 0.36 - t * 0.12)}${spikes(8, 20 - i * 3, [34, 57, 63, 66, 66][i], '#ffd84a', 0.2, 0.3 - t * 0.12)}<circle r="${f(17 * (1 - t))}" fill="#fff"/></g>`);
/* 7: 치명타 */
const crit = N(6, (t, i) => `<g opacity="${fade(t, 0.6)}" transform="rotate(${i * 5})">${spikes(14, 44 - i * 3, [54, 88, 93, 92, 90, 88][i], INK, 0, 0.2 - t * 0.09)}${spikes(14, 39 - i * 3, [46, 78, 84, 83, 81, 78][i], '#ff3f3f', 0, 0.16 - t * 0.08)}${spikes(14, 30 - i * 3, [36, 58, 62, 60, 56, 50][i], '#ffd84a', 0.1, 0.16 - t * 0.08)}<circle r="${f(28 * (1 - t))}" fill="#fff"/></g>`);
/* 8: 투사체 (오른쪽을 향함) */
const trail = (c, l, w) => `<path d="M${-l} 0Q-20 ${-w} 6 ${-w}V${w}Q-20 ${w} ${-l} 0z" fill="${c}" opacity=".5"/>`;
const fireball = (k) => `<path d="M-82 ${k * 6}Q-44-34 6-32A32 32 0 0 1 6 32Q-40 30-60 ${20 - k * 12}Q-52 4-82 ${k * 6}z" fill="#e8401f" ${S}/><path d="M-54 ${-k * 5}Q-30-22 8-22A22 22 0 0 1 8 22Q-24 20-54 ${-k * 5}z" fill="#ff9a2a"/><circle cx="10" r="14" fill="#fff2b0"/>`;
const projectiles = [
  `${trail('#fff', 86, 5)}<path d="M-46 0H30" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><path d="M-46 0H30" stroke="#e0b070" stroke-width="5" stroke-linecap="round"/><path d="M24-14L56 0 24 14l6-14z" fill="url(#steel)" ${S}/><path d="M-58-12l16 0 9 12-9 12h-16l9-12z" fill="#ff7766" ${S}/>`,
  `${trail('#c88cff', 84, 10)}<path d="M-26 0Q-4-15 40 0-4 15-26 0z" fill="url(#shadowsteel)" ${S}/><path d="M-28-12v24" stroke="#c44b8c" stroke-width="8" stroke-linecap="round"/>`,
  `<circle r="25" fill="url(#iron)" ${S}/><path d="M-14-6q2-12 13-14" fill="none" stroke="#b9b2dc" stroke-width="7" stroke-linecap="round"/><path d="M12-24q2-16 14-18" fill="none" stroke="#e6cfa0" stroke-width="6" stroke-linecap="round"/>${star(28, -43, 17, '#ffd84a', T, 0.42)}`,
  `${trail('#b06cff', 92, 22)}<circle r="28" fill="#b06cff" opacity=".55"/><circle r="20" fill="#d6a8ff" ${S}/><circle cx="5" cy="-4" r="9" fill="#fff"/>${star(-34, -14, 8, '#fff', '')}${star(-52, 12, 6, '#ffe0ff', '')}`,
  `${trail('#a0ecff', 90, 16)}<path d="M-30-13L10-19 50 0 10 19-30 13-18 0z" fill="url(#ice)" ${S}/><path d="M-12-6L12-9 36-2" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M-50-14l9 7M-60 10l12-4" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`,
  fireball(1), fireball(-1),
  `<path d="M-6-62Q52-34 52 0T-6 62Q22 32 20 0T-6-62z" fill="#3f86d8" ${S}/><path d="M4-46Q44-24 44 0T4 46Q30 24 29 0T4-46z" fill="#dff2ff"/><path d="M-34-26Q-12-14-12 0T-34 26" fill="none" stroke="#bfe4ff" stroke-width="7" stroke-linecap="round" opacity=".8"/>`,
];
/* 9: 상태·보조: 발밑 얼음, 먼지 5장 */
const aux = [
  `<g transform="translate(0 20)">${crystal(-40, 26, -24, 40, 9)}${crystal(38, 26, 22, 44, 9)}${crystal(-16, 34, -8, 32, 8)}${crystal(16, 34, 10, 30, 8)}</g>`,
  ...N(5, (t) => `<g opacity="${f(0.8 * (1 - t))}">${[0, 1, 2, 3, 4].map((k) => `<circle cx="${f((k - 2) * (14 + t * 18))}" cy="${f(10 - t * 22 * ((k % 2) + 0.5))}" r="${f(9 + t * 12)}" fill="${k % 2 ? '#fff6e0' : '#e8d4ae'}"/>`).join('')}</g>`),
];
/* 10: 회전 베기: 반지름 86 의 고리가 한 바퀴 돈다 (바닥에 눕혀 쓰므로 정원으로 그린다) */
const spin = N(6, (t, i) => {
  const turn = i * 74, o = [0.85, 1, 1, 0.9, 0.55, 0.22][i], arc = (from, span, r, w, c) => {
    const pts = Array.from({ length: 19 }, (_, k) => { const a = ((from + (span * k) / 18) * Math.PI) / 180, q = w * Math.sin((k / 18) * Math.PI * 0.5 + 0.02); return [[Math.cos(a) * r, Math.sin(a) * r], [Math.cos(a) * (r - q), Math.sin(a) * (r - q)]]; });
    return `<path d="M${pts.map(([p]) => p.map(f).join(' ')).join('L')}L${pts.map(([, p]) => p.map(f).join(' ')).reverse().join('L')}z" fill="${c}"/>`;
  };
  return `<g opacity="${o}"><circle r="84" fill="#8fd4ff" opacity=".16"/>${[0, 180].map((k) => arc(turn + k, 165, 86, 44 - i * 4, '#4a9cf0') + arc(turn + k + 20, 145, 83, 28 - i * 3, '#bfe8ff') + arc(turn + k + 60, 105, 80, 13 - i, '#fff')).join('')}</g>`;
});
/* 11: 수호의 방패: 기사를 감싸는 보호막 (반복) */
const shield = N(6, (t, i) => {
  const a = (i / 6) * Math.PI * 2, hex = (x, y, r, o) => `<polygon points="${[0, 1, 2, 3, 4, 5].map((k) => `${f(x + r * Math.cos(k * 1.0472))},${f(y + r * Math.sin(k * 1.0472))}`).join(' ')}" fill="none" stroke="#fff6c8" stroke-width="3" opacity="${f(o)}"/>`;
  return `<ellipse rx="76" ry="86" fill="#ffd84a" opacity=".17"/><ellipse rx="76" ry="86" fill="none" stroke="#b97a14" stroke-width="9" opacity=".55"/><ellipse rx="76" ry="86" fill="none" stroke="#ffe27a" stroke-width="5"/>${[[-38, -34], [0, -56], [38, -34], [-38, 10], [38, 10], [0, 32], [0, -12]].map(([x, y], k) => hex(x, y, 21, 0.25 + 0.55 * Math.max(0, Math.sin(a + k * 0.9)))).join('')}<path d="M-56-42Q-44-66-20-74" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".9"/>${[0, 1, 2].map((k) => star(Math.cos(a / 3 + k * 2.09) * 74, Math.sin(a / 3 + k * 2.09) * 84, 9, '#fff', '', 0.35)).join('')}`;
});
export const FX_ROWS = [slash, explosion, magic, ice, holy, fire, spark, crit, projectiles, aux, spin, shield];
