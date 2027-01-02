// src/rider.js

// A01 的头脸宽约 1 米，模型单位可用外部 root 等比例缩放
const pink = '#ffbdc8',
  rose = '#f598ab',
  red = '#bc3e4c',
  deepRed = '#95303f',
  ivory = '#fff0eb',
  boot = '#fff5fa',
  ink = '#392938',
  stock = '#38303c',
  skin = '#ffe0d4';

function faceArt(ctx, mood = 'idle', bl = 0, look = 0) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, 1024, 768);
  ctx.translate(512, 610);
  ctx.scale(1.024, 1.024);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const path = (s, c, w = 0) => {
      let a = new Path2D(s);
      if (w) {
        ctx.lineWidth = w;
        ctx.strokeStyle = c;
        ctx.stroke(a)
      } else {
        ctx.fillStyle = c;
        ctx.fill(a)
      }
    },
    ellipse = (x, y, w, h, c, angle = 0) => {
      ctx.beginPath();
      ctx.ellipse(x, y, w, h, angle, 0, TAU);
      ctx.fillStyle = c;
      ctx.fill()
    };
  for (let i of [-1, 1]) {
    ctx.save();
    ctx.scale(i, 1);
    ctx.translate(195, -265);
    let g = ctx.createRadialGradient(48, 78, 0, 48, 78, 119);
    g.addColorStop(0, 'rgba(255,131,131,.19)');
    g.addColorStop(1, 'rgba(255,135,128,0)');
    ellipse(48, 78, 125, 105, g);
    for (let j = -1; j < 2; j++) path(`M${48+j*16} 86 l-6 9`, 'rgba(226,99,98,.34)', 2.3);
    path('M-96 -173 Q-16 -216 69 -187', '#cc746c', 6);
    path('M118 -56 Q130 34 51 77 Q113 65 134 -53Z M92 49 l13 19 q-9 19 -18 1 L80 58Z M67 62 l9 16 q-6 22 -15 3 L56 68Z', '#dc4148');
    if (mood === 'dizzy') {
      ellipse(0, 0, 79, 78, '#fff7f4');
      ctx.beginPath();
      for (let a = 0; a < PI * 5.2; a += .13) ctx.lineTo(cos(a) * 4.9 * a, sin(a) * 4.9 * a);
      ctx.strokeStyle = '#482431';
      ctx.lineWidth = 10;
      ctx.stroke()
    } else if (mood === 'joy' || mood === 'smirk' && i === 1 || bl > .86) {
      path(mood === 'joy' ? 'M-93 15 Q-14 -86 106 9' : 'M-97 -2 Q-8 47 105 -7', '#451c2b', 14);
      path('M87 0l40 -17 -20 22Z', '#512231')
    } else {
      ctx.save();
      ctx.scale(1, 1 - bl);
      const scared = mood === 'shock' || mood === 'what',
        focus = mood === 'focus' || mood === 'smirk',
        disgust = mood === 'yuck';
      if (focus) ctx.rotate(-.24);
      if (disgust) ctx.rotate(.14);
      const y = scared ? -86 : disgust ? -14 : -40;
      let shape = `M-110 ${y} Q-45 ${y-(scared?70:16)} 119 ${y} Q99 60 6 65 Q-79 70 -110 ${y}Z`;
      path(shape, '#9b5053', 3);
      path(shape, '#fff8f3');
      ctx.save();
      ctx.clip(new Path2D(shape));
      ctx.translate(look * i * 17, 0);
      const scale = scared ? .65 : 1;
      ctx.scale(scale, scale);
      ellipse(0, -2, 70, 77, '#32313f');
      const iris = ctx.createLinearGradient(0, -69, 0, 73);
      iris.addColorStop(0, '#213744');
      iris.addColorStop(.47, '#476971');
      iris.addColorStop(.65, '#78a3a1');
      iris.addColorStop(1, '#bce0cd');
      ellipse(0, -3, 65, 73, iris);
      ellipse(0, -5, 12, 24, '#263444');
      ellipse(0, 44, 41, 17, '#bfead680');
      ellipse(-i * 43, -12, 6.8, 5.4, '#fffcf8a3');
      ctx.restore();
      path(`M-130 ${y-9} L136 ${y-9} L107 ${y+25} Q-23 ${y+9} -111 ${y+25}Z`, '#361c354f');
      path(`M-124 ${y+9} Q-95 ${y-36} 42 ${y-32} Q100 ${y-28} 141 ${y-18} L120 ${y+10} Q40 ${y-4} -124 ${y+9}Z`, '#341b27');
      path(`M-102 ${y-18} Q0 ${y-54} 113 ${y-27}`, '#622530', 3.4);
      ctx.restore()
    }
    ctx.restore()
  }
  ellipse(0, -165, 4.2, 3.5, '#e8927c');
  if (mood === 'shock' || mood === 'dizzy' || mood === 'joy' || mood === 'what') {
    const w = mood === 'what' ? 13 : mood === 'joy' ? 51 : 36;
    ellipse(0, -86, w, 36, '#773141');
    ellipse(0, -69, w * .7, 15, '#f88e98')
  } else if (mood === 'smirk' || mood === 'proud') path('M-26 -93 Q4 -67 41 -110', '#a84445', 5);
  else if (mood === 'yuck') path('M-37 -79 Q-20 -112 0 -84 Q22 -111 37 -80', '#bc4745', 5);
  else path('M-21 -85 Q-4 -100 0 -98 Q5 -100 21 -85', '#d75c56', 4);
  ctx.restore()
}

