/**
 * 캐릭터 리그: 머리·몸통·팔·다리·무기를 따로 그리고 자세(pose) 값으로 움직인다.
 * 좌표는 발끝이 (0,0), 위쪽이 음수. 모든 캐릭터는 오른쪽을 바라본다.
 */
export const INK = '#2e1c33';
export const S = `stroke="${INK}" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"`;
export const T = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const rad = (d) => (d * Math.PI) / 180;
export const f = (n) => Number(n.toFixed(1));

export const REST = {
  dx: 0, dy: 0, lean: 0, sx: 1, sy: 1, alpha: 1,
  bob: 0, torso: 0, head: 0,
  a1: 20, a2: 35, w: 20, // 앞팔(무기): 어깨, 팔꿈치, 무기 각도(0=위, +는 앞쪽)
  b1: 25, b2: 40, ow: 0, // 뒷팔(보조)
  f1: 0, u1: 0, f2: 0, u2: 0, // 발 앞뒤·들어올림
  sway: 0, eyes: 'open', mouth: 'smile', fx: 0, draw: 0, t: 0,
};

/** 키프레임 [[시각, 자세], ...] 사이를 부드럽게 보간해 count 장의 자세를 만든다 */
export function sample(keys, count, loop = false) {
  const full = [];
  let prev = REST;
  for (const [t, p] of keys) full.push([t, (prev = { ...prev, ...p })]);
  return Array.from({ length: count }, (_, i) => {
    const t = loop ? i / count : count === 1 ? 0 : i / (count - 1);
    let k = full.findIndex(([kt]) => kt > t + 1e-6);
    if (k < 0) return { ...full.at(-1)[1], t };
    k = Math.max(1, k);
    const [t0, a] = full[k - 1], [t1, b] = full[k];
    const raw = (t - t0) / (t1 - t0), e = raw * raw * (3 - 2 * raw);
    const out = { t };
    for (const key of Object.keys(b)) {
      if (key === 't') continue;
      out[key] = typeof b[key] === 'number' ? a[key] + (b[key] - a[key]) * e : raw < 0.5 ? a[key] : b[key];
    }
    return out;
  });
}

/** 프레임 번호로 지정하는 키프레임 (공격처럼 특정 프레임이 정확해야 할 때) */
export const byFrame = (keys, count) => sample(keys.map(([i, p]) => [i / (count - 1), p]), count);

export const limb = (pts, w, color) => {
  const d = `M${pts.map((p) => `${f(p[0])} ${f(p[1])}`).join('L')}`;
  return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 8}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
};

function arm(shoulder, a, b, L1, L2) {
  const elbow = [shoulder[0] + L1 * Math.sin(rad(a)), shoulder[1] + L1 * Math.cos(rad(a))];
  const hand = [elbow[0] + L2 * Math.sin(rad(a + b)), elbow[1] + L2 * Math.cos(rad(a + b))];
  return { shoulder, elbow, hand };
}

const DIMS = { hip: 42, sh: 80, head: 126, legW: 15, armW: 13, L1: 20, L2: 19, near: -15, far: 17, foot: 12, scale: 1, shadow: 46, hand: 9 };

export function biped(spec, pose) {
  const p = { ...REST, ...pose }, d = { ...DIMS, ...spec.dims };
  const near = arm([d.near, -d.sh], p.a1, p.a2, d.L1, d.L2), far = arm([d.far, -d.sh + 1], p.b1, p.b2, d.L1, d.L2);
  const leg = (x, step, lift, color) => {
    const hip = [x * 0.75, -d.hip + p.bob], foot = [x + step, -9 - lift];
    return limb([hip, [(hip[0] + foot[0]) / 2 + 2, (hip[1] + foot[1]) / 2], foot], d.legW, color) +
      `<path d="M${f(foot[0] - 11)} ${f(foot[1] + 9)}q-2-16 9-17 8 0 10 6 11 1 11 11z" fill="${spec.boots}" ${S}/>`;
  };
  const hand = (h, c) => `<circle cx="${f(h[0])}" cy="${f(h[1])}" r="${d.hand}" fill="${c}" ${S}/>`;
  const at = (h, deg, body) => (body ? `<g transform="translate(${f(h[0])} ${f(h[1])}) rotate(${f(deg)})">${body}</g>` : '');
  const ctx = { near, far, p };
  return `<ellipse cx="${f(p.dx)}" cy="-2" rx="${f(d.shadow * d.scale * Math.min(1, 1 + p.dy / 200))}" ry="${9 * d.scale}" fill="#1c1026" opacity="${f(0.3 * p.alpha)}"/>
  <g opacity="${f(p.alpha)}" transform="translate(${f(p.dx)} ${f(p.dy)}) rotate(${f(p.lean)}) scale(${(p.sx * d.scale).toFixed(3)} ${(p.sy * d.scale).toFixed(3)})">
    <g transform="translate(0 ${f(p.bob)}) rotate(${f(p.torso)} 0 ${-d.hip})">${spec.back?.(ctx) ?? ''}</g>
    ${leg(d.foot, p.f2, p.u2, spec.legDark ?? spec.leg)}${leg(-d.foot, p.f1, p.u1, spec.leg)}
    <g transform="translate(0 ${f(p.bob)}) rotate(${f(p.torso)} 0 ${-d.hip})">
      ${limb([far.shoulder, far.elbow, far.hand], d.armW, spec.sleeveDark ?? spec.sleeve)}
      ${spec.offBehind ? at(far.hand, p.ow, spec.offBehind(ctx)) : ''}${hand(far.hand, spec.glove)}
      ${spec.torso(ctx)}
      <g transform="translate(${spec.headX ?? 2} ${-d.head}) rotate(${f(p.head)} 0 36)">${spec.head(ctx)}</g>
      ${spec.off ? at(far.hand, p.ow, spec.off(ctx)) : ''}
      ${spec.mid?.(ctx) ?? ''}
      ${spec.weapon ? at(near.hand, p.w, spec.weapon(ctx)) : ''}
      ${limb([near.shoulder, near.elbow, near.hand], d.armW, spec.sleeve)}${hand(near.hand, spec.glove)}
      ${spec.front?.(ctx) ?? ''}
    </g>
    ${spec.over?.(ctx) ?? ''}
  </g>`;
}

