// src/city.js

// 樱坂市商铺共用一个招牌图集。栏杆、灯具和建筑是可回收的三维实例。
function signAtlas() {
  let c = makeCanvas(1024, 1024),
    q = c.getContext('2d');
  const signs = [
    ['#e25952', '樱 坂 面 包 房', 'BAKERY'],
    ['#218f83', '晴  川  便  利', 'MART'],
    ['#f59079', '桃 子 咖 啡', 'CAFE'],
    ['#597aa3', '小  町  书  屋', 'BOOKS'],
    ['#de7549', '风  铃  食  堂', 'DINER'],
    ['#6a92b4', '樱坂中心站', 'BUS STOP'],
    ['#f47293', '小零二 · 甜品', 'SWEETS'],
    ['#5d577d', '骑 行 俱 乐 部', '002']
  ];
  for (let [i, [b, text, tag]] of signs.entries()) {
    let y = i * 128;
    q.fillStyle = b;
    q.fillRect(0, y, 1024, 128);
    q.fillStyle = '#fff4da';
    q.lineWidth = 5;
    q.strokeStyle = '#ffe7b2';
    q.strokeRect(8, y + 7, 1008, 114);
    q.textBaseline = 'middle';
    q.textAlign = 'left';
    q.font = '900 78px "Microsoft YaHei",sans-serif';
    q.fillText(text, 54, y + 68, 615);
    q.font = 'italic 900 56px Arial';
    q.textAlign = 'right';
    q.fillText(tag, 967, y + 65, 261)
  }
  const m = toon('neon', canvasTexture(c));
  return (p, i, x, y, z, w, h) => {
    let g = grid(1, 1, (u, v) => [w * (u - .5), h * (v - .5), 0, '#ffffff', u * .998 + .001, 1 - (i + 1 - v * .988 + .006) / 8]);
    return setAt(node(p, g, m), x, y, z)
  }
}

