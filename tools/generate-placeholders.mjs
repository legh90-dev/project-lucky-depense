/**
 * 임시 그래픽(SVG) 생성기.  실행: npm run assets
 * 결과물은 public/assets 에 저장되며, 정식 이미지가 나오면
 * src/config/assets.ts 의 경로만 바꾸면 된다. (이 스크립트는 정식 에셋을 덮어쓰지 않도록 .svg 만 쓴다)
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = resolve(dirname(fileURLToPath(import.meta.url)), '../public/assets');
const save = (path, svg) => {
  const file = resolve(OUT, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, svg.replace(/\n\s*/g, '\n').trim() + '\n');
};
const svg = (w, h, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;

const INK = '#3a2438';
const S = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
const T = `stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"`;

/* ───────── SD 영웅 공통 뼈대 (256×256) ───────── */
function hero({ id, skin = '#ffe0c7', eye, cloth, clothDark, trim, boots, behind = '', hair = '', head = '', front = '', face = '' }) {
  const eyeAt = (x) => `
    <ellipse cx="${x}" cy="118" rx="9.5" ry="13" fill="${INK}"/>
    <ellipse cx="${x}" cy="122" rx="7" ry="8" fill="${eye}"/>
    <circle cx="${x + 3}" cy="112" r="4.2" fill="#fff"/><circle cx="${x - 3}" cy="125" r="2" fill="#fff" opacity=".8"/>`;
  save(`heroes/${id}.svg`, svg(256, 256, `<g transform="translate(8 12) scale(.94)">
    <ellipse cx="128" cy="236" rx="62" ry="11" fill="#20122a" opacity=".28"/>
    ${behind}
    <path d="M100 206v18q0 9-10 9h22q7 0 7-8v-19zM156 206v18q0 9 10 9h-22q-7 0-7-8v-19z" fill="${boots}" ${S}/>
    <path d="M98 158q30-14 60 0l12 50q-42 16-84 0z" fill="${cloth}" ${S}/>
    <path d="M150 160l9 1 9 45-16 6z" fill="${clothDark}"/>
    <path d="M90 193q38 12 76 0l2 11q-40 13-80 0z" fill="${trim}" ${T}/>
    <circle cx="128" cy="203" r="6" fill="#fff3b8" ${T}/>
    <path d="M98 162q-20 6-22 28l13 5q6-14 16-18zM158 162q20 6 22 28l-13 5q-6-14-16-18z" fill="${cloth}" ${S}/>
    <circle cx="81" cy="194" r="9" fill="${skin}" ${S}/><circle cx="175" cy="194" r="9" fill="${skin}" ${S}/>
    <path d="M128 46c42 0 62 28 62 62 0 38-28 56-62 56s-62-18-62-56c0-34 20-62 62-62z" fill="${skin}" ${S}/>
    <ellipse cx="86" cy="136" rx="10" ry="6" fill="#ff8f8f" opacity=".6"/><ellipse cx="170" cy="136" rx="10" ry="6" fill="#ff8f8f" opacity=".6"/>
    ${eyeAt(104)}${eyeAt(152)}
    <path d="M121 139q7 7 14 0" fill="none" ${T}/>
    ${face}${hair}${head}${front}</g>`));
}

const bangs = (c, hi) => `
  <path d="M62 116C54 62 88 34 128 34s74 28 66 82q-8-10-13-24-13 4-24-8-16 14-37 10-8 6-18 2-14 16-40 20z" fill="${c}" ${S}/>
  <path d="M88 62q14-14 34-15" fill="none" stroke="${hi}" stroke-width="7" stroke-linecap="round"/>`;
const star = (x, y, r, fill, stroke = T) => {
  const p = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.48 : r;
    return `${(x + q * Math.cos(a)).toFixed(1)},${(y + q * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
  return `<polygon points="${p}" fill="${fill}" ${stroke}/>`;
};

hero({
  id: 'squire', eye: '#4a8fd8', cloth: '#5aa0e6', clothDark: '#3f7fc4', trim: '#8a5a3a', boots: '#7a4c33',
  hair: bangs('#a8673a', '#d99a63') + `<path d="M120 36q-4-18 12-20-2 10 10 16z" fill="#a8673a" ${S}/>`,
  front: `
    <g transform="rotate(18 186 170)"><path d="M178 178V92l9-15 9 15v86z" fill="#eef5fb" ${S}/><path d="M187 88v84" stroke="#a9bfd2" stroke-width="4"/>
    <rect x="168" y="176" width="38" height="10" rx="5" fill="#f2b93b" ${S}/><rect x="182" y="186" width="10" height="20" rx="4" fill="#8a5a3a" ${S}/></g>
    <path d="M44 168q22 2 30-10 10 12 32 10 2 42-31 56-33-14-31-56z" fill="#e8533f" ${S}/><path d="M75 158q10 12 31 10 2 42-31 56z" fill="#c43c30"/>
    ${star(75, 191, 15, '#ffe08a')}`,
});

hero({
  id: 'archer', eye: '#3f9f55', cloth: '#58b368', clothDark: '#3f9050', trim: '#a56b3b', boots: '#8a5a35',
  behind: `<g transform="rotate(24 176 160)"><rect x="162" y="116" width="28" height="66" rx="9" fill="#a56b3b" ${S}/><path d="M168 116v-22M176 116v-28M184 116v-20" ${S}/><path d="M163 92l5-10 5 10zM171 86l5-10 5 10zM179 94l5-10 5 10z" fill="#ff7766" ${T}/></g>`,
  hair: bangs('#f0b04a', '#ffe09a') + `<path d="M66 108q-14 30 2 56 12-12 10-42zM190 108q14 30-2 56-12-12-10-42z" fill="#f0b04a" ${S}/>`,
  head: `<path d="M56 86q14-54 72-56 58 2 72 56-34-20-72-20t-72 20z" fill="#3f9c52" ${S}/><path d="M56 86q34-20 72-20t72 20q2 10-4 12-34-18-68-18t-68 18q-6-2-4-12z" fill="#2f7a40" ${S}/>
    <path d="M176 50q10-34 34-34-2 28-24 46z" fill="#ff6f61" ${S}/>`,
  front: `<path d="M62 134q-44 50 0 104" fill="none" stroke="${INK}" stroke-width="15" stroke-linecap="round"/><path d="M62 134q-44 50 0 104" fill="none" stroke="#c9854a" stroke-width="7" stroke-linecap="round"/><path d="M62 134v104" stroke="#fff6e0" stroke-width="3"/>
    <path d="M30 190h74" ${S}/><path d="M34 180l-18 10 18 10z" fill="#e8f1f7" ${T}/>`,
});

hero({
  id: 'apprentice', eye: '#8a5be0', cloth: '#9a78e8', clothDark: '#7855c8', trim: '#ffd35c', boots: '#5b3f8f',
  behind: `<path d="M66 100q-26 50-10 92 24 6 34-14V100zM190 100q26 50 10 92-24 6-34-14V100z" fill="#7fd0e8" ${S}/>`,
  hair: bangs('#7fd0e8', '#d2f4ff'),
  head: `<path d="M84 72Q96 20 150 4q26-4 32 14-20 0-22 18 8 20 12 38z" fill="#7a55d0" ${S}/><path d="M40 82q88-44 176 0-12 18-88 14-76 4-88-14z" fill="#8d68e4" ${S}/><path d="M83 66q46-14 88 2l2 12q-46-14-92 0z" fill="#ffd35c" ${T}/>${star(128, 72, 12, '#fff3b8')}`,
  front: `<path d="M188 230V126" stroke="${INK}" stroke-width="16" stroke-linecap="round"/><path d="M188 230V126" stroke="#b57a48" stroke-width="7" stroke-linecap="round"/><circle cx="188" cy="112" r="20" fill="#6fe3ff" ${S}/><circle cx="182" cy="105" r="6" fill="#fff" opacity=".9"/>`,
});

hero({
  id: 'paladin', eye: '#3d6fc0', cloth: '#e8eef5', clothDark: '#b7c6d6', trim: '#f2b93b', boots: '#8fa3b8',
  behind: `<path d="M92 160q-26 40-22 68 58 18 116 0 4-28-22-68z" fill="#3c6fc4" ${S}/>`,
  hair: bangs('#f3d487', '#fff3c8'),
  head: `<path d="M60 104Q56 30 128 28t68 76l-14 8q-2-30-14-38H88q-12 8-14 38z" fill="#eef4fa" ${S}/><path d="M150 32q40 14 38 66l-8 6q-2-46-30-72z" fill="#b4c5d6"/><path d="M128 24q-3 26-11 50h22q-8-24-11-50z" fill="#f2b93b" ${T}/><path d="M62 74Q30 62 32 26q14 22 40 26zM194 74q32-12 30-48-14 22-40 26z" fill="#fff" ${S}/>`,
  front: `<path d="M203 238V112" stroke="${INK}" stroke-width="16" stroke-linecap="round"/><path d="M203 238V112" stroke="#b57a48" stroke-width="7" stroke-linecap="round"/><g transform="translate(10 6)"><rect x="160" y="74" width="66" height="44" rx="9" fill="#dfe9f2" ${S}/><path d="M176 77h12v38h-12zM200 77h12v38h-12z" fill="#f2b93b"/></g>
    <path d="M26 158q28 2 38-12 12 14 40 12 4 54-39 74-43-20-39-74z" fill="#4b86e4" ${S}/><path d="M65 146q12 14 39 12 4 54-39 74z" fill="#3465b8"/><path d="M65 164v50M46 184h38" stroke="#ffe08a" stroke-width="11" stroke-linecap="round"/>`,
});

hero({
  id: 'bomber', eye: '#8a5a2c', cloth: '#ef8f3c', clothDark: '#c96f26', trim: '#5a4a72', boots: '#5a4636',
  hair: bangs('#5f4636', '#93705a') + `<path d="M70 108q-10 22-2 44l14-10zM186 108q10 22 2 44l-14-10z" fill="#5f4636" ${S}/>`,
  head: `<path d="M58 88Q58 26 128 24t70 64q-34-16-70-16T58 88z" fill="#c9854a" ${S}/><path d="M150 28q44 12 46 58-16-8-30-10 0-30-16-48z" fill="#a56632"/><circle cx="102" cy="58" r="19" fill="#8fe0ff" ${S}/><circle cx="154" cy="58" r="19" fill="#8fe0ff" ${S}/><path d="M94 54q4-8 11-7M146 54q4-8 11-7" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`,
  front: `<circle cx="74" cy="192" r="34" fill="#443f5c" ${S}/><path d="M54 182q6-14 20-15" fill="none" stroke="#9a94c0" stroke-width="7" stroke-linecap="round"/><rect x="62" y="148" width="24" height="16" rx="4" fill="#6d6690" ${T}/><path d="M74 148q0-18-20-18" fill="none" stroke="#e6cfa0" stroke-width="6" stroke-linecap="round"/>${star(48, 130, 14, '#ffc93c')}
    <g transform="translate(192 198)"><circle r="19" fill="#443f5c" ${S}/><path d="M-9-6q4-6 10-6" fill="none" stroke="#9a94c0" stroke-width="5" stroke-linecap="round"/><path d="M4-20q2-10 10-12" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/></g>`,
});

hero({
  id: 'assassin', eye: '#c44be0', cloth: '#4a4468', clothDark: '#352f50', trim: '#c44b8c', boots: '#2f2a45',
  behind: `<path d="M96 156q-44 22-52 66l24-8 8 16 22-12 30 12 30-12 22 12 8-16 24 8q-8-44-52-66z" fill="#6b3f8f" ${S}/>`,
  face: `<path d="M68 124q60 14 120 0-2 40-60 40t-60-40z" fill="#5b4a86" ${S}/><path d="M92 142q36 8 72 0" fill="none" stroke="#7d6ab0" stroke-width="4" stroke-linecap="round"/>`,
  hair: bangs('#d9d4f0', '#ffffff'),
  head: `<path d="M56 122Q44 26 128 18t72 104l-12 6q2-56-26-68-34-14-68 0-28 12-26 68z" fill="#4a4468" ${S}/><path d="M160 26q42 20 38 94l-8 4q0-60-30-98z" fill="#352f50"/><path d="M74 58L54 22q30 0 44 18zM182 58l20-36q-30 0-44 18z" fill="#4a4468" ${S}/>`,
  front: `<g id="d"><path d="M72 194L36 214q-14 4-20-6 18 2 30-14l22-14z" fill="#e6d4ff" ${S}/><path d="M66 180l14 26" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M66 180l14 26" stroke="#c44b8c" stroke-width="5" stroke-linecap="round"/></g>
    <g transform="matrix(-1 0 0 1 256 0)"><path d="M72 194L36 214q-14 4-20-6 18 2 30-14l22-14z" fill="#e6d4ff" ${S}/><path d="M66 180l14 26" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M66 180l14 26" stroke="#c44b8c" stroke-width="5" stroke-linecap="round"/></g>`,
});

