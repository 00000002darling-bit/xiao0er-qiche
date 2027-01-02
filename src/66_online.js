// src/online.js
// 本地局域网联机挑战。原生端（window.AndroidBridge）负责 UDP 配对发现 + TCP 通道，
// 这里只做界面、配对码输入和双方状态同步。浏览器里没有 AndroidBridge 时自动隐藏入口。
const RideLan = (() => {
  const bridge = () => window.AndroidBridge;
  let role = '', code = '', connected = false, riding = false, sentGo = false;
  const mine = { d: 0, s: 0, hp: 0, done: false };
  const opp = { d: 0, s: 0, hp: 0, done: false };
  let tick = 0, hudEl = null, panel = null, statusEl = null;

  const style = document.createElement('style');
  style.textContent = `
  #lanPanel{position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:#2a1a2ecc;z-index:60;padding:6vmin}
  #lanPanel.on{display:flex}
  #lanCard{width:min(92vw,34em);background:linear-gradient(#3a2640,#2b1c30);border:.2em solid #ffffff44;border-radius:1.2em;padding:1.2em 1.3em;color:var(--cream);font-weight:800}
  #lanCard h3{margin:.1em 0 .7em;font-size:1.25em;letter-spacing:.05em}
  #lanCard .row{display:flex;gap:.6em;margin:.55em 0}
  #lanCard button{flex:1;padding:.62em .8em;border-radius:.7em;font-weight:900;background:#ffffff22;color:var(--cream)}
  #lanCard button.main{background:linear-gradient(#ffd66b,#f6a93b);color:#402b40}
  #lanCard input{flex:1;min-width:0;font:inherit;font-weight:900;font-size:1.15em;text-align:center;letter-spacing:.3em;padding:.5em;border-radius:.7em;border:.14em solid #ffffff55;background:#1d1222;color:var(--cream)}
  #lanStatus{margin:.5em 0;font-size:.92em;color:#ffe9a8;word-break:break-all}
  #lanCode{font-size:2.2em;letter-spacing:.35em;text-align:center;margin:.3em 0;color:#fff}
  #lanHud{position:absolute;left:50%;transform:translateX(-50%);top:max(9vmin,env(safe-area-inset-top));display:none;z-index:40;
    background:#2a1a2ecc;border:.14em solid #ffffff33;border-radius:.9em;padding:.45em .9em;color:var(--cream);font-weight:900;font-size:.95em;text-align:center}
  #lanHud.on{display:block}
  #lanHud b{color:#ffd66b}
  `;
  document.head.append(style);

  function mk(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function buildPanel() {
    panel = mk('div');
    panel.id = 'lanPanel';
    const card = mk('div');
    card.id = 'lanCard';
    card.append(mk('h3', '', '联机挑战 · 局域网配对'));
    const rowA = mk('div', 'row');
    const bHost = mk('button', 'main', '创建房间');
    bHost.id = 'lanHost';
    rowA.append(bHost);
    card.append(rowA);
    const rowB = mk('div', 'row');
    const input = mk('input');
    input.id = 'lanCodeInput';
    input.placeholder = '输入配对码';
    input.inputMode = 'numeric';
    input.maxLength = 6;
    const bJoin = mk('button', 'main', '加入');
    bJoin.id = 'lanJoin';
    rowB.append(input, bJoin);
    card.append(rowB);
    const codeEl = mk('div');
    codeEl.id = 'lanCode';
    statusEl = mk('div');
    statusEl.id = 'lanStatus';
    statusEl.textContent = '同一 Wi-Fi 下，一台创建房间、另一台输入配对码即可加入。';
    const rowC = mk('div', 'row');
    const bClose = mk('button', '', '关闭');
    bClose.id = 'lanClose';
    rowC.append(bClose);
    card.append(codeEl, statusEl, rowC);
    panel.append(card);
    document.body.append(panel);

    bHost.onclick = () => {
      if (!bridge()?.host) return setStatus('当前环境不支持联机（需要在安卓应用里打开）。');
      role = 'host';
      codeEl.textContent = '';
      setStatus('正在创建房间…');
      try {
        const res = JSON.parse(bridge().host() || '{}');
        code = String(res.code || '');
        codeEl.textContent = code;
        setStatus('配对码已生成，等好友在同一 Wi-Fi 下输入它。')
      } catch (e) {
        setStatus('创建房间失败：' + e.message)
      }
    };
    bJoin.onclick = () => {
      if (!bridge()?.join) return setStatus('当前环境不支持联机（需要在安卓应用里打开）。');
      const c = input.value.trim();
      if (!/^\d{3,6}$/.test(c)) return setStatus('请输入 4 位数字配对码。');
      role = 'guest';
      codeEl.textContent = c;
      setStatus('正在搜索同一 Wi-Fi 下的房间…');
      bridge().join(c)
    };
    bClose.onclick = () => {
      panel.classList.remove('on');
      if (bridge()?.stop && !riding) bridge().stop();
      connected = false;
      role = ''
    }
  }

  function setStatus(text) {
    if (statusEl) statusEl.textContent = text
  }

  function showHud(on) {
    if (!hudEl) return;
    hudEl.classList.toggle('on', !!on)
  }

  function buildHud() {
    hudEl = mk('div');
    hudEl.id = 'lanHud';
    hudEl.textContent = '';
    document.body.append(hudEl)
  }

  function renderHud() {
    if (!hudEl) return;
    if (!connected) return showHud(false);
    if (!riding) return showHud(false);
    hudEl.innerHTML = '联机挑战　你 <b>' + Math.round(mine.d) + '</b> m / 对手 <b>' + Math.round(opp.d) + '</b> m' +
      (opp.done ? '（对手已完成）' : '')
  }

  function send(obj) {
    try {
      bridge()?.send?.(JSON.stringify(obj))
    } catch (_) {}
  }

  function startRide() {
    if (riding) return;
    const startBtn = document.getElementById('start');
    if (startBtn) startBtn.click();
    send({ t: 'go' })
  }

  function onMessage(text) {
    let m;
    try {
      m = typeof text === 'string' ? JSON.parse(text) : text
    } catch (_) {
      return
    }
    if (!m || typeof m !== 'object') return;
    if (m.t === 'go') {
      riding = false;
      startRide()
    } else if (m.t === 'st') {
      opp.d = Number(m.d) || 0;
      opp.s = Number(m.s) || 0;
      opp.done = !!m.done;
      renderHud()
    } else if (m.t === 'end') {
      opp.d = Number(m.d) || opp.d;
      opp.done = true;
      renderHud();
      finishResult()
    }
  }

  let resultShown = false;

  function finishResult() {
    if (resultShown) return;
    resultShown = true;
    riding = false;
    showHud(false);
    const win = mine.d > opp.d ? '你赢了！' : mine.d < opp.d ? '对手更远，再来一局？' : '打平了！';
    setStatus(win + '　你 ' + Math.round(mine.d) + ' m ／ 对手 ' + Math.round(opp.d) + ' m');
    panel.classList.add('on');
    codeEl.textContent = ''
  }

  function loop() {
    requestAnimationFrame(loop);
    tick++;
    if (tick % 12) return;              // 约 5Hz
    const s = window.game?.sim?.s;
    if (!s) return;
    if (s.mode === 'ride') {
      riding = true;
      mine.d = s.distance || 0;
      mine.s = s.score || 0;
      mine.hp = s.hearts || 0;
      mine.done = false;
      if (connected) send({ t: 'st', d: mine.d, s: mine.s, hp: mine.hp, done: false });
      renderHud()
    } else if (riding) {
      // 本局结束
      riding = false;
      mine.done = true;
      if (connected) {
        send({ t: 'end', d: mine.d, s: mine.s });
        finishResult()
      }
      showHud(false)
    }
  }

  function boot() {
    const btn = document.getElementById('lanBtn');
    if (!btn) return;
    if (!bridge()) {
      btn.style.display = 'none';
      return
    }
    buildPanel();
    buildHud();
    btn.onclick = () => {
      panel.classList.add('on');
      setStatus(connected ? '已连接，可以直接开始骑行。' : '同一 Wi-Fi 下，一台创建房间、另一台输入配对码即可加入。')
    };
    requestAnimationFrame(loop)
  }

  // 原生端回调
  window.__rideLan = {
    recv(text) {
      onMessage(text)
    },
    state(evt) {
      let m = {};
      try {
        m = JSON.parse(evt || '{}')
      } catch (_) {}
      if (m.t === 'connected') {
        connected = true;
        setStatus('已连接好友，点「开始骑行」同步出发。');
        codeEl.textContent = code;
        const row = panel.querySelector('.row:last-of-type');
        if (!document.getElementById('lanStart')) {
          const b = mk('button', 'main', '开始骑行');
          b.id = 'lanStart';
          b.onclick = () => {
            panel.classList.remove('on');
            startRide()
          };
          panel.querySelector('#lanCard').insertBefore(b, statusEl);
        }
      } else if (m.t === 'closed') {
        connected = false;
        riding = false;
        showHud(false);
        setStatus('连接已断开。')
      } else if (m.t === 'error') {
        setStatus('联机出错：' + (m.message || '未知'))
      } else if (m.t === 'waiting') {
        setStatus('房间已就绪，等待好友输入配对码…')
      }
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  return { show: () => panel?.classList.add('on'), startRide, onMessage };
})();
