// src/convoy.js

// 相对赛道起点预留超车走廊。先告诉玩家占用的车道，整队只会沿这两条轨迹前进。
function overtakeEvent({
  s,
  obs,
  make,
  remove,
  events,
  react,
  reward,
  hit,
  seed,
  duel
}) {
  const city = s.cityRun,
    length = city ? 1240 : TILE * Tune.tilesInLoop;
  const schedule = city ? [
    [885, 123, 1]
  ] : [
    [674, 126, 1]
  ];
  const inFarm = d => city ? s.region === 'farm' : zoneAt(Math.floor(d / TILE)) === 'farm';
  let last = '',
    cancelled = -1;

  function blocked(point, span) {
    if (s.missionBusy || s.errand || s.duel || s.fork || inFarm(point)) return true;
    const fork = s.nextFork;
    return Number.isFinite(fork) && point - 45 <= fork + 108 && point + span + 58 >= fork - 95
  }
  const slot = (d, offset = 0) => {
    const n = d - s.start,
      round = Math.floor((n + 30) / length);
    for (let [start, span, pack] of schedule) {
      if (!city && round % 2 === 0) pack = 0;
      const point = s.start + round * length + start;
      if (d >= point - 22 - offset && d <= point + span && !blocked(point, span)) return {
        id: round + '/' + pack,
        point,
        span,
        pack
      }
    }
    return null
  };

  function reserved(d) {
    const z = slot(d);
    if (!z) return false;
    // 已散开的车队不封闭后方路面。
    return !s.duel && z.id !== cancelled
  }

  function clear() {
    if (s.race)
      for (const car of s.race.cars) remove(car);
    s.race = null
  }

  function begin(z) {
    const fleet = !!z.pack,
      side = s.x < -.5 ? 1 : s.x > .5 ? -1 : ((seed + s.convoys) & 1) ? 1 : -1;
    const mark = fleet ? 0 : clamp(s.x, -3.5, 3.5);
    const cars = [];
    const put = (key, x, gap, offset) => {
      const a = make(key, s.d - gap, x, 0, 0, true);
      a.offset = offset;
      a.manual = true;
      a.runner = true;
      a.angle = PI;
      cars.push(a)
    };
    if (!fleet) {
      put('ebike', mark, 16, 0);
      s.couriers++
    } else {
      put('car', mark, 18, 0);
      put('taxi', -side * 3.18, 19.1, 1.1);
      put('car', mark, 24.5, 6.5);
      s.convoys++
    }
    s.race = {
      id: z.id,
      mark,
      side,
      goal: fleet ? side * 3.25 : clamp(mark + side * 3.2, -3.87, 3.87),
      cars,
      fleet,
      age: 0,
      clock: 0,
      rear: true,
      mode: 'closing',
      gap: fleet ? 18 : 16,
      x: fleet ? -.77 * side : mark,
      tail: 0,
      duration: fleet ? 2.24 : 1.83,
      late: false,
      cutoff: z.point + z.span,
      hit: false,
      exit: '',
      warning: 0,
      shot: 0
    };
    events(fleet ? 'convoy' : 'courier');
    react('shock', true)
  }

  function finish(a, exit) {
    if (a.exit) return;
    a.exit = exit;
    a.mode = 'out';
    a.tail = 0;
    if (exit === 'skip' || exit === 'clear') {
      s.escaped++;
      reward(a.fleet ? 230 : 120, exit === 'skip' ? '冲出包围' : a.fleet ? '避开车队' : '让过小黄');
      events('pass');
      react('proud', true)
    }
  }

  function launch() {
    if (s.race) {
      finish(s.race, 'skip');
      cancelled = s.race.id;
      clear()
    }
  }

  function tick(dt) {
    if (s.phase !== 'road' || s.mode !== 'ride') return;
    if (s.race && (s.missionBusy || s.errand || s.duel || s.fork || inFarm(s.d))) {
      cancelled = s.race.id;
      clear();
      return
    }
    const z = slot(s.d);
    if (z && s.d >= z.point && z.id !== last && !s.race) {
      if (s.d - z.point > 10 || s.drive.invulnerable || s.d < s.noSpawn || s.missionBusy || s.duel || duel.close() || s.beast || s.chase || s.hunt || s.stun) {
        if (s.d - z.point > 10) last = cancelled = z.id
      } else {
        last = z.id;
        begin(z)
      }
    }
    const a = s.race;
    if (!a) return;
    a.age += dt;
    a.clock += dt;
    a.warning = clamp(a.clock / a.duration);
    const leader = a.cars[0];
    if (a.mode === 'out') a.tail += dt;
    // 距离警报最早在 1.83 / 2.24 秒后到达。快车队会被满油门甩掉，小黄则会超越。
    const risk = (a.fleet ? 2.65 : 1.72) + .685 * ((s.drive.vehicleLength || 1) - 1);
    const gain = a.fleet ? min(8.12, 29.4 + s.drive.growth * .94 - s.speed) : max(7.82, min(11.3, s.speed * .37));
    let v = s.speed + gain;
    if (a.exit === 'hit' || a.exit === 'skip') v = max(0, s.speed - 10.8);
    else if (a.exit === 'clear') v = s.speed + 12.4;
    for (const car of a.cars) {
      car.age += dt;
      car.vs = v;
      car.d += v * dt;
      if (a.age < a.duration) car.d = min(car.d, s.d - risk - car.offset - .15);
      const distance = car.d - s.d;
      if (!a.exit && a.age >= a.duration && abs(distance) < risk && abs(s.x - car.x) < car.w + .354 * (s.drive.vehicleWidth || 1)) {
        finish(a, 'hit');
        a.hit = true;
        hit(car)
      }
    }
    a.gap = s.d - leader.d;
    const tail = s.d - a.cars[a.cars.length - 1].d;
    a.rear = a.gap > 3.4 && a.tail < .85;
    if (!a.sounded && a.gap <= 0) {
      a.sounded = true;
      events('overfly')
    }
    if (!a.exit && (a.fleet && a.gap > 22.6 || a.age > 5.28 || s.d > a.cutoff - 8 && a.gap > 3.55)) finish(a, 'skip');
    if (!a.exit && tail < -risk) finish(a, 'clear');
    if (a.exit && (a.tail > 1.21 || s.d > a.cutoff + 17 || a.gap > 33)) {
      cancelled = a.id;
      clear()
    }
  }

  function render() {
    const a = s.race;
    if (!a) return;
    for (const car of a.cars) {
      if (!car.actor) continue;
      const root = car.actor.root,
        z = car.d - s.d;
      placeOnRoad(root, car.d, car.x, .024, PI);
      const fade = a.exit ? smooth((1.21 - a.tail) / .38) : 1;
      // 车头进入外侧镜头，避免从跟拍相机正中穿过。
      const proximity = abs(car.x - s.camX);
      const clip = smooth((z + 6.15) / 2.23 + max(0, proximity - 1.15) * .53);
      root.visible = clip > .01 && fade > .001;
      root.scale.setScalar(fade * clip);
      if (!a.fleet) root.rotateZ(sin(a.age * 3.9) * .049);
      for (const w of car.actor.wheels) w.rotation.x = car.d / .336
    }
  }
  return {
    clear,
    render,
    tick,
    launch,
    reserved,
    close: () => !!slot(s.d, 68) || !!s.missionBusy || !!s.duel || duel.close()
  }
}

;