const flake = (x, y, r) => `<g transform="translate(${x} ${y})" stroke-linecap="round" fill="none">${[[INK, 11], ['#eafcff', 5]].map(([c, w]) => `<path d="${[0, 60, 120].map((a) => { const k = (a * Math.PI) / 180, px = (r * Math.cos(k)).toFixed(1), py = (r * Math.sin(k)).toFixed(1); return `M${-px} ${-py}L${px} ${py}`; }).join('')}" stroke="${c}" stroke-width="${w}"/>`).join('')}</g>`;
hero({
  id: 'frostmage', eye: '#2f8fd8', cloth: '#5cb8ec', clothDark: '#3a93cc', trim: '#ffffff', boots: '#4a6fa8',
  behind: `<path d="M62 96q-32 50-18 112 24 8 38-12V96zM194 96q32 50 18 112-24 8-38-12V96z" fill="#eaf4ff" ${S}/>`,
  hair: bangs('#eaf4ff', '#ffffff'),
  head: `<path d="M72 72l-6-34 26 18 10-38 26 32 26-32 10 38 26-18-6 34q-56-22-112 0z" fill="#8fe6ff" ${S}/><path d="M128 40l10 14-10 14-10-14z" fill="#3a93f0" ${T}/><path d="M74 72q54-20 108 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`,
  front: `<path d="M192 236V132" stroke="${INK}" stroke-width="15" stroke-linecap="round"/><path d="M192 236V132" stroke="#a8d8f8" stroke-width="6" stroke-linecap="round"/><path d="M192 72l24 30-24 34-24-34z" fill="#7fe0ff" ${S}/><path d="M192 72l24 30h-24z" fill="#d8f8ff"/>${flake(58, 186, 20)}`,
});

