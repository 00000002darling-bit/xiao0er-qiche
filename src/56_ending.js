// src/ending.js
// 山顶 · 第十三部队。九位伙伴独立造型，站位采用最终合影从左至右的次序。
// label, hair, iris, cloth, sash, accent, scale, X, wave
const nyCast = [
  ['太', '#9c5744', '#665851', '#b66231', '#602d35', '#f9c373', .97, -6.32, .55],
  ['郁乃', '#4a405e', '#a8ac52', '#673f87', '#d5c4ec', '#dfc3f6', 1, -4.98, .28],
  ['五郎', '#dbb35e', '#888649', '#265055', '#e4d6b9', '#c1dfba', 1.062, -3.48, .76],
  ['莓', '#3c5a9b', '#91c141', '#284a97', '#b5ebdc', '#e1efff', .957, -2.15, 1],
  ['广', '#292e41', '#5dc2c1', '#232f53', '#8badd1', '#a0c8e2', 1.024, -.68, .96],
  ['心', '#f6dfb4', '#6094c6', '#f7aabe', '#a2dfd8', '#fff8d8', .983, 2.15, .83],
  ['满', '#554745', '#64867a', '#285468', '#efe9d7', '#83bdb3', 1.056, 3.5, .25],
  ['未来', '#db644a', '#5ba7a1', '#ff724b', '#ffe966', '#fff6e9', .945, 5.15, 1],
  ['纯位数', '#bd8a4c', '#9874c9', '#5866a0', '#162e5e', '#efc17f', .99, 6.68, 1]
];

