// src/rival.js

// 真人玩家与外卖车共用障碍、行驶距离和终点线。对手独立规划路线，不随玩家分数改变位置。
function streetDuel({
  s,
  obs,
  make,
  remove,
  events,
  react,
  reward,
  hit,
  seed,
  bank,
  view
}) {
  const rng2 = rng((seed ^ 0x3db50fc9) >>> 0),
    len = 400;
  const finish = view.scene ? (view.finishGate || (view.finishGate = makeRaceFlag(view.scene))) : null;

  function clear() {
    if (s.duel) remove(s.duel.rider);
    s.duel = null;
    s.missionBusy = !!s.errand;
    if (finish) finish.visible = false
  }

  function close() {
    return !!s.duel
  }
  // 只接受委托调度。roadQuests 已占用本局的任务名额，不能在这里重复抽取。
  function start() {
    if (!s.cityRun || s.mode !== 'ride' || s.duel || s.errand || s.race || s.beast || s.hunt || s.phase !== 'road' || s.region === 'farm' || s.fork) return false;
    s.missionBusy = true;
    const opponent = make('ebike', s.d - 10, 4.03, 0, 0, true);
    opponent.manual = true;
    opponent.runner = true;
    opponent.angle = PI;
    s.duelStarts++;
    const a = s.duel = {
      rider: opponent,
      age: 0,
      phase: 'meet',
      clock: 0,
      elapsed: 0,
      brake: 0,
      win: null,
      rem: len,
      lead: 0,
      span: len,
      intro: 4.95,
      boost: 0,
      boostAt: 1.6 + rng2() * .86,
      skill: .909 + rng2() * .077,
      look: 0,
      tx: 3.3,
      v: 0,
      path: 0,
      finish: 0,
      lag: 0,
      stuck: 0,
      pilotHits: 0,
      lastThink: 0,
      passes: 0,
      taunt: Math.floor(rng2() * 3),
      actorTime: 0
    };
    events('banter', a);
    react('what', true);
    return true
  }

  function settle(a, win) {
    if (a.phase !== 'run') return;
    a.phase = 'done';
    a.win = win;
    a.clock = 0;
    if (win) {
      s.wins++;
      reward(450, '战胜小黄');
      bank('race');
      react('proud', true)
    } else {
      s.losses++;
      react('what', true)
    }
    events(win ? 'duelWon' : 'duelLost', a);
  }

  function pilot(a, dt) {
    const b = a.rider;
    a.elapsed += dt;
    a.brake = max(0, a.brake - dt);
    a.boost = max(0, a.boost - dt);
    // 只跟随赛道等级升速。保留至少一半的引擎改造收益和完整氮气优势。
    const pace = (s.drive.sprint - 2 * s.drive.engine) / 3.6;
    if (a.elapsed > a.boostAt) {
      a.boost = 1.1 + rng2() * 1.07;
      a.boostAt = a.elapsed + 3.36 + rng2() * 2.6
    }
    let targetSpeed = pace * (a.skill + .028 * sin(a.elapsed * 1.83) + .014 * sin(a.elapsed * 4.16)) + (a.boost ? 5.8 + s.drive.speedGain * 1.1 : 0);
    if (a.brake > 0) targetSpeed *= .54;
    const near = obs.filter(o => routeThreat(o) && o.d - b.d > -o.l - .78 && o.d - b.d < 75 && o.id !== a.hitId)
      .sort((u, v) => (u.d - b.d) / (b.vs - u.vs) - (v.d - b.d) / (b.vs - v.vs));
    if ((a.look -= dt) <= 0) {
      a.look = .082 + rng2() * .067;
      let first = near[0],
        at = first ? (first.d - b.d) / max(1, b.vs - first.vs) : 99;
      let want = b.x;
      if (at < 1.21) {
        const feasible = [0, -3.18, 3.18, -4.05, 4.05, -1.69, 1.69];
        let best = Infinity;
        for (let lane of feasible) {
          let penalty = abs(lane - b.x) * .43 + abs(lane) * .09;
          for (let o of near) {
            const t = (o.d - b.d) / max(1, b.vs - o.vs);
            if (t > 1.9) continue;
            const space = abs(futureX(o, max(t, 0)) - lane) - o.w - .38;
            if (space < .13) penalty += t < at + .32 ? 30 : 3.4 / max(.35, t);
            else if (space < .43) penalty += .53
          }
          if (abs(b.d - s.d) < 5 && abs(s.x - lane) < .98) penalty += 1.83;
          if (penalty < best) {
            want = lane;
            best = penalty
          }
        }
        if (at < .98 && rng2() < .027) {
          a.look += .14;
          want = b.x
        }
      } else if (abs(b.d - s.d) < 5 && abs(b.x - s.x) < 1.22) want = s.x > 1.1 ? 0 : s.x < -.9 ? 0 : 3.18;
      else if (abs(b.x) > 3.83) want = Math.sign(b.x) * 3.18;
      a.tx = want
    }
    const turn = 9.36 + 3.5 * s.drive.speedGain;
    a.v = damp(a.v, clamp((a.tx - b.x) * 8.9, -turn, turn), 18, dt);
    b.x = clamp(b.x + a.v * dt, -4.34, 4.34);
    b.vs = damp(b.vs, targetSpeed, targetSpeed > b.vs ? 2.42 : 4.8, dt);
    for (const o of near) {
      if (abs(o.d - b.d) < o.l + .58 && abs(o.x - b.x) < o.w + .282 && a.brake === 0) {
        a.pilotHits++;
        a.hitId = o.id;
        a.brake = .49;
        b.vs *= .67;
        a.tx = o.open ?? (o.x > 0 ? -2.4 : 2.4);
        if (abs(b.d - s.d) < 18) events('rivalBrake');
        break
      }
    }
    const before = b.d;
    b.d += b.vs * dt;
    a.lead = s.d - b.d;
    a.rem = max(0, a.finish - s.d);
    if (s.d >= a.finish || b.d >= a.finish) {
      const playerTime = (s.d - a.finish) / max(.001, s.speed),
        hisTime = (b.d - a.finish) / max(.001, (b.d - before) / dt);
      settle(a, playerTime >= hisTime)
    }
  }

  function tick(dt) {
    if (!s.cityRun || s.mode !== 'ride') return;
    if (!s.duel) return;
    const a = s.duel,
      b = a.rider;
    a.age += dt;
    a.clock += dt;
    b.age += dt;
    if (a.phase === 'meet') {
      const x = clamp(s.x + 2.04, -2.5, 4.57);
      if (!a.swap) b.x = damp(b.x, x, 6.4, dt);
      b.d = s.d - 10 + smooth(a.age / 1.03) * 10 + 1.44 * smooth((a.age - .65) / .65) * (1 - smooth((a.age - 3.85) / 1.1));
      b.vs = s.speed;
      if (s.x > 3.3) b.d += smooth((s.x - 3.3) / .47) * smooth(a.age / .99) * 2.28 * (1 - smooth((a.age - 3.81) / 1.14));
      if (a.age > 2.52 && s.x > 3.3 && b.x > 2.5) {
        a.swap = true
      }
      if (a.swap) b.x = damp(b.x, clamp(s.x - 2.35, -4.34, 1.86), 6.5, dt);
      const c = Math.ceil((a.intro - a.age) / .8);
      if (c > 0 && c <= 3 && a.prev !== c) {
        events('duelCount', c);
        a.prev = c
      }
      if (a.clock >= a.intro) {
        a.phase = 'run';
        a.clock = 0;
        a.finish = s.d + len;
        b.d = s.d;
        b.vs = s.drive.sprint / 3.6 * .96;
        a.tx = abs(b.x - s.x) < 1.7 ? 0 : b.x;
        events('goRace', a)
      }
    } else if (a.phase === 'run') pilot(a, dt);
    else {
      b.vs = damp(b.vs, a.win ? max(4, s.speed - 9) : s.speed + 8, 3.5, dt);
      b.d += b.vs * dt;
      if (a.clock > 2.65) clear()
    }
  }

  function render() {
    const a = s.duel;
    if (!a || !a.rider.actor) return;
    const b = a.rider,
      root = b.actor.root,
      z = b.d - s.d;
    const offset = abs(b.x - s.x),
      fade = clamp((z + 6.61) / 2.47) * clamp((123 - z) / 17) * (a.phase === 'done' ? clamp((2.65 - a.clock) / .52) : 1);
    // 并排时保留实际坐标，只将遮挡主角或贴近车身的对手淡出。
    let hide = offset < 1.02 && abs(z) < 2.09 || z < -1.03 && abs(b.x - s.camX) < .92;
    if (a.phase === 'meet' || a.brake) hide ||= obs.some(o => routeThreat(o) && abs(o.d - b.d) < o.l + .72 && abs(o.x - b.x) < o.w + .34);
    root.visible = fade > .01 && !hide;
    if (root.visible) {
      root.scale.setScalar(fade);
      placeOnRoad(root, b.d, b.x, .024 + .008 * sin(a.age * 13), PI - a.v * .018);
      root.rotateZ(-a.v * .023 + sin(a.age * 4.85) * .032);
      for (const w of b.actor.wheels) w.rotation.x = b.d / .335
    }
    if (finish) {
      finish.visible = a.phase !== 'meet' && a.finish - s.d < 97 && a.finish - s.d > -1.25;
      if (finish.visible) placeOnRoad(finish, a.finish, 0, .046)
    }
  }
  return {
    start,
    clear,
    render,
    tick,
    close
  }
}