hero({
  id: 'dragonknight', eye: '#d89a14', cloth: '#ffcf4d', clothDark: '#dd9d22', trim: '#c23a4a', boots: '#d89a2c',
  behind: `<g id="w"><path d="M96 168Q58 74 6 78q14 20 10 40-10 4-12 18 18 0 22 16-4 10 0 22 14-8 26 2 6 14 20 16z" fill="#c8394f" ${S}/><path d="M92 170Q58 108 14 88M86 176Q56 138 14 134M84 182q-26-18-56-14" fill="none" stroke="#8d2440" stroke-width="5" stroke-linecap="round"/></g>
    <g transform="matrix(-1 0 0 1 256 0)"><path d="M96 168Q58 74 6 78q14 20 10 40-10 4-12 18 18 0 22 16-4 10 0 22 14-8 26 2 6 14 20 16z" fill="#c8394f" ${S}/><path d="M92 170Q58 108 14 88M86 176Q56 138 14 134M84 182q-26-18-56-14" fill="none" stroke="#8d2440" stroke-width="5" stroke-linecap="round"/></g>`,
  hair: bangs('#fff1cf', '#ffffff'),
  head: `<path d="M76 54Q40 44 38 2q24 22 58 26zM180 54q36-10 38-52-24 22-58 26z" fill="#fff3dc" ${S}/><path d="M58 106Q54 26 128 22t70 84l-16 6q0-30-16-40l-38 12-38-12q-16 10-16 40z" fill="#ffcf4d" ${S}/><path d="M158 28q42 18 38 76l-10 4q0-48-28-80z" fill="#dd9d22"/><path d="M128 30l16 24-16 26-16-26z" fill="#ff4d5e" ${S}/><path d="M124 44l4-7 5 8" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`,
  front: `<path d="M114 212V166l14-12 14 12v46" fill="none"/><g transform="rotate(20 190 180)"><path d="M176 180V84l16-26 16 26v96z" fill="#fff4d6" ${S}/><path d="M192 64v112h14V88z" fill="#ffc35c"/><path d="M192 96v70" stroke="#ff4d5e" stroke-width="6" stroke-linecap="round"/><path d="M160 176q32 14 64 0v14q-32 12-64 0z" fill="#c23a4a" ${S}/><rect x="186" y="194" width="12" height="26" rx="5" fill="#7a2a3a" ${S}/></g>`,
});

