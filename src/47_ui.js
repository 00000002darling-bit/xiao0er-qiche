// src/ui.js

const dbKey = 'ch02ride_v01';
const mobileInput = () => matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0 && matchMedia('(hover:none)').matches;
const prefs = rideRecord(globalThis.RideStorage?.store || {
    getItem: k => localStorage.getItem(k),
    setItem: (k, v) => localStorage.setItem(k, v)
  }, dbKey,
  o => ['score', 'distance', 'challengeBest'].every(k => o[k] === undefined || Number.isFinite(o[k]) && o[k] >= 0));
let prefsIssue = '',
  prefsInitial = null;
try {
  prefsInitial = prefs.load()
} catch {
  prefsIssue = '设置读取异常，已保护旧设置与成绩'
}
let saveData = {
  score: 0,
  distance: 0,
  quality: mobileInput() ? 0 : 1,
  sfx: .52,
  music: .55,
  mute: false,
  skyCycle: false,
  taught: false,
  touchMode: 'swipe',
  touchRevision: 2,
  ...prefsInitial?.value
};
if (!['buttons', 'swipe'].includes(saveData.touchMode)) saveData.touchMode = 'swipe';
if (![0, 1, 2].includes(saveData.quality)) saveData.quality = mobileInput() ? 0 : 1;
for (const k of ['sfx', 'music'])
  if (!Number.isFinite(saveData[k]) || saveData[k] < 0 || saveData[k] > 1) saveData[k] = .52;
let prefSeen = {
  ...saveData
};

function save() {
  if (!prefsInitial) return false;
  try {
    const source = prefs.load();
    if (prefsInitial.text !== null && source.text === null) throw Error('暂时无法读取旧设置');
    const updated = source.text === null ? {
      ...saveData
    } : {
      ...source.value
    };
    for (const k of Object.keys(saveData))
      if (saveData[k] !== prefSeen[k]) {
        updated[k] = ['score', 'distance', 'challengeBest'].includes(k) ? Math.max(source.value[k] || 0, saveData[k]) : saveData[k]
      }
    prefsInitial = prefs.write(source, updated);
    prefSeen = {
      ...saveData
    };
    prefsIssue = '';
    return true
  } catch {
    prefsIssue = '设置暂未保存，请检查存储空间';
    return false
  }
}

function show(id, open) {
  get(id).classList.toggle('hidden', !open)
}

function imgs(parent = document) {
  for (let el of parent.querySelectorAll('i[data-i]')) el.innerHTML = '<svg aria-hidden="true"><use href="#i-' + el.dataset.i + '"/></svg>'
}

function icon(id) {
  return `<i data-i="${id}"></i>`
}

function setMute() {
  let el = get('mute');
  el.innerHTML = icon(saveData.mute ? 'muted' : 'audio');
  el.title = saveData.mute ? '开启声音' : '静音';
  el.setAttribute('aria-label', el.title);
  imgs(el)
}

function comma(i) {
  return Math.floor(i).toLocaleString('zh-CN')
}

function sticker(ctx, mood = 'idle', badge = false, portrait = null, left = false) {
  let c = ctx;
  const path = (s, a, b, w) => {
    let p = new Path2D(s);
    if (a) {
      c.fillStyle = a;
      c.fill(p)
    }
    if (b) {
      c.strokeStyle = b;
      c.lineWidth = w;
      c.stroke(p)
    }
  };
  c.save();
  c.clearRect(0, 0, 300, 263);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  if (!badge) {
    let bg = 'M52 175 Q-13 74 94 38 C178 7 274 38 275 130 Q275 229 124 217 L46 243 L61 202Z';
    c.save();
    if (left) {
      c.translate(300, 0);
      c.scale(-1, 1)
    }
    path(bg, '#fff9ec', '#fff', 17);
    path(bg, '#fffaf6', '#392439', 8);
    c.restore()
  }
  if (portrait) {
    c.drawImage(portrait, 37, 3, 224, 224);
    c.restore();
    return
  }
  c.translate(149, 115);
  c.rotate(.085);
  const hair = 'M-89 83 Q-98 80 -89 -18 C-80 -115 78 -114 89 -13 Q104 70 85 86 Q59 92 44 86 L-51 85Z';
  path(hair, pink, '#fff9ed', 15);
  path(hair, pink, '#532737', 5);
  path('M-71 37 Q-80 -24 -24 -27 L62 -20 Q100 69 23 77 L-14 77 Q-62 80 -71 37', '#ffe2d6', '#713448', 3);
  c.save();
  c.translate(-92, -27);
  c.scale(.18, .18);
  const f = sticker.cv || (sticker.cv = makeCanvas(1024, 768));
  faceArt(f.getContext('2d'), mood);
  c.drawImage(f, 0, 0);
  c.restore();
  path('M-83 82 Q-96 3 -71 -35 L-28 -65 L49 -58 Q94 -29 85 84 L69 83 L64 16 L42 -14 L35 13 L15 15 L12 -3 L8 13 L-10 13 L-12 -4 L-16 13 L-32 13 L-41 -11 L-60 22 L-67 82Z', pink, '#994c62', 3);
  path('M-69 -21 Q-9 -104 72 -21 L50 -36 L40 -28 L33 -43 Q0 -59 -34 -43 L-44 -29 L-51 -37Z', '#fffefa', '#6c3242', 3);
  for (let s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    path('M42 -52 L53 -82 Q58 -91 62 -71 Q68 -47 53 -39Z', '#e03946', '#fff5e9', 8);
    path('M42 -52 L53 -82 Q58 -91 62 -71 Q68 -47 53 -39Z', '#e03946', '#602635', 4);
    path('M21 -24 L21 -19 M31 -26 L31 -19', null, '#ffedf0', 5);
    c.restore()
  }
  if (!badge) {
    c.rotate(.13);
    c.font = '1000 74px Arial';
    c.lineWidth = 12;
    c.fillStyle = mood === 'joy' ? '#f34871' : '#ed4b32';
    c.textAlign = 'center';
    const text = ({
      what: '??',
      shock: '!!',
      yuck: '×',
      focus: '!!',
      smirk: '✦',
      dizzy: '@',
      joy: '♥',
      proud: '✦'
    })[mood] || '!';
    for (let [col, w] of [
        ['#fff', 18],
        ['#48263b', 10],
        ['#fffacb', 4]
      ]) {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.strokeText(text, 84, -45)
    }
    c.fillText(text, 84, -45)
  }
  c.restore()
}

