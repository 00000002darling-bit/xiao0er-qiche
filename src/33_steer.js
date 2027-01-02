// src/steer.js


// 每根手指按落点分区，直到抬起都不换职责。计时由游戏时钟驱动，后台和暂停不残留指令。
function touchSteering(sim, pressing) {
  const {
    s
  } = sim, screen = get('screen'), summon = get('summon'), touch = get('touch');
  const isTouch = () => mobileInput() && saveData.touchMode !== 'buttons';
  let left = null,
    right = null,
    special = null;

  function configure() {
    const enabled = isTouch() && !get('play').classList.contains('arrange');
    get('play').classList.toggle('swipe', enabled);
    touch.setAttribute('aria-hidden', String(enabled));
    summon.setAttribute('aria-label', '召唤鹤望兰');
    get('summonName').textContent = '召唤';
    document.body.classList.toggle('handset', mobileInput())
  }

  function reset() {
    if (right?.held && !pressing('boost')) sim.release();
    left = right = special = null;
    s.brakePulse = 0;
    s.target = undefined
  }
  const minSize = () => min(innerWidth, innerHeight);
  const yMin = () => clamp(minSize() * .071, 22, 39);

  function start(e) {
    if (s.mode !== 'ride' || e.button > 0) return;
    const slide = isTouch(),
      via = e.currentTarget === summon;
    if (via) {
      if (get('play').classList.contains('arrange')) return;
      e.preventDefault();
      e.stopPropagation();
      sim.summon();
      return
    }
    const side = via ? 'summon' : !slide || e.clientX < innerWidth * .5 ? 'move' : 'action';
    if (side === 'move' && left || side === 'action' && right || via && special) return;
    const g = {
      id: e.pointerId,
      ox: e.clientX,
      oy: e.clientY,
      x: e.clientX,
      y: e.clientY,
      base: s.x,
      t: s.t,
      phase: s.phase,
      edge: 0,
      slide,
      act: '',
      drag: false,
      held: false,
      at: performance.now()
    };
    if (e.cancelable && slide) e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {}
    if (via) special = g;
    else if (side === 'move') left = g;
    else right = g
  }

  function move(e) {
    if (s.mode !== 'ride') return;
    const g = [left, right, special].find(a => a?.id === e.pointerId);
    if (!g) return;
    g.x = e.clientX;
    g.y = e.clientY;
    const dx = g.x - g.ox,
      dy = g.y - g.oy;
    if (g === special) {
      if (!g.act && dy < -yMin() * .8 && s.drive.scissors) {
        g.act = 'summon';
        sim.summon()
      }
      return
    }
    if (g === right) {
      g.edge = max(g.edge, abs(dx), abs(dy));
      if (!g.act && abs(dy) >= yMin() && abs(dy) >= abs(dx) * .65) {
        if (g.held && !pressing('boost')) sim.release();
        g.held = false;
        if (dy < 0) {
          g.act = 'jump';
          sim.jump()
        } else {
          g.act = 'brake';
          if (s.phase === 'road') {
            s.brakePulse = .45;
            s.drive.cancelTap()
          }
        }
      }
      return
    }
    if (!g.slide) {
      if (!g.act && dy < -max(23, innerHeight * .046) && abs(dy) > abs(dx) * .721) {
        g.act = 'jump';
        sim.jump()
      }
      if (abs(dx) > 4) s.target = clamp(g.base + dx * 15.27 / minSize(), -fullSide, fullSide);
      return
    }
    if (!g.drag && abs(dx) > clamp(minSize() * .019, 6, 13)) {
      g.drag = true;
      g.ox += Math.sign(dx) * 4;
      g.base = s.x
    }
    if (g.drag) {
      const from = g.base + (g.x - g.ox) * 18.2 / minSize();
      s.target = clamp(from, -fullSide, fullSide);
      if (from !== s.target) {
        g.base = s.target;
        g.ox = g.x
      }
    }
  }

  function end(e) {
    const cancel = e.type !== 'pointerup',
      id = e.pointerId;
    if (!cancel) move(e);
    if (special?.id === id) {
      if (!cancel && !special.act && s.mode === 'ride' && s.drive.scissors && abs(special.x - special.ox) < 30 && abs(special.y - special.oy) < 30) sim.summon();
      special = null;
      return
    }
    if (right?.id === id) {
      const g = right;
      right = null;
      if (g.held && !pressing('boost')) sim.release();
      if (NYStory.active && g.act === 'brake' && s.distance > 775) {
        s.brakePulse = 0;
        if (cancel) {
          s.slide27.side = 0;
          s.slide27.power = 0;
          s.slide27.carry = 0
        }
        return
      }
      if (cancel || s.mode !== 'ride') {
        s.brakePulse = 0;
        return
      }
      if (g.act === 'brake' && s.phase === 'road') s.brakePulse = .38;
      if (!g.act && g.phase === 'road' && s.phase === 'road' && g.edge < yMin() * .85 &&
        (!g.held || s.t - g.t < .31) && !pressing('boost')) s.drive.tap();
      return
    }
    if (left?.id === id) {
      const g = left;
      left = null;
      if (cancel) {
        s.target = undefined;
        return
      }
      if (g.slide && g.drag && s.mode === 'ride') {
        const dx = g.x - g.ox;
        if (performance.now() - g.at < 355 && abs(dx) >= clamp(minSize() * .039, 11, 26) && abs(dx) < minSize() * .16) {
          const dir = Math.sign(dx);
          if (s.cityRun && s.phase === 'road') s.target = clamp(Math.round(g.base / 3.18) + dir, -1, 1) * 3.18;
          else s.target = clamp(g.base + dir * max(2.14, abs(dx) * 18.2 / minSize()), -fullSide, fullSide)
        }
      }
    }
  }

  function draw() {
    if (!right || s.mode !== 'ride' || s.phase !== 'road') return;
    if (right.act === 'brake') s.brakePulse = max(s.brakePulse, .23);
    if (!right.held && !right.act && right.edge < yMin() * .69 && s.t - right.t >= .135 && right.phase === 'road') {
      right.held = true;
      sim.boost()
    }
  }
  screen.addEventListener('pointerdown', start);
  summon.addEventListener('pointerdown', start);
  window.addEventListener('pointermove', move);
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) window.addEventListener(n, end);
  summon.onclick = e => {
    if (!isTouch() || e.detail === 0) sim.summon()
  };
  window.addEventListener('resize', () => {
    reset();
    configure()
  });
  configure();
  return {
    configure,
    draw,
    reset,
    isTouch,
    holdingBoost: () => !!right?.held
  }
}


