// src/world.js

// 世界里前进方向为 -Z。道路、轮胎、路肩、交通都共用这条曲线的局部坐标。
const TILE = Tune.tile,
  half = Tune.road / 2,
  mod = (n, k) => ((n % k) + k) % k;

// 两条分支用同一个横断面生成，道路、车轮、投影均读取所选支路的同一条中线。
let crossingPlan = null;

function resetForks(s) {
  s.region = s.cityRun ? 'city' : 'farm';
  s.fork = null;
  s.lastFork = null;
  s.nextFork = s.cityRun ? Math.round((s.start + 1150) / TILE) * TILE : Infinity;
  s.routeStart = s.start;
  s.forkCount = 0;
  crossingPlan = s.cityRun ? s : null
}

function forkReserved(s, d) {
  const at = c => d >= c - 95 && d <= c + 108;
  return !!s.cityRun && (at(s.nextFork) || !!s.lastFork && at(s.lastFork.d))
}

function tickForks(s, events) {
  if (!s.cityRun) return;
  crossingPlan = s;
  if (!s.forkCount && s.routeStart !== s.start) {
    s.nextFork = Math.round((s.start + 1150) / TILE) * TILE;
    s.routeStart = s.start
  }
  // 高速机甲在 130 米处只剩不到半秒。按当前段预期极速提前播报，落地后不撤回已读提示。
  const preview = s.phase === 'flight' || s.phase === 'pickup' ? max(130, 2.1 * (s.drive?.dashPeak || 0) / 3.6) : 130;
  if (s.d >= s.nextFork - preview) {
    if (!s.fork || s.fork.d !== s.nextFork) {
      s.fork = {
        id: s.forkCount + 1,
        d: s.nextFork,
        from: s.region,
        choice: ''
      };
      if (events) events('routeAhead', s.fork)
    }
    if (s.d >= s.fork.d) {
      s.forkCount++;
      s.fork.choice = s.region = s.x < 0 ? 'farm' : 'city';
      s.lastFork = s.fork;
      const variation = rng(((s.seed || 0) ^ Math.imul(s.forkCount, 1375180911)) >>> 0);
      s.nextFork = s.fork.d + TILE * (113 + Math.floor(variation() * 17));
      if (events) events('routeChoice', s.fork)
    }
  }
  if (s.fork && s.d > s.fork.d + 110) s.fork = null
}

function crossingAt(d) {
  const s = crossingPlan;
  if (!cityLoop || !s) return Infinity;
  if (d >= s.nextFork - 140 && d <= s.nextFork + 250) return s.nextFork;
  if (s.lastFork && d >= s.lastFork.d - 140 && d <= s.lastFork.d + 250) return s.lastFork.d;
  return Infinity
}
const forkPitch = q => q <= 0 || q >= 120 ? 0 : 11.4 * smooth(q / 47) * (1 - smooth((q - 57) / 63));

function routeAxis(d) {
  if (NYStory.active) return nyRouteAxis(d);
  let a = d * .0215 + .28,
    b = d * .049 - .52;
  let x = 13 * sin(a) + 3.65 * sin(b) + 4.2 * sin(.009 * d),
    y = 1.48 * sin(.026 * d + .56) + .39 * sin(.055 * d);
  let dx = .2795 * cos(a) + .17885 * cos(b) + .0378 * cos(.009 * d),
    dy = .03848 * cos(.026 * d + .56) + .02145 * cos(.055 * d);
  const q = d - crossingAt(d);
  // 路口前的直道给竖屏玩家留出完整读牌距离。平滑收拢曲率，保留原有起伏。
  if (q > -139 && q < 223) {
    const w = u => 1 - .925 * smooth((u + 139) / 70) * (1 - smooth((u - 120) / 103));
    dx = dx * w(q) + x * (w(q + .025) - w(q - .025)) * 20;
    x *= w(q)
  }
  const yaw = Math.atan(dx),
    co = cos(yaw),
    si = sin(yaw);
  return {
    x,
    y,
    yaw,
    co,
    si,
    slope: Math.atan(dy * co),
    q
  }
}

function road(d) {
  let r = routeAxis(d),
    q = r.q;
  if (q > 0 && q < 120 && crossingPlan?.lastFork?.d === crossingAt(d)) {
    const dir = crossingPlan.lastFork.choice === 'farm' ? -1 : 1;
    const off = dir * forkPitch(q),
      angle = Math.atan((forkPitch(q + .025) - forkPitch(q - .025)) * 20 * r.co) * dir;
    r.x += off * r.co;
    r.z = -d + off * r.si;
    r.yaw += angle;
    r.slope *= cos(angle)
  }
  return r
}

function roadPoint(d, x = 0, h = 0, out = V()) {
  let a = road(d);
  return out.set(a.x + x * a.co, a.y + h, (a.z ?? -d) + x * a.si)
}

function placeOnRoad(obj, d, x = 0, h = 0, heading = 0) {
  const a = road(d);
  obj.position.set(a.x + x * a.co, a.y + h, (a.z ?? -d) + x * a.si);
  obj.rotation.set(0, -a.yaw, 0, 'YXZ');
  obj.rotateX(a.slope);
  if (heading) obj.rotateY(heading);
  return obj
}

function selectedRegion(d) {
  const s = crossingPlan;
  return !s ? 'city' : s.lastFork && d < s.lastFork.d ? s.lastFork.from : s.region
}
let courseOrigin = Infinity,
  cityLoop = false;