function logo() {
  const c = get('titleArt').getContext('2d');
  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const badge = makeCanvas(300, 263);
  sticker(badge.getContext('2d'), 'idle', true);
  const letters = [];

  function line(txt, x, y, h, gap, colors) {
    for (let i = 0; i < txt.length; i++) {
      let k = i - (txt.length - 1) / 2,
        xx = x + gap * k,
        yy = y + 3 * k * k;
      let gr = c.createLinearGradient(0, -.53 * h, 0, .48 * h);
      colors.forEach(([t, col]) => gr.addColorStop(t, col));
      letters.push({
        x: xx,
        y: yy,
        ang: (i % 2 ? 1 : -1) * .044 + k * .032,
        text: txt[i],
        h,
        gr
      })
    }
  }
  line('小零二', 462, 186, 203, 203, [
    [0, '#fffef4'],
    [.54, '#fffbed'],
    [.545, '#ffe4dc'],
    [1, '#ffc1cf']
  ]);
  line('骑车历险记', 546, 378, 157, 173, [
    [0, '#ffb099'],
    [.43, '#ff7669'],
    [.47, '#fa635b'],
    [1, '#ff9b53']
  ]);

  function trace(dx, dy, w, col, fill = false) {
    for (let a of letters) {
      c.save();
      c.translate(a.x + dx, a.y + dy);
      c.rotate(a.ang);
      c.font = `700 ${a.h}px "Microsoft YaHei","PingFang SC",sans-serif`;
      c.strokeStyle = col || a.gr;
      c.fillStyle = a.gr;
      c.lineWidth = w;
      c.strokeText(a.text, 0, 0);
      if (fill) c.fillText(a.text, 0, 0);
      c.restore()
    }
  }

  function label(w, col, y) {
    c.beginPath();
    c.moveTo(247, 490 + y);
    c.bezierCurveTo(425, 513 + y, 671, 506 + y, 845, 488 + y);
    c.lineWidth = w;
    c.strokeStyle = col;
    c.stroke()
  }
  label(124, '#fff9e9', 8);
  trace(0, 16, 87, '#fffbed');
  trace(0, 11, 80, '#fffbed');
  label(105, '#563046', 8);
  trace(2, 24, 60, '#6a3545');
  trace(0, 10, 60, '#432537');
  trace(0, 0, 54, '#432537');
  trace(0, 5, 10, '#ac344e');
  trace(0, 0, 1.9, null, true);
  c.save();
  c.translate(738, 4);
  c.rotate(.106);
  c.drawImage(badge, 0, 0, 322, 284);
  c.restore();
  c.font = 'italic 1000 42px Arial';
  c.fillStyle = '#fff4da';
  c.letterSpacing = '1px';
  c.font = '900 46px "Microsoft YaHei",sans-serif';
  c.fillText('✦   极 限 挑 战   ✦', 551, 523, 642);
  for (let [x, y, r] of [
      [153, 239, 30],
      [210, 89, 22],
      [918, 294, 19],
      [981, 241, 29],
      [79, 398, 17]
    ]) {
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      let t = i * PI / 4 + .17,
        k = r * (i % 2 ? .36 : 1);
      c.lineTo(x + sin(t) * k, y + cos(t) * k * 1.2)
    }
    c.closePath();
    c.lineWidth = 12;
    c.strokeStyle = '#fffce9';
    c.stroke();
    c.lineWidth = 6;
    c.strokeStyle = '#83434b';
    c.stroke();
    c.fillStyle = '#ffd750';
    c.fill()
  }
  c.restore()
}