function buildHead(p, updo = false, compact = false) {
  const {
    shell,
    orb
  } = modelPrimitives(compact);
  const head = group(p, 'Head'),
    c = makeCanvas(1024, 768),
    tex = canvasTexture(c),
    ctx = c.getContext('2d');

  function express(mood, blink, look) {
    faceArt(ctx, mood, blink, look);
    tex.needsUpdate = true
  }
  express('idle', 0, 0);
  const face = group(head, 'Face');
  shell(face, [
      [0, .02, .025, .18],
      [.013, .165, .179, .143],
      [.042, .289, .312, .081],
      [.094, .354, .405, .051],
      [.17, .395, .423, .05],
      [.231, .414, .409, .037],
      [.366, .42, .417, .023],
      [.56, .428, .37, .018],
      [.775, .32, .292, .015],
      [.887, .11, .12, 0],
      [.895, .006, .01, 0]
    ], skin, toon('skin', tex), true, 80, 3, .798,
    (x, y, z, a, v, l) => [x, y, z, blend(skin, '#edaa9f', .27 * smooth((abs(x) - .32) / .11) + .44 * smooth((y - .254) / .09)), abs(a) > 1.32 ? .5 + (a < 0 ? -.495 : .495) : .5 + x, 1 - (.5957 - y) / .75]);
  for (let s of [-1, 1]) {
    orb(face, s * .408, .178, .09, .081, .102, .069, skin, 'skin', true);
    orb(face, s * .449, .178, .129, .034, .054, .019, '#f6b9a9', 'skin')
  }
  pack(face);
  return {
    ...makeHair(head, updo, compact),
    head,
    express,
    tex
  }
}



