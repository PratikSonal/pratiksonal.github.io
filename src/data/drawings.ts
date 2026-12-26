/*
 * Technical drawings for "what I build", worked out from their geometry when the site is built.
 * Classes: t = thin construction line, h = hatching, b = the blue part, s = solid (hides what is behind).
 */
const n = (v: number) => String(Math.round(v * 10) / 10);
const at = (x: number, y: number, r: number, a: number) =>
  `${n(x + r * Math.cos(a))} ${n(y + r * Math.sin(a))}`;
const path = (d: string, c = '') => `<path d="${d}"${c && ` class="${c}"`}/>`;
const ring = (x: number, y: number, r: number, c = '') =>
  `<circle cx="${n(x)}" cy="${n(y)}" r="${r}"${c && ` class="${c}"`}/>`;
const oval = (x: number, y: number, a: number, b: number, c = '') =>
  `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}"${c && ` class="${c}"`}/>`;
const many = (count: number, f: (i: number) => string) =>
  Array.from({ length: count }, (_, i) => f(i)).join('');
const PI = Math.PI;

/** A dimension: dashed line with a small circle at each end. */
const dims = (...lines: number[][]) =>
  path(lines.map(([a, b, c, d]) => `M${a} ${b}L${c} ${d}`).join(''), 't') +
  lines.map(([a, b, c, d]) => ring(a!, b!, 1.6) + ring(c!, d!, 1.6)).join('');

/** A moving part: `name` picks its motion in the page's styles, `x y` is the point it turns or grows from. */
const part = (name: string, body: string, x = 0, y = 0, more = '') =>
  `<g class="m ${name}" style="transform-origin:${n(x)}px ${n(y)}px;${more}">${body}</g>`;

/* Every drawing stands on the ground at y = 218. */

// The stones close up and the keystone drops in.
const arch = () => {
  const [cx, cy, r, R] = [160, 172, 62, 104];
  const stone = (i: number) => {
    const w = PI / 9;
    const a = PI + i * w + 0.012;
    const b = a + w - 0.024;
    const mid = (a + b) / 2;
    const out = i === 4 ? 40 : 9;
    const d = `M${at(cx, cy, R, a)}A${R} ${R} 0 0 1 ${at(cx, cy, R, b)}L${at(cx, cy, r, b)}A${r} ${r} 0 0 0 ${at(cx, cy, r, a)}Z`;
    const hatch =
      i > 4
        ? path(
            many(
              4,
              (k) => `M${at(cx, cy, r + 6 + k * 10, b)}L${at(cx, cy, r + 6 + k * 10, b - 0.12)}`,
            ),
            'h',
          )
        : '';
    return part(
      i === 4 ? 'key' : 'stone',
      path(d, i === 4 ? 'b' : '') + hatch,
      0,
      0,
      `--x:${n(out * Math.cos(mid))}px;--y:${n(out * Math.sin(mid))}px`,
    );
  };
  const pier = (x: number) => many(2, (i) => path(`M${x} ${174 + i * 22}h42v22h-42z`));
  return (
    path(`M${at(cx, cy, 83, PI)}A83 83 0 0 1 ${at(cx, cy, 83, 0)}M160 12V218M98 172H222`, 't') +
    many(9, stone) +
    pier(56) +
    pier(222) +
    dims([290, 68, 290, 172])
  );
};

