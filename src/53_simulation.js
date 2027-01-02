// src/simulation.js

// 所有移动和输入共用 120 Hz 时钟。里程仅累加一次。
function simulator(view, events = () => {}) {
  const keys = {},
    obs = [],
    s = {
      t: 0,
      quality: 1,
      mode: 'menu'
    };
  let prior, carry = 0,
    buffer = 0,
    gen = 0,
    previous = -2,
    traffic, seed = 928372;

  function clearInput() {
    for (let k in keys) delete keys[k];
    if (s.slide27) nySlideReset(s);
    s.drive?.release();
    s.drive?.cancelTap();
    s.target = undefined;
    s.brakePulse = 0;
    s.earlyJump = s.earlyBoost = s.earlyRelease = false;
    buffer = 0
  }

  function clearAir() {
    s.airRow = null;
    view.airTrail?.clear()
  }

  function clear() {
    if (s.challengeRun != null && !s.settlement && typeof rideProfile !== 'undefined') rideProfile.cancelChallenge?.();
    s.challengeRun = null;
    clearAir();
    clearInput();
    for (const a of obs)
      if (a.actor) releaseObj(a);
    obs.length = 0;
    traffic?.clear();
    carry = 0;
    worldSignals.pulse = 0
  }

  function init(mode, d, cityRun = false) {
    clear();
    gen++;
    Object.assign(s, {
      mode,
      cityRun,
      packed: '',
      challengeRun: null,
      settlement: null,
      hunt: null,
      brakePulse: 0,
      pursuits: 0,
      spotted: 0,
      alarmed: 0,
      outpaced: 0,
      caught: 0,
      evades: 0,
      menu: mode === 'ride' ? 0 : 1,
      d,
      x: 0,
      camX: 0,
      jump: 0,
      air: 0,
      pitch: 0,
      shock: 0,
      lean: 0,
      mood: 'idle',
      moodLeft: 0,
      boost: 0,
      distance: 0,
      points: 0,
      speed: mode === 'menu' ? 7.67 : VBASE,
      life: Tune.lives,
      vx: 0,
      cool: 0,
      iframes: 0,
      slip: 0,
      clock: 0,
      launch: 0,
      start: d,
      stun: 0,
      score: 0,
      pickups: 0,
      leaps: 0,
      streak: 0,
      bonus: 0,
      roadTime: 0,
      phase: 'road',
      kit: typeof rideProfile !== 'undefined' ? rideProfile.loadout() : {},
      duel: null,
      wins: 0,
      losses: 0,
      coins: 0,
      roadCoins: 0,
      airCoins: 0,
      airRow: null,
      firstSuit: false,
      duelStarts: 0,
      combo: 0,
      lastSkim: -99,
      mult: 1,
      skimScore: 0,
      tokenAt: 0,
      coinSeen: 0,
      token: null,
      flightScore: 0,
      shield: false,
      flowerGuard: 0,
      followX: 0,
      followVX: 0,
      followTarget: 0,
      followLean: 0,
      mechaX: 0,
      exitTime: 0,
      alt: 0,
      rise: 0,
      dash: 0,
      dashMetres: 0,
      lastClose: -100,
      meals: 0,
      hearts: 0,
      race: null,
      convoys: 0,
      couriers: 0,
      nearMiss: 0,
      lines: 0,
      broken: 0,
      healAt: 0,
      collection: 0,
      flights: 0,
      landed: 0,
      vans: 0,
      dragons: 0,
      dodged: 0,
      escaped: 0,
      reserved: null,
      noSpawn: 0,
      launchX: 0,
      carryJump: 0,
      bank: 0,
      forceHover: false,
      warning: null,
      chase: null,
      beast: null,
      roadsChecked: 0,
      blocked: 0,
      removed: 0,
      guardAt: 0,
      pickAt: 0,
      impactCount: 0,
      seed,
      session: gen,
      activeAt: 0
    });
    if (NYStory.active) s.kit = nyKit();
    s.skyCycle = !!(cityRun && typeof saveData !== 'undefined' && saveData.skyCycle);
    s.missionBusy = false;
    s.errand = null;
    s.missionCount = 0;
    s.jobs = 0;
    s.jobCoins = 0;
    resetForks(s);
    nySlideReset(s);
    s.drive = new RideDrive(onDrive, cityRun, Tune.cruise, s.kit);
    s.partner = s.drive.partner;
    previous = -2;
    traffic = makeTraffic({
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
    })
  }

  function menu() {
    courseOrigin = Infinity;
    cityLoop = false;
    init('menu', 157.56);
    view.world.rebuild();
    events('menu')
  }
  // 跳过开场和正常开场在同一入口发放出战效果；暂停、视图重绘、剧情均不重复消耗。
  function enterRide() {
    if (!NYStory.active && typeof rideProfile !== 'undefined') {
      if (s.cityRun && rideProfile.beginChallenge) {
        s.challengeRun = rideProfile.beginChallenge(s.kit.vehicle);
        if (!s.challengeRun) {
          menu();
          events('saveRetry');
          return
        }
      }
      s.packed = rideProfile.takePack?.() || '';
      if (s.packed.includes('shield')) s.shield = true;
      if (s.packed.includes('boost')) s.drive.nitro = 1
    }
    if (!NYStory.active) s.partner.start(s, events);
    events('ride')
  }

  function start(again = false, newSeed = 928372, cityRun = false) {
    if (cityRun && !NYStory.active && typeof rideProfile !== 'undefined') {
      rideProfile.sync?.();
      if (rideProfile.dirty || rideProfile.blocked) {
        events('saveRetry');
        return false
      }
    }
    cityLoop = !!cityRun;
    seed = newSeed >>> 0;
    const d = again ? 27.1 : s.d;
    init(again ? 'ride' : 'intro', d, cityLoop);
    courseOrigin = Math.floor((d + (again ? 0 : VBASE * 1.86)) / TILE) - (cityLoop ? 28 : 0);
    if (again || cityLoop) view.world.rebuild();
    events('begin');
    if (again) enterRide()
  }

  function pause(v) {
    if (v && ['intro', 'ride'].includes(s.mode)) {
      clearInput();
      prior = s.mode;
      s.mode = 'pause';
      carry = 0;
      events('pause')
    } else if (!v && s.mode === 'pause') {
      s.mode = prior;
      carry = 0;
      events('resume')
    }
  }

  function react(mood, force = false) {
    if (!force && s.t - previous < 1.12) return;
    if (s.mood === mood && s.moodLeft > .38) return;
    previous = s.t;
    s.mood = mood;
    s.moodLeft = .91;
    events('react', mood)
  }

  function bank(reason, coin) {
    if (!s.cityRun || s.mode !== 'ride' || !['road', 'race', 'child', 'grandma', 'pig', 'cell', 'air'].includes(reason)) return;
    const air = reason === 'air',
      row = s.airRow,
      c = AirCoinConfig;
    if (air) {
      if (!row || s.phase !== c.spawnPhase || !coin || row.coins[coin.index] !== coin || coin.status !== 'attract' || row.taken >= row.count) return;
      coin.status = 'pending';
      coin.at = s.t
    }
    const n = air ? c.value : reason === 'road' ? 1 : questPay[reason] || 3;
    const receipt = typeof rideProfile !== 'undefined' ? rideProfile.award(reason, n) : {
      value: n,
      reason,
      first: false
    };
    if (!receipt) {
      if (air) coin.status = 'failed';
      return
    }
    s.coins += receipt.value;
    if (receipt.first) s.firstSuit = true;
    if (air) {
      coin.status = 'taken';
      row.taken++;
      s.airCoins += receipt.value;
      events('credit', {
        ...receipt,
        id: coin.id,
        batch: row.batch,
        count: row.count,
        taken: row.taken,
        perfect: row.taken === row.count,
        x: s.x,
        d: s.d + c.nose,
        y: row.height - road(s.d).y,
        type: c.type,
        effect: c.effect,
        sound: c.sound
      })
    } else {
      if (reason === 'road') s.roadCoins += receipt.value;
      else if (questPay[reason]) s.jobCoins += receipt.value;
      events('credit', receipt)
    }
  }

  function reward(n, label) {
    const value = Math.round(n * (s.mult || 1));
    s.bonus += value;
    if (label !== '空中脱险' && label !== '满格') s.drive.earn(value);
    events('reward', {
      n: value,
      label
    });
    return value
  }

  function onDrive({
    type,
    at
  }) {
    s.phase = s.drive.phase;
    if (s.airRow && s.phase !== AirCoinConfig.spawnPhase) clearAir();
    switch (type) {
      case 'yellow':
        react('smirk');
        break;
      case 'scissors':
        react('proud', true);
        break;
      case 'pickup':
        s.pickAt = s.t;
        s.flights++;
        s.launchX = s.x;
        s.followX = s.x;
        s.followTarget = s.x;
        s.followVX = s.vx;
        s.followLean = s.lean;
        s.carryJump = s.jump;
        s.mechaX = s.x;
        s.rise = s.alt = 0;
        s.dashMetres = 0;
        s.stun = s.slip = 0;
        s.reserved = null;
        s.mood = 'smirk';
        s.moodLeft = 0;
        s.cool = 0;
        buffer = 0;
        traffic.airStart();
        break;
      case 'flight':
        s.alt = s.rise = 0;
        s.launch = 0;
        s.jump = s.air = s.pitch = 0;
        s.cool = 0;
        break;
      case 'return':
        s.exitFrom = s.x;
        s.exitAlt = s.alt;
        s.rise = 0;
        s.target = undefined;
        s.vx = 0;
        break;
      case 'land':
        s.x = s.followX;
        s.vx = 0;
        s.lean = 0;
        s.alt = s.rise = 0;
        s.shock = 1;
        s.exitTime = .72;
        s.exitX = s.x;
        s.guardAt = s.t;
        s.landed++;
        s.partner.land(s);
        s.noSpawn = s.d + max(70, min(87, (s.reserved?.through || s.d + 78) - s.d));
        s.reserved = null;
        s.cool = .11;
        s.target = undefined;
        break
    }
    events(type, at)
  }

  function jump() {
    if (s.mode === 'intro') {
      s.earlyJump = true;
      return
    }
    if (s.mode !== 'ride') return;
    if (s.phase === 'flight' || s.phase === 'hover') {
      if (s.rise > 0 && s.rise < 1.12) return;
      s.rise = .0001;
      s.altFrom = s.alt;
      events('rise');
      return
    }
    if (s.phase !== 'road') return;
    if (NYStory.active && s.distance > NYStory.length - 38) return;
    if (s.cool > 0 || s.launch) {
      if (s.cool < .12) buffer = .127;
      return
    }
    s.launch = .0001;
    s.cool = Tune.flight + Tune.jumpCooldown;
    s.leaps++;
    events('jump')
  }

  function boost() {
    if (s.mode === 'intro') {
      s.earlyBoost = true;
      s.earlyRelease = false;
      return true
    }
    if (s.mode === 'ride') return s.drive.press();
    return false
  }

  function release() {
    s.earlyRelease = true;
    s.drive.release()
  }

  function summon() {
    return !NYStory.active && s.mode === 'ride' && s.drive.summon()
  }
  let serial = 0;

  function make(key, d, x, vs = 0, vx = 0, fun = false) {
    let [w, l, h] = sizes[key], actor = view.scene ? objectFor(key, serial % 4) : null;
    if (vx)[w, l] = [l, w];
    if (actor) view.scene.add(actor.root);
    const a = {
      key,
      d,
      x,
      x0: x,
      vs,
      vx,
      w,
      l,
      h,
      actor,
      fun,
      age: 0,
      id: ++serial,
      phase: serial * 1.8,
      hit: false,
      deflected: false,
      cleared: false,
      angle: vx ? Math.sign(vx) * PI * .5 : vs > 0 ? PI : 0,
      pass: false,
      item: key === 'coin' || key === 'petal' || key === 'battery' || key === 'steak'
    };
    obs.push(a);
    return a
  }

  function remove(a) {
    const i = obs.indexOf(a);
    if (i >= 0) {
      obs.splice(i, 1);
      if (a.actor) releaseObj(a)
    }
  }

  function hit(a) {
    if (a.hit || s.phase !== 'road' || s.mode !== 'ride') return false;
    a.hit = true;
    if (s.drive.throttle > .45 && lightItems.includes(a.key) && !a.solid) {
      s.broken++;
      a.deflected = true;
      a.sent = 0;
      a.direction = a.x > s.x ? 1 : -1;
      react('smirk');
      events('bounce', a);
      reward(15, '冲开');
      return false
    }
    if (s.flowerGuard || s.drive.invulnerable) return false;
    // 格挡吸收本次伤害，但这次接触仍会中断尚未完成的无碰撞连击。
    s.partner.chain = 0;
    if (s.shield) {
      s.shield = false;
      s.flowerGuard = 1.16;
      events('crack');
      react('shock');
      return false
    }
    if (s.partner.absorb(s)) {
      react('shock');
      return false
    }
    if (!s.drive.hit()) return false;
    s.combo = 0;
    s.streak = 0;
    s.impactCount++;
    s.iframes = 1;
    if (a.key !== 'poop' && a.key !== 'banana' && s.life > 1) traffic.bump(a);
    if (a.key === 'poop' || a.key === 'banana') {
      s.slip = .68;
      react('yuck', true);
      events('skid', a);
      return true
    }
    if (!NYStory.active) s.life--;
    s.healAt = s.roadTime + .35;
    s.stun = .385 / s.drive.recovery;
    react('dizzy', true);
    events('ouch', a);
    if (!NYStory.active && s.partner.hurt(s, Tune.lives)) react('joy', true);
    if (s.life <= 0) {
      s.mode = 'end';
      clearInput();
      s.score = Math.floor(s.points) + s.bonus;
      if (s.cityRun && !NYStory.active && s.challengeRun != null && typeof rideProfile !== 'undefined') {
        s.settlement = rideProfile.finishChallenge?.(s.challengeRun, s.distance) ?? null
      }
      events('end')
    }
    return true
  }

  function move(dt) {
    const ret = s.phase === 'return',
      flying = s.phase !== 'road';
    if (!ret) {
      let dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      if (s.target !== undefined && !dir) dir = clamp((s.target - s.x) * 7.2, -1, 1);
      let vel = (Tune.turn + s.drive.chassis * .56 + min(2.8, s.drive.growth * .35)) * dir + (s.slip ? sin(s.slip * 16) * 1.79 * s.slip : 0);
      if (NYStory.active && s.slide27.side) {
        const a = s.slide27,
          depth = clamp(1 - abs(s.x) / fullSide);
        // Counter-steer and lateral grip are independent from the camera.
        const lateral = vel * .28 - a.yaw * (.46 + .3 * a.power);
        s.vx = damp(s.vx, lateral * (lateral * s.x > 0 ? .29 + .71 * depth : 1), 6.6, dt)
      } else s.vx = damp(s.vx, vel, dir ? 18.5 : 23.6, dt);
      s.x = clamp(s.x + s.vx * dt, -fullSide, fullSide);
      if (abs(s.x) === fullSide) s.vx = 0;
      s.lean = damp(s.lean, clamp(s.vx / 8.06 + (NYStory.active ? .97 * s.slide27.yaw : 0), -1, 1), 10, dt)
    }
    if (flying) {
      traffic.follow(dt);
      if (ret) {
        let f = smooth(1 - s.drive.phaseLeft / 1.2);
        s.x = mix(s.exitFrom, s.followX, f);
        s.alt = s.exitAlt * (1 - f);
        s.lean *= exp(-dt * 7)
      }
      if (s.rise > 0) {
        s.rise += dt;
        s.alt = mix(s.altFrom, Tune.rise, smooth(s.rise / .32)) * (1 - smooth((s.rise - 1.06) / .63));
        if (s.rise >= 1.69) s.rise = s.alt = 0
      }
    } else {
      s.followX = s.x;
      s.followLean = s.lean
    }
    s.camX = damp(s.camX, s.x * .701, 7.35, dt);
    if (s.launch > 0) {
      s.launch += dt;
      let f = clamp((s.launch - .049) / Tune.flight);
      s.air = 4 * f * (1 - f);
      s.jump = Tune.jumpHeight * s.air;
      s.pitch = -.183 * sin(PI * 2 * f + .287) * sin(PI * clamp(f * 1.15)) - .085 * sin(PI * clamp(s.launch / .242));
      if (f >= 1) {
        s.launch = s.air = s.jump = s.pitch = 0;
        s.shock = 1;
        if (!flying) {
          events('landJump');
          if (s.moodLeft < .177) react('joy')
        }
      }
    } else {
      s.shock *= exp(-10 * dt);
      s.pitch = .041 * s.shock * sin(s.shock * 10)
    }
    if (s.stun) s.shock = clamp(s.stun * 2.6);
  }

  function advance(dt) {
    s.t += dt;
    if (s.mode === 'menu') {
      s.d += dt * s.speed;
      return
    }
    s.clock += dt;
    if (s.mode === 'intro') {
      s.d += dt * s.speed;
      s.menu = 1 - smooth(s.clock / 1.86);
      if (s.menu <= 0) {
        s.mode = 'ride';
        s.start = s.d;
        s.clock = 0;
        enterRide();
        if (s.earlyJump) jump();
        if (s.earlyBoost) {
          boost();
          if (s.earlyRelease) release()
        }
      }
      return
    }
    for (const k of ['cool', 'brakePulse', 'stun', 'moodLeft', 'slip', 'flowerGuard', 'exitTime', 'collection']) s[k] = max(0, s[k] - dt);
    if (!s.moodLeft && s.phase !== 'pickup') s.mood = 'idle';
    if (buffer > 0) {
      buffer -= dt;
      if (!s.cool) {
        jump();
        buffer = 0
      }
    }
    const roadTick = s.phase === 'road',
      D = s.drive,
      wasBoost = D.boost,
      wasFlight = s.phase === 'flight';
    if (roadTick) s.roadTime += dt;
    s.partner.step(roadTick);
    if (roadTick) D.braking = NYStory.active ? nySlideStep(s, keys, dt, events) : !!(keys.brake || s.brakePulse > 0);
    if (D.phase === 'hover' || D.phase === 'flight' && D.phaseLeft <= 2) {
      if (!s.reserved && !s.forceHover) {
        s.reserved = canReserveLanding(s, obs, traffic.busy());
        if (s.reserved) s.noSpawn = s.reserved.through
      }
    }
    const oldX = s.x,
      oldD = s.d,
      weighted = D.tick(dt, !!s.reserved);
    s.iframes = max(D.protectedLeft, s.flowerGuard);
    const brake = D.braking && roadTick;
    let travel = weighted * VBASE;
    if (brake) travel = dt * Tune.brake / 3.6;
    if (NYStory.active && s.slide27.side) {
      travel = dt * max(9.5, s.slide27.entry * (1 - .16 * clamp(s.slide27.carry / .73)))
    }
    if (roadTick && !wasBoost && s.slip) travel *= 1 - .41 * s.slip / .68;
    if (NYStory.active) {
      const left = max(0, NYStory.length - s.distance);
      if (left < 270) s.noSpawn = NYStory.origin + NYStory.length + 300;
      travel = min(travel, dt * sqrt(16 * left + 5), left)
    }
    s.speed = travel / dt;
    s.boost = damp(s.boost, roadTick && !brake ? D.throttle : 0, 19, dt);
    s.dash = roadTick ? 0 : D.wind;
    move(dt);
    if (NYStory.active && s.distance > NYStory.length - 38) {
      s.x = damp(s.x, 0, 5, dt);
      s.vx = 0;
      s.target = undefined
    }
    s.d += travel;
    s.distance += travel;
    tickForks(s, events);
    D.distance(s.distance);
    if (!wasFlight && s.phase === 'flight') beginAirRow(s);
    else if (s.airRow) advanceAirRow(s, oldX, oldD, dt, bank);
    if (s.t - s.lastSkim > 3.25) s.combo = 0;
    s.mult = 1 + (s.cityRun ? min(12, Math.floor(s.distance / 1000)) * .25 : min(5, Math.floor(s.distance / 2400)) * .1);
    const gain = travel * s.mult * (wasFlight ? 2 : roadTick && D.burn ? 1.9 : wasBoost && !brake ? Tune.scoreBoost : 1);
    s.points += gain;
    if (wasFlight) s.flightScore += gain;
    else if (roadTick && !s.stun && !brake) D.earn(gain);
    if (wasFlight) s.dashMetres += travel;
    traffic.advance(dt);
    s.score = Math.floor(s.points) + s.bonus
  }

  function tick(seconds) {
    if (s.mode === 'pause' || s.mode === 'end' || !Number.isFinite(seconds) || seconds <= 0) return;
    carry += min(seconds, .25) * 120;
    while (carry >= 1 - 1e-8 && s.mode !== 'end') {
      carry--;
      advance(1 / 120)
    }
    traffic.render()
  }
  init('menu', 158);
  return {
    s,
    obs,
    keys,
    start,
    pause,
    menu,
    jump,
    boost,
    release,
    summon,
    tick,
    clearInput,
    make,
    clear,
    react,
    remove,
    hit,
    get traffic() {
      return traffic
    }
  }
}

;