function makeHair(head, updo = false, compact = false) {
  const {
    sweep,
    orb
  } = modelPrimitives(compact);
  const hairSteps = compact ? 15 : 23,
    outer = compact ? 6 : 10,
    bandSteps = compact ? 48 : 100;
  const crown = group(head, 'Blunt fringe'),
    tail = group(head, 'Sakura veil');
  // 从发旋到发尾一张连续的曲面，发梢按弧长分束。避免球形头套与发片交叠。
  function hairline(a) {
    return .39 + .29 * smooth((abs(a) - .82) / .76) + .96 * smooth((abs(a) - 1.09) / 1.12)
  }
  const surface = (a, t) => {
    const x = .523 * sin(a) * sin(t),
      y = .489 + .525 * cos(t),
      z = -.026 + .523 * cos(a) * sin(t);
    return [x, y, z]
  };
  node(crown, grid(compact ? 48 : 80, compact ? 16 : 24, (u, v) => {
    const a = (u - .5) * TAU,
      t = .001 + (1 - v) * 1.571;
    const [x, y, z] = surface(a, t);
    return [x, y, z, blend('#ffd1d4', '#ffb4c1', smooth(t / 1.75))]
  }, pink, true), 'hair', true);

  // 后脑仍是一体的球面。向下渐分成 11 个带厚度的锥形发束，单独的发梢能在风中分开。
  const a0 = 1.567,
    lockCount = 11;
  const locksEnd = [.617, .716, .746, .708, .791, .752, .773, .712, .754, .685, .652];

  function veil(i, r, k, layer) {
    const j = i + r,
      l = locksEnd[i],
      curl = sin(i * 2.4 + .8),
      f = smooth((k - .586) / .414);
    const fine = pow(k, 9),
      tip = pow(k, 18);
    const spread = 1 - .16 * pow(f, 3) - .42 * fine - .399 * tip;
    const m = (i + .5) / lockCount;
    const a = mix(a0, TAU - a0, m + (r - .5) * spread / lockCount) + (.057 * curl + .048 * cos(m * PI)) * k * k * k;
    const s = sin(a),
      q = abs(s),
      e = cos(a),
      edge = pow(2 * abs(r - .5), 4);
    const radius = .523 + (.048 * k + .048 * k * k) + .028 * sin(k * PI) * k - .072 * pow(k, 6);
    const ridge = .016 * (1 - edge) * smooth(k * 1.8),
      thick = .055 * (1 - .79 * fine - .154 * tip) * layer;
    const x = s * (radius + ridge - thick) - s * .022 * fine + .016 * curl * f;
    const y = .489 - (.489 + .699) * k + (.699 - l) * f + .031 * edge * fine + .005 * curl * sin(PI * k);
    const z = -.026 + e * (.523 + .077 * k + ridge - thick) + q * q * .023 * k - .027 * k * k + .036 * curl * pow(k, 4) + .032 * fine;
    const sheen = smooth((k - .428) / .19) * (1 - smooth((k - .642) / .12));
    const streak = pow(1 - abs(r - .5) * 2, 1.6);
    const light = smooth((k - .446) / .15) * (1 - smooth((k - .61 - .058 * curl) / .095)) * (.045 + streak * .217);
    const faceCol = blend('#ffb4c1', '#ee849e', clamp((.49 + .05 * curl) * k + .72 * edge * smooth(k * 1.5) - .121 * streak));
    const c = blend(blend(faceCol, '#ffe4df', light + .054 * sheen), blend('#be5d70', '#e18397', k), layer);
    return [x, y, z, c, k, i]
  }
  if (!updo)
    for (let i = 0; i < lockCount; i++) {
      // U 随头围递增，V 从发梢向上；所有接缝的发根坐标完全相同。
      node(tail, grid(outer, hairSteps, (u, v) => veil(i, u, 1 - v, 0), pink), 'hair', true);
      node(tail, grid(compact ? 4 : 6, hairSteps, (u, v) => veil(i, u, 1 - v, 1), pink, false, true), 'hair');
      for (let r of [0, 1]) node(tail, grid(1, hairSteps, (u, v) => veil(i, r, 1 - v, u), pink, false, !!r), 'hair');
      node(tail, grid(outer, 1, (u, v) => veil(i, u, 1, v), pink), 'hair')
    }
  // 额前整齐齐刘海，避免面前独立圆柱和头顶缝隙。
  node(crown, grid(compact ? 32 : 52, compact ? 10 : 14, (u, v) => {
    const x = (u - .5) * .734 * (1 - .7 * v),
      y = mix(.357 + .125 * smooth((abs(x) - .2) / .149), .849, v);
    return [x, y, -.048 + sqrt(max(.012, .543 ** 2 - x * x - max(0, y - .50) ** 2))]
  }, '#f79eb1'), 'hair');
  const locks = [
    [-.386, -.298, .372, .477],
    [-.301, -.188, .365, .33],
    [-.193, -.094, .33, .327],
    [-.082, .082, .329, .329],
    [.095, .183, .327, .331],
    [.177, .302, .329, .364],
    [.294, .386, .48, .371]
  ];
  const bang = (i, u, v) => {
    let [l, r, yl, yr] = locks[i], sgn = i === 3 ? 0 : Math.sign(l + r), vert = smooth(v * .94), f = mix(l, r, u);
    let x = f * (1 - .54 * vert) + sgn * (.013 + .011 * sin(v * 4)) * sin(v * PI) - sgn * .016 * (1 - v) ** 4;
    let y = mix(mix(yl, yr, u) + .003 * cos(TAU * u), .922, v);
    let edge = (1 - abs(u - .5) * 2);
    let z = -.042 + sqrt(max(.008, .541 ** 2 - x * x - max(0, y - .5) ** 2)) + .019 * pow(edge, .68) - .016 * (1 - smooth(v / .09));
    return [x, y, z, blend('#ffacbb', '#ffccd3', v * .82 + .22 * edge)]
  };
  for (let i = 0; i < locks.length; i++) {
    node(crown, grid(compact ? 8 : 12, compact ? 10 : 16, (u, v) => bang(i, u, v), pink), 'hair');
    const b = Array.from({
      length: 13
    }, (_, j) => {
      const [x, y, z] = bang(i, j / 12, 0);
      return [x, y, z, .0025]
    });
    sweep(crown, b, '#ad4d63', 'silk', false, 5, 1);
    for (let edge of [0, 1]) {
      let q = Array.from({
        length: 13
      }, (_, j) => {
        let [x, y, z] = bang(i, edge, .79 * j / 12);
        return [x, y, z, .0029 * (1 - j / 13)]
      });
      sweep(crown, q, '#c4687f', 'silk', false, 6, 1)
    }
  }
  for (let s of [-1, 1]) {
    sweep(crown, [
      [s * .285, .82, .182, .012, .033],
      [s * .362, .704, .241, .082, .094],
      [s * .413, .493, .247, .077, .095],
      [s * .417, .29, .283, .062, .077],
      [s * .382, .037, .317, .05, .058],
      [s * .296, -.232, .351, .034, .043],
      [s * .243, -.372, .349, .002, .002]
    ], '#ffb5c2', 'hair', true, 18, 4, 0, .8);
    sweep(crown, [
      [s * .451, .658, .078, .019],
      [s * .461, .439, .074, .063, .089],
      [s * .481, .315, .046, .052, .086],
      [s * .494, .193, .032, .035, .039],
      [s * .486, .095, .021, .001]
    ], '#ffadba', 'hair', true, 14, 3)
  }
  for (let [i, u, v, w, h] of [
      [1, .29, .497, .012, .021],
      [2, .55, .481, .017, .025],
      [3, .297, .474, .022, .03],
      [3, .595, .464, .027, .026],
      [4, .314, .496, .01, .03],
      [5, .418, .478, .013, .024],
      [5, .772, .492, .007, .018]
    ]) {
    const [x, y, z] = bang(i, u, v);
    orb(crown, x, y, z + .004, w, h, .006, '#ffe7e6', 'unlit', false, 14).rotation.y = x * 1.99
  }
  for (let a of [-2.49, -2.746, -2.81, -1.467, -1.426, -1.32, -.25, -.16, -.04, .37, .47, .766, .872, 1.24, 1.327, 1.51, 2.19, 2.32]) {
    let t = 1.28 + .065 * cos(9 * a),
      scale = .63 + .33 * sin(a * 13) ** 2;
    let [x, y, z] = surface(PI + a, t), q = orb(crown, x * 1.005, y, z * 1.007, .023 * scale, .036 * scale, .004, '#ffe3e6', 'unlit', false, 14);
    q.rotation.order = 'YXZ';
    q.rotation.y = a;
    q.rotation.x = .31
  }
  // 发箍、双角及其轮廓共用可逆显隐组。分组后仍使用头部原坐标。
  const headband = group(head, 'Horn headband');

  function band(u, v) {
    const s = u * 2 - 1,
      q = abs(s),
      notch = .092 * max(0, 1 - abs(q - .635) / .124),
      x = .439 * s;
    const y = .807 - .202 * q * q - notch * (1 - v) + (.112 - .089 * q ** 4) * v;
    let z = -.006 + sqrt(max(.022, .577 ** 2 - x * x - max(0, y - .496) ** 2)) + .008;
    return [x, y, z]
  }
  node(headband, grid(bandSteps, 6, band, '#fff4f6'), 'silk');
  for (let edge of [0, 1]) node(headband, grid(bandSteps, 1, (u, v) => {
    let [x, y, z] = band(u, edge);
    return [x, y - .012 * v, z - .081 * v]
  }, edge ? '#fff0e8' : '#da9da8'), 'silk');
  for (let v of [0, 1]) sweep(headband, Array.from({
    length: bandSteps + 1
  }, (_, i) => [...band(i / bandSteps, v), .003]), v ? '#c06880' : '#953c50', 'silk', false, 6, 1);
  for (let s of [-1, 1]) {
    const horn = group(headband, 'Cherry horn', s * .273, .769, .423);
    sweep(horn, [
      [0, -.012, .051, .002, .008],
      [s * .003, .025, .052, .026, .035],
      [s * .003, .084, .048, .051, .045],
      [s * .013, .14, .029, .047, .038],
      [s * .019, .224, -.009, .024, .026],
      [s * .016, .271, -.021, .007, .007],
      [s * .015, .283, -.024, .001, .001]
    ], '#cd343f', 'silk', true, 16, 3, 0, .62);
    sweep(horn, [
      [s * .017, .07, .093, .002],
      [s * .035, .166, .052, .006],
      [s * .019, .258, -.001, .001]
    ], '#ff8680', 'unlit', false, 6, 3)
  }
  pack(crown);
  pack(headband);
  if (updo) return {
    flow: NYFurisode.bun(tail),
    tail,
    headband
  };
  pack(tail);

  // 发根共用头部坐标。按弧长对每段积分，避免发梢后扬时整段头发被拉长。
  const rows = hairSteps + 1,
    bendTable = new Float32Array(lockCount * rows * 7);
  const buffers = tail.children.map(o => {
    const a = o.geometry.attributes,
      p = a.position,
      n = a.normal;
    p.setUsage(T.DynamicDrawUsage);
    n.setUsage(T.DynamicDrawUsage);
    const lookup = new Uint16Array(p.count);
    for (let i = 0; i < p.count; i++) lookup[i] = (a.uv.getY(i) * rows + Math.round(a.uv.getX(i) * (rows - 1))) * 7;
    o.frustumCulled = false;
    return {
      p,
      n,
      lookup,
      base: p.array.slice(),
      normal: n.array.slice()
    }
  });
  let last = -4,
    lastPillion = -1,
    lastSidecar = false,
    speed = 0,
    bend = 0,
    swish = 0,
    down = 0,
    phase = 0,
    vel = 0;

  function flow(t, wind, lean, hang = 0, air = 0) {
    const gathered = tail.userData.pillion || 0,
      sidecar = !!tail.userData.sidecar;
    if (gathered) {
      // 后座有人时轻拢中间的发束，鬓发仍响应转向和车速，离开坐垫后恢复长发飘动。
      const w = Number(gathered),
        limit = mix(1, .172, w);
      wind *= limit;
      speed = min(speed, wind + mix(1.52, .018, w));
      air *= mix(1, .22, w);
      down *= mix(1, .22, w)
    }
    const raw = t - last;
    if (raw >= 0 && raw < .006 && wind === speed && lastPillion === gathered && lastSidecar === sidecar) return;
    lastPillion = gathered;
    lastSidecar = sidecar;
    const dt = clamp(raw, 0, .09);
    last = t;
    if (raw > .42 || raw < 0) {
      speed = wind;
      bend = lean;
      swish = lean;
      down = air;
      vel = 0
    }
    speed = damp(speed, wind, speed < wind ? 6.45 : 4.82, dt);
    bend = damp(bend, lean, 10, dt);
    down = damp(down, air, 6.7, dt);
    // 欠阻尼回摆使发梢迟于转向而停，按短步积分以兼容低帧率。
    for (let d = dt; d > .000001;) {
      const e = min(d, .012);
      vel += ((bend - swish) * 107 - vel * 13.5) * e;
      swish += vel * e;
      d -= e
    }
    phase = raw < 0 || raw > .42 ? t * 5.83 : phase + dt * (4.12 + 1.39 * speed);
    const gust = (sin(t * 3.36 + .78) + .44 * sin(t * 6.29) + .19 * sin(t * 10.73)) * .077 * speed;
    const windLevel = clamp(speed + .48 * gust, 0, 1.52),
      sway = .312 - .15 * hang;
    for (let i = 0; i < lockCount; i++) {
      const seed = i * 2.232 + .59,
        c = (i - 5) * .2;
      let dx = 0,
        dy = 0,
        dz = 0;
      for (let j = 0; j < rows; j++) {
        const k = j / (rows - 1),
          u = max(0, (j - .5) / (rows - 1)),
          k2 = u * u;
        const h = smooth((u - .47) / .51),
          L = 1.188 / (rows - 1) + (locksEnd[i] - .699) * (smooth((k - .586) / .414) - smooth(((j - 1) / (rows - 1) - .586) / .414));
        const w = sin(phase - u * 5.62 + 1.6 * c),
          waves = sin(1.653 * phase - u * 6.92 + seed);
        const sweep = windLevel * (.89 * smooth(u * 1.43) + .183 * u + .183 * w * u + .155 * waves * h) + .492 * (down - air) * u;
        const drift = windLevel * clamp((bend * (1 - u) + swish * u) * sway * 1.75 * u + .139 * w * u + .134 * h * waves + .07 * sin(phase * 1.42 - 4 * u) * u + gust * .36 * u, -.845, .845);
        let a = sin(sweep),
          b = cos(sweep),
          r = sin(drift),
          q = cos(drift);
        if (j) {
          dx += L * r;
          dy += L * (1 - b * q);
          dz -= L * a * q
        }
        let index = (rows * i + j) * 7;
        const tuck = gathered * smooth(k * 1.47);
        const inner = sidecar && c < 0 ? tuck : 0;
        bendTable[index] = dx * (1 - .87 * inner) - .028 * tuck * c * sin(phase * .88 + seed) * k;
        bendTable[index + 1] = dy;
        bendTable[index + 2] = dz + tuck * (.097 - .084 * c * c);
        bendTable[index + 3] = a;
        bendTable[index + 4] = b;
        bendTable[index + 5] = windLevel * (.189 - .145 * hang) * k * k + tuck * (.225 + .42 * windLevel) - inner * (.34 + .66 * windLevel);
        bendTable[index + 6] = r
      }
    }
    for (const {
        p,
        n,
        lookup,
        base,
        normal
      }
      of buffers) {
      const arr = p.array,
        nrm = n.array;
      for (let l = 0, j = 0; l < lookup.length; l++, j += 3) {
        const m = lookup[l],
          s = bendTable[m + 3],
          c = bendTable[m + 4];
        arr[j] = base[j] * (1 + bendTable[m + 5]) + bendTable[m];
        arr[j + 1] = base[j + 1] + bendTable[m + 1];
        arr[j + 2] = base[j + 2] + bendTable[m + 2];
        const ny = normal[j + 1] + bendTable[m + 6] * normal[j];
        nrm[j + 1] = ny * c - normal[j + 2] * s;
        nrm[j + 2] = ny * s + normal[j + 2] * c
      }
      p.needsUpdate = true;
      n.needsUpdate = true
    }
  }
  return {
    flow,
    tail,
    headband
  }
}

