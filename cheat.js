(function () {
  if (window.__rm) return;
  window.__rm = true;

  var speeds = [1, 1.5, 2, 3];
  var speedIndex = 0;
  var unlocked = false;
  var baseCruise = 46;
  var baseBrake = 18;

  var css = document.createElement('style');
  css.textContent = [
    '#rmBall{position:fixed;left:0;top:50%;transform:translateY(-50%);width:40px;height:58px;',
    'border-radius:0 28px 28px 0;background:linear-gradient(#ff8aa5,#f65b80);color:#fff;',
    'border:3px solid #fffdf7;border-left:none;display:flex;align-items:center;justify-content:center;',
    'font:900 15px/1 "Microsoft YaHei","PingFang SC",sans-serif;z-index:99998;user-select:none;',
    'box-shadow:2px 0 0 1px #63394a,0 6px 14px rgba(64,43,64,.35);transition:transform .25s,left .25s}',
    '#rmBall.hide{left:-20px;opacity:1}',
    '#rmPanel{position:fixed;left:44px;top:50%;width:236px;padding:16px 14px 12px;border-radius:22px;',
    'background:linear-gradient(#fff9ed,#ffe7e5);color:#402b40;border:4px solid #fffdf7;',
    'box-shadow:0 0 0 2px #63394a,0 7px 0 2px #844051,0 16px 30px rgba(64,43,64,.35);',
    'font:900 14px/1.5 "Microsoft YaHei","PingFang SC",sans-serif;z-index:99999;',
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
    '#rmTip{height:16px;font-size:11px;color:#c93a5f;text-align:center;font-weight:900}'
  ].join('');
  document.head.appendChild(css);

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
    '<div class="rmRow"><span>其他</span><div class="rmBtn" id="rmGod">无敌</div><div class="rmBtn" id="rmUnlock">全解锁</div></div>',
    '<div class="rmRow"><span></span><div class="rmBtn" id="rmLife">生命 9</div><div class="rmBtn" id="rmClose">收起</div></div>',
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
  }

  function addCoins(n) {
    n = parseInt(n, 10);
    if (!n || isNaN(n)) return say('数量无效');
    var p = profile();
    if (!p) return say('未找到存档');
    p.state.total = (p.state.total || 0) + n;
    p.state.wallet = (p.state.wallet || 0) + n;
    saveProfile(p);
    say('金币 +' + n);
  }

  function unlockAll() {
    var p = profile();
    if (!p) return say('未找到存档');
    var cat = p.catalog || {};
    Object.keys(cat).forEach(function (k) {
      var item = cat[k];
      var max = item && item.prices ? item.prices.length : 0;
      if (max > 0) p.state.owned[k] = max;
    });
    if (p.state.owned.suit !== undefined && p.state.owned.suit < 1) p.state.owned.suit = 1;
    Object.keys(p.state.on || {}).forEach(function (k) { p.state.on[k] = true; });
    if (!p.state.look) p.state.look = 'original';
    p.state.wallet = Math.max(p.state.wallet || 0, 999999);
    p.state.total = Math.max(p.state.total || 0, 999999);
    saveProfile(p);
    unlocked = true;
    say('已解锁全部 + 金币');
  }

  function applySpeed() {
    var m = speeds[speedIndex];
    try {
      if (typeof Tune !== 'undefined') {
        Tune.cruise = baseCruise * m;
        Tune.brake = baseBrake * m;
      }
    } catch (e) {}
    var s = state();
    if (s && s.drive) {
      try { s.drive.base = baseCruise * m; } catch (e) {}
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
    panel.querySelector('#rmGod').classList.toggle('on', god);
  }

  var god = false;

  ball.addEventListener('click', function () {
    ball.classList.remove('hide');
    panel.classList.toggle('on');
    mark();
    autoHide();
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
  panel.querySelector('#rmGod').addEventListener('click', function () {
    god = !god;
    var s = state();
    if (god && s) { s.iframes = 99; s.shield = true; }
    mark();
    say(god ? '无敌已开' : '无敌已关');
  });
  panel.querySelector('#rmClose').addEventListener('click', function () {
    panel.classList.remove('on');
    ball.classList.remove('hide');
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

  var hideTimer = null;
  function autoHide() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(function () {
      if (!panel.classList.contains('on')) ball.classList.add('hide');
    }, 4000);
  }
  ball.addEventListener('touchstart', autoHide);
  ball.addEventListener('mouseenter', function () { ball.classList.remove('hide'); });

  setInterval(function () {
    applySpeed();
    if (god) keep();
    mark();
  }, 200);
})();