/* ───────── UI 아이콘 ───────── */
save('ui/coin.svg', svg(96, 96, `<circle cx="48" cy="50" r="38" fill="#c97a12"/><circle cx="48" cy="46" r="38" fill="#ffc93c" stroke="#7a4510" stroke-width="5"/><circle cx="48" cy="46" r="27" fill="#ffdf7a" stroke="#e79a1c" stroke-width="4"/><path d="M32 58l-3-22 11 8 8-13 8 13 11-8-3 22z" fill="#e08a12"/><path d="M22 32q8-14 22-16" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`));
save('ui/heart.svg', svg(96, 96, `<path d="M48 84C12 60 8 44 8 32 8 8 38 6 48 26 58 6 88 8 88 32c0 12-4 28-40 52z" fill="#ff5268" stroke="#6b1730" stroke-width="6" stroke-linejoin="round"/><path d="M22 34q0-12 11-14" fill="none" stroke="#ffd0d6" stroke-width="7" stroke-linecap="round"/>`));
save('ui/summon.svg', svg(96, 96, `<path d="M48 4l30 28-12 46-18 14-18-14-12-46z" fill="#7de3ff" stroke="#6b3208" stroke-width="5" stroke-linejoin="round"/><path d="M48 4l30 28H18z" fill="#d6f8ff"/><path d="M18 32h60L48 92z" fill="#3fb4ee"/><path d="M34 32h28L48 92z" fill="#8deaff"/><path d="M48 4l30 28-12 46-18 14-18-14-12-46z" fill="none" stroke="#6b3208" stroke-width="5" stroke-linejoin="round"/>`));

