// src/quests.js

// 补给和委托共用一次性结算，地点用绝对道路米数。发动鹤望兰前可主动放弃路边委托。
const questPay = {
  child: 3,
  grandma: 3,
  pig: 4,
  cell: 5
};

function questReserved(s, d) {
  const q = s.errand;
  if (!q || q.phase === 'fail') return false;
  if (q.phase === 'finish') return q.kind === 'grandma' && d >= s.d - 4 && d <= q.d + max(31, s.speed * 1.52);
  if (q.phase === 'wait') return abs(d - q.startD) < max(29, s.speed * .93);
  if (q.kind === 'cell') return abs(q.d - d) < 18 || q.cells.some(c => !c.passed && abs(c.d - d) < max(23, s.speed * .66));
  if (q.kind === 'pig' && abs(q.startD - d) < 25) return true;
  return abs(q.d - d) < (q.kind === 'child' ? 26 : max(36, s.speed * .97))
}

function roadQuests({
  s,
  seed,
  events,
  bank,
  duel,
  react,
  reward,
  view
}) {
  const rand = rng((Math.imul(seed ^ 0x5c43de97, 1597334677) ^ 0x46432113) >>> 0);
  const quota = !s.cityRun ? 0 : rand() < .08 ? 0 : rand() < .56 ? 2 : 1,
    chosen = new Set();
  let next = rand() < .47 ? 472 + rand() * 264 : 1340 + rand() * 778,
    quiet = 0;
  const actors = view?.scene ? makeQuestActors(view) : null;

  function start(kind) {
    const side = rand() > .5 ? 1 : -1,
      v = s.drive.sprint / 3.6;
    chosen.add(kind);
    s.missionCount++;
    s.missionBusy = true;
    next = s.distance + 1860 + rand() * 1750;
    quiet = s.roadTime + 39 + rand() * 24;
    if (kind === 'race') {
      duel.start();
      return
    }
    const px = side * 3.53,
      at = s.d + max(98, v * 2.88);
    // 任务生成时，清出已经布在接人位置上的守卫，避免高亮光环里出现伤害区。
    if (kind === 'child' || kind === 'grandma')
      for (let j = (s.nightPack?.length || 0) - 1; j >= 0; j--) {
        const guard = s.nightPack[j];
        if (abs(guard.d - at) < max(30, v) && guard.side === side) s.nightPack.splice(j, 1)
      }
    const q = s.errand = {
      kind,
      phase: kind === 'child' || kind === 'grandma' ? 'wait' : 'chase',
      time: 0,
      d: at,
      x: px,
      startD: at,
      startX: px,
      side,
      limit: 16,
      cells: [],
      taken: 0,
      beep: 0
    };
    if (kind === 'pig') {
      q.startD = s.d + max(41, v * 1.45);
      q.x = -side * 1.38;
      q.d = s.d + max(58, v * 1.76);
      q.limit = 13
    }
    if (kind === 'cell') {
      const gap = max(55, v * 1.34);
      for (let i = 0; i < 5; i++) q.cells.push({
        d: at + i * gap,
        x: [-2.94, 0, 2.94, 0, -2.94][i] * side,
        passed: false,
        taken: false
      });
      q.d = at + gap * 5;
      q.x = 0;
      q.limit = 13.7
    }
    events('dispatch', kind)
  }

  function stop(success) {
    const q = s.errand;
    if (!q || q.phase === 'finish' || q.phase === 'fail') return;
    q.phase = success ? 'finish' : 'fail';
    q.time = 0;
    if (success) {
      s.jobs++;
      bank(q.kind);
      reward(160 * questPay[q.kind], '委托完成');
      react('proud', true)
    } else {
      quiet = max(quiet, s.roadTime + 28)
    }
    events(success ? 'delivered' : 'jobMiss', q.kind)
  }

  function tick(dt) {
    const q = s.errand;
    s.missionBusy = !!(s.duel || q);
    if (!q) {
      if (s.missionBusy || s.missionCount >= quota || s.distance < next || s.roadTime < quiet || s.mode !== 'ride' || s.phase !== 'road' || s.stun || s.hunt || s.race || s.beast || s.fork || s.crossPriority || s.d < s.noSpawn || s.drive.invulnerable) return;
      const space = s.nextFork - s.d;
      if (space < max(600, s.drive.sprint / 3.6 * 13.8)) return;
      const farm = s.region === 'farm',
        pool = (farm ? ['pig', 'pig', 'pig', 'cell', 'child'] : ['child', 'grandma', 'race', 'cell']).filter(k => !chosen.has(k));
      if (pool.length) start(pool[Math.floor(rand() * pool.length)]);
      return
    }
    q.time += dt;
    if (q.phase === 'finish' || q.phase === 'fail') {
      if (q.kind === 'grandma' && q.phase === 'finish') q.d += dt * (s.speed + 1 + q.time * 3);
      if (q.time > (q.phase === 'finish' ? 2.18 : 1.5)) {
        s.errand = null;
        s.missionBusy = false;
        quiet = max(quiet, s.roadTime + 22)
      }
      return
    }
    if (s.phase !== 'road' || s.fork) {
      q.airExit = s.phase !== 'road';
      stop(false);
      return
    }
    const speed = s.drive.sprint / 3.6;
    if (q.phase === 'wait') {
      const left = q.startD - s.d;
      if (left < 2.8 && left >= -1.28 && abs(s.x - q.startX) < 1.54 && s.jump < .51) {
        q.phase = 'ride';
        q.time = 0;
        q.x = q.kind === 'child' ? 0 : -q.side * 2.88;
        q.d = s.d + (q.kind === 'child' ? max(252, speed * 6.68) : max(119, speed * 2.71));
        q.limit = q.kind === 'child' ? 12 : 14;
        events('onBoard', q.kind);
        react('joy')
      } else if (left < -1.28) stop(false);
      return
    }
    if (q.time > q.limit) {
      stop(false);
      return
    }
    if (q.kind === 'child') {
      if (s.d >= q.d - 3) stop(true);
      return
    }
    if (q.kind === 'cell') {
      for (const c of q.cells) {
        const z = c.d - s.d;
        if (c.passed || z > 1.56) continue;
        if (abs(s.x - c.x) < 1.37 && z >= -1.74) {
          q.taken++;
          c.taken = c.passed = true;
          events('powerCell', q.taken)
        } else if (z < -1.74) c.passed = true
      }
      if (s.d >= q.d - 3) stop(q.taken >= 4);
      return
    }
    const nana = q.kind === 'grandma',
      before = q.d - s.d + s.speed * dt;
    if (!nana) q.x = -q.side * (1.94 * sin(q.time * 1.41 + .79) + .68 * sin(q.time * .45));
    if (nana && q.time >= q.beep) {
      events('siren');
      q.beep += 1.48
    }
    const approach = min(speed * (nana ? .596 : .665), s.drive.cruise / 3.6 + speed * .258);
    const lock = nana ? 3.48 : 1.56,
      contact = abs(q.x - s.x) < (nana ? 1.48 : 1.15) && s.jump < .53;
    q.d += dt * approach;
    if (q.d - s.d <= lock && contact && before >= -1.45) {
      q.d = s.d + lock;
      stop(true)
    } else if (q.d - s.d < -2.06) stop(false)
  }
  return {
    tick,
    render() {
      actors?.render(s)
    },
    clear() {
      actors?.clear();
      s.errand = null;
      s.missionBusy = false
    }
  }
}


;