const worldSignals = {
  d: 0,
  pulse: 0
};
const routeIndex = i => Number.isFinite(courseOrigin) ? mod(i - courseOrigin, Tune.tilesInLoop) : 0;
const isJunction = k => NYStory.active ? [4, 11, 17].includes(k) : crossingAt(k * TILE) - k * TILE > 72 && (cityLoop ? [4, 12, 20, 30, 38, 47] : [30, 38]).includes(routeIndex(k));
const zoneAt = i => {
  if (NYStory.active) return nyZoneAt(i);
  let k = routeIndex(i);
  return cityLoop ? selectedRegion(i * TILE) : k === 12 || k === 13 || k === 47 || k === 48 ? 'bridge' : k >= 28 && k <= 43 ? 'city' : k >= 24 && k < 47 ? 'edge' : 'farm'
};
const zoneName = d => NYStory.active ? nyPlace(d) : ({
  bridge: '晴川桥',
  farm: '风铃牧场',
  edge: '花见町郊外',
  city: '樱坂市'
})[zoneAt(Math.floor(d / TILE))];
const fieldY = (s, x) => x < 6 ? -.03 : -.05 + smooth((x - 6) / 14) * (.55 + .43 * sin(x * .31 + s * .08) + .72 * sin(s * .13) + .74 * sin(.23 * x + .054 * s)) + max(0, x - 30) * .026;
const curveMove = (obj, d, x = 0, h = 0) => {
  obj.position.copy(roadPoint(d, x, h));
  obj.rotation.y = -road(d).yaw;
  return obj
};
const pick = (arr, r) => arr[Math.floor(r() * arr.length)];
// Central atlas with repeatable brush textures
function drawSky() {
  const c = makeCanvas(3072, 768),
    g = c.getContext('2d'),
    r = rng(778),
    W = c.width,
    H = c.height;
  let grad = g.createLinearGradient(0, 0, 0, H);
  for (let [t, k] of [
      [0, '#3474cf'],
      [.32, '#4e9bea'],
      [.62, '#88c9ff'],
      [.85, '#c9e9ff'],
      [1, '#ffedda']
    ]) grad.addColorStop(t, k);
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);

  function puff(x, y, w, h, col) {
    g.fillStyle = col;
    g.beginPath();
    g.ellipse(x, y, w, h, 0, 0, TAU);
    g.fill()
  }
  for (let i = 0; i < 46; i++) {
    let x = r() * W,
      y = 336 + r() * 374,
      k = .38 + r() * .87;
    if (i < 11) {
      y = 278 + r() * 253;
      k = 1.05 + r() * .42
    }
    if (i > 22) y = 545 + r() * 156;
    const cl = [];
    for (let j = 0; j < 25; j++) {
      let q = (r() - .5) * 245,
        up = 1 - Math.pow(abs(q) / 123, 1.5),
        w = 9 + r() * 31;
      cl.push([q + 20, (-17 - r() * 52) * up, w, w * (.51 + r() * .74)])
    }
    for (let off of x < 300 ? [0, W] : x > W - 300 ? [0, -W] : [0]) {
      g.save();
      g.translate(x + off, y);
      g.scale(k, k * .85);
      g.globalAlpha = .95;
      for (let [a, b, w, h] of cl) puff(a, b, w, h, '#d6e1f7');
      puff(0, 0, 118, 10, '#dbe5fb');
      for (let [a, b, w, h] of cl) {
        puff(a - 3, b - 7, w * .99, h * .85, '#f4f9ff');
        for (let j = 0; j < 5; j++) puff(a - w * .68 + r() * 1.2 * w, b - h * .58 - r() * h * .43, w * (.14 + .25 * r()), h * .32, '#fffdf9')
      }
      for (let j = 0; j < 12; j++) puff(r() * 337 - 168, r() * 32 - 8, 8 + r() * 49, 1.35 + r() * 3.6, '#f5fbff96');
      g.restore()
    }
  }
  const tex = canvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = T.RepeatWrapping;
  return tex
}

function mountains(parent) {
  const sky = group(parent, 'Mountain valley');
  let mat = routeSky(drawSky());
  const dome = node(sky, grid(140, 40, (u, v) => {
    let a = TAU * u,
      b = (v - .14) * 1.94;
    return [360 * sin(a) * cos(b), 360 * sin(b), 360 * cos(a) * cos(b), '#ffffff', u, clamp(.143 + 1.27 * b)]
  }, '#ffffff', true), mat);
  dome.renderOrder = -12;
  const r = rng(319);
  for (let l = 0; l < 4; l++) {
    const W = 648,
      H = 9,
      R = 285 - 34 * l;
    const palette = [
      ['#e1eafa', '#94b0de', '#728ec3'],
      ['#a8cfe4', '#70a2d0', '#4e73a9'],
      ['#acd6cd', '#74abb4', '#39779d'],
      ['#84b9af', '#4f988b', '#277463']
    ][l];
    let angles = Array.from({
        length: 8
      }, () => r() * 6.28),
      h = [];
    for (let i = 0; i <= W; i++) {
      const a = i / W * TAU;
      let val = 0;
      for (let j = 0; j < 8; j++) val += (j > 4 ? .008 / (j - 3) : .064 / (1 + j)) * sin(a * [5, 9, 14, 22, 39, 63, 131, 237][j] + angles[j]);
      h.push((.182 - .037 * l) + val * (1.05 - .135 * l) + (l === 3 ? r() * .018 : r() * .004))
    }
    const g = grid(W, H, (u, v) => {
      let i = Math.round(u * W),
        a = TAU * u,
        top = h[i],
        t = 1 - v;
      a += .055 * t * sin(33 * a + angles[0]) + .028 * t;
      const diff = h[(i + W - 3) % W] - h[(i + 4) % W];
      let k = clamp(.47 + diff * 16 + .125 * sin(a * 47) + .128 * r()),
        color = blend(palette[1], palette[2], k);
      color = blend(color, palette[0], clamp(.036 + pow(t, 1.2) * .59 + r() * .056));
      if (l === 0 && top * (1 - t) > .264 + r() * .025) color = blend(color, '#e7eff7', .71);
      return [R * sin(a), R * (top - t * (top + .087)), R * cos(a), color]
    }, '', true);
    let m = toon('unlit').clone();
    m.defines = {
      NO_SUN: 1
    };
    m.uniforms.dayTones = dayTones;
    m.uniforms.mist = haze;
    m.uniforms.fog.value = new T.Vector2(420, 610);
    let ridge = node(sky, g, m);
    ridge.renderOrder = -8 + l
  }
  return sky
}

