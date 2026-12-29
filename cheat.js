(function () {
  if (window.__rm) return;
  window.__rm = true;

  var ACCOUNTS = 'x0e_accounts';
  var GARAGE = 'ch02ride_garage_1';
  var SETTINGS = 'ch02ride_v01';
  var LAYOUT = 'ch02ride_layout_1';

  var speeds = [1, 1.5, 2, 3];
  var speedIndex = 0;
  var timeScale = 1;
  var dashOn = false;
  var rafHooked = false;
  var vTime = 0;
  var lastRaw = 0;
  function hookRaf() {
    if (rafHooked) return;
    rafHooked = true;
    var orig = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = function (cb) {
      return orig(function (t) {
        if (!lastRaw) {
          lastRaw = t;
          vTime = t;
        }
        var d = t - lastRaw;
        lastRaw = t;
        if (!(d > 0)) d = 16;
        if (d > 100) d = 100;
        vTime += d * timeScale;
        cb(vTime);
      });
    };
  }
  var god = false;
  var unlocked = false;
  var baseCruise = 46;
  var baseBrake = 18;

  function readAccounts() {
    try {
      var raw = localStorage.getItem(ACCOUNTS);
      var obj = raw ? JSON.parse(raw) : {};
      if (!obj || typeof obj !== 'object') obj = {};
      if (!obj.accounts) obj.accounts = {};
      return obj;
    } catch (e) {
      return { accounts: {} };
    }
  }

  function writeAccounts(obj) {
    try { localStorage.setItem(ACCOUNTS, JSON.stringify(obj)); } catch (e) {}
  }

  function currentAccount() {
    var a = readAccounts();
    if (!a.current || !a.accounts[a.current]) return null;
    return a.accounts[a.current];
  }

  var css = document.createElement('style');
  css.textContent = [
    '#rmBall{position:fixed;left:0;top:50%;transform:translateY(-50%);width:36px;height:44px;',
    'border-radius:0 22px 22px 0;background:linear-gradient(#ff9db4,#f65b80);color:#fff;',
    'border:2px solid #fffdf7;border-left:none;display:flex;align-items:center;justify-content:center;',
    'font:900 13px/1 "Microsoft YaHei","PingFang SC",sans-serif;z-index:2147483647;user-select:none;',
    'box-shadow:2px 0 0 1px #63394a,0 4px 10px rgba(64,43,64,.28);opacity:.92}',
    '#rmPanel{position:fixed;left:44px;top:50%;width:236px;padding:16px 14px 12px;border-radius:22px;',
    'background:linear-gradient(#fff9ed,#ffe7e5);color:#402b40;border:4px solid #fffdf7;',
    'box-shadow:0 0 0 2px #63394a,0 7px 0 2px #844051,0 16px 30px rgba(64,43,64,.35);',
    'font:900 14px/1.5 "Microsoft YaHei","PingFang SC",sans-serif;z-index:2147483647;',
    'transform:translateY(-50%) scale(.86);opacity:0;pointer-events:none;',
    'transition:transform .22s cubic-bezier(.2,1.3,.5,1),opacity .18s;transform-origin:0 50%}',
    '#rmPanel.on{transform:translateY(-50%) scale(1);opacity:1;pointer-events:auto}',
    '#rmPanel h4{margin:0 0 12px;font-size:16px;color:#71374c;letter-spacing:2px;display:flex;',
    'align-items:center;gap:7px;font-weight:900}',
    '#rmPanel h4 i{width:11px;height:11px;border-radius:50%;background:#f65b80;display:inline-block;',
    'box-shadow:0 0 0 3px rgba(246,91,128,.22)}',
    '.rmRow{display:flex;gap:6px;margin-bottom:9px;align-items:center}',
    '.rmRow>span{width:36px;color:#71374c;font-size:12px;flex:none}',
    '.rmRow input{flex:1;min-width:0;height:34px;padding:0 10px;border-radius:12px;',
    'border:2px solid #f0c9cd;background:#fffdf7;color:#402b40;font:900 13px/1 "Microsoft YaHei",sans-serif;outline:none}',
    '.rmBtn{flex:1;height:34px;border-radius:12px;background:#fffdf7;border:2px solid #f0c9cd;',
    'color:#71374c;font:900 13px/1 "Microsoft YaHei",sans-serif;display:flex;align-items:center;',
    'justify-content:center;cursor:pointer;user-select:none;box-shadow:0 3px 0 #e8b9c1;transition:transform .08s}',
    '.rmBtn:active{transform:translateY(2px);box-shadow:0 1px 0 #e8b9c1}',
    '.rmBtn.on{background:#f65b80;border-color:#f65b80;color:#fff;box-shadow:0 3px 0 #c93a5f}',
    '#rmTip{height:16px;font-size:11px;color:#c93a5f;text-align:center;font-weight:900}',
    '#rmReg{position:fixed;inset:0;z-index:2147483646;display:flex;align-items:center;justify-content:center;',
    'background:radial-gradient(ellipse at 44% 35%,#fff8f6,#dedce8);',
    'font:900 14px/1.5 "Microsoft YaHei","PingFang SC",sans-serif;color:#402b40}',
    '#rmReg .box{width:min(320px,86vw);padding:24px 20px;border-radius:24px;text-align:center;',
    'background:linear-gradient(#fff9ed,#ffe7e5);border:4px solid #fffdf7;',
    'box-shadow:0 0 0 2px #63394a,0 7px 0 2px #844051,0 16px 30px rgba(64,43,64,.35)}',
    '#rmReg h3{margin:0 0 6px;font-size:19px;color:#71374c;letter-spacing:2px}',
    '#rmReg p{margin:0 0 14px;font-size:12px;color:#a06276;font-weight:700}',
    '#rmReg input{width:100%;height:40px;padding:0 12px;border-radius:14px;border:2px solid #f0c9cd;',
    'background:#fffdf7;color:#402b40;font:900 14px/1 "Microsoft YaHei",sans-serif;outline:none;text-align:center}',
    '#rmReg .go{margin-top:12px;height:42px;border-radius:14px;background:#f65b80;color:#fff;',
    'display:flex;align-items:center;justify-content:center;box-shadow:0 4px 0 #c93a5f;cursor:pointer}',
    '#rmReg .go:active{transform:translateY(2px);box-shadow:0 2px 0 #c93a5f}',
    '#rmReg .tip{height:16px;margin-top:8px;font-size:11px;color:#c93a5f}'
  ].join('');
  document.head.appendChild(css);

  function storageOk() {
    try {
      localStorage.setItem('__t', '1');
      localStorage.removeItem('__t');
      return true;
    } catch (e) {
      return false;
    }
  }

  function register() {
    if (currentAccount()) return;
    if (!storageOk()) return;
    var wrap = document.createElement('div');
    wrap.id = 'rmReg';
    wrap.innerHTML = [
      '<div class="box">',
      '<h3>小零二骑车</h3>',
      '<p>输入昵称注册，存档按昵称分开保存</p>',
      '<input id="rmRegName" maxlength="12" placeholder="你的昵称">',
      '<div class="go" id="rmRegGo">注册并开始</div>',
      '<div class="tip" id="rmRegTip"></div>',
      '</div>'
    ].join('');
    document.body.appendChild(wrap);

    var input = wrap.querySelector('#rmRegName');
    var tip = wrap.querySelector('#rmRegTip');
    wrap.querySelector('#rmRegGo').addEventListener('click', function () {
      var name = input.value.trim();
      if (!name) {
        tip.textContent = '先写个昵称';
        return;
      }
      var all = readAccounts();
      if (!all.accounts[name]) {
        all.accounts[name] = {
          created: Date.now(),
          garage: localStorage.getItem(GARAGE) || '',
          v01: localStorage.getItem(SETTINGS) || '',
          layout: localStorage.getItem(LAYOUT) || ''
        };
      } else {
        var acc = all.accounts[name];
        if (acc.garage) localStorage.setItem(GARAGE, acc.garage);
        if (acc.v01) localStorage.setItem(SETTINGS, acc.v01);
        if (acc.layout) localStorage.setItem(LAYOUT, acc.layout);
      }
      all.current = name;
      writeAccounts(all);
      location.reload();
    });
  }

  function syncFromAccount() {
    var acc = currentAccount();
    if (!acc) return;
    var g = localStorage.getItem(GARAGE);
    var v = localStorage.getItem(SETTINGS);
    var l = localStorage.getItem(LAYOUT);
    if (acc.garage && acc.garage !== g) localStorage.setItem(GARAGE, acc.garage);
    if (acc.v01 && acc.v01 !== v) localStorage.setItem(SETTINGS, acc.v01);
    if (acc.layout && acc.layout !== l) localStorage.setItem(LAYOUT, acc.layout);
  }

  function syncToAccount() {
    var all = readAccounts();
    if (!all.current || !all.accounts[all.current]) return;
    var acc = all.accounts[all.current];
    var g = localStorage.getItem(GARAGE) || '';
    var v = localStorage.getItem(SETTINGS) || '';
    var l = localStorage.getItem(LAYOUT) || '';
    if (acc.garage !== g || acc.v01 !== v || acc.layout !== l) {
      acc.garage = g;
      acc.v01 = v;
      acc.layout = l;
      writeAccounts(all);
    }
  }

  syncFromAccount();
  register();

  var ball = document.createElement('div');
  ball.id = 'rmBall';
  ball.textContent = '改';
  document.body.appendChild(ball);

  var panel = document.createElement('div');
  panel.id = 'rmPanel';
  panel.innerHTML = [
    '<h4><i></i>DOM</h4>',
    '<div class="rmRow"><span>金币</span><input id="rmCoin" type="number" placeholder="数量"></div>',
    '<div class="rmRow"><span></span><div class="rmBtn" id="rmAdd1">+1k</div><div class="rmBtn" id="rmAdd2">+1w</div><div class="rmBtn" id="rmAdd3">加</div></div>',
    '<div class="rmRow"><span>速度</span><div class="rmBtn" data-s="0">1x</div><div class="rmBtn" data-s="1">1.5x</div><div class="rmBtn" data-s="2">2x</div><div class="rmBtn" data-s="3">3x</div></div>',
    '<div class="rmRow"><span>其他</span><div class="rmBtn" id="rmGod">无敌</div><div class="rmBtn" id="rmDash">冲刺</div></div>',
    '<div class="rmRow"><span></span><div class="rmBtn" id="rmUnlock">全解锁</div><div class="rmBtn" id="rmLife">生命9</div></div>',
    '<div class="rmRow"><span></span><div class="rmBtn" id="rmClose">收起</div></div>',
    '<div class="rmRow"><span>存档</span><div class="rmBtn" id="rmExport">导出</div><div class="rmBtn" id="rmImport">导入</div></div>',
    '<div id="rmTip"></div>'
  ].join('');
  document.body.appendChild(panel);

  var tip = panel.querySelector('#rmTip');
  var tipTimer = null;

  function say(t) {
    tip.textContent = t;
    clearTimeout(tipTimer);
    tipTimer = setTimeout(function () { tip.textContent = ''; }, 1600);
  }

  function state() {
    var g = window.game;
    return g && g.sim && g.sim.s ? g.sim.s : null;
  }

  function profile() {
    var p = window.rideProfile;
    return p && p.state ? p : null;
  }

  function saveProfile(p) {
    try {
      p.state.revision = (p.state.revision || 0) + 1;
      if (typeof p.flush === 'function') p.flush();
    } catch (e) {}
    syncToAccount();
  }

  function addCoins(n) {
    n = parseInt(n, 10);
    if (!n || isNaN(n)) return say('数量无效');
    var p = profile();
    if (!p) return say('未找到存档');
    var r = null;
    try { r = p.award('air', n); } catch (e) {}
    if (!r) {
      var times = Math.min(4000, Math.max(1, Math.ceil(n / 5)));
      for (var i = 0; i < times; i++) {
        if (!p.award('cell')) break;
      }
    }
    syncToAccount();
    say('金币 +' + n);
  }

  function unlockAll() {
    var p = profile();
    if (!p) return say('未找到存档');
    try { p.award('air', 500000); } catch (e) {}
    var cat = p.catalog || {};
    Object.keys(cat).forEach(function (k) {
      for (var i = 0; i < 12; i++) {
        var item = p.getItem(k);
        if (!item || item.price === undefined) break;
        if (!p.use(k, item.price)) break;
      }
    });
    syncToAccount();
    unlocked = true;
    say('已解锁全部 + 金币');
  }

  function applySpeed() {
    timeScale = speeds[speedIndex];
    if (timeScale !== 1) hookRaf();
  }

  function keepDash() {
    var g = window.game;
    if (!g || !g.sim) return;
    var st = g.sim.s;
    if (!st || !st.drive) return;
    var D = st.drive;
    try { D.nitro = 1; } catch (e) {}
    if (D.phase === 'road') {
      D._charge = D.cap;
      if (typeof g.sim.summon === 'function') g.sim.summon();
    } else if (D.phase === 'flight') {
      D._phase = Math.max(D._phase || 0, 480);
    }
  }

  function keep() {
    var s = state();
    if (!s) return;
    if (unlocked && s.life !== undefined) s.life = 9;
    if (s.iframes !== undefined) s.iframes = Math.max(s.iframes, 60);
    s.shield = true;
  }

  function mark() {
    var list = panel.querySelectorAll('[data-s]');
    for (var i = 0; i < list.length; i++) {
      list[i].classList.toggle('on', Number(list[i].getAttribute('data-s')) === speedIndex);
    }
    var gd = panel.querySelector('#rmGod');
    if (gd) gd.classList.toggle('on', god);
    var db = panel.querySelector('#rmDash');
    if (db) db.classList.toggle('on', dashOn);
  }

  ball.addEventListener('click', function () {
    panel.classList.toggle('on');
    mark();
  });

  panel.querySelector('#rmAdd1').addEventListener('click', function () { addCoins(1000); });
  panel.querySelector('#rmAdd2').addEventListener('click', function () { addCoins(10000); });
  panel.querySelector('#rmAdd3').addEventListener('click', function () {
    addCoins(panel.querySelector('#rmCoin').value);
  });
  panel.querySelector('#rmUnlock').addEventListener('click', unlockAll);
  panel.querySelector('#rmLife').addEventListener('click', function () {
    var s = state();
    if (s) s.life = 9;
    if (typeof Tune !== 'undefined') Tune.lives = 9;
    say('生命 9');
  });
  panel.querySelector('#rmDash').addEventListener('click', function () {
    dashOn = !dashOn;
    if (dashOn) keepDash();
    mark();
    say(dashOn ? '无限冲刺已开' : '无限冲刺已关');
  });
  panel.querySelector('#rmGod').addEventListener('click', function () {
    god = !god;
    var s = state();
    if (god && s) { s.iframes = 99; s.shield = true; }
    mark();
    say(god ? '无敌已开' : '无敌已关');
  });
  panel.querySelector('#rmClose').addEventListener('click', function () {
    panel.classList.remove('on');
  });

  var btns = panel.querySelectorAll('[data-s]');
  for (var i = 0; i < btns.length; i++) {
    btns[i].addEventListener('click', function () {
      speedIndex = Number(this.getAttribute('data-s'));
      applySpeed();
      mark();
      say('速度 ' + speeds[speedIndex] + 'x');
    });
  }

  panel.querySelector('#rmExport').addEventListener('click', function () {
    var blob = new Blob([JSON.stringify(readAccounts(), null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'x0e-data.json';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    say('已导出存档文件');
  });

  var picker = document.createElement('input');
  picker.type = 'file';
  picker.accept = 'application/json';
  picker.style.display = 'none';
  document.body.appendChild(picker);
  picker.addEventListener('change', function () {
    var f = picker.files && picker.files[0];
    if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      try {
        var data = JSON.parse(String(r.result));
        if (data && data.accounts) {
          writeAccounts(data);
          say('导入成功');
          setTimeout(function () { location.reload(); }, 600);
        } else {
          say('文件格式不对');
        }
      } catch (e) {
        say('文件格式不对');
      }
    };
    r.readAsText(f);
    picker.value = '';
  });
  panel.querySelector('#rmImport').addEventListener('click', function () { picker.click(); });

  window.addEventListener('beforeunload', syncToAccount);
  setInterval(function () {
    if (dashOn) keepDash();
    if (god) keep();
    syncToAccount();
  }, 120);
})();
