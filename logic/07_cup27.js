// logic/cup27.js
// 初日杯独立计时。道路、提示、AI 和漂移判定共同采样这份米制路线。
const Cup27 = (() => {
  'use strict';
  const length = 2027,
    hz = 120,
    dt = 1 / hz,
    ramps = [508, 1496],
    prizes = Object.freeze([50, 30, 20, 0, 0]);
  const limit = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
    ease = v => (v = limit(v), v * v * (3 - 2 * v));
  const {
    sin,
    cos,
    abs,
    PI,
    min,
    max
  } = Math;
  const sections = [
    [0, '朝日港'],
    [410, '海鸥跳台'],
    [608, '风车湾'],
    [1010, '雪松岭'],
    [1390, '云上长桥'],
    [1596, '灯火街'],
    [1920, '初日广场']
  ];
  const bends = [
    [92, 216, -.70],
    [247, 396, .28],
    [602, 754, .85],
    [781, 975, -.32],
    [1012, 1157, -.97],
    [1182, 1368, .20],
    [1595, 1737, .94],
    [1762, 1921, 0]
  ];
  const source = [],
    first = -70,
    last = length + 180;

  function direction(d) {
    let yaw = 0;
    for (const [start, end, to] of bends) {
      if (d <= start) break;
      if (d < end) return yaw + (to - yaw) * ease((d - start) / (end - start));
      yaw = to
    }
    return yaw
  }

  function height(d) {
    let y = 2 + 4 * ease((d - 98) / 190) - 3 * ease((d - 289) / 116) + 27 * ease((d - 702) / 375) - 26 * ease((d - 1580) / 297);
    for (const lip of ramps) {
      // 飞坡上段连续递增至约 12 度，落地点回到平台，不使用传送。
      const t = limit((d - lip + 40) / 40);
      y += 4.25 * t * t - 4.25 * ease((d - lip - 24) / 62)
    }
    return y
  }
  let xx = 0,
    zz = -first;
  for (let d = first; d <= last; d++) {
    const a = direction(d);
    source.push({
      x: xx,
      y: height(d),
      z: zz,
      a,
      turn: limit((direction(d + 1) - direction(d - 1)) * 50, -1, 1),
      slope: Math.atan((height(d + .15) - height(d - .15)) / .30)
    });
    const mid = direction(d + .5);
    xx += sin(mid);
    zz -= cos(mid)
  }

  function turn(d) {
    return source[limit(Math.round(d), first, last) - first].turn
  }

  function point(d, lane = 0, h = 0) {
    d = limit(d, first, last - 1);
    const i = Math.floor(d),
      f = d - i,
      A = source[i - first],
      B = source[i - first + 1];
    const a = A.a + (B.a - A.a) * f;
    return {
      x: A.x + (B.x - A.x) * f + lane * cos(a),
      y: A.y + (B.y - A.y) * f + h,
      z: A.z + (B.z - A.z) * f + lane * sin(a),
      a,
      slope: A.slope + (B.slope - A.slope) * f
    }
  }
  // 追车只改变油门目标。gain 限制回追速度差，lag 按秒折算距离，slack 是常态跟车余量。
  const PACK = {
    gain: .135,
    lag: 2.05,
    boost: .36,
    slack: 1.7,
    chase: .09
  };
  const riders = [{
      name: '零二',
      num: '02',
      hex: '#fc668c',
      role: '你',
      id: 'zero',
      lane: 0,
      offset: 0
    },
    {
      name: '广',
      num: '16',
      hex: '#4472cf',
      role: '直道冲刺',
      id: 'hiro',
      lane: -2.1,
      offset: 4.8,
      home: -1.85,
      pace: 1.016,
      curve: .127,
      drift: .48,
      stunt: .43
    },
    {
      name: '莓',
      num: '15',
      hex: '#27a78a',
      role: '切弯高手',
      id: 'ichi',
      lane: 2.1,
      offset: 4.8,
      home: 1.5,
      pace: .981,
      curve: .051,
      drift: .74,
      stunt: .24
    },
    {
      name: '太',
      num: '21',
      hex: '#e78c3c',
      role: '稳健防守',
      id: 'futoshi',
      lane: 4.25,
      offset: 9,
      home: 3.5,
      pace: 1.008,
      curve: .152,
      drift: .27,
      stunt: .24
    },
    {
      name: '未来',
      num: '39',
      hex: '#c75290',
      role: '飞坡特技',
      id: 'miku',
      lane: -4.25,
      offset: 9,
      home: -3.45,
      pace: .969,
      curve: .091,
      drift: .30,
      stunt: .93
    }
  ];

  function stock(vehicle) {
    const rules = typeof RideCityRules !== 'undefined' ? RideCityRules : require('./city_rules.js');
    return 120 * rules.fcPerformance(vehicle, 1).speed
  }
  const dayMs = 86400000;

  function day(date = new Date()) {
    // 离线版本按设备本地自然日，跨夏令时不会把相邻两天算成同一天。
    return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / dayMs
  }

  function valid(row) {
    if (row === undefined) return true;
    if (!row || typeof row !== 'object' || Array.isArray(row) || row.v !== 1) return false;
    const int = Number.isSafeInteger;
    if (row.first !== undefined && (!int(row.first) || row.first < 0 || row.first > 1000000)) return false;
    if (!int(row.stamps) || row.stamps < 0 || row.stamps > 127) return false;
    if (row.stamps ? (!(row.stamps & 1) || row.first === undefined) : row.first !== undefined) return false;
    if (row.lastLogin !== undefined || row.loginCount !== undefined) {
      const bits = row.stamps.toString(2).replace(/0/g, '').length;
      if (!row.stamps || !int(row.lastLogin) || row.lastLogin > 1000000 || row.lastLogin < row.first + Math.floor(Math.log2(row.stamps)) ||
        !int(row.loginCount) || row.loginCount < bits || row.loginCount > row.lastLogin - row.first + 1) return false
    }
    if (!int(row.runs) || row.runs < 0 || !int(row.gold) || row.gold < 0 || row.gold > row.runs * 50) return false;
    if (!row.runs) return !row.last;
    const e = row.last;
    return !!e && typeof e.id === 'string' && e.id.length > 0 && e.id.length < 112 && int(e.rank) && e.rank >= 1 && e.rank <= 5 &&
      int(e.ms) && e.ms > 0 && e.ms < 86400000 && typeof e.vehicle === 'string' && e.vehicle.length < 24 && int(row.best) && row.best > 0 && row.best <= e.ms
  }

  function status(row, today = day()) {
    const first = row?.first ?? today,
      mask = row?.stamps || 0,
      index = today - first;
    // 构建 30/31 的位图只记录第一周。从最后一次领取继续，跨周和漏签不清零。
    const last = row?.lastLogin ?? (mask ? first + Math.floor(Math.log2(mask)) : -1);
    const count = row?.loginCount ?? mask.toString(2).replace(/0/g, '').length;
    return {
      first,
      index,
      mask,
      last,
      count,
      claimed: today === last,
      can: today > last
    }
  }

  function challenge(vehicle) {
    const choices = ['bolt', 'ray', 'rally', 'dune', 'rook', 'nova'].filter(v => v !== vehicle);
    return [vehicle, ...choices.slice(0, 4)]
  }
  const instances = new WeakMap();

  function fresh(race, vehicle) {
    return instances.get(race) === vehicle && !race.done && race.elapsed === 0
  }

  function finish(race) {
    return race && race.done && instances.get(race) || null
  }

  function make({
    vehicle = 'base',
    seed = 1,
    signal = () => {},
    slide,
    reset
  } = {}) {
    // 模拟与原元旦山道复用同一蓄力、松刹和防连刷逻辑。赛道采样由参数注入。
    const drift = slide || nySlideStep,
      init = reset || nySlideReset;
    const vmax = stock(vehicle) / 3.6,
      series = challenge(vehicle);
    let bits = seed >>> 0;
    const rand = () => ((bits = (Math.imul(bits, 1664525) + 1013904223) >>> 0) / 4294967296);
    const cars = riders.map((who, id) => {
      const initial = stock(series[id]) / 3.6;
      const a = {
        ...who,
        index: id,
        vehicle: series[id],
        slot: who.lane,
        x: who.lane,
        d: who.offset,
        prev: who.offset,
        distance: who.offset,
        speed: 0,
        limit: initial,
        pace: id ? who.pace + (rand() - .5) * .022 : 1,
        phase: 'road',
        vx: 0,
        stun: 0,
        slip: 0,
        launch: 0,
        brakePulse: 0,
        lean: 0,
        drive: {
          burn: 0,
          burnTicks: 2 * hz,
          boostWait: 0,
          _recover: 0
        },
        boost: 0,
        camX: 0,
        lock: 0,
        hit: 0,
        shove: 0,
        wall: 0,
        shake: 0,
        wallHits: 0,
        hits: 0,
        fall: 0,
        aim: who.lane,
        ramp: 0,
        air: 0,
        flight: 0,
        elapsed: 0,
        move: '',
        spin: 0,
        landing: 0,
        stunts: 0,
        stamp: 0,
        score: 0,
        kicks: 0,
        kickTime: 0,
        kickCd: 0,
        kickSide: 0,
        stagger: 0,
        finish: null,
        braking: false,
        turnAt: 0,
        trySlide: false,
        pressed: false,
        willTrick: false,
        rally: 0,
        push: 0,
        rest: 0,
        passing: 0,
        sway: rand() * 6.28,
        nitro: 0,
        slipstream: 0,
        turbo: 0,
        tank: 1,
        combo: 0
      };
      init(a);
      return a
    });
    let handle;
    const p = cars[0],
      pairs = new Map(),
      keys = {};
    let carry = 0,
      time = 0,
      done = false,
      order = cars.slice().sort((a, b) => b.d - a.d),
      section = 0;
    const duration = 1.46;
    let rolling = 0;

    function emit(evt, data) {
      signal(evt, data)
    }

    function closest() {
      let target = null,
        best = Infinity;
      for (const a of cars) {
        if (a === p || a.finish !== null || a.flight || a.stagger || abs(a.d - p.d) > 1.86 || abs(a.x - p.x) > 2.48 || abs(a.x - p.x) < .64) continue;
        const dist = (a.d - p.d) ** 2 + (a.x - p.x) ** 2;
        if (dist < best) {
          target = a;
          best = dist
        }
      }
      return target
    }

    function kick() {
      if (done || p.flight || p.kickCd > 0 || p.speed < 2) return false;
      const a = closest(),
        side = a ? (a.x < p.x ? -1 : 1) : Math.sign(keys.axis || p.lean || 1);
      p.kickSide = side;
      p.kickTime = .51;
      p.kickCd = a ? 1.85 : .62;
      if (a) {
        // 以本局匹配车速为基准，打断加成，短暂失速后由电脑自行回线。
        p.kicks++;
        a.drive.burn = a.nitro = a.turbo = 0;
        a.slide27.side = a.slide27.power = 0;
        a.stagger = 1.46;
        a.rally = 5.6;
        a.push = 0;
        a.rest = 0;
        a.trySlide = false;
        a.speed = min(a.speed, vmax * .68);
        a.shove = side * 9.6;
        a.hit = .33;
        pairs.set(a.index, time + 1.45);
      }
      emit('kick', a?.name || '');
      return true
    }

    function release() {
      for (const k in keys) delete keys[k];
      const g = p.slide27;
      g.side = g.power = g.carry = g.yaw = 0;
      g.releaseLock = false;
      g.last = g.grace = 0
    }

    function trick(a, kind) {
      if (!a.flight || a.move || a.elapsed > duration * .68 || !['right', 'left', 'flip'].includes(kind)) return false;
      a.move = kind;
      a.stamp = max(.09, a.elapsed);
      if (!a.index) emit('trick', kind);
      return true
    }

    function bot(a, bend) {
      const dx = p.prev - a.d;
      // 匹配使用出发前的原厂车速和可见距离，刹车、甩尾和碰撞仅靠动力追回。
      const s = a.index,
        turn0 = turn(a.d + min(6, a.speed * .22)),
        sign = abs(turn0) > .27 ? Math.sign(turn0) : 0;
      if (sign !== a.turnAt) {
        a.turnAt = sign;
        a.trySlide = !!sign && rand() < a.drift;
        a.hold = .41 + .31 * rand()
      }
      const slideIn = !a.stagger && !a.flight && a.trySlide && sign && (!a.slide27.side || a.slide27.carry < a.hold) && !a.slide27.locked && !a.slide27.timer && !a.drive.burn;
      if (slideIn && a.slide27.side && a.slide27.carry + dt >= a.hold) a.trySlide = false;
      const approach = turn(a.d + a.speed * .57),
        wobble = .61 * sin(time * .9 + a.sway) + .27 * sin(time * 1.97 + s);
      let desired = a.home * (1 - .16 * abs(approach)) + 1.89 * approach + wobble * .68;
      // 追回时预先挑一侧让出车身，真正并排之前不反复换侧。其他车仍走各自的线路。
      if (dx > 22 || dx < -4) a.passing = 0;
      if (!a.passing && dx > .6 && dx <= 22 && a.speed > p.speed * .93) {
        a.passing = p.x > 2.64 ? -1 : p.x < -2.64 ? 1 : Math.sign(a.x - p.x) || Math.sign(a.slot)
      }
      if (a.passing) {
        const line = p.x + a.passing * (2.07 + .11 * sin(a.sway + time));
        desired += (line - desired) * ease((22 - dx) / 12) * ease((dx + 4) / 3) * (s < 3 || a.rally ? .92 : .64)
      }
      // 对开始交汇的车辆选空侧绕行。判定只基于邻车位置，不能读取玩家按键。
      for (const b of cars) {
        if (b === a || b.finish !== null || abs(b.d - a.d) > 10.5 || abs(a.air - b.air) > 1.4) continue;
        const rel = b.d - a.d,
          margin = a.vehicle === 'ray' || b.vehicle === 'wave' || b.vehicle === 'ray' ? 2.21 : 1.96;
        if (abs(b.x - desired) > margin + .42 && abs(a.x - b.x) > margin) continue;
        let lane = a.x > b.x ? 1 : -1;
        if (abs(a.x - b.x) < .1) lane = a.slot > b.slot ? 1 : -1;
        if (lane * b.x + margin > 4.95 && abs(rel) > 4) lane = -lane;
        const weight = limit((10.5 - abs(rel)) / 4.7);
        const delta = lane * max(0, margin + (rel > 0 ? .21 : 0) - (desired - b.x) * lane);
        desired += delta * weight
      }
      if (a.hit > 0) desired = a.x;
      // 近车经过优先留横向空间；不抢切正在骑行的车道。
      if (!a.hit && abs(dx) < 5.2 && !p.flight) {
        const passSide = Math.sign(a.x - p.x) || Math.sign(a.slot);
        if (p.x * passSide < 2.8) {
          const edge = p.x + passSide * (p.vehicle === 'wave' ? 2.34 : 2.08);
          if ((desired - edge) * passSide < 0) desired += (edge - desired) * ease((5.2 - abs(dx)) / 2.1)
        }
      }
      a.aim = limit(desired, -4.55, 4.55);
      // 各车按直道、尾流、出弯与落后距离分配自己的油量。被侧踢后先失速，恢复后再给油。
      a.rally = max(0, a.rally - dt);
      a.rest = max(0, a.rest - dt);
      const open = !slideIn && !a.flight && !a.stagger && !a.hit && !a.drive.burn && !a.nitro;
      if (a.push > 0) {
        a.push = max(0, a.push - dt);
        if (!open || a.tank < .015 || dx < -4) a.push = 0;
        if (!a.push) a.rest = .67 + .21 * s
      }
      if (open && !a.push && !a.rest && a.tank > .19 && time > .32 + .16 * s &&
        (dx > 3.6 || a.slipstream > .52 || dx > -1 && abs(bend) < .28 && a.tank > .65 || length - a.d < 113)) {
        a.push = (a.rally ? .82 : 1.13) + .31 * sin(a.sway + time)
      }
      return {
        axis: limit((a.aim - a.x) * .79, -1, 1),
        gas: a.push > 0,
        brake: !!slideIn,
        dir: slideIn ? sign : a.slide27.side,
        dx,
        wind: .016 * cos(time * 1.41 + a.sway) + .012 * sin(time * .57 + s)
      }
    }

    function run(a) {
      a.prev = a.d;
      a.kickTime = max(0, a.kickTime - dt);
      a.kickCd = max(0, a.kickCd - dt);
      a.stagger = max(0, a.stagger - dt);
      if (a.finish !== null) {
        a.d += a.speed * dt;
        a.speed *= 1 - .61 * dt;
        return
      }
      const human = a === p,
        bend = turn(a.d),
        curv = abs(bend),
        D = a.drive,
        g = a.slide27;
      const ctrl = human ? keys : bot(a, bend);
      const steer = limit(ctrl.axis || 0, -1, 1),
        intent = g.side && !ctrl.brake ? g.side : ctrl.dir || steer;
      a.hit = max(0, a.hit - dt);
      a.wall = max(0, a.wall - dt);
      a.shake = max(0, a.shake - dt * 2.7);
      a.landing = max(0, a.landing - dt * 3.2);
      a.nitro = max(0, a.nitro - dt);
      a.turbo = max(0, a.turbo - dt);
      D.burn = max(0, D.burn - 1);
      const before = g.spent;
      const brake = drift(a, {
        left: intent < -.1,
        right: intent > .1,
        brake: ctrl.brake && !a.flight
      }, dt, (event) => {
        if (human) emit(event)
      }, turn);
      a.braking = !!brake;
      if (g.spent > before) {
        a.combo++;
        if (human) {
          a.score += 500;
          D.burn = Math.round(hz * 2.45);
          a.speed = max(a.speed, vmax * 1.32)
        }
      }
      if (!ctrl.gas || a.tank > .235) a.empty = false;
      if (ctrl.gas && !a.empty && a.tank > 0 && !brake && !g.side && !a.flight) {
        a.turbo = .095;
        a.tank = max(0, a.tank - dt * .334);
        if (!a.tank) a.empty = true
      }
      let inWake = false;
      if (!a.flight)
        for (const b of cars)
          if (a !== b && !b.flight && b.d > a.d + 2.32 && b.d < a.d + 11.6 && abs(b.x - a.x) < 1.35) {
            inWake = true;
            break
          }
      a.slipstream = limit(a.slipstream + (inWake ? 2.45 : -3.5) * dt);
      if (!a.turbo) a.tank = limit(a.tank + dt * (.055 + .14 * a.slipstream));
      // 飞坡外的自动循迹只提供基础方向，入弯会向外侧推，走内线缩短实际路程。
      const roadPace = human ? 1 - .16 * curv : a.pace - a.curve * curv + ctrl.wind;
      const burst = (D.burn ? (human ? .493 : PACK.boost) : 0) + (a.nitro ? .188 : 0) + (a.turbo ? .133 : 0);
      let pace = roadPace + min(human ? (D.burn ? .57 : .334) : .49, burst) + .036 * a.slipstream;
      let chase = 0;
      if (!human && !a.stagger) {
        // 只观察实际车速的平滑值，不读玩家按键。按秒计算追赶，最后直道逐步撤掉额外助力。
        const dx = ctrl.dx,
          fade = ease((length - a.d - 48) / 96) * ease((time - .42) / .85);
        // 两台车轮番争位，另两台保持一点纵深，不让四辆车一起向玩家挤。
        const rhythm = .5 + .5 * sin(time * .74 + a.sway * .34 + a.index * 1.54);
        const reserve = (a.index > 2 ? 7.5 : 2.2) * rhythm + (a.index > 2 ? 2.65 : 0);
        const slack = PACK.slack + reserve + (a.rally ? 1.6 : 0);
        const gap = dx - slack;
        const catchUp = limit(gap / (vmax * PACK.lag), -.12, PACK.gain) * (a.rally ? .8 : 1);
        const approach = limit(rolling, .89, 1.51) + catchUp;
        const follow = ease((gap + 2) / 8);
        const ceiling = max(.88, approach + PACK.chase * (.17 + follow * .59) + (burst ? .018 : 0));
        const next = min(1.58, max(min(pace, ceiling), approach - (1 - follow) * .018));
        chase = max(0, next - pace) * fade;
        pace += (next - pace) * fade;
        // 终点直道保留超车收益，受击车辆不能立即反超。
        pace *= 1 - ease((a.d - length + 220) / 160) * (a.rally ? .105 : .042)
      }
      a.boost += dt * 8 * (limit((burst + chase) * 5) - a.boost);
      const goal = a.stagger ? vmax * (.68 + .32 * ease(1 - a.stagger / 1.46)) : vmax * max(.5, pace - (brake ? .43 : 0) - (g.side ? .045 : 0) - (a.hit ? .155 : 0));
      a.speed += (goal - a.speed) * dt * (a.speed < goal ? (burst || chase > .035 ? 4.1 : 2.65) : brake ? 4 : 2.03);
      const windOut = -bend * (g.side ? .65 : human ? 3.62 : 1.67);
      const steerSpeed = human ? (g.side ? 4.4 : 8.15) : 6.1;
      const lateral = steer * steerSpeed * (a.flight ? .39 : 1) + windOut + (human ? 0 : 1.51 * bend);
      if (human && abs(a.x) > 4.75 && Math.sign(a.x) === Math.sign(windOut) && !steer) a.vx *= .985;
      a.vx += (lateral - a.vx) * dt * (g.side ? 7.5 : 11.3);
      a.x += (a.vx + a.shove) * dt;
      a.shove *= Math.exp(-dt * 3.95);
      a.lean += dt * 8.5 * (limit(.56 * steer + .42 * bend + .39 * g.yaw + .052 * a.shove, -1, 1) - a.lean);
      const edge = a.vehicle === 'wave' ? 5.25 : a.vehicle === 'ray' ? 5.7 : 5.86;
      if (abs(a.x) > edge) {
        const out = Math.sign(a.x);
        a.x = edge * out;
        if (!a.wall) {
          a.wall = 1.21;
          a.wallHits++;
          a.shake = .8;
          a.speed *= .807;
          a.shove = -out * 4.35;
          a.vx = -out * 1.33;
          if (human) {
            D.burn = a.turbo = 0;
            emit('wall')
          }
        }
      }
      const inside = a.flight ? 0 : a.x * bend * .0097;
      a.d += a.speed * dt / (1 - inside);
      a.distance = a.d;
      a.camX += dt * 5 * (a.x - a.camX);
      if (a.d >= ramps[a.ramp] && !a.flight) {
        a.ramp++;
        a.elapsed = 0;
        a.flight = duration;
        a.move = '';
        a.air = 0;
        a.phase = 'jump';
        a.willTrick = !human && rand() < a.stunt;
        if (human) emit('launch', a.ramp)
      }
      if (a.flight) {
        a.elapsed += dt;
        a.flight = max(0, duration - a.elapsed);
        const f = limit(a.elapsed / duration);
        // 起飞与落地具有相同的高度基准，垂直速度在顶点反向。
        a.air = .5 * 13.6 * duration * duration * f * (1 - f);
        if (a.willTrick && a.elapsed > .24 && !a.move) trick(a, a.index === 4 ? 'left' : 'right');
        if (a.move) a.spin = ease((a.elapsed - a.stamp) / (duration - a.stamp - .048));
        if (!a.flight) {
          a.air = a.spin = 0;
          a.landing = 1;
          a.phase = 'road';
          if (a.move) {
            a.stunts++;
            a.nitro = 1.55;
            a.tank = limit(a.tank + .24)
          }
          if (human) emit('land', a.move);
          a.move = ''
        }
      }
      if (a.d >= length) {
        a.finish = time + dt * limit((length - a.prev) / (a.d - a.prev));
        a.d = length
      }
    }

    function separate(a, b) {
      if (a.finish !== null || b.finish !== null || abs(a.air - b.air) > 1.36) return;
      if (a === p && b.stagger > 1.03) return;
      const gap = b.d - a.d,
        dx = b.x - a.x;
      const half = c => c.vehicle === 'wave' ? 1.29 : c.vehicle === 'ray' ? .86 : .671;
      const width = half(a) + half(b),
        long = (a.vehicle === 'cargo' || a.vehicle === 'petal' ? 3.24 : 2.54);
      if (abs(dx) >= width || abs(gap) >= long) return;
      const side = dx > 0 || dx === 0 && a.index < b.index ? 1 : -1;
      const faster = a.speed >= b.speed ? a : b,
        loser = faster === a ? b : a;
      const force = limit(abs(a.speed - b.speed) * .183, 0, 1),
        id = a.index * 5 + b.index;
      // 分离持续接触的模型，冲量有冷却。不会把人机改写到玩家身后。
      const nudge = width - abs(dx),
        wa = faster === a ? .5 - .29 * force : .5 + .29 * force;
      const bound = c => c.vehicle === 'wave' ? 5.25 : c.vehicle === 'ray' ? 5.7 : 5.86;
      const aCut = min(bound(a) + a.x * side, nudge * wa),
        bCut = min(bound(b) - b.x * side, nudge - aCut);
      a.x = limit(a.x - side * (nudge - bCut), -bound(a), bound(a));
      b.x += bCut * side;
      if (time < (pairs.get(id) ?? -1)) return;
      pairs.set(id, time + 1.43);
      const sign = loser === b ? side : -side;
      const push = 3.4 + force * 7.9;
      loser.shove = sign * push;
      faster.shove = -sign * (2.3 - force * 1.3);
      loser.speed *= .957 - .105 * force;
      faster.speed *= .989;
      loser.hit = .235 + .17 * force;
      loser.shake = 1;
      faster.shake = .52;
      a.hits++;
      b.hits++;
      if (a === p || b === p) emit('contact', {
        other: (a === p ? b : a).name,
        win: faster === p,
        force
      })
    }

    function solve() {
      rolling += (p.speed / vmax - rolling) * dt * 4.65;
      for (const a of cars) run(a);
      for (let step = 0; step < 3; step++)
        for (let i = 0; i < 4; i++)
          for (let j = i + 1; j < 5; j++) separate(cars[i], cars[j]);
      order.sort((a, b) => a.finish !== null || b.finish !== null ? (a.finish ?? Infinity) - (b.finish ?? Infinity) || a.index - b.index : b.d - a.d || a.index - b.index);
      time += dt;
      if (section + 1 < sections.length && p.d >= sections[section + 1][0]) {
        section++;
        emit('area', sections[section][1])
      }
      if (p.finish !== null) {
        done = true;
        const rank = order.indexOf(p) + 1;
        instances.set(handle, Object.freeze({
          vehicle,
          ms: Math.round(p.finish * 1000),
          rank
        }));
        emit('finish', rank)
      }
    }

    function advance(seconds) {
      if (!Number.isFinite(seconds) || seconds < 0 || done) return;
      carry += seconds * hz;
      while (carry >= 1 - 1e-7 && !done) {
        carry--;
        solve()
      }
    }
    handle = {
      p,
      cars,
      keys,
      release,
      advance,
      kick,
      get target() {
        return closest()
      },
      trick: kind => trick(p, kind),
      get order() {
        return order
      },
      get done() {
        return done
      },
      get elapsed() {
        return p.finish ?? time
      },
      get rank() {
        return order.indexOf(p) + 1
      },
      get area() {
        return sections[section][1]
      }
    };
    instances.set(handle, vehicle);
    return handle
  }
  return Object.freeze({
    day,
    status,
    valid,
    length,
    ramps,
    turn,
    point,
    make,
    fresh,
    finish,
    stock,
    riders,
    challenge,
    prizes,
    sections,
    bends
  })
})();
if (typeof module === 'object' && module.exports) module.exports = Cup27;

;
