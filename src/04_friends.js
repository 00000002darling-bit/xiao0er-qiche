// src/friends.js
// 邀约伙伴和城市饰品。坐姿原点在后座垫上，站姿原点在两脚之间。局部 +Z 朝前。
const cityFriendArt = {
  hiro: ['广', '#292944', '#68a4b8', 1, 4],
  goro: ['五郎', '#dbb35e', '#888649', 1.062, 2],
  mitsuru: ['满', '#64524c', '#64867a', 1.056, 6],
  zorome: ['纯位数', '#bd8a4c', '#9874c9', .99, 8],
  futoshi: ['太', '#9c5744', '#665851', .97, 0]
};

function cityTuckHair(rider, on) {
  const tail = rider.head.getObjectByName('Sakura veil');
  if (tail) tail.userData.pillion = !!on
}

// 广只从新建的 02 中立姿势取骨架。绝不读取驾驶员当前的衣柜、材质或姿态。
function makeHiro02(compact) {
  const {
    root,
    hips,
    chest,
    head,
    arms,
    hands,
    limbs,
    tex
  } = makeRider(false, 'original', compact);
  const legs = limbs[0].thigh.parent,
    face = head.getObjectByName('Face');
  // 独立的头脸和双手已经合批，无需复制缓存的只读材质。头部保留眼部 UV、耳朵和轮廓。
  root.clear().add(hips, legs, ...hands);
  root.name = '广';
  chest.clear().add(head, ...arms);
  head.clear().add(face);
  for (const arm of arms) arm.clear();
  for (const {
      thigh,
      lower,
      shoe
    }
    of limbs) {
    thigh.clear().add(lower);
    lower.clear().add(shoe);
    shoe.clear()
  }
  return {
    root,
    hips,
    chest,
    head,
    arms,
    hands,
    limbs,
    tex
  }
}

