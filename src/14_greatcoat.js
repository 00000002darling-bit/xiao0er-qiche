// src/greatcoat.js
// 大衣仍然使用红制服的骨架、肩轴、袖子弯曲缓冲和握把约束。
const coatPearl = '#fff6ec',
  coatGray = '#c8bdc1',
  coatPiping = '#765862',
  coatDark = '#403644';

function greatcoatSleeve(p, s) {
  const rows = [
    [0, .038],
    [.032, .089],
    [.18, .098],
    [.39, .094],
    [.53, .085],
    [.61, .094],
    [.68, .09],
    [.76, .096],
    [.768, .106],
    [.971, .108],
    [.978, .08],
    [.965, .062]
  ];
  shell(p, rows, coatPearl, 'silk', true, 20, 2);
  // 环绕袖筒的双斜边，随原手臂折弯，抬手时同样可读。
  const band = ['#592631', '#853240', '#853240', '#60202e'];
  node(p, grid(32, 3, (u, v) => {
    const a = u * TAU,
      h = .325 + .172 * (1 - abs(sin(a + s * .13))) + .129 * v,
      r = .106 - .009 * smooth((h - .33) / .111) + .003 * smooth((h - .49) / .12);
    return [sin(a) * r, h, cos(a) * r, band[Math.round(v * 3)]]
  }, band[0], true), 'silk');
  shell(p, [
    [.79, .108],
    [.795, .111],
    [.877, .111],
    [.88, .108]
  ], coatDark, 'silk', false, 20, 1);
  const buckle = group(p, 'Cuff buckle');
  buckle.rotation.y = -s * .61;
  softBox(buckle, 0, .832, .111, .074, .094, .022, .007, '#b8aeb2', 'silk', true, 12);
  box(buckle, .008 * s, .833, .125, .04, .066, .009, coatDark);
  orb(buckle, -.019 * s, .831, .127, .01, .015, .004, '#ffda86', 'silk', false, 8)
}

