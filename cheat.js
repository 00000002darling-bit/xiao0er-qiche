(function () {
  if (window.__rm) return;
  window.__rm = true;

  var speeds = [1, 1.5, 2, 3];
  var speedIndex = 0;
  var baseCruise = null;
  var baseBrake = null;

  var style = document.createElement('style');
  style.textContent = [
    '#rmBtn{position:fixed;right:16px;bottom:92px;width:56px;height:56px;border-radius:50%;',
    'background:linear-gradient(#ff8aa5,#f65b80);color:#fff;border:3px solid #fffdf7;',
    'box-shadow:0 0 0 2px #63394a,0 6px 0 2px #844051,0 12px 22px rgba(64,43,64,.35);',
    'font:900 19px/1 "Microsoft YaHei","PingFang SC",sans-serif;display:flex;align-items:center;',
    'justify-content:center;z-index:99998;user-select:none;cursor:pointer;transition:transform .08s}',
    '#rmBtn:active{transform:translateY(3px)}',
    '#rmPanel{position:fixed;right:16px;bottom:160px;width:252px;padding:18px 16px 14px;border-radius:24px;',
    'background:linear-gradient(#fff9ed,#ffe7e5);color:#402b40;border:4px solid #fffdf7;',
    'box-shadow:0 0 0 2px #63394a,0 7px 0 2px #844051,0 16px 32px rgba(64,43,64,.35);',
    'font:900 14px/1.5 "Microsoft YaHei","PingFang SC",sans-serif;z-index:99999;display:none;',
    'transform-origin:100% 100%;animation:rmIn .18s ease-out}',
    '@keyframes rmIn{from{opacity:0;transform:scale(.9)}to{opacity:1;transform:scale(1)}}',
    '#rmPanel h4{margin:0 0 12px;font-size:16px;color:#71374c;letter-spacing:1px;display:flex;',
    'align-items:center;gap:7px;font-weight:900}',
    '#rmPanel h4 i{width:11px;height:11px;border-radius:50%;background:#f65b80;display:inline-block;',
    'box-shadow:0 0 0 3px rgba(246,91,128,.22)}',
    '.rmRow{display:flex;gap:6px;margin-bottom:9px;align-items:center}',
    '.rmRow>span{width:38px;color:#71374c;font-size:12px;flex:none}',
    '.rmRow input{flex:1;min-width:0;height:34px;padding:0 10px;border-radius:12px;',
    'border:2px solid #f0c9cd;background:#fffdf7;color:#402b40;font:900 13px/1 "Microsoft YaHei",sans-serif;outline:none}',
    '.rmRow input:focus{border-color:#f65b80}',
    '.rmBtn{flex:1;height:34px;border-radius:12px;background:#fffdf7;border:2px solid #f0c9cd;',
    'color:#71374c;font:900 13px/1 "Microsoft YaHei",sans-serif;display:flex;align-items:center;',
    'justify-content:center;cursor:pointer;user-select:none;box-shadow:0 3px 0 #e8b9c1;transition:transform .08s}',
    '.rmBtn:active{transform:translateY(2px);box-shadow:0 1px 0 #e8b9c1}',
    '.rmBtn.on{background:#f65b80;border-color:#f65b80;color:#fff;box-shadow:0 3px 0 #c93a5f}',
    '.rmBtn.wide{flex:2}'
  ].join('');
  document.head.appendChild(style);

  var btn = document.createElement('div');
  btn.id = 'rmBtn';
  btn.textContent = '改';
  document.body.appendChild(btn);

  var panel = document.createElement('div');
  panel.id = 'rmPanel';
  panel.innerHTML = [
    '<h4><i></i>DOM</h4>',
    '<div class="rmRow"><span>金币</span><input id="rmCoin" type="number" placeholder="输入数量"><div class="rmBtn" id="rmAdd">加</div></div>',
    '<div class="rmRow"><span></span><div class="rmBtn" id="rmAdd1">+1k</div><div class="rmBtn" id="rmAdd2">+1w</div><div class="rmBtn" id="rmAdd3">+10w</div></div>',
    '<div class="rmRow"><span>速度</span><div class="rmBtn" data-s="0">1x</div><div class="rmBtn" data-s="1">1.5x</div><div class="rmBtn" data-s="2">2x</div><div class="rmBtn" data-s="3">3x</div></div>',
    '<div class="rmRow"><span>其他</span><div class="rmBtn" id="rmLife">生命9</div><div class="rmBtn" id="rmUnlock">全解锁</div></div>',
    '<div class="rmRow"><span></span><div class="rmBtn" id="rmClose">关闭</div></div>'
  ].join('');
  document.body.appendChild(panel);

  function patchProfile(fn) {
    var keys = [];
    for (var i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
    for (var j = 0; j < keys.length; j++) {
      var raw = localStorage.getItem(keys[j]);
      if (!raw || raw.charAt(0) !== '{') continue;
      var data;
      try { data = JSON.parse(raw); } catch (e) { continue; }
      if (!data || typeof data !== 'object') continue;
      if (typeof data.wallet === 'number' || typeof data.total === 'number') {
        fn(data);
        data.revision = (data.revision || 0) + 1;
        localStorage.setItem(keys[j], JSON.stringify(data));
      }
    }
  }

  function addCoins(n) {
    n = parseInt(n, 10);
    if (!n || isNaN(n)) return;
    patchProfile(function (d) {
      d.total = (d.total || 0) + n;
      d.wallet = (d.wallet || 0) + n;
    });
    location.reload();
  }

  function unlockAll() {
    patchProfile(function (d) {
      if (d.owned && typeof d.owned === 'object') {
        Object.keys(d.owned).forEach(function (k) { d.owned[k] = 9; });
      }
      if (d.on && typeof d.on === 'object') {
        Object.keys(d.on).forEach(function (k) { d.on[k] = true; });
      }
    });
    location.reload();
  }

  function applySpeed() {
    if (typeof Tune === 'undefined') return;
    if (baseCruise === null) {
      baseCruise = Tune.cruise;
      baseBrake = Tune.brake;
    }
    var m = speeds[speedIndex];
    Tune.cruise = baseCruise * m;
    Tune.brake = baseBrake * m;
  }

  function markSpeed() {
    var list = panel.querySelectorAll('[data-s]');
    for (var i = 0; i < list.length; i++) {
      list[i].classList.toggle('on', Number(list[i].getAttribute('data-s')) === speedIndex);
    }
  }

  btn.addEventListener('click', function () {
    panel.style.display = panel.style.display === 'block' ? 'none' : 'block';
    markSpeed();
  });

  panel.querySelector('#rmAdd').addEventListener('click', function () {
    addCoins(panel.querySelector('#rmCoin').value);
  });
  panel.querySelector('#rmAdd1').addEventListener('click', function () { addCoins(1000); });
  panel.querySelector('#rmAdd2').addEventListener('click', function () { addCoins(10000); });
  panel.querySelector('#rmAdd3').addEventListener('click', function () { addCoins(100000); });
  panel.querySelector('#rmLife').addEventListener('click', function () {
    if (typeof Tune !== 'undefined') Tune.lives = 9;
  });
  panel.querySelector('#rmUnlock').addEventListener('click', unlockAll);
  panel.querySelector('#rmClose').addEventListener('click', function () { panel.style.display = 'none'; });

  var speedBtns = panel.querySelectorAll('[data-s]');
  for (var k = 0; k < speedBtns.length; k++) {
    speedBtns[k].addEventListener('click', function () {
      speedIndex = Number(this.getAttribute('data-s'));
      applySpeed();
      markSpeed();
    });
  }

  setInterval(applySpeed, 500);
})();