/* ───────── 배경: 지평선 y=900 ───────── */
const cloud = (x, y, s, o = 0.9) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#fff" opacity="${o}"><circle cx="0" cy="0" r="46"/><circle cx="52" cy="-22" r="58"/><circle cx="112" cy="-4" r="48"/><rect x="-46" y="-4" width="206" height="48" rx="24"/></g>`;
const tree = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="4" rx="52" ry="12" fill="#2f6b3e" opacity=".4"/><rect x="-10" y="-34" width="20" height="38" fill="#8a5a3a"/><path d="M0-170l58 88H-58z" fill="#4fae5c"/><path d="M0-128l70 100H-70z" fill="#3f9950"/><path d="M0-170l58 88H10zM0-128l70 100H14z" fill="#2f8245" opacity=".55"/></g>`;
let deco = '', seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (let i = 0; i < 90; i++) {
  const x = Math.round(rnd() * 1080), y = Math.round(960 + rnd() * 2380);
  deco += rnd() < 0.7
    ? `<path d="M${x} ${y}q-4-16-12-20M${x} ${y}q0-18 2-26M${x} ${y}q6-14 14-18" fill="none" stroke="#5aa84e" stroke-width="5" stroke-linecap="round"/>`
    : `<g fill="${rnd() < 0.5 ? '#fff' : '#ffd0e0'}"><circle cx="${x - 7}" cy="${y}" r="6"/><circle cx="${x + 7}" cy="${y}" r="6"/><circle cx="${x}" cy="${y - 7}" r="6"/><circle cx="${x}" cy="${y + 7}" r="6"/><circle cx="${x}" cy="${y}" r="5" fill="#ffc93c"/></g>`;
}
save('background/field.svg', svg(1080, 3400, `
  <defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4fb4f0"/><stop offset="1" stop-color="#d8f4ff"/></linearGradient>
  <linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ddb6c"/><stop offset=".4" stop-color="#74c25c"/><stop offset="1" stop-color="#58a951"/></linearGradient></defs>
  <rect width="1080" height="1000" fill="url(#s)"/>
  ${cloud(90, 330, 1.1)}${cloud(800, 260, 1.3)}${cloud(420, 520, 0.8, 0.8)}${cloud(860, 640, 0.9, 0.85)}${cloud(60, 690, 0.8, 0.8)}
  <path d="M0 900L0 800 150 690 260 770 400 640 560 780 700 660 860 790 980 700 1080 770V900z" fill="#9cc9ea"/><path d="M150 690l-46 34 34-4 20 16 24-10 20 6zM400 640l-52 48 34-6 22 18 26-14 26 6zM700 660l-46 42 32-4 20 14 24-12 24 4z" fill="#f4fbff"/>
  <path d="M0 860Q180 760 400 850T800 830t280 30V960H0z" fill="#7cc97a"/>
  <path d="M0 900Q260 850 540 890t540-6V3400H0z" fill="url(#g)"/>
  ${deco}${tree(300, 905, 0.6)}${tree(400, 896, 0.45)}${tree(690, 896, 0.45)}${tree(1010, 912, 0.7)}${tree(920, 900, 0.5)}`));

/* ───────── 왕국 성 (900×600, 바닥 y=600) ───────── */
const merlon = (x, y, w, n, c) => Array.from({ length: n }, (_, i) => `<rect x="${x + (i * w) / n + 3}" y="${y - 20}" width="${w / n - 8}" height="26" rx="3" fill="${c}" ${S}/>`).join('');
const tower = (x, y, w, h, roof) => `
  <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#f3ead9" ${S}/><rect x="${x + w * 0.66}" y="${y + 3}" width="${w * 0.34 - 3}" height="${h - 6}" fill="#d9c9b4"/>
  <path d="M${x - 16} ${y + 6}L${x + w / 2} ${y - w * 1.15}L${x + w + 16} ${y + 6}q-${w / 2 + 16} 20-${w + 32} 0z" fill="${roof}" ${S}/>
  <path d="M${x + w / 2} ${y - w * 1.1}L${x + w + 10} ${y + 5}q-20 8-${w * 0.42} 9z" fill="#20122a" opacity=".16"/>
  <path d="M${x + w / 2 - 13} ${y + 74}v-24a13 13 0 0 1 26 0v24z" fill="#5a4a72" ${T}/>
  <path d="M${x + w / 2} ${y - w * 1.15}v-44" ${S}/><path d="M${x + w / 2} ${y - w * 1.15 - 44}l40 12-40 14z" fill="#ffc93c" ${T}/>`;
save('background/castle.svg', svg(900, 600, `
  <ellipse cx="450" cy="588" rx="430" ry="12" fill="#2f6b3e" opacity=".35"/>
  ${tower(230, 270, 96, 260, '#4b86e4')}${tower(574, 270, 96, 260, '#4b86e4')}${tower(376, 220, 148, 320, '#e8533f')}
  <rect x="120" y="400" width="660" height="188" fill="#efe3cf" ${S}/>${merlon(120, 400, 660, 14, '#efe3cf')}
  <path d="M150 440h44v18h-44zM230 500h50v18h-50zM640 450h46v18h-46zM700 520h50v18h-50zM300 450h36v18h-36zM590 530h40v18h-40zM160 545h46v18h-46z" fill="#d6c3a6"/>
  ${tower(60, 340, 110, 248, '#e8533f')}${tower(730, 340, 110, 248, '#e8533f')}
  <path d="M380 588V500a70 70 0 0 1 140 0v88z" fill="#c9b492" ${S}/><path d="M396 588V502a54 54 0 0 1 108 0v86z" fill="#8a5a3a" ${S}/><path d="M424 455v133M450 448v140M476 455v133" stroke="#6b4229" stroke-width="5"/><path d="M398 510h104M398 556h104" stroke="#4d3a4a" stroke-width="8"/><circle cx="462" cy="534" r="6" fill="#ffc93c" ${T}/>
  <path d="M332 412h28v70l-14-12-14 12zM540 412h28v70l-14-12-14 12z" fill="#4b86e4" ${T}/>`));

/* ───────── 성벽 (1032×150): 배치판 위쪽에 붙는다 ───────── */
save('background/wall.svg', svg(1032, 150, `
  <rect x="4" y="52" width="1024" height="104" fill="#cfc4b4" ${S}/>${merlon(4, 52, 1024, 18, '#e4dbcb')}
  <path d="M30 74h60v20h-60zM240 100h70v20h-70zM330 72h60v20h-60zM660 74h64v20h-64zM770 104h60v20h-60zM930 76h58v20h-58z" fill="#b3a692"/>
  ${[416, 556].map((x) => `<rect x="${x}" y="14" width="60" height="142" fill="#e4dbcb" ${S}/><rect x="${x + 40}" y="17" width="17" height="136" fill="#c3b7a4"/>${merlon(x - 5, 20, 70, 3, '#f3ead9')}`).join('')}
  <path d="M474 156V74a42 42 0 0 1 84 0v82z" fill="#8a5a3a" ${S}/><path d="M496 40v112M516 34v118M536 40v112" stroke="#6b4229" stroke-width="5"/><path d="M476 90h80M476 126h80" stroke="#4d3a4a" stroke-width="7"/>`));

/* ───────── 몬스터 출현 차원문 (160×200) ───────── */
save('background/portal.svg', svg(160, 200, `
  <ellipse cx="80" cy="184" rx="70" ry="13" fill="#20122a" opacity=".3"/>
  <path d="M14 186V90a66 66 0 0 1 132 0v96h-26V94a40 40 0 0 0-80 0v92z" fill="#7d7690" ${S}/><path d="M18 120h20M122 120h20M20 152h18M122 152h20M34 50l16 14M126 50l-16 14M80 26v22" ${T}/>
  <path d="M42 184V94a38 38 0 0 1 76 0v90z" fill="#3a1458"/><path d="M80 74q34 14 24 50t-42 26q-22-20 0-40 22-8 22 12" fill="none" stroke="#c45cff" stroke-width="9" stroke-linecap="round"/><path d="M58 92q-10 30 6 72" fill="none" stroke="#8a3cd8" stroke-width="6" stroke-linecap="round"/>`));

/* ───────── 몬스터 (200×200, 발끝 y≈186, 오른쪽을 바라봄) ───────── */
const mob = (id, body) => save(`monsters/${id}.svg`, svg(200, 200, `<ellipse cx="100" cy="186" rx="56" ry="10" fill="#20122a" opacity=".3"/>${body}`));
const eye = (x, y, r, c = INK) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" ${T}/><circle cx="${x + r * 0.3}" cy="${y + 1}" r="${r * 0.5}" fill="${c}"/>`;
const brow = (x, y, w, d) => `<path d="M${x} ${y}l${w} ${d}" ${S} fill="none"/>`;