// A gear train that really meshes: speeds follow the number of teeth.
const gears = () => {
  const wheel = (x: number, y: number, teeth: number, phase: number, back = false) => {
    const r = teeth * 2.6;
    const p = (2 * PI) / teeth;
    const d = many(teeth, (i) => {
      const a = phase + i * p;
      return `${i ? 'L' : 'M'}${at(x, y, r - 4, a - p * 0.3)}L${at(x, y, r + 4, a - p * 0.15)}L${at(x, y, r + 4, a + p * 0.15)}L${at(x, y, r - 4, a + p * 0.3)}`;
    });
    const spokes = many(5, (i) => {
      const a = phase + (i * 2 * PI) / 5;
      return `M${at(x, y, r * 0.24, a - 0.25)}L${at(x, y, r * 0.72, a - 0.08)}M${at(x, y, r * 0.24, a + 0.25)}L${at(x, y, r * 0.72, a + 0.08)}`;
    });
    return (
      part(
        back ? 'spin back' : 'spin',
        path(d + 'Z', back ? 'b' : 's') +
          ring(x, y, +n(r * 0.72)) +
          ring(x, y, +n(r * 0.24)) +
          path(spokes),
        x,
        y,
        `--s:${teeth / 1.6}s`,
      ) + ring(x, y, 3)
    );
  };
  const [A, B, C] = [24, 12, 16];
  const [u, v] = [-0.62, 1.12];
  const pitch = (t: number) => (2 * PI) / t;
  // Each wheel is turned so that its teeth fall into the gaps of the one before.
  const mesh = (dir: number, phase: number, from: number, to: number) =>
    dir + PI + (((dir - phase) / pitch(from)) % 1) * pitch(to) + pitch(to) / 2;
  const [ax, ay] = [112, 128];
  const [bx, by] = [ax + 2.6 * (A + B) * Math.cos(u), ay + 2.6 * (A + B) * Math.sin(u)];
  const [cx, cy] = [bx + 2.6 * (B + C) * Math.cos(v), by + 2.6 * (B + C) * Math.sin(v)];
  const pb = mesh(u, 0, A, B);
  const stand = (x: number, y: number, w: number) =>
    path(`M${n(x - w)} 218L${n(x - 4)} ${n(y)}h8L${n(x + w)} 218`);
  return (
    stand(ax, ay, 26) +
    stand(cx, cy, 18) +
    wheel(ax, ay, A, 0) +
    wheel(cx, cy, C, mesh(v, pb, B, C)) +
    wheel(bx, by, B, pb, true) +
    path(
      `M32 128H292M112 44V218M${n(cx)} 70V218M112 128L${n(bx)} ${n(by)}L${n(cx)} ${n(cy)}`,
      't',
    ) +
    dims([300, +n(by), 300, +n(cy)])
  );
};

// Block and tackle: the weight rises half as far as the rope is pulled.
const pulley = () => {
  const wheel = (x: number, y: number) =>
    ring(x, y, 26, 's') +
    ring(x, y, 21) +
    ring(x, y, 7) +
    path(many(6, (i) => `M${at(x, y, 7, (i * PI) / 3)}L${at(x, y, 21, (i * PI) / 3)}`));
  return (
    path(
      'M62 22H258V32H62ZM70 32V218M78 32V218M242 32V218M250 32V218M58 218V212H90V218M230 218V212H262V218M78 62L108 32M242 62L212 32',
    ) +
    path(
      many(23, (i) => `M${66 + i * 8} 22l8 -8`),
      'h',
    ) +
    part('left', path('M99 32V140M102 32V140'), 0, 32) +
    part('mid', path('M150 78V140M153 78V140'), 0, 78) +
    part('right', path('M205 78V124M208 78V124'), 0, 78) +
    part('turn', wheel(178, 78), 178, 78) +
    path('M150 78A28 28 0 0 1 208 78M153 78A26 26 0 0 1 205 78M174 32V78M182 32V78') +
    ring(178, 78, 3) +
    part('pull', path('M199 124h15v7h-15z')) +
    part(
      'lift',
      part('roll', wheel(126, 140), 126, 140) +
        path(
          'M99 140A27 27 0 0 0 153 140M102 140A24 24 0 0 0 150 140M122 140V172M130 140V172M116 172h20l-4 8h-12Z',
        ) +
        ring(126, 140, 3) +
        path('M106 180h40l10 37H96Z', 'b'),
    ) +
    path('M126 50V218M178 44V110M136 78H222', 't') +
    dims([284, 124, 284, 192])
  );
};

