/** 스킬·강화 카드 아이콘. 128px 칸, 순서는 data/skills.ts 와 data/cards.ts 의 icon 번호와 같다. */
import { INK, S, T, star } from './rig.mjs';

export const ICON_CELL = 128;
const sword = (deg, s = 1, blade = 'url(#steel)') => `<g transform="rotate(${deg}) scale(${s})"><path d="M-8 18v-54L0-54l8 18v54z" fill="${blade}" ${S}/><path d="M0-46v62" stroke="#8aa3ba" stroke-width="4"/><path d="M-22 16Q0 26 22 16v10Q0 36-22 26z" fill="url(#gold)" ${S}/><rect x="-5" y="28" width="10" height="20" rx="4" fill="#2f4f9c" ${T}/></g>`;
const heart = (c, s = 1, x = 0, y = 0) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 38C-56 4-46-36-22-36-8-36 0-24 0-18 0-24 8-36 22-36 46-36 56 4 0 38z" fill="${c}" ${S}/><path transform="translate(${x} ${y}) scale(${s})" d="M-30-14q2-12 12-13" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".8"/>`;
const shield = (c, extra = '') => `<path d="M-38-40Q0-32 38-40 46 18 0 48-46 18-38-40z" fill="${c}" ${S}/><path d="M0-36Q20-36 38-40 46 18 0 48z" fill="#1c1026" opacity=".18"/>${extra}`;
const coin = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#gold)" ${S}/><circle cx="${x}" cy="${y}" r="${r * 0.66}" fill="none" stroke="#b8741a" stroke-width="4"/><path d="M${x - r * 0.2} ${y - r * 0.35}v${r * 0.7}" stroke="#fff3b8" stroke-width="5" stroke-linecap="round"/>`;
const up = (x, y, c = '#5fe07a', s = 1) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-20L20 2H9v18H-9V2h-11z" fill="${c}" ${S}/>`;
const wind = (y, l) => `<path d="M${-54} ${y}h${l}" stroke="${INK}" stroke-width="12" stroke-linecap="round"/><path d="M${-54} ${y}h${l}" stroke="#d6f0ff" stroke-width="5" stroke-linecap="round"/>`;
const horns = (c) => `<path d="M-26-14Q-58-18-52-52-34-46-16-32zM26-14Q58-18 52-52 34-46 16-32z" fill="#f4e4c4" ${S}/><path d="M-34-12Q-34-40 0-40t34 28q0 34-34 52-34-18-34-52z" fill="${c}" ${S}/><path d="M-22-6l16 8-14 6zM22-6L6 2l14 6z" fill="#ffe04a" ${T}/><path d="M-12 20q12-8 24 0" fill="none" ${S}/>`;

