// src/aircoins.js

// 鹤望兰 • 伴飞星币。长度用道路米，时间用模拟秒。和地面金币共用模型、账户、首次奖励。
const AirCoinConfig = Object.freeze({
  type: 'coin',
  model: () => roadCoin().root,
  count: 5,
  value: 1,
  effect: 'stars',
  sound: 'airCoin',
  spawnPhase: 'flight',
  firstAt: 1.32,
  spacing: 3.4,
  closing: 2.6,
  returnMargin: 1.16,
  route: 'straight',
  edge: .39,
  // 前方收币截面位于两手中间的收集高度。单位为世界米，吸附半径沿用原值。
  socket: .78,
  nose: 2.76,
  magnet: .94,
  radius: 1.52,
  vertical: .38,
  pass: .22,
  shrink: .09
});

// 只读取与原机甲相同的飞行高度，不写入机甲或摄像机。
function riderFlightHeight(s) {
  return Tune.flightFloor + s.alt + s.drive.wind * .68 + .078 * sin(s.t * 4.23)
}

function airPickupHeight(s) {
  return road(s.d).y + riderFlightHeight(s) + AirCoinConfig.socket
}
// 8 秒内飞越的距离比相机的可视纵深大得多。让星币顺着道路一起向前飞，
// 追近速度由实际前进量和间距限制。这样五枚能同时在近景，停表时也不会自己飞进账户。
function airGap(t) {
  // 远端的间距稍大，避免同一高度的五枚星币在正常跟拍视角重叠。
  return t + .045 * max(0, t - 1) ** 2
}

function beginAirRow(s) {
  const c = AirCoinConfig;
  if (!s.cityRun || s.mode !== 'ride' || s.phase !== c.spawnPhase || s.airRow) return;
  const available = s.drive.phaseLeft - c.returnMargin;
  if (available <= 0 || c.count < 1) return;
  // 锁定接应完成时的航道。正常向前即可收齐，主动变道仍能错过。
  const route = c.route,
    x0 = s.x,
    height = airPickupHeight(s);
  const batch = s.session + '-' + s.flights,
    coins = [];
  const relative = min(c.closing, s.drive.kmh / 3.6 * .62);
  const first = min(c.firstAt, available / c.count);
  const step = min(c.spacing, max(0, available - first) * relative / max(1, c.count - 1));
  for (let i = 0; i < c.count; i++) {
    coins.push({
      id: batch + '-' + i,
      index: i,
      x: x0,
      y: height,
      remaining: first * relative + i * step,
      d: s.d + c.nose + airGap(first * relative + i * step),
      status: 'free',
      at: 0
    })
  }
  s.airRow = {
    batch,
    route,
    coins,
    height,
    taken: 0,
    count: coins.length,
    closing: relative,
    started: s.t
  }
}

// 取相对运动线段在纵向带内的部分，再检测横向相交。高速跳过整个吸附区也只命中一次。
function sweptAir(x0, x1, z0, z1, front, back, radius, y0 = 0, y1 = 0) {
  const dz = z0 - z1;
  if (z0 < -back || z1 > front) return false;
  const lo = dz > 0 ? clamp((z0 - front) / dz) : 0,
    hi = dz > 0 ? clamp((z0 + back) / dz) : 1;
  const a = mix(x0, x1, lo),
    b = mix(x0, x1, hi);
  const ya = mix(y0, y1, lo),
    yb = mix(y0, y1, hi);
  // 吸附窗口内检测横向和高度的同一时刻，避免先后穿过两个轴时误收。
  const dy = yb - ya,
    tol = AirCoinConfig.vertical;
  if (abs(dy) < 1e-8) return abs(ya) <= tol && min(a, b) <= radius && max(a, b) >= -radius;
  const t0 = (-tol - ya) / dy,
    t1 = (tol - ya) / dy,
    p = max(0, min(t0, t1)),
    q = min(1, max(t0, t1));
  if (p > q) return false;
  const x = mix(a, b, p),
    y = mix(a, b, q);
  return min(x, y) <= radius && max(x, y) >= -radius
}

function advanceAirRow(s, oldX, oldD, dt, bank) {
  const row = s.airRow,
    c = AirCoinConfig;
  if (!row || s.phase !== c.spawnPhase || s.mode !== 'ride' || !s.cityRun) return;
  const travel = s.d - oldD,
    closing = min(travel * .62, dt * row.closing);
  if (closing <= 0) return;
  const oldHeight = row.height;
  row.height = airPickupHeight(s);
  for (const item of row.coins) {
    if (item.status !== 'free' && item.status !== 'attract') continue;
    const was = item.d - oldD - c.nose,
      previousY = item.y;
    // 整排随航道同步起伏，前后没有高差。主动升高不改变队列相对于机体的高度。
    item.y += row.height - oldHeight;
    item.remaining -= closing;
    item.d = s.d + c.nose + airGap(item.remaining);
    const gap = item.d - s.d - c.nose;
    if (item.status === 'free' && sweptAir(item.x - oldX, item.x - s.x, was, gap, c.magnet, c.pass, c.radius, previousY - oldHeight, item.y - row.height)) {
      item.status = 'attract';
      item.at = s.t
    }
    if (item.status === 'attract' && gap <= 0) bank('air', item);
    else if (gap < -c.pass) {
      item.status = 'miss';
      item.at = s.t
    }
  }
}

