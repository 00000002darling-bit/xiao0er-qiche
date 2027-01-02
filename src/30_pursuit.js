// src/pursuit.js

// 叫龙出逃。碰撞声、路边目击、路口横穿后的转身追击，共用一只追兵。
// 所有阶段按游戏时间推进。只在选定车道内结算一次，摄像机、震动和帧率均不参与命中。
function makePursuit({
  s,
  obs,
  events,
  react,
  reward,
  hit,
  seed,
  view,
  race
}) {
  const random = rng((seed ^ 0x73e29125) >>> 0);
  const stage = view.scene ? (view.hunter || (view.hunter = makeHunterStage(view))) : null;
  let nextAt = s.cityRun ? 2.8 + random() * 1.7 : 12.6 + random() * 4.52,
    delay = 0,
    heard = null,
    lastAt = -500;
  let lastLap = -1,
    firstCity = false,
    lateCity = false;
  const cityX = () => mod(s.d - courseOrigin * TILE, TILE * Tune.tilesInLoop);
  const escapeGap = 21.5;
  const quiet = () => s.missionBusy || s.errand || s.duel || s.fork ||
    typeof forkReserved === 'function' && (forkReserved(s, s.d) || forkReserved(s, s.d + 83)) ||
    typeof questReserved === 'function' && (questReserved(s, s.d) || questReserved(s, s.d + 65));

  function clear() {
    s.hunt = null;
    heard = null;
    stage?.show(null, s)
  }

  function see(cause, side, mark = 0) {
    const onRoad = false,
      out = cause === 'cross',
      gap = out ? 18.1 : 17.2;
    const a = s.hunt = {
      cause,
      side,
      mode: onRoad ? 'watch' : 'chase',
      age: 0,
      clock: 0,
      phase: 0,
      mark,
      lockX: 0,
      aim: 0,
      d: onRoad ? s.d + mark : s.d - gap,
      x: onRoad ? side * 4.925 : out ? side * 7.91 : side * 3.4,
      gap: onRoad ? -mark : gap,
      speed: 0,
      swing: side,
      heat: 0,
      strike: 0,
      action: 0,
      lit: 0,
      count: 0,
      gate: 0,
      miss: 0,
      breathe: 0,
      warning: 0,
      taunt: 0,
      stumble: 0,
      rear: !onRoad,
      safe: 0,
      far: escapeGap,
      stomp: 0,
      boosted: 0,
      exit: '',
      wind: (s.cityRun ? 1.48 - min(6, s.drive.level) * .088 : 1.79),
      turn: 0,
      fatigue: 0,
      delay: onRoad ? 1.37 : out ? 1.81 : 2.15,
      started: s.t,
      mask: 0
    };
    heard = null;
    lastAt = s.d;
    firstCity ||= cityX() > 388 && cityX() < 960;
    if (cityX() >= 846) lateCity = true;
    s.pursuits++;
    s.spotted += Number(onRoad);
    s.alarmed += Number(cause === 'noise');
    s.dragons += Number(!out);
    react('shock', true);
    events('notice', a);
    return a
  }

  function finish(a, why) {
    if (!a || a.exit) return;
    a.exit = why;
    a.mode = 'out';
    a.clock = 0;
    a.warning = 0;
    a.strike = 0;
    a.stumble = 0;
    const won = ['sprint', 'dodge', 'rescue', 'lost'].includes(why);
    if (won) {
      s.outpaced++;
      const points = why === 'rescue' ? 160 : why === 'dodge' ? 320 : why === 'sprint' ? 260 : 140;
      reward(points, why === 'rescue' ? '空中脱险' : why === 'dodge' ? '诱敌扑空' : why === 'sprint' ? '甩掉叫龙' : '摆脱追击');
      events('outpaced', a);
      react('proud', true)
    }
    events('huntEnd', {
      why,
      miss: a.miss,
      source: a.cause,
      sec: s.t - a.started
    });
    delay = s.roadTime + (why === 'caught' ? 7.4 : 4.4 - (s.cityRun ? min(2.54, s.drive.growth * .365) : 0)) + random() * 1.46;
    nextAt = delay + (s.cityRun ? max(.45, 4.6 - s.drive.level * .72) + random() * 1.5 : 7 + random() * 6.2);
    heard = null
  }

  function launch() {
    if (s.hunt && !s.hunt.exit) finish(s.hunt, 'rescue');
    clear();
    delay = max(delay, s.roadTime + 2.5)
  }

  function bump(a) {
    if (s.mode !== 'ride' || s.phase !== 'road' || s.life < 1 || !a || a.key === 'hunter') return;
    const now = s.hunt;
    if (now && !now.exit) {
      // 障碍造成的减速会使它赶上来，但打断已开始的扑击。保护期结束后还要再完整预警。
      if (!['watch', 'turn'].includes(now.mode)) {
        now.mode = 'chase';
        now.clock = 0;
        now.delay = 1.65;
        now.warning = 0;
        now.strike = 0;
        now.stumble = 1.47;
        now.heat = 0;
        now.bumped = true;
        events('closing', now)
      }
      return
    }
    if (quiet() || now || s.roadTime < 3.4 || s.roadTime < delay || s.d < s.noSpawn || a.key === 'dragon') return;
    const noisy = ['car', 'bus', 'truck', 'tractor', 'crate', 'block', 'van', 'taxi'].includes(a.key);
    const chance = (s.cityRun ? .64 : .46) + (noisy ? .21 : 0);
    if (random() < chance) {
      heard = {
        at: s.roadTime + 1.08,
        until: s.roadTime + 6.2,
        side: s.x < 0 ? 1 : -1
      };
      events('disturb', a)
    }
  }

  function fromCross(side) {
    if (quiet() || s.mode !== 'ride' || s.phase !== 'road' || s.hunt || s.race || s.life <= 0 || s.d < s.noSpawn || s.roadTime < delay) return;
    if (s.drive.invulnerable || s.stun > 0 || s.flowerGuard > 0) {
      heard = {
        at: s.roadTime + 1.32,
        until: s.roadTime + 4.3,
        side
      };
      return
    }
    see('cross', side)
  }

  function checkSpawn() {
    const urban = s.cityRun,
      x = cityX(),
      lap = Math.floor((s.d - courseOrigin * TILE) / (TILE * Tune.tilesInLoop));
    if (lap !== lastLap) {
      firstCity = lateCity = false;
      lastLap = lap
    }
    if (heard && s.roadTime > heard.until) heard = null;
    if (quiet() || s.crossPriority || s.race || race.close() || s.beast || s.roadTime < delay || s.stun > 0 || s.slip > 0 || s.drive.invulnerable || s.flowerGuard > 0 || s.d < s.noSpawn) return;
    // 已有路口事件优先。被保护、飞过或错过时在同城下一个空档再试。
    if (heard && s.roadTime >= heard.at) {
      see('noise', heard.side);
      return
    }
    if (s.roadTime < nextAt || s.d - lastAt < (urban ? max(112, 168 - s.drive.level * 8) : 272)) return;
    if (x > (urban ? 931 : 764) && x < (urban ? 1184 : 985)) return;
    const side = abs(s.x) > 1.72 ? (s.x < 0 ? 1 : -1) : random() < .5 ? 1 : -1;
    see('tail', side);
    events('snarl', s.hunt)
  }
  // 只有在锁定线以外确实有可达空位时才让叫龙举臂。两侧均被车挡住时继续追而不抢攻。
  function safeSide(a) {
    const speed = max(s.speed, VBASE),
      until = a.wind + 1.365;
    const choices = [-1, 1].map(sign => {
      let best = -Infinity,
        tx = s.x;
      for (const reach of [2.19, 2.72, 3.15, 3.73, 4.32]) {
        const goal = clamp(s.x + sign * reach, -4.30, 4.30),
          travel = abs(goal - s.x);
        if (travel < 1.79) continue;
        let room = 4.57 - abs(goal),
          bad = false;
        for (const o of obs) {
          if (!routeThreat(o)) continue;
          for (let t = .025; t <= until + .37; t += .1) {
            const forward = (speed + .31) * t;
            if (abs(o.d - s.d + o.vs * t - forward) > o.l + 1.96) continue;
            const lane = mix(s.x, goal, clamp((t - .26) / (.15 + travel / Tune.turn)));
            const gap = abs(futureX(o, t) - lane) - o.w - .605;
            if (gap < 0) {
              bad = true;
              break
            }
            if (t > .56 && abs(futureX(o, t) - s.x - sign * 2.31) < o.w + .881 && abs(goal) < 4.23) {
              bad = true;
              break
            }
            room = min(room, gap)
          }
          if (bad) break
        }
        const score = min(room, 1.16) - travel * .42 - abs(goal) * .09;
        if (!bad && score > best) {
          best = score;
          tx = goal
        }
      }
      return {
        sign,
        best,
        tx
      }
    }).sort((a, b) => b.best - a.best);
    return Number.isFinite(choices[0].best) ? choices[0] : null
  }

  function warn(a) {
    const choice = safeSide(a);
    if (!choice || quiet() || race.close()) {
      a.safe = .196;
      return
    }
    a.mode = 'wind';
    a.clock = 0;
    a.lockX = s.x;
    a.aim = choice.sign;
    a.goal = choice.tx;
    a.swing = a.aim;
    a.warning = .001;
    a.startGap = a.gap;
    a.count++;
    a.lockTime = s.t;
    a.chest = 1;
    a.gate = 0;
    events('lock', a);
    events('roar', a);
    react('shock', true)
  }

  function attempt(a) {
    const separation = abs(s.x - a.lockX),
      leaped = s.jump > .87;
    const good = leaped || separation >= 1.48 || a.gap > 5.03;
    a.strike = 1;
    a.warning = 0;
    a.gate = 1;
    events('swipeHit', {
      x: a.lockX,
      d: s.d,
      miss: good,
      sign: a.swing,
      delay: s.t - a.lockTime
    });
    if (!good) {
      const shield = s.shield;
      const took = hit({
        key: 'hunter',
        x: a.lockX,
        d: s.d - 1.32,
        hit: false
      });
      if (took) s.caught++;
      finish(a, took ? 'caught' : shield ? 'blocked' : 'guard');
      return
    }
    a.miss++;
    s.evades++;
    a.mode = 'miss';
    a.clock = 0;
    reward(100, leaped ? '跃过横扫' : a.gap > 5.03 ? '冲出扑击' : '闪避扑击');
    events('evade', a);
    react('smirk', true)
  }

  function lookBack(a, dt) {
    // 目击后，足够空旷时给追兵一次双人近景。视野里不出现未给反应时间的障碍。
    const open = abs(s.vx) < 1.2 && !s.drive.boost && s.jump < .04 && !s.stun && abs(s.x) < 2.51 &&
      !obs.some(o => routeThreat(o) && o.d - s.d >= -1 && o.d - s.d < (max(s.speed, 14.25) - o.vs) * 2.49 + o.l + 1.75);
    if (a.shot != null) {
      if (a.shot > 0) {
        a.shot = max(0, a.shot - dt);
        if (abs(s.vx) > 1.24 || s.drive.boost || s.jump > 0 || a.exit || a.mode === 'wind') a.shot = 0
      }
      return
    }
    if (a.mode === 'chase' && a.clock > .648) {
      a.shot = open ? .82 : 0
    }
  }

  function chaseTick(a, dt) {
    a.age += dt;
    a.clock += dt;
    a.safe = max(0, a.safe - dt);
    a.stumble = max(0, a.stumble - dt);
    a.strike = max(0, a.strike - dt * 2.5);
    a.heat = damp(a.heat, a.mode === 'wind' || a.mode === 'leap' ? 1 : 0, 8, dt);
    const fast = !!s.drive.boost,
      blue = !!s.drive.burn;
    const difficulty = s.drive.growth,
      urban = s.cityRun;
    let speed = urban ? max(21.42 + difficulty * 1.7, s.speed + 3.28 + difficulty * .27) : max(19.12, s.speed + 2.83);
    if (fast) speed = urban ? (blue || a.boosted > 3.25 + difficulty * .25 ? s.speed - 6.82 : s.speed + 2.04 + difficulty * .25) : s.speed - 4.41;
    speed += .43 * sin(a.age * 2.13);
    let goal = s.x,
      lock = false;
    if (a.mode === 'out') {
      speed = max(0, s.speed - 11.36);
      goal = clamp(a.x + dt * a.swing * 2.2, -4.3, 4.3);
      if (a.clock > 1.33) {
        clear();
        return
      }
    } else if (a.mode === 'miss') {
      speed = max(0, s.speed - 10.7);
      goal = a.lockX;
      if (a.clock > .739) {
        if (a.miss >= 2) {
          finish(a, 'dodge');
          return
        }
        a.mode = 'chase';
        a.clock = 0;
        a.delay = 1.37
      }
    } else if (a.mode === 'wind') {
      lock = true;
      goal = a.lockX;
      speed = max(0, s.speed + (a.gap - 7.91) * 2.72);
      a.warning = clamp(a.clock / a.wind);
      if (a.clock >= a.wind) {
        a.mode = 'leap';
        a.clock = 0;
        a.takeOff = a.gap;
        events('lunge', a)
      }
    } else if (a.mode === 'leap') {
      lock = true;
      goal = a.lockX;
      const f = smooth(a.clock / .34);
      a.action = f;
      const target = max(3.61, a.takeOff - 5.28);
      const following = mix(a.takeOff, target, f) + (s.drive.burn > 0 ? 7 : 0) * a.clock;
      speed = s.speed + (a.gap - following) / dt;
      if (a.clock >= .34) {
        a.gap = following;
        a.d = s.d - a.gap;
        attempt(a);
        return
      }
    } else {
      a.action = 0;
      if (a.clock < .62) {
        const startSpeed = s.speed;
        speed = mix(startSpeed, speed, smooth(a.clock / .62))
      }
      if (a.stumble > 0) speed += 2.48;
      a.boosted = max(0, a.boosted + (fast ? dt : blue ? .37 * dt : -.69 * dt));
      if (a.clock > a.delay && a.safe <= 0 && !a.stumble && a.gap <= 12.8 && (!fast || urban && !blue) && !s.stun && !s.drive.invulnerable && !s.flowerGuard) warn(a)
    }
    const old = a.gap;
    let gap = old + (s.speed - speed) * dt;
    if (!lock && a.mode === 'chase') gap = max(7.62, gap);
    a.gap = gap;
    a.d = s.d - a.gap;
    a.speed = s.speed - (gap - old) / dt;
    const dx = goal - a.x;
    a.x += clamp(dx * (lock ? 9.2 : 3.9), -6.4, 6.4) * dt;
    a.phase += dt * clamp(4.8 + .301 * a.speed, 3.2, 12.6);
    const stomp = Math.floor((a.phase + .38) / PI);
    if (a.stomp !== stomp && a.mode !== 'out') {
      a.stomp = stomp;
      events('stomp', a)
    }
    if (!a.exit) {
      if (a.mode === 'chase' && a.age > 5 && race.close()) {
        finish(a, 'lost');
        return
      }
      if ((a.gap >= escapeGap || a.boosted >= (urban ? 5.55 + difficulty * .31 : 3.45)) && !lock) {
        finish(a, 'sprint');
        return
      }
      if (a.age > 18.9 && a.mode === 'chase') {
        finish(a, 'lost');
        return
      }
    }
  }

  function tick(dt) {
    if (s.mode !== 'ride' || s.phase !== 'road') return;
    if (!s.hunt) checkSpawn();
    else if (!s.hunt.exit && quiet() && s.hunt.mode === 'chase') finish(s.hunt, 'lost');
    if (s.hunt) {
      chaseTick(s.hunt, dt);
      if (s.hunt) lookBack(s.hunt, dt)
    }
  }
  return {
    tick,
    bump,
    fromCross,
    launch,
    clear,
    render: () => stage?.show(s.hunt || s.race, s)
  }
}