// 画面中的危机提示与实时后视镜共享窗口。亮条沿着蓄力进度走，目标锁定后位置不再更新。
function huntHUD(sim) {
  const s = sim.s,
    el = get('hunt');
  const write = (id, v) => {
    const b = get(id);
    if (b.textContent !== v) b.textContent = v
  };

  function draw() {
    const a = s.hunt;
    if (s.race) {
      const r = s.race,
        inLane = r.cars.some(c => abs(c.x - s.x) < c.w + .44 && c.d < s.d + 2.64);
      el.classList.remove('hidden');
      el.classList.toggle('rearOn', r.rear);
      el.classList.toggle('front', !r.rear);
      el.classList.remove('winding', 'cameo');
      el.dataset.state = r.exit === 'hit' || !r.exit && inLane ? 'strike' : 'safe';
      el.style.opacity = r.exit ? clamp((1.21 - r.tail) * 2.76) : 1;
      const arrow = '逼近中';
      const cue = r.exit ? (r.exit === 'hit' ? '被追上了！' : r.exit === 'clear' ? '避让成功' : '甩开车队') :
        (!inLane ? '保持路线' : r.fleet && s.speed > 29.4 ? '正在甩开' : arrow);
      write('huntInfo', (r.fleet ? '车队' : '小黄') + ' · ' + cue);
      write('gap', r.gap > 0 ? Math.ceil(r.gap) + ' m' : '超车中');
      get('pressure').style.transform = 'scaleX(' + clamp(1 - (r.gap - 2) / 19) + ')';
      return
    }
    if (!a) {
      el.classList.add('hidden');
      return
    }
    el.classList.remove('front', 'cameo');
    const lock = a.mode === 'wind' || a.mode === 'leap';
    const held = lock && abs(s.x - a.lockX) < 1.48 && s.jump < .87;
    const danger = lock && held,
      trip = a.mode === 'out';
    const hint = '锁定';
    const showAway = a.mode === 'out' && ['sprint', 'dodge', 'rescue', 'lost'].includes(a.exit);
    const warning = lock ? (held ? '即将扑击！' : s.jump > .87 ? '空中闪避' : '保持路线') : a.mode === 'miss' ? '扑空了！' : trip ? (showAway ? '逃脱成功' : a.exit === 'blocked' ? '护盾挡住了' : '被追上了！') :
      a.mode === 'turn' ? '它追上来了！' :
      a.stumble ? '它追近了！' : a.age < 1.98 && a.cause === 'noise' ? '撞击声引来了叫龙' : a.age < 1.62 && a.cause === 'cross' ? '它掉头追来了！' :
      a.gap > 17 ? '拉开距离！' : a.miss ? '小心第二扑' : s.drive.boost ? '正在甩开' : '叫龙追击';
    el.dataset.state = danger ? 'strike' : lock || showAway || a.mode === 'miss' ? 'safe' : 'run';
    el.classList.toggle('winding', lock);
    el.classList.toggle('rearOn', a.rear && !(a.shot > 0 && saveData.cameo !== false));
    el.style.opacity = trip ? clamp((1.3 - a.clock) * 3.31) : 1;
    const gauge = lock ? (a.mode === 'leap' ? 1 : a.warning) : clamp((a.far - a.gap) / (a.far - 3.62));
    get('pressure').style.transform = 'scaleX(' + gauge + ')';
    write('huntInfo', warning);
    write('gap', (a.rear ? max(0, Math.round(a.gap)) + ' m' : '逼近中'));
    write('cueCount', a.miss > 0 ? '2 / 2' : '1 / 2');
    get('hunt').setAttribute('aria-label', warning)
  }
  return {
    draw
  }
}

;