function makeNYFriend(i, headOnly = false) {
  const [name, hair, eyes, fabric, obi, trim, k, x, wave] = nyCast[i], girl = [1, 3, 5, 7].includes(i);
  const root = group(null, name, x, 0, 0),
    body = group(root, 'Coat'),
    torso = group(body),
    head = group(body, 'Head', 0, 1.438, 0),
    arms = [];
  const warm = skin,
    gold = '#ffe298',
    w = i === 0 ? 1.28 : 1;
  root.scale.setScalar(k);
  // 与零二共用下巴、颧部、眼轴和头冠基准。头高约 1.014，脚底到头顶约 2.45。
  head.scale.set(i === 0 ? 1.094 : 1.047, 1, 1);
  const c = makeCanvas(512, 384),
    ctx = c.getContext('2d'),
    tex = canvasTexture(c);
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
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, 512, 384);
    ctx.translate(256, 305);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.scale(s, 1);
      ctx.translate(98, -132);
      const flush = ctx.createRadialGradient(23, 39, 1, 23, 39, 56);
      flush.addColorStop(0, '#ff74744b');
      flush.addColorStop(1, '#ff9a9100');
      ellipse(23, 39, 61, 53, flush);
      for (let j = 0; j < 3; j++) line('M' + (13 + j * 10) + ' 41l-4 6', '#eb8f8894', 1.25);
      line(i === 6 || i === 8 ? 'M-41 -68Q-4 -84 39 -81' : 'M-44 -78Q-5 -93 40 -81', '#5d3d4f', i === 0 ? 10 : 5);
      if (shut) line('M-47 3Q-4 -28 50 2', '#462b38', 7);
      else {
        // 复用原游戏的扁弧上睑、下弧眼白和瞳孔投影，各人眼尾保留差异。
        const y = i === 6 ? -14 : i === 1 || i === 2 ? -18 : i === 0 ? -19 : -22;
        ctx.save();
        if (i === 0) ctx.scale(.74, .77);
        if (i === 6 || i === 8) ctx.rotate(-.104);
        if (i === 5) ctx.rotate(.081);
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
        ctx.fill(new Path2D('M-59 5 Q-45 -16 17 -14Q51 -14 63 -8L56 5Q14 -3 -59 5Z'));
        if (girl) ctx.fill(new Path2D('M44 -6L70 -13L56 4Z'));
        line('M-47 -8 Q-5 -23 52 -13', '#643342', 1.65);
        ctx.restore()
      }
      ctx.restore()
    }
    line('M-2 -85h3', '#d28676', 2);
    if (i === 7 || i === 8 || i === 0) {
      ellipse(0, -45, 20, 14, '#84384b');
      ellipse(0, -38, 13, 6, '#ff9496')
    } else line(i === 6 ? 'M-10 -43q10 3 22 -1' : 'M-15 -47Q-2 -34 17 -48', '#a44651', 3);
    tex.needsUpdate = true
  }
  let closed = false;
  expression(false);
  shell(head, [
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
    ], warm, toon('skin', tex), true, 40, 2, .798,
    (X, y, z, a) => [X, y, z, blend(warm, '#edaa9f', .27 * smooth((abs(X) - .32) / .11) + .44 * smooth((y - .254) / .09)), abs(a) > 1.32 ? .5 + Math.sign(a) * .495 : .5 + X, 1 - (.5957 - y) / .75]);
  const strand = (pts, col = hair, inked = false) => sweep(head, pts.map(([X, y, z, r, d = r], n) => {
    const tip = n / (pts.length - 1);
    return [X, y, z, r, d, 1.02 + .049 * sin(PI * tip) - .133 * tip ** 3]
  }), col, 'hair', inked, 8, 3);
  const edge = blend(hair, '#fff0d2', .17);
  // 后脑斜向分束，保留偏分、发夹、发带、眼镜、辫结等轮廓。
  node(head, grid(42, 18, (u, v) => {
    const a = (u - .5) * TAU,
      side = smooth((abs(a) - .8) / .76);
    const t = .002 + (1 - v) * mix(i === 6 || i === 1 || i === 0 ? 1.37 : 1.6, 2.65, side);
    const sheen = .17 * smooth((v - .42) / .13) * (1 - smooth((v - .55) / .095));
    return [.523 * sin(a) * sin(t), .489 + .525 * cos(t), -.026 + .523 * cos(a) * sin(t), blend(hair, edge, .62 * v + sheen)]
  }, hair, true), 'hair', true);
  for (const s of [-1, 1]) {
    orb(head, s * .408, .178, .09, .081, .102, .069, warm, 'skin', true, 12);
    for (let j = 0; j < 8; j++) {
      const a = s * (1.04 + j * .29),
        X = sin(a),
        Z = cos(a),
        long = i === 3 ? .154 + (s < 0 ? .065 : 0) : i === 5 ? .59 : 0;
      strand([
        [.397 * X, .709, .395 * Z - .05, .079, .088],
        [.481 * X, .445, .49 * Z - .067, .112, .085],
        [.474 * X, .235 - long * .39, .47 * Z - .058, .091, .067],
        [.431 * X + s * (i === 8 ? .154 : .012), .057 - long + .079 * sin(j * 5.4), .438 * Z - .052, .002, .001]
      ], j % 3 ? hair : blend(hair, edge, .32))
    }
  }
  // 刘海按各自的发际线处理。
  for (let j = -3; j <= 3; j++) {
    const s = j < 0 ? -1 : 1,
      a = j * .265,
      shift = i === 3 || i === 4 ? -.11 : i === 2 ? .142 : i === 8 ? s * .094 : .024 * sin(j * 7);
    let y = (i === 0 || i === 6 || i === 1 ? .612 : .325) + .111 * abs(sin(j * 1.77)) - .036 * abs(j) / 3;
    if (i === 6) y = .63;
    if (i === 3 && j > 1) y = .62;
    if (i === 8 && j === 0) y = .267;
    const X = .453 * sin(a),
      Z = .511 * cos(a);
    const lock = [
      [X * .76 - shift * .5, .88, Z * .54 - .017, .064, .08],
      [X * .97, .694, Z * .95 - .01, .12, .064],
      [X + shift * .41, .65 + (y - .65) * .51, Z + .014, .084, .047],
      [X + shift, y, Z - .006, .001, .002]
    ];
    if (i === 6) {
      lock[0] = [X * 1.36, .934, -.16, .04, .061];
      lock[1] = [X * 1.15, .935, Z * .36, .097, .085];
      lock[2] = [X, .805, Z * .84, .091, .095]
    }
    strand(lock, j % 2 ? hair : blend(hair, edge, .23));
    // 用发色加深的细线描出刘海边缘，避免近景发束像圆管。
    if (i !== 6) {
      const tip = lock[3],
        prev = lock[2],
        side = j === 3 ? 1 : -1;
      sweep(head, [
        [prev[0] + side * .065, prev[1], prev[2] + .03, .001],
        [(prev[0] + tip[0]) / 2 + side * .038, (prev[1] + tip[1]) / 2, (prev[2] + tip[2]) / 2 + .019, .003],
        [tip[0], tip[1], tip[2] + .003, .001]
      ], blend(hair, '#392038', .39), 'hair', false, 5, 2)
    }
  }
  if (i === 2 || i === 4 || i === 8)
    for (let j = 0; j < (i === 2 ? 8 : 4); j++) {
      const s = j % 2 ? 1 : -1,
        t = 1 - j * .112;
      strand([
        [s * .12, .77, .006, .14, .13],
        [s * (.2 + .32 * (1 - t)), .86 * t + .1, .062, .084, .09],
        [s * (.39 + .195 * (1 - t)), t + .045 - (i === 2 ? .001 : .14), .05, .001]
      ], j % 2 ? hair : edge)
    }
  if (i === 8 || i === 7) strand([
    [0, .944, 0, .039],
    [.04, 1.060, .003, .023],
    [.169, 1.069, 0, .012],
    [.227, 1.037, 0, .001]
  ]);
  if (i === 5) {
    for (let j = -3; j <= 3; j++) {
      const s = j < 0 ? -1 : 1,
        X = j * .132,
        Z = -.59 + .016 * j * j;
      strand([
        [X * .8, .628, Z * .69, .124, .108],
        [X, .195, Z, .168, .114],
        [X + s * .077, -.164, Z - .011, .127, .106],
        [X, -.414, Z + .081, .104, .084],
        [X + s * .102, -.634, Z + .054, .065, .056],
        [X + s * .066, -.855, Z + .114, .002]
      ], j % 2 ? hair : blend(hair, '#d6ae88', .3))
    }
    strand([
      [-.51, .43, .115, .031],
      [-.36, .885, .274, .039],
      [0, .998, .198, .045],
      [.36, .885, .274, .039],
      [.51, .43, .115, .026]
    ], '#465791', true);
  }
  if (i === 7 || i === 1)
    for (const s of [-1, 1]) {
      if (i === 7) {
        orb(head, s * .495, .629, -.175, .099, .109, .115, gold, 'silk');
        for (let j = -1; j <= 1; j++) strand([
          [s * .52, .657, -.177, .111],
          [s * .66, .54, -.175 + j * .092, .132],
          [s * (.63 + j * .048), .13, -.108 + j * .153, .131],
          [s * (.74 + j * .038), -.18, -.123 + j * .154, .109],
          [s * .638, -.47 + j * .09, -.193 + j * .154, .002]
        ], j ? hair : blend(hair, edge, .11));
      } else {
        strand([
          [s * .38, .736, .22, .084],
          [s * .421, .371, .225, .074],
          [s * .438, .024, .249, .051],
          [s * .421, -.153, .221, .003]
        ]);
        for (let j = 0; j < 3; j++) strand([
          [0, .374, -.48, .087],
          [s * .116, .502 - j * .08, -.662, .105],
          [s * .264, .595 - j * .189, -.773, .002]
        ]);
      }
    }
  if (i === 1 || i === 2) {
    const frame = i === 1 ? '#322038' : '#263564';
    for (const s of [-1, 1]) {
      const a = group(head, 'Glasses', s * .198, .265, .476);
      a.rotation.y = s * .314;
      const curve = i === 1 ? -.103 : -.084;
      sweep(a, [
        [-.158, .061, 0, .016],
        [0, .084, 0, .018],
        [.158, .061, 0, .016],
        [.149, -.05, 0, .012],
        [0, curve, 0, .011],
        [-.149, -.05, 0, .012],
        [-.158, .061, 0, .016]
      ], frame, 'silk', false, 8, 4);
      rod(head, [s * .348, .322, .425], [s * .444, .282, .094], .014, frame);
      orb(head, s * .348, .322, .427, .019, .019, .019, '#f7d19d', 'silk', false, 9)
    }
    sweep(head, [
      [-.05, .288, .522, .014],
      [0, .304, .525, .012],
      [.05, .288, .522, .014]
    ], frame, 'silk', false, 7, 3)
  }
  if (i === 3)
    for (const s of [-1, 1]) rod(head, [.35, .421 + s * .063, .417], [.43, .421 - s * .063, .356], .014, '#fff8da', 'unlit');
  pack(head);
  const look = t => {
    const blink = (t + i * .728) % 3.93 < .122;
    if (blink !== closed) {
      closed = blink;
      expression(closed)
    }
  };
  if (headOnly) {
    head.removeFromParent();
    head.position.set(0, 0, 0);
    return {
      head,
      look
    }
  }
  // 手描き浴衣。四位女伴采用不同图案，男伴使用间隔细纹。
  const cloth = makeCanvas(512, 512),
    p = cloth.getContext('2d'),
    rnd = rng(7519 + i);
  p.fillStyle = fabric;
  p.fillRect(0, 0, 512, 512);
  p.fillStyle = trim;
  if (!girl) {
    p.globalAlpha = .29;
    for (let j = 0; j < 512; j += 19) {
      p.fillRect(j, 0, 2, 512);
      if (i === 2) p.fillRect(0, j, 512, 1)
    }
    p.globalAlpha = 1
  }
  if (i === 4) {
    p.save();
    p.lineWidth = 1.6;
    p.strokeStyle = '#cadfff';
    p.fillStyle = '#dbe6ff';
    for (let n = 0; n < 4; n++) {
      const y = 72 + n * 116;
      p.beginPath();
      p.moveTo(0, y + 20);
      p.bezierCurveTo(152, y - 71, 352, y + 72, 512, y - 21);
      p.stroke();
      for (let k = 0; k < 4; k++) {
        p.save();
        p.translate(64 + 126 * k, y + 11 * sin(k * 1.92));
        const r = (k * 5 + n) % 10 + 6;
        p.beginPath();
        p.moveTo(0, -r);
        p.lineTo(.21 * r, -.24 * r);
        p.lineTo(r, 0);
        p.lineTo(.21 * r, .24 * r);
        p.lineTo(0, r);
        p.lineTo(-.21 * r, .24 * r);
        p.lineTo(-r, 0);
        p.lineTo(-.21 * r, -.24 * r);
        p.fill();
        p.restore()
      }
    }
    p.restore()
  }
  if (i === 6 || i === 8) {
    p.save();
    p.strokeStyle = trim;
    p.lineWidth = 2;
    p.globalAlpha = .56;
    for (let r = 0; r < 7; r++)
      for (let c = 0; c <= 8; c++) {
        for (let j = 0; j < 3; j++) {
          p.beginPath();
          p.arc(c * 64 + (r % 2) * 32, 351 + r * 29, 32 - j * 7, PI, TAU);
          p.stroke()
        }
      }
    p.restore()
  }
  for (let j = 0; j < (girl ? 28 : 8); j++) {
    const px = 512 * rnd(),
      py = 512 * rnd();
    p.save();
    p.translate(px, py);
    p.rotate(rnd() * TAU);
    p.globalAlpha = .85;
    p.fillStyle = trim;
    const dot = (x, y, u, v) => {
      p.beginPath();
      p.ellipse(x, y, u, v, 0, 0, TAU);
      p.fill()
    };
    if (i === 7) {
      dot(0, 0, 15, 8);
      p.beginPath();
      p.moveTo(-11, 0);
      p.lineTo(-31, 13);
      p.lineTo(-30, -14);
      p.fill();
      p.fillStyle = fabric;
      dot(8, 0, 2, 2);
    } else if (i === 1) {
      for (let n = 0; n < 6; n++) {
        dot((n % 2 - 1) * 8, n * 9, 5, 7);
        dot((n % 2) * 8 + 5, n * 9 + 5, 4, 6)
      }
    } else if (i === 0) {
      p.fillRect(-1, -24, 2, 50);
      for (let n = -1; n <= 1; n++) {
        p.save();
        p.translate(0, n * 14);
        p.rotate(.65);
        dot(-6, 0, 4, 9);
        p.rotate(-1.3);
        dot(6, 0, 4, 9);
        p.restore()
      }
    } else if (girl) {
      const n = i === 3 ? 4 : 5;
      for (let r = 0; r < n; r++) {
        p.rotate(TAU / n);
        dot(0, 13, 7, 10)
      }
      p.fillStyle = '#ffd573';
      dot(0, 0, 4, 4);
    } else {
      dot(0, 0, 5, 5)
    }
    p.restore()
  }
  const textile = toon('silk', canvasTexture(cloth));
  textile.fragmentShader = textile.fragmentShader.replace('vec3 c=vc;', 'vec3 c=texture2D(paint,st).rgb;').replace('c=mix(c,a.rgb,a.a);', '');
  shell(torso, [
    [.158, .291, .224],
    [.175, .31, .233],
    [.52, .278, .201],
    [.86, .258, .187],
    [1.081, .219, .179],
    [1.268, .266, .186],
    [1.34, .25, .144],
    [1.387, .118, .102]
  ], fabric, textile, true, 24, 2, .87);
  shell(torso, [
    [1.278, .096],
    [1.505, .103]
  ], warm, 'skin', false, 16, 1);
  for (const s of [-1, 1]) {
    sweep(torso, [
      [s * .114, 1.403, .083, .04],
      [s * .118, 1.354, .151, .046],
      [s * .027, 1.228, .194, .039],
      [-s * .141, 1.067, .179, .034]
    ], s > 0 ? '#fff4dd' : trim, 'silk', false, 8, 3);
    softBox(torso, s * .137, .069, .04, .184, .095, .277, .038, '#4a3442', 'silk', false, 12);
    orb(torso, s * .137, .134, .042, .08, .094, .129, ivory, 'silk', false, 12);
    rod(torso, [s * .067, .119, .028], [s * .135, .181, .129], .015, obi);
    rod(torso, [s * .205, .119, .028], [s * .135, .181, .129], .015, obi);
    if (girl) {
      const loop = orb(torso, s * .125, .999, -.262, .143, .12, .063, obi, 'silk', true, 14);
      loop.rotation.z = s * .39
    }
  }
  shell(torso, [
    [.854, .268, .202],
    [1.054, .252, .198]
  ], obi, 'silk', true, 28, 1, .84);
  const cord = ring(torso, 0, .96, 0, .269, .013, i === 8 ? '#ff8c39' : gold, 'silk', false, 26, 6);
  cord.rotation.x = PI / 2;
  cord.scale.y = .778;
  orb(torso, 0, .962, -.27, .083, .076, .054, trim, 'silk', false, 10);
  pack(torso);
  torso.scale.x = w;
  for (const s of [-1, 1]) {
    const arm = group(body, 'Sleeve', s * .216 * w, 1.291, .01);
    arms.push(arm);
    shell(arm, [
      [-.471, .126, .124],
      [-.409, .146, .12],
      [-.075, .107, .11],
      [0, .084, .086],
      [.066, .016, .016]
    ], fabric, textile, true, 18, 2, .54);
    shell(arm, [
      [-.471, .133, .129],
      [-.441, .137, .127]
    ], trim, 'silk', false, 18, 1, .54);
    orb(arm, 0, -.51, 0, .072, .088, .061, warm, 'skin', true, 12);
    orb(arm, -s * .057, -.498, .031, .031, .045, .036, warm, 'skin', false, 10);
    pack(arm)
  }
  // 满与心站在同一排。只延长浴衣和身段，袖根、下巴跟随肩线；头和脸的局部比例不变。
  if (i === 6) {
    const rise = .05;
    torso.scale.y = 1 + rise / head.position.y;
    head.position.y += rise;
    for (const arm of arms) arm.position.y += rise
  }
  return {
    root,
    head,
    arms,
    body,
    wave,
    look
  }
}