function asphalt() {
  let c = makeCanvas(768, 1024),
    q = c.getContext('2d'),
    r = rng(102);
  q.fillStyle = '#958c99';
  q.fillRect(0, 0, 768, 1024);
  const g = q.createLinearGradient(0, 0, 768, 0);
  for (let [a, b] of [
      [0, .26],
      [.05, .12],
      [.16, .018],
      [.26, .07],
      [.41, .025],
      [.52, .055],
      [.66, .016],
      [.78, .085],
      [.9, .045],
      [1, .25]
    ]) g.addColorStop(a, 'rgba(64,55,84,' + b + ')');
  q.fillStyle = g;
  q.fillRect(0, 0, 768, 1024);
  for (let j = 0; j < 44000; j++) {
    q.fillStyle = r() > .53 ? '#65546222' : '#ffe4cf29';
    q.fillRect(r() * 768, r() * 1024, .5 + r() * 1.8, .5 + r() * 2.8)
  }
  for (let j = 0; j < 22; j++) {
    q.strokeStyle = '#6053633d';
    q.lineWidth = .8;
    let x = r() * 768,
      y = r() * 1024;
    q.beginPath();
    q.moveTo(x, y);
    for (let k = 0; k < 10; k++) q.lineTo(x += r() * 11 - 5, y += r() * 19 - 5);
    q.stroke()
  }
  for (let j = 0; j < 620; j++) {
    q.fillStyle = r() > .48 ? '#ffe7ea99' : '#ffafc565';
    q.beginPath();
    q.ellipse((r() < .5 ? 34 : 733) + (r() - .5) * (r() < .95 ? 91 : 595), r() * 1024, 1 + r() * 3, .6 + r() * 1.5, r() * 3, 0, TAU);
    q.fill()
  }
  let tex = canvasTexture(c);
  tex.wrapT = T.RepeatWrapping;
  return tex
}

function makeGround(parent) {
  const mats = [toon('asphalt', asphalt()), toon('unlit')],
    tiles = [];

  function strip(p, a, b, y, c, m = 'unlit', steps = 12) {
    const hillside = NYStory.active && p.userData.s - NYStory.origin >= 780 && p.userData.s < nyEndTile();
    let g = grid(1, hillside ? 48 : steps, (u, v) => {
      let d = p.userData.s + v * TILE,
        x = mix(a, b, u),
        h = typeof y === 'function' ? y(x, v) : y,
        r = hillside ? nyTerrainPoint(d, x, h) : roadPoint(d, x, h);
      return [r.x, r.y, r.z + p.userData.s, typeof c === 'function' ? c(u, v) : c, u, v * 2]
    }, c);
    return node(p, g, m)
  }

  function generate(tile) {
    const k = tile.userData.idx,
      i = mod(k, Tune.tilesInLoop),
      D = k * TILE,
      zone = zoneAt(k),
      bridge = zone === 'bridge',
      city = zone === 'city',
      sub = zone === 'edge',
      cross = city && isJunction(k);
    tile.userData.s = D;
    tile.position.z = -D;
    if (NYStory.active && D >= nyEndTile(D)) {
      if (D === nyEndTile(D)) nyDeck(tile, D);
      return
    }
    const turn = D - crossingAt(D);
    if (turn >= 0 && turn < 120) {
      branchGround(tile, D, turn, mats[0]);
      return
    }
    strip(tile, -half, half, 0, '#ffffff', mats[0], 24);
    const paint = group(tile, 'Lines');
    paint.userData.s = D;
    if (!cross) {
      for (let s of [-1, 1]) {
        strip(paint, s * (half - .39), s * (half - .23), .016, '#fff4df');
        strip(paint, s * (half - .083), s * (half + .10), .006, '#d2bfae');
      }
      for (let j = 0; j < 4; j++) {
        let a = (city || sub) ? .092 : .068;
        node(paint, grid(1, 3, (u, v) => {
          let pos = roadPoint(D + j * 6 + v * (city ? 3.25 : 2.18), a * (2 * u - 1), .013);
          return [pos.x, pos.y, pos.z + D]
        }, city ? '#fff6d7' : '#ffefd9'), 'unlit')
      }
    } else {
      for (let j = 0; j < 12; j++)
        for (let z of [2, 19]) node(paint, grid(1, 3, (u, v) => {
          let pos = roadPoint(D + z + v * 2.8, -4.6 + j * .79 + u * .46, .018);
          return [pos.x, pos.y, pos.z + D]
        }, '#fff6e7'), 'unlit')
    }
    for (let s of [-1, 1]) {
      let r = rng(i * 37 + 118 + s);
      if (NYStory.active && zone === 'farm') {
        nyVerge(strip, paint, s, D);
        continue
      }
      if (bridge) {
        strip(paint, s * 5.14, s * 6.6, -.01, '#ccaea0');
        for (let edge of [0, 1]) {
          if (zoneAt(k + (edge ? 1 : -1)) === 'bridge') continue;
          node(paint, grid(48, 2, (u, v) => {
            let x = 5.23 + u * 65,
              d = D + edge * TILE,
              pt = roadPoint(d, x * s, mix(-1.48, fieldY(d, x) + .094, v));
            return [pt.x, pt.y, pt.z + D, blend('#5c877c', '#8fb760', v)]
          }, '#729470'), 'unlit')
        }
        strip(paint, s * 6.6, s * 70, -1.11, (u, v) => blend('#60c9ce', '#68b5df', v * .54));
        for (let l = 0; l < 65; l++) {
          let a = r() * 49 + 6.7,
            b = r() * 24;
          let P = roadPoint(D + b, a * s, -1.076);
          box(paint, P.x, P.y, P.z + D, r() * 1.88 + .326, .02, .11, '#b2edec', 'unlit')
        }
      } else if (city || sub) {
        strip(paint, s * 5.2, s * 9.94, .034, cross ? '#948999' : '#e3c7b7');
        strip(paint, s * 9.94, s * 55, -.021, cross ? '#938597' : '#9eb479');
        if (!cross) strip(paint, s * 5.19, s * 5.43, .079, '#f1dcc9')
      } else {
        let golden = (Math.floor(i / 3) + (s < 0 ? 1 : 0)) % 2 === 0;
        let prev = 5.17;
        for (let x of [5.7, 6.4, 8, 10, 14, 18, 25, 34, 50, 74]) {
          const b = prev;
          strip(paint, s * prev, s * x, (x0, v) => fieldY(D + v * TILE, abs(x0)), (u, v) => {
            let f = mix(b, x, u),
              tone = .49 + .21 * sin(f * 2.4 + v * 4) + .19 * sin(v * 11 + f);
            return f > 9.3 && golden ? blend('#d99b48', '#ffdf7c', tone) : blend('#68a04d', '#b4ce67', tone)
          });
          prev = x
        }
        if (golden)
          for (let j = 0; j < 13; j++) {
            let w = 10.5 + j * 1.38;
            strip(paint, s * w, s * (w + .64), (xx, v) => fieldY(D + v * TILE, abs(xx)) + .028, '#f5cf62')
          }
      }
    }
    pack(paint)
  }
  return {
    generate
  }
}