function coatJacket(chest) {
  const p = group(chest, 'Dress coat • collar and facings');
  const pewter = '#bcb7bd',
    edge = coatPiping,
    cord = '#edaa47';
  for (const s of [-1, 1]) {
    // 从前襟经腋下包到后片。起始截面同时用于衣摆，腰部没有单独活动的硬片。
    const half = (pts, c, line = false) => patch(p, pts.map(([x, y, z]) => [s * x, y, z]), c, 'silk', line);
    const piping = (pts, c, r = .004) => sweep(p, pts.map(([x, y, z]) => [s * x, y, z, r]), c, 'silk', false, 6, 1);
    const jacket = [
      [.115, .13, .183, .271, .195],
      [.18, .124, .184, .254, .188],
      [.301, .128, .184, .26, .193],
      [.407, .107, .175, .277, .171],
      [.463, .097, .162, .274, .142],
      [.491, .104, .135, .238, .101],
      [.51, .104, .129, .161, .089]
    ];
    node(p, grid(22, 18, (u, v) => {
      const [y, x0, z0, w, d] = interp(jacket, v);
      const start = Math.asin(x0 / w),
        a = mix(start, PI, u);
      return [s * w * sin(a), y, cos(a) * mix(z0 / cos(start), d, smooth(u * 3.4))]
    }, coatPearl, false, s < 0), 'silk', true);
    // 深色立领外翻成角，下沿露一线浅灰贴边。
    half([
      [.083, .477, .144],
      [.189, .586, -.058],
      [.389, .59, -.085],
      [.489, .481, .035],
      [.343, .472, .066],
      [.216, .445, .111]
    ], '#9d929e', true);
    half([
      [.094, .479, .151],
      [.182, .607, -.028],
      [.358, .602, -.046],
      [.48, .492, .044],
      [.324, .521, .081],
      [.199, .449, .134]
    ], coatDark, true);
    half([
      [.104, .46, .151],
      [.199, .449, .135],
      [.324, .521, .082],
      [.221, .493, .135]
    ], '#ede2dc', true);
    // 翻驳领和双折边。
    half([
      [.095, .44, .186],
      [.245, .385, .17],
      [.122, .179, .199]
    ], '#fffbef', true);
    piping([
      [.108, .417, .192],
      [.229, .378, .183],
      [.128, .213, .204]
    ], '#c3adb1', .003);
    piping([
      [.121, .179, .197],
      [.13, .115, .192]
    ], edge);
    // 灰肩章沿肩峰倾斜。两端金绳从前襟垂回腋下。
    const tab = group(p, 'Epaulette', s * .244, .468, .034);
    tab.rotation.z = -s * .21;
    softBox(tab, 0, 0, 0, .185, .042, .159, .017, pewter, 'silk', true, 18);
    orb(tab, s * .03, .022, 0, .031, .009, .041, '#f1e7dd', 'silk', false, 12);
    const braid = [
      [.252, .47, .122],
      [.251, .388, .169],
      [.242, .253, .189],
      [.254, .19, .181],
      [.286, .163, .157],
      [.312, .216, .092],
      [.276, .35, .058]
    ];
    sweep(p, braid.map(([x, y, z]) => [s * x, y, z, .014]), cord, 'silk', true, 9, 4);
    orb(p, s * .254, .451, .14, .019, .018, .014, '#ffd775', 'silk', true, 10);
    // 小翼章和腰部箭形调节扣。
    half([
      [.165, .342, .199],
      [.236, .358, .195],
      [.21, .331, .203],
      [.165, .322, .205],
      [.121, .336, .203],
      [.103, .359, .204]
    ], '#cc8136');
    orb(p, s * .168, .342, .206, .016, .026, .008, '#ffca51', 'silk', true, 10);
    half([
      [.185, .152, .164],
      [.261, .152, .095],
      [.263, .095, .096],
      [.187, .095, .166]
    ], coatDark, true);
    half([
      [.154, .122, .194],
      [.178, .161, .183],
      [.221, .153, .151],
      [.202, .119, .172],
      [.22, .09, .154],
      [.174, .087, .184]
    ], '#b3aeb4', true);
    half([
      [.164, .122, .2],
      [.181, .151, .191],
      [.194, .14, .187],
      [.183, .121, .196],
      [.193, .101, .19],
      [.183, .097, .191]
    ], '#625c67')
  }
  pack(p)
}

// 控制截面以胸骨为坐标原点。前襟、侧缝、后开衩从同一条腰线向下放量。
// 坐姿时两片先越过鞍座再垂下，后轮前留出空隙。悬挂姿态逐步收回前襟，尾端随风展开。
function coatPattern(mode) {
  const seat = mode === 'seat',
    fly = mode === 'air';
  const waist = Array.from({
    length: 9
  }, (_, i) => {
    const u = i / 8,
      a0 = Math.asin(.13 / .271),
      a = mix(a0, PI, u);
    return [.271 * sin(a), .115, cos(a) * mix(.183 / cos(a0), .195, smooth(u * 3.4))]
  });
  // 最后一列始终在后中心开衩一侧。
  if (seat) return [waist,
    [
      [.169, .124, .256],
      [.273, .136, .21],
      [.342, .125, .146],
      [.343, .079, .023],
      [.344, .063, -.075],
      [.31, .059, -.157],
      [.239, .059, -.228],
      [.125, .062, -.27],
      [0, .064, -.29]
    ],
    [
      [.233, .098, .344],
      [.358, .102, .267],
      [.441, .065, .156],
      [.451, .024, -.005],
      [.422, .002, -.132],
      [.39, .011, -.231],
      [.338, .026, -.318],
      [.23, .045, -.356],
      [.033, .041, -.403]
    ],
    [
      [.319, .005, .398],
      [.44, -.034, .282],
      [.483, -.085, .126],
      [.496, -.113, -.058],
      [.498, -.123, -.234],
      [.479, -.091, -.377],
      [.457, -.054, -.491],
      [.415, -.011, -.555],
      [.338, .021, -.573]
    ],
    [
      [.391, -.155, .354],
      [.472, -.185, .229],
      [.521, -.207, .083],
      [.553, -.249, -.154],
      [.555, -.22, -.339],
      [.556, -.134, -.474],
      [.544, -.055, -.581],
      [.512, -.024, -.69],
      [.419, .001, -.731]
    ],
    [
      [.407, -.301, .309],
      [.507, -.317, .176],
      [.563, -.346, -.042],
      [.598, -.369, -.235],
      [.621, -.32, -.414],
      [.653, -.23, -.584],
      [.639, -.13, -.698],
      [.593, -.049, -.811],
      [.487, -.026, -.873]
    ]
  ];
  const field = [waist];
  for (let j = 1; j <= 5; j++) {
    const h = j / 5,
      k = smooth(h),
      x = .13 + .133 * h,
      w = .271 + .244 * h + .023 * sin(h * PI),
      z = .183 + .065 * h;
    const slit = .065 * smooth((h - .58) / .42);
    const col = [];
    for (let i = 0; i <= 8; i++) {
      const u = i / 8,
        a = mix(Math.asin(x / w), PI - Math.asin(slit / w), u);
      let X = w * sin(a),
        Y = .115 - .706 * h + .018 * k * sin(a),
        Z = cos(a) * mix(z / cos(Math.asin(x / w)), .195 + .111 * h, smooth(u * 3.4));
      if (fly) {
        const back = smooth(u * 1.22);
        X += h * (.103 * sin(a) + .116 * back * smooth((h - .49) / .45));
        Y += k * (.025 + .189 * back);
        Z += .076 * sin(h * PI) * max(0, cos(a)) - (.117 + .282 * back) * back * h * h - .022 * h * back
      }
      col.push([X, Y, Z])
    }
    field.push(col)
  }
  return field
}

