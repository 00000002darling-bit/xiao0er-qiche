// src/traffic.js

function makeTraffic({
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
  const rarity = rng((seed ^ 0x553a6d1b) >>> 0);
  const newCoinInterval = () => 2025 + Math.floor(rare() * 913);
  let previousCoin = 0;

  function rare() {
    return rarity()
  }
  s.tokenAt = s.cityRun ? newCoinInterval() : Infinity;
  const random = rng(seed),
    choose = arr => arr[Math.floor(random() * arr.length)];
  let cursor = 0,
    num = 0,
    until = 0,
    check = 0,
    ai = 0,
    lastV = 0,
    first = true,
    foodTimer = 0,
    prevGap = 0,
    chain = 0,
    gate = 0;
  const isFarm = d => s.cityRun ? s.region === 'farm' : zoneAt(Math.floor(d / TILE)) === 'farm';
  const reserved = d => (typeof forkReserved === 'function' && forkReserved(s, d)) ||
    (typeof questReserved === 'function' && questReserved(s, d));
  const occupied = d => reserved(d) || encounters?.reserved(d);
  const patterns = [
    [1, 0, -1, 0],
    [0, 1, 0, 1],
    [1, 1, 0, -1],
    [-1, 0, -1, 0],
    [-1, 0, 1, 1],
    [1, 0, 1, 0, -1]
  ];
  let pattern = [],
    hand = 1;

  function newGap() {
    if (!pattern.length) {
      const turn = choose(patterns);
      hand = random() < .5 ? 1 : -1;
      pattern = turn.map(x => x * hand)
    }
    let idx = pattern.shift();
    if (abs(idx - prevGap) > 1) {
      pattern.unshift(idx);
      idx = 0
    }
    if (idx === prevGap && (chain > 0 || s.cityRun && s.drive.level >= 2 && random() < min(.98, .36 + s.drive.level * .12))) idx = idx === 0 ? choose([-1, 1]) : 0;
    chain = idx === prevGap ? chain + 1 : 0;
    return idx
  }
  const encounters = typeof roadEvents === 'function' ? roadEvents({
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
  }) : null;

  function clear() {
    encounters?.clear()
  }

  function valid(a) {
    if (a.vs && [1.6, 3.2, 4.8, 6.4].some(t => occupied(a.d + a.vs * t))) return false;
    for (const b of obs) {
      if (b === a || !routeThreat(b)) continue;
      for (let i = 0; i <= 6; i += .5) {
        if (abs(a.d - b.d + (a.vs - b.vs) * i) < a.l + b.l + 1.37 && abs(futureX(a, i) - futureX(b, i)) < a.w + b.w + .35) return false
      }
    }
    // 同时检验当前车速、无加速巡航和满氮气。低速档取当下最低巡航值。
    for (const speed of [topPace(s), s.cityRun ? max(VBASE, (s.drive.cruise - 15) / 3.6) : VBASE, s.drive.cruise / 3.6, s.drive.sprint / 3.6]) {
      s.roadsChecked++;
      if (!predictRoute(s, obs, speed, s.x).ok) return false
    }
    return true
  }
  // 每组两侧障碍至少留出一条 3 米宽的入口。相邻路口最多移动一车道。
  function spawn() {
    const d = cursor,
      k = Math.floor(d / TILE),
      z = zoneAt(k),
      city = s.cityRun,
      farm = isFarm(d),
      urban = city ? !farm : z === 'city' || z === 'edge';
    const task = !!(s.missionBusy || s.errand || s.duel),
      duel = !!s.duel && !s.errand;
    const fast = s.distance > 470,
      late = s.distance > 1120;
    if (d < s.noSpawn || occupied(d) || reserved(d - 6) || reserved(d + 6)) {
      cursor += 4;
      prevGap = 0;
      pattern = [];
      return
    }
    // 路口后方的地形要在分路完成后才能确定，先保留未生成的部分。
    if (city && d > s.nextFork && s.d < s.nextFork) return false;
    const sign = seed % 2 ? 1 : -1;
    let gap = newGap();
    const crossing = farm && !task && !s.hunt && num >= 3 && num % 6 === 3 && !occupied(d - 27) && !occupied(d + 16);
    if (crossing && !gap) gap = prevGap || choose([-1, 1]);
    const open = gap * 3.18;
    const sockets = [-1, 0, 1].filter(i => i !== gap);
    const batch = [];

    function add(key, x, vs = 0, opt = {}) {
      const a = make(key, d, x, vs);
      Object.assign(a, opt);
      if (!valid(a)) {
        remove(a);
        s.removed++;
        return null
      }
      batch.push(a);
      return a
    }
    const early = num < 3 && !city && !task;
    if (early) {
      const x = [2.51 * sign, 0, -2.52 * sign][num];
      add(['cow', 'crate', 'sheep'][num], x, num === 1 ? 0 : .62)
    } else if (task && (!duel || num % 3 === 0)) {
      add(choose(farm ? ['pig', 'cow', 'sheep', 'crate', 'block'] : ['taxi', 'car', 'bicycle', 'crate', 'ebike']), choose(sockets) * 3.18)
    } else if (farm) {
      if (crossing) {
        // 单独预留横穿道，牛羊走到中央后缓行，左右各有可过的空位。
        const side = random() < .5 ? -1 : 1;
        const a = add(choose(['sheep', 'cow']), side * 6.06, 0, {
          herd: side,
          angle: -side * PI * .5,
          w: 1.29,
          l: .89
        });
        if (!a) add('sheep', 0)
      } else {
        const a = choose(sockets),
          b = sockets.find(x => x !== a);
        const key = choose(city ? ['cow', 'sheep', 'tractor', 'cow', 'pig', 'sheep', 'crate'] : ['cow', 'sheep', 'crate', 'pig', 'banana', 'duck', 'poop', 'block', 'tractor', 'hen']);
        if (!add(key, a * 3.18, 0, {
            angle: key === 'tractor' ? PI : 0
          })) add('block', a * 3.18);
        if (city && (fast || num % 2 === 0) || !city && fast && num % 3 === 2) {
          const second = choose(['block', 'crate', 'sheep', 'pig', 'block']);
          add(second, b * 3.18, 0, {
            solid: city && late && second === 'block'
          })
        }
      }
    } else if (city || urban && num % 4 !== 1 || !urban && fast && num % 3 === 2) {
      const tall = urban ? ['car', 'taxi', 'van', 'car', 'truck', 'car', 'bus'] : ['tractor', 'cow', 'sheep'];
      const low = urban ? ['block', 'crate', 'ebike', 'bicycle', 'cone', 'block'] : ['crate', 'block', 'sheep', 'cone', 'pig'];
      const a = choose(sockets),
        b = sockets.find(i => i !== a);
      let type = city && num < 2 ? ['car', 'taxi'][num] : choose(tall);
      if (num === 0 && city) type = 'taxi';
      if ((type === 'bus' || type === 'truck') && (!late && city || !city && num % 2 === 0)) type = 'van';
      const rush = city && !task && s.drive.level > 0 && num % (s.drive.level > 3 ? 3 : 5) === 1;
      // 避免迎面车在极短时间内叠成一堵横墙，提速时保留双障碍。
      let v = 0;
      if (type !== 'bus' && type !== 'truck' && !task) {
        if (rush && !occupied(d - 25)) v = -min(8, 2.3 + s.drive.level * .84);
        else if (num % 5 === 3 && fast && !occupied(d + 30)) v = 2.25
      }
      // 相向来车不能靠近前一排到来不及滑动。过近时改为同向慢车或静止。
      if (city && v !== 0) {
        for (const pace of [s.drive.cruise / 3.6, s.drive.sprint / 3.6, topPace(s)]) {
          if (v < 0)
            for (const a of obs)
              if (routeThreat(a) && a.row && a.d > s.d && a.open !== open) {
                const leave = (a.d + a.l + .74 - s.d) / (pace - a.vs);
                v = min(0, max(v, pace - (d - s.d - 2.91) / (leave + .43)))
              }
          // 同向车也不能挤进下一排的反应区。
          if (v > 0) v = min(v, max(0, pace - (d + 2.91 - s.d) / ((d + 26 - s.d) / pace - .43)))
        }
        if (abs(v) < .15) v = 0
      }
      const first = add(type, a * 3.18, v, {
        angle: v < 0 ? 0 : PI
      });
      let second = city && fast && random() < (late ? .59 : .38) ? choose(['taxi', 'car', 'van']) : choose(low);
      if (city && num === 0) second = 'block';
      if (v) second = choose(['bicycle', 'ebike', 'car']);
      const two = add(second, b * 3.18, v, {
        angle: v < 0 ? 0 : urban ? PI : 0,
        solid: city && !task && late && second === 'block'
      });
      if (!v && city && two && ['bicycle', 'ebike', 'cone'].includes(second) && b !== 0) add('cone', b * 4.49);
      if (!first && !two) add('block', a * 3.18);
      if (city && s.drive.level >= 2 && batch.length === 1) {
        const x = batch[0].x === a * 3.18 ? b : a;
        add(s.drive.level > 4 ? 'car' : 'block', x * 3.18, 0, {
          angle: PI
        })
      }
    } else if (urban) {
      add(choose(['taxi', 'bicycle', 'ebike', 'car']), choose(sockets) * 3.18, random() < .57 ? 2.57 : -1.7)
    } else {
      let key = choose(z === 'bridge' ? ['block', 'crate', 'sheep', 'cone'] : ['cow', 'sheep', 'crate', 'pig', 'banana', 'duck', 'poop', 'block', 'tractor', 'hen', 'cone']);
      const pos = choose(sockets);
      if (critters.includes(key) && z !== 'bridge' && random() < .19) {
        let side = sign * (num % 2 ? -1 : 1);
        add(key, side * 5.3, 0, {
          crossAt: max(1.12, (d - s.d) / VMAX - 2.47),
          vx: -side * 1.76,
          w: sizes[key][1],
          l: sizes[key][0],
          angle: PI
        })
      } else add(key, pos * 3.15, critters.includes(key) ? .84 : key === 'tractor' ? 1.22 : 0);
      if (!critters.includes(key) && random() < .32) add('cone', sockets.find(i => i !== pos) * 3.14)
    }
    if (batch.length) {
      gate++;
      s.lines++;
      for (const a of batch) {
        a.row = gate;
        a.open = early ? (num === 1 ? -3.18 * sign : 0) : open;
        a.pair = batch.length >= 2
      }
      if (!early && batch.every(a => !a.vs && !a.herd) && num % 5 === 3 && !occupied(d - 4) && abs(s.start + s.tokenAt - d) > 22) {
        const item = make(num % 15 === 3 ? 'battery' : 'petal', d - 3, open);
        item.row = gate
      }
      if (!early && !foodTimer && num >= 5 && num % 10 === 5 && s.life === Tune.lives && batch.every(a => !a.vs && !a.herd) && !obs.some(a => a.item && abs(a.d - d) < 7)) {
        const food = make('steak', d, open);
        food.row = gate;
        foodTimer = s.roadTime + 5
      }
    }
    prevGap = gap;
    const gapMetres = task ? (duel ? 39 - min(8, s.drive.level) * .75 : 44) : max(30.4, 41.5 - min(8, s.drive.level) * 1.46 - (fast ? 2 : 0));
    // 当前车辆的满改喷射极速决定排距，保留至少 0.68 秒的连续反应窗口。
    const desired = city ? gapMetres + random() * 1.9 : early ? 39 : fast ? 35 + random() * 6 : 38 + random() * 6;
    cursor += max(desired, topPace(s) * (task && !duel ? .86 : city ? .68 : .86) + (task && !duel ? 2 : 0))
    num++
  }

  function placeToken() {
    if (!s.cityRun || s.token || s.mode !== 'ride' || s.start + s.tokenAt - s.d > 131) return;
    // 完整的落点区间固定在同一局，上一次金币到本次金币的距离与是否拾取无关。
    const expected = s.start + s.tokenAt,
      limit = s.start + previousCoin + 2990;
    let pick = null,
      least = Infinity;
    for (let i = 0; i < 50; i++) {
      const step = i % 2 ? -Math.ceil(i / 2) * 2 : Math.floor(i / 2) * 2;
      const d = expected + step;
      if (d > limit || d < s.start + previousCoin + 2010 || d > s.d + 145) continue;
      const t = (d - s.d) / max(s.speed, VBASE),
        near = obs.filter(o => routeThreat(o) && abs(o.d + o.vs * t - d) < 25)
        .sort((a, b) => abs(a.d + a.vs * t - d) - abs(b.d + b.vs * t - d))[0];
      const best = near?.open ?? 0;
      for (const x of [best, 0, -3.18, 3.18]) {
        let penalty = abs(step) * .091 + (best === x ? 0 : 3) + (occupied(d) ? 14 : 0);
        for (const o of obs) {
          if (o.item && abs(o.d - d) < 8) penalty += 16;
          if (!routeThreat(o)) continue;
          const dz = abs(o.d + o.vs * t - d),
            dx = abs(futureX(o, t) - x);
          if (dz < o.l + 11 && dx < o.w + 1.08) penalty += 99 + 9 * (o.l + 11 - dz);
          if (abs(o.d - d) < o.l + 9 && abs(o.x - x) < o.w + 1.05) penalty += 18
        }
        if (penalty < least) {
          pick = {
            d,
            x
          };
          least = penalty
        }
      }
      if (least === 0) break
    }
    if (!pick) return;
    const token = make('coin', pick.d, pick.x);
    token.rare = true;
    s.token = token;
    s.coinSeen++;
    events('goldAhead', token);
  }

  function nextToken(a) {
    previousCoin = a.d - s.start;
    s.tokenAt = previousCoin + newCoinInterval();
    s.token = null
  }

  function placeDinner() {
    if (s.phase !== 'road' || s.life >= Tune.lives || s.roadTime < s.healAt || s.roadTime < foodTimer || s.drive.protectedLeft > .86 || s.hunt?.mode === 'wind' || s.hunt?.mode === 'leap' || s.race || s.beast) return;
    if (obs.some(a => a.key === 'steak' && !a.hit && a.d > s.d - 1.5)) return;
    const minD = max(31, s.speed * 1.49),
      gates = obs.filter(o => o.row && !o.item && !o.vs && !o.vx && o.d - s.d > minD && o.d - s.d < 130).sort((a, b) => a.d - b.d);
    for (const o of gates) {
      const t = (o.d - s.d) / max(s.speed, VBASE),
        x = o.open;
      if (occupied(o.d) || o.d < s.noSpawn || t < .49 + abs(x - s.x) / Tune.turn) continue;
      if (obs.some(a => a.item && abs(a.d - o.d) < 7 || routeThreat(a) && abs(a.d + a.vs * t - o.d) < a.l + 2.31 && abs(futureX(a, t) - x) < a.w + 1.12)) continue;
      if (obs.some(a => a.row === o.row && (a.vs || a.vx))) continue;
      const meal = make('steak', o.d, x);
      meal.row = o.row;
      meal.recovery = true;
      foodTimer = s.roadTime + (s.life === 1 ? 5 : 7);
      break
    }
  }

  function airStart() {
    encounters?.airStart();
    ai = 0;
    s.followTarget = s.x;

    const from = s.d + 107;
    prevGap = 0;
    pattern = [];
    for (const a of [...obs])
      if (a.row && !a.manual && !a.fun && a.d >= from && a.d - s.d > 110) remove(a);
    cursor = max(cursor, from)
  }

  function follow(dt) {
    if (s.phase === 'return') s.followTarget = clamp(s.followTarget, -3.6, 3.6);
    else if (s.phase === 'flight' && !obs.some(routeThreat)) s.followTarget = clamp(s.x, -3.6, 3.6);
    else if ((ai -= dt) <= 0) {
      ai = .079;
      const path = predictRoute(s, obs, VMAX, s.followX, true, false);
      if (path.ok) {
        let ahead = path.path[0];
        s.followTarget = ahead && ahead.eta < 2.3 ? ahead.x : clamp(s.followX, -3, 3)
      } else if (path.problem?.length) {
        let b = path.problem[0],
          side = s.followX < futureX(b, path.eta) ? -1 : 1;
        s.followTarget = clamp(futureX(b, path.eta) + side * (b.w + .82), -4.37, 4.37)
      }
    }
    const dir = clamp((s.followTarget - s.followX) * .96, -1, 1);
    s.followVX = damp(s.followVX, dir * 8.6, 19, dt);
    s.followX = clamp(s.followX + dt * s.followVX, -fullSide, fullSide);
    s.followLean = damp(s.followLean, s.followVX * .1, 11, dt)
  }

  function stabilize() {
    if (s.phase !== 'road') return;
    const active = obs.filter(a => routeThreat(a) && a.d - s.d > a.l + 1);
    for (let v of [s.speed, topPace(s)]) {
      s.roadsChecked++;
      let p = predictRoute(s, active, v, s.x);
      if (!p.ok && p.eta > 1.09) {
        const b = p.problem.find(a => a.d - s.d > roadWarning(a) && !a.hit);
        if (b) {
          active.splice(active.indexOf(b), 1);
          remove(b);
          s.removed++
        }
      }
    }
  }

  function take(a) {
    if (a.hit) return;
    a.hit = true;
    a.sent = .001;
    s.pickups++;
    if (a.key === 'coin') {
      nextToken(a);
      bank('road');
      react('joy', true);
      return
    }
    if (a.key === 'petal') {
      if (!s.shield) {
        s.shield = true;
        reward(10, '花瓣盾')
      } else reward(70, '护盾已满')
    } else if (a.key === 'steak') {
      s.meals++;
      if (s.life < Tune.lives) {
        s.life++;
        s.hearts++;
        s.collection = 1.21;
        s.healAt = s.roadTime + 8;
        events('healed', a);
        react('joy', true)
      } else {
        reward(100, '蜂蜜牛排');
        events('feast', a)
      }
      s.partner.supply(s, a.key, Tune.lives);
      return
    } else if (NYStory.active) {
      s.drive.graze(.26);
      reward(10, '氮气补给')
    } else if (!s.drive.scissors) {
      s.drive.battery();
      reward(10, '召唤充能')
    } else reward(80, '满格');
    s.partner.supply(s, a.key, Tune.lives);
    events('item', a)
  }

  function advance(dt) {
    if (first) {
      cursor = s.d + (s.cityRun ? 64 : 56);
      first = false
    }
    if (s.phase === 'road') {
      cursor = max(cursor, s.d + 64, s.noSpawn);
      while (cursor < s.d + Tune.spawnAhead)
        if (spawn() === false) break;
      if ((check -= dt) < 0 || abs(s.speed - lastV) > 2) {
        check = .27;
        lastV = s.speed;
        stabilize()
      }
    } else if (cursor < s.d + 61) cursor = s.d + 61;
    placeToken();
    encounters?.tick(dt);
    if (s.mode === 'ride' && s.phase === 'road' && s.roadTime >= foodTimer) {
      foodTimer = 0;
      placeDinner()
    }
    for (let j = obs.length - 1; j >= 0; j--) {
      let a = obs[j];
      if (!a || a.manual) continue;
      if (a.row && !a.fun && !a.hit && !a.pass && a.d > s.d + 6 && reserved(a.d)) {
        remove(a);
        continue
      }
      a.age += dt;
      a.d += a.vs * dt;
      if (a.herd) {
        const z = a.d - s.d;
        a.x = a.herd * (6.06 * smooth((z - 7) / 75) - 3.16 * smooth((-z + 1) / 24));
        if (!a.cue && z < 92) {
          a.cue = true;
          events('animal', a.key);
          a.call = true
        }
      } else if (a.weave) a.x = futureX(a, 0);
      else if (!a.crossAt || a.age > a.crossAt) a.x += a.vx * dt;
      if (a.crossAt) a.angle = PI - Math.sign(a.vx) * PI * .5 * smooth((a.age - a.crossAt + .46) / .43);
      const z = a.d - s.d;
      if (a.sent !== undefined) a.sent += dt;
      if (z < -17 || z > 182 || abs(a.x) > 10 || a.sent > .97) {
        remove(a);
        continue
      }
      if (z < 29 && z > 0 && skitters.includes(a.key) && !a.flee) {
        a.flee = true;
        a.vx = (a.x > 0 ? 1 : -1) * 5.15;
        a.crossAt = 0;
        a.angle = Math.sign(a.vx) * PI / 2;
        a.flyAt = s.t
      }
      if (!a.hit && !a.fun && z > 1.25 && z < 21 && critters.includes(a.key) && !a.call) {
        events('animal', a.key);
        a.call = true
      }
      // 物理车宽和轴距参与碰撞。补给只扩大地面收取范围，飞行及独立的空中五枚保持原判定。
      let dx = abs(a.x - s.x),
        reach = a.w + .342 * (a.item ? 1 : s.drive.vehicleWidth),
        depth = a.l + .685 * (a.item ? 1 : s.drive.vehicleLength);
      if (!a.hit && s.phase === 'road') {
        if (a.item) {
          const attract = s.partner.attraction(a.key, s);
          reach *= attract;
          depth *= attract;
          if (a.key === 'steak' && s.partner.futoshi === 5 && !a.noticed && z > depth + .6 && z < min(55, max(20, s.speed * 1.25)) && (dx > reach || s.meals % 2 === 0)) {
            a.noticed = true;
            events('dinnerAhead')
          }
        } else if (s.partner.hiro === 5 && !a.fun && !a.flee && !a.cuePartner && !s.drive.invulnerable &&
          dx < reach && z > depth && z < depth + max(0, s.speed - a.vs) * .62 &&
          !(s.jump > a.h && canJumpOver(a)) && !(s.drive.throttle > .45 && lightItems.includes(a.key) && !a.solid)) {
          a.cuePartner = true;
          events('dangerAhead')
        }
      }
      if (a.key === 'coin' && !a.hit && s.phase !== 'road' && abs(z) < depth) take(a);
      if (!a.hit && !a.fun && !a.flee && s.phase === 'road' && abs(z) < depth && dx < reach) {
        if (a.item) {
          if (s.jump < 1.42 || a.key === 'steak' || a.key === 'coin') take(a)
        } else if (s.jump > a.h + .02 && canJumpOver(a)) a.cleared = true;
        else if (!a.cleared || z > -.21) hit(a);
      }
      if (!a.hit && traffic.includes(a.key) && !a.item && !a.fun && abs(z) < depth && s.phase === 'road') {
        a.clearance = min(a.clearance ?? 100, dx - reach)
      }
      if (!a.pass && z < -depth) {
        if (a.key === 'coin' && s.token === a) {
          nextToken(a);
          events('coinMiss')
        }
        a.pass = true;
        if (!a.hit && s.phase === 'road' && !a.flee && !a.item && !a.fun) {
          if (a.cleared) {
            s.streak++;
            s.partner.success(false);
            reward(Tune.scoreLeap, '飞跃');
            events('leap', a);
            react('joy', true)
          } else if (traffic.includes(a.key) && a.clearance >= 0 && a.clearance < .69 && s.clock - s.lastClose > .34 && !s.drive.invulnerable && !s.stun) {
            s.lastClose = s.clock;
            s.nearMiss++;
            s.lastSkim = s.t;
            s.combo = min(5, s.combo + 1);
            const relative = max(0, (s.speed - a.vs) * 3.6),
              hot = relative >= 96,
              close = a.clearance < .24;
            const value = Math.round((29 + relative * .92 + max(0, -a.vs) * 3.2) * (close ? 1.34 : 1) * (1 + .15 * (s.combo - 1)));
            const got = reward(value, (hot ? '极速擦肩' : '擦肩') + (s.combo > 1 ? ' ×' + s.combo : ''));
            s.skimScore += got;
            s.drive.graze(hot ? .36 : .26);
            s.partner.success(true);
            s.skimSide = a.x > s.x ? 1 : -1;
            events('skim', {
              sign: s.skimSide,
              hot,
              points: got
            });
            react('smirk')
          } else if (traffic.includes(a.key)) react('proud')
        }
      }
      if (s.mode === 'end') break
    }
  }

  function render() {
    for (let a of obs) {
      if (!a.actor || a.manual) continue;
      let p = a.actor.root,
        xx = a.x,
        y = .02,
        angle = a.angle;
      if (a.deflected) {
        y += sin(a.sent * PI) * 2.82;
        xx += a.direction * a.sent * 4.65
      }
      if (a.item) {
        y = (a.key === 'steak' ? 1.19 : .95) + .137 * sin(s.t * 3.2 + a.phase) + (a.sent || 0) * 2.7;
        angle = a.key === 'coin' ? .86 * sin(s.t * 3.05) : (a.key === 'steak' ? .225 : .5) * sin(s.t * 2);
        p.scale.setScalar(a.hit ? clamp(1 - a.sent * 4) : 1)
      }
      if (a.item && s.phase === 'road') {
        // 在扩展范围内，地面物品朝座驾收拢。镜头、既有空中金币轨迹和拾取判定相互独立。
        const range = s.partner.attraction(a.key, s),
          offset = a.d - s.d;
        if (range > 1 && Math.abs(a.x - s.x) < (a.w + .342) * range && (a.hit || offset > 0 && offset < 6)) {
          const u = a.hit ? 1 : smooth(1 - offset / 6);
          xx = mix(xx, s.x, clamp(u * .84))
        }
      }
      if (a.key === 'coin' && s.phase !== 'road') {
        const ease = smooth(1 - clamp((a.d - s.d) / 43)),
          alt = s.phase === 'pickup' ? 1 - s.drive.phaseLeft / 1.2 : s.phase === 'return' ? s.drive.phaseLeft / 1.2 : 1;
        y += ease * (Tune.flightFloor + s.alt) * smooth(alt);
        xx = mix(xx, s.x, ease)
      }
      if (a.crossAt && !a.flee && a.actor.head) a.actor.head.rotation.y = .56 * Math.sign(a.vx) * sin(PI * clamp((a.age - a.crossAt + .84) / .83));
      if (a.weave) angle += .18 * Math.sign(a.x1 - a.x0) * sin(PI * clamp((a.age - a.weave) / 1.35)) - (a.fake ? .224 : 0) * sin(PI * clamp((a.age - a.weave + .77) / .77));
      if (a.flee) {
        y += .56 * abs(sin(8 * (s.t - a.flyAt)));
        if (a.actor.body) a.actor.body.rotation.x = -.34 * sin(13 * (s.t - a.flyAt))
      }
      placeOnRoad(p, a.d, xx, y, angle);
      if (a.deflected) p.rotateZ(a.direction * a.sent * PI * 2);
      if (a.vx || a.vs || a.herd || a.deflected || a.flee) animateObj(a, s.t);
      // 越过镜头近裁面前，收掉已经判定过的近景遮挡。保留侧后方车辆供后视镜使用。
      if (!a.item && a.h >= 1.15 && (a.d < s.d - a.l - .07 || a.hit && a.d < s.d + .25) && abs(a.x - s.camX) < a.w + 1.08 && !(s.hunt?.shot > 0) && s.phase === 'road') {
        p.visible = false
      } else p.visible = true
    }
    encounters?.render()
  }
  return {
    advance,
    render,
    clear,
    follow,
    airStart,
    bump(a) {
      encounters?.bump(a)
    },
    busy: () => !!encounters?.busy(),
    get events() {
      return encounters
    }
  }
}

;