// Seeded, reusable 3D set dressing. One static batch per material and LOD.
function plantGeometry(key, r, far = false) {
  let p = group(null, key),
    blossom = key === 'sakura',
    conifer = key === 'cedar',
    hedge = key === 'bush',
    young = key === 'linden';
  const bark = blossom ? '#664752' : '#6d5349',
    leaves = blossom ? ['#c4718e', '#f193ac', '#ffbaca', '#ffd6df', '#fff0ef'] : young ? ['#306958', '#548b49', '#8eb54a', '#bed54f', '#ffe877'] : ['#215458', '#377e55', '#62a850', '#9cca5f', '#cfe976'];
  let base = hedge ? -.18 : 2.8;
  const branch = (x, y, z, w, h, d, level) => {
    const count = far ? 8 : 10;
    const g = grid(count, far ? 5 : 7, (u, v) => {
      let b = (v - .5) * PI,
        a = TAU * u,
        rad = 1 + .107 * sin(a * 5 + sin(b * 4) * 4) + r() * .095;
      let mul = abs(cos(b)) < .001 ? 0 : rad * cos(b);
      let color = blend(leaves[level], leaves[level + 1], clamp(.86 * v + .26 * r() + .15 * cos(a)));
      return [x + w * sin(a) * mul, y + h * sin(b) * rad, z + d * cos(a) * mul, color]
    }, '', true);
    node(p, g, 'leaf');
    if (!far) {
      let pos = [],
        idx = [],
        uv = [],
        cols = [];
      for (let j = 0; j < 103; j++) {
        let a = TAU * r(),
          b = (r() - .465) * PI,
          m = cos(b) * (1.07 + r() * .25),
          xx = x + sin(a) * w * m,
          yy = y + h * sin(b),
          zz = z + cos(a) * d * m,
          dir = r() * TAU;
        let k = (blossom ? .083 : .094) + r() * .091,
          wx = cos(dir) * k,
          wz = sin(dir) * k;
        const c = blend(leaves[max(0, level - 1)], leaves[min(4, level + 2)], clamp(.46 + .21 * sin(b) + r() * .52));
        pos.push(xx - wx, yy, zz - wz, xx + k * .31, yy + k * .72, zz, xx + wx, yy + k * .28, zz + wz, xx, yy - k * .5, zz);
        uv.push(0, 0, 0, 1, 1, 1, 1, 0);
        cols.push(...c, ...c, ...c, ...c);
        let i = j * 4;
        idx.push(i, i + 1, i + 2, i, i + 2, i + 3)
      }
      node(p, geom(pos, uv, cols, idx), 'leaf')
    }
  };
  if (conifer) {
    rod(p, [0, -.35, 0], [0, 6.1, 0], .168, bark, 'silk', false, 7, .049);
    for (let j = 0; j < 5; j++) {
      let w = 1.41 - .195 * j,
        y = 1.14 + j * 1.06;
      node(p, grid(far ? 8 : 16, 4, (u, v) => [w * (1 - v) * sin(u * TAU), y + v * 2.75 - (1 - v) * .21 * cos(u * TAU * 8), w * (1 - v) * cos(u * TAU), blend('#245060', '#509a70', v + .095 * j)], '', true), 'leaf')
    }
  } else {
    if (!hedge) sweep(p, [
      [0, -.48, 0, .42],
      [.04, .65, 0, .255],
      [-.17, 2.15, .089, .204],
      [.27, 3.54, .15, .132],
      [.12, 4.75, -.27, .039]
    ], bark, 'silk', false, 8, 2);
    let n = hedge ? 5 : 10;
    for (let j = 0; j < n; j++) {
      let a = j * 2.4,
        y = base + (hedge ? .32 + .2 * r() : .55 + j * .216 + r() * .32),
        f = (hedge ? .72 : 1.75) * (1 - j / (n * 1.24)),
        x = sin(a) * f,
        z = cos(a) * f;
      if (!hedge && !far) sweep(p, [
        [0, 1.65 + j * .102, .04, .139],
        [x * .88, y - .916, z * .78, .083],
        [x * 1.14, y + .24, z, .022]
      ], bark, 'silk', false, 7, 2);
      let w = hedge ? .84 : 1.31 + r() * .47;
      branch(x, y, z, w, w * (.54 + .21 * r()), w * .92, j < 3 ? 0 : j < n - 3 ? 1 : 2)
    }
  }
  return pack(p)
}