/* ── 얼굴 공통 (머리 중심 기준, 오른쪽 3/4 각도) ── */
export function face({ p }, eye, { skin = 'url(#skin)', mask = false } = {}) {
  const one = (x, w) => {
    if (p.eyes === 'closed') return `<path d="M${x - w} 9q${w} 6 ${w * 2} 0" fill="none" ${S}/>`;
    if (p.eyes === 'hurt') return `<path d="M${x - w} 1l${w * 1.6} 7-${w * 1.6} 7" fill="none" ${S}/>`;
    return `<ellipse cx="${x}" cy="7" rx="${w}" ry="11" fill="${INK}"/><ellipse cx="${x + 0.6}" cy="10" rx="${w * 0.74}" ry="7" fill="${eye}"/><ellipse cx="${x + 0.6}" cy="13" rx="${w * 0.45}" ry="3" fill="#fff" opacity=".45"/><circle cx="${x + 2.6}" cy="2" r="3.3" fill="#fff"/>` +
      (p.eyes === 'angry' ? `<path d="M${x - w - 2} ${x < 20 ? -10 : -5}l${w * 2 + 3} ${x < 20 ? 6 : -5}" fill="none" ${S}/>` : `<path d="M${x - w} -9q${w} -4 ${w * 2 - 1} 0" fill="none" ${T}/>`);
  };
  const mouth = mask ? '' : p.mouth === 'shout' ? `<path d="M11 24q8-3 15 0 0 11-8 11t-7-11z" fill="#8a2438" ${T}/>` : p.mouth === 'flat' ? `<path d="M12 28h11" ${T}/>` : `<path d="M11 25q7 6 13-1" fill="none" ${T}/>`;
  return `<path d="M-44 2C-46-30-22-46 2-46s48 18 46 48C46 28 26 40 4 40S-42 28-44 2z" fill="${skin}" ${S}/>
    <ellipse cx="-9" cy="22" rx="8" ry="5" fill="#ff7f86" opacity=".55"/><ellipse cx="39" cy="21" rx="6" ry="5" fill="#ff7f86" opacity=".55"/>
    ${one(6, 7.5)}${one(32, 6.5)}${mouth}`;
}

export const bangs = (c, hi) => `<path d="M-49 16C-60-34-30-54 4-54c36 0 54 24 47 58-6-5-10-13-12-21-8 9-20 11-31 4-7 10-19 13-30 9-3 9-8 16-14 21-7 0-11-5-13-17z" fill="${c}" ${S}/><path d="M-34-26q13-17 34-19" fill="none" stroke="${hi}" stroke-width="7" stroke-linecap="round" opacity=".9"/>`;

export function star(x, y, r, fill, stroke = T, inner = 0.48) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * inner : r;
    return `${f(x + q * Math.cos(a))},${f(y + q * Math.sin(a))}`;
  }).join(' ');
  return `<polygon points="${pts}" fill="${fill}" ${stroke}/>`;
}

/** 휘두른 궤적 (중심·반지름·시작각·끝각, 0=위 시계방향) */
export function smear(cx, cy, r, from, to, width, color, opacity = 0.9) {
  const P = (deg, q) => `${f(cx + q * Math.sin(rad(deg)))} ${f(cy - q * Math.cos(rad(deg)))}`;
  const big = to - from > 180 ? 1 : 0;
  return `<path d="M${P(from, r)}A${r} ${r} 0 ${big} 1 ${P(to, r)}L${P(to, r - width)}A${r * 1.02} ${r * 1.02} 0 ${big} 0 ${P(from, r)}z" fill="${color}" opacity="${opacity}"/>
    <path d="M${P(from + (to - from) * 0.35, r - 3)}A${r - 3} ${r - 3} 0 0 1 ${P(to, r - 3)}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity="${opacity}"/>`;
}

/** 퇴장·사망 때 피어오르는 빛 조각 */
export const motes = (t, color, n = 9, h = 170) => t <= 0 ? '' : Array.from({ length: n }, (_, i) => {
  const x = Math.sin(i * 2.4) * 48, y = -20 - ((i * 37) % 90) - t * h * (0.4 + ((i * 13) % 7) / 12), r = (5 + (i % 3) * 3) * (1 - t * 0.6);
  return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${i % 2 ? '#fff' : color}" opacity="${f(Math.max(0, 1 - t * 0.75))}"/>`;
}).join('');
