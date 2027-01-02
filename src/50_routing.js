// src/routing.js

// 三段式预判。每道横截面给出可达横向位置区间，按到达时间而非物体的生成顺序排列。
const fullSide = half - .67,
  lanes = [-3.41, -1.736, 0, 1.736, 3.41],
  VBASE = Tune.cruise / 3.6,
  VMAX = RideDrive.throttleKmh / 3.6;
const topPace = s => s.drive.roadMax / 3.6;
const roadWarning = a => Math.max(19, (VMAX - Math.min(0, a.vs || 0)) * Tune.reaction + a.l + 1.2);
const canJumpOver = a => a.h < 1.3 || a.key === 'sheep';

function futureX(a, t) {
  if (a.herd) return 0; // 横穿牲畜在车辆经过时占据中央车道。
  if (a.weave) return a.x0 + (a.x1 - a.x0) * smooth((a.age + t - a.weave) / 1.35);
  if (a.crossAt) return a.x0 + a.vx * max(0, a.age + t - a.crossAt);
  return a.x + a.vx * t;
}

function routeThreat(a) {
  return !a.manual && !a.item && !a.hit && !a.fun && !a.deflected && !a.debris && !a.pass && !a.flee
}

function blockedAt(a, s, v) {
  if (!routeThreat(a) || v - a.vs < .2) return null;
  const z = a.d - s.d,
    halfZ = a.l + max(.78, (s.drive?.vehicleLength || 1) * .685 + .03),
    dt = (v - a.vs);
  if (z < -halfZ) return null;
  const enter = max(0, (z - halfZ) / dt),
    exit = (z + halfZ) / dt;
  if (enter > 12) return null;
  const l = futureX(a, enter),
    r = futureX(a, exit),
    halfX = a.w + max(.51, (s.drive?.vehicleWidth || 1) * .423 + .048);
  if (canJumpOver(a) && s.launch > 0 && exit < Tune.flight) {
    const high = t => {
      let f = clamp((s.launch + t - .049) / Tune.flight);
      return Tune.jumpHeight * 4 * f * (1 - f) > a.h + .04
    };
    if (high(enter) && high(exit)) return null
  }
  return {
    lo: min(l, r) - halfX,
    hi: max(l, r) + halfX,
    enter,
    exit,
    a
  }
}
// 不假定玩家还有冲刺、护盾或跳跃。保留同一条连续可达路径。
// 返回的 path[0] 也供地面小车寻路。障碍占用整个纵向重合时间窗。
function predictRoute(s, objects, v = VMAX, x = s.x, used = false, strict = true) {
  const spans = [];
  for (const a of objects) {
    const q = blockedAt(a, s, v);
    if (q && q.hi >= -fullSide && q.lo <= fullSide) spans.push(q)
  }
  spans.sort((a, b) => a.enter - b.enter);
  if (!spans.length) return {
    ok: true,
    path: [],
    first: x
  };
  let nodes = [{
      x,
      cost: 0,
      prev: null
    }],
    at = 0,
    index = 0;
  const options = [-4.3, -3.41, -2.55, -1.736, -.87, 0, .87, 1.736, 2.55, 3.41, 4.3, x];
  for (let n = 0; n < spans.length;) {
    const first = spans[n],
      group = [first];
    let until = first.exit;
    n++;
    while (n < spans.length && spans[n].enter <= until + .241) {
      group.push(spans[n]);
      until = max(until, spans[n].exit);
      n++
    }
    const turn = Tune.turn + (s.drive?.chassis || 0) * .56 + min(2.8, (s.drive?.growth || 0) * .35);
    const space = max(0, first.enter - at - (index++ === 0 ? (strict ? .295 : .141) : .189)) * turn * .915;
    const next = [];
    for (const tx of options) {
      if (group.some(q => q.lo < tx && q.hi > tx)) continue;
      let best = null,
        cost = Infinity;
      for (let p of nodes) {
        const dx = abs(tx - p.x);
        if (dx > space + .001) continue;
        let margin = group.reduce((m, q) => min(m, max(q.lo - tx, tx - q.hi)), .42);
        let c = p.cost + dx + .067 * abs(tx) + (.42 - margin) * .81;
        if (c < cost) {
          best = p;
          cost = c
        }
      }
      if (best) next.push({
        x: tx,
        cost,
        prev: best,
        eta: first.enter,
        until
      })
    }
    if (!next.length) return {
      ok: false,
      problem: group.map(q => q.a),
      eta: first.enter,
      first: x
    };
    nodes = next;
    at = until
  }
  let best = nodes.reduce((a, b) => a.cost < b.cost ? a : b);
  if (!used) return {
    ok: true
  };
  let path = [];
  while (best.prev) {
    path.unshift({
      x: best.x,
      eta: best.eta,
      until: best.until
    });
    best = best.prev
  }
  return {
    ok: true,
    path,
    first: path[0].x
  }
}

function canReserveLanding(s, obs, worldBusy = false) {
  const phase = s.drive.phase;
  if (!['flight', 'hover'].includes(phase) || s.drive.phaseLeft > 2.00001 || worldBusy) return null;
  const from = s.d + s.drive.landingMetres(),
    to = from + Math.max(82, topPace(s) * 2.06);
  // 包含回程减速的落座时刻，不按本帧最高时速外推。
  const arrival = s.drive.phaseLeft + 1.2;
  // 接应已占用前方路段，未生成的空路口也可直接作为落点。
  for (let a of obs) {
    if (!routeThreat(a)) continue;
    const start = a.d + a.vs * arrival,
      end = start + a.vs * 2.1;
    if (min(start, end) - a.l <= to && max(start, end) + a.l >= from - 3) return null
  }
  return {
    from,
    to,
    through: to + 8
  }
}

;