function cottage(color, roof, r, kind) {
  const p = group(null, 'Farmhouse'),
    timber = '#784d43',
    trim = '#fff1d5',
    glass = '#537186',
    barn = kind === 1;
  let W = barn ? 8.5 : 7.2,
    H = barn ? 4.86 : 4.26,
    D = barn ? 5.9 : 6;
  box(p, 0, -.115, 0, W + .34, .72, D + .28, '#ae8d7e');
  box(p, 0, H / 2, 0, W, H, D, color);
  for (let s of [-1, 1]) {
    let z = (D * .5 + .006) * s;
    patch(p, [
      [-W * .5, H - .02, z],
      [0, H + 2.07, z],
      [W * .5, H - .02, z]
    ], color);
    let slope = Math.atan(4.14 / W),
      a = box(p, s * W * .26, H + .997, 0, W * .5 / cos(slope) + .78, .26, D + 1.06, roof);
    a.rotation.z = -s * slope;
    box(p, s * (W / 2 + .462), H - .198, 0, .16, .28, D + 1.12, trim);
    box(p, 0, H - .37, z, W + .112, .163, .14, timber);
    box(p, 0, 2.26, z, W, .102, .12, timber);
    for (let j = -2; j <= 2; j++) {
      let x = j * W / 4;
      box(p, x, H / 2, z, .128, H + .092, .135, timber);
      if (!barn || abs(j) === 2) box(p, x, H + 1.05 - abs(j) * .52, z, .116, 2.13 - abs(j) * 1.035, .125, timber)
    }
    for (let j = 0; j < 13; j++) box(p, s * W * .26, H + 1.14, -D * .5 - .32 + j * (D + .64) / 12, W * .5 / cos(slope) + .82, .047, .064, tintHack(roof)).rotation.z = -s * slope;
    const f = group(p);
    f.rotation.y = s < 0 ? PI : 0;
    for (let x of [-2.6, -.86, .86, 2.6]) {
      if (!barn) windowPane(f, x, 3.21, D * .5, 1.22, .885);
      if (abs(x) > 1.5) windowPane(f, x, 1.42, D * .5, 1.16, 1)
    }
    box(f, 0, 1.16, D * .5 + .076, barn ? 3.84 : 1.87, 2.16, .16, timber);
    for (let k of [-1, 1]) {
      if (barn) box(f, 0, 1.16, D * .5 + .212, .131, 4.325, .098, trim).rotation.z = k * 1.062;
      else box(f, k * .456, 1.517, D * .5 + .166, .754, .796, .033, glass, 'window')
    }
    box(f, 0, 1.108, D * .5 + .198, .078, 2.15, .074, trim);
    box(f, 0, 2.37, D * .5 + .467, barn ? 4.56 : 2.767, .156, 1.054, roof).rotation.x = .16;
    const side = group(p);
    side.rotation.y = s * PI / 2;
    for (let x of [-D * .31, 0, D * .31]) {
      windowPane(side, x, 1.427, W * .5, 1.159, 1.042);
      if (!barn) windowPane(side, x, 3.174, W * .5, 1.159, .84)
    }
    box(side, 0, 2.263, W * .5, D, .106, .226, timber);
    for (let j of [-1, 1]) box(side, D * .47 * j, 2.068, W * .5, .162, 4.166, .13, timber)
  }
  box(p, 0, H + 2.14, 0, .224, .217, D + 1.126, timber);
  box(p, -1.817, H + 1.643, -1.457, .699, 2.118, .765, '#a86859');
  box(p, -1.817, H + 2.698, -1.457, .877, .223, .925, '#7f575a');

  function windowPane(f, x, y, z, w, h) {
    box(f, x, y, z + .046, w + .129, h + .114, .11, trim);
    box(f, x, y, z + .11, w, h, .066, glass, 'window');
    box(f, x, y, z + .158, .063, h, .04, trim);
    box(f, x, y + h * .162, z + .158, w, .062, .04, trim);
    for (let k of [-1, 1]) box(f, x + k * (w * .5 + .138), y, z + .115, .184, h + .223, .11, timber);
    box(f, x, y - h * .54, z + .142, w + .275, .088, .219, trim)
  }
  return pack(p)
}
const tintHack = c => ({
  '#ad5950': '#bf6d58',
  '#80546b': '#71455c',
  '#536f89': '#70899f',
  '#607e82': '#799b92'
})[c] || '#8a5c51';

function mill() {
  const p = group(null, 'Windmill');
  shell(p, [
    [-.5, 2.124],
    [.44, 2.117],
    [7.55, 1.43],
    [7.87, 1.446]
  ], '#fff1d9', 'silk', false, 18, 2);
  rod(p, [0, 7.731, 0], [0, 10.185, 0], 1.913, '#b65144', 'silk', false, 18, .123);
  for (let y of [.6, 4.66, 7.615]) rod(p, [0, y - .176, 0], [0, y, 0], 2.26 - y * .084, '#95584c', 'silk', false, 18);
  for (let i = 0; i < 8; i++) {
    let q = group(p);
    q.rotation.y = TAU * i / 8;
    box(q, 0, 3.486, 1.795, .584, .922, .094, '#584956');
    box(q, 0, 3.486, 1.86, .066, .91, .035, cream);
    box(q, 0, 4.86, 2.011, 1.733, .104, .698, '#99654b');
    box(q, 0, 5.563, 2.304, 1.917, .145, .146, '#764e4a');
    box(q, 0, 5.197, 2.304, .141, .724, .146, '#764e4a')
  }
  return pack(p)
}

function sails() {
  let p = group(null, 'Sails');
  for (let j = 0; j < 4; j++) {
    let s = group(p);
    s.rotation.z = j * PI / 2;
    box(s, 0, 2.67, 0, .16, 5.66, .158, '#744a46');
    box(s, .553, 3.39, 0, .916, 4.239, .09, '#ffefcf');
    for (let k = 0; k < 6; k++) box(s, .525, 1.268 + k * .799, .074, 1.071, .066, .062, '#b06f51')
  }
  orb(p, 0, 0, .06, .41, .41, .36, '#b25348');
  return pack(p)
}

function hayBale() {
  let p = group(null, 'Hay roll');
  rod(p, [-.77, .776, 0], [.77, .776, 0], .776, '#ecad49', 'silk', false, 17);
  for (let s of [-1, 1]) {
    for (let j = 0; j < 4; j++) ring(p, s * .779, .776, 0, .125 + j * .18, .021, '#c5853c', 'silk', false, 16, 4).rotation.y = PI / 2;
    rod(p, [s * .422, .776, 0], [s * .513, .776, 0], .793, '#ffda7f', 'silk', false, 17)
  }
  return pack(p)
}

function postWire(p, k, s) {
  const D = k * TILE;
  let P = (d, x, h) => {
    let a = roadPoint(D + d, x * s, h);
    a.z += D;
    return a.toArray()
  };
  rod(p, P(3, 7.433, -.33), P(3, 7.433, 7.75), .121, '#7c6357', 'silk', false, 8, .085);
  for (let y of [6.55, 7.27]) {
    rod(p, P(3, 6.482, y), P(3, 8.384, y), .071, '#624854', 'silk', false, 6);
    for (let a of [6.61, 8.252]) {
      rod(p, P(3, a, y), P(3, a, y + .235), .052, '#d9e2e7', 'silk', false, 6);
      if (zoneAt(k + 1) !== 'farm') continue;
      let left = V(...P(3, a, y + .219)),
        right = V(...P(27, a, y + .219));
      sweep(p, Array.from({
        length: 11
      }, (_, j) => {
        let v = left.clone().lerp(right, j / 10);
        v.y -= .77 * sin(j / 10 * PI);
        return [...v.toArray(), .014]
      }), '#483d50', 'silk', false, 4, 1, 2)
    }
  }
}