function makeCityFriend(id, seated = true, compact = false) {
  const {
    shell,
    orb,
    sweep,
    rod,
    ring
  } = modelPrimitives(compact);
  const [name, hair, eyes, size, i] = cityFriendArt[id];
  const hiro = id === 'hiro',
    broad = i === 0,
    blond = i === 2,
    calm = i === 6,
    curl = i === 8;
  const rig = hiro ? makeHiro02(compact) : null;
  const root = rig?.root || group(null, name),
    spine = rig?.chest || group(root, 'Spine', 0, seated ? .106 : .872, 0);
  const chest = group(spine, 'School blazer'),
    head = rig?.head || group(spine, 'Head', 0, .566, 0),
    feet = [],
    arms = [];
  const warm = skin,
    w = broad ? 1.262 : 1,
    navy = hiro ? '#31304b' : '#292e3e',
    seam = '#161a2b',
    lapel = '#353a4b',
    shirt = '#fffbf8';
  // 乘坐与站姿保持同一体型。座椅间距和关节位置负责避让。
  root.scale.setScalar(size);
  if (!rig) head.scale.set(broad ? 1.094 : 1.047, 1, 1);
  const c = rig?.tex.image || makeCanvas(512, 384),
    ctx = c.getContext('2d'),
    tex = rig?.tex || canvasTexture(c);
  const ellipse = (a, b, d, e, col, tilt = 0) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(a, b, d, e, tilt, 0, TAU);
    ctx.fill()
  };
  const line = (d, col, size) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = size;
    ctx.stroke(new Path2D(d))
  };

  function expression(shut) {
    const zoom = c.width / 512;
    ctx.setTransform(zoom, 0, 0, zoom, 0, 0);
    ctx.clearRect(0, 0, 512, 384);
    ctx.translate(256, 305);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.scale(s, 1);
      ctx.translate(hiro ? 97.5 : 98, hiro ? -132.5 : -132);
      const flush = ctx.createRadialGradient(23, 39, 1, 23, 39, 56);
      flush.addColorStop(0, hiro ? '#ff848436' : '#ff74744b');
      flush.addColorStop(1, '#ff9a9100');
      ellipse(23, 39, 61, 53, flush);
      for (let j = 0; j < 3; j++) line('M' + (13 + j * 10) + ' 41l-4 6', '#eb8f8894', 1.25);
      line(broad ? 'M-29 -69Q-1 -83 26 -71' : calm || curl ? 'M-41 -68Q-4 -84 39 -81' : 'M-44 -78Q-5 -93 40 -81', '#5d3d4f', broad ? 16 : 5);
      if (shut) line('M-47 3Q-4 -28 50 2', '#462b38', 7);
      else {
        // 复用原游戏的扁弧上睑、下弧眼白和瞳孔投影，各人眼尾保留差异。
        const y = hiro ? -13 : i === 6 ? -14 : blond ? -18 : i === 0 ? -19 : -22;
        ctx.save();
        if (hiro) ctx.scale(1, 1.08);
        if (broad) ctx.scale(.71, .89);
        if (i === 6 || i === 8) ctx.rotate(-.104);
        const mask = new Path2D('M-53 ' + y + ' Q-17 ' + (y - 10) + ' 56 ' + y + ' Q47 31 3 33 Q-43 33 -53 ' + y + 'Z');
        ctx.fillStyle = '#fff8f3';
        ctx.fill(mask);
        ctx.strokeStyle = '#9b5053';
        ctx.lineWidth = 1.55;
        ctx.stroke(mask);
        ctx.save();
        ctx.clip(mask);
        ellipse(0, -1, 35, 38, '#302738');
        const g = ctx.createLinearGradient(0, -31, 0, 36);
        g.addColorStop(0, '#1b2334');
        g.addColorStop(.45, '#3c4557');
        g.addColorStop(.72, eyes);
        g.addColorStop(1, '#e2f6e5');
        ellipse(0, -1, 32.5, 36, g);
        ellipse(0, -3, 6.6, 12, '#252738');
        ellipse(0, 21, 19, 8, '#f3fff15c');
        ellipse(-s * 18, -5, 4.7, 4.3, '#fffcf8cf');
        ellipse(s * 14, 13, 2.1, 2, '#fffbecbd');
        ctx.restore();
        ctx.translate(0, y);
        ctx.fillStyle = '#49243c48';
        ctx.fill(new Path2D('M-55 0 Q-5 -6 55 0 L48 11Q-2 6-51 12Z'));
        ctx.fillStyle = '#382331';
        ctx.fill(new Path2D(hiro ? 'M-55 2 Q-53 -9 -27 -10 L62 -10 L50 3 Q-5 -1 -55 2Z' : 'M-59 5 Q-45 -16 17 -14Q51 -14 63 -8L56 5Q14 -3 -59 5Z'));
        if (!hiro) line('M-47 -8 Q-5 -23 52 -13', '#643342', 1.65);
        ctx.restore()
      }
      ctx.restore()
    }
    line('M-2 -85h3', '#d28676', 2);
    if (curl) {
      ellipse(0, -45, 26, 14, '#84384b');
      ellipse(0, -38, 15, 6, '#ff9496');
      ctx.fillStyle = '#fffcf8';
      ctx.fill(new Path2D('M10 -55h10l-5 7Z'))
    } else line(hiro ? 'M-19 -46Q-2 -33 19 -47' : i === 6 ? 'M-10 -43q10 3 22 -1' : 'M-15 -47Q-2 -34 17 -48', '#a44651', 3);
    tex.needsUpdate = true
  }
  let closed = false;
  expression(false);
  if (!rig) shell(head, [
      [0, .02, .025, .18],
      [.013, .165, .179, .143],
      [.042, hiro ? .3 : .289, .312, .081],
      [.094, hiro ? .372 : .354, .405, .051],
      [.17, hiro ? .414 : .395, .423, .05],
      [.231, .414, .409, .037],
      [.366, .42, .417, .023],
      [.56, .428, .37, .018],
      [.775, .32, .292, .015],
      [.887, .11, .12, 0],
      [.895, .006, .01, 0]
    ], warm, toon('skin', tex), true, 40, 2, .798,
    (X, y, z, a) => [X, y, z, blend(warm, '#edaa9f', .27 * smooth((abs(X) - .32) / .11) + .44 * smooth((y - .254) / .09)), abs(a) > 1.32 ? .5 + Math.sign(a) * .495 : .5 + X, 1 - (.5957 - y) / .75]);
  // 发束沿头球曲面展开。金发和栗发在耳后留出深色的短发层。
  const baseHair = blond ? '#605042' : broad ? '#613b3b' : blend(hair, '#291d2e', .19);
  const topHair = hiro ? '#393351' : blend(hair, '#ffead5', .112),
    outline = blend(hair, '#241529', .45);
  node(head, grid(compact ? 32 : 52, compact ? 14 : 22, (u, v) => {
    const a = (u - .5) * TAU,
      back = smooth((abs(a) - .75) / .93);
    const t = .001 + (1 - v) * mix(broad ? 1.19 : calm ? 1.31 : hiro ? 1.076 + .124 * cos(5 * a) : 1.49, hiro ? 2.89 : 2.57, back);
    return [.502 * sin(a) * sin(t), .487 + .511 * cos(t), -.024 + .508 * cos(a) * sin(t),
      blend(baseHair, hair, smooth((1.57 - t) * 8))
    ]
  }, hair, true), 'hair', true);
  if (!rig)
    for (const s of [-1, 1]) {
      orb(head, s * .408, .178, .09, .081, .102, .069, warm, 'skin', true, 12);
      orb(head, s * .449, .178, .129, .034, .054, .019, '#f6b9a9', 'skin', false, 10)
    }
  // 以额间为 0 弧度、后脑为 π。末梢可以偏向一侧，独立控制外翻和分缝。
  function lock(a, width, tip, drift, flare = 0, lift = 0, tone = hair, step = 0) {
    const crown = 1.011 + .021 * step;

    function at(u, v, offset = 0) {
      const edge = 2 * u - 1,
        n = 1 - v,
        roll = smooth((n - .37) / .63);
      const lobe = 1 - .998 * n ** (hiro ? 3.35 : 5),
        alpha = a + edge * width * lobe + drift * roll;
      const y = mix(crown, tip, n * n) + lift * n ** 8;
      const r = sqrt(max(.00001, (crown - .49) ** 2 - (y - .49) ** 2)) + min(n * 2, 1) * (.009 + .027 * (1 - edge * edge) * lobe) + flare * n ** 7 + offset;
      const c = blend(tone, topHair, .35 * v + .27 * smooth((1 - abs(edge)) * .85));
      const dark = .29 * (abs(edge) ** 5) + .16 * n ** 6;
      return [r * sin(alpha), y, r * cos(alpha) - .024, blend(c, outline, dark)]
    }
    node(head, grid(compact ? 5 : 7, compact ? 9 : 14, (u, v) => at(u, v), tone), 'hair');
    const edge = drift < 0 ? 0 : 1;
    sweep(head, Array.from({
      length: 8
    }, (_, j) => {
      const v = .005 + .109 * j;
      return [...at(edge, v, .001).slice(0, 3), .001 + .0028 * sin(v * PI)]
    }), outline, 'hair', false, 5, 1);
    if (step === 0 || hiro && step > 0) {
      // 一段窄小的高光断在发束边缘，正面和背面都可读。
      node(head, grid(3, 2, (u, v) => {
        const start = 1 - sqrt((.294 + .024 * sin(a * 6.21)) / (crown - tip));
        const glint = sin(a * 8.72);
        const p = at(.38 + u * (.208 + .094 * glint), clamp(start + ((hiro ? .044 : .029) + .013 * glint) * (v - .5) * (.58 + .42 * sin(PI * u)) - .008 * u), .005);
        return [p[0], p[1], p[2], blend(tone, '#fff2df', hiro ? .17 : blond ? .34 : .18)]
      }, tone), 'hair')
    }
  }

  function tuft(path, c = hair) {
    sweep(head, path, c, 'hair', true, 10, 3)
  }
  if (hiro) {
    // 环绕耳后的内层短发，与头球相接，避免低角度露出后侧脸材质。
    node(head, grid(40, 12, (u, v) => {
      const a = 1.46 + u * (TAU - 2.92),
        q = sin(PI * u);
      const y = .45 - v * (.34 + .095 * q + .015 * sin(a * 10));
      const r = .49 - .146 * v ** 4;
      return [r * sin(a), y, r * cos(a) - .038, blend(hair, outline, .24 + .52 * v)]
    }, hair), 'hair', true);
    // 发束沿椭球经线弯曲，用闭合的椭圆截面从发根过渡到发尖。
    // 经度和高度分别控制偏分、回勾、层次；两鬓的梢端自然越过耳部。
    const lock3 = (a, end, y, w, arc, out, tone, layer, shine = false) => {
      function at(u, v) {
        const k = PI * 2 * u,
          t = 1 - v,
          tip = t ** 5;
        const lat = .065 + t * (Math.acos((y - .489) / .537) - .065);
        const angle = mix(a, end, t * t) + arc * sin(PI * t) * t * 1.85;
        const radius = sin(lat),
          width = w * (.05 + .95 * sin(PI * t * .81)) * (1 - t ** 6);
        const h = .489 + .537 * cos(lat),
          d = cos(k) * width * .46;
        const r = (.509 + layer) * radius + out * tip + d * radius;
        const side = sin(k) * width;
        const shade = .6 * max(0, cos(k)) ** 2 + .16 * (1 - t);
        const col = blend(outline, tone, shade + .18);
        const band = shine && cos(k) > .34 && h > .696 + .038 * cos(angle * 5) && h < .766 + .038 * cos(angle * 5);
        return [r * sin(angle) + side * cos(angle), h + d * cos(lat), r * cos(angle) - .019 - side * sin(angle),
          band ? blend(col, '#bbabd9', .27) : col
        ]
      }
      node(head, grid(compact ? 8 : 12, compact ? 16 : 25, at, tone, true), 'hair', true)
    };
    const indigo = '#433b63',
      blue = '#363458',
      shadowHair = '#2a2848';
    for (const side of [-1, 1]) {
      // 后颈碎发、耳后低层、从分线斜向覆盖的长层。
      const strand = (a, end, y, w, bend, out, c, l, shine) => lock3(side * a, side * end, y, w, side * bend, out, c, l, shine);
      strand(2.44, 2.96, .005, .159, -.18, .022, shadowHair, .003);
      strand(2.05, 2.34, .055, .153, .08, .077, hair, .002);
      strand(1.73, 1.97, .044, .159, -.07, .087, blue, .002);
      strand(1.61, 1.56, .115, .12, .07, .042, hair, .007);
      strand(2.97, 2.47, .096, .171, .21, .075, blue, .035, true);
      strand(1.86, 2.08, .176, .134, -.25, .077, indigo, .033, true);
      strand(1.41, 1.79, .238, .142, -.24, .119, blue, .031, true);
      strand(1.32, 1.398, .343, .139, -.36, .117, indigo, .024);
      strand(.94, 1.22, .164, .123, .13, .027, shadowHair, .011);
      strand(.68, .79, .156, .131, .18, .019, blue, .024, true);
      // 向外翘起的两片短鬓发。
      tuft([
        [side * .411, .636, .034, .073],
        [side * .502, .476, .034, .078],
        [side * .592, .427, .022, .038],
        [side * .686, .478, .008, .001]
      ], blue);
      tuft([
        [side * .42, .469, -.125, .082],
        [side * .512, .339, -.137, .062],
        [side * .569, .261, -.146, .033],
        [side * .637, .234, -.157, .001]
      ], hair)
    }
    lock3(2.51, 3.354, .109, .185, .08, .082, indigo, .042, true);
    lock3(3.33, 3.93, .222, .156, -.325, .079, blue, .046, true);
    lock3(-.09, -.61, .343, .121, .119, .006, blue, .013);
    lock3(-.62, -.72, .275, .115, .086, -.01, hair, .012, true);
    lock3(.22, .602, .328, .132, .041, -.01, indigo, .012, true);
    lock3(.394, .773, .235, .116, .006, .016, blue, .026);
    lock3(.136, -.121, .252, .147, .155, -.019, indigo, .028, true);
  } else {
    const n = 15;
    for (let j = 0; j < n; j++) {
      const a = 1.06 + (TAU - 2.12) * j / (n - 1),
        s = a < PI ? 1 : -1,
        wiggle = .038 * sin(5.7 * j);
      const taper = blond ? .322 : broad ? .394 - .106 * smooth((abs(sin(a * .5)) - .47) / .48) : calm ? .135 : .067;
      const turn = curl ? s * .222 : blond ? s * .174 : broad ? s * .109 * sin(a * 2.13) : .129 * sin(j * 7.28);
      lock(a, .215, taper + wiggle, turn, curl ? .194 : blond ? .134 : broad ? .044 : .113, curl ? .057 : 0, j % 2 ? hair : blend(hair, topHair, .19));
      if ((broad || id === 'hiro') && j > 1 && j < 13 && j % 2 === 0) {
        // 耳后短层与外挑发梢，跟车视角下保留发际线和颈部留白。
        lock(a - .063, .25, (broad ? .193 : .283) + wiggle, .106 * s, broad ? .037 : .128, 0,
          blend(hair, baseHair, broad ? .55 : .13), broad ? -.19 : .57)
      }
      if (curl || blond || calm) lock(a + .018, .217, (curl ? .32 : blond ? .51 : .308) + wiggle, turn + s * .087, curl ? .172 : blond ? .104 : .082, curl ? .114 : .012, hair, .034)
    }
    // 刘海的每束分别给定末端高度。太中分，满露额，广的额间保留长尖。
    const fringe = (
      broad ? [.394, .409, .502, .703, .502, .409, .394] :
      blond ? [.308, .397, .422, .32, .356, .306, .4] :
      calm ? [.43, .555, .592, .528, .614, .572, .456] :
      curl ? [.235, .323, .432, .298, .384, .401, .29] : [.213, .353, .39, .218, .354, .334, .194]
    );
    for (let j = -3; j <= 3; j++) {
      const s = j < 0 ? -1 : 1;
      const turn = blond ? (j < -1 ? -.15 : .269) : calm ? .072 : curl ? s * .331 : broad ? s * .156 : j === 0 ? -.09 : s * .083;
      lock(j * .276, .224, fringe[j + 3], turn, curl ? .144 : blond ? .086 : .043, curl && abs(j) > 1 ? .12 : 0, j % 2 ? hair : topHair)
    }

  }
  if (curl)
    for (const s of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const y = .733 - k * .158,
          depth = .226 - .186 * k;
        tuft([
          [s * .312, y + .071, depth, .034, .024],
          [s * .421, y - .031, depth, .083, .067],
          [s * .516, y - .12, depth, .079, .088],
          [s * (.639 + .033 * (k === 1)), y - .02, depth, .002, .001]
        ], k === 1 ? topHair : hair)
      }
    }
  if (blond || calm || curl) {
    if (blond) {
      tuft([
        [0, .916, .04, .075, .086],
        [-.023, 1.06, .083, .057, .055],
        [.099, 1.206, .054, .002, .002]
      ]);
      tuft([
        [-.083, .914, 0, .096],
        [.063, 1.027, -.03, .055],
        [.289, 1.105, -.034, .003]
      ])
    }
    if (curl) tuft([
      [-.04, .942, .074, .036],
      [-.081, 1.071, .065, .054],
      [0, 1.187, .047, .039],
      [.184, 1.27, .023, .001]
    ]);
    if (!curl)
      for (const s of [-1, 1])
        for (let k = 0; k < 3; k++) {
          const h = .951 - k * .124;
          tuft([
            [s * .19, h - .116, .011, .097, .086],
            [s * (.278 + .084 * k), h - .052, .038, .062, .063],
            [s * (.391 + .097 * k), h + (calm ? .034 : -.032), -.041, .001, .002]
          ], k % 2 ? hair : topHair)
        }
  }
  if (blond) {
    const frame = '#333159';
    for (const s of [-1, 1]) {
      const mount = group(head, 'Glasses', s * .191, .267, .468);
      mount.rotation.y = s * .333;
      sweep(mount, [
        [-.156, .044, 0, .014],
        [0, .076, 0, .017],
        [.156, .049, 0, .014],
        [.139, -.048, 0, .01],
        [0, -.084, 0, .009],
        [-.139, -.048, 0, .01],
        [-.156, .044, 0, .014]
      ], frame, 'silk', false, 8, 4);
      rod(head, [s * .338, .304, .415], [s * .463, .283, .114], .014, frame);
      orb(head, s * .338, .31, .422, .017, .017, .017, '#f7d19d', 'silk', false, 9)
    }
    sweep(head, [
      [-.052, .284, .518, .013],
      [0, .308, .523, .011],
      [.052, .284, .518, .013]
    ], frame, 'silk', false, 7, 3)
  }
  pack(head);
  // 深蓝短西装、白衬衫和斜纹领带。后身缝和双开衩在跟车镜头里也能看见。
  shell(chest, [
    [-.103, .164, .142],
    [-.077, .249, .186],
    [.053, broad ? .27 : .254, .178],
    [.18, broad ? .259 : .22, .154],
    [.334, broad ? .243 : .233, .167],
    [.445, .25, .143],
    [.498, .191, .122],
    [.52, .087, .081]
  ], navy, 'silk', true, 28, 3, .818);
  shell(chest, [
    [.466, .118, .103],
    [.506, .124, .123],
    [.564, .092],
    [.598, .087]
  ], warm, 'skin', false, 20, 1);
  shell(chest, [
    [.476, .125, .125],
    [.512, .129, .126],
    [.555, .104, .111]
  ], shirt, 'silk', true, 22, 2, .9);
  sweep(chest, [
    [0, -.073, -.187, .004],
    [0, .06, -.182, .003],
    [0, .188, -.157, .003],
    [0, .337, -.17, .003],
    [0, .481, -.136, .004]
  ], seam, 'silk', false, 6, 3);
  for (const s of [-1, 1]) {
    const side = (pts, c, edge = false) => patch(chest, pts.map(([x, y, z]) => [s * x, y, z]), c, 'silk', edge);
    side([
      [0, .168, .175],
      [.069, .32, .18],
      [.114, .472, .131],
      [0, .503, .15]
    ], shirt);
    side([
      [0, .157, .179],
      [.17, .374, .151],
      [.131, .396, .165],
      [.163, .437, .141],
      [.099, .512, .126],
      [.061, .366, .184]
    ], lapel, true);
    side([
      [0, .513, .155],
      [.091, .554, .107],
      [.129, .485, .152],
      [.055, .422, .193]
    ], shirt, true);
    sweep(chest, [
      [s * .114, -.07, -.17, .003],
      [s * .112, .024, -.17, .003],
      [s * .133, .09, -.151, .002]
    ], seam, 'silk', false, 6, 2);
    sweep(chest, [
      [s * .067, .092, .182, .012, .006],
      [s * .143, .083, .155, .012, .006],
      [s * .203, .076, .109, .012, .006]
    ], lapel, 'silk', false, 7, 3)
  }
  patch(chest, [
    [-.019, .459, .196],
    [-.036, .269, .196],
    [0, .174, .186],
    [.036, .269, .196],
    [.019, .459, .196]
  ], '#202c50');
  patch(chest, [
    [-.04, .494, .196],
    [-.021, .453, .205],
    [.021, .453, .205],
    [.04, .494, .196],
    [0, .514, .165]
  ], '#273451', 'silk', true);
  for (let j = 0; j < 3; j++) {
    const x = .022 + .005 * j,
      y = .409 - .067 * j;
    patch(chest, [
      [-x, y - .029, .206],
      [-x, y - .009, .206],
      [x, y + .021, .206],
      [x, y + .002, .206]
    ], hiro ? '#c4595d' : '#a14c75');
    rod(chest, [-x, y - .006, .207], [x, y + .024, .207], .003, '#a8b2cd', 'silk', false, 6)
  }
  if (hiro) {
    for (const h of [.029, .14]) orb(chest, 0, h, .186, .026, .026, .015, '#f3c393', 'chrome', true, 12);
    for (const s of [-1, 1]) softBox(chest, .149 * s, .048, .143, .128, .054, .02, .009, lapel, 'silk', true)
  } else orb(chest, 0, .114, .179, .021, .021, .01, '#a8a0a5', 'chrome', true, 10);
  chest.scale.set(w, 1, broad ? 1.16 : 1);
  pack(chest);
  // 沿每段裤管做独立格纹，膝盖弯曲时保持朝向。
  const check = (p, rows) => {
    const mesh = sweep(p, rows, hiro ? '#514e74' : '#506987', tartan02(), true, compact ? 12 : 20, compact ? 2 : 3, 1, .89);
    const uv = mesh.geometry.attributes.uv;
    for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j) * .375, uv.getY(j) * .95)
  };
  const joints = [];

  function loafer(shoe, s) {
    shoe.rotation.y = s * .087;
    softBox(shoe, 0, .023, .041, .202, .043, .305, .02, '#30262c', 'silk', true, 18);
    shell(shoe, [
      [.034, .099, .151, .041],
      [.071, .104, .15, .039],
      [.106, .093, .125, .023],
      [.135, .093, .093, 0],
      [.139, .083, .085, -.005]
    ], hiro ? '#704331' : '#533b34', 'silk', true, 20, 2, .73);
    sweep(shoe, [
      [-.086, .083, .096, .012],
      [0, .116, .083, .016],
      [.086, .083, .096, .012]
    ], '#775548', 'silk', false, 7, 3)
  }
  for (const s of [-1, 1]) {
    const hip = s * .137 * w;
    if (rig) {
      const k = s > 0 ? 1 : 0,
        {
          thigh,
          lower: kneeBone,
          shoe: ankleBone
        } = rig.limbs[k];
      const upper = group(thigh, 'Trouser'),
        lower = group(kneeBone, 'Shin');
      const shoe = group(ankleBone, 'Loafer', 0, -rig.hips.position.y - kneeBone.position.y - ankleBone.position.y, 0);
      check(upper, [
        [0, .046, 0, .068],
        [0, 0, 0, .11],
        [0, -.152, 0, .119],
        [0, -.322, 0, .107],
        [0, -.414, 0, .102],
        [0, -.456, 0, .057]
      ]);
      check(lower, [
        [0, .06, 0, .05],
        [0, .013, 0, .104],
        [0, -.129, 0, .107],
        [0, -.286, 0, .101],
        [0, -.337, 0, .104],
        [0, -.361, 0, .096]
      ]);
      if (!seated) shoe.position.y -= .007;
      loafer(shoe, s);
      const arm = rig.arms[k],
        hand = rig.hands[k],
        fore = group(root, 'Cuff');
      if (seated) {
        arm.quaternion.identity();
        arm.scale.setScalar(1);
        shell(arm, [
          [-.323, .022],
          [-.292, .083],
          [-.12, .09],
          [0, .092],
          [.05, .067],
          [.073, .023]
        ], navy, 'silk', true, 16, 2);
        shell(fore, [
          [-.275, .071],
          [-.267, .085],
          [-.063, .079],
          [.018, .078],
          [.055, .032]
        ], navy, 'silk', true, 16, 2);
        rod(fore, [0, -.266, 0], [0, -.297, 0], .074, shirt, 'silk', true, 16);
        for (let j = 0; j < 2; j++) orb(fore, .079 * s, -.227 + j * .047, .009, .009, .015, .014, '#f6c496', 'chrome', true, 10)
      } else {
        // 中立姿势由 makeRider 定位肩膀和手。以原袖轴为局部 +Y。
        shell(arm, [
          [-.111, .029],
          [-.046, .08],
          [.127, .095],
          [.764, .088],
          [.92, .099],
          [.93, .091]
        ], navy, 'silk', true, 18, 2);
        shell(arm, [
          [.93, .089],
          [.987, .092],
          [1, .087]
        ], shirt, 'silk', true, 16, 1);
        for (let j = 0; j < 2; j++) orb(arm, -s * .081, .81 - j * .093, .049, .014, .029, .016, '#f6c496', 'chrome', true, 10)
      }
      for (const piece of [upper, lower, shoe, arm, fore]) pack(piece);
      joints.push({
        s,
        arm,
        hand,
        fore,
        upper,
        lower,
        shoe,
        thigh,
        kneeBone,
        ankleBone,
        shoulder: arm.position.clone(),
        pelvis: thigh.position,
        ankle: V(),
        knee: V(),
        elbow: V(),
        start: V(),
        sole: V()
      });
      continue
    }

    if (!seated) {
      const arm = group(spine, 'Sleeve', s * .213 * w, .412, .006);
      arms.push(arm);
      sweep(arm, [
        [.004 * s, .058, 0, .025],
        [.026 * s, -.008, .014, .086],
        [.06 * s, -.182, .018, .08],
        [.072 * s, -.342, .046, .074],
        [.07 * s, -.462, .065, .078]
      ], navy, 'silk', true, 15, 4, 1);
      rod(arm, [.07 * s, -.462, .065], [.07 * s, -.496, .071], .071, shirt, 'silk', true, 16);
      for (let j = 0; j < 2; j++) orb(arm, .143 * s, -.433 + j * .045, .062, .007, .013, .013, '#bdb3a5', 'chrome', false, 9);
      orb(arm, .07 * s, -.55, .079, .067, .069, .067, warm, 'skin', true, 14);
      orb(arm, .024 * s, -.54, .113, .031, .034, .047, warm, 'skin', false, 10);
      pack(arm);
      const upper = group(root, 'Tartan pants', 0, .869, 0),
        low = group(root, 'Shin', hip, .459, .01);
      feet.push(low);
      check(upper, [
        [hip, .003, 0, .101],
        [hip, -.125, .005, .113],
        [hip, -.31, .011, .098],
        [hip, -.416, .012, .093],
        [hip, -.47, .011, .061]
      ]);
      check(low, [
        [0, .069, 0, .04],
        [0, .012, 0, .106],
        [s * .013, -.132, -.009, .108],
        [s * .016, -.272, -.023, .09],
        [s * .019, -.32, -.02, .104],
        [s * .02, -.366, -.021, .092]
      ]);
      loafer(group(low, 'Loafer', s * .019, -.459, -.019), s);
      pack(upper);
      pack(low);
      continue
    }
    // 每条手臂、裤管分为上下两节，保留肘膝转动空间。夹克、手和鞋不做拉伸。
    const upper = group(root, 'Tartan pants'),
      lower = group(root, 'Shin'),
      shoe = group(root, 'Loafer');
    const sizeFactor = broad ? 1.126 : 1;
    check(upper, [
      [0, .044, 0, .056],
      [0, 0, 0, .107 * sizeFactor],
      [0, -.074, 0, .118 * sizeFactor],
      [0, -.223, 0, .112 * sizeFactor],
      [0, -.336, 0, .104 * sizeFactor],
      [0, -.395, 0, .086 * sizeFactor],
      [0, -.414, 0, .011]
    ]);
    check(lower, [
      [0, .067, 0, .036],
      [0, .019, 0, .091 * sizeFactor],
      [0, -.008, 0, .104 * sizeFactor],
      [0, -.133, 0, .102 * sizeFactor],
      [0, -.238, 0, .09 * sizeFactor],
      [0, -.298, 0, .106 * sizeFactor],
      [0, -.345, 0, .091 * sizeFactor]
    ]);
    loafer(shoe, s);
    const arm = group(root, 'Sleeve'),
      fore = group(root, 'Cuff'),
      hand = group(root, 'Hand');
    shell(arm, [
      [-.326, .017],
      [-.306, .073],
      [-.235, .078],
      [-.123, .082],
      [-.018, .09],
      [.04, .069],
      [.061, .02]
    ], navy, 'silk', true, 15, 2);
    shell(fore, [
      [-.269, .063],
      [-.261, .079],
      [-.205, .079],
      [-.066, .074],
      [-.01, .08],
      [.032, .063],
      [.045, .021]
    ], navy, 'silk', true, 15, 2);
    rod(fore, [0, -.261, 0], [0, -.289, 0], .069, shirt, 'silk', true, 14);
    for (let j = 0; j < 2; j++) orb(fore, .076 * s, -.225 + j * .046, .004, .007, .012, .012, '#d3c59d', 'chrome', false, 9);
    orb(hand, 0, .021, 0, .073, .062, .068, warm, 'skin', true, 16);
    orb(hand, -s * .056, .012, .004, .028, .044, .05, warm, 'skin', false, 11);
    for (let j = -1; j <= 1; j++) orb(hand, s * .046, -.012, j * .034, .028, .04, .022, warm, 'skin', false, 10);
    for (const piece of [upper, lower, shoe, arm, fore, hand]) pack(piece);
    const shoulder = V(s * .209 * w, .407, .006),
      pelvis = V(hip, broad ? .113 : .105, 0);
    joints.push({
      s,
      arm,
      fore,
      hand,
      upper,
      lower,
      shoe,
      shoulder,
      pelvis,
      ankle: V(),
      knee: V(),
      elbow: V(),
      start: V()
    })
  }
  if (seated) root.traverse(m => {
    if (m.isMesh && m.name !== 'ink') m.layers.enable(1)
  });
  const inv = new T.Quaternion(),
    down = V(0, -1, 0),
    dir = V(),
    pole = V(),
    axis = V();

  function point(o, a, b, len) {
    axis.subVectors(b, a);
    o.scale.y = axis.length() / len;
    o.position.copy(a);
    o.quaternion.setFromUnitVectors(down, axis.normalize())
  }

  function solve(from, to, hinge, x, y, z, l1, l2) {
    dir.subVectors(to, from);
    const d = dir.length(),
      scale = max(1, d / (l1 + l2 - .013));
    dir.multiplyScalar(1 / d);
    pole.set(x, y, z);
    pole.addScaledVector(dir, -pole.dot(dir)).normalize();
    const a = (d * d + (l1 * l1 - l2 * l2) * scale * scale) / (2 * d);
    hinge.copy(from).addScaledVector(dir, a).addScaledVector(pole, sqrt(max(.0001, l1 * l1 * scale * scale - a * a)))
  }

  function contact(cfg, cushion) {
    const sidecar = cfg.seat[0] !== 0;
    spine.updateMatrix();
    for (const limb of joints) {
      const {
        s,
        arm,
        fore,
        hand,
        upper,
        lower,
        shoe,
        shoulder,
        pelvis,
        knee,
        ankle,
        elbow,
        start
      } = limb;
      const idx = s > 0 ? 1 : 0;
      // 将真实车架触点变换到各角色自身骨骼空间。身高、座椅宽度和腹部厚度不改变抓握位置。
      hand.position.fromArray(cfg.hands[idx]).sub(root.position).multiplyScalar(1 / size);
      hand.rotation.y = cfg.tandem ? PI / 2 : 0;
      start.copy(shoulder).applyMatrix4(spine.matrix);
      if (rig) {
        // 手脚目标与车架保持一致，肩和髋使用副本自身的局部关节。鞋底独立保持水平。
        const {
          thigh,
          kneeBone,
          ankleBone,
          sole
        } = limb;
        start.add(rig.hips.position);
        solve(start, hand.position, elbow, s * .67, -.77, -.52, .281, .318);
        axis.subVectors(elbow, start);
        arm.scale.y = axis.length() / .278;
        arm.quaternion.setFromUnitVectors(down, axis.normalize()).premultiply(inv.copy(spine.quaternion).invert());
        point(fore, elbow, hand.position, .32);
        sole.fromArray(cfg.feet[idx]).sub(root.position);
        sole.x -= .041 * sin(shoe.rotation.y);
        sole.y -= .0015;
        sole.z -= .041 * cos(shoe.rotation.y);
        pelvis.y = rig.hips.position.y;
        ankle.copy(sole);
        ankle.y += .109;
        solve(pelvis, ankle, knee, s * cfg.knee * (sidecar || cfg.tandem ? 3.39 : 5.2), .23 + .211 * cushion, 1, -kneeBone.position.y, .353);
        thigh.quaternion.setFromUnitVectors(down, axis.subVectors(knee, pelvis).normalize());
        kneeBone.quaternion.setFromUnitVectors(down, axis.subVectors(ankle, knee).normalize());
        ankleBone.quaternion.copy(kneeBone.quaternion).invert();
        kneeBone.quaternion.premultiply(inv.copy(thigh.quaternion).invert());
        // 把鞋底从实际膝点反解回脚踝，消除触点极限附近的浮动误差。
        axis.copy(kneeBone.position).applyQuaternion(thigh.quaternion).add(pelvis);
        shoe.position.subVectors(sole, axis).sub(dir.copy(ankleBone.position).applyQuaternion(inv.copy(ankleBone.quaternion).invert()));
        continue
      }
      solve(start, hand.position, elbow, s * (broad ? .84 : .67), -.77, -.52, broad ? .294 : .281, .318);
      point(arm, start, elbow, .278);
      point(fore, elbow, hand.position, .32);
      const sole = shoe.position.fromArray(cfg.feet[idx]).sub(root.position).multiplyScalar(1 / size);
      sole.x -= .041 * sin(shoe.rotation.y);
      sole.y -= .0015;
      sole.z -= .041 * cos(shoe.rotation.y);
      ankle.copy(sole);
      ankle.y += .109;
      solve(pelvis, ankle, knee, s * (cfg.knee * 3.39 + (broad ? (sidecar ? .07 : .145) : 0)), .23 + .211 * cushion, 1, broad ? .347 : .365, broad ? .334 : .34);
      point(upper, pelvis, knee, .356);
      point(lower, knee, ankle, .34)
    }
  }
  const restSeat = seated ? ridePoseFor('base').passenger : null;

  function animate(t, lean = 0, state, seat = restSeat) {
    const blink = (t + i * .728) % 3.93 < .122;
    if (blink !== closed) {
      closed = blink;
      expression(closed)
    }
    const turn = clamp(lean, -1, 1),
      phase = i * .31,
      breath = sin(2.6 * t + phase);
    const glance = smooth((cos(.71 * t + phase) - .54) * 2.18);
    if (seated) {
      const landing = state?.shock || 0,
        air = state?.air || 0,
        speed = clamp((state?.speed || 0) / 55);
      const acceleration = clamp((state?.boost || 0) * .84 + (state?.drive?.burn ? .34 : 0));
      const impact = clamp((state?.stun || 0) * 2.6);
      const braking = state?.drive?.braking ? .114 : 0,
        protect = state?.phase && state.phase !== 'road' ? 1 : 0;
      root.position.fromArray(seat.seat);
      if (broad) root.position.z -= .036;
      if (!seat.tandem && !seat.seat[0]) root.position.y -= broad ? .012 : .009;
      // 同乘时迎风收肩。侧斗有挡风玻璃，横向转弯时不向驾驶员挤靠。
      const tuck = seat.seat[0] !== 0 ? 0 : clamp(.36 * speed + .71 * acceleration + .16 * landing) * (1 - .85 * protect);
      if (rig) rig.hips.position.y = .106;
      spine.position.y = (rig ? 0 : broad ? .105 : .102) + .004 * breath - .009 * landing - .025 * tuck;
      head.position.y = (hiro ? .57 : .566) - .044 * tuck;
      head.position.z = seat.tandem || seat.seat[0] ? 0 : -(seat.seat[2] > -1.1 ? .165 : .082) - .104 * tuck;
      spine.rotation.x = seat.pitch + .009 * breath + .019 * speed + (broad ? .143 : .179) * tuck + (broad ? .059 : .087) * acceleration + braking - .046 * air + .091 * landing + .044 * protect + .086 * impact;
      if (!seat.seat[0] && !seat.tandem) spine.rotation.x -= (rig ? .083 : 0) + .062 * landing;
      spine.rotation.z = .091 * turn;
      head.rotation.y = .026 * sin(1.63 * t + phase) - .126 * turn + .102 * glance * (1 - speed) - .16 * protect;
      head.rotation.z = -.045 * turn;
      head.rotation.x = .02 * breath - .58 * spine.rotation.x + .098 * tuck - .053 * air - .26 * protect + .047 * landing + .037 * impact;
      contact(seat, landing + .35 * impact)
    } else if (rig) {
      const rest = state?.pose === true;
      spine.position.y = rest ? 0 : .004 * breath;
      head.rotation.set(rest ? 0 : .018 * breath, rest ? 0 : .055 * sin(1.63 * t + phase) - .16 * glance - .14 * turn, rest ? 0 : .023 * sin(t * 2.01 + phase) - .036 * turn)
    } else {
      spine.position.y = .872 + .004 * breath;
      spine.rotation.x = .011 * breath;
      spine.rotation.z = .012 * breath;
      head.rotation.y = .059 * sin(1.63 * t + phase) - (calm ? .13 : .28) * glance - .14 * turn;
      head.rotation.z = .034 * sin(t * 2.01 + phase) - .036 * turn;
      head.rotation.x = .026 * breath + (curl ? .054 * sin(4.81 * t) : 0) - .023 * glance;
      for (let j = 0; j < 2; j++) {
        const s = j ? 1 : -1;
        arms[j].rotation.x = .024 * sin(3.01 * t + phase + s);
        arms[j].rotation.z = s * .046 + (broad ? .037 : 0) * s
      }
    }
  }

  function dispose() {
    root.removeFromParent();
    root.traverse(o => {
      o.geometry?.dispose();
      const mat = o.material;
      if (mat?.uniforms?.paint?.value === tex) {
        tex.dispose();
        mat.dispose()
      }
    })
  }
  animate(0);
  return {
    id,
    root,
    head,
    spine,
    joints,
    animate,
    dispose
  }
}