function ui(view, sim, sound) {
  const physical = new Set();
  const pressing = key => [...pressed.values()].includes(key) || [...physical].some(code => map[code] === key || key === 'boost' && code.startsWith('Shift'));
  const {
    s
  } = sim;
  let dialog = '',
    prior = '',
    instructions = 0,
    timer = 0,
    moodTime = 0,
    happy = 0,
    bonusText = '',
    fileName = '内置动态配乐 · 随路况切换',
    fileURL = '',
    pressed = new Map();
  const steer = touchSteering(sim, pressing),
    pursuitHud = huntHUD(sim);
  const shop = makeBoutique(view, sim, sound),
    dash = rideInstruments(sim);
  for (const page of ['store', 'bag', 'invite']) get(page).onclick = () => {
    if (dialog || layout.active || nyUI?.busy() || shop.opened || platform.open() || s.mode !== 'menu') return;
    shop.open(page)
  };
  window.addEventListener('resize', () => {
    if (shop.opened) shop.resize?.()
  });
  const cycle = get('skyCycle');

  function syncDay() {
    cycle.setAttribute('aria-pressed', !!saveData.skyCycle);
    cycle.title = saveData.skyCycle ? '昼夜循环已开启' : '昼夜循环已关闭';
    cycle.querySelector('b').textContent = saveData.skyCycle ? '循环' : '昼夜'
  }
  cycle.onclick = () => {
    saveData.skyCycle = !saveData.skyCycle;
    syncDay();
    save()
  };
  syncDay();
  imgs();
  setMute();
  logo();
  const layout = createTouchLayout(view, sim, steer);
  const platform = connectPlatform({
    sim,
    sound,
    canOpen: () => !nyUI?.busy() && !NYStory.active && s.mode === 'menu' && dialog === 'settings' && !shop.opened && !layout.active,
    menuFree: () => window.ready && !nyUI?.busy() && !NYStory.active && s.mode === 'menu' && !dialog && !shop.opened && !layout.active && !document.hidden && get('savePanel')?.hidden
  });
  const layoutEntry = () => mobileInput() ? btn('自定义按键布局', 'layout', 'gear') : '';

  function settings() {
    return `${platform.controls()}${prefsIssue?'<div class="hint">'+prefsIssue+'</div>':""}${mobileInput()?`<div class="setting"><span>触屏操作</span><div class="choices">${[["swipe","左右分区"],["buttons","按键"]].map(([x,t])=>`<button class="${saveData.touchMode===x?"on":""}" data-input="${x}">${t}</button>`).join("")}</div></div>`:""}${layoutEntry()}<label class="setting">音效音量 <input aria-label="音效音量" id="fx" type="range" min="0" max="100" value="${Math.round(saveData.sfx*100)}"></label>
   <label class="setting">音乐音量 <input aria-label="音乐音量" id="music" type="range" min="0" max="100" value="${Math.round(saveData.music*100)}"></label>
   <div class="setting"><span>追击特写</span><div class="choices">${['开','关'].map((x,i)=>`<button class="${Number(saveData.cameo===false)===i?'on':''}" data-camera="${i}">${x}</button>`).join('')}</div></div>
   <div class="setting"><span>全部声音</span><div class="choices">${['开','关'].map((x,i)=>`<button class="${Number(saveData.mute)===i?'on':''}" data-m="${i}">${x}</button>`).join('')}</div></div>
   <div class="setting"><span>画质</span><div class="choices">${['低','中','高'].map((x,i)=>`<button class="${saveData.quality===i?'on':''}" data-q="${i}">${x}</button>`).join('')}</div></div>
   <div class="fileName" id="trackName"></div><button class="action" id="import">${icon('audio')}选择本地音乐</button><input type="file" id="musicFile" accept="audio/*">
   <button class="action" id="autoMusic">恢复动态配乐</button><div class="hint">导入的本地音乐仅在本次打开时循环，暂时替代动态配乐</div>` + redeemRow() + btn('完成', 'dismiss', '', 1)
  }

  function setPrefs() {
    platform.bind();
    bindRedeem();
    get('trackName').textContent = fileName;
    for (const el of document.querySelectorAll('[data-input]')) el.onclick = () => {
      saveData.touchMode = el.dataset.input;
      save();
      steer.reset();
      steer.configure();
      layout.apply();
      document.querySelectorAll('[data-input]').forEach(b => b.classList.toggle('on', b === el))
    };
    for (const el of document.querySelectorAll('[data-camera]')) el.onclick = () => {
      saveData.cameo = el.dataset.camera === '0';
      save();
      document.querySelectorAll('[data-camera]').forEach(b => b.classList.toggle('on', b === el))
    };
    for (let el of document.querySelectorAll('[data-q]')) el.onclick = () => {
      saveData.quality = s.quality = Number(el.dataset.q);
      save();
      view.resize();
      document.querySelectorAll('[data-q]').forEach(b => b.classList.toggle('on', b === el))
    };
    for (let el of document.querySelectorAll('[data-m]')) el.onclick = () => {
      saveData.mute = !!Number(el.dataset.m);
      save();
      sound.vol();
      setMute();
      document.querySelectorAll('[data-m]').forEach(b => b.classList.toggle('on', b === el))
    };
    get('fx').oninput = e => {
      saveData.sfx = e.target.value / 100;
      save();
      sound.vol()
    };
    get('music').oninput = e => {
      saveData.music = e.target.value / 100;
      save();
      sound.vol()
    };
    get('fx').onchange = () => sound.play('button');
    // 暂停时画面停止刷新，换曲和音量必须在设置事件内立即生效。
    const track = get('bgm');
    const restore = (message = '内置动态配乐 · 随路况切换') => {
      const old = fileURL;
      fileURL = '';
      fileName = message;
      track.onerror = null;
      track.pause();
      track.removeAttribute('src');
      track.load();
      if (old) URL.revokeObjectURL(old);
      if (get('trackName')) get('trackName').textContent = fileName;
      if (get('musicFile')) get('musicFile').value = '';
      if (!document.hidden) sound.unlock();
      sound.tick(s)
    };
    get('autoMusic').onclick = () => restore();
    get('import').onclick = () => get('musicFile').click();
    get('musicFile').onchange = e => {
      const file = e.target.files[0];
      if (!file) return;
      const old = fileURL,
        url = URL.createObjectURL(file);
      fileURL = url;
      fileName = file.name;
      get('trackName').textContent = fileName;
      track.onerror = null;
      track.pause();
      track.src = url;
      if (old) URL.revokeObjectURL(old);
      const failed = () => {
        if (fileURL === url && track.error) restore('文件未能播放，已切回动态配乐')
      };
      track.onerror = failed;
      sound.vol();
      sound.tick(s);
      track.play().catch(err => {
        if (fileURL === url && err.name !== 'AbortError') restore('文件未能播放，已切回动态配乐')
      })
    }
  }
  const btn = (name, id, ico = '', main = false) => `<button type="button" class="action ${main?'main':''}" data-do="${id}">${ico?icon(ico):''}${name}</button>`;
  const stat = (label, i, value) => `<div class="score"><span>${icon(i)}${label}</span><strong>${value}</strong></div>`;
  const keyRow = (a, b) => `<div class="keyRow"><b>${a}</b><span>${b}</span></div>`;

  function open(name) {
    let content = '',
      title = '';
    prior = dialog;
    dialog = name;
    if (name === 'how') {
      title = '操作说明';
      content = steer.isTouch() ?
        keyRow('左半屏', '左右滑动换道，长拖转向') +
        keyRow('右半屏', '点按加速，按住持续加速') +
        keyRow('右半屏上滑', '跳跃，飞行中升高') +
        keyRow('右半屏下滑', '减速，按住持续刹车') +
        keyRow('召唤鹤望兰', '能量满后点击剪刀') :
        mobileInput() ? keyRow('左侧方向键', '按住转向') + keyRow('右侧按键', '加速、跳跃和刹车') + keyRow('召唤鹤望兰', '能量满后点击剪刀') :
        keyRow('左右移动', 'A / D 或方向键') + keyRow('跳跃 / 升高', '空格键') + keyRow('持续加速', '按住 Shift') + keyRow('召唤鹤望兰', '满能量后按 E 或点剪刀') + keyRow('减速', '按住 S 或 ↓');
      content = '<div class="hint"><b>普通与挑战</b>　自动前进。仓库选中的车辆、伙伴和装备会一同出发。</div>' + content;
      content += `<div class="hint huntHelp"><b>挑战模式</b>　每公里加快节奏。单局每隔 2–3 公里出现一枚地面金币，飞过时自动吸取。每次起飞后还有 ${AirCoinConfig.count} 枚空中金币，沿着金币路线即可吸附。路口左行进牧场，右行留城市。打开绿色昼夜开关后，注意夜间路边的叫龙。金币自动保存在本机，首次获得赠送驾驶服。</div>
     <div class="hint"><b>贴车超越</b>　擦肩攒氮气，满槽后重新长按加速喷射。速度越快、间距越小，擦肩得分越高。骑行得分会给剪刀充能，能量满后召唤鹤望兰冲刺 8 秒。车辆、改装和同乘伙伴都会影响骑行表现。</div><div class="hint"><b>路上奇遇</b>　每局最多两次。赢小黄、送学生到校、把奶奶送到救护车各得 3 枚，追上小猪得 4 枚，集齐四块电池并抵达电站得 5 枚。靠近路边乘客自动接人，飞行会中断地面委托。</div>
     <div class="hint"><b>载具成长</b>　挑战耗尽生命时，按单局最远里程自动获得齿轮和核心。主动离开不结算。可在个人仓库给任意已拥有的车辆升级。</div>
      <div class="hint"><b>保命技巧</b>　听见咆哮注意车后，离开爪影红区或起跳。蜂蜜牛排回 1 颗心，花瓣挡一次撞击，电池补召唤能量。</div>` + btn('知道了', 'dismiss', '', 1)
    } else if (name === 'records') {
      title = '我的战绩';
      const u = rideProfile.state;
      content = (rideProfile.issue || prefsIssue ? '<div class="hint">' + (rideProfile.issue || prefsIssue) + '</div>' : '') + stat('历史最高分', 'cup', comma(saveData.score)) + stat('最远距离', 'road', comma(saveData.distance) + ' m') + stat('挑战最高分', 'check', comma(saveData.challengeBest || 0)) + stat('赢过小黄', 'bolt', u.wins + ' 次') + stat('路上拾取', 'star', u.picked + ' 枚') + stat('空中拾取', 'star', (u.airPicked || 0) + ' 枚') + stat('初日杯完赛', 'check', (u.nyCup27?.runs || 0) + ' 场') + stat('初日杯奖金', 'cup', (u.nyCup27?.gold || 0) + ' 枚') + stat('累计金币', 'cup', u.total + ' 枚') + stat('当前余额', 'shop', u.wallet + ' 枚') + `<div class="hint">${u.owned.suit?'首金成就已达成 · 驾驶服已解锁':'首次获得金币，可解锁驾驶服'}</div>` + btn('返回', 'dismiss', '', 1)
    } else if (name === 'settings') {
      title = '游戏设置';
      content = settings()
    } else if (name === 'pause') {
      title = s.phase === 'road' ? '骑行暂停' : '飞行暂停';
      content = stat('本次距离', 'road', comma(s.distance) + ' m') + btn('继续骑行', 'resume', 'start', 1) + layoutEntry() + btn('游戏设置', 'settings', 'gear') + `<div class="actions">${btn('重新开始','retry','retry')}${btn('主菜单','menu','home')}</div>`
    } else if (name === 'end') {
      title = s.newBest ? '新纪录！' : '本局结束';
      const pay = s.cityRun ? `<div class="cashEnd">${stamp02}<b>本局 +${s.coins}</b><span>余额 ${rideProfile.state.wallet}</span></div><div class="cashSub sourceSummary"><span>地面金币 <b>+${s.roadCoins}</b></span><span>空中金币 <b>+${s.airCoins}</b></span><span>奇遇奖励 <b>+${s.coins-s.roadCoins-s.airCoins}</b></span></div>` + (s.firstSuit ? '<div class="unlock02">首金成就！已获得鹤望兰驾驶服</div>' : '') + (rideProfile.issue ? '<div class="hint">' + rideProfile.issue + '</div>' : '') : '';
      const materials = s.cityRun ? challengeReceipt(s.settlement, rideProfile) : '';
      content = '<section class="endData">' + pay + materials + '<canvas width="300" height="263" id="finishFace"></canvas>' + stat('本次距离', 'road', comma(s.distance) + ' m') + stat('本次得分', 'star', comma(s.score)) + stat('擦肩得分', 'bolt', comma(s.skimScore)) + stat('鹤望兰冲刺', 'snip', s.flights + ' 次') + (s.hearts ? stat('累计回血', 'heart', s.hearts + ' 颗') : '') + (s.pursuits ? stat('甩开叫龙 / 闪避', 'bolt', s.outpaced + ' / ' + s.evades) : '') + stat('历史最高分', 'cup', comma(saveData.score)) + '</section><div class="endBtns">' + btn('再来一局', 'retry', 'retry', 1) + btn('返回主菜单', 'menu', 'home') + (s.cityRun ? '<button type="button" id="toUpgrade" class="action" data-do="upgrade">' + icon('gear') + '前往载具升级</button>' : '') + '</div>'
    }
    get('dialogTitle').textContent = title;
    get('panel').classList.toggle('finishPanel', name === 'end');
    get('panel').classList.toggle('challengePanel', name === 'end' && s.cityRun);
    get('contents').classList.toggle('resultList', name === 'end');
    get('contents').innerHTML = content;
    get('contents').scrollTop = 0;
    imgs(get('contents'));
    get('close').hidden = name === 'end';
    get('close').style.display = name === 'end' ? 'none' : '';
    get('contents').querySelectorAll('[data-do]').forEach(el => el.onclick = () => action(el.dataset.do));
    if (name === 'settings') setPrefs();
    if (name === 'end') sticker(get('finishFace').getContext('2d'), s.newBest ? 'proud' : 'dizzy', true);
    show('shade', true)
  }

  function hideDialog() {
    show('shade', false);
    dialog = '';
    if (document.activeElement) document.activeElement.blur();
    queueMicrotask(platform.menu)
  }
  let noticeTimer;

  function saveNotice() {
    const box = get('writeNotice');
    box.textContent = rideProfile.issue || '本局暂时无法写入存档，请检查本机存储后再试。';
    box.hidden = false;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => box.hidden = true, 5200)
  }

  function action(k) {
    if (platform.open() || nyUI?.busy()) return;
    if (k === 'layout') {
      layout.open();
      return
    }
    if (k === 'upgrade' && s.mode === 'end' && s.cityRun) {
      const vehicle = s.settlement?.vehicle || s.kit.vehicle;
      hideDialog();
      sim.menu();
      shop.open('bag', 'upgrade', vehicle);
      return
    }
    if (k === 'dismiss') {
      if (dialog === 'end') return;
      if (dialog === 'settings' && s.mode === 'pause') {
        open('pause');
        return
      }
      if (s.mode === 'pause') sim.pause(false);
      hideDialog()
    } else if (k === 'start' || k === 'escape' || k === 'retry') {

      const urban = k === 'escape' || k === 'retry' && s.cityRun;
      if (NYStory.active) {
        hideDialog();
        nyUI.start();
        return
      }
      rideProfile.sync();
      if (rideProfile.dirty || urban && rideProfile.blocked) {
        saveNotice();
        return
      }
      get('writeNotice').hidden = true;
      view.equip(rideProfile.loadout());
      hideDialog();
      sim.start(k === 'retry', Math.floor(Math.random() * 4294967296), urban)
    } else if (k === 'resume') {
      sim.pause(false);
      hideDialog()
    } else if (k === 'menu') {
      hideDialog();
      nyUI?.restore();
      sim.menu()
    } else if (k === 'pause') sim.pause(true);
    else open(k)
  }
  for (let k of ['start', 'escape', 'records', 'how', 'settings', 'pause']) get(k).onclick = () => action(k);
  get('close').onclick = () => action('dismiss');
  get('shade').onclick = e => {
    if (e.target === get('shade')) action('dismiss')
  };
  get('mute').onclick = () => {
    saveData.mute = !saveData.mute;
    save();
    sound.vol();
    setMute()
  };
  if (!document.fullscreenEnabled) get('fullscreen').style.display = 'none';
  get('fullscreen').onclick = () => {
    (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {})
  };
  document.addEventListener('pointerdown', e => {
    sound.unlock();
    if (e.target.closest('button') && !e.target.closest('#touch')) sound.play('button')
  }, true);
  const map = {
    KeyA: 'left',
    ArrowLeft: 'left',
    KeyD: 'right',
    ArrowRight: 'right',
    KeyS: 'brake',
    ArrowDown: 'brake'
  };
  window.addEventListener('keydown', e => {
    if (window.game?.cup?.active) return;
    if (platform.open()) {
      if (e.key === 'Escape' && !e.repeat) platform.back();
      return
    }

    if (nyUI?.busy()) {
      if (e.key === 'Escape' && !e.repeat) nyUI.back();
      return
    }
    if (layout.active) {
      if (e.key === 'Escape' && !e.repeat) layout.back();
      return
    }
    if (shop.opened) {
      if (e.key === 'Escape' && !e.repeat) shop.back();
      return
    }
    if (e.key === 'Escape' && !e.repeat) {
      if (dialog) action('dismiss');
      else sim.pause(true);
      return
    }
    if (dialog) return;
    if (e.key === 'Enter' && s.mode === 'menu' && !e.repeat && document.activeElement?.tagName !== 'BUTTON') {
      sound.unlock();
      action('start');
      return
    }
    if (s.mode !== 'ride' && s.mode !== 'intro') return;
    if (e.code === 'KeyE') e.preventDefault();
    if (map[e.code] || e.code === 'Space' || e.key === 'Shift') e.preventDefault();
    if (e.repeat || physical.has(e.code)) return;
    if (e.key === 'Shift' || e.code === 'Space' || map[e.code]) physical.add(e.code);
    if (map[e.code]) {
      sim.keys[map[e.code]] = true;
      s.target = undefined
    }
    if (e.code === 'Space') sim.jump();
    if (e.key === 'Shift') sim.boost();
    if (e.code === 'KeyE') sim.summon()
  });
  window.addEventListener('keyup', e => {
    if (window.game?.cup?.active) return;
    physical.delete(e.code);
    if (map[e.code] && !pressing(map[e.code])) sim.keys[map[e.code]] = false;
    if (e.key === 'Shift' && !pressing('boost')) sim.release()
  });
  for (let k of ['left', 'right', 'brake', 'jump', 'boost']) {
    let button = get(k);
    button.addEventListener('pointerdown', e => {
      e.preventDefault();
      if (s.mode !== 'ride' || e.button > 0 || pressed.has(e.pointerId) || layout.active) return;
      const existing = pressing(k);
      try {
        button.setPointerCapture(e.pointerId)
      } catch {}
      pressed.set(e.pointerId, k);
      button.classList.add('held');
      if (existing) return;
      if (k === 'jump') sim.jump();
      else if (k === 'boost') sim.boost();
      else {
        sim.keys[k] = true;
        if (k !== 'brake') s.target = undefined
      }
    })
  }

  function release(e) {
    const k = pressed.get(e.pointerId);
    if (!k) return;
    pressed.delete(e.pointerId);
    if (![...pressed.values()].includes(k)) {
      get(k).classList.remove('held');
      if (!pressing(k)) {
        sim.keys[k] = false;
        if (k === 'boost') sim.release()
      }
    }
  }
  window.addEventListener('resize', () => {
    if (!pressed.size) return;
    for (const pointerId of [...pressed.keys()]) release({
      pointerId
    })
  });
  // 捕获只负责收到抬手。手指滑出圆形按钮后松开该指的操作，保留其他手指的输入。
  function releaseOutsidePad(e) {
    const k = pressed.get(e.pointerId);
    if (!k) return;
    const b = get(k).getBoundingClientRect(),
      r = b.width * .5;
    if (!e.buttons || Math.hypot(e.clientX - b.left - r, e.clientY - b.top - b.height * .5) > r + Math.max(7, r * .21)) release(e)
  }
  window.addEventListener('pointermove', releaseOutsidePad, {
    passive: true
  });
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  window.addEventListener('lostpointercapture', release);
  window.skyBack = () => {
    if (window.game?.cup?.active) {
      window.game.cup.back();
      return true
    }
    if (platform.open()) return platform.back();

    if (nyUI?.busy()) {
      nyUI.back();
      return true
    }
    if (layout.active) {
      layout.back();
      return true
    }
    if (shop.opened) {
      shop.back();
      return true
    }
    if (dialog === 'end') {
      action('menu');
      return true
    }
    if (dialog) {
      action('dismiss');
      return true
    }
    if (s.mode === 'ride' || s.mode === 'intro') {
      sim.pause(true);
      return true
    }
    return false
  };
  const hidePage = () => {
    window.game?.cup?.pause();
    if (!RideStorage.closed && !RideStorage.reason) {
      if (rideProfile.dirty) rideProfile.flush();
      if (prefsIssue && prefsInitial) save()
    }
    if (s.mode === 'ride' || s.mode === 'intro') sim.pause(true);
    sound.suspend()
  };
  window.skyPause = hidePage;
  window.addEventListener('pagehide', hidePage);
  window.addEventListener('blur', hidePage);
  window.addEventListener('focus', platform.resume);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hidePage();
    else platform.resume()
  });

  function event(k, data) {
    if ((k === 'pause' || k === 'end' || k === 'menu') && rideProfile.dirty) rideProfile.flush();
    dash.event(k, data);
    switch (k) {
      case 'begin':
        show('landing', false);
        show('play', false);
        show('tips', false);
        instructions = 0;
        happy = 0;
        get('bubble').style.opacity = 0;
        break;
      case 'ride':
        show('play', true);
        if (s.packed) {
          happy = s.t + 2.5;
          get('bonus').textContent = s.packed.split(',').map(k => ({
            shield: '花瓣护盾已展开',
            boost: '氮气已充满',
            magnet: '地面磁吸 25 秒'
          })[k]).join(' · ')
        }
        if (NYStory.active) {
          instructions = s.t + 3.6;
          get('tips').textContent = mobileInput() ? '沿着灯火上山，碰撞只会减速' : 'A / D 转向　空格跳跃　Shift 加速　碰撞只减速';
          show('tips', true)
        } else if (!(steer.isTouch() ? saveData.splitTaught : saveData.roadTaught)) {
          instructions = s.t + 4.1;
          get('tips').textContent = steer.isTouch() ? '左侧滑动转向　右侧点按加速、上滑跳跃' : mobileInput() ? '长按闪电加速　点剪刀召唤' : 'A / D 转向　空格跳跃　Shift 加速　E 召唤';
          show('tips', true);
          if (steer.isTouch()) saveData.splitTaught = true;
          else saveData.roadTaught = true;
          save()
        }
        break;
      case 'resume':
        window.dispatchEvent(new Event('sky-resume'));
        if (sound.ctx) sound.unlock();
        break;
      case 'saveRetry':
        saveNotice();
        break;
      case 'pause':
        open('pause');
        break;
      case 'menu':
        show('landing', true);
        show('play', false);
        queueMicrotask(platform.menu);
        break;
      case 'end':
        show('play', false);
        if (s.cityRun) saveData.challengeBest = max(saveData.challengeBest || 0, s.score);
        s.newBest = s.score > saveData.score;
        saveData.score = max(saveData.score, s.score);
        saveData.distance = max(saveData.distance, Math.floor(s.distance));
        save();
        open('end');
        if (s.settlement?.ok) sound.play('material');
        break;
      case 'react':
        sticker(get('emoji').getContext('2d'), data);
        moodTime = s.t;
        break;
      case 'reward':
        happy = s.t + .81;
        get('bonus').textContent = data.label + '  +' + data.n;
        break;
      case 'scissors':
        get('meter').classList.remove('pop');
        void get('meter').offsetWidth;
        get('meter').classList.add('pop');
        break;
      case 'notice':
        if (!s.cityRun || s.clock > 1) {
          show('tips', false);
          instructions = 0
        }
        break;
      case 'pickup':
        show('tips', false);
        instructions = 0;
        break;
      case 'flight':
        instructions = 0;
        show('tips', false);
        break;
      case 'healed':
        happy = s.t + 1.18;
        get('bonus').textContent = '蜂蜜牛排  ♥ +1';
        break;
      case 'land':
        if (pressing('boost') || steer.holdingBoost()) sim.boost();
        break
    }
    if (k === 'pause' || k === 'end' || k === 'menu' || k === 'begin') show('tips', false);
    if (k === 'end' || k === 'pause' || k === 'menu' || k === 'begin') {
      for (let b of pressed.values()) get(b).classList.remove('held');
      pressed.clear();
      physical.clear();
      steer.reset();
      if (k !== 'pause') show('hunt', false)
    }
    sound.play(k, data)
  }
  const proj = V(),
    target = V();

  function write(id, val) {
    if (get(id).textContent !== String(val)) get(id).textContent = val
  }

  function draw() {
    dash.draw();
    if (s.mode === 'menu' || s.mode === 'intro') {
      show('rush', false);
      return
    }
    const w = innerWidth,
      h = innerHeight;
    steer.draw();
    pursuitHud.draw()
    if (NYStory.active && s.distance > 704 && !s.slide27.tutorial) {
      s.slide27.tutorial = true;
      instructions = s.t + 5.7;
      get('tips').textContent = steer.isTouch() ? '左手向弯内滑，右手下滑按住，蓄满松右手' : mobileInput() ? '入弯按方向和刹车，蓄满松刹车喷射' : '入弯按方向键和 S，蓄满松 S 喷射';
      show('tips', true)
    }
    if (instructions && s.t > instructions) {
      instructions = 0;
      show('tips', false)
    }
    write('points', comma(s.score));
    write('metres', comma(s.distance));
    write('best', comma(saveData.score));
    write('area', zoneName(s.d));
    write('speed', Math.round(s.speed * 3.6));
    const D = s.drive,
      air = s.phase !== 'road',
      power = get('charge'),
      meter = get('meter'),
      phase = s.phase;
    power.style.transform = 'scaleX(' + (air ? (phase === 'flight' ? D.phaseLeft / RideDrive.dashSeconds : phase === 'pickup' ? 1 : 0) : D.charge) + ')';
    const label = air ? ({
      flight: '极速',
      hover: '寻找落点',
      pickup: '接应',
      return: '归位'
    })[phase] : D.braking ? '刹车' : D.burn ? '喷射' : D.boost ? '疾驰' : s.cityRun ? '挑战' : '巡航';
    show('rush', phase === 'flight');
    get('hud').classList.toggle('skySpeed', phase === 'flight');
    if (phase === 'flight') {
      write('rushSpeed', Math.round(3.6 * s.speed));
      get('rush').lastElementChild.style.transform = 'scaleX(' + D.phaseLeft / RideDrive.dashSeconds + ')'
    }
    get('hud').dataset.state = air ? 'air' : D.boost || 'road';
    write('boostInfo', NYStory.active ? (nyGuide(s) || label) : s.exitTime > 0 && !air ? '安全着陆' : label);
    write('meterText', air ? (phase === 'flight' ? D.phaseLeft.toFixed(1) + ' 秒' : '鹤望兰') : D.scissors ? '就绪' : '蓄能 ' + Math.floor(D.charge * 100) + '%');
    meter.classList.toggle('ready', D.scissors);
    get('boost').classList.add('ready');
    write('boostLabel', D.boost ? '疾驰' : '加速');
    write('jumpLabel', air ? '升高' : '跳跃');
    get('touch').classList.toggle('inSky', air);
    show('summon', !NYStory.active && D.scissors && s.mode === 'ride');
    get('roadNote').dataset.event = s.warning ? (s.chase ? 'rear' : 'crossing') : '';
    get("play").classList.toggle("rearAlert", !get("hunt").classList.contains("hidden"));
    const note = s.hunt || s.race || s.duel || s.errand || air && phase !== 'return' ? '' : s.warning || (s.phase === 'hover' ? '前方路口 · 滑翔等待' : s.phase === 'return' ? '安全归位' : s.shield ? '✿ 花瓣护盾' : s.iframes > 0 ? '保护 ' + s.iframes.toFixed(1) + ' s' : '');
    show('roadNote', !!note);
    write('roadNote', note);
    document.querySelectorAll('.heartBox i').forEach((x, i) => {
      x.classList.toggle('off', i >= s.life);
      x.classList.toggle('healing', s.collection > 0 && i === s.life - 1)
    });
    view.girl.head.getWorldPosition(proj);
    proj.y += 1;
    proj.project(view.camera);
    let x = (proj.x + 1) * w * .5,
      y = (1 - proj.y) * h * .5;
    let a = s.t - moodTime,
      b = get('bubble'),
      W = b.offsetWidth;
    let sc = (1 - .32 * exp(-a * 11) * cos(a * 25)) * (.98 + .026 * sin(6 * a)),
      fade = clamp((1.166 - a) * 5);
    b.style.opacity = s.moodLeft > 0 && !s.warning && !s.hunt && !s.race && !s.duel && !s.errand && s.phase === 'road' ? fade : 0;
    b.style.transform = `translate(${clamp(x+W*.612,2,w-W-4)}px,${max(h*.112,y-W*.732)}px) scale(${sc})`;
    b = get('bonus');
    b.style.opacity = clamp((happy - s.t) * 4.6);
    b.style.transform = `translate(${clamp(x-W*1.63,10,w-175)}px,${max(85,y-48+(happy-s.t)*44)}px)`;
  }
  return {
    draw,
    event,
    shop,
    steer,
    layout,
    platform,
    get dialog() {
      return dialog
    }
  }
}
// 只显示模拟器发来的本局回执，重绘和返回操作均不能写入奖励。
function challengeReceipt(pay, P) {
  if (!pay?.ok) return '<div class="hint">' + (pay?.msg || '本局暂无材料回执') + '</div>';
  const d = fcProfile(P.state),
    pending = P.dirty,
    icon = k => typeof ridePartIcon === 'function' ? ridePartIcon(k) : '';
  return '<div id="partsReceipt" class="raceReceipt">' + ['B', 'A'].map(k =>
    '<div class="racePrize prize' + k + '">' + icon(k) + '<span>' + k + '级' + (k === 'B' ? '齿轮' : '核心') + '<small>' + (pending ? '待写入' : '库存') + ' ' + d.parts[k] + '</small></span><strong>+' + pay.parts[k] + '</strong></div>').join('') + '</div>'
}

;