function makeGreatcoat({
  chest,
  ride
}) {
  coatJacket(chest);
  const rows = 15,
    cols = 24,
    stride = cols + 1,
    sideCount = (rows + 1) * stride;
  const band = group(chest, 'Half belt');
  softBox(band, 0, 0, 0, .253, .079, .035, .016, '#a49ba5', 'silk', true, 16);
  for (const s of [-1, 1]) orb(band, s * .082, 0, -.021, .023, .023, .01, coatDark, 'silk', true, 12);
  pack(band);
  // 只在创建时采样。每帧只插值固定数目的顶点，接缝和里外共用一份运动权重。
  function pattern(mode) {
    const src = coatPattern(mode),
      g = grid(cols, rows, (u, v) => {
        const vs = src.map(r => interp(r, u));
        const [x, y, z] = interp(vs, v);
        return [max(0, x), y, z]
      }, coatPearl, false, true);
    const a = g.attributes.position.array,
      n = g.attributes.normal.array;
    const p = new Float32Array(a.length * 2);
    p.set(a);
    for (let k = 0; k < a.length; k += 3) {
      p[a.length + k] = max(0, a[k] - .012 * n[k]);
      p[a.length + k + 1] = a[k + 1] - .012 * n[k + 1];
      p[a.length + k + 2] = a[k + 2] - .012 * n[k + 2]
    }
    g.dispose();
    return p
  }
  const base = pattern(ride ? 'seat' : 'standing'),
    up = ride ? pattern('air') : base;
  const cc = [],
    uv = [],
    ii = [],
    layer = sideCount * 2;
  const off = (i, j) => i + j * stride;
  for (let side = 0; side < 2; side++) {
    const o = side * layer;
    const quad = (a, b, c, d, rev = false) => ii.push(...(!!side === rev ? [o + a, o + c, o + b, o + a, o + d, o + c] : [o + a, o + b, o + c, o + a, o + c, o + d]));
    for (let l = 0; l < 2; l++)
      for (let j = 0; j <= rows; j++)
        for (let i = 0; i <= cols; i++) {
          const k = off(i, j) + l * sideCount;
          const pleat = i === 4 || i === 17 ? 1 - .205 * smooth((j - 3) / 11) : 1;
          const border = i === 0 || i === cols || j === rows;
          const col = l ? (j === rows ? '#847381' : '#514350') : (border ? '#a18a94' : i === 1 ? '#fffaf3' : coatPearl);
          cc.push(...tint(col, pleat));
          uv.push(i / cols, j / rows);
          if (j < rows && i < cols) quad(k, k + stride, k + stride + 1, k + 1, !!l);
          if (l) continue;
          if (j < rows && (i === 0 || i === cols)) quad(k, k + sideCount, k + sideCount + stride, k + stride, i === cols);
          if (i < cols && (j === 0 || j === rows)) quad(k, k + 1, k + sideCount + 1, k + sideCount, j === rows)
        }
  }
  const g = geom(new Float32Array(layer * 6), uv, cc, ii);
  const mesh = node(chest, g, 'silk', true, 'Dress coat • split tails');
  g.boundingSphere = new T.Sphere(V(0, -.215, -.23), 1.14);
  const a = g.attributes.position;
  a.setUsage(T.DynamicDrawUsage);
  g.attributes.normal.setUsage(T.DynamicDrawUsage);
  const half = base.length;
  let last = NaN,
    wind = 0,
    swing = 0,
    bob = 0,
    vel = 0;

  function drape(t, {
    drive,
    lean,
    boost,
    air,
    hang
  }) {
    const gap = t - last,
      reset = !Number.isFinite(gap) || gap < 0 || gap > .35;
    const power = ride ? clamp(drive * .61 + .34 * boost) : 0,
      target = clamp(lean, -1, 1);
    const dt = reset ? 0 : min(.09, gap);
    last = t;
    if (reset) {
      wind = power;
      swing = target;
      bob = air;
      vel = 0
    }
    wind = damp(wind, power, 6.5, dt);
    swing = damp(swing, target, 7.1, dt);
    for (let d = dt; d > 1e-6;) {
      const h = min(.014, d);
      vel += ((air - bob) * 103 - vel * 13.6) * h;
      bob += vel * h;
      d -= h
    }
    const rebound = clamp(bob - air, -.55, .55);
    const f = smooth(hang),
      p = a.array,
      drift = swing * mix(.046, .071, f);
    for (let j = 0; j <= rows; j++) {
      const v = j / rows,
        bend = v * v;
      const pulse = sin(t * 4.37 - v * 3.4);
      const xShift = (drift + .013 * wind * pulse) * bend;
      const lift = (.091 * wind + .048 * rebound) * bend;
      for (let i = 0; i <= cols; i++) {
        const u = i / cols,
          tail = smooth((u - .08) / .69);
        const wave = .013 * wind * sin(t * 5.71 - v * 2.33 + u * 5.86) * bend;
        const flare = (.026 * wind + .014 * rebound) * bend * sin(PI * u);
        for (let k = off(i, j) * 3; k < half; k += 3 * sideCount) {
          const x = mix(base[k], up[k], f) + flare;
          const y = mix(base[k + 1], up[k + 1], f) + lift * (.23 + .77 * tail);
          const z = mix(base[k + 2], up[k + 2], f) - .064 * wind * bend * tail;
          p[k] = -x + xShift;
          p[k + 1] = y + wave;
          p[k + 2] = z;
          p[k + half] = x + xShift;
          p[k + half + 1] = y - wave;
          p[k + half + 2] = z
        }
      }
    }
    a.needsUpdate = true;
    g.computeVertexNormals();
    // 双扣背袢在开衩起点上方。坐姿向上提至鞍座前，保留后摆开口。
    const k = off(cols, ride ? 3 : 8) * 3;
    band.position.set((p[k] + p[k + half]) * .5, p[k + 1] + (ride ? .009 : 0), p[k + 2] - .01);
    band.rotation.x = ride ? mix(-.94, -.24, f) : -.15
  }
  drape(0, {
    drive: 0,
    lean: 0,
    boost: 0,
    air: 0,
    hang: 0
  });
  if (ride) return drape;
  // 独立静态预览无需逐帧计算褶皱。
  mesh.name = 'Dress coat • standing tails'
}
outfitMotion.set('dressCoat', makeGreatcoat);

;