function makeRaceFlag(parent) {
  const g = group(parent, 'Sprint finish');
  g.visible = false;
  for (let j = 0; j < 20; j++)
    for (let i = 0; i < 2; i++)
      box(g, (j - 9.5) * .52, .024, i * .52 - .26, .519, .012, .52, (i + j) % 2 ? '#fff3d4' : '#35253e', 'silk');
  for (let d of [-1, 1]) {
    rod(g, [5.05 * d, 0, 0], [5.05 * d, 5.82, 0], .078, '#704445');
    for (let k = 0; k < 8; k++) box(g, d * 5.05, .53 + k * .657, 0, .201, .322, .201, k % 2 ? '#fff1d7' : '#ff9935');
    softBox(g, d * 4.76, 5.16, 0, 1.29, 1.32, .23, .11, '#ffbb30', 'silk', true)
  }
  pack(g);
  decal(g, 0, 5.16, .01, 10.09, 1.06, (c, w, h) => {
    c.fillStyle = '#ffbf37';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#382337';
    c.font = '1000 83px Arial';
    c.textAlign = 'center';
    c.fillText('F I N I S H', w / 2, 94);
    for (let j of [0, 1])
      for (let k = 0; k < 8; k++)
        for (let i = 0; i < 3; i++)
          if ((i + k) % 2) c.fillRect((j ? w - 336 : 0) + k * 42, i * 43, 42, 43)
  }, 1200, 128);
  return g
}

;
