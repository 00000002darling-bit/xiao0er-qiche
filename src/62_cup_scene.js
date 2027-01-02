// src/cup_scene.js
// 初日杯专用世界。共用模型工厂和同一 WebGL 画布，不借用经典模式的相机或道路节点。
// 和骑行装配共用脚踏姿势。只对一侧大腿、膝、踝做局部旋转，收回后由脚踏约束接管。
function cupLegMotion() {
  const q = new T.Quaternion(),
    e = new T.Euler();

  function turn(bone, x, y, z, t) {
    bone.quaternion.slerp(q.setFromEuler(e.set(x, y, z, 'ZXY')), t)
  }
  return function pose(rider, side, remaining) {
    if (!side || remaining <= 0) return;
    const s = -side,
      leg = rider.limbs.find(l => l.s === s);
    if (!leg) return;
    const f = clamp(1 - remaining / .51),
      raise = smooth(f / .25) * smooth((1 - f) / .39);
    const snap = smooth((f - .11) / .23) * smooth((.89 - f) / .37);
    turn(leg.thigh, -.67 + .43 * snap, 0, s * (.96 + .38 * snap), raise);
    turn(leg.lower, .85 - .58 * snap, 0, s * (.09 + .14 * snap), raise);
    turn(leg.shoe, -.26, .11 * s, -s * (.49 - .24 * snap), raise)
  }
}