export const ICONS = [
  /* 0 검기 */ `<path d="M-22-54Q56-30 48 12T-20 54Q22 28 18 0T-22-54z" fill="#3f86d8" ${S}/><path d="M-4-40Q44-22 38 8T0 40Q30 22 28 0T-4-40z" fill="#e6f7ff"/><path d="M-48-26Q-22-14-22 0T-46 28M-30-40Q-4-22-4 0T-28 40" fill="none" stroke="#bfe4ff" stroke-width="8" stroke-linecap="round"/>`,
  /* 1 회전 베기 */ `<path d="M44-24A50 50 0 1 0 48 18" fill="none" stroke="${INK}" stroke-width="22" stroke-linecap="round"/><path d="M44-24A50 50 0 1 0 48 18" fill="none" stroke="#6cc4ff" stroke-width="13" stroke-linecap="round"/><path d="M36-30A44 44 0 0 0-42-12" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M28-2l22 30 16-34z" fill="#6cc4ff" ${S}/>${sword(40, 0.72)}`,
  /* 2 수호의 방패 */ shield('url(#royal)', `<path d="M0-22v48M-18-4h36" stroke="#ffe08a" stroke-width="12" stroke-linecap="round"/>`) + star(38, -40, 14, '#fff6c0', T, 0.4),
  /* 3 기사 공격력 */ sword(42) + up(36, 34),
  /* 4 기사 공격 속도 */ wind(-26, 34) + wind(0, 24) + wind(26, 34) + `<g transform="translate(16 0)">${sword(62, 0.95)}</g>`,
  /* 5 스킬 피해 */ `<path d="M-46-30Q-20-40 0-26 20-40 46-30v64Q20 26 0 38-20 26-46 34z" fill="#fff4dc" ${S}/><path d="M0-26v62" ${S}/><path d="M-34-14q12-4 22 2M-34 2q12-4 22 2M-34 18q12-4 22 2" fill="none" stroke="#b9a07c" stroke-width="5" stroke-linecap="round"/>${star(22, 0, 20, '#6cc4ff', S, 0.45)}`,
  /* 6 기사 HP */ heart('#ff5268') + up(36, 34),
  /* 7 기사 방어력 */ `<path d="M-30-46Q0-30 30-46l22 14-10 26-8-4v46Q0 52-34 36V-10l-8 4-10-26z" fill="url(#plate)" ${S}/><path d="M0-34q16-2 30-12l22 14-10 26-8-4v46Q18 46 0 46z" fill="#8fa6c6" opacity=".55"/><path d="M-20-12Q0-2 20-12M-20 12Q0 22 20 12" fill="none" stroke="#d2972e" stroke-width="7" stroke-linecap="round"/>`,
  /* 8 치명타 */ `<circle r="44" fill="#fff" ${S}/><circle r="31" fill="#ff5268"/><circle r="17" fill="#fff"/><circle r="8" fill="#ff5268"/><g transform="translate(20 -20)">${sword(-135, 0.72)}</g>`,
  /* 9 전체 공격력 */ `<g transform="translate(-6 2)">${sword(-42, 0.95)}</g><g transform="translate(6 2)">${sword(42, 0.95)}</g>` + up(0, -36, '#5fe07a', 0.85),
  /* 10 전체 공격 속도 */ `<path d="M-40-14v32Q0 46 40 18v-32z" fill="url(#red)" ${S}/><path d="M-40 0l20 28 20-22 20 22 20-28" fill="none" stroke="#ffe08a" stroke-width="5"/><ellipse cy="-14" rx="40" ry="17" fill="#fff4dc" ${S}/><path d="M-50-50l34 30M50-50L16-20" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M-50-50l34 30M50-50L16-20" stroke="#d99a5e" stroke-width="6" stroke-linecap="round"/>`,
  /* 11 전체 HP */ heart('#5fd07a', 0.62, -30, 14) + heart('#4a9cf0', 0.62, 30, 14) + heart('#ff5268', 0.86, 0, -6),
  /* 12 골드 획득 */ coin(-24, 20, 27) + coin(26, 22, 27) + coin(0, -18, 32),
  /* 13 처치 보상 */ `<path d="M-40-46h80v84q-10 10-20 0-10 10-20 0-10 10-20 0-10 10-20 0z" fill="#f6deb0" ${S}/><path d="M-24-32h48" stroke="#a8552e" stroke-width="8" stroke-linecap="round"/><path d="M-18 4Q-20-18 0-18T18 4q0 8-6 10v8h-24v-8q-6-2-6-10z" fill="#fff" ${T}/><circle cx="-7" cy="3" r="5" fill="${INK}"/><circle cx="7" cy="3" r="5" fill="${INK}"/>${coin(34, 34, 19)}`,
  /* 14 보스 피해 */ horns('url(#demon)') + `<g transform="translate(26 18)">${sword(-140, 0.78)}</g>`,
  /* 15 보스에게 받는 피해 감소 */ shield('url(#iron)', `<g transform="translate(0 0) scale(.62)">${horns('url(#demon)')}</g><path d="M-26-24L26 28" stroke="${INK}" stroke-width="15" stroke-linecap="round"/><path d="M-26-24L26 28" stroke="#ffe08a" stroke-width="7" stroke-linecap="round"/>`),
];