// 远景手绘分层城市。绘制一次，观景台、演员、烟花与远景处于各自的深度。
function nySummitPanorama(scene, back) {
  const canvas = makeCanvas(2560, 1440),
    p = canvas.getContext('2d'),
    rnd = rng(back ? 360 : 217);
  const path = (points, color) => {
    p.fillStyle = color;
    p.beginPath();
    p.moveTo(...points[0]);
    for (let j = 1; j < points.length; j++) p.lineTo(...points[j]);
    p.closePath();
    p.fill()
  };
  const dot = (x, y, r, col) => {
    p.fillStyle = col;
    p.beginPath();
    p.arc(x, y, r, 0, TAU);
    p.fill()
  };
  const mist = (x, y, r, col) => {
    const g = p.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, col.slice(0, 7) + '00');
    p.fillStyle = g;
    p.fillRect(x - r, y - r, r * 2, r * 2)
  };
  const sky = p.createLinearGradient(0, 120, 0, 898);
  for (const [a, col] of [
      [0, '#060f29'],
      [.29, '#101e4b'],
      [.58, '#253467'],
      [.76, '#554d89'],
      [.836, '#c07392'],
      [.90, '#725484'],
      [1, '#191e47']
    ]) sky.addColorStop(a, col);
  p.fillStyle = sky;
  p.fillRect(0, 0, 2560, 1440);
  for (let j = 0; j < 39; j++) mist(730 + rnd() * 1260, 200 + rnd() * 556, 45 + 104 * rnd(), rnd() > .5 ? '#4c81e411' : '#ec9be510');
  for (let j = 0; j < 1850; j++) {
    const x = rnd() * 2560,
      y = rnd() * 731,
      r = rnd() ** 4 * 1.24 + .32;
    dot(x, y, r, r > .97 ? '#fff4d7' : '#b1c7ffc5');
    if (r > 1.35) {
      mist(x, y, 8, '#96b9ff75');
      p.fillStyle = '#ffeff8b9';
      p.fillRect(x - .41, y - 4, .82, 8);
      p.fillRect(x - 3, y - .41, 6, .82)
    }
  }
  if (!back) {
    mist(1591, 539, 96, '#b4d4ff48');
    dot(1591, 539, 24, '#fff6ce');
    dot(1599, 531, 22, '#303c71')
  }
  for (let j = 0; j < 3; j++) {
    const points = [
      [0, 1450]
    ];
    for (let x = 0; x <= 2576; x += 16) {
      const y = 738 + j * 36 + sin(x * .013 + j * .76) * 29 + sin(x * .0073 + j * 2) * 33 + sin(x * .036) * 7 + rnd() * 9;
      points.push([x, y])
    }
    path([...points, [2576, 1450]], ['#63517e', '#44446b', '#252e56'][j])
  }
  if (!back) {
    const rows = ['#494775', '#373866', '#232c50', '#1b2247', '#131b38'];
    for (let d = 0; d < rows.length; d++) {
      let x = 0;
      while (x < 2560) {
        const scale = .68 + d * .28,
          w = Math.round((6 + 14 * rnd()) * scale),
          h = (10 + rnd() ** 2 * 44) * scale;
        const y = 806 - h + d * 48 - 22 * abs(sin(x * .021 + d)) + rnd() * 25;
        p.fillStyle = rows[d];
        p.fillRect(x, y, w, 181);
        p.fillStyle = '#151a383f';
        p.fillRect(x, y, w * .28, 181);
        p.fillStyle = '#deddff60';
        p.fillRect(x, y, w, .7);
        if (rnd() > .82) {
          p.fillStyle = '#23234a';
          p.fillRect(x + w * .69, y - 8, 1, 8);
          dot(x + w * .69, y - 8, 1.2, '#ff6e79')
        }
        for (let j = 5; j < max(h, 40); j += 5 * scale)
          for (let u = 2; u < w - 2; u += 4 * scale) {
            if (rnd() < .42) continue;
            p.fillStyle = ['#ffe5a8', '#ffe793', '#ffc476', '#b6d6ff', '#b4bcff', '#ff994f'][Math.floor(rnd() * 6)];
            p.fillRect(x + u, y + j, 2.24 * scale, 1.14 * scale)
          }
        x += w + 1
      }
      for (let j = 0; j < 460; j++) {
        const a = rnd() * 2550,
          b = 820 + d * 52 + sin(a * .011) * 18 + 16 * rnd();
        dot(a, b, .65 + rnd() * 1.52, j % 3 ? '#ffbc5b' : '#fff6b4')
      }
    }
    for (let i = 0; i < 4; i++) {
      const a = 883 + i * 33;
      for (let j = 0; j < 400; j++) {
        const x = 380 + j * 4.45,
          y = a + sin(x * .016 + i * 2) * 31;
        const col = j % 9 === 0 ? '#ff8271' : '#ffde88';
        dot(x, y, 1.46, col);
        if (j % 4 === 0) mist(x, y, 7, col + '80')
      }
    }
    for (let j = 0; j < 96; j++) mist(590 + rnd() * 1340, 805 + rnd() * 205, 28 + 37 * rnd(), j % 3 ? '#ed87621c' : '#f8a6ec15')
  } else {
    for (let j = 0; j < 180; j++) {
      const x = rnd() * 2560,
        h = 45 + 105 * rnd(),
        y = 865 - 27 * cos(x * .02);
      path([
        [x - h * .41, y],
        [x, y - h],
        [x + h * .41, y]
      ], '#19233c')
    }
  }
  if (!back) {
    // 与山路末段同一侧的信号塔。
    p.strokeStyle = '#ff936b';
    p.lineWidth = 2;
    const x = 1490;
    for (const s of [-1, 1]) {
      p.beginPath();
      p.moveTo(x + s * 20, 806);
      p.lineTo(x + 4 * s, 701);
      p.lineTo(x, 666);
      p.stroke()
    }
    for (let j = 0; j < 8; j++) {
      const y = 702 + j * 12,
        w = 4 + j * 1.8;
      p.strokeStyle = j % 2 ? '#ff9d75' : '#ffe9ac';
      p.beginPath();
      p.moveTo(x - w, y);
      p.lineTo(x + w, y);
      p.lineTo(x - w - 2, y + 12);
      p.stroke()
    }
    p.fillStyle = '#ffd887';
    p.fillRect(x - 15, 728, 30, 5);
    p.fillRect(x - 9, 699, 18, 4);
    dot(x, 666, 2.6, '#fff6df');
    mist(x, 666, 13, '#ff5746b2');
  }
  const tex = canvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  const mat = new T.MeshBasicMaterial({
    map: tex,
    toneMapped: false,
    side: T.DoubleSide
  });
  const hills = new T.Mesh(new T.PlaneGeometry(206, 116), mat);
  hills.name = back ? '山道' : '城市';
  hills.position.set(0, 6, back ? 54 : -54);
  if (back) hills.rotation.y = PI;
  scene.add(hills)
}

