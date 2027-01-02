// src/encounters.js

function extraActor(key) {
  if (key === 'coin') return roadCoin();
  if (key === 'steak') return honeySteak();
  if (!['cone', 'battery', 'petal', 'van'].includes(key)) return null;
  const root = group(null, key),
    model = group(root, 'Model');
  if (key === 'cone') {
    softBox(model, 0, .054, 0, .82, .117, .82, .05, '#663f4d', 'silk', true, 12);
    for (let j = 0; j < 4; j++) {
      let v = .29 - .06 * j;
      shell(model, [
        [.109 + j * .183, v],
        [.291 + j * .183, v - .06]
      ], j % 2 ? '#ffede0' : '#f56838', 'silk', true, 12, 1)
    }
  } else if (key === 'petal') {
    for (let j = 0; j < 5; j++) {
      let o = group(model);
      o.rotation.z = j * TAU / 5;
      orb(o, 0, .25, 0, .144, .197, .112, '#ff88ae', 'paint', true)
    }
    orb(model, 0, 0, .066, .178, .178, .132, '#ffce5c', 'paint', true);
    ring(model, 0, 0, 0, .507, .036, '#fff9dc', 'unlit');
  } else if (key === 'battery') {
    softBox(model, 0, 0, 0, .654, .908, .353, .09, '#4b4564', 'silk', true);
    softBox(model, 0, .47, 0, .332, .174, .232, .064, '#ffefa9', 'chrome', true);
    softBox(model, 0, 0, 0, .568, .781, .368, .08, '#54d9ba', 'paint');
    patch(model, [
      [-.057, .291, .191],
      [.174, .291, .191],
      [.047, .073, .191],
      [.205, .073, .191],
      [-.073, -.312, .191],
      [-.021, -.059, .191],
      [-.194, -.059, .191]
    ], '#fff291', 'unlit', true)
  } else {
    let car = autoModel('car', '#ec824a');
    for (const o of [...car.root.children]) root.add(o);
    softBox(model, 0, 1.37, -.53, 1.897, 1.494, 2.733, .14, '#fff2d2', 'silk', true);
    softBox(model, 0, 1.434, -.56, 1.919, .732, 2.775, .126, '#425974');
    softBox(model, 0, .857, -.586, 1.954, .186, 2.658, .049, '#ef784a');
    for (let s of [-1, 1])
      for (let z of [-1.78, -.54, .694]) box(model, s * .944, 1.449, z, .055, .871, .118, '#fff0d0');
  }
  pack(model);
  return {
    root
  }
}


function roadStage(scene) {
  const beast = crossingBeast(),
    start = group(scene, 'Impact site'),
    bales = [],
    glow = group(start, 'Cyan cracks'),
    guide = group(start, 'Charge arrows');
  start.visible = false;
  start.add(beast.root);
  for (let i = 0; i < 4; i++) {
    const q = hayBale();
    start.add(q);
    bales.push(q)
  }
  const r = rng(98325);
  for (let j = 0; j < 4; j++) {
    const q = group(glow),
      z = j < 2 ? 1.96 : -1.96;
    let x0 = -5.4,
      prev = z;
    for (let i = 0; i < 20; i++) {
      const x = x0 + .546,
        z2 = z + (r() - .5) * .455;
      rod(q, [x0, .083, prev], [x, .085, z2], j % 2 ? .039 : .011, j % 2 ? '#14d4f4' : '#eaffff', 'unlit', false, 5);
      if (i % 3 === 0) rod(q, [x, .077, z2], [x + .342, .083, z2 + Math.sign(z) * .64], .02, '#5edced', 'unlit', false, 6, .002);
      prev = z2;
      x0 = x
    }
  }
  pack(glow);
  for (let j = 0; j < 7; j++) {
    const x = (j - 3) * 1.545;
    for (const side of [-1, 1]) rod(guide, [x - .382, .084, .637 * side], [x + .307, .084, 0], .073, '#b4feff', 'unlit', false, 7)
  }
  for (const z of [-2.16, 2.16]) box(guide, 0, .101, z, 10.39, .031, .062, '#baffff', 'unlit');
  pack(guide);
  const stripe = new T.Mesh(new T.PlaneGeometry(9.99, 4.26), new T.MeshBasicMaterial({
    color: 0x20d6ff,
    transparent: true,
    depthWrite: false,
    opacity: .24
  }));
  stripe.rotation.x = -PI / 2;
  stripe.position.y = .064;
  start.add(stripe);

  function draw(a) {
    start.visible = !!a;
    if (!a) return;
    placeOnRoad(start, a.d, 0, .03);
    let t = a.age,
      dir = a.dir,
      b = beast.root;
    glow.visible = a.till < 83 && !a.rushed;
    stripe.visible = a.locked && !a.rushed;
    stripe.material.opacity = .257 + .093 * sin(t * 9);
    guide.visible = false;
    guide.scale.x = dir;
    let wind = a.cue,
      charge = a.run,
      halt = smooth((charge - .616) / .34);
    b.position.set(a.x, 0, .1 + .147 * sin(t * .91));
    b.rotation.y = mix(dir * .447, dir * 1.315, smooth((wind - .3) * 1.5)) + .327 * dir * halt;
    b.rotation.z = -dir * .082 * halt;
    beast.pose(a.running * 16, charge > 0 ? 1 - halt : .245 * wind, halt, sin(t * 6));
    for (let [j, q] of bales.entries()) {
      const p = clamp((charge - .69) * 2.32);
      q.position.set(dir * (8.53 + .826 * (j % 2) + p * (.65 + j * .49)), (j === 3 ? 1.44 : 0) + sin(p * PI) * (.674 + j * .325), j === 3 ? 0 : (j - 1) * 1.45 + sin(j * 11) * p * .896);
      q.rotation.set(p * 4 + j * .551, .673 + j * .59, p * (j - 1.48))
    }
  }
  return {
    draw,
    root: start
  }
}