function makeCupScene(renderer) {
  const kickLeg = cupLegMotion();
  const C = Cup27,
    P = C.point,
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera(51, 1, .1, 460);
  const sky = cupSkyline(scene),
    world = group(scene, '初日海岸'),
    batches = [],
    fan = [],
    random = rng(2701);
  const paint = '#fa4d61',
    navy = '#283356',
    milk = '#fff6de',
    aqua = '#41dacc',
    yellow = '#ffcb4f';
  const mats = [cupTarmac(), toon('unlit')];
  const bridge = d => d >= 432 && d < 608 || d >= 1376 && d < 1600;
  const pos = (o, d, x = 0, h = 0, rot = 0, aligned = false) => {
    const p = P(d, x, h);
    o.position.set(p.x, p.y, p.z);
    o.rotation.set(0, -p.a, 0, 'YXZ');
    if (aligned) o.rotateX(p.slope);
    if (rot) o.rotateY(rot);
    return o
  };

  function stripe(g, d, l, x0, x1, y, color, n = 2, m = mats[1], repeat = 12) {
    node(g, grid(1, n, (u, v) => {
      const at = d + v * l,
        x = mix(x0, x1, u),
        q = P(at, x, typeof y === 'function' ? y(x, at) : y);
      return [q.x, q.y, q.z, typeof color === 'function' ? color(u, at) : color, u, at / repeat]
    }, milk), m)
  }
  // 路面贴线和曲面等间距采样，避免入弯或上坡时贯穿及远处闪烁。
  for (let d = -48; d < 2144; d += 48) {
    const g = group(world, 'Track ' + d),
      line = group(g);
    batches.push({
      g,
      d
    });
    stripe(g, d, 48, -6.84, 6.84, 0, milk, 48, mats[0], 15);
    for (const side of [-1, 1]) {
      // 弯外的发光黄黑路肩，路面双箭头指向弯心，沿原路线投射。
      for (let m = d; m < d + 48; m += 12) {
        const bend = C.turn(m + 8);
        if (side * bend > -.27) continue;
        stripe(line, m, 12, side * 6.14, side * 6.7, .039, '#292440', 12);
        for (let j = 0; j < 4; j++) stripe(line, m + j * 3, 1.65, side * 6.14, side * 6.7, .048, '#ffce32', 2);
        for (const h of [-1, 1]) node(line, grid(1, 5, (u, v) => {
          const q = P(m + 6 + h * v * 2.12, side * (3.08 + v * 1.6 + u * .68), .053);
          return [q.x, q.y, q.z, '#ffda49']
        }, yellow), 'neon')
      }
      stripe(line, d, 48, 6.01 * side, 6.13 * side, .014, '#fff6dc', 48);
      stripe(line, d, 48, 6.13 * side, 6.73 * side, .008, paint, 48);
      stripe(line, d, 48, 6.73 * side, 7.35 * side, -.016, '#586280', 48);
      for (let i = 0; i < 48; i += 6) {
        stripe(line, d + i, 3, 6.13 * side, 6.73 * side, .023, milk, 3);
        stripe(line, d + i, 2, side * 2.014, side * 2.105, .013, '#ffe9cf', 2)
      }
      node(line, grid(1, 48, (u, v) => {
        const at = d + v * 48,
          q = P(at, side * 6.926, -.3 + u * .82);
        return [q.x, q.y, q.z, u ? '#8891ab' : navy]
      }, navy), 'unlit');
      stripe(line, d, 48, 6.91 * side, 7.135 * side, .525, milk, 48);
      for (let j = d; j < d + 48; j += 8) {
        if (bridge(j)) {
          // 桥面以竖向封边，不影响道路碰撞。
          node(line, grid(1, 4, (u, v) => {
            const q = P(j + v * 8, side * 7.14, -1.34 + u * 1.77);
            return [q.x, q.y, q.z, u ? '#f66063' : navy]
          }, navy), 'unlit');
          continue
        }
        // 东侧的海湾退成远景，山路两岸变成雪松林。
        const wet = side === 1 && j < 432 || side === -1 && j >= 608 && j < 784;
        const snow = j >= 960 && j < 1376;
        const edge = wet ? 10 : 47;
        const shore = (x, f) => -.09 + max(0, abs(x) - 12) * (.099 + .052 * sin(f * .14));
        // 接地裙边覆盖海岸，山崖和桥头背面也有几何底面。
        node(line, grid(3, 4, (u, v) => {
          const at = j + 8 * v,
            q = P(at, side * (edge + u * 3.6), mix(shore(edge, at), -P(at).y - 2, u));
          return [q.x, q.y, q.z, blend(wet ? '#f9d9aa' : snow ? '#d9e5ef' : '#9ea96e', '#314867', pow(u, .55))]
        }, milk), 'unlit');
        for (const at of [j, j + 8])
          if ([432, 608, 1376, 1600].includes(at)) {
            // 桥头收成有起伏的海岬，末层与原有岸顶重合，岩层向海面外展。
            const dir = at === 608 || at === 1600 ? -1 : 1;
            node(line, grid(24, 10, (u, v) => {
              const x = mix(6.93, edge, u),
                a = x * .67 + side * 3.7;
              const apron = (1 - v) * (.9 + u * 16 + u * u * 19) + u * (1 - v) * 7 * cos(a) + u * 1.32 * sin(v * 18) * sin(v * PI);
              const q = P(at + dir * apron, (x + u * (1 - v) * 7.9) * side);
              const y = mix(-1.8, P(at).y + shore(x, at), v) + .82 * sin(PI * v) * sin(a * .67 + v * 2.1);
              const k = clamp(.1 + .65 * v + .095 * sin(a * 1.84) + .095 * sin(v * 24 + a * .8));
              return [q.x, y, q.z, v > .985 ? '#799475' : blend('#263e5b', '#9195a0', k)]
            }, milk), 'unlit')
          }
        for (let n = 0; n < (wet ? 1 : 3); n++) {
          const L = [7.1, 10, 22, 47][n],
            R = [10, 22, 47][n];
          stripe(line, j, 8, side * L, side * R, shore,
            (u, z) => snow ? blend('#b5cfdd', '#eff9ff', .71 + .18 * sin(z * .17) + .08 * u) : wet ? '#dfbea1' : j >= 1600 && j < 1924 ? '#ab8983' : blend('#609582', '#bdd46c', .54 + .23 * sin(z * .12) + .1 * u), 4)
        }
      }
    }
    pack(line)
  }
  // 海面用屏幕外延伸的世界平面承接台地，亮色波纹按世界坐标移动。
  const sea = cupSea();
  scene.add(sea);
  const list = [],
    mtemp = new T.Object3D();
  // 重复模型只上传一份网格。只在跨过四米边界时重填附近实例的变换。
  function kit(template, capacity = 58, reach = 176) {
    const meshes = [],
      entries = [];
    template.updateMatrixWorld(true);
    template.traverse(o => {
      if (!o.isMesh) return;
      const b = new T.InstancedMesh(o.geometry, o.material, capacity);
      b.instanceMatrix.setUsage(T.DynamicDrawUsage);
      b.name = template.name;
      b.frustumCulled = false;
      meshes.push([b, o.matrixWorld.clone()]);
      world.add(b)
    });
    list.push({
      meshes,
      entries,
      capacity,
      reach
    });
    return (d, x, h = 0, size = 1, rot = 0, slope = false) => {
      pos(mtemp, d, x, h, rot, slope);
      mtemp.scale.setScalar(size);
      mtemp.updateMatrix();
      entries.push({
        d,
        mat: mtemp.matrix.clone()
      })
    }
  }

  function newModel(name, make) {
    const obj = group(null, name);
    make(obj);
    return pack(obj)
  }
  const pine = kit(cupCedar(newModel)),
    sakura = kit(plantGeometry('sakura', random, false), 58, 146);
  const house = kit(cottage('#f9d299', '#bd5354', random, 0)),
    blue = kit(cottage('#fcf0d2', '#58829c', random, 0));
  const windmill = kit(mill()),
    wings = sails();
  const flag = kit(newModel('cup flag', g => {
    rod(g, [0, 0, 0], [0, 4.7, 0], .049, navy, 'silk', false, 6);
    orb(g, 0, 4.75, 0, .111, .111, .111, yellow, 'neon', false, 8);
    box(g, 0, 3.12, 0, .825, 2.78, .06, paint, 'unlit');
    box(g, 0, 4.26, .034, .824, .19, .028, yellow, 'unlit');
    for (let j = 0; j < 3; j++) box(g, 0, 3.6 - j * .46, .044, .828, .27, .038, milk, 'unlit').rotation.z = .28;
    box(g, 0, 2.08, .044, .823, .13, .028, navy, 'unlit')
  }));
  const lantern = kit(newModel('paper lantern', g => {
    rod(g, [0, 0, 0], [0, 3.9, 0], .071, navy, 'silk', false, 7);
    box(g, 0, 3.68, 0, 1.64, .093, .12, navy);
    for (const i of [-1, 1]) {
      orb(g, i * .58, 3.15, 0, .335, .441, .335, paint, 'neon', false, 9);
      for (const j of [-1, 1]) box(g, i * .58, 3.15 + j * .405, 0, .37, .125, .37, navy);
      box(g, i * .58, 2.57, 0, .081, .33, .085, yellow, 'neon')
    }
  }));
  const buoy = kit(newModel('航标塔', g => {
    for (let i = 0; i < 5; i++) rod(g, [0, i * 2.6, 0], [0, i * 2.6 + 2.6, 0], 2.42 - i * .2, i % 2 ? paint : milk, 'silk', false, 16, 2.22 - i * .2);
    rod(g, [0, 12.9, 0], [0, 13.4, 0], 2.28, navy, 'silk', false, 16);
    rod(g, [0, 13.4, 0], [0, 15.77, 0], 1.365, '#fff4ad', 'neon', false, 12);
    for (let i = 0; i < 8; i++) box(g, 1.408 * sin(TAU * i / 8), 14.56, 1.408 * cos(TAU * i / 8), .12, 2.41, .12, navy);
    rod(g, [0, 15.75, 0], [0, 17.74, 0], 2.13, paint, 'silk', false, 16, .065)
  }));
  const direction = [-1, 1].map(dir => kit(newModel('curve', g => {
    for (const s of [-1, 1]) box(g, .997 * s, .86, 0, .122, 1.72, .133, navy);
    box(g, 0, 1.635, 0, 2.87, 1.29, .233, navy);
    for (let i = -1; i <= 1; i++)
      for (const s of [-1, 1]) box(g, i * .816, 1.635 + s * .201, .13, .667, .229, .065, yellow, 'neon').rotation.z = -s * dir * .724
  })));
  const truss = kit(newModel('云上红桥', g => {
    for (const s of [-1, 1]) {
      box(g, 8.2 * s, 3, 0, 1.1, 25, 1.29, paint, 'silk');
      for (let i = 0; i < 3; i++) box(g, 8.2 * s, 13.85 + i * .81, 0, 1.23, .36, 1.49, milk);
      for (const j of [-1, 1]) {
        rod(g, [8.2 * s, 14.9, 0], [7.41 * s, .256, j * 12.4], .117, milk, 'silk', false, 6);
        rod(g, [8.2 * s, 12.4, 0], [7.41 * s, .26, j * 7.75], .098, yellow, 'silk', false, 6)
      }
    }
    box(g, 0, 11.78, 0, 16, .9, 1.21, paint);
    box(g, 0, 11.185, 0, 16, .294, .86, navy)
  }));
  const marker = kit(newModel('launch panels', g => {
    for (const s of [-1, 1])
      for (const j of [-1, 0, 1]) {
        box(g, j * 3.75 + s * .72, .03, 0, 1.83, .044, .53, '#fff296', 'neon').rotation.y = -s * .41;
        box(g, j * 3.75 + s * .72, .025, 1.2, 1.83, .04, .53, aqua, 'neon').rotation.y = -s * .41
      }
  }));
  const stand = kit(cupCrowd(newModel), 42, 135);
  const scenery = cupDecorate({
    world,
    kit,
    make: newModel,
    pos,
    batches,
    bridge
  });
  for (let d = -40; d < 2140; d += 8)
    for (const s of [-1, 1]) {
      const water = s === 1 && d < 432 || s === -1 && d >= 608 && d < 784;
      const festival = d < 80 || d > 1924,
        forest = d >= 960 && d < 1376;
      if (festival) {
        if (d % 16 === 0) stand(d, s * 9.21, -.13, 1.11, -s * PI / 2)
      } else if (water) {
        if ((d === 104 || d === 360 || d === 704)) buoy(d, s * 22, -P(d).y - .45, 1.19)
      } else if (!bridge(d)) {
        if (forest || d < 1595 && random() < .63)(forest ? pine : sakura)(d, s * (10.74 + random() * 2.8), -.15, .74 + random() * .51);
        if (!forest && d < 1595 && d % 24 === 0)(random() < .5 ? blue : house)(d, s * 17.9, 0, 1, -s * 1.31);
        if (forest)(random() > .09 ? pine : sakura)(d, s * (16 + random() * 11), -.05, 1 + random() * 1.6)
      }
      const turn = C.turn(d);
      if (turn * s < -.27) direction[+(turn > 0)](d, s * 8.28, 0, 1.26, -s * .52);
      else if (festival && d % 16 === 0 || bridge(d) && d % 24 === 0 || d % 32 === 0 || d >= 1580 && !festival)(d >= 1580 && !festival ? lantern : flag)(d, s * 7.455, 0, .97, -s * .45)
    }
  for (const [d, s] of [
      [267, -1],
      [642, 1],
      [726, 1],
      [827, -1],
      [892, 1]
    ]) {
    windmill(d, s * 17.1, 0, 1.27);
    const g = pos(group(world, '风车湾'), d, s * 17.1),
      sail = wings.clone();
    g.add(sail);
    sail.position.set(0, 7.7 * 1.27, 2.4 * 1.27);
    sail.scale.setScalar(1.27);
    fan.push({
      g,
      sail,
      d
    })
  }
  for (const lip of C.ramps) {
    for (let i = 0; i < 4; i++) marker(lip - 4 - i * 7, 0, .018, 1, 0, true);
    for (let j = -2; j <= 2; j++)
      if (j !== 1 && j !== 0) truss(lip + 32 * j, 0)
  }

  function finishLine(d, label) {
    const g = pos(group(world, label), d);
    for (let s of [-1, 1]) {
      box(g, 7.605 * s, 3.62, 0, .957, 7.24, 1.126, paint);
      for (let j = 0; j < 7; j++) box(g, 7.61 * s, 1.5 + j * .71, 0, .987, .26, 1.16, milk)
    }
    box(g, 0, 6.78, 0, 16.3, 1.768, 1.1, paint);
    box(g, 0, 5.853, 0, 16.14, .159, .962, yellow, 'neon');
    decal(g, 0, 6.81, .566, 15.91, 1.47, (q, w, h) => {
      q.fillStyle = navy;
      q.fillRect(0, 0, w, h);
      q.fillStyle = milk;
      for (const s of [0, w - 192])
        for (let i = 0; i < 8; i++)
          for (let j = 0; j < 4; j++)
            if ((i + j) % 2 === 0) q.fillRect(s + 24 * i, j * 24, 24, 24);
      q.font = 'italic 900 62px Arial,"Microsoft YaHei"';
      q.textAlign = 'center';
      q.textBaseline = 'middle';
      q.fillText(label, w * .5, h * .52)
    }, 1024, 96);
    for (let i = 0; i < 22; i++)
      for (let j = 0; j < 3; j++) box(g, (i - 10.5) * .54, .013, (j - 1) * .53, .54, .016, .53, (i + j) % 2 ? navy : milk, 'unlit');
    pack(g);
    batches.push({
      g,
      d,
      gate: true
    })
  }
  finishLine(14, '初日杯   /   2027');
  finishLine(2027, 'F I N I S H');
  let stamp = -100,
    clock = 0,
    previousLobby;
  const mat = new T.Matrix4();

  function populate(d, lobby) {
    const now = Math.floor(d / 4);
    if (stamp === now && previousLobby === lobby) return;
    stamp = now;
    previousLobby = lobby;
    const lo = d - (lobby ? 100 : 20),
      hi = d + (lobby ? 47 : 176);
    for (const b of batches) b.g.visible = !(b.gate && lobby) && b.d + 48 > lo && b.d < hi;
    for (const {
        entries,
        meshes,
        capacity,
        reach
      }
      of list) {
      const end = min(d + reach, hi);
      let i = 0;
      for (const e of entries)
        if (e.d > lo && e.d < end && i < capacity) {
          for (const [obj, w] of meshes) obj.setMatrixAt(i, mat.multiplyMatrices(e.mat, w));
          i++
        }
      for (const [obj] of meshes) {
        obj.count = i;
        obj.visible = i > 0;
        obj.instanceMatrix.needsUpdate = true
      }
    }
  }

  const vehiclePool = new Map();
  const lineup = C.riders.map((who, i) => {
    const pivot = group(scene, '竞速 / ' + who.name),
      contact = group(pivot),
      tilt = group(contact),
      root = group(tilt, 'Trick', 0, 1.18, 0);
    const mount = group(root, 'Vehicle', 0, -1.18, 0),
      disc = shadow(pivot, 0, .17, 1.98, 3.54, .48, .038);
    const tail = group(tilt, 'Speed');
    for (const s of [-1, 1]) {
      const color = i ? who.hex : '#58faff';
      node(tail, grid(1, 3, (u, v) => [s * (.23 + v * .177) + .039 * (u - .5), .23 + u * .05 + v * .19, .81 + v * 1.55, blend('#fffcd8', color, v)], color), 'neon');
      box(tail, .27 * s, .285, 1.14, .078, .06, .72, '#fffcd8', 'neon').rotation.x = -.085
    }
    pack(tail);
    let rider, rig, mask, car, seat;
    const boy = i === 1 || i === 3;
    if (!i) rig = makeRideAssembly(withStock('base'), true);
    else if (boy) rider = makeCityFriend(who.id, true, true);
    else {
      rider = makeRider(true, 'school', true);
      mask = makeNYFriend(i === 2 ? 3 : 7, true);
      rider.head.clear();
      rider.head.add(mask.head)
    }

    function withStock(vehicle) {
      return {
        ...rideProfile.loadout(),
        vehicle,
        boy: '',
        level: 1,
        rank: 0,
        performance: fcPerformance(vehicle, 1),
        engine: 0,
        chassis: 0,
        tank: 0
      }
    }

    function load(id) {
      if (!i) {
        rig.equip(withStock(id));
        car = rig.moto;
        mount.add(car.root)
      } else {
        if (!vehiclePool.has(id)) vehiclePool.set(id, makeCityVehicle(id, {}, true));
        car = vehiclePool.get(id);
        mount.add(car.root);
        car.spring.add(rider.root);
        seat = {
          ...car.pose.driver,
          tandem: true
        }
      }
      car.reveal(1)
    }

    function reset() {
      if (i && car) {
        rider.root.removeFromParent();
        car.root.removeFromParent()
      }
    }

    function draw(a, race, lobby, ready) {
      const t = clock,
        q = a.slide27,
        air = clamp(a.air / 3.6),
        lean = a.lean,
        drift = q.yaw;
      const near = a.d - race.p.d;
      // 后车进入镜头与玩家之间前停止绘制，避免整屏被近处对手遮住。
      pivot.visible = lobby || near > (abs(a.x - race.p.x) < 1.86 ? -2.56 : -5.25) && near < 131;
      if (!pivot.visible) return;
      // 发车前在同一场地拍一张并排合影；倒数开始前即回到物理发车格。
      const dist = lobby ? [5, 3.6, 3.6, 2.35, 2.35][i] : a.d;
      pos(pivot, dist, lobby ? who.lane * .79 : a.x, 0, 0, true);
      const slope = P(dist).slope;
      if (a.flight) pivot.rotateX(-slope);
      const tr = a.spin * TAU,
        wheelLean = car.vehicle?.threeWheels || car.threeWheels;
      // 用车和人的共同质心完成整圈翻转，落地前回正，不改变碰撞体或镜头。
      contact.position.y = a.air;
      tilt.rotation.set(a.flight ? .184 * cos(a.elapsed / 1.46 * PI) : -.075 * a.landing, -drift * .73 - clamp(a.vx * .016, -.11, .11), -lean * (wheelLean ? .058 : .314), 'YXZ');
      root.rotation.set(a.move === 'flip' ? tr : 0, PI, a.move === 'left' ? -tr : a.move === 'right' ? tr : 0, 'ZXY');
      if (lobby) root.rotation.y -= .12 * who.lane;
      disc.scale.setScalar(1 - air * .57);
      disc.visible = a.air < 2.35;
      tail.visible = !lobby && a.boost > .16;
      tail.scale.z = .82 * a.boost * (1 + .14 * sin(t * 37 + a.index));
      const shock = a.landing,
        bump = -.062 * shock + .007 * sin(t * 14 + i * .98);
      car.animate(a.d, i ? 0 : -a.lean * .094, bump);
      const anim = {
        drive: ready || lobby ? .02 : clamp(a.speed * .032),
        lean,
        steer: i ? 0 : -a.lean * .094,
        boost: a.boost,
        air,
        shock,
        ridePose: car.pose,
        braking: a.braking
      };
      if (!i) rig.animate({
        t,
        phase: 'road',
        drive: {
          braking: a.braking
        },
        stun: a.hit
      }, anim);
      else if (boy) rider.animate(t, lean, {
        speed: a.speed,
        drive: {
          burn: a.drive.burn,
          braking: a.braking
        },
        air,
        shock,
        boost: a.boost,
        stun: a.hit,
        phase: 'road'
      }, seat);
      else {
        rider.animate(t, anim);
        mask.look(t)
      }
      if (!i && !a.flight) kickLeg(rig.girl, a.kickSide, a.kickTime);
      if (i && a.stagger > 0) tilt.rotation.z += .34 * sin(a.stagger * 16) * a.stagger * .62
    }
    return {
      draw,
      load,
      reset
    }
  });

  function equip(race) {
    lineup.forEach(x => x.reset());
    lineup.forEach((x, i) => x.load(race.cars[i].vehicle));
    stamp = -100
  }
  const target = V(),
    screen = V();
  const oldLight = V(),
    oldDay = V(),
    oldHaze = V(),
    oldFog = new T.Vector2();
  const project = (d, x, h) => {
    const q = P(d, x, h);
    screen.set(q.x, q.y, q.z).project(cam);
    return {
      x: (screen.x + 1) * innerWidth / 2,
      y: (1 - screen.y) * innerHeight / 2,
      visible: screen.z < 1 && screen.z > 0
    }
  };

  function draw(race, dt, lobby = false, ready = false) {
    const p = race.p,
      d = p.d;
    clock += dt;
    populate(d, lobby);
    scenery(clock, d, lobby);
    const aspect = innerWidth / innerHeight,
      portrait = aspect < 1;
    cam.aspect = aspect;
    if (lobby) {
      // 左侧给发车卡留白。竖屏卡片移到底部，车队整体上移。
      const eye = P(5 + (portrait ? max(8.9, 9.87 / aspect) : 9.72), 2.31 + sin(clock * .48) * .7, portrait ? 3.41 : 2.61);
      const at = P(4, portrait ? 0 : clamp(aspect * 1.19, 1.24, 3.28), portrait ? 1.14 : 1.26);
      cam.position.set(eye.x, eye.y, eye.z);
      target.set(at.x, at.y, at.z);
      cam.fov = portrait ? 46 : 34;
      cam.setViewOffset(innerWidth, innerHeight, 0, portrait ? innerHeight * .115 : 0, innerWidth, innerHeight)
    } else {
      if (cam.view?.enabled) cam.clearViewOffset();
      const boost = p.boost,
        center = mix(p.camX, p.x, .43);
      const height = (portrait ? 4.39 : 4.008) + p.air * .61 + p.landing * .263 - .32 * boost;
      const behind = (portrait ? 9.36 : 7.7) - .8 * boost;
      const eye = P(d - behind, center, height),
        at = P(d + 5.71, center * .69, 1.68 + p.air * .52 + .26 * boost);
      cam.position.set(eye.x + sin(clock * 92.2) * p.shake * .078, eye.y + .084 * cos(clock * 63) * p.shake, eye.z);
      target.set(at.x, at.y, at.z);
      cam.fov = (portrait ? 60 : 49) + boost * 7.71 + saturateSpeed(p.speed) * 2.1
    }
    cam.lookAt(target);
    if (!lobby) cam.rotateZ(-.028 * p.lean - .024 * p.slide27.yaw);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    sky.position.copy(cam.position);
    sky.position.y -= 5 + smooth((d - 708) / 352) * 6.7 - 5.3 * smooth((d - 1600) / 315);
    sea.position.set(cam.position.x, -.72, cam.position.z);
    for (const {
        g,
        sail,
        d: loc
      }
      of fan) {
      g.visible = loc > d - 17 && loc < d + 172;
      if (g.visible) sail.rotation.z = clock * .8 + loc
    }
    lineup.forEach((x, i) => x.draw(race.cars[i], race, lobby, ready));
    // 经典主场景与杯赛使用相同着色器程序，绘制边界原样还原全部共享 uniform。
    oldLight.copy(light.value);
    oldDay.copy(dayTones.value);
    oldHaze.copy(haze.value);
    oldFog.copy(fogSpan.value);
    const oldSun = sunMode.value,
      oldTime = weather.value,
      prevLamp = lampOrigin.value.clone();
    try {
      const dawn = .28 * (1 - smooth((d - 38) / 290)),
        night = smooth((d - 1480) / 506);
      const sunset = .08 + dawn + .78 * smooth((d - 1410) / 355) - .39 * night;
      light.value.set(-.57, .82, lobby ? -.68 : .44).normalize();
      dayTones.value.set(sunset, .57 * night, .87 * night);
      haze.value.set(.743 + .193 * sunset - .262 * night, .869 - .139 * sunset - .302 * night, .978 - .19 * sunset - .14 * night);
      weather.value = clock;
      sunMode.value = 0;
      fogSpan.value.set(47, 168);
      lampOrigin.value.set(cam.position.x, cam.position.z, -sin(P(d).a), -cos(P(d).a));
      renderer.render(scene, cam)
    } finally {
      light.value.copy(oldLight);
      dayTones.value.copy(oldDay);
      haze.value.copy(oldHaze);
      fogSpan.value.copy(oldFog);
      weather.value = oldTime;
      sunMode.value = oldSun;
      lampOrigin.value.copy(prevLamp)
    }
  }

  function saturateSpeed(s) {
    return clamp(s / 46)
  }
  return {
    equip,
    draw,
    project
  }
}

;