function flowerField(r) {
  const pos = [],
    uv = [],
    idx = [],
    colors = [];

  function tri(a, b, c, d, e = 0) {
    let k = pos.length / 3;
    pos.push(...a, ...b, ...c);
    colors.push(...rgb(d), ...rgb(d), ...rgb(d));
    uv.push(0, e, 0, 1, 0, e);
    idx.push(k, k + 1, k + 2)
  }
  for (let j = 0; j < 252; j++) {
    let x = r() * 1.52 - .76,
      z = r() * 3.8 - 1.9,
      y = .09 + r() * .261;
    const f = pick(['#458646', '#559b41', '#84b742', '#abc943', '#c3d960', '#79ae4c'], r);
    tri([x - .055, -.091, z], [x + .135 * r(), y, z + .025], [x + .047, -.083, z], f);
    if (j % 7 === 1) {
      const col = pick(['#fffaf0', '#ffb2b5', '#ffcc34', '#fffce7', '#ff7142', '#ffcd49', '#fffde3'], r);
      let h = y + .128,
        k = .041 + r() * .033;
      tri([x - .024, 0, z], [x, h, z], [x + .021, .003, z], '#669438');
      for (let l = 0; l < 5; l++) {
        let a = TAU * l / 5,
          tx = cos(a) * k,
          tz = sin(a) * k,
          ty = tz * .61;
        tri([x + tx * .165, h, z + tz * .11], [x + tx - tz * .7, h + ty + .042, z + tz + tx * .7], [x + tx + tz * .7, h + ty + .034, z + tz - tx * .7], col, 1)
      }
      tri([x - k * .57, h, z], [x, h + .055, z + k * .3], [x + k * .46, h, z - k * .448], '#ffac3e', 1)
    }
  }
  const g = group(null, 'Wild flowers');
  node(g, geom(pos, uv, colors, idx), 'grass');
  return g
}


function wheat() {
  const r = rng(6914),
    pos = [],
    uv = [],
    idx = [],
    colors = [];
  for (let j = 0; j < 560; j++) {
    let x = r() * 4.793 - 2.4,
      z = r() * 7.21 - 3.6,
      y = .54 + r() * .386;
    let a = .194 * sin(x * 6) * cos(z * 1.6) + .422;
    let color = blend('#d49834', '#fff3a6', a + r() * .461);
    pos.push(x - .081, -.318, z, x + .045, y, z + .082, x + .122, .004, z, x + .036, y - .175, z, x + .154, y + .147, z, x + .16, y - .068, z);
    colors.push(...rgb('#cc8b39'), ...color, ...rgb('#ecb44d'), ...color, ...rgb('#ffeba1'), ...color);
    uv.push(0, 0, 1, 1, 0, 0, 0, 1, 0, 1, 0, 1);
    let i = j * 6;
    idx.push(i, i + 1, i + 2, i + 3, i + 4, i + 5)
  }
  let g = group(null, 'Golden wheat');
  node(g, geom(pos, uv, colors, idx), 'grass');
  return g
}

function createAtlas() {
  const map = new Map(),
    r = rng(22);
  const add = (key, obj) => {
    map.set(key, obj);
    return obj
  };
  for (let key of ['linden', 'sakura', 'bush', 'cedar', 'maple']) {
    add(key, plantGeometry(key, r));
    add(key + '-far', plantGeometry(key, r, true))
  }
  add('wheat', wheat());
  add('cottage', cottage('#f4d3a7', '#ad5950', r, 0));
  add('barn', cottage('#cd7254', '#536f89', r, 1));
  add('farm', cottage('#ffefda', '#607e82', r, 2));
  add('mill', mill());
  add('sails', sails());
  add('bale', hayBale());
  for (let i = 0; i < 2; i++) add('flowers' + i, flowerField(r));
  const f = group(null, 'Oak fence');
  box(f, 0, .544, 0, .166, 1.398, .164, '#aa6949');
  box(f, 0, 1.241, 0, .185, .066, .187, '#f4bb74');
  for (let h of [.427, .892]) box(f, .092, h, -1.497, .122, .171, 3.19, '#ca8a59');
  for (let h of [.427, .892]) orb(f, .164, h, 0, .031, .031, .031, '#744e46', 'silk', false, 6);
  add('fence', pack(f));
  const b = group(null, 'Bridge rail');
  box(b, 0, .611, 0, .231, 1.496, .22, '#913c39');
  box(b, 0, 1.339, 0, .316, .159, .319, '#efb64f');
  for (let h of [.263, .673, 1.133]) box(b, 0, h, -1.5, .152, .157, 3.25, '#d4533f');
  add('rail', pack(b));
  let sh = group(null, 'Contact'),
    geo = new T.PlaneGeometry(1, 1);
  let m = new T.MeshBasicMaterial({
    color: 0x362e58,
    map: blob,
    transparent: true,
    depthWrite: false,
    opacity: .29
  });
  let shade = node(sh, geo, m);
  shade.rotation.x = -PI / 2;
  add('shade', sh);
  return {
    map,
    add
  }
}