function makeNYSummit(scene) {
  nySummitPanorama(scene, false);
  nySummitPanorama(scene, true);
  const deck = group(scene, '展望台'),
    lot = group(scene, '停车坪'),
    tint = '#532f44',
    warm = '#ffc269',
    red = '#cd3740',
    r = rng(913);
  for (let j = 0; j < 29; j++) {
    const z = -2.75 + .472 * j;
    box(deck, 0, -.076, z, 32, .15, .464, ['#665370', '#5c516e', '#63516c'][j % 3]);
    for (let s = -1; s <= 1; s += 2) box(deck, s * (2 + j % 3), .001, z, .018, .002, .46, '#352b48')
  }

  function lantern(x, y, z, parent = deck) {
    const lamp = group(parent, '灯', x, y, z);
    orb(lamp, 0, 0, 0, .197, .252, .197, '#ff8941', 'neon', false, 16);
    for (let k = -2; k <= 2; k++) {
      const ringY = k * .077,
        d = .197 * sqrt(1 - (ringY / .252) ** 2);
      ring(lamp, 0, ringY, 0, d, .009, k === 0 ? '#fff5bc' : '#ffdd7e', 'neon', false, 16, 4).rotation.x = PI / 2
    }
    for (const s of [-1, 1]) rod(lamp, [0, s * .209, 0], [0, s * .264, 0], .106, tint, 'silk', false, 14);
    rod(lamp, [0, -.256, 0], [0, -.386, 0], .024, red);
    orb(lamp, 0, -.389, 0, .042, .074, .042, warm, 'silk', false, 9)
  }
  for (let j = -9; j <= 9; j++) {
    const x = j * 1.52;
    box(deck, x, .566, -2.55, .145, 1.18, .14, tint);
    box(deck, x, 1.186, -2.55, .201, .092, .21, warm);
    if (abs(j) % 3 === 2) lantern(x, 1.48, -2.55)
  }
  for (const y of [.18, .77, 1.043]) box(deck, 0, y, -2.55, 29, y === 1.043 ? .107 : .05, .117, '#a34540');
  for (const s of [-1, 1]) {
    for (let j = 0; j < 6; j++) {
      const x = s * (8.16 + .33 * j),
        z = -2.2 + 2.35 * j;
      rod(deck, [x, 0, z], [x, 4.01, z], .105, '#412742', 'silk', false, 10);
      box(deck, x, 3.926, z, 1.39, .119, .168, '#a54838');
      box(deck, x, 4.04, z, 1.53, .103, .215, tint);
      rod(deck, [x - s * .45, 3.491, z], [x - s * .45, 3.976, z], .018, tint);
      lantern(x - s * .45, 3.316, z)
    }
    for (let j = 0; j < 13; j++) {
      const x = s * (2.9 + .467 * j),
        z = 11 + r() * 2.4;
      rod(lot, [x, 0, z], [x, 5, z], .133, tint);
      for (let a = 0; a < 4; a++) rod(lot, [x, .65 + a, z], [x, 3.91 + a, z], 1.32 - a * .169, ['#25274a', '#39355b', '#303556', '#49466c'][a], 'silk', false, 10, .048)
    }
    for (let j = 0; j < 6; j++) {
      const x = s * (2 + .851 * j),
        y = 3.8 + .58 * sin(j * .58);
      rod(lot, [x, 0, 10.3], [x, y, 10.3], .038, tint);
      rod(lot, [x, y - .12, 10.3], [x - s * .35, y - .12, 10.3], .025, tint);
      lantern(x - s * .316, y - .483, 10.3, lot)
    }
  }
  box(lot, 0, -.135, 16, 22, .227, 11, '#2d2c50');
  pack(lot);
  pack(deck)
}
// 远层小菊、双芯大玉、垂柳分层编排，复用同一批次。烟花深度在灯笼和观众后方、天空画布前方。
function nySummitFireworks(scene, renderer) {
  const mobile = (navigator.maxTouchPoints || 0) > 0,
    maxN = mobile ? 7400 : 11900;
  const geo = new T.BufferGeometry(),
    pos = new T.BufferAttribute(new Float32Array(maxN * 3), 3),
    clr = new T.BufferAttribute(new Float32Array(maxN * 4), 4);
  pos.setUsage(T.DynamicDrawUsage);
  clr.setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position', pos);
  geo.setAttribute('rgba', clr);
  const mat = new T.ShaderMaterial({
    blending: T.AdditiveBlending,
    transparent: true,
    depthTest: true,
    depthWrite: false,
    toneMapped: false,
    vertexShader: `attribute vec4 rgba;varying vec4 tint;
   void main(){tint=rgba;gl_Position=vec4(position.xy,.9978,1.);gl_PointSize=position.z;}`,
    fragmentShader: `varying vec4 tint;
   void main(){vec2 uv=gl_PointCoord*2.-1.;float q=dot(uv,uv);
      float g=max(0.,1.-q);float core=1.-smoothstep(0.,.155,q);
      gl_FragColor=vec4(mix(tint.rgb,vec3(1.),.137*core),tint.a*(.318*g*g+.912*core));}`
  });
  const fireworks = new T.Points(geo, mat);
  fireworks.name = '花火';
  fireworks.frustumCulled = false;
  fireworks.renderOrder = 4;
  scene.add(fireworks);
  const gold = [1, .61, .16],
    ivory = [1, .86, .53],
    sakura = [1, .137, .285],
    peach = [1, .34, .104],
    aqua = [.145, .72, 1],
    lilac = [.62, .22, 1];
  // 前九发保留音效时间点。最后两秒由两岸向中心收拢，金色柳枝跨过最后一发继续飘落。
  const main = [
    [13.37, .50, .259, .232, gold, sakura],
    [14.82, .269, .257, .185, aqua, ivory],
    [15.61, .74, .225, .178, sakura, gold],
    [16.41, .502, .265, .264, lilac, gold],
    [17.62, .127, .21, .164, gold, peach, true],
    [17.83, .866, .226, .169, gold, sakura, true],
    [18.692, .324, .186, .183, gold, sakura, true],
    [18.93, .683, .182, .177, gold, aqua, true],
    [19.44, .50, .267, .267, gold, sakura, true]
  ];
  const byTime = [
    [13.71, .202, .34, .1, peach],
    [13.81, .796, .349, .102, aqua],
    [14.22, .089, .209, .094, sakura],
    [14.36, .899, .241, .112, lilac],
    [14.95, .614, .364, .09, sakura],
    [15.3, .431, .155, .105, peach],
    [15.81, .106, .33, .108, gold],
    [15.99, .902, .305, .112, gold],
    [16.58, .277, .315, .133, sakura],
    [16.659, .713, .325, .129, aqua],
    [17.04, .18, .134, .099, lilac],
    [17.12, .809, .149, .102, peach],
    [17.79, .365, .31, .12, aqua],
    [17.91, .619, .317, .128, sakura],
    [18.15, .504, .14, .12, ivory],
    [18.44, .208, .325, .103, lilac],
    [18.51, .799, .33, .103, aqua],
    [19.15, .104, .218, .137, sakura],
    [19.24, .898, .192, .133, lilac],
    [19.52, .214, .396, .078, aqua],
    [19.58, .777, .388, .082, sakura],
    [19.72, .041, .371, .074, ivory],
    [19.77, .962, .36, .078, ivory]
  ];
  const random = rng(20270101),
    limit = V(),
    shots = [];
  // 只在进入放映厅时采样球壳和内芯。不同深度的火星有不同的半径、速度、亮度与寿命。
  function make([time, x, y, size, outer, core = ivory, willow = false], small) {
    const count = small ? (mobile ? 36 : 52) : willow ? (mobile ? 108 : 141) : (mobile ? 102 : 159);
    const trails = small ? 4 : willow ? (mobile ? 11 : 14) : 8;
    const rays = [],
      phase = TAU * random();
    for (let i = 0; i < count; i++) {
      const inner = i % 3 === 1,
        a = phase + 2.39996323 * i,
        z = 2 * (i + .5) / count - 1;
      const r = (inner ? .505 : .993) * (.919 + random() * .119) * sqrt(1 - z * z) * (1 + .141 * z);
      rays.push({
        x: r * cos(a),
        y: r * sin(a),
        tone: inner ? core : outer,
        heat: .81 + z * .216,
        tw: TAU * random(),
        life: (willow && !inner ? 2.78 : small ? 1.02 : 1.53) * (.811 + .368 * random())
      })
    }
    shots.push({
      time,
      x,
      y,
      size,
      outer,
      core,
      willow,
      small,
      rays,
      trails,
      flight: small ? .712 : 1,
      tilt: (.5 - x) * .137
    })
  }
  for (const s of main) make(s, false);
  for (const s of byTime) make(s, true);
  // 弹道按同龄火星共用，每帧只算一次阻力、重力和尾迹位置。
  const extend = new Float32Array(14),
    drop = new Float32Array(14);
  return function draw(t, camera) {
    if (t < 12) {
      fireworks.visible = false;
      return 0
    }
    let n = 0,
      flash = 0;
    const ar = camera.aspect,
      ratio = renderer.getPixelRatio?.() || 1;
    const px = clamp(min(innerWidth, innerHeight) * ratio / 720, .55, 2.6);
    // 用人物头顶上方的安全线约束升空与下坠。竖屏留出纵深，横屏保持圆形烟花。
    const floor = clamp((1 - limit.set(0, 2.83, .25).project(camera).y) * .5, .105, .661);
    const scale = floor / .56,
      radius = min(scale, ar * .87);

    function add(x, y, size, color, a) {
      if (n >= maxN || a < .008 || y >= floor || y < -.006 || x < -.006 || x > 1.006) return;
      const fade = min(1, (floor - y) * 33);
      pos.setXYZ(n, x * 2 - 1, 1 - y * 2, max(1, px * size));
      clr.setXYZW(n, color[0], color[1], color[2], a * fade);
      n++
    }
    for (const s of shots) {
      const age = t - s.time;
      if (age < -s.flight || age > (s.willow ? 3.31 : s.small ? 1.21 : 1.82)) continue;
      const x = s.x,
        y = s.y * scale,
        span = radius * s.size;
      if (age < 0) {
        const len = s.small ? 14 : 25;
        for (let i = 0; i < len; i++) {
          const k = i / len,
            b = k * .43 - age;
          if (b > s.flight) break;
          const u = b / s.flight;
          add(x + s.tilt * u + .0022 * sin(27 * u + x * 9), y + (floor - y) * u * (.44 + .56 * u), i === 0 ? (s.small ? 10 : 17) : 6 - 3 * k, i % 4 ? s.outer : ivory, .95 * (1 - k))
        }
        continue
      }
      if (!s.small) flash = max(flash, exp(-age * 3.6));
      const lit = exp(-age * 5.8),
        h = s.small ? .84 : 1;
      add(x, y, 152 * h, s.outer, .92 * lit);
      add(x, y, 41 * h, s.core, lit);
      const gap = s.willow ? .046 : .035;
      let steps = 0;
      for (let j = 0; j < s.trails; j++) {
        const at = age - j * gap;
        if (at < 0) break;
        extend[j] = span * (1 - exp(-at * (s.willow ? 3.69 : 4.4)));
        drop[j] = radius * (s.willow ? .043 : s.small ? .055 : .078) * at * at;
        steps++
      }
      const glow = smooth(age / .141);
      // 漫射光与同色主炮共用点精灵，防止弱光设备上只剩一圈断续白点。
      const ambient = glow * exp(-age * 1.52);
      add(x, y, 282 * h, s.outer, .233 * ambient);
      for (const r of s.rays) {
        if (age > r.life) continue;
        const u = age / r.life,
          twinkle = cos(19 * age + r.tw);
        const alpha = (1 - u * u * u) * (.85 + .15 * twinkle) * r.heat;
        const dx = r.x / ar,
          dy = r.y;
        for (let j = 0; j < steps; j++) {
          const a = j === 0 ? 1.29 : glow * (s.willow ? .90 : .76) * (1 - j / s.trails);
          const tip = j === 0 && twinkle > .929;
          add(x + dx * extend[j], y + dy * extend[j] + drop[j], h * (j === 0 ? (tip ? 19 : 13) : 9.6 - 4.5 * j / s.trails),
            tip ? ivory : r.tone, alpha * a)
        }
      }
    }
    fireworks.visible = n > 0;
    geo.setDrawRange(0, n);
    pos.needsUpdate = true;
    clr.needsUpdate = true;
    return flash
  }
}

