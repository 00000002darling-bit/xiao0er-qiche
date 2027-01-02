// src/instruments.js

const helmet02 = `<svg class="helmet" viewBox="0 0 88 84" aria-hidden="true">
 <path d="M13 37C7 16 22 5 43 4c24-1 36 12 36 36l-6 16q-3 19-30 21C24 77 14 67 13 57Z" fill="#ffc53d" stroke="#fff" stroke-width="9"/>
 <path d="M12 49C2 19 22 6 43 6c19 0 33 11 33 34l-3 12-59 4Z" fill="#ffbf24" stroke="#4a2c36" stroke-width="4"/>
 <path d="M37 7h12l3 31H33Z" fill="#fff4c3"/><path d="M16 35c3-15 11-20 18-21" fill="none" stroke="#fff7af" stroke-width="4" stroke-linecap="round"/>
 <path d="M12 44Q38 27 75 40L71 62Q64 77 43 76Q22 75 15 60Z" fill="#ffdfb2" stroke="#4a2c36" stroke-width="3.6"/>
 <path d="M7 37q34-10 71 0l-1 7q-37-6-71 3Z" fill="#ffcf40" stroke="#4a2c36" stroke-width="3"/>
 <path d="M19 50l14 1m15 0 11-3" stroke="#4a2c36" stroke-linecap="round" stroke-width="4"/><ellipse cx="29" cy="54" rx="3" ry="4" fill="#493141"/><ellipse cx="53" cy="54" rx="3" ry="4" fill="#493141"/>
 <path d="M33 61q6 4 16-1q-1 8-9 8Z" fill="#f46e68" stroke="#492937" stroke-width="2"/>
 <rect x="67" y="42" width="13" height="17" rx="6" fill="#ffd62a" stroke="#492937" stroke-width="3"/><path d="M72 58Q71 68 55 67" fill="none" stroke="#492937" stroke-width="3.5"/><circle cx="55" cy="67" r="4" fill="#492937"/>
</svg>`;