mob('slime', `<path d="M22 164Q20 66 100 54q80 12 78 110-2 22-78 22t-78-22z" fill="#6fd35c" ${S}/><path d="M140 76q32 26 30 88-2 14-34 18 22-46 4-106z" fill="#4bb043"/>
  <path d="M46 104q10-26 34-32" fill="none" stroke="#d2ffb8" stroke-width="10" stroke-linecap="round"/>${eye(92, 114, 17)}${eye(140, 114, 17)}${brow(74, 92, 28, 9)}${brow(158, 92, -26, 9)}
  <path d="M90 146q26 14 50 0l-6 14q-20 8-38 0z" fill="#5a1f3a" ${T}/><path d="M100 150l6 9 6-8zM122 151l5 8 6-10z" fill="#fff"/>`);
mob('bat', `<path d="M72 96Q44 40 6 52q12 16 8 34-12 4-10 20 18-4 26 8 0 10 10 16 12-14 38-6zM128 96q28-56 66-44-12 16-8 34 12 4 10 20-18-4-26 8 0 10-10 16-12-14-38-6z" fill="#6f46b8" ${S}/>
  <path d="M66 64l-2-38 28 22zM134 64l2-38-28 22z" fill="#9a6be0" ${S}/><ellipse cx="100" cy="98" rx="46" ry="44" fill="#9a6be0" ${S}/><path d="M122 62q30 30 8 70 22-10 16-44-4-18-24-26z" fill="#7d50c4"/>
  ${eye(88, 90, 14, '#d8243a')}${eye(126, 90, 14, '#d8243a')}${brow(70, 70, 24, 9)}${brow(142, 70, -24, 9)}<path d="M88 114q20 10 38 0l-5 16-8-10-14 0-6 12z" fill="#fff" ${T}/>`);