// 三个原有槽位，各件都在与原版骑手相同的局部坐标中制作。
const cityDecor = [{
    id: 'airsprout',
    kind: 'head',
    name: '小豆芽发夹',
    price: 8,
    color: '#81c958',
    desc: '两片嫩叶，从粉色头发里冒出头。'
  },
  {
    id: 'strawberry',
    kind: 'head',
    name: '双莓奶油',
    price: 17,
    color: '#ff5265',
    desc: '红草莓配小白花，别在耳边。'
  },
  {
    id: 'lunarbow',
    kind: 'head',
    name: '月夜蝴蝶结',
    price: 36,
    color: '#8064ca',
    desc: '紫绸缎上缀着一枚金色月牙。'
  },
  {
    id: 'catbell',
    kind: 'head',
    name: '铃铛猫耳',
    price: 58,
    color: '#52466a',
    desc: '毛绒猫耳和一对黄铜小铃铛。'
  },
  {
    id: 'peachround',
    kind: 'eyewear',
    name: '桃汽水圆镜',
    price: 14,
    color: '#c46654',
    desc: '蜜桃色细框，镜腿镶两颗珍珠。'
  },
  {
    id: 'heartframe',
    kind: 'eyewear',
    name: '心动镜框',
    price: 28,
    color: '#ec436d',
    desc: '一对草莓红爱心，藏不住笑意。'
  },
  {
    id: 'stargold',
    kind: 'eyewear',
    name: '星光金丝镜',
    price: 42,
    color: '#e6a52e',
    desc: '六角金框，眼尾停着两颗星星。'
  },
  {
    id: 'mintscarf',
    kind: 'other',
    name: '薄荷条纹围巾',
    price: 21,
    color: '#45c6ac',
    desc: '双圈针织围巾，末端有奶白小流苏。'
  },
  {
    id: 'pawbag',
    kind: 'other',
    name: '猫爪斜挎包',
    price: 45,
    color: '#f0984e',
    desc: '焦糖色小包，翻盖上印着猫爪。'
  },
  {
    id: 'camera',
    kind: 'other',
    name: '海盐小相机',
    price: 75,
    color: '#499dab',
    desc: '银边镜头、橘色快门和海蓝机身。'
  }
];
const cityDecorTemplates = new Map(),
  cityDecorFitted = new WeakMap();