function rideInstruments(sim) {
  const {
    s
  } = sim, P = rideProfile;
  get('play').insertAdjacentHTML('beforeend', `
 <div class="roadMoney hidden" id="roadMoney">${stamp02}<b id="cash">0</b><span id="earned">本局 +0</span>
   <div id="airCount" class="hidden" aria-live="polite" aria-atomic="true">
    <div class="airHeadline"><b id="airTitle">空中金币</b><strong id="airAmount"></strong></div>
    <div id="airSteps" aria-hidden="true"></div>
    <div id="airBadge" class="hidden"></div>
   </div></div>
 <div id="duelPanel" class="hidden" role="status">
   <div class="riderName">${helmet02}<em id="jobBadge"></em><b id="jobWho">小黄</b><span id="bet"></span></div>
   <div id="line02"></div>
   <div id="run02"><div><b id="left02"></b><span id="gap02"></span></div>
    <div class="raceBars"><div id="myMark"></div><div id="hisMark"></div></div>
   </div>
 </div>
 <div id="medal02" class="hidden" role="status">${stamp02}<div><b id="award02"></b><small id="stampMsg"></small></div></div>
 <div class="hidden" id="raceCall"></div>
 <div id="level02" class="hidden"></div>`);
  get('hud').querySelector('.gauge').insertAdjacentHTML('beforeend', `<div class="glass" id="nitroBar"><b>N₂O</b><span class="nitroTrack"><em></em></span><strong id="nitroPct">0%</strong></div>`);
  const panel = get('duelPanel'),
    call = get('raceCall'),
    bar = get('nitroBar'),
    fuel = bar.querySelector('em');
  const ribbon = get('airCount'),
    steps = get('airSteps'),
    money = get('roadMoney'),
    symbol = money.firstElementChild;
  let batch = null,
    shown = -1,
    perfectEnd = -1,
    badgeEnd = -1,
    popAt = -10,
    entryAt = -10;

  function updateFlight() {
    const row = s.airRow;
    if (!row || !s.cityRun || s.phase !== 'flight') {
      if (batch !== null) {
        show('airCount', false);
        batch = null;
        shown = -1;
        money.classList.remove('inFlight');
        symbol.style.transform = '';
        get('cash').style.transform = '';
        entryAt = popAt = -10
      }
      return
    }
    if (batch !== row.batch || shown < 0) {
      ribbon.style.transform = '';
      batch = row.batch;
      shown = -1;
      show('airCount', true);
      money.classList.add('inFlight');
      steps.innerHTML = '<i></i>'.repeat(row.count);
      perfectEnd = badgeEnd = -1
    }
    const taken = row.taken,
      full = perfectEnd > s.t;
    if (shown !== taken) {
      shown = taken;
      write('airAmount', taken + '/' + row.count);
      for (let i = 0; i < steps.children.length; i++) steps.children[i].classList.toggle('taken', i < taken)
    }
    write('airTitle', full ? '完美收集！' : '空中金币');
    ribbon.classList.toggle('complete', full);
    show('airBadge', s.t < badgeEnd);
    if (popAt > -1) {
      const t = clamp((s.t - popAt) / .4);
      const bounce = 1 + .27 * sin(PI * t) * (1 - t) + .14 * sin(3 * PI * t) * (1 - t);
      get('cash').style.transform = t === 1 ? '' : 'scale(' + bounce + ')';
      symbol.style.transform = t === 1 ? '' : 'rotate(' + (-12 + sin(t * PI) * 24) + 'deg) scale(' + bounce + ')';
      if (t === 1) popAt = -10
    }
    if (entryAt > -1) {
      const t = clamp((s.t - entryAt) / .39);
      ribbon.style.transform = t === 1 ? '' : 'scale(' + (1 + .13 * sin(PI * t) * (1 - t)) + ')';
      if (t === 1) entryAt = -10
    }
  }

  function flightNotice(text, sec) {
    write('airBadge', text);
    badgeEnd = s.t + sec
  }
  let till = 0,
    noteTill = 0,
    callTill = 0,
    idleText = '',
    last = '';
  const taunts = [
    ['嘀嘀！借过借过！', '前面 400 米，敢跟我比吗？'],
    ['哒哒哒，热乎的来咯！', '比 400 米，输了我请客！'],
    ['小摩托，等我一下！', '跑 400 米，赢我拿金币！']
  ];

  function write(id, v) {
    const el = get(id);
    if (el.textContent !== String(v)) el.textContent = v
  }

  function wallet() {
    write('wallet', comma(P.state.wallet));
    write('cash', comma(P.state.wallet));
    write('earned', '本局 +' + s.coins)
  }

  function announce(txt, d) {
    callTill = s.t + d;
    write('raceCall', txt);
    call.classList.remove('hidden', 'counting');
    void call.offsetWidth;
    call.classList.add('counting')
  }

  function note(txt, span = 1.9) {
    idleText = txt;
    noteTill = s.t + span
  }

  function event(k, data) {
    if (k === 'begin' || k === 'menu' || k === 'end') {
      batch = null;
      shown = -1;
      show('airCount', false);
      money.classList.remove('inFlight');
      symbol.style.transform = '';
      get('cash').style.transform = '';
      ribbon.style.transform = '';
      entryAt = popAt = -10;
      till = noteTill = callTill = 0;
      last = '';
      show('roadMoney', s.cityRun);
      for (const id of ['duelPanel', 'level02', 'raceCall', 'medal02']) show(id, false);
      wallet()
    }
    if (k === 'credit') {
      wallet();
      if (data.reason === 'air' || s.phase === 'flight' && s.airRow) {
        updateFlight();
        entryAt = s.t;
        popAt = s.t + .305;
        if (data.perfect) perfectEnd = s.t + 1.17;
        if (!data.saved) flightNotice(P.issue, 2.4);
        else if (data.first) flightNotice('首金 · 驾驶服已解锁', 2.3);
        else if (data.reason === 'road') flightNotice('地面金币  +' + data.value, 1.25);
        else if (data.reason !== 'air') flightNotice('奇遇奖励  +' + data.value, 1.25);
        return
      }
      till = s.t + 2.85;
      write('award02', ({
        race: '赢了小黄！',
        road: '捡到金币！',
        child: '准时到校！',
        grandma: '接力成功！',
        pig: '找回小猪！',
        cell: '供电恢复！'
      } [data.reason]) + '  +' + data.value);
      write('stampMsg', data.saved ? (data.first ? '首金成就 · 驾驶服已解锁' : '已存入钱包 · 余额 ' + data.balance) : P.issue);
      get('medal02').classList.remove('hidden', 'credited');
      void get('medal02').offsetWidth;
      get('medal02').classList.add('credited')
    }
    if (k === 'routeAhead') note('左边 · 牧场　　　右边 · 城市', 3.9);
    if (k === 'routeChoice') note(data.choice === 'farm' ? '进入牧场' : '进入城市', 1.65);
    if (k === 'nightHit') note('小心路肩的叫龙', 1.12);
    if (k === 'duelCount') announce(String(data), .64);
    if (k === 'goRace') announce('开始比赛！', .85);
    if (k === 'duelLost') note('小黄率先冲线', 2);
    if (k === 'kilometre' && s.cityRun) note(Math.floor(s.distance / 1000) + ' 公里  ·  里程分 ×' + (1 + .25 * min(12, Math.floor(s.distance / 1000))).toFixed(2), 1.56);
    if (k === 'nitroReady') note('氮气已满 · 再长按加速喷射', 2.34);
    if (k === 'nitro') note(NYStory.active && s.slide27.flash ? '漂移成功 · 氮气出弯！' : '氮气喷射！', .82);
    if (k === 'goldAhead') note(s.phase === 'road' ? '稀有金币出现' : '飞行磁吸 · 金币接近', 1.75);
    if (k === 'coinMiss') note('错过一枚金币', 1);
  }

  function draw() {
    if (s.mode === 'menu') {
      if (last !== P.state.wallet) {
        wallet();
        last = P.state.wallet
      }
      return
    }
    if (s.mode !== 'ride') return;
    updateFlight();
    show('medal02', s.t < till && !s.airRow);
    show('raceCall', s.t < callTill);
    show('level02', s.t < noteTill && s.t >= till && s.t >= callTill && !s.warning && s.phase !== 'flight');
    if (s.t < noteTill) write('level02', idleText);
    const d = s.drive,
      n = d.burn ? d.burn / d.burnTicks : NYStory.active && s.slide27.side ? s.slide27.power : d.nitro;
    fuel.style.transform = 'scaleX(' + n + ')';
    bar.classList.toggle('readyN', n >= 1 || !!d.burn);
    bar.classList.toggle('hidden', s.phase !== 'road');
    write('nitroPct', d.burn ? d.nitroLeft.toFixed(1) + 's' : n >= 1 ? '就绪' : Math.floor(n * 100) + '%');
    const a = s.duel;
    const q = s.errand;
    show('duelPanel', !!(a || q));
    const rush = get('rush');
    if (s.fork && !s.fork.choice) {
      const fork = (s.x < 0 ? '● 牧场' : '○ 牧场') + '　' + max(0, Math.ceil(s.nextFork - s.d)) + ' m　' + (s.x >= 0 ? '城市 ●' : '城市 ○');
      if (s.phase === 'flight') {
        if (rush.dataset.route !== fork) rush.dataset.route = fork
      } else {
        show('level02', true);
        write('level02', fork)
      }
    } else if (rush.hasAttribute('data-route')) rush.removeAttribute('data-route')
    if (q) {
      const k = q.kind,
        win = q.phase === 'finish',
        miss = q.phase === 'fail',
        wait = q.phase === 'wait',
        left = max(0, Math.ceil(q.d - s.d)),
        secs = max(0, Math.ceil(q.limit - q.time));
      panel.dataset.phase = 'errand';
      panel.dataset.kind = k;
      write('jobWho', ({
        child: '小同学',
        grandma: '老奶奶',
        pig: '牧场爷爷',
        cell: '供电站'
      })[k]);
      write('jobBadge', ({
        child: '校',
        grandma: '✚',
        pig: '牧',
        cell: 'ϟ'
      })[k]);
      write('bet', win ? '完成' : miss ? '错过了' : '+' + questPay[k] + ' 金币');
      const ask = wait ? (q.startX > 0 ? '右边' : '左边') + '接我 · ' + left + ' m' : '';
      const detail = win ? ({
          child: '赶上第一节课啦！',
          grandma: '谢谢你送我过来！',
          pig: '找到啦！谢谢小姑娘！',
          cell: '来电了，谢谢你！'
        })[k] : miss ? (q.airExit ? '起飞了，委托中断' : '下次再见！') :
        wait ? (k === 'child' ? '快迟到了！' : '送我去救护车吧！') + '\n' + ask :
        k === 'child' ? '赶到校门 · ' + left + ' m　' + secs + 's' :
        k === 'grandma' ? '追上救护车 · ' + left + ' m　' + secs + 's' :
        k === 'pig' ? (q.time < 2.18 ? '小猪跑了！帮我拦住它！' : '碰到小猪 · ' + left + ' m　' + secs + 's') :
        q.taken >= 4 ? '驶入电站 · ' + left + ' m　' + secs + 's' : '沿路收集电池 ' + q.taken + '/4　' + secs + 's';
      write('line02', detail)
    }
    if (a) {
      panel.dataset.phase = a.phase;
      panel.dataset.kind = 'race';
      write('jobWho', '小黄');
      write('bet', a.phase === 'done' ? (a.win ? '你赢了' : '小黄赢了') : '胜利  +3');
      if (a.phase === 'meet') write('line02', a.age < 1.45 ? taunts[a.taunt][0] : a.age < 2.56 ? taunts[a.taunt][1] : '准备冲线！全长 400 米');
      if (a.phase === 'done') write('line02', a.win ? '这单你送得比我快！' : '嘿嘿，下一单再比！');
      if (a.phase === 'run') {
        write('left02', '剩 ' + Math.ceil(a.rem) + ' m');
        write('gap02', abs(a.lead) < .5 ? '并驾齐驱' : (a.lead > 0 ? '领先 ' : '落后 ') + Math.round(abs(a.lead)) + ' m');
        get('gap02').classList.toggle('behind', a.lead < -.5);
        const f = 1 - a.rem / a.span;
        get('myMark').style.width = clamp(f) * 100 + '%';
        get('hisMark').style.width = clamp(f - a.lead / a.span) * 100 + '%'
      }
    }
  }
  wallet();
  return {
    event,
    draw,
    wallet
  }
}

;
