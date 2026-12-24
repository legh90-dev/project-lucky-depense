/** 메인 영웅 기사 알렌: 은빛 갑옷, 푸른 망토, 룬이 새겨진 대검 */
import { S, T, bangs, biped, byFrame, face, f, motes, sample, smear, star } from './rig.mjs';

const spec = {
  dims: { legW: 17, armW: 15, foot: 14, hand: 10, scale: 1.08 },
  boots: '#5a78b8', leg: '#e6edf6', legDark: '#b2c0d6', sleeve: '#e9eff8', sleeveDark: '#a9b9d2', glove: '#d2972e',
  back: ({ p }) => `<path d="M-22-88Q${-58 - p.sway} -56 ${-62 - p.sway * 1.7} ${-14 - p.sway * 0.5}q16 10 30 0 14 8 30-2 10 6 22 0L22-88z" fill="#2f6fe0" ${S}/><path d="M-12-82Q${-34 - p.sway} -50 ${-34 - p.sway * 1.4} -12" fill="none" stroke="#1d4aa8" stroke-width="6" stroke-linecap="round"/><path d="M-22-88q-8 6-14 16" fill="none" stroke="#8fc0ff" stroke-width="5" stroke-linecap="round"/>`,
  torso: () => `<path d="M-24-88Q0-98 24-88L28-36Q0-20-28-36z" fill="url(#plate)" ${S}/><path d="M9-91q9 0 14 3l4 51q-9 5-18 6z" fill="#a9bbd4"/><path d="M-20-78Q0-68 22-78" fill="none" stroke="#d2972e" stroke-width="6"/><path d="M1-84l9 11-9 14-9-14z" fill="#38b4ff" ${T}/><path d="M-26-54Q0-45 26-54l1 10Q0-35-27-44z" fill="#2f4f9c" ${T}/><rect x="-3" y="-53" width="14" height="12" rx="3" fill="url(#gold)" ${T}/><path d="M-34-92q-7 16 3 24 16-4 17-26zM34-92q7 16-3 24-16-4-17-26z" fill="url(#gold)" ${S}/>`,
  head: (c) => face(c, '#2f8cf0') + bangs('url(#brown)', '#eab07a') + `<path d="M-6-50q-10-18 10-26-2 12 16 18-6 10-14 10z" fill="#a8673a" ${S}/>` +
    `<path d="M-50-8Q-46-20-40-27 2-44 48-21l2 10Q4-30-46 1z" fill="url(#gold)" ${S}/><path d="M6-46l9 14-9 14-9-14z" fill="#38b4ff" ${S}/><path d="M3-35l4-6" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M-42-10q-26 0-36-26 20 4 22-3-12-6-10-22 16 18 32 22z" fill="#fff" ${S}/>`,
  weapon: ({ p }) => `${p.fx > 0 ? `<path d="M-18-12v-66L0-106l18 28v66z" fill="#7fd4ff" opacity="${f(p.fx * 0.6)}"/>` : ''}<path d="M-9-10v-62L0-90l9 18v62z" fill="url(#steel)" ${S}/><path d="M0-80v68h7v-58z" fill="#9fb8d4"/><path d="M0-66v46" stroke="#38b4ff" stroke-width="5" stroke-linecap="round"/><path d="M-22-14Q0-4 22-14v11Q0 7-22-3z" fill="url(#gold)" ${S}/><rect x="-5" y="0" width="10" height="20" rx="4" fill="#2f4f9c" ${T}/><circle cy="22" r="6" fill="url(#gold)" ${T}/>`,
  over: ({ p }) => (p.draw > 0 ? smear(8, -76, 112, p.from ?? 5, p.to ?? 138, 52, '#6cc4ff', p.draw) : '') + (p.over ?? ''),
};
const rest = { a1: -26, a2: 40, w: -60, b1: 28, b2: 44, mouth: 'smile' };
const make = (poses) => poses.map((p) => biped(spec, p));

/** 달리기: 다리와 몸의 들썩임. 상체 자세를 덮어써서 이동 공격에도 쓴다 */
const stride = (i, n = 8) => {
  const a = (i / n) * Math.PI * 2;
  return { f1: 21 * Math.cos(a), u1: Math.max(0, -Math.sin(a)) * 15, f2: -21 * Math.cos(a), u2: Math.max(0, Math.sin(a)) * 15, bob: 2 - 3 * Math.cos(a * 2), dy: -3 * Math.abs(Math.sin(a)) };
};
const run = Array.from({ length: 8 }, (_, i) => {
  const a = (i / 8) * Math.PI * 2;
  return { ...rest, ...stride(i), torso: 10, head: -5, a1: -34 - 16 * Math.cos(a), a2: 46, w: -76, b1: 20 + 34 * Math.cos(a), b2: 58, sway: 24 + 5 * Math.sin(a * 2), mouth: 'flat', eyes: 'open' };
});
const idle = sample([[0, { ...rest, bob: 0, sway: 0 }], [0.5, { bob: 4, head: 2.5, sway: 8, a1: -31, w: -56, b1: 33 }], [1, { ...rest, bob: 0, head: 0, sway: 0 }]], 6, true)
  .map((p, i) => ({ ...p, eyes: i === 5 ? 'closed' : 'open' }));