function makeCityDecor({
  id,
  name,
  color,
  kind
}) {
  const p = group(null, name),
    gold = '#ffcf62',
    white = '#fff9e7',
    dark = '#493553',
    mint = '#6ac580';
  const curve = (g, pts, col, r = .008, mat = 'silk') => sweep(g, pts.map(([x, y, z]) => [x, y, z, r]), col, mat, false, 8, 2);
  const pearl = (g, x, y, z, r, c = white) => orb(g, x, y, z, r, r, r, c, 'paint', false, 10);
  const star = (g, x, y, z, r, c = gold) => patch(g, Array.from({
    length: 10
  }, (_, j) => {
    const a = j * PI / 5,
      d = r * (j % 2 ? .487 : 1);
    return [x + d * sin(a), y + d * cos(a), z]
  }), c, 'unlit', false, .006);

  function leaf(g, x, y, z, len, angle, c = mint) {
    const sprig = group(g, 'Leaf', x, y, z);
    sprig.rotation.z = angle;
    shell(sprig, [
      [0, .003, .004],
      [len * .32, len * .226, .021],
      [len * .67, len * .206, .018],
      [len, .001, .001]
    ], c, 'silk', true, 12, 3);
    curve(sprig, [
      [0, 0, .008],
      [0, len * .38, .021],
      [0, len * .79, .015]
    ], '#e5f7a5', .004)
  }
  if (id === 'airsprout') {
    const holder = group(p, 'Sprout', 0, 1.004, -.021);
    orb(holder, 0, 0, 0, .094, .028, .07, '#fdc85f', 'silk', true);
    curve(holder, [
      [0, .013, 0],
      [.018, .095, 0],
      [.015, .176, -.019]
    ], '#589952', .018);
    leaf(holder, .015, .143, -.013, .204, 1.116, color);
    leaf(holder, .015, .157, -.013, .168, -1.226, '#b0dc5b');
    pearl(holder, .024, .158, 0, .031, white)
  } else if (id === 'strawberry') {
    const clip = group(p, 'Strawberries', -.492, .636, .229);
    clip.rotation.y = -.79;
    clip.rotation.z = .18;
    for (const s of [-1, 1]) {
      const berry = group(clip, 'Fruit', s * .084, s * .036, .017);
      berry.rotation.z = s * .236;
      shell(berry, [
        [-.102, .006],
        [-.069, .053],
        [.012, .087],
        [.055, .078],
        [.079, .049],
        [.08, .001]
      ], color, 'silk', true, 16, 3);
      for (let j = 0; j < 3; j++) {
        const h = .037 - j * .044,
          r = [.087, .086, .069][j];
        for (let k = 0; k < 7; k++) {
          const a = k * TAU / 7 + .36 * j;
          orb(berry, r * sin(a), h, r * cos(a), .006, .011, .006, '#fff194', 'unlit', false, 7)
        }
      }
      for (let j = -1; j <= 1; j++) leaf(berry, 0, .065, 0, .102, j * 1.323)
    }
    for (let j = 0; j < 5; j++) pearl(clip, .036 * sin(j * TAU / 5), .093 + .036 * cos(j * TAU / 5), .096, .028);
    pearl(clip, 0, .093, .115, .026, gold)
  } else if (id === 'catbell') {
    curve(p, [
      [-.521, .59, -.017],
      [-.446, .789, -.028],
      [-.281, .943, -.032],
      [0, 1.015, -.038],
      [.281, .943, -.032],
      [.446, .789, -.028],
      [.521, .59, -.017]
    ], color, .027);
    for (const s of [-1, 1]) {
      const ear = group(p, 'Cat ear', s * .364, .84, -.026);
      ear.rotation.z = -s * .389;
      ear.rotation.y = s * .23;
      shell(ear, [
        [-.042, .152, .073],
        [.036, .163, .105],
        [.201, .095, .054],
        [.313, .035, .021],
        [.326, .001, .001]
      ], color, 'silk', true, 20, 3, .85);
      patch(ear, [
        [-.107, .05, .101],
        [0, .265, .046],
        [.107, .05, .101],
        [0, .013, .11]
      ], '#ffb1b4', 'silk', false, .032);
      const bell = group(p, 'Bell', s * .523, .573, .042);
      ring(bell, 0, .065, 0, .023, .007, gold, 'chrome', false, 14, 6);
      orb(bell, 0, 0, 0, .066, .063, .066, gold, 'chrome', true);
      ring(bell, 0, -.003, 0, .063, .006, '#ffed97', 'chrome', false, 20, 6).rotation.x = PI / 2;
      pearl(bell, 0, -.024, .059, .012, dark);
      rod(bell, [0, -.028, .06], [0, -.058, .025], .005, dark)
    }
  } else if (id === 'lunarbow') {
    const bow = group(p, 'Lunar bow', -.282, 1.014, .027);
    bow.rotation.z = .377;
    for (const s of [-1, 1]) {
      const loop = group(bow, 'Ribbon', 0, 0, 0);
      loop.rotation.z = s < 0 ? 1.36 : -1.36;
      shell(loop, [
        [.015, .043, .032],
        [.13, .115, .071],
        [.224, .134, .071],
        [.254, .103, .036],
        [.249, .003, .002]
      ], color, 'silk', true, 18, 3, .78);
      curve(loop, [
        [.005, 0, .045],
        [-.012, .108, .068],
        [.02, .17, .075],
        [.042, .225, .064]
      ], '#d1b6fa', .009);
      sweep(bow, [
        [s * .04, 0, 0, .036, .035],
        [s * .185, -.094, -.017, .049, .027],
        [s * .233, -.19, -.056, .063, .022],
        [s * .247, -.229, -.082, .069, .018]
      ], '#5a4c97', 'silk', true, 12, 3);
      star(loop, .047, .18, .084, .034)
    }
    orb(bow, 0, 0, 0, .077, .092, .082, '#5c4c9c', 'silk', true);
    sweep(bow, [
      [.014, .065, .081, .001],
      [-.044, .037, .081, .014],
      [-.051, -.022, .081, .018],
      [-.004, -.058, .081, .011],
      [.042, -.041, .081, .001]
    ], gold, 'unlit', false, 8, 4);
    star(bow, .018, .016, .083, .03)
  } else if (kind === 'eyewear') {
    const heart = id === 'heartframe',
      hex = id === 'stargold',
      frame = group(p, 'Frame', 0, .248, .518);
    const front = x => -.585 * x * x;
    for (const s of [-1, 1]) {
      // 开放式镜框随脸颊弧度弯曲。镜腿绕过鬓发，虹膜和眨眼动画均不被镜片遮住。
      const n = hex ? 6 : 40;
      const pts = Array.from({
        length: n + 1
      }, (_, j) => {
        const a = TAU * j / n,
          u = heart ? sin(a) ** 3 : cos(a);
        const v = heart ? (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a) + 2) / 16 : sin(a);
        const x = s * (.187 + .151 * u);
        return [x, .116 * v + .009 * u, front(x), heart ? .015 : .011]
      });
      sweep(frame, pts, color, 'silk', false, 9, 1);
      const end = heart ? .32 : .338,
        y = heart ? .055 : .009;
      sweep(frame, [
        [s * end, y, front(end), .011],
        [s * .39, .032, -.086, .013],
        [s * .483, .022, -.157, .012],
        [s * .514, .015, -.272, .011],
        [s * .489, -.019, -.385, .009]
      ], color, 'silk', false, 8, 3, 2);
      if (hex) {
        star(frame, s * .337, .031, -.047, .052);
        star(frame, s * .382, .057, -.063, .022, white)
      } else pearl(frame, s * end, y, front(end) + .011, .019, heart ? gold : white);
      if (!hex) curve(frame, [
        [s * .262, .084, -.033],
        [s * .272, .079, -.036],
        [s * .283, .07, -.041]
      ], '#fffaf0', .004, 'unlit')
    }
    curve(frame, [
      [-.048, .029, 0],
      [0, .048, .005],
      [.048, .029, 0]
    ], color, .012)
  } else if (id === 'mintscarf') {
    shell(p, [
      [.44, .177, .169],
      [.452, .219, .207],
      [.49, .234, .212],
      [.518, .215, .208],
      [.551, .216, .198],
      [.577, .177, .165],
      [.576, .11, .102]
    ], color, 'silk', true, 32, 3, .81);
    for (const [y, r, z, c] of [
        [.46, .231, .212, white],
        [.512, .224, .211, '#249d91'],
        [.543, .224, .204, white]
      ]) {
      const hem = ring(p, 0, y, 0, r, .009, c, 'silk', false, 36, 6);
      hem.rotation.x = PI / 2;
      hem.scale.y = z / r
    }
    const fringe = group(p, 'Fringe', -.128, .46, .168);
    fringe.rotation.z = -.139;
    sweep(fringe, [
      [0, .019, 0, .047, .025],
      [0, -.053, .05, .05, .024],
      [0, -.147, .064, .047, .017],
      [0, -.205, .082, .056, .017]
    ], color, 'silk', true, 12, 3);
    for (let j = -2; j <= 2; j++) rod(fringe, [j * .023, -.197, .082], [j * .024, -.242, .091], .008, white);
    for (let j = 0; j < 2; j++) rod(fringe, [-.05, -.153 - j * .026, .083 + j * .009], [.05, -.153 - j * .026, .083 + j * .009], .008, white)
  } else if (id === 'pawbag') {
    sweep(p, [
      [-.138, .433, -.111, .019],
      [-.153, .515, 0, .022],
      [-.126, .451, .165, .022],
      [-.033, .365, .222, .023],
      [.107, .234, .218, .023],
      [.177, .154, .19, .023]
    ], '#925433', 'silk', false, 9, 3);
    const bag = group(p, 'Kitten bag', .149, .125, .232);
    bag.rotation.y = .342;
    bag.rotation.z = .073;
    for (const s of [-1, 1]) {
      ring(bag, s * .088, .086, 0, .022, .006, gold, 'chrome', false, 14, 6);
      patch(bag, [
        [s * .104, .046, .02],
        [s * .088, .132, .022],
        [s * .025, .064, .031]
      ], color, 'silk', true)
    }
    softBox(bag, 0, 0, 0, .235, .174, .086, .034, '#9e5131', 'silk', true, 18);
    softBox(bag, 0, .021, .04, .221, .121, .041, .019, color, 'silk', true, 16);
    paw(bag, 0, .02, .063, .87, white);
    pearl(bag, 0, -.052, .05, .013, gold)
  } else if (id === 'camera') {
    const cam = group(p, 'Camera', 0, .234, .247);
    cam.rotation.x = .031;
    for (const s of [-1, 1]) {
      curve(p, [
        [s * .096, .482, -.071],
        [s * .127, .524, 0],
        [s * .125, .458, .164],
        [s * .13, .297, .246]
      ], dark, .011);
      ring(cam, s * .134, .054, 0, .018, .005, gold, 'chrome', false, 14, 6)
    }
    softBox(cam, 0, 0, 0, .28, .176, .091, .023, '#efe5dc', 'chrome', true, 16);
    softBox(cam, 0, -.011, .009, .282, .112, .092, .021, color, 'silk', false, 16);
    softBox(cam, .073, .064, .049, .072, .036, .016, .007, '#fbfcf2', 'unlit', true, 10);
    rod(cam, [-.082, .088, 0], [-.082, .108, 0], .024, '#fb8151', 'paint');
    for (const [z, r, c] of [
        [.06, .079, dark],
        [.078, .069, white],
        [.084, .062, dark],
        [.088, .042, '#234467']
      ]) {
      rod(cam, [0, -.01, z - .022], [0, -.01, z], r, c, 'paint', false, 22)
    }
    pearl(cam, -.012, .009, .092, .012, '#a9eee8')
  }
  return pack(p)
}