// The rule swings round until its star is found, while the sky plate turns the other way.
const astrolabe = () => {
  const [x, y] = [160, 124];
  const a = -0.35;
  return (
    path('M108 218L128 202M212 218L192 202') +
    ring(x, y, 92) +
    ring(x, y, 82) +
    ring(x, y, 79) +
    path(
      many(
        72,
        (i) => `M${at(x, y, i % 6 ? 87 : 82, (i * PI) / 36)}L${at(x, y, 92, (i * PI) / 36)}`,
      ),
      'h',
    ) +
    path('M148 33l4 -12h16l4 12') +
    ring(160, 14, 7) +
    `<clipPath id="plate"><circle cx="160" cy="124" r="79"/></clipPath><g clip-path="url(#plate)">` +
    many(6, (i) => ring(160, 108 - i * 4, 76 - i * 13, 't')) +
    ring(160, 226, 104, 't') +
    ring(160, 258, 150, 't') +
    '</g>' +
    part(
      'sky',
      ring(160, 102, 50) +
        ring(160, 102, 44) +
        path(
          many(24, (i) => `M${at(160, 102, 44, (i * PI) / 12)}L${at(160, 102, 50, (i * PI) / 12)}`),
          'h',
        ) +
        path(
          'M112 168q14 -4 18 -20q-16 2 -18 20ZM214 164q-4 -14 -20 -18q4 14 20 18ZM160 192q6 -12 0 -26q-6 14 0 26Z',
          's',
        ),
      x,
      y,
    ) +
    part(
      'rule',
      path(
        `M${at(x, y, 90, a - 0.045)}L${at(x, y, 90, a + 0.045)}L${at(x, y, 90, a + PI - 0.045)}L${at(x, y, 90, a + PI + 0.045)}Z`,
        's',
      ) + ring(x + 62 * Math.cos(a), y + 62 * Math.sin(a), 8, 'b'),
      x,
      y,
    ) +
    ring(x, y, 6, 's') +
    ring(x, y, 2) +
    path('M52 124H268M160 24V218', 't') +
    dims([282, 32, 282, 216])
  );
};