// 预热一次。复制变换节点即可，不为每批次创建几何/材质，也不加入地面障碍与投影列表。
function makeAirTrail(scene, skyRide) {
  const c = AirCoinConfig,
    root = group(scene, 'Air star trail'),
    items = [],
    tip = V();
  const model = c.model(),
    batches = [],
    mx = new T.Matrix4();
  // 金属表面沿用原版三渲二，避免夜色把奖励压暗。面心和星纹保留暖色。
  const finish = toon('paint').clone();
  finish.uniforms = {
    ...toon('paint').uniforms,
    dayTones: {
      value: V()
    },
    shadeOn: {
      value: 0
    }
  };
  const sparkle = patch(model, [
    [0, .21, 0],
    [.04, .04, 0],
    [.16, 0, 0],
    [.04, -.04, 0],
    [0, -.21, 0],
    [-.04, -.04, 0],
    [-.16, 0, 0],
    [-.04, .04, 0]
  ], '#fffcdf', 'neon');
  sparkle.name = 'Gleam';
  model.updateMatrixWorld(true);
  model.traverse(node => {
    if (!node.isMesh) return;
    if (node.material.name === 'paint') node.material = finish;
    else if (node.material.name === 'unlit') node.material = toon('neon');
    // 与路面物件共用实例化着色器，每种材质一次绘制五枚，不按枚数增加绘制调用。
    const mesh = new T.InstancedMesh(node.geometry, node.material, c.count);
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    root.add(mesh);
    batches.push({
      mesh,
      spark: node === sparkle,
      local: node.matrixWorld.clone()
    })
  });
  for (let i = 0; i < c.count; i++) items.push(group(root, 'Token ' + i));

  function clear() {
    root.visible = false;
    for (const b of batches) b.mesh.count = 0;
    for (const mesh of items) mesh.visible = false
  }
  clear();

  function pickupPoint(out) {
    return out.copy(tip)
  }

  function frame(s, cam) {
    const row = s.airRow;
    if (!row || s.phase !== c.spawnPhase || s.mode === 'end') {
      if (root.visible) clear();
      return
    }
    root.visible = true;
    for (const b of batches) b.mesh.count = 0;
    // 在前方航道上按真实道路里程排布，每一枚都与收集点同高。保留机身的自然深度遮挡。
    roadPoint(s.d + c.nose, s.x, 0, tip);
    tip.y = row.height;
    for (let i = 0; i < items.length; i++) {
      const node = items[i],
        item = row.coins[i];
      node.visible = item.status === 'free' || item.status === 'attract';
      if (!node.visible) continue;
      const gap = max(0, item.d - s.d - c.nose),
        spin = s.t * 3.7 + i * .84;
      const pull = item.status === 'attract' ? smooth(1 - gap / c.magnet) : 0;
      const fall = item.status === 'attract' ? smooth(1 - gap / (c.shrink * row.closing)) : 0;
      roadPoint(item.d, item.x, 0, node.position);
      node.position.y = item.y;
      node.position.lerp(tip, pull);
      // 相同真实尺寸，远小近大完全由透视相机形成。
      node.scale.setScalar((.78 - .12 * pull) * (1 - fall) * smooth((s.t - row.started) / .18));
      const spark = sparkle;
      spark.scale.setScalar(smooth((sin(spin * 1.7) - .36) / .64));
      spark.position.set(i % 2 ? .43 : -.43, .42, .18);
      node.lookAt(cam.position);
      node.rotateY(.22 * sin(spin));
      node.rotateZ(.1 * sin(spin * .8));
      if (node.scale.x < .001) continue;
      node.updateMatrix();
      spark.updateMatrix();
      for (const b of batches) {
        if (b.spark && spark.scale.x < .001) continue;
        b.mesh.setMatrixAt(b.mesh.count++, mx.multiplyMatrices(node.matrix, b.spark ? spark.matrix : b.local))
      }
    }
    for (const b of batches) {
      b.mesh.visible = b.mesh.count > 0;
      if (b.mesh.visible) b.mesh.instanceMatrix.needsUpdate = true
    }
  }
  return {
    root,
    items,
    frame,
    clear,
    pickupPoint
  }
}

;