mob('goblin', `<path d="M74 158v24h24v-24zM108 158v24h24v-24z" fill="#5a4636" ${S}/><path d="M66 118h72l10 48q-46 16-90 0z" fill="#a5683a" ${S}/><path d="M60 142h86" stroke="#ffd35c" stroke-width="9"/>
  <path d="M52 82Q22 58 8 66q8 30 48 40zM148 82q30-24 44-16-8 30-48 40z" fill="#7fae4a" ${S}/><path d="M46 84q2-52 54-54t54 54q0 42-54 44-54-2-54-44z" fill="#94c456" ${S}/>
  <path d="M46 72Q48 24 100 22t54 50q-52-18-108 0z" fill="#e0a13c" ${S}/><path d="M100 22l-7 40h14z" fill="#fff1c0" ${T}/>
  ${eye(88, 86, 13)}${eye(126, 86, 13)}<path d="M80 108q26 14 50 0-6 14-26 14t-24-14z" fill="#5a1f3a" ${T}/><path d="M86 110l5 9 6-6zM114 112l6 8 5-10z" fill="#fff"/>
  <g transform="translate(-20 6) rotate(20 168 130)"><path d="M158 144l-4-74q22-20 28 0l-4 74z" fill="#a56b3b" ${S}/><path d="M154 82l-12-6 12-8zM182 92l12-6-12-8z" fill="#e8eef5" ${T}/></g>`);