// 路面警示沿原有道路弯曲，宽度与命中判定一致。虚线沿扑击方向走，玩家离开以后保留原锁定线。
function paintPursuit(s, ctx, w, h, view) {
  const a = s.hunt;
  if (!a || s.phase !== 'road' || a.shot > 0 && saveData.cameo !== false) return;
  const danger = a.mode === 'wind' || a.mode === 'leap',
    charge = danger ? (a.mode === 'wind' ? a.warning : 1) : 0;
  const threatened = abs(s.x - a.lockX) < 1.48 && s.jump < .87;
  const blink = .5 + .5 * sin(s.t * 12.1),
    u = min(w, h),
    strike = a.strike;
  const left = a.lockX - 1.48,
    right = a.lockX + 1.48;
  const tmp = V(),
    point = (x, z, y = .05) => {
      const p = roadPoint(s.d + z, x, y, tmp).project(view.camera);
      return [(p.x + 1) * w * .5, (1 - p.y) * h * .5]
    };
  ctx.save();
  if (a.rear && !a.exit) {
    const red = danger && threatened,
      alpha = (red ? .173 + .115 * charge + .054 * blink : .089 * clamp(1.5 - a.gap / 12));
    if (alpha > .005)
      for (let sign of [-1, 1]) {
        const start = sign < 0 ? 0 : w,
          color = red ? '242,35,70' : '18,229,255';
        let g = ctx.createLinearGradient(start, 0, start - sign * u * .11, 0);
        g.addColorStop(0, `rgba(${color},${alpha})`);
        g.addColorStop(1, `rgba(${color},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(start, 0, -sign * u * .114, h)
      }
  }
  if (danger || strike > .004) {
    const warm = danger && threatened,
      area = warm ? '255,57,74' : '255,109,45';
    const tint = warm ? '#fff4b5' : '#ffe2ac',
      stick = warm ? '#ff3c46' : '#ff963a';
    const clip = (x) => clamp(x, -5.09, 5.09);
    const start = -4.74,
      end = 6.71;
    ctx.globalAlpha = danger ? 1 : clamp(strike * 1.4);
    ctx.beginPath();
    for (let j = 0; j <= 14; j++) {
      const p = point(clip(left), mix(start, end, j / 14));
      ctx[j ? 'lineTo' : 'moveTo'](...p)
    }
    for (let j = 14; j >= 0; j--) ctx.lineTo(...point(clip(right), mix(start, end, j / 14)));
    ctx.closePath();
    // 在车身和真实轮胎周围避空，防止半透明警告糊住角色。
    const mask = (x, z, y, R) => {
      const p = point(x, z, y),
        q = point(x + R, z, y),
        r = abs(p[0] - q[0]);
      return [p[0], p[1], r]
    };
    const bike = mask(s.x, 0, 1.41 + s.jump, 1.035);
    const g = ctx.createRadialGradient(bike[0], bike[1], bike[2] * .52, bike[0], bike[1], max(bike[2] * 2.22, bike[2] * .6 + .1));
    g.addColorStop(0, `rgba(${area},0)`);
    g.addColorStop(.37, `rgba(${area},.029)`);
    g.addColorStop(.9, `rgba(${area},${warm?.29+.16*charge:.165})`);
    ctx.fillStyle = g;
    ctx.fill();
    for (const e of [clip(left), clip(right)]) {
      ctx.beginPath();
      for (let j = 0; j <= 20; j++) {
        const v = mix(start, end, j / 20),
          p = point(e, v),
          near = abs(e - s.x) < .867 && v > -1.84 && v < 6.4;
        ctx[j && !near ? 'lineTo' : 'moveTo'](...p)
      }
      ctx.lineWidth = max(2, u * .012);
      ctx.lineJoin = 'round';
      ctx.strokeStyle = stick;
      ctx.stroke();
      ctx.lineWidth = max(1, u * .0046);
      ctx.strokeStyle = tint;
      ctx.stroke();
    }
    // 爪影按锁定车道投影到路面，爪尖先浮现，随后掌心逼近车轮。
    const progress = smooth(charge);
    if (danger) {
      ctx.save();
      ctx.globalAlpha = .34 + .32 * progress;
      const base = -4.1 + progress * 3.27;
      const shadow = coords => {
        ctx.beginPath();
        coords.forEach(([x, z], i) => ctx[i ? 'lineTo' : 'moveTo'](...point(clip(a.lockX + x), base + z, .062)));
        ctx.closePath();
        ctx.fill()
      };
      ctx.fillStyle = '#1c142d';
      shadow([
        [-1.23, -1.81],
        [-1.19, -.07],
        [-.92, .41],
        [-.44, .66],
        [.51, .66],
        [.99, .39],
        [1.21, -.111],
        [1.03, -1.73]
      ]);
      for (let j = -1; j <= 1; j++) {
        const x = j * .772,
          l = j === 0 ? 1.94 : 1.54;
        shadow([
          [x - .311, .19],
          [x - .276, .85],
          [x - .207, 1.1],
          [x + .059, l],
          [x + .248, 1.12],
          [x + .312, .623],
          [x + .307, .215]
        ])
      }
      ctx.restore()
    }
    if (strike > .02) {
      const focus = point(a.lockX, -1.37, .32);
      ctx.save();
      ctx.translate(...focus);
      ctx.globalAlpha = strike;
      ctx.rotate(-.19 * a.swing);
      for (let j = 0; j < 11; j++) {
        const k = TAU * j / 11,
          offset = u * (.065 + .19 * (1 - strike)),
          length = u * (.14 + .044 * cos(j * 11));
        ctx.beginPath();
        ctx.moveTo(offset * cos(k), offset * .37 * sin(k));
        ctx.lineTo((offset + length) * cos(k), (offset + length) * .37 * sin(k));
        ctx.lineWidth = 2 + j % 4;
        ctx.strokeStyle = j % 2 ? '#e7ffff' : '#51e7ff';
        ctx.stroke()
      }
      ctx.restore()
    }
  }
  ctx.restore()
}

;