function cityKit(atlas) {
  const {
    add
  } = atlas, display = signAtlas(), wall = ['#f9c698', '#d1e5db', '#ffd8cb', '#ecd7bf', '#9dc7d2', '#f1c667', '#ffb4b2', '#d5bfe0'], awning = ['#dc6557', '#27998e', '#ef827d', '#5378a1', '#f08c66', '#5488a4', '#ed8399', '#69537c'];

  function shop(i) {
    let p = group(null, 'Shop'),
      n = [2, 1, 3, 4, 5, 8, 3, 6][i],
      H = 3.65 + n * 2.639,
      w = 9.85;
    const trim = '#fff0d5',
      tile = '#6a7186',
      glass = '#547792';
    box(p, 0, H * .5, 0, w, H + .5, 8.1, wall[i]);
    box(p, 0, H + .392, 0, w + .306, .361, 8.42, trim);
    box(p, -2.4, H + .817, .961, 2.69, 1.165, 2.29, tile);
    if (i % 2)
      for (let j of [-1, 1]) {
        rod(p, [2, H + .27, -2 + j], [2, H + 2.336, -2 + j], .765, trim, 'silk', false, 10);
        rod(p, [2, H + 2.194, -2 + j], [2, H + 2.365, -2 + j], .836, awning[i], 'silk', false, 10)
      }
    for (let k = 0; k < n; k++) {
      let y = 4.99 + 2.639 * k;
      box(p, 0, y - 1.21, 4.093, w + .05, .138, .218, trim);
      for (let j = -2; j <= 2; j++) {
        let x = 1.83 * j;
        box(p, x, y, 4.104, 1.49, 1.763, .155, trim);
        box(p, x, y, 4.19, 1.269, 1.533, .038, (i + k + j) % 3 === 0 ? '#8bc1d6' : glass, 'window');
        box(p, x, y + .353, 4.226, 1.322, .064, .052, '#cae6e9');
        box(p, x, y, 4.216, .056, 1.478, .052, trim);
        if (i % 3 === 1) {
          box(p, x, y - .912, 4.399, 1.825, .174, .719, wall[i]);
          box(p, x, y - .449, 4.68, 1.774, .659, .138, '#abcacc');
          box(p, x, y - .087, 4.69, 1.776, .089, .131, tile)
        }
      }
      for (let s of [-1, 1])
        for (let j = -1; j <= 1; j++) box(p, s * 4.94, y, j * 2.179, .044, 1.468, 1.467, (i + j + k) % 3 === 1 ? '#6990a8' : '#507297', 'window')
    }
    box(p, 0, 1.416, 4.167, w - .621, 2.653, .22, '#6d829d', 'window');
    for (let j = 0; j < 7; j++) box(p, -4.524 + j * 1.508, 1.354, 4.283, .112, 2.64, .152, trim);
    box(p, 0, .126, 4.308, 9.586, .22, .381, tile);
    for (let j = -2; j <= 2; j++) {
      box(p, j * 2.013, 1.713, 4.343, 1.742, .18, .032, awning[i]);
      box(p, j * 2.013, 1.544, 4.343, 1.742, .091, .032, trim)
    }
    box(p, 0, 3.32, 4.346, 9.787, 1.051, .481, awning[i]);
    display(p, i, 0, 3.32, 4.594, 9.476, .993);
    for (let j = 0; j < 18; j++) {
      let col = j % 2 ? awning[i] : trim,
        x = (j - 8.5) * .526;
      box(p, x, 2.661, 4.684, .526, .137, .964, col).rotation.x = .266;
      box(p, x, 2.433, 5.124, .526, .235, .083, col)
    }
    for (let s of [-1, 1]) {
      box(p, 4.276 * s, .419, 4.716, .977, .726, .653, '#c28a75');
      orb(p, 4.276 * s, .922, 4.716, .565, .437, .442, '#65aa63', 'silk', false, 9)
    }
    return pack(p)
  }
  for (let i = 0; i < 8; i++) add('shop' + i, shop(i));
  let trafficLight = group(null, 'Traffic signal');
  rod(trafficLight, [0, 0, 0], [0, 5.983, 0], .078, '#675d69', 'silk', false, 9);
  rod(trafficLight, [0, 5.796, 0], [3.819, 5.796, 0], .077, '#776877', 'silk', false, 8);
  softBox(trafficLight, 3.368, 5.424, 0, 1.761, .708, .435, .131, '#383346', 'silk', false, 12);
  for (let i = 0; i < 3; i++) {
    rod(trafficLight, [2.875 + .492 * i, 5.411, .208], [2.875 + .492 * i, 5.411, .24], .184, ['#af504d', '#8d714c', '#61ffbe'][i], 'unlit', false, 12)
  }
  add('light', pack(trafficLight));
  let lamp = group(null, 'Avenue lamp');
  sweep(lamp, [
    [0, -.066, 0, .106],
    [0, 3.694, 0, .088],
    [.06, 5.248, 0, .077],
    [.488, 5.613, 0, .076],
    [1.175, 5.703, 0, .072]
  ], '#565168', 'silk', false, 8, 3);
  orb(lamp, 1.311, 5.693, 0, .524, .148, .196, '#69596c');
  orb(lamp, 1.311, 5.599, 0, .453, .093, .161, '#fff7cf', 'neon');
  add('lamp', pack(lamp));
  const station = group(null, 'Bus shelter');
  for (let s of [-1, 1]) {
    box(station, s * 2.068, 1.425, -.733, .123, 2.875, .156, '#416e85');
    box(station, s * 2.068, .449, .123, .123, .89, .934, '#416e85')
  }
  box(station, 0, 1.482, -.781, 4.014, 2.657, .09, '#92b6bc');
  box(station, 0, 2.932, 0, 4.832, .162, 2.457, '#5992af');
  box(station, 0, 2.747, 1.157, 4.631, .676, .129, '#5992af');
  display(station, 5, 0, 2.767, 1.227, 4.583, .616);
  box(station, 0, .549, .054, 4.231, .157, .729, '#fcad5c');
  add('busstop', pack(station));
  let billboard = group(null, 'Billboard');
  box(billboard, 0, 4.9, 0, .19, 9.8, .219, '#756479');
  box(billboard, 0, 9.133, 0, 4.744, 1.727, .266, '#fff5e1');
  display(billboard, 7, 0, 9.135, .142, 4.567, 1.527);
  add('board', pack(billboard));
  return ({
    objs,
    place,
    add,
    D,
    k,
    i,
    side,
    zone,
    r,
    detail
  }) => {
    const x = side,
      edge = zone === 'edge',
      j = routeIndex(k),
      cross = zone === 'city' && isJunction(k),
      yaw = -x * PI * .5;
    if (cross) {
      place(objs, 'light', D + 3.86, x * 5.838, 0, 1, side === 1 ? PI : 0);
      place(objs, 'light', D + 20.28, x * 5.838, 0, 1, side === 1 ? PI : 0);
      place(objs, 'linden', D + 22, side * 9.789, -.22, .832);
      for (let z of [2, 22]) place(objs, 'shop' + mod(k + z + side, 8), D + z, x * 21.81, -.21, 1, yaw);
      return
    }
    for (let n = 0; n < (edge ? 1 : 2); n++) {
      let type = edge ? ((k + side + 2) % 3) : Math.floor(r() * 8);
      place(objs, 'shop' + type, D + 5.7 + n * 11.76, x * (edge ? 17.465 : 14.31), -.088, 1, yaw);
      if (!edge) place(objs, 'shop' + (4 + Math.floor(r() * 4)), D + 8 + n * 10.81, x * (26.061 + r() * 5.6), -.18, 1 + r() * .42, yaw);
      place(objs, 'shade', D + 5.71 + n * 11.46, x * (edge ? 16.07 : 12.776), .06, [14.097, 1, 14.929], 0, true)
    }
    place(objs, 'lamp', D + 1.35, x * 5.97, .04, 1, side > 0 ? PI : 0);
    if (j % 3 === 0 && side > 0) place(objs, 'busstop', D + 14.416, x * 7.216, .069, 1, yaw);
    if (j % 5 === 0 && side < 0) place(objs, 'board', D + 8.116, x * 7.884, .015, 1, -side * .288);
    for (let f of [4.096, 20.632]) {
      place(objs, j % 3 === 1 ? 'sakura' : 'linden', D + f, x * 7.027, .02, .827, r() * 6);
      place(objs, 'shade', D + f, x * 7.023, .062, [5.94, 1, 4.79], 0, true)
    }
    for (let n = 0; n < 3; n++) place(objs, 'bush', D + 7 + n * 1.43, x * 6.625, .036, .676, 0);
    if (edge) {
      place(objs, 'farm', D + 15, x * 27.331, -.16, .961, yaw);
      for (let n = 0; n < 4; n++) place(objs, 'cedar', D + r() * 21.8, x * (19 + 7 * r()), -.23, .852 + r() * .84, r() * TAU)
    }
  }
}



;