function uniform(p, ride) {
  const dress = group(p, 'Saddle hem');
  let torso = group(p, 'Uniform'),
    gold = '#f4ce93',
    ep = '#efe0cc';
  shell(torso, [
    [-.045, .14, .125],
    [.057, .207, .144],
    [.223, .20, .147],
    [.35, .235, .162],
    [.465, .223, .137],
    [.503, .14, .103],
    [.53, .078, .069]
  ], red, 'silk', true, 32, 3, .83);
  shell(torso, [
    [.465, .119, .122],
    [.515, .116, .126],
    [.59, .087],
    [.61, .005]
  ], skin, 'skin', false, 20, 1);
  // bell skirt, short over the saddle or hanging when standing
  if (!ride) {
    shell(torso, [
      [-.251, .359, .21],
      [-.251, .367, .219],
      [-.23, .365, .216],
      [-.01, .287, .193],
      [.12, .236, .164],
      [.172, .205, .15]
    ], red, 'silk', true, 40, 2, .88);
    for (let s of [-1, 1]) sweep(torso, [
      [s * .197, -.252, .191, .006],
      [s * .152, -.016, .175, .005],
      [s * .126, .156, .131, .005]
    ], deepRed);
    patch(torso, [
      [.156, -.248, .219],
      [.216, -.248, .202],
      [.132, .151, .161],
      [.124, .143, .163]
    ], ivory)
  } else {
    node(dress, grid(48, 12, (u, v) => {
      let a = TAU * u,
        t = 1 - v,
        k = max(0, cos(a));
      return [(.196 + .218 * t) * sin(a), .182 - t * (.256 + .08 * abs(sin(a)) - .081 * k), (.145 + .161 * t) * cos(a) + .085 * k * t]
    }, red, true), 'silk', true);
    for (let s of [-1, 1]) orb(dress, s * .251, -.045, .16, .161, .156, .234, red, 'silk', true, 22);
    sweep(dress, [
      [.134, .13, .195, .008],
      [.247, .113, .18, .012],
      [.357, .058, .261, .016],
      [.4, -.036, .229, .017]
    ], ivory)
  }
  shell(torso, [
    [.112, .235, .171],
    [.178, .214, .164]
  ], ink, 'silk', true, 32, 1, .87);
  for (let s of [-1, 1]) {
    for (let j = 0; j < (ride ? 3 : 5); j++) {
      let y = (ride ? [.298, .226, .148] : [.301, .226, .144, .017, -.105])[j],
        z = [.162, .155, .173, .196, .211][j];
      orb(torso, s * (.083 + max(0, j - 2) * .008), y, z, .023, .023, .012, ink, 'silk', true, 12)
    }
    const sym = (pts, c, l = false) => patch(torso, pts.map(([x, y, z]) => [s * x, y, z]), c, 'silk', l);
    sym([
      [.16, .115, .137],
      [.12, .115, .157],
      [.109, .147, .17],
      [.12, .177, .157],
      [.16, .177, .134],
      [.132, .147, .15]
    ], ep);
    sym([
      [0, .379, .18],
      [.139, .392, .164],
      [.128, .497, .126],
      [0, .5, .137]
    ], ivory, true);
    sym([
      [0, .511, .15],
      [.107, .559, .086],
      [.137, .497, .13],
      [.054, .459, .191]
    ], boot, true);
    sym([
      [.123, .485, .119],
      [.204, .477, .106],
      [.213, .382, .109],
      [.161, .353, .143],
      [.128, .374, .149]
    ], ep, true);
    sym([
      [.14, .46, .14],
      [.193, .445, .12],
      [.194, .396, .123],
      [.164, .388, .147],
      [.14, .403, .151]
    ], ink);
    orb(torso, s * .211, .449, .003, .08, .037, .102, ep, 'silk', true);
    orb(torso, s * .203, .484, .011, .028, .008, .041, '#e5c7ac')
  }
  sweep(torso, [
    [0, .507, .142, .033, .028],
    [0, .453, .16, .021, .044],
    [0, .36, .163, .046, .035],
    [0, .314, .162, .004, .026]
  ], '#df6124');
  patch(torso, [
    [-.035, .492, .2],
    [-.022, .451, .203],
    [.022, .451, .203],
    [.035, .492, .2],
    [0, .517, .174]
  ], '#f87c20', 'silk', true);
  patch(torso, [
    [-.021, .456, .202],
    [-.058, .359, .194],
    [0, .308, .198],
    [.058, .359, .194],
    [.021, .456, .202]
  ], '#ff8c29', 'silk', true);
  patch(torso, [
    [0, .43, .202],
    [-.021, .365, .203],
    [.004, .344, .203],
    [.022, .364, .202]
  ], '#ffb452');
  pack(torso);
  pack(dress);
  return dress
}