// 路口事件占用独立的里程区间。x 向右为正，d 为道路里程。
function roadEvents({
  s,
  obs,
  view,
  make,
  remove,
  hit,
  events,
  react,
  reward,
  seed,
  bank
}) {
  const duel = streetDuel({
    s,
    obs,
    view,
    make,
    remove,
    events,
    react,
    reward,
    hit,
    seed,
    bank
  });
  const jobs = roadQuests({
    s,
    seed,
    events,
    bank,
    duel,
    react,
    reward,
    view
  });
  const guards = nightThreats({
    s,
    view,
    hit,
    events,
    obs
  });
  const race = overtakeEvent({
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
  });
  const pursuit = makePursuit({
    s,
    obs,
    view,
    events,
    react,
    reward,
    hit,
    seed,
    race
  });
  const round = Tune.tilesInLoop * TILE,
    dragonPoint = (s.cityRun ? 47.5 : 38.5) * TILE;
  let lastBeast = -1;
  s.crossPriority = false;
  const stage = view.scene ? (view.crossing || (view.crossing = roadStage(view.scene))) : null;
  const origin = () => courseOrigin * TILE;
  const section = d => mod(d - origin(), round);

  function reserved(d) {
    let u = section(d);
    return race.reserved(d) || (s.region !== 'farm' && !s.missionBusy && u > dragonPoint - 68 && u < dragonPoint + 39 && (!s.duel && (!s.hunt || !!s.hunt.exit || s.hunt.age > 14)))
  }

  function near(t) {
    return obs.some(a => routeThreat(a) && a.d > s.d - a.l && a.d < s.d + t + 4 && a.d + 3.4 * a.vs > s.d - 2)
  }

  function clear() {
    jobs.clear();
    guards.clear();
    duel.clear();
    race.clear();
    pursuit.clear();
    s.beast = s.chase = s.warning = null;
    worldSignals.pulse = 0;
    stage?.draw(null)
  }

  function airStart() {
    race.launch();
    pursuit.launch();
    if (s.beast) {

      s.beast.pass = true;
      s.warning = null
    }
  }

  function dragon(d, l) {
    const side = ((seed + Math.imul(l, 753)) & 1) ? 1 : -1;
    const a = s.beast = {
      x: side * 8.12,
      side,
      dir: -side,
      d,
      till: d - s.d,
      age: 0,
      cue: 0,
      run: 0,
      running: 0,
      locked: false,
      rushed: false,
      pass: false,
      props: [],
      hazard: {
        key: 'dragon',
        hit: false
      }
    };
    for (const [i, px] of [-2.71, -.88, 1.92, 3.73].entries()) {
      let item = make(i % 2 ? 'cone' : 'crate', d + (i % 2 ? 1.05 : -.95), px, 0, 0, true);
      item.debris = true;
      a.props.push(item)
    }
    s.dragons++;
    worldSignals.d = d;
    events('rumble');
    s.warning = '注意路口  ·  叫龙出没'
  }

  function moveBeast(dt) {
    const a = s.beast,
      left = a.till = a.d - s.d;
    a.age += dt;
    if (!a.locked && left <= 78) {
      a.locked = true;
      a.at = s.t;
      a.lockDistance = left;
      if (!a.pass) events('roar');
      if (!a.pass) {
        react('shock', true);
        s.warning = '叫龙横穿！'
      }
    }
    const blink = a.age * .82;
    worldSignals.pulse = .063 * sin(21 * a.age) * (1 - smooth(blink)) + .027 * sin(30 * a.running) * a.cue * (1 - smooth(a.run));
    const feint = a.age < .96 ? sin(PI * a.age / .96) ** 2 : 0;
    a.cue = clamp((82 - left) / 18);
    a.x = a.side * (8.12 - a.cue * 2.242 - .86 * feint);
    if (a.locked) {
      const ready = s.t - a.at >= min(1.72, (a.lockDistance - 15) / max(1, s.drive.roadMax / 3.6));
      if (ready && left <= 14.2) {
        a.running += dt;
        // 交叉点后由惯性滑入草堆。锁定方向不会因为玩家换道而重选。
        a.run = clamp((14.2 - left) / 29.8);
        const motion = a.run < .61 ? 1.285 * a.run : .784 + (1 - .784) * (1 - (1 - (a.run - .61) / .39) ** 2);
        a.x = a.side * mix(5.878, -8.36, motion);
        for (const b of a.props) {
          if (b.sent === undefined && a.dir * (a.x - b.x) > -1.93) {
            b.sent = 0;
            b.deflected = true;
            b.direction = a.dir;
            events('scatter', b)
          }
        }
        if (abs(left) < 2.84 && !a.pass && !a.hazard.hit && abs(a.x - s.x) < 2.27) {
          a.impactDelay = s.t - a.at;
          hit(a.hazard);
          s.warning = null
        }
        if (left < -2.9 && !a.rushed) {
          a.rushed = true;
          s.warning = null;
          if (!a.hazard.hit && !a.pass && s.phase === 'road') {
            react('proud', true);
            s.dodged++;
            reward(220, '绕过叫龙');
            events('pass')
          }
        }
        if (a.run > .738 && !a.bonk) {
          a.bonk = true;
          events('hay', a)
        }
      }
    }
    if (left < -18) {
      stage?.draw(null);
      s.beast = null;
      s.warning = null;
      worldSignals.pulse = 0;
      if (!a.pass) pursuit.fromCross(a.dir)
    }
  }

  function tick(dt) {
    const x = section(s.d),
      l = Math.floor((s.d - origin()) / round);
    // 连续错过路口后，为下一次横穿留出时间。已经开始的追击与比赛照常跑完。
    s.crossPriority = s.cityRun && !s.missionBusy && s.region !== 'farm' && l >= 2 && l - lastBeast >= 3 && x > dragonPoint - 450 && x < dragonPoint + 22;
    jobs.tick(dt);
    duel.tick(dt);
    race.tick(dt);
    guards.tick(dt);
    if (s.mode === 'end') return;
    if (s.phase === 'road' && s.d > s.noSpawn && s.roadTime > 4.5 && !s.missionBusy && !s.fork && (!s.cityRun || s.region !== 'farm') && !s.duel && !s.race && !s.beast && !s.hunt && s.mode === 'ride') {
      if (lastBeast !== l && x >= dragonPoint - 81 && x < dragonPoint - 58 && !near(25) && !obs.some(o => routeThreat(o) && abs(o.d - (l * round + origin() + dragonPoint)) < 35)) {
        lastBeast = l;
        dragon(l * round + origin() + dragonPoint, l)
      }
    }

    if (s.beast) moveBeast(dt);
    pursuit.tick(dt)
  }

  function render() {
    jobs.render();
    guards.render();
    duel.render();
    race.render();
    stage?.draw(s.beast);
    pursuit.render()
  }
  return {
    clear,
    tick,
    render,
    airStart,
    bump: pursuit.bump,
    reserved,
    busy: () => !!(s.race || s.beast && !s.beast.pass && !s.beast.rushed)
  }
}


;