function fitCityDecor(rider, equipped = {}) {
  // 赛道可复用同一个 rider 对象并替换其 root。以 root 标记试穿状态，避免改错上一套衣服。
  const {
    root,
    head,
    chest
  } = rider, mounts = rider.accessories?.mounts, band = head.getObjectByName('Horn headband');
  let active = cityDecorFitted.get(root);
  if (!active) cityDecorFitted.set(root, active = new Map());
  for (const kind of ['head', 'eyewear', 'other']) {
    const entry = cityDecor.find(v => v.kind === kind && v.id === equipped?.[kind]),
      old = active.get(kind);
    // 城市试戴不改变原商店已购买或正在佩戴的物品，卸下后恢复原挂点。
    const native = mounts?.[kind === 'other' ? 'chest' : kind];
    if (native) native.visible = !entry;
    if (kind === 'head' && band && native?.children.some(o => o.userData.accessoryId === 'whiteCap')) band.visible = !!entry;
    if (old && old.userData.cityDecor === entry?.id) continue;
    if (old) {
      old.removeFromParent();
      active.delete(kind)
    }
    if (!entry) continue;
    if (!cityDecorTemplates.has(entry.id)) cityDecorTemplates.set(entry.id, makeCityDecor(entry));
    const model = cityDecorTemplates.get(entry.id).clone();
    model.userData.cityDecor = entry.id;
    if (root.name === 'Z02_Ride') model.traverse(o => {
      if (o.isMesh && o.name !== 'ink') o.layers.enable(1)
    });
    (kind === 'other' ? chest : head).add(model);
    active.set(kind, model)
  }
}

if (typeof module === 'object' && module.exports) module.exports = {
  cityDecor
};

;
