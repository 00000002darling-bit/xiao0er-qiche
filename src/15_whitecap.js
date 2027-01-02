// src/whitecap.js
// 白色军帽。以现有头骨为原点，用闭合的帽围包住发顶，独立于发箍和角。
function makeWhiteCap() {
  const obj = group(null, 'Peaked cap');
  const cream = '#fff6ed',
    fold = '#d9cbd1',
    seam = '#775962',
    peak = '#38364e';
  const phi = u => (u - .5) * TAU;
  // 帽围向后略低。帽身向一侧倾斜，外轮廓从收腰翻起到圆角顶面。
  const base = a => .745 + .031 * cos(a) - .011 * sin(a);
  const layers = [
    [.426, .435, -.014, 0, 0, '#aa93a0'],
    [.491, .492, -.012, 0, 0, '#ad919b'],
    [.492, .494, -.003, 0, 0, seam],
    [.490, .493, .003, 0, 0, cream],
    [.478, .477, .080, 0, 0, cream],
    [.476, .475, .087, 0, 0, '#e8d8d4'],
    [.480, .477, .091, 0, 0, '#956f76'],
    [.481, .479, .096, 0, 0, fold],
    [.512, .508, .148, .010, .031, cream],
    [.534, .523, .226, .010, .063, cream],
    [.531, .518, .247, .008, .070, '#e5d3d3'],
    [.523, .512, .256, .005, .070, '#96707b'],
    [.520, .509, .262, .004, .070, cream],
    [.504, .491, .275, -.002, .069, cream],
    [.434, .421, .304, -.022, .060, cream],
    [.279, .269, .332, -.038, .034, cream],
    [.115, .103, .352, -.053, .010, cream],
    [0, 0, .356, -.063, 0, cream]
  ];

  function crown(u, v) {
    const a = phi(u),
      sa = sin(a),
      ca = cos(a),
      j = Math.round(v * (layers.length - 1));
    const [w, d, h, x, tilt, tone] = layers[j], b = min(1, w / .425);
    const tuck = j === 8 ? pow(abs(sin(a + .16)), 4) : 0;
    // 两侧鬓发的根部比头顶球面稍宽，帽围在太阳穴处放量，再收回帽身。
    const ease = .047 * smooth(1 - abs(abs(a) - .91) / .48) * (1 - smooth(h / .186));
    return [x + (w + ease - .012 * tuck) * sa, .745 + h + b * (base(a) - .745) - tilt * sa - .009 * tuck,
      -.029 + (d + ease - .013 * tuck) * ca, tuck ? blend(tone, fold, tuck) : tone
    ]
  }
  node(obj, grid(64, layers.length - 1, crown, cream, true), 'silk', true);
  // 帽檐用内外两段弧线包边，弧度与帽带同心，两侧收回鬓角。
  function bill(u, v, t = 0) {
    const a = (u - .5) * 2.22,
      k = 1 - (u * 2 - 1) ** 2,
      ease = .062 * smooth(1 - abs(abs(a) - .91) / .53);
    const r = .481 + ease + (.218 * k + .012) * v;
    return [(.481 + ease + .085 * k * v) * sin(a), base(a) - .003 - (.114 * k + .012) * v - .025 * k * v * v + t,
      -.029 + r * cos(a)
    ]
  }
  const edge = [
    [0, -.019, peak],
    [1, -.019, '#20192d'],
    [1.012, -.014, '#221d31'],
    [1.012, -.006, '#282338'],
    [1, .001, '#797696'],
    [.962, 0, peak],
    [.56, 0, '#454560'],
    [0, 0, peak],
    [0, -.019, peak]
  ];
  node(obj, grid(40, edge.length - 1, (u, v) => {
    const [q, h, c] = edge[Math.round(v * (edge.length - 1))];
    return [...bill(u, q, h), c]
  }, peak, false, true), 'silk', true);
  node(obj, grid(2, 8, (u, v) => bill(.362 + .048 * u - .02 * v, .2 + .613 * v, .0035), '#8585a7'), 'silk');
  for (const s of [-1, 1]) {
    const a = 1.30 * s,
      w = group(obj, 'Band clasp', .492 * sin(a), base(a) + .039, -.029 + .494 * cos(a));
    w.rotation.y = a;
    w.rotation.x = -.149;
    softBox(w, 0, 0, 0, .069, .102, .029, .011, '#373143', 'silk', true, 12);
    orb(w, 0, 0, .017, .019, .022, .008, '#d3c6bf', 'silk', true, 12)
  }
  // 金属徽章采用四片固定色的切面，不添加环境反射。
  // 沿帽冠的鼓面走线，留两道短折光，前后倾斜方向跟随同一顶帽子。
  for (const start of [-1.48, 1.66]) {
    node(obj, grid(22, 2, (u, v) => {
      const a = start + 1.59 * u,
        ang = a / TAU + .5;
      const k = .23 + .7 * u + v * .156 * sin(u * PI),
        j = 10 - k * 2;
      const q = Math.floor(j),
        a0 = crown(ang, q / (layers.length - 1)),
        a1 = crown(ang, (q + 1) / (layers.length - 1));
      return [mix(a0[0], a1[0], j - q) + .003 * sin(a), mix(a0[1], a1[1], j - q),
        mix(a0[2], a1[2], j - q) + .003 * cos(a)
      ]
    }, '#d6c4ca', false, true), 'silk')
  }
  const badge = group(obj, 'Gold lozenge', 0, base(0) + .041, .46);
  badge.rotation.x = -.136;
  const points = [
    [0, .046, .006],
    [-.089, 0, .004],
    [0, -.046, .006],
    [.089, 0, .004]
  ];
  patch(badge, points, '#9c541f', 'silk', true);
  for (let j = 0; j < 4; j++) {
    const inset = ([x, y]) => [x * .88, y * .88, .012];
    patch(badge, [
        [0, .002, .032], inset(points[j]), inset(points[(j + 1) % 4])
      ],
      ['#ffda73', '#dd811c', '#ffaf24', '#ffed98'][j], 'unlit', false, 0)
  }
  return pack(obj)
}

;