function footwear(p, s) {
  let shoe = group(p, 'Boot');
  const build = (r, c) => shell(shoe, r, c, 'silk', true, 24, 2, .752)
  build([
    [.003, .004, .01, .048],
    [.005, .083, .139, .048],
    [.032, .088, .145, .048],
    [.048, .085, .142, .048]
  ], ink);
  build([
    [.044, .083, .142, .048],
    [.086, .085, .142, .046],
    [.127, .079, .12, .03],
    [.17, .073, .088],
    [.229, .078, .084],
    [.301, .091, .09],
    [.314, .093, .091],
    [.315, .065, .067]
  ], boot);
  sweep(shoe, [
    [-.062, .137, .081, .001],
    [.012, .152, .108, .004],
    [.073, .165, .058, .001]
  ], '#e2cdd0');

  return shoe
}

function makeRider(ride = true, look = 'original', compact = false) {
  const {
    shell,
    orb,
    sweep
  } = modelPrimitives(compact);
  const isKimono = look === 'kimono';
  const pilot = look === 'white' ? 2 : look === 'suit',
    school = look === 'school',
    coat = look === 'dressCoat';
  const glove = coat ? '#fffaff' : pilot === 2 ? '#ebefea' : pilot ? port02 : skin,
    cloth = pilot || coat ? 'silk' : 'skin';
  const root = group(null, ride ? 'Z02_Ride' : 'Z02_Standing'),
    hips = group(root, 'Pelvis', 0, ride ? .988 : .874, ride ? -.27 : 0),
    chest = group(hips, 'Spine'),
    legs = group(root, 'Tights'),
    {
      head,
      flow,
      express,
      tex,
      headband
    } = buildHead(chest, isKimono, compact);
  head.position.set(0, .57, .018);
  const hem = isKimono ? NYFurisode.robe(chest, ride) : pilot || school ? outfit(chest, ride, pilot) : uniform(chest, ride);
  const hands = [],
    arms = [],
    bends = [],
    limbs = [];
  for (let s of [-1, 1]) {
    const start = group(chest, s > 0 ? 'Shoulder.L' : 'Shoulder.R', s * .212, .41, .018);
    // Bind sleeve along +Y. Local endpoint constrained to handlebar.
    const sleeve = group(start, 'Sleeve');
    if (isKimono) NYFurisode.sleeve(sleeve, s, ride);
    else if (coat) greatcoatSleeve(sleeve, s);
    else if (pilot || school) dressSleeve(sleeve, s, pilot);
    else {
      shell(sleeve, [
        [0, .03],
        [.013, .079],
        [.248, .084],
        [.52, .075],
        [.85, .085],
        [1, .082]
      ], red, 'silk', true, 18, 2);
      shell(sleeve, [
        [.85, .076],
        [.857, .095],
        [.996, .095],
        [1, .086]
      ], ink, 'silk', true, 20, 1);
      for (let angle of [-1.05, 1.05, 0]) {
        let q = group(sleeve);
        q.rotation.y = angle;
        patch(q, [
          [-.045, .379, .076],
          [-.047, .486, .073],
          [0, .395, .089],
          [.047, .486, .073],
          [.045, .379, .076],
          [0, .284, .091]
        ], '#ffdcaa')
      }
    }
    pack(sleeve);
    bends.push(sleeve.children.map(o => ({
      pos: o.geometry.attributes.position,
      rest: o.geometry.attributes.position.array.slice()
    })));
    const hand = group(root, s > 0 ? 'Hand.L' : 'Hand.R');
    orb(hand, 0, 0, 0, .083, .067, .064, glove, cloth, true, 18);
    for (let k = 0; k < 3; k++) orb(hand, (k - 1) * .041, .014, .033, .026, .049, .04, glove, cloth, false, 12);
    orb(hand, -s * .065, -.019, -.005, .033, .04, .037, glove, cloth, true);
    pack(hand);
    hands.push(hand);
    arms.push(start);

    const thigh = group(legs, 'Upper leg', s * .137, hips.position.y, hips.position.z),
      lower = group(thigh, 'Knee', 0, -.412, 0);
    const upper = group(thigh, 'Thigh');
    const shin = group(lower, 'Calf'),
      shoe = group(lower, 'Ankle', 0, -.224, 0);
    if (isKimono) NYFurisode.leg(upper, shin, shoe, s);
    else if (pilot || school) suitLeg(upper, shin, shoe, s, pilot);
    else {
      shell(upper, [
        [-.46, .02],
        [-.414, .085],
        [-.28, .096],
        [-.145, .107],
        [-.03, .108],
        [0, .068]
      ], stock, 'silk', true, 18, 2);

      shell(shin, [
        [-.281, .043],
        [-.235, .052],
        [-.14, .086],
        [-.047, .084],
        [.017, .072],
        [.044, .028]
      ], stock, 'silk', true, 18, 2);

      let model = footwear(shoe, s);
      model.position.y = -.248;
    }
    pack(upper);
    pack(shoe);
    pack(shin);
    limbs.push({
      s,
      thigh,
      lower,
      shoe
    })
  }
  const flyCoat = group(root, 'Pleated skirt', 0, .988, -.27);
  if (ride && school) {
    schoolSkirt(flyCoat, 'fly');
    pack(flyCoat)
  } else if (ride && !pilot && !isKimono) {
    shell(flyCoat, [
      [-.343, .001, .001],
      [-.335, .39, .271, -.061],
      [-.285, .38, .265, -.056],
      [-.093, .342, .242, -.012],
      [.083, .259, .187],
      [.119, .217, .151]
    ], red, 'silk', true, 36, 2, .885);
    for (const s of [-1, 1]) {
      sweep(flyCoat, [
        [s * .202, -.33, .181, .004],
        [s * .163, -.095, .218, .004],
        [s * .131, .09, .166, .004]
      ], deepRed);
      for (const [y, z] of [
          [-.05, .242],
          [-.182, .223]
        ]) orb(flyCoat, s * .11, y, z, .027, .027, .012, ink, 'silk', true, 12)
    }
    patch(flyCoat, [
      [.171, -.33, .191],
      [.219, -.33, .167],
      [.155, .087, .169],
      [.138, .087, .179]
    ], ivory);
    pack(flyCoat)
  }
  const updateOutfit = outfitMotion.get(look)?.({
    ride,
    root,
    chest,
    hips,
    hem,
    flyCoat,
    arms,
    limbs
  });
  let prev = '',
    nextPhase = 0;
  const mat = new T.Matrix4(),
    end = V(),
    up = V(0, 1, 0),
    down = V(0, -1, 0);
  const axis = V(),
    pole = V(),
    shin = V(),
    qa = new T.Quaternion(),
    qb = new T.Quaternion(),
    footTurn = new T.Quaternion(),
    flightTurn = new T.Euler();
  // 两段定长 IK。运动范围边缘用靴筒与裤脚的搭接吸收长度差，鞋底不拉伸。
  function brace({
    s,
    thigh,
    lower,
    shoe
  }, pad, seatWeight, cushion) {
    const foot = pad.feet[s > 0 ? 1 : 0];
    axis.fromArray(foot);
    axis.y += .244;
    axis.z -= .046;
    axis.sub(thigh.position);
    const d = axis.length(),
      aLen = .412,
      bLen = .224;
    const a = (aLen * aLen - bLen * bLen + d * d) / (2 * d);
    axis.multiplyScalar(1 / d);
    pole.set(s * (pad.knee + .019 * cushion), -.184 + .091 * cushion, .333);
    pole.addScaledVector(axis, -pole.dot(axis)).normalize().multiplyScalar(sqrt(max(0, aLen * aLen - a * a))).addScaledVector(axis, min(a, aLen));
    shin.copy(axis).multiplyScalar(d).sub(pole);
    const blend = smooth(seatWeight);
    // 关节平移同下肢旋转一起过渡，接应过程中保留原来的悬垂动态。
    shoe.position.y = mix(-bLen, -shin.length(), blend);
    qa.setFromUnitVectors(down, pole.normalize());
    qb.setFromUnitVectors(down, shin.normalize());
    thigh.quaternion.slerp(qa, blend);
    lower.quaternion.slerp(qa.invert().multiply(qb), blend);
    shoe.quaternion.slerp(qb.invert(), blend)
  }

  function animate(t, opt = {}) {
    let {
      drive = ride ? .52 : 0, lean = 0, steer = 0, boost = 0, air = 0, mood = 'idle', pose = false, menu = false, shock = 0, grasp = 0, hang = 0
    } = opt;
    let breath = pose ? 0 : sin(3 * t),
      tick = menu ? max(0, cos(1.1 * t)) ** 6 : 0;
    const pad = ride && opt.ridePose?.driver,
      seatWeight = 1 - hang,
      brake = opt.braking ? 1 : 0,
      impact = opt.impact || 0;
    const front = pad?.seat;
    if (ride) {
      hips.position.set(0, pad ? mix(.988, front[1] + .033, seatWeight) : .988, pad ? mix(-.27, front[2], seatWeight) : -.27);
      flyCoat.position.copy(hips.position)
    }
    chest.rotation.x = ride ? mix((pad?.pitch ?? .077) + boost * (pad?.pitch > .18 ? .145 : .19) - air * .042 +
      shock * (opt.ridePose?.id === 'dune' ? .151 : .082) + .012 * breath + .061 * brake + .075 * impact, -.022, grasp) : 0;
    chest.position.y = breath * .006;
    head.rotation.x = -chest.rotation.x * .74 + breath * .012 + sin(t * 2) * tick * .018 - .062 * grasp;
    head.rotation.z = -.042 * lean + tick * .112;
    head.rotation.y = (menu ? .095 + .055 * sin(t * .95) : 0) - lean * .112;
    const pulse = pose ? 1 : min(abs((t + 1.2) % 3.8 - .89), abs((t + 2.4) % 9 - 1.04));
    let blink = clamp(1 - pulse / .109),
      key = mood + Math.round(blink * 6) + Math.round(lean * 2);
    if (key !== prev) {
      express(mood, blink, -lean);
      prev = key
    }
    flow(t, drive, lean, hang, air);
    if (isKimono) hem.motion(t, hang, drive, pose);
    else if (ride) {
      hem.visible = hang < .85;
      hem.scale.z = 1 - .4 * hang;
      hem.scale.x = 1 - .29 * hang;
      flyCoat.visible = hang > .005;
      flyCoat.scale.y = max(.01, hang);
      flyCoat.scale.z = .884 + .116 * hang
    }
    updateOutfit?.(t, {
      drive,
      lean,
      boost,
      air,
      grasp,
      hang,
      pose
    });
    for (const limb of limbs) {
      if (!ride) continue;
      const {
        s,
        thigh,
        lower,
        shoe
      } = limb;
      thigh.position.y = hips.position.y;
      thigh.position.z = hips.position.z;
      thigh.rotation.y = lower.rotation.y = 0;
      shoe.position.y = -.224;
      const swing = hang * (.21 + .091 * sin(t * 4 + s) + s * .135 + .08 * lean);
      thigh.rotation.order = 'ZXY';
      thigh.rotation.x = mix(-1.003, swing - .136, hang);
      thigh.rotation.z = s * mix(.444, .118 + .046 * s * lean, hang);
      lower.rotation.x = mix(1.042, .173 + .13 * sin(t * 4 + s) + .106 * (s + 1), hang);
      lower.rotation.z = -s * .194 * (1 - hang);
      shoe.quaternion.copy(thigh.quaternion).multiply(lower.quaternion).invert();
      shoe.quaternion.slerp(footTurn.setFromEuler(flightTurn.set(.348, s * .053, 0)), hang);
      if (pad && seatWeight > .00001) brace(limb, pad, seatWeight, shock + .32 * impact);
    }
    chest.updateMatrix();
    hips.updateMatrix();
    mat.multiplyMatrices(hips.matrix, chest.matrix);
    for (let j = 0; j < 2; j++) {
      let s = j ? 1 : -1,
        hand = hands[j],
        arm = arms[j];
      if (pad) {
        const [x, y, z] = pad.hands[j];
        hand.position.set(x * cos(steer) + (z - .51) * sin(steer), y, .51 + (z - .51) * cos(steer) - x * sin(steer))
      } else if (ride) hand.position.set(.484 * s * cos(steer) - .07 * sin(steer), 1.294, .51 - .07 * cos(steer) - .484 * s * sin(steer));
      else hand.position.set(.556 * s, hips.position.y - .001, .085);
      if (ride && grasp) {
        hand.position.lerp(V(s * .803, 1.714, -.191), grasp);
        hand.position.x += s * .069 * sin(grasp * PI);
        hand.position.y += .093 * sin(grasp * PI);
      }
      hand.rotation.y = ride ? steer : 0;
      hand.rotation.z = ride ? -s * grasp * .54 : s * .63;
      end.copy(hand.position).sub(axis.copy(arm.position).applyMatrix4(mat));
      arm.scale.y = end.length() - .028;
      end.normalize().applyQuaternion(qa.copy(chest.quaternion).invert());
      arm.quaternion.setFromUnitVectors(up, end);
      if (isKimono) NYFurisode.drape(arm, chest, up);
      if (ride) {
        const flex = pad ? (.028 + .15 * pad.pitch + .026 * boost + .021 * shock) * (1 - grasp) : 0;
        const curve = axis.set(s * (.079 * grasp + .89 * flex), -.147 * grasp - flex, .07 * grasp - .18 * flex).applyQuaternion(qa.copy(arm.quaternion).invert());
        for (const {
            pos,
            rest
          }
          of bends[j]) {
          const arr = pos.array;
          for (let i = 0; i < arr.length; i += 3) {
            const bend = 4 * rest[i + 1] * (1 - rest[i + 1]);
            arr[i] = rest[i] + bend * curve.x;
            arr[i + 1] = rest[i + 1] + bend * curve.y / arm.scale.y;
            arr[i + 2] = rest[i + 2] + bend * curve.z
          }
          pos.needsUpdate = true
        }
      }
    }
  }
  const accessories = makeAccessoryRig(head, chest, look, ride, headband);
  animate(0, {
    pose: true
  });
  return {
    root,
    chest,
    head,
    hands,
    limbs,
    arms,
    hips,
    animate,
    tex,
    accessories
  }
}

;