function makeWorld(scene) {
  const sky = mountains(scene),
    atlas = createAtlas(),
    ground = makeGround(scene),
    tiles = [],
    pool = [],
    batches = new Map(),
    active = [],
    hide = [],
    scratch = group(null);
  let seed = 6151,
    urban = null;
  const nightLights = makeRouteLights(atlas);
  forkBoards(atlas);
  if (typeof cityKit === 'function') urban = cityKit(atlas);

  function place(data, key, d, x, y = 0, scale = 1, rot = 0, fitSlope = false) {
    let a = road(d);
    let p = {
      key,
      x: a.x + x * a.co,
      y: a.y + y,
      z: -d + x * a.si,
      s: scale,
      rot: rot - a.yaw,
      slope: fitSlope ? a.slope : 0
    };
    data.push(p);
    return p
  }

  function staticTile(tile, k) {
    const objs = tile.items = [],
      r = rng(seed + mod(k, Tune.tilesInLoop) * 71),
      D = k * TILE,
      i = mod(k, Tune.tilesInLoop),
      zone = zoneAt(k);
    const detail = group(tile.mesh, 'Verge');
    if (NYStory.active) {
      if (D >= nyEndTile(D)) return;
      nyDressing(atlas, objs, place, D, k, r, zone);
      if (zone === 'farm') return
    }
    const turn = D - crossingAt(D);
    if (turn >= 0 && turn < 120) {
      branchScenery(tile, D, turn, place);
      return
    }
    if (turn === -TILE) {
      place(objs, 'forkBeam', D + TILE - 3.8, 0);
      place(objs, 'forkSigns', D + TILE - 3.8, 0)
    }
    if (zone === 'farm') {
      if (turn !== -TILE) postWire(detail, k, -1);
      if (cityLoop && i % 2 === 1) place(objs, 'lamp', D + 12.4, 6.93, 0, 1, PI)
    }

    function add(key, d, x, s = 1, yaw = 0, yOffset = 0, shade = 0) {
      const h = fieldY(d, abs(x));
      let p = place(objs, key, d, x, h + yOffset, s, yaw);
      if (shade > 0) place(objs, 'shade', d + .41, x + .515, h + .078, [shade * 1.41, 1, shade], yaw, true);
      return p
    }
    for (let side of [-1, 1]) {
      const fence = zone === 'farm' && (i % 5 !== 3 || side === 1);
      for (let j = 0; j < 8; j++) {
        let d = D + j * 3;
        if (fence || zone === 'bridge') {
          const x = side * (zone === 'bridge' ? 5.612 : 6.37),
            P = roadPoint(d, x),
            Q = roadPoint(d + 3, x);
          const piece = place(objs, zone === 'bridge' ? 'rail' : 'fence', d, x, 0, [1, 1, Q.distanceTo(P) / 3], 0, true);
          piece.rot = -atan2(Q.x - P.x, P.z - Q.z);
          piece.slope = Math.atan((Q.y - P.y) / max(.001, P.distanceTo(Q)))
        }
      }
      if (zone === 'city' || zone === 'edge') {
        if (urban) urban({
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
        });
        continue
      }
      if (zone === 'bridge') continue;
      for (let j = 0; j < 7; j++) {
        let d = D + 1.7 + j * 3.42;
        add('flowers' + (j % 2), d, side * 5.954, .87 + r() * .4, r() * .356, .058)
      }
      if ((Math.floor(i / 3) + (side < 0 ? 1 : 0)) % 2 === 0) {
        for (let j = 0; j < 4; j++)
          for (let x of [11.81, 16.17, 20.61]) add('wheat', D + j * 6 + 3, side * x, 1, 0, -.024)
      }
      let cherry = (i + (side === 1 ? 2 : 0)) % 4 === 0 || i === 0 && side === 1;
      let key = cherry ? 'sakura' : pick(['maple', 'cedar', 'linden', 'maple'], r);
      let treeD = D + 3 + r() * 5;
      if (i % 4 !== 3 || side !== 1) add(key, treeD, side * (7.92 + r() * 1.12), 1.095 + r() * .48, r() * TAU, -.125, 7);
      if (i % 3 !== 1) add(pick(['maple', 'sakura', 'linden'], r), D + 16 + r() * 5, side * (8.7 + r() * 3.5), .68 + r() * .52, r() * TAU, -.066, 6);
      for (let j = 0; j < 5; j++) add('bush', D + r() * 24, side * (7.12 + r() * 2.997), .54 + r() * .59, r() * 6, -.24, 2.4);
      for (let j = 0; j < 8; j++) {
        add(pick(['cedar', 'cedar', 'linden', 'maple'], r), D + r() * 24, side * (29 + r() * 17), .98 + r() * 1.173, r() * TAU, -.25, 0)
      }
      if ((i + (side + 1) * 3) % 8 === 2) {
        let x = side * 18.72,
          d = D + 10,
          sc = 1.53;
        let p = add('mill', d, x, sc, .576, 0, 8);
        let blade = place(objs, 'sails', d, x, fieldY(d, abs(x)) + 7.293 * sc, sc, .576);
        blade.x += sin(p.rot) * 2.63 * sc;
        blade.z += cos(p.rot) * 2.63 * sc
      } else if ((i + (side + 1) * .5) % 3 !== 1) {
        let x = side * (15.2 + r() * 5.4),
          d = D + 12.8 + r() * 3.3;
        add(pick(['cottage', 'cottage', 'farm', 'barn'], r), d, x, .907 + r() * .364, -side * 1.08 + r() * .69, -.226, 9.25);
        if (i % 3 === 0) add('barn', D + 4, side * 24, .77, -.882, -.194, 6)
      } else {
        for (let j = 0; j < 4; j++) add('bale', D + j * 3.86 + 1.86, side * (8.9 + j * 1.79), .832 + r() * .568, r() * .5, -.12, 2.64)
      }
    }
    pack(detail)
  }

  function fill(tile, k) {
    tile.k = k;
    tile.zone = zoneAt(k);
    tile.mesh.userData.idx = k;
    tile.mesh.visible = true;
    ground.generate(tile.mesh);
    staticTile(tile, k);
    for (let j = tile.items.length - 1; j >= 0; j--) {
      const e = tile.items[j];
      if (e.key !== 'lamp') continue;
      const x = e.x + 1.311 * cos(e.rot),
        z = e.z - 1.311 * sin(e.rot);
      tile.items.push({
        ...e,
        key: 'lampGlow',
        x,
        z,
        y: e.y + 5.587,
        s: [2.12, 1.59, 1]
      });
      tile.items.push({
        ...e,
        key: 'lampPool',
        x,
        z,
        y: e.y + .128,
        s: [6.806, 1, 8.352],
        rot: e.rot,
        slope: e.slope || road(-z).slope * (cos(e.rot) > 0 ? 1 : -1)
      })
    }
    tiles.push(tile)
  }

  function newTile(k) {
    let tile = pool.pop() || {
      mesh: group(scene, 'Road')
    };
    fill(tile, k)
  }

  function remove(tile) {
    tile.mesh.visible = false;
    tile.mesh.traverse(o => {
      if (o.isMesh) o.geometry.dispose()
    });
    tile.mesh.clear();
    pool.push(tile)
  }

  function batch(key) {
    if (batches.has(key)) return batches.get(key);
    let arr = [];
    const temp = atlas.map.get(key);
    if (!temp) return null;
    temp.updateMatrixWorld();
    for (let o of temp.children) {
      let n = key === 'shade' || key.endsWith('-far') ? 384 : key === 'fence' || key === 'rail' ? 224 : 150;
      let mesh = new T.InstancedMesh(o.geometry, o.material, n);
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.name = key;
      if (key !== 'lampGlow' && key !== 'lampPool' && !key.startsWith('flowers') && !key.endsWith('-far') && key !== 'shade') mesh.layers.enable(1);
      mesh.count = 0;
      scene.add(mesh);
      arr.push([mesh, o.matrixWorld.clone()])
    }
    batches.set(key, arr);
    return arr
  }
  const mx = new T.Matrix4();
  let visual = 1,
    groundIndex = -999,
    limit = 0,
    region = '';
  const set = new Set();

  function stream(d, back, quality = 1, boost = false) {
    const k = Math.floor(d / TILE),
      dist = quality === 0 ? 6 : quality === 1 ? 7 : 8,
      N = dist;
    let lo = back ? k - N : k - 2,
      hi = back ? k + 3 : k + N;
    if (back === 2) {
      lo = k - N;
      hi = k + N
    }
    if (back === 3) {
      lo = k - 3;
      hi = k + N
    }
    const here = zoneAt(k);
    if (k === groundIndex && limit === N && visual === back && here === region) return;
    region = here;
    for (let j = tiles.length - 1; j >= 0; j--) {
      let t = tiles[j],
        offset = t.k * TILE - crossingAt(t.k * TILE);
      const switched = cityLoop && t.zone !== zoneAt(t.k) && (offset < 0 || offset >= 120);
      if (t.k < lo || t.k > hi || switched) {
        remove(t);
        tiles.splice(j, 1);
        set.delete(t.k)
      }
    }
    for (let j = lo; j <= hi; j++)
      if (!set.has(j)) {
        newTile(j);
        set.add(j)
      }
    limit = N;
    visual = back;
    groundIndex = k
  }

  function update(d, t, cam, mode = 0, quality = 1, boost = false, rear = false) {
    stream(d, mode, quality, boost);
    sky.position.copy(cam.position);
    sky.position.y -= 3.04;
    sky.rotation.y = t * .000712;
    let far = quality === 0 ? 122 : quality === 1 ? 151 : 174;
    fogSpan.value.set(quality === 0 ? 24 : 36, far);
    for (let arr of batches.values())
      for (let [m] of arr) m.count = 0;
    let dir = V();
    cam.getWorldDirection(dir);
    const w = cam.position,
      s0 = quality === 0 ? 17 : quality === 1 ? 29 : 39;
    // 飞行跟拍和接应绕镜时，前景树冠及信号灯可能进入镜头与骑手之间。
    const target = worldSignals.sight,
      hasSight = target && mode !== 1;
    const sx = hasSight ? target.x - w.x : 0,
      sz = hasSight ? target.z - w.z : 0,
      l2 = max(.01, sx * sx + sz * sz);
    const skyShot = !!worldSignals.skyShot;
    for (let tile of tiles) {
      for (let e of tile.items) {
        let dx = e.x - w.x,
          dz = e.z - w.z,
          r2 = dx * dx + dz * dz,
          z = dx * dir.x + dz * dir.z,
          rad = sqrt(r2),
          key = e.key;
        if ((z < -11 || rad > far + 6 || z < rad * .28 - 14) && !(rear && r2 < 1560)) continue;
        if (hasSight && rad < 21) {
          const u = (dx * sx + dz * sz) / l2;
          if (u > -.27 && u < 1.15) {
            const gap = abs(dx * sz - dz * sx) / sqrt(l2);
            if (key === 'maple' || key === 'linden' || key === 'cedar' || key === 'sakura') {
              if (gap < (key === 'cedar' ? 1.68 : 3.04) * e.s + (skyShot ? 1.54 : .76)) continue
            } else if (key === 'light' && gap < 4.86 || key === 'board' && gap < 3.1 || key === 'busstop' && gap < 2.23) continue;
            else if ((key === 'lamp' || key === 'lampGlow') && gap < (skyShot ? 2.71 : 1.3)) continue;
            else if (key === 'forkBeam' && skyShot && gap > 4.95) continue
          }
        }
        if ((key === 'lampGlow' || key === 'lampPool') && (rad > 88 || dayTones.value.z < .005)) continue;
        if ((key === 'shade' && rad > 45) || (key === 'wheat' && rad > s0 + 3) || (key.startsWith('flowers') && rad > s0 + 10)) continue;
        if (key === 'bush' && rad > 74) continue;
        if (rad > s0 && atlas.map.has(key + '-far')) key += '-far';
        let arr = batch(key);
        if (!arr) continue;
        scratch.position.set(e.x, e.y, e.z);
        scratch.rotation.set(e.slope, e.rot, key === 'sails' ? t * .467 : key === 'light' && worldSignals.pulse && abs(-e.z - worldSignals.d) < 15 ? worldSignals.pulse : 0, 'YXZ');
        if (Array.isArray(e.s)) scratch.scale.set(...e.s);
        else scratch.scale.setScalar(e.s);
        if (key === 'lampGlow') scratch.quaternion.copy(cam.quaternion);
        if (key === 'forkBeam') scratch.scale.y = worldSignals.arch || 1;
        if (key === 'forkSigns') scratch.position.y += 7.186 * ((worldSignals.arch || 1) - 1);
        scratch.updateMatrix();
        for (let [obj, mat] of arr)
          if (obj.count < obj.instanceMatrix.count) obj.setMatrixAt(obj.count++, mx.multiplyMatrices(scratch.matrix, mat))
      }
    }
    for (let arr of batches.values())
      for (let [obj] of arr) {
        obj.visible = obj.count > 0;
        if (obj.visible) obj.instanceMatrix.needsUpdate = true
      }
  }

  function rebuild() {
    for (let tile of tiles) remove(tile);
    tiles.length = 0;
    set.clear();
    groundIndex = -Infinity
  }
  return {
    sky,
    tiles,
    atlas,
    batches,
    stream,
    update,
    rebuild,
    nightLights
  }
}

;
