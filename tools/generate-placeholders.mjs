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
  id: 'lancer', eye: '#3d6fc0', cloth: '#d9e4ee', clothDark: '#aebfd0', trim: '#3c6fc4', boots: '#8fa3b8',
  behind: `<path d="M92 160q-26 40-22 68 58 18 116 0 4-28-22-68z" fill="#3c6fc4" ${S}/>`,
  hair: bangs('#4a4f78', '#8b92c4'),
  head: `<path d="M60 104Q56 30 128 28t68 76l-14 8q-2-30-14-38H88q-12 8-14 38z" fill="#dfe9f2" ${S}/><path d="M150 32q40 14 38 66l-8 6q-2-46-30-72z" fill="#b4c5d6"/><path d="M128 28q-2 24-10 46h20q-8-22-10-46z" fill="#f2b93b" ${T}/><path d="M124 30q-6-30 30-28 34 4 40 34-24-16-44-4-14 6-26-2z" fill="#4b86e4" ${S}/>`,
  front: `<path d="M196 238V66" stroke="${INK}" stroke-width="15" stroke-linecap="round"/><path d="M196 238V66" stroke="#f0d9a0" stroke-width="6" stroke-linecap="round"/><path d="M196 14l17 40-17 18-17-18z" fill="#eef6fc" ${S}/><path d="M196 18v50l14-14z" fill="#b9cbdc"/><path d="M182 76h28l-6 12h-16z" fill="#3c6fc4" ${T}/>`,
});

hero({
  id: 'priest', eye: '#e08a2c', cloth: '#fffaf0', clothDark: '#e6dcc8', trim: '#f2b93b', boots: '#d9b26a',
  behind: `<path d="M64 96q-24 60-6 106 30 10 40-14V96zM192 96q24 60 6 106-30 10-40-14V96z" fill="#ffc9d6" ${S}/>`,
  hair: bangs('#ffc9d6', '#fff0f4'),
  head: `<ellipse cx="128" cy="18" rx="40" ry="10" fill="none" stroke="${INK}" stroke-width="13"/><ellipse cx="128" cy="18" rx="40" ry="10" fill="none" stroke="#ffd95e" stroke-width="6"/><path d="M58 100Q52 36 128 34t70 66q-14-38-70-42-56 4-70 42z" fill="#fffaf0" ${S}/><path d="M66 78q20-22 62-22t62 22" fill="none" stroke="#f2b93b" stroke-width="5"/>${star(128, 52, 13, '#ffd95e')}`,
  front: `<path d="M64 236V128" stroke="${INK}" stroke-width="15" stroke-linecap="round"/><path d="M64 236V128" stroke="#ffe39a" stroke-width="6" stroke-linecap="round"/><circle cx="64" cy="106" r="23" fill="#fff6d0" ${S}/>${star(64, 106, 16, '#ffc93c')}`,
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

const flame = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 26c-22 0-28-18-18-32 4 6 8 6 8 0-2-14 8-24 16-30-2 16 18 22 18 40C24 18 14 26 0 26z" fill="#ff6a2b" ${S}/><path d="M1 22c-12 0-15-10-7-20 2 6 6 4 6-4 8 6 12 11 11 16 0 5-4 8-10 8z" fill="#ffd84a"/></g>`;
hero({
  id: 'pyromancer', eye: '#e8622a', cloth: '#d8433a', clothDark: '#a92f34', trim: '#ffc247', boots: '#6e2a35',
  behind: `<path d="M62 96q-40 40-24 104 14-6 18-18 6 20 24 26 14-30 12-60zM194 96q40 40 24 104-14-6-18-18-6 20-24 26-14-30-12-60z" fill="#ff7a3c" ${S}/>`,
  hair: bangs('#ff7a3c', '#ffc27a') + `<path d="M84 50Q70 26 84 6q8 16 22 16-2-14 14-22 4 18 20 20 6-10 20-12-4 16 12 42-44-22-88 0z" fill="#ff7a3c" ${S}/><path d="M102 40q-4-10 2-16 12 8 20-6 10 14 24 6-2 8 2 16-24-8-48 0z" fill="#ffd05a"/>`,
  head: `<path d="M72 80q56-26 112 0" fill="none" stroke="${INK}" stroke-width="14" stroke-linecap="round"/><path d="M72 80q56-26 112 0" fill="none" stroke="#ffc247" stroke-width="6" stroke-linecap="round"/><path d="M128 54l12 14-12 16-12-16z" fill="#ff4d5e" ${T}/>`,
  front: flame(60, 172, 1.05) + flame(198, 172, 1.05),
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
  const x = Math.round(rnd() * 1080), y = Math.round(960 + rnd() * 1980);
  if (x > 330 && x < 750) continue; // 길 위에는 장식을 두지 않는다
  deco += rnd() < 0.7
    ? `<path d="M${x} ${y}q-4-16-12-20M${x} ${y}q0-18 2-26M${x} ${y}q6-14 14-18" fill="none" stroke="#5aa84e" stroke-width="5" stroke-linecap="round"/>`
    : `<g fill="${rnd() < 0.5 ? '#fff' : '#ffd0e0'}"><circle cx="${x - 7}" cy="${y}" r="6"/><circle cx="${x + 7}" cy="${y}" r="6"/><circle cx="${x}" cy="${y - 7}" r="6"/><circle cx="${x}" cy="${y + 7}" r="6"/><circle cx="${x}" cy="${y}" r="5" fill="#ffc93c"/></g>`;
}
save('background/field.svg', svg(1080, 3000, `
  <defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4fb4f0"/><stop offset="1" stop-color="#d8f4ff"/></linearGradient>
  <linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ddb6c"/><stop offset=".4" stop-color="#74c25c"/><stop offset="1" stop-color="#58a951"/></linearGradient></defs>
  <rect width="1080" height="1000" fill="url(#s)"/>
  ${cloud(90, 330, 1.1)}${cloud(800, 260, 1.3)}${cloud(420, 520, 0.8, 0.8)}${cloud(860, 640, 0.9, 0.85)}${cloud(60, 690, 0.8, 0.8)}
  <path d="M0 900L0 800 150 690 260 770 400 640 560 780 700 660 860 790 980 700 1080 770V900z" fill="#9cc9ea"/><path d="M150 690l-46 34 34-4 20 16 24-10 20 6zM400 640l-52 48 34-6 22 18 26-14 26 6zM700 660l-46 42 32-4 20 14 24-12 24 4z" fill="#f4fbff"/>
  <path d="M0 860Q180 760 400 850T800 830t280 30V960H0z" fill="#7cc97a"/>
  <path d="M0 900Q260 850 540 890t540-6V3000H0z" fill="url(#g)"/>
  <path d="M470 890h140q30 200 110 420v1690H360V1310q80-220 110-420z" fill="#ecd3a0"/><path d="M470 890h14q-30 200-104 420v1690h-20V1310q80-220 110-420z" fill="#d6b67e"/><path d="M596 890h14q30 200 110 420v1690h-20V1310q-74-220-104-420z" fill="#d6b67e"/>
  ${deco}${tree(70, 930, 1)}${tree(180, 905, 0.75)}${tree(1010, 930, 1)}${tree(905, 905, 0.75)}`));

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
console.log('placeholder assets written to', OUT);