// 结尾只是独立摄影棚。在游戏现有 WebGLRenderer 上运行，不设置游戏镜头或上一个场景的状态。
function makeNYEnding(renderer) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(44, 1, .045, 220);
  scene.name = '约定的山顶';
  scene.background = new T.Color('#07102d');
  makeNYSummit(scene);
  const cast = nyCast.map((_, i) => makeNYFriend(i));
  const figures = group(scene, '等你'),
    zero = makeRider(false, 'kimono'),
    bike = makeScooter({});
  const parking = scene.getObjectByName('停车坪');
  const flare = nySummitFireworks(scene, renderer);
  for (const a of cast) {
    figures.add(a.root);
    a.root.position.z = -.016 * (['满', '心'].includes(a.root.name) ? 2.825 : a.root.position.x) ** 2;
    shadow(a.root, 0, .032, .967, .549, .48);
    shadow(a.root, 0, .017, .611, .28, .31, .014)
  }
  scene.add(zero.root, bike.root);
  const zShadow = group(scene, 'Zero silhouette');
  shadow(zShadow, 0, 0, .989, .565, .49);
  shadow(zShadow, 0, 0, .596, .29, .33, .015);
  bike.root.position.set(-1.29, .012, 8.8);
  bike.root.rotation.y = -2.191;
  bike.animate(0, -.24);
  shadow(bike.root, 0, -.014, 1.8, 3.67, .59);
  const oldColor = V(),
    oldDay = V(),
    oldLight = V(),
    oldFog = new T.Vector2();
  let disposed = false;
  const look = (x, y, z, X, Y, Z, h, offset = 0) => {
    camera.position.set(x, y, z);
    camera.lookAt(X, Y, Z);
    camera.fov = 360 / PI * Math.atan(h * .5 / Math.hypot(X - x, Y - y, Z - z));
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9] = offset;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld()
  };

  function render(t) {
    if (disposed) return;
    t = clamp(t, 0, 20);
    const reverse = t >= 4.8 && t < 9.6,
      face = t < 4.8,
      ar = camera.aspect = innerWidth / max(innerHeight, 1);
    const gate = (a, b) => smooth((t - a) / (b - a)),
      wide = max(3.89, 15.91 / ar);
    figures.visible = !reverse;
    zero.root.visible = !face;
    zShadow.visible = !face;
    bike.root.visible = reverse;
    parking.visible = reverse;
    if (face) {
      // 队伍前方，广移出半步，在两人预留的位置等候。
      const q = gate(.46, 4.72),
        e = gate(2.3, 4.8);
      look(mix(.56, -.45, q), mix(1.74, 1.636, q), mix(11.14, 4.9, q), mix(.14, 0, q), mix(1.285, 1.708, q), e * .31, mix(wide, max(2.16, 3 / ar), q), .075 * (1 - q))
    } else if (reverse) {
      // 反打，零二下车后小跑过来。镜头跟着后退，电驴留在她身后。
      const q = gate(5.12, 9.56),
        p = q * 7.02,
        step = PI * p / .389;
      const strength = gate(5.12, 5.8) * (1 - gate(8.75, 9.56));
      const cx = .684 + .059 * strength * sin(step),
        cz = 7.46 - p;
      zero.animate(t, {
        mood: t > 8.13 ? 'joy' : 'proud',
        lean: .24 * strength * sin(step)
      });
      zero.root.position.set(cx, .014 + strength * .056 * abs(sin(step)), cz);
      zero.root.rotation.y = -PI + .134 * strength * sin(step) - .08;
      zero.chest.rotation.x = .056 * strength;
      zero.head.rotation.z += -.105 * gate(8.21, 9.47);
      for (let j = 0; j < 2; j++) {
        const leg = zero.limbs[j],
          k = j ? 1 : -1;
        leg.thigh.rotation.x = .29 * strength * k * cos(step);
        leg.lower.rotation.x = .36 * strength * max(0, k * sin(step));
        const swing = zero.arms[j];
        swing.rotation.order = 'ZXY';
        const f = strength * .114 * k * cos(step);
        const v = zero.hands[j].position;
        v.z += f;
        const end = v.clone().sub(swing.position).sub(zero.hips.position);
        swing.scale.y = end.length() - .028;
        swing.quaternion.setFromUnitVectors(V(0, 1, 0), end.normalize().applyQuaternion(zero.chest.quaternion.clone().invert()));
        if (typeof NYFurisode !== 'undefined') NYFurisode.drape(swing, zero.chest, V(0, 1, 0))
      }
      look(mix(.31, .657, q), 1.49 + .062 * q, cz - mix(5.068, 2.22, q), mix(.08, .69, q), mix(1.246, 1.717, q), cz, mix(max(3.27, 5.89 / ar), max(2.015, 1.52 / ar), q))
    } else {
      // 广与零二向彼此转身，随后同步转向山下。最后留下足够的星空。
      const turn = gate(10.45, 12.33),
        q = gate(10.95, 14.18),
        drift = gate(14.18, 20);
      for (const leg of zero.limbs) {
        leg.thigh.rotation.x = 0;
        leg.lower.rotation.x = 0
      }
      zero.animate(t, {
        mood: t < 10.12 ? 'joy' : 'proud'
      });
      zero.root.position.set(.685, .012, .435 - .435 * turn);
      zero.root.rotation.y = mix(-1.115, -PI + .072, turn);
      zero.head.rotation.x -= .111 + .108 * turn;
      zero.head.rotation.z -= .148 * (1 - turn);
      const f = clamp(1.1 / ar),
        h = wide * (.996 + .142 * drift);
      look(-.43 * (1 - q) + .42 * drift, 1.557 + 1.69 * q + .31 * drift, 4.9 + 8.71 * q + 1.41 * drift,
        -.025, mix(1.49, 1.311, q), 0, mix(max(2.811, 3.292 / ar), h, q), q * (.275 + .176 * f + .053 * drift))
    }
    zShadow.position.set(zero.root.position.x, 0, zero.root.position.z);
    if (!reverse) cast.forEach((a, i) => {
      const x = nyCast[i][7],
        hero = i === 4,
        turn = gate(10.493 + .065 * sin(i), 12.142 + .301 * cos(i * 1.92));
      const ready = gate(.17 + i * .077, 1.32 + .09 * i);
      const greet = ready * (1 - gate(3.78 + i * .044, 5.08));
      const walk = gate(10.56, 12.21);
      if (hero) {
        a.root.position.x = face ? 0 : x;
        a.root.position.z = face ? ready * .446 : mix(.446, 0, walk);
        a.root.rotation.y = face ? .111 * sin(t * 1.64) : mix(1.008, PI - .073, turn)
      } else {
        const toPeople = -Math.sign(x) * .46;
        a.root.rotation.y = mix(mix(toPeople, -x * .044, ready), Math.sign(-x) * (PI - .076), turn)
      }
      a.look(t);
      a.body.position.y = .005 + .01 * sin(2.47 * t + i) + .047 * greet * abs(sin(5 * t + i)) * a.wave;
      a.head.rotation.y = hero ? -.147 * sin(1.331 * t) * (1 - turn) : .107 * sin(t * 2.3 + 2 * i);
      a.head.rotation.x = .039 * cos(3.21 * t + i) - turn * (.194 + .063 * sin(t * 1.84 + i));
      a.head.rotation.z = -.025 + .04 * sin(t * 1.31 + i);
      a.arms.forEach((arm, j) => {
        const s = j ? 1 : -1,
          w = j === 0 ? (a.wave > .6 ? greet : .014 * greet) : 0;
        arm.rotation.order = 'YXZ';
        arm.rotation.z = s * (.273 + .047 * sin(t * 2.14 + i) + w * (1.968 + .296 * sin(t * 8.65 + i)));
        arm.rotation.y = -s * (.261 + .259 * w);
        arm.rotation.x = -.086 - .073 * (1 - w) * sin(t * 1.32 + i) + .18 * w
      })
    });
    const pulse = flare(t, camera);
    oldDay.copy(dayTones.value);
    oldColor.copy(haze.value);
    oldLight.copy(light.value);
    oldFog.copy(fogSpan.value);
    const prevSun = sunMode.value;
    try {
      sunMode.value = 0;
      dayTones.value.set(.094, .502 - .302 * pulse, .65);
      haze.value.set(.216, .206, .381);
      fogSpan.value.set(22, 112);
      light.value.set(-.291, .795, reverse ? -.87 : .91).normalize();
      renderer.render(scene, camera)
    } finally {
      sunMode.value = prevSun;
      dayTones.value.copy(oldDay);
      haze.value.copy(oldColor);
      light.value.copy(oldLight);
      fogSpan.value.copy(oldFog)
    }
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    const sharedG = new Set(Object.values(cache)),
      sharedM = new Set([...materials.values(), ...blobs.values()]);
    // 新年礼服使用游戏共用的布料图集。原车手与服装预览仍会继续复用它们。
    zero.root.traverse(o => {
      const m = o.material,
        tex = m?.uniforms?.paint?.value;
      if (tex && tex !== zero.tex && m.name === 'silk') sharedM.add(m)
    });
    const geo = new Set(),
      mats = new Set(),
      textures = new Set();
    scene.traverse(o => {
      if (o.geometry && !sharedG.has(o.geometry)) geo.add(o.geometry);
      if (o.material && !sharedM.has(o.material)) {
        const m = o.material;
        mats.add(m);
        const tex = m.map || m.uniforms?.paint?.value;
        if (tex) textures.add(tex)
      }
    });
    for (const pool of [geo, mats, textures])
      for (const resource of pool) resource.dispose();
    scene.clear()
  }
  return {
    render,
    dispose
  }
}

;
