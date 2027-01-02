// src/cup_ui.js
// 初日杯是菜单级活动。比赛时冻结原模拟，不生成经典局次、消耗道具或调用飞行入口。
function makeCupUI(view, sim, renderer, sound, hud, festival) {
  const C = Cup27,
    P = rideProfile,
    s = sim.s,
    $ = get,
    root = $('cup');
  const text = (id, value) => {
    const o = $(id),
      v = String(value);
    if (o.textContent !== v) o.textContent = v
  };
  const toggle = (id, shown) => {
    $(id).hidden = !shown
  };
  const active = () => !!page,
    stopped = () => RideStorage.closed || RideStorage.reason;
  const available = () => !stopped() && s.mode === 'menu' && !hud.dialog && !hud.layout.active && !hud.shop.opened && !hud.platform.open() && !festival.busy() && !document.hidden;
  const time = t => {
    const v = Math.round(t * 100),
      two = x => String(x).padStart(2, '0');
    return two(Math.floor(v / 6000)) + ':' + two(Math.floor(v / 100) % 60) + '.' + two(v % 100)
  };
  const dateText = day => {
    const n = new Date(day * 86400000);
    return (n.getUTCMonth() + 1) + ' 月 ' + n.getUTCDate() + ' 日'
  };
  let page = '',
    before = '',
    scene, race, token = null,
    receipt = null,
    vehicles = [],
    which = 0,
    count = 0,
    lastCount = 0,
    radioEnd = 0,
    radioNext = 0,
    note = '',
    noteTime = 0,
    prepared = false,
    loginDay = null,
    loginCheck = 0,
    announce = '',
    stampEnd = 0,
    opening = 0,
    finishClock = 0,
    cachedWidth = 0,
    cachedHeight = 0;
  let loginPending = null,
    session = 0,
    paidTone = false;
  const names = [],
    keys = new Set(),
    points = new Map(),
    fx = $('cupParticles'),
    q = fx.getContext('2d');
  const held = [...$('cupPads').querySelectorAll('button')];
  for (const {
      name,
      hex
    }
    of C.riders.slice(1)) {
    const o = document.createElement('span');
    o.textContent = name;
    o.style.setProperty('--rider', hex);
    o.hidden = true;
    $('cupNames').appendChild(o);
    names.push(o)
  }

  function menuNote() {
    const row = P.state.nyCup27,
      check = C.status(row);
    text('cupToday', P.dirty ? '奖励待保存' : P.blocked ? '存档受保护' : check.claimed ? '今日已领 +10' : check.can ? '登录领 10 金币' : '检查设备日期');
    text('wallet', comma(P.state.wallet))
  }

  function login() {
    if (!prepared || stopped() || hud.platform.open() || document.hidden) return;
    const day = C.day(),
      r = loginPending;
    if (r && !r.saved) P.flush();
    if (r && !r.saved && P.dirty) {
      menuNote();
      return
    }
    const op = r?.saved ? r : P.cupLogin();
    if (!op || !op.saved) {
      loginPending = op;
      menuNote();
      return
    }
    if (op.ok && op.value > 0) announce = '每日签到　金币 +10' + (op.first ? '　·　首金驾驶服已解锁' : '');
    loginPending = null;
    loginDay = r ? null : day;
    menuNote()
  }

  function ready() {
    prepared = true;
    if (available()) login()
  }

  function peek(dt) {
    if (!prepared || !available()) return;
    loginCheck -= dt;
    if (loginCheck <= 0) {
      if (loginDay !== C.day()) login();
      loginCheck = loginDay === null ? 1.5 : 4
    }
    if (announce) {
      text('cupToast', announce);
      stampEnd = 4;
      announce = '';
      toggle('cupToast', true);
      sound.play('credit', {
        value: 1
      })
    }
    if (stampEnd > 0) {
      stampEnd -= dt;
      if (stampEnd <= 0) toggle('cupToast', false)
    }
  }

  function calendar() {
    login();
    const st = C.status(P.state.nyCup27),
      problem = P.dirty || P.blocked;
    text('cupDate', dateText(C.day()) + '　·　累计签到 ' + st.count + ' 天');
    text('cupDailyStatus', problem ? '待保存' : st.claimed ? '今日已领' : st.can ? '今日奖励' : '日期异常');
    text('cupClaim', problem ? P.issue || '奖励保存中' : st.claimed ? '今日 10 枚已到账' : st.can ? '稍后重新进入即可签到' : '请检查设备日期');
    text('cupTotal', problem ? '' : '累计 ' + st.count * 10 + ' 枚')
  }

  function change(key) {
    page = key;
    root.hidden = !key;
    root.dataset.cup = key;
    toggle('cupLoading', key === 'loading');
    toggle('cupCalendar', key === 'calendar');
    toggle('cupGrid', key === 'grid');
    toggle('cupTrack', ['race', 'count', 'pause', 'flag'].includes(key));
    toggle('cupBreak', key === 'pause');
    toggle('cupFinish', key === 'result');
    document.activeElement?.blur()
  }

  function showCup(key) {
    if (!prepared || active() || !available()) return;
    sound.unlock();
    sim.clearInput();
    s.mode = 'cup';
    $('landing').inert = true;
    show('landing', false);
    $('effects').hidden = true;
    if (key === 'calendar') {
      cachedWidth = 0;
      calendar();
      change(key)
    } else lobby()
  }

  function home() {
    if (!active()) return;
    opening++;
    release();
    P.cupCancel();
    token = receipt = null;
    if (P.dirty) P.flush();
    s.mode = 'menu';
    change('');
    $('landing').inert = false;
    show('landing', true);
    $('effects').hidden = false;
    view.resize();
    sound.play('menu');
    menuNote();
    queueMicrotask(() => hud.platform.menu())
  }

  function manual() {
    const touch = mobileInput(),
      swipe = touch && saveData.touchMode === 'swipe';
    const lines = touch ? (swipe ? [
      ['转向', '左半屏左右滑，右手长按加速，点侧踢'],
      ['漂移', '滑向弯内，右手下滑按住，满后松手'],
      ['飞坡', '腾空后上滑前翻，横滑侧翻']
    ] : [
      ['转向', '左右转向，按闪电加速，点侧踢'],
      ['漂移', '弯内方向 + 漂移，蓄满松漂移'],
      ['飞坡', '腾空后点前翻，点左右键侧翻']
    ]) : [
      ['转向', 'A/D 转向，Shift 加速，空格侧踢'],
      ['漂移', '弯内方向 + S，蓄满松开 S'],
      ['飞坡', '空格前翻，A / D 侧翻，自动回正']
    ];
    for (const el of root.querySelectorAll('.cupManual')) el.innerHTML = lines.map(([a, b]) => '<p><b>' + a + '</b> ' + b + '</p>').join('');
    root.classList.toggle('swiping', swipe);
    root.classList.toggle('hasTouch', touch)
  }

  function lobby() {
    const ticket = ++opening;
    release();
    P.cupCancel();
    P.sync();
    token = receipt = null;
    const career = fcProfile(P.state);
    vehicles = fcVehicles.filter(v => career.got[v.id]);
    which = max(0, vehicles.findIndex(v => v.id === career.ride));
    change('loading');
    manual();
    toggle('cupIssue', false);
    // 让浏览器先画出加载状态，创建完成后复用全部静态路段和车手。
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (ticket !== opening || page !== 'loading') return;
      try {
        if (!scene) scene = makeCupScene(renderer);
        select(0);
        change('grid')
      } catch (error) {
        console.error(error);
        home();
        text('cupToast', '赛车加载失败，请重新打开游戏');
        toggle('cupToast', true);
        stampEnd = 4
      }
    }))
  }

  function select(delta) {
    which = (which + vehicles.length + delta) % vehicles.length;
    const v = vehicles[which];
    race = C.make({
      vehicle: v.id,
      seed: Math.floor(Math.random() * 4294967296),
      signal
    });
    scene.equip(race);
    manual();
    text('cupBalance', comma(P.state.wallet));
    text('cupCar', v.name);
    text('cupClass', '原厂 ' + Math.round(C.stock(v.id)) + ' km/h · 禁用机甲');
    $('cupPrev').hidden = $('cupNext').hidden = vehicles.length < 2;
    $('cupRivals').innerHTML = C.riders.slice(1).map((a, i) => '<div style="--rider:' + a.hex + '"><b>' + a.name + '</b><span>' + a.role + '</span></div>').join('');
    toggle('cupIssue', false)
  }

  function go() {
    if (!['grid', 'pause', 'result'].includes(page)) return;
    sound.unlock();
    release();
    if (page !== 'grid') select(0);
    token = P.cupBegin(race.p.vehicle, race);
    if (!token) {
      change('grid');
      text('cupIssue', P.issue || '保存暂不可用，请稍后重试');
      toggle('cupIssue', true);
      return
    }
    receipt = null;
    paidTone = false;
    session++;
    count = 3;
    lastCount = 0;
    radioEnd = radioNext = noteTime = finishClock = 0;
    toggle('cupRadio', false);
    toggle('cupTip', false);
    toggle('cupBoostMsg', false);
    root.classList.remove('inAir', 'impact', 'drift');
    sound.play('begin');
    change('count');
    startCount()
  }

  function startCount() {
    toggle('cupCount', true);
    if (lastCount !== Math.ceil(count)) {
      lastCount = Math.ceil(count);
      text('cupCount', lastCount);
      sound.play('duelCount')
    }
  }

  function pause() {
    if (!['race', 'count'].includes(page)) return;
    before = page;
    release();
    change('pause');
    sound.play('pause');
    text('cupBreakInfo', race.area + '　·　第 ' + race.rank + ' 名　·　剩 ' + Math.ceil(C.length - race.p.d) + ' m');
    manual()
  }

  function resume() {
    if (page === 'pause') {
      sound.unlock();
      release();
      change(before)
    }
  }

  function back() {
    if (page === 'race' || page === 'count') pause();
    else if (page === 'pause') resume();
    else if (page === 'flag') results();
    else home()
  }

  function receiptText() {
    const r = receipt,
      valid = !!(r?.ok && r.saved);
    text('cupPay', valid ? (r.value ? '金币 +' + r.value : '本场未登台') : r && !r.ok ? '记录已变动，未重复结算' : '尚未保存，请保留本页');
    text('cupPocket', valid ? '余额 ' + comma(P.state.wallet) + ' 枚' : P.issue || '请稍后重试');
    toggle('cupTrySave', !valid && (!r || r.ok));
    $('cupAgain').disabled = !valid && !!r?.ok;
    if (valid && r.value > 0 && !paidTone) {
      paidTone = true;
      sound.play('cupPayout')
    }
  }

  function settle() {
    if (page !== 'race' || !race.done) return;
    // 出现冲线画面之前先提交，缩后台或重复点击结算面板都不能二次发奖。
    release();
    receipt = P.cupFinish(token, race);
    change('flag');
    text('cupCount', '冲线！');
    toggle('cupCount', true);
    toggle('cupRadio', false);
    toggle('cupBoostMsg', false);
    toggle('cupTip', false);
    sound.play(race.rank < 4 ? 'nyFire' : 'duelLost');
    finishClock = 0
  }

  function results() {
    if (page !== 'flag') return;
    const p = race.p;
    change('result');
    text('cupMedal', ['', '冠军！', '亚军！', '季军！', '第 4 名', '第 5 名'][race.rank]);
    text('cupDetail', '用时 ' + time(race.elapsed) + '　·　漂移 ' + p.slide27.spent + '　·　特技 ' + p.stunts + '　·　漂移分 ' + p.score + '　·　踢中 ' + p.kicks);
    $('cupStandings').replaceChildren(...race.order.map((a, i) => {
      const row = document.createElement('div');
      if (a === p) row.className = 'mine';
      const car = fcVehicles.find(v => v.id === a.vehicle);
      row.innerHTML = '<b>' + (i + 1) + '</b><strong style="color:' + a.hex + '">' + a.name + (a === p ? ' · 你' : '') + '</strong><span>' + car.name + '</span><small>' + (a.finish === null ? '余 ' + Math.ceil(C.length - a.d) + ' m' : time(a.finish)) + '</small>';
      return row
    }));
    receiptText()
  }
  const speak = (i, line, force = false) => {
    if (!race || !force && radioNext > race.elapsed) return;
    const panel = $('cupRadio'),
      a = race.cars[i];
    panel.style.setProperty('--rider', a.hex);
    panel.children[0].textContent = a.name;
    panel.children[1].textContent = line;
    radioEnd = race.elapsed + 2.54;
    radioNext = race.elapsed + 5.4;
    toggle('cupRadio', true);
    sound.play('cupTalk', i)
  };

  function tell(msg, dur = 1.1) {
    note = msg;
    noteTime = race.elapsed + dur
  }

  function signal(key, v) {
    switch (key) {
      case 'area':
        if (v === '海鸥跳台') speak(4, '看我转一圈！');
        if (v === '风车湾') speak(2, '嘿，弯心是我的啦！');
        if (v === '雪松岭') speak(3, '山顶有热乎的年糕吗？');
        if (v === '云上长桥') speak(4, '这次一起飞吧！');
        if (v === '灯火街') speak(1, '最后两个弯了！');
        break;
      case 'launch':
        // 起跳前已经按住的方向不充当空中特技。滑动模式从当前触点重新量距离。
        for (const p of points.values()) {
          p.tx = p.cx;
          p.ty = p.cy;
          p.tricked = false
        }
        sound.play('jump');
        break;
      case 'land':
        sound.play('land');
        if (v) {
          tell('稳稳落地 · 加速 +1.55 s', 1.37);
          sound.play('nitro')
        }
        break;
      case 'trick':
        sound.play('rise');
        break;
      case 'nyDrift':
        sound.play(key);
        break;
      case 'kick':
        sound.play(v ? 'swipeHit' : 'jump');
        tell(v ? '飞踢！' + v + ' 失速了' : '踢空了！靠近再试', .88);
        if (v) speak(race.cars.find(a => a.name === v).index, '哎呀！(×﹏×)', true);
        break;
      case 'nitro':
        sound.play(key);
        tell('漂移 +500 分 · 强力喷射', 1.55);
        break;
      case 'contact':
        sound.play('swipeHit');
        tell(v.win ? '挤出空位！' : '被 ' + v.other + ' 挤开了', .75);
        if (v.win) speak(race.cars.find(a => a.name === v.other).index, '哇，给我留点位置呀！');
        break;
      case 'wall':
        sound.play('rivalBrake');
        tell('擦到护栏 · 减速', .75);
        break
    }
  }

  const controls = {
    KeyA: 'left',
    ArrowLeft: 'left',
    KeyD: 'right',
    ArrowRight: 'right',
    KeyS: 'brake',
    ArrowDown: 'brake',
    ShiftLeft: 'gas',
    ShiftRight: 'gas',
    Space: 'flip',
    ArrowUp: 'flip'
  };

  function release() {
    keys.clear();
    points.clear();
    race?.release();
    held.forEach(el => el.classList.remove('held'))
  }

  function sync() {
    if (!race || !['race', 'count'].includes(page)) return;
    const dirs = new Set([...keys].map(code => controls[code]));
    let dx = 0;
    for (const p of points.values()) {
      if (p.action) dirs.add(p.action);
      dx += p.axis || 0
    }
    const k = race.keys;
    k.axis = clamp(+dirs.has('right') - dirs.has('left') + dx, -1, 1);
    k.gas = dirs.has('gas');
    k.brake = dirs.has('brake');
    for (const b of held) b.classList.toggle('held', dirs.has(b.dataset.dir))
  }

  function attempt(dir) {
    if (race.p.flight && ['left', 'right', 'flip'].includes(dir)) race.trick(dir)
  }
  window.addEventListener('keydown', e => {
    if (!active() || stopped()) return;
    if (e.code === 'Escape') {
      e.preventDefault();
      if (!e.repeat) back();
      return
    }
    if (!['race', 'count'].includes(page)) {
      if (!e.repeat && e.key === 'Enter' && document.activeElement?.tagName !== 'BUTTON') {
        if (page === 'grid') go();
        else if (page === 'pause') resume()
      }
      return
    }
    if (!controls[e.code] && e.code !== 'KeyE') return;
    e.preventDefault();
    if (e.repeat || !controls[e.code]) return;
    if (page === 'race' && e.code === 'Space' && !race.p.flight) {
      race.kick();
      return
    }
    keys.add(e.code);
    attempt(controls[e.code]);
    sync()
  });
  window.addEventListener('keyup', e => {
    if (keys.delete(e.code)) sync()
  });
  const track = $('cupTrack');
  $('cupKick').addEventListener('pointerdown', e => {
    e.stopPropagation();
    e.preventDefault();
    if (page === 'race') race.kick()
  });
  $('cupKick').onclick = e => {
    if (!e.detail && page === 'race') race.kick()
  };
  track.addEventListener('pointerdown', e => {
    if (e.button > 0 || !['race', 'count'].includes(page) || e.target.closest('#cupPause')) return;
    const action = e.target.closest('[data-dir]')?.dataset.dir;
    const p = {
      x: e.clientX,
      y: e.clientY,
      cx: e.clientX,
      cy: e.clientY,
      tx: e.clientX,
      ty: e.clientY,
      side: e.clientX < innerWidth / 2 ? -1 : 1,
      button: action,
      action: action || '',
      axis: 0
    };
    if (action) attempt(action === 'gas' ? 'flip' : action === 'brake' ? (race.p.x > 0 ? 'left' : 'right') : action);
    else if (p.side > 0 && !race.p.flight) p.action = 'gas';
    e.preventDefault();
    points.set(e.pointerId, p);
    try {
      track.setPointerCapture(e.pointerId)
    } catch {}
    sync()
  });
  track.addEventListener('pointermove', e => {
    const p = points.get(e.pointerId);
    if (!p || p.button) return;
    const x = e.clientX - p.x,
      y = e.clientY - p.y,
      gate = clamp(min(innerWidth, innerHeight) * .075, 19, 44);
    p.cx = e.clientX;
    p.cy = e.clientY;
    const ax = p.cx - p.tx,
      ay = p.cy - p.ty;
    if (race.p.flight && !p.tricked && max(abs(ax), -ay) > gate) {
      if (abs(ax) > abs(ay)) p.tricked = race.trick(ax > 0 ? 'right' : 'left');
      else if (ay < 0) p.tricked = race.trick('flip')
    }
    if (p.side < 0) {
      p.axis = abs(x) < .19 * gate ? 0 : clamp(x / (1.32 * gate), -1, 1);
      if (abs(x) > 1.32 * gate) p.x = e.clientX - Math.sign(x) * 1.32 * gate
    } else if (y > gate || p.action === 'brake') {
      p.action = 'brake'
    }
    sync()
  });

  function up(e) {
    if (points.delete(e.pointerId)) sync()
  }
  for (const action of ['pointerup', 'pointercancel', 'lostpointercapture']) track.addEventListener(action, up);
  window.addEventListener('resize', () => {
    if (active()) {
      release();
      manual();
      cachedWidth = 0
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) loginCheck = 0
  });

  function overlay() {
    const w = innerWidth,
      h = innerHeight,
      unit = min(w, h),
      t = race.elapsed,
      p = race.p,
      slide = p.slide27;
    if (cachedWidth !== w || cachedHeight !== h) {
      cachedWidth = w;
      cachedHeight = h;
      fx.width = w;
      fx.height = h
    }
    q.clearRect(0, 0, w, h);
    q.save();
    if (p.kickTime > 0 || race.cars.some(x => x.stagger > .78)) {
      q.save();
      q.textAlign = 'center';
      q.textBaseline = 'middle';
      for (const a of race.cars) {
        if (a === p ? !a.kickTime : a.stagger < .78) continue;
        const pt = scene.project(a.d, a.x, a === p ? 2.94 : 2.45);
        if (!pt.visible) continue;
        q.font = '900 ' + Math.round(unit * .043) + 'px sans-serif';
        q.lineWidth = 4;
        q.strokeStyle = '#37203e';
        q.fillStyle = a === p ? '#ffed72' : '#fff';
        const word = a === p ? '( •̀ᴗ•́ )و' : '✦ ×﹏× ✦';
        q.strokeText(word, pt.x, pt.y);
        q.fillText(word, pt.x, pt.y);
        if (a !== p)
          for (let j = 0; j < 8; j++) {
            const f = TAU * j / 8 + t * 4,
              rad = unit * (.058 + .034 * sin(t * 15));
            q.fillStyle = '#ffd044';
            q.fillText('✦', pt.x + rad * cos(f), pt.y + unit * .09 + rad * sin(f))
          }
      }
      q.restore()
    }
    if (p.boost > .19) {
      q.globalAlpha = p.boost * .63;
      for (let i = 0; i < 42; i++) {
        const m = ((t * 2.39 + i * .316) % 1),
          s = i % 2 ? -1 : 1,
          v = h * (.101 + (i * .2151) % 1 * .89);
        const x = w * (.5 + s * (.32 + .2 * m));
        q.lineWidth = unit * (.0014 + .003 * m);
        q.strokeStyle = i % 3 ? '#fffce9' : '#5effff';
        q.beginPath();
        q.moveTo(x, v);
        q.lineTo(x + s * unit * (.075 + .132 * m), v + (v - h * .37) * .43);
        q.stroke()
      }
    }
    q.globalAlpha = 1;
    if (abs(slide.yaw) > .07 || p.shake > .09) {
      for (let j = 0; j < 17; j++) {
        const v = (t * 3.53 + j / 17) % 1,
          sign = j % 2 ? 1 : -1;
        const a = scene.project(p.d - 1.11 - v * 2.36, p.x - slide.yaw * .66 + sign * (.23 + .52 * v), .18 + .14 * v + .21 * sin(PI * v));
        if (!a.visible) continue;
        q.globalAlpha = (1 - v) * max(abs(slide.yaw), p.shake);
        q.fillStyle = j % 2 ? '#ffefd4' : slide.power > .96 ? '#65fff9' : '#ffc650';
        q.beginPath();
        q.arc(a.x, a.y, (.004 + v * .008) * unit, 0, TAU);
        q.fill()
      }
    }
    if (page === 'flag' && race.rank <= 3) {
      for (let j = 0; j < 71; j++) {
        const k = (j * .7987) % 1;
        q.save();
        q.translate(((j * .322228) % 1) * w, (finishClock * 1.74 - k) * h);
        q.rotate(j + finishClock * (k * 12 + 1));
        q.fillStyle = ['#ffad24', '#eb3265', '#a5fff1', '#fff6d9'][j % 4];
        q.fillRect(-3, -6, 6, 12);
        q.restore()
      }
    }
    q.restore();
    const coords = [];
    for (let i = 0; i < 4; i++) {
      const other = race.cars[i + 1],
        el = names[i],
        pt = scene.project(other.d, other.x, other.air + 2.93);
      if (!pt.visible || pt.y < .144 * h || pt.x < 19 || pt.x > w - 19 || other.d < p.d - 1.57 || other.d > p.d + 50 || page === 'flag' || coords.some(a => abs(pt.x - a.x) < 44 && abs(pt.y - a.y) < 26)) {
        el.hidden = true;
        continue
      }
      coords.push(pt);
      el.hidden = false;
      el.style.left = Math.round(pt.x) + 'px';
      el.style.top = Math.round(pt.y) + 'px'
    }
  }

  function hudFrame() {
    const p = race.p,
      g = p.slide27,
      k = race.elapsed,
      air = !!p.flight;
    const boot = $('cupKick'),
      enemy = race.target;
    boot.hidden = air || page !== 'race';
    boot.classList.toggle('ready', !!enemy && !p.kickCd);
    text('cupKick', p.kickCd ? p.kickCd.toFixed(1) + 's' : enemy ? (enemy.x < p.x ? '◀ 踢' : '踢 ▶') : '侧踢');
    text('cupPoints', '漂移分 ' + p.score);
    root.classList.toggle('curveOn', !!(g.grade || g.next) && !g.locked && !air);
    text('cupRank', race.rank);
    text('cupLeft', Math.ceil(C.length - p.d) + ' m');
    text('cupArea', race.area);
    text('cupTime', time(k));
    text('cupSpeed', Math.round(p.speed * 3.6));
    $('cupBar').style.width = (100 * p.d / C.length) + '%';
    $('cupFuel').style.width = (100 * p.tank) + '%';
    root.classList.toggle('inAir', air);
    root.classList.toggle('drift', !!g.side);
    root.classList.toggle('impact', p.shake > .57);
    const buttons = $('cupPads').querySelectorAll('span');
    const use = air ? '侧翻' : g.side && g.power >= .99 ? '松手' : '漂移',
      power = air ? '前翻' : '加速';
    if (buttons[0].textContent !== use) buttons[0].textContent = use;
    if (buttons[1].textContent !== power) buttons[1].textContent = power;
    if (radioEnd <= k) toggle('cupRadio', false);
    if (page === 'race') {
      const jump = C.ramps[p.ramp] - p.d;
      const help = mobileInput() ? saveData.touchMode === 'swipe' ? '上滑前翻 · 横滑侧翻' : '点前翻或侧翻' : '空格前翻 · A / D 侧翻';
      const dir = g.grade || g.next;
      let tip = '';
      if (air) tip = p.move ? ({
        flip: '前空翻',
        left: '左侧翻',
        right: '右侧翻'
      })[p.move] + '！' : p.elapsed > .99 ? '准备落地' : help;
      else if (jump < max(64, p.speed * 2.1) && jump > 0) tip = '飞坡 ' + Math.ceil(jump) + ' m　' + help;
      else if (g.side) tip = g.power >= .99 ? '松开漂移 · 氮气出弯' : '漂移蓄力 ' + Math.floor(g.power * 100) + '%';
      else if (dir && !g.locked && !p.drive.burn) tip = (dir < 0 ? '↶ 左弯' : '右弯 ↷') + (g.grade ? ' · ' + (mobileInput() ? saveData.touchMode === 'swipe' ? '向内滑 + 右手下滑' : '向内转 + 漂移' : '向内转 + S') : ' · 准备漂移');
      else if (p.d > C.length - 101) tip = '最后冲刺！';
      const effect = noteTime > k ? note : p.drive.burn ? '氮气推进' : p.nitro ? '特技加速' : p.slipstream > .7 ? '跟车回能' : p.turbo ? '加速中' : '';
      text('cupTip', tip);
      toggle('cupTip', !!tip);
      text('cupBoostMsg', effect);
      toggle('cupBoostMsg', !!effect)
    }
    overlay()
  }

  function render(raw) {
    const dt = clamp(raw, 0, .25);
    if (!active()) {
      peek(dt);
      return false
    }
    if (page === 'calendar' || page === 'loading') {
      if (page === 'calendar' && (innerWidth !== cachedWidth || innerHeight !== cachedHeight)) {
        cachedWidth = innerWidth;
        cachedHeight = innerHeight;
        view.frame(s);
        view.draw()
      }
      return true
    }
    if (page === 'result' || page === 'pause') {
      if (cachedWidth !== innerWidth || cachedHeight !== innerHeight) {
        scene.draw(race, 0);
        overlay()
      }
      sound.tick({
        mode: page === 'pause' ? 'pause' : 'end',
        phase: 'road',
        t: race.elapsed,
        speed: 0,
        boost: 0,
        dash: 0,
        air: 0,
        session: 'cup' + session,
        drive: {}
      }, []);
      return true
    }
    const lobby = page === 'grid';
    if (page === 'count') {
      count -= dt;
      if (count > 0) startCount();
      else {
        change('race');
        count = 0;
        toggle('cupCount', false);
        sound.play('goRace');
        speak(1, '零二，终点见！', true)
      }
    } else if (page === 'race') {
      race.advance(dt);
      if (race.done) settle()
    } else if (page === 'flag') {
      finishClock += dt;
      if (finishClock >= .83) {
        results();
        return true
      }
    }
    view.adjust(dt);
    scene.draw(race, dt, lobby, page === 'count');
    if (!lobby) hudFrame();
    const p = race.p;
    sound.tick({
      mode: lobby || page === 'count' ? 'menu' : page === 'flag' ? 'end' : 'ride',
      session: 'cup' + session,
      t: race.elapsed,
      phase: 'road',
      speed: p.speed,
      air: p.air * .29,
      dash: 0,
      boost: p.boost,
      d: p.d,
      drive: {
        throttle: .61 + p.boost * .39,
        burn: p.drive.burn
      }
    }, []);
    return true
  }
  $('cupEnter').onclick = () => showCup('grid');
  $('cupNotice').onclick = () => showCup('calendar');
  $('cupHome').onclick = $('cupQuit').onclick = $('cupLeave').onclick = $('cupClose').onclick = home;
  $('cupJoin').onclick = lobby;
  $('cupPrev').onclick = () => select(-1);
  $('cupNext').onclick = () => select(1);
  $('cupGo').onclick = $('cupRetry').onclick = $('cupAgain').onclick = go;
  // 滑动结束后 WebView 有时会抑制合成 click。暂停在触点落下时就冻结，键盘和鼠标仍走 click。
  $('cupPause').addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') return;
    e.preventDefault();
    e.stopPropagation();
    pause()
  });
  $('cupPause').onclick = pause;
  $('cupResume').onclick = resume;
  $('cupTrySave').onclick = () => {
    if (page !== 'result') return;
    if (!receipt) receipt = P.cupFinish(token, race);
    else P.flush();
    receiptText()
  };
  return {
    get active() {
      return active()
    },
    pause,
    back,
    render,
    ready
  }
}

;
