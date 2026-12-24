import { INK, S, T, f } from './rig.mjs';

let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const K = 1.08; // 전장 좌표(1000) → 이미지(1080)
/** src/config/battlefield.ts 의 PATH·heroPoint 와 같은 값이어야 한다 (tests/assets.test.ts 가 확인) */
export const MAP_PATH = [[70, 115], [900, 115], [900, 885], [215, 885]];
export const MAP_SLOTS = Array.from({ length: 9 }, (_, i) => [155 + (i % 3) * 260, 345 + Math.floor(i / 3) * 190]);

const d = `M${MAP_PATH.map(([x, y]) => `${x * K} ${y * K}`).join('L')}`;
const road = (w, c, extra = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
/** 길 위의 임의 지점 */
const onRoad = (spread) => {
  const L = [830, 770, 685]; let r = rnd() * 2285, i = 0;
  while (r > L[i]) r -= L[i++];
  const [a, b] = [MAP_PATH[i], MAP_PATH[i + 1]], t = r / L[i], o = (rnd() - 0.5) * spread;
  return [(a[0] + (b[0] - a[0]) * t) * K + (i === 1 ? o : 0), (a[1] + (b[1] - a[1]) * t) * K + (i === 1 ? 0 : o)];
};
const roadDistance = (x, y) => Math.min(...MAP_PATH.slice(1).map(([bx, by], i) => {
  const [ax, ay] = MAP_PATH[i], t = Math.max(0, Math.min(1, ((x / K - ax) * (bx - ax) + (y / K - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
  return Math.hypot(x / K - ax - t * (bx - ax), y / K - ay - t * (by - ay)) * K;
}));
let pebbles = '', edge = '';
for (let i = 0; i < 130; i++) { const [x, y] = onRoad(116), r = 4 + rnd() * 9; pebbles += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(r)}" ry="${f(r * 0.6)}" fill="${['#cfa46a', '#f6dfb0', '#bf9258'][i % 3]}" opacity=".75"/>`; }
for (let i = 0; i < 170; i++) {
  const side = rnd() < 0.5 ? -1 : 1, [x, y] = onRoad(0), vertical = Math.abs(x - 900 * K) < 1 && y > 130 && y < 950;
  const px = x + (vertical ? side * (77 + rnd() * 8) : 0), py = y + (vertical ? 0 : side * (77 + rnd() * 8));
  if (roadDistance(px, py) < 74) continue; // 모서리에서 길 안쪽으로 들어온 것은 뺀다
  edge += i % 4 === 0
    ? `<g transform="translate(${f(px)} ${f(py)})"><ellipse rx="15" ry="11" fill="${INK}"/><ellipse cy="-1" rx="11.5" ry="8" fill="${i % 8 ? '#a9b0bf' : '#c2c8d4'}"/><ellipse cx="-3" cy="-4" rx="5" ry="2.5" fill="#fff" opacity=".6"/></g>`
    : `<path d="M${f(px - 9)} ${f(py + 5)}q0-13-7-19 9 3 10 13 1-13 5-21 5 9 3 21 4-9 11-12-5 7-5 18z" fill="${i % 3 ? '#4f9f4a' : '#3d8a40'}"/>`;
}

const CRACKS = ['M-104-108l16 14-7 18 12 10', 'M92 18l-18-10 4-16', 'M-20-112l10 16-8 12', 'M104-96l-20 12 4 18', 'M-96 14l16-16 14 6', 'M60-112l-6 18 14 10', 'M-110-60l18 6 2 14', 'M20 22l-10-14', 'M108-40l-16 4-4 16'];
const slab = ([x, y], i) => {
  const cx = x * K, cy = (y - 8) * K;
  return `<g transform="translate(${f(cx)} ${f(cy)})"><path d="M-122-104h244q8 0 8 8v166q0 8-8 8h-244q-8 0-8-8V-96q0-8 8-8z" transform="translate(0 -26)" fill="#c9c2b4" stroke="#8d8577" stroke-width="4"/><path d="M-120-126h240" stroke="#ece6da" stroke-width="5" stroke-linecap="round"/>
    <path d="${CRACKS[i]}" fill="none" stroke="#a39a8a" stroke-width="3.5" stroke-linecap="round"/>
    <ellipse cy="6" rx="86" ry="27" fill="#aaa294"/><ellipse cy="3" rx="86" ry="27" fill="#ddd6c8" stroke="#8d8577" stroke-width="4"/><ellipse cy="3" rx="68" ry="20" fill="none" stroke="#b3a998" stroke-width="4" stroke-dasharray="16 10"/></g>`;
};
const X0 = 14, X1 = 812 * K, Y0 = 222 * K, Y1 = 786 * K;
const plaza = `<rect x="${X0 - 8}" y="${Y0 + 14}" width="${X1 - X0 + 16}" height="${Y1 - Y0 + 14}" rx="34" fill="${INK}" opacity=".35"/><rect x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0 + 16}" rx="30" fill="#6f6780" ${S}/><rect x="${X0 + 2}" y="${Y0 + 2}" width="${X1 - X0 - 4}" height="${Y1 - Y0 - 8}" rx="28" fill="#9b93a4"/><rect x="${X0 + 12}" y="${Y0 + 12}" width="${X1 - X0 - 24}" height="${Y1 - Y0 - 28}" rx="20" fill="#857d90"/>
  ${Array.from({ length: 15 }, (_, i) => `<path d="M${f(X0 + 40 + i * 57)} ${Y1 - 4}v16" stroke="#4f4860" stroke-width="4"/>`).join('')}`;
const arrows = [[330, 115, 0], [620, 115, 0], [900, 330, 90], [900, 620, 90], [680, 885, 180], [420, 885, 180]].map(([x, y, a]) => `<path transform="translate(${x * K} ${y * K}) rotate(${a})" d="M-16-20L14 0-16 20-6 0z" fill="#b98a4e" opacity=".6"/>`).join('');

const tree = (dark, mid, light) => `<ellipse cx="90" cy="204" rx="58" ry="12" fill="#1c1026" opacity=".28"/><path d="M78 206q8-30 2-60h22q-4 30 6 60z" fill="url(#wood)" ${S}/><path d="M90 10q34 2 38 32 34 6 30 42 14 40-30 48-38 20-76 0-44-8-30-48-4-36 30-42 4-30 38-32z" fill="${mid}" ${S}/><path d="M128 42q34 6 30 42 14 40-30 48-20 10-42 9 52-30 42-99z" fill="${dark}" opacity=".75"/><path d="M58 52q10-22 30-24M34 92q0-14 12-22" fill="none" stroke="${light}" stroke-width="9" stroke-linecap="round"/>`;
export const SCENERY = [
  { path: 'background/map', w: 1080, h: 1080, quality: 88, body: `${road(172, '#3f8a3f', 'opacity=".55"')}${road(158, '#8a5f36')}${road(146, '#dcb478')}${road(112, '#ebcb92')}${road(60, '#f3daa8', 'opacity=".6"')}${pebbles}${arrows}${edge}${plaza}${MAP_SLOTS.map(slab).join('')}` },
  { path: 'background/tree', w: 180, h: 220, body: tree('#2c7a3e', '#4faa50', '#a4e07c') },
  { path: 'background/bush', w: 150, h: 96, body: `<ellipse cx="75" cy="86" rx="62" ry="9" fill="#1c1026" opacity=".28"/><path d="M12 80q-8-30 20-34 4-30 38-28 22-14 40 12 34 4 28 50z" fill="#4faa50" ${S}/><path d="M110 30q34 4 28 50H84q34-14 26-50z" fill="#2c7a3e" opacity=".7"/><path d="M36 54q6-16 22-18" fill="none" stroke="#a4e07c" stroke-width="7" stroke-linecap="round"/><circle cx="52" cy="66" r="6" fill="#ff7f9c" ${T}/><circle cx="98" cy="58" r="6" fill="#ff7f9c" ${T}/>` },
  { path: 'background/rock', w: 140, h: 100, body: `<ellipse cx="70" cy="88" rx="58" ry="9" fill="#1c1026" opacity=".28"/><path d="M12 84l14-46 34-24 38 10 30 34 2 26z" fill="url(#rock)" ${S}/><path d="M98 24l30 34 2 26H84q26-26 14-60z" fill="#565e76" opacity=".7"/><path d="M34 44l22-16" stroke="#dfe5f0" stroke-width="7" stroke-linecap="round"/>` },
  /* 횃불 4프레임 (가로 80px) */
  { path: 'background/torch', w: 320, h: 170, body: [0, 1, 2, 3].map((i) => { const k = [0, 7, -4, 4][i]; return `<g transform="translate(${i * 80} 0)"><ellipse cx="40" cy="160" rx="24" ry="7" fill="#1c1026" opacity=".3"/><path d="M34 74h12v84H34z" fill="url(#wood)" ${S}/><path d="M22 62h36l-6 20H28z" fill="url(#iron)" ${S}/><circle cx="40" cy="42" r="34" fill="#ffb62e" opacity=".22"/><path d="M22 62Q12 40 ${28 + k} 26 ${26 + k} 14 ${40 + k * 1.4} 4 ${46 + k} 18 ${54 + k * 0.6} 26 66 44 58 62z" fill="#ff6a24" ${S}/><path d="M30 62Q26 46 ${38 + k * 0.5} 30 52 46 50 62z" fill="#ffd84a"/></g>`; }).join('') },
];