mob('skeleton', `<path d="M82 160v22M118 160v22" stroke="${INK}" stroke-width="20" stroke-linecap="round"/><path d="M82 160v22M118 160v22" stroke="#f4efe0" stroke-width="10" stroke-linecap="round"/>
  <path d="M68 122h64l6 40q-38 12-76 0z" fill="#5a5370" ${S}/><path d="M80 134h40M80 148h40" stroke="#f4efe0" stroke-width="8" stroke-linecap="round"/>
  <path d="M46 78q0-46 54-46t54 46q0 28-18 34v12q-36 12-72 0v-12q-18-6-18-34z" fill="#f4efe0" ${S}/><path d="M134 42q20 14 18 38 0 24-16 32v10l-12 4q20-40 10-84z" fill="#d2cab4"/>
  <path d="M42 70Q42 20 100 18t58 52l-20-8H62z" fill="#8b93a8" ${S}/><path d="M100 18l-9 42h18z" fill="#d8344a" ${T}/>
  <circle cx="84" cy="84" r="15" fill="${INK}"/><circle cx="124" cy="84" r="15" fill="${INK}"/><circle cx="87" cy="85" r="6" fill="#ff5a4a"/><circle cx="127" cy="85" r="6" fill="#ff5a4a"/><path d="M104 96l-6 10h12z" fill="${INK}"/><path d="M86 112v12M98 114v12M110 114v12M122 112v12" stroke="${INK}" stroke-width="4"/>
  <g transform="translate(-16 4) rotate(16 166 130)"><path d="M158 146V60l9-16 9 16v86z" fill="#cfdbe6" ${S}/><path d="M148 146h38" ${S}/></g>
  <circle cx="44" cy="144" r="26" fill="#7a4c33" ${S}/><circle cx="44" cy="144" r="9" fill="#cfdbe6" ${T}/>`);
mob('golem', `<path d="M52 142h36v42H46zM112 142h36l6 42h-42z" fill="#6f768c" ${S}/><path d="M38 60l34-32h58l34 34 4 62-28 34H62l-30-34z" fill="#8b93a8" ${S}/><path d="M130 28l34 34 4 62-28 34h-24q36-50 14-130z" fill="#6f768c"/>
  <path d="M38 72L8 92l-4 48 22 20 24-14zM162 72l30 20 4 48-22 20-24-14z" fill="#9ba3b8" ${S}/><path d="M60 40l20-10h20l-16 14zM44 118l12 22M150 44l-10 20 14 12" fill="none" ${T}/><path d="M52 34q10-16 28-10 8-14 24-4l-6 14-30 10z" fill="#6fae52" ${T}/>
  <path d="M70 78h28v18H70zM112 78h28v18h-28z" fill="${INK}"/><path d="M76 82h16v10H76zM118 82h16v10h-16z" fill="#ffb62e"/><path d="M80 118l12-6 12 6 12-6 14 6" fill="none" ${S}/><path d="M98 134l10 8-10 10-10-10z" fill="#ffb62e" ${T}/>`);
mob('demonlord', `<path d="M62 110Q34 60 4 70q10 16 6 34-8 8-4 22 16-2 22 10 0 12 14 18 8-12 28-6zM138 110q28-50 58-40-10 16-6 34 8 8 4 22-16-2-22 10 0 12-14 18-8-12-28-6z" fill="#4a1c38" ${S}/>
  <path d="M70 156v28h28v-28zM106 156v28h28v-28z" fill="#4a2030" ${S}/><path d="M60 112h82l12 54q-52 18-106 0z" fill="#4b3a6a" ${S}/><path d="M56 140q46 14 92 0l4 13q-50 14-100 0z" fill="#ffc247" ${T}/>
  <path d="M60 48Q22 44 22 4q18 20 48 22zM140 48q38-4 38-44-18 20-48 22z" fill="#f4e6c8" ${S}/><path d="M44 80q0-50 56-50t56 50q0 44-56 46-56-2-56-46z" fill="#e0445a" ${S}/><path d="M134 40q22 14 20 42 0 34-34 42 32-36 14-84z" fill="#b82a44"/>
  <path d="M74 36l8-26 18 16 18-16 8 26q-26-10-52 0z" fill="#ffc93c" ${S}/><circle cx="100" cy="27" r="5" fill="#7de3ff" ${T}/>
  <path d="M64 70l34 12q-4 16-18 14-14-4-16-26zM138 70l-32 12q4 16 18 14 12-4 14-26z" fill="#fff36a" ${S}/><circle cx="86" cy="86" r="5" fill="${INK}"/><circle cx="120" cy="86" r="5" fill="${INK}"/>
  <path d="M76 104q26 12 50 0-4 18-25 18t-25-18z" fill="#4a0f24" ${T}/><path d="M82 107l5 11 6-9zM110 109l6 9 5-11z" fill="#fff"/><circle cx="50" cy="146" r="13" fill="#e0445a" ${S}/><circle cx="154" cy="146" r="13" fill="#e0445a" ${S}/>`);

console.log('placeholder assets written to', OUT);