/** 타격 프레임은 3번 */
const attack = byFrame([
  [0, { ...rest, eyes: 'angry', mouth: 'flat' }], [2, { a1: -158, a2: -36, w: -34, torso: -17, head: 6, dx: -7, bob: 4, sway: -10, fx: 0.7 }],
  [3, { a1: 86, a2: 4, w: 108, torso: 19, head: -8, dx: 13, bob: 6, f2: 17, f1: -12, sway: 26, mouth: 'shout', fx: 0.5, draw: 0.95 }],
  [4, { a1: 66, w: 110, draw: 0.35, fx: 0 }], [5, { draw: 0, a1: 52, a2: 14, w: 112, torso: 12, dx: 8 }], [7, { ...rest, torso: 0, head: 0, dx: 0, bob: 0, f1: 0, f2: 0, sway: 0 }]], 8);
const runAttack = attack.map((p, i) => ({ ...p, ...stride(i), torso: p.torso * 0.7 + 7, sway: 24 }));
/** 회전 베기: 몸이 도는 것처럼 좌우 폭을 바꾸며 검을 한 바퀴 돌린다. 타격 프레임은 2번 */
const spin = [
  { ...rest, a1: -70, a2: 0, w: -78, torso: -12, bob: 8, eyes: 'angry', mouth: 'flat', fx: 0.8 },
  { a1: -80, a2: 0, w: -92, torso: -16, bob: 9, sx: 0.8, eyes: 'angry', mouth: 'shout', fx: 1, sway: -20 },
  ...[1, -0.35, -1, 0.35, 1].map((sx, i) => ({ a1: 88, a2: 0, w: 92, b1: -70, b2: 0, torso: 8, dy: -10 + i, u1: 6, u2: 10, sx, eyes: 'angry', mouth: 'shout', fx: 1 - i * 0.15, sway: 30 })),
  { ...rest, bob: 9, torso: 10, a1: 40, w: 100, f1: -14, f2: 14, sway: 12, eyes: 'open' },
];
/** 방패 올리기: 검을 앞에 세우고 빛을 두른다 */
const guard = byFrame([[0, { ...rest, eyes: 'closed', mouth: 'flat' }], [1, { a1: 84, a2: 60, w: 0, b1: 80, b2: 60, fx: 0.8, bob: 5, eyes: 'closed', sway: 10 }], [2, { fx: 1, dy: -6, bob: 0, sway: 20, eyes: 'angry', mouth: 'shout' }], [3, { fx: 0.6, dy: 0, sway: 8, eyes: 'open' }]], 4);
const hit = [{ ...rest, eyes: 'hurt', mouth: 'shout', dx: -8, torso: -15, head: -10, bob: 5, b1: 60, sway: -12 }, { ...rest, eyes: 'hurt', mouth: 'flat', dx: -4, torso: -7, head: -4, bob: 2, sway: -4 }];
/** 쓰러짐 6장. 마지막은 검에 기댄 채 빛으로 흩어진다 */
const death = byFrame([
  [0, { ...rest, eyes: 'hurt', mouth: 'shout', torso: -16, head: -12 }], [2, { eyes: 'closed', mouth: 'flat', bob: 19, torso: 16, head: 16, a1: 74, a2: 20, w: 158, b1: 10, b2: 10 }],
  [4, { fx: 0, alpha: 0.75, t: 0 }], [5, { alpha: 0.05 }]], 6).map((p, i) => ({ ...p, over: motes(Math.max(0, (i - 2) / 3), '#8fd0ff', 9, 140) }));
/** 승리 자세 6장 */
const victory = sample([[0, { ...rest, a1: 165, a2: 10, w: 8, bob: 0, fx: 0.8, mouth: 'shout', sway: 6 }], [0.5, { bob: 5, dy: -10, sway: 16, fx: 1 }], [1, { bob: 0, dy: 0, sway: 6, fx: 0.8 }]], 6, true)
  .map((p, i) => ({ ...p, over: star(40 + i, -196 + (i % 3) * 5, 12, '#fff2a0', '', 0.35) }));

/** 칸 순서. src/config/animations.ts 의 KNIGHT_CLIPS 와 같아야 한다 */
export const KNIGHT_FRAMES = [run, idle, attack, runAttack, spin, guard, hit, death, victory].flatMap(make);