// Archimedes' screw: each turn carries a pocket of water one step up, from the old basin to the new.
const screw = () => {
  const [R, L, P, tilt] = [23, 190, 34, 32];
  // Along the tube is x, across it is y; the whole tube is then tilted.
  const edge = (x0: number, a: number, b: number) =>
    many(9, (i) => {
      const t = a + ((b - a) * i) / 8;
      return `${i ? 'L' : ''}${n(x0 + (P * t) / (2 * PI))} ${n(-R * Math.cos(t))}`;
    });
  const turns = (f: (x: number) => string) => many(9, (k) => f((k - 2) * P));
  const lip = Math.acos(2 / R);
  const run = (R + 2) / Math.tan((tilt * PI) / 180);
  const pocket = (x: number) =>
    path(`M${edge(x + 4, lip, PI)}L${n(x + 4 + (P * lip) / (2 * PI) + run - 3)} ${R}Z`, 'b');
  const hoop = (x: number) =>
    path(`M${x} ${-R}A7 ${R} 0 0 1 ${x} ${R}M${x + 5} ${-R}A7 ${R} 0 0 1 ${x + 5} ${R}`);
  const basin = (
    x: number,
    y: number,
    w: number,
    h: number,
    id: string,
    level: string,
    name: string,
  ) =>
    `<clipPath id="${id}"><path d="M${x} ${y}h${w}v${h}h${-w}Z"/></clipPath><g clip-path="url(#${id})">` +
    part(name, path(level, 'b')) +
    '</g>';
  // Walls are drawn cut through, with section hatching.
  const wall = (x: number, y: number, w: number, h: number) =>
    path(`M${x - 6} ${y}h6v${h}h${w}v${-h}h6v${h + 6}h${-w - 12}Z`) +
    path(
      many(
        Math.floor(h / 6),
        (i) => `M${x - 6} ${y + 6 + i * 6}l6 -5M${x + w} ${y + 6 + i * 6}l6 -5`,
      ) + many(Math.floor(w / 6), (i) => `M${x + i * 6} ${y + h + 6}l5 -6`),
      'h',
    );
  return (
    basin(16, 170, 108, 42, 'old', 'M10 180H130V230H10Z', 'low') +
    basin(236, 122, 62, 32, 'new', 'M230 146H304V190H230Z', 'high') +
    part('pour', path('M243 103C250 106 252 114 252 154H247C247 116 246 110 240 107Z', 'b')) +
    path('M198 116V218M206 121V218M190 218V212H214V218M206 150L236 176M206 158L236 184') +
    path('M240 160V218M248 160V218M286 160V218M294 160V218M248 206L286 172M248 212L286 178') +
    `<g transform="translate(70 184) rotate(${-tilt})">` +
    path(`M-14 -3H${L + 22}V3H-14Z`, 's') +
    path(`M0 ${-R}H${L}V${R}H0Z`, 's') +
    `<clipPath id="tube"><path d="M0 ${-R}H${L}V${R}H0Z"/></clipPath><g clip-path="url(#tube)">` +
    path(`M0 -3H${L}M0 3H${L}`, 'h') +
    part(
      'carry',
      path(
        turns((x) => `M${edge(x, PI, 2 * PI)}`),
        'h',
      ) +
        turns(pocket) +
        path(turns((x) => `M${edge(x, 0, PI)}M${edge(x + 4, 0, PI)}`)),
    ) +
    '</g>' +
    path(`M0 ${-R}H${L}V${R}H0Z`) +
    hoop(-2) +
    hoop(92) +
    hoop(L - 3) +
    part('crank', path(`M${L + 14} -3V-27H${L + 32}M${L + 19} -3V-22H${L + 32}V-27`), L + 14, 0) +
    path(`M-40 0H${L + 50}`, 't') +
    '</g>' +
    wall(16, 170, 108, 42) +
    wall(236, 122, 62, 32) +
    path('M70 184H190M128 184A58 58 0 0 0 119 153', 't') +
    dims([314, 128, 314, 184])
  );
};

// The sun crosses and the shadow goes round the hours.
const sundial = () => {
  const [x, y] = [160, 162];
  const on = (a: number, k: number) =>
    `${n(x + 112 * k * Math.cos(a))} ${n(y + 42 * k * Math.sin(a))}`;
  return (
    path('M48 162V176A112 42 0 0 0 272 176V162') +
    oval(x, y, 112, 42) +
    oval(x, y, 102, 38) +
    oval(x, y, 78, 29) +
    path(
      many(48, (i) => `M${on((i * PI) / 24, i % 4 ? 0.95 : 0.91)}L${on((i * PI) / 24, 1)}`),
      'h',
    ) +
    path(many(13, (i) => `M${on((i * PI) / 12, 0.2)}L${on((i * PI) / 12, 0.7)}`)) +
    `<g transform="translate(160 162) scale(1 .375)">` +
    part('shade', path('M0 0L98 -13A99 99 0 0 1 98 13Z', 'b')) +
    '</g>' +
    path('M136 171L194 150V74Z', 's') +
    path('M136 171l5 2L199 152V75L194 74M194 150l5 2') +
    path(
      many(7, (i) => `M194 ${94 + i * 8}l${-6 - i * 2} ${4 + i}`),
      'h',
    ) +
    path('M44 162H280M70 72A128 128 0 0 1 250 72', 't') +
    part(
      'sun',
      ring(250, 71, 9, 's') +
        path(many(8, (i) => `M${at(250, 71, 12, (i * PI) / 4)}L${at(250, 71, 16, (i * PI) / 4)}`)),
      x,
      y,
    )
  );
};

export const drawings = { arch, gears, pulley, astrolabe, screw, sundial };
