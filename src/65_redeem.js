// src/redeem.js
// 兑换码：设置面板里输入，命中即解锁全部装备（车库装扮 + 城市车队的伙伴/载具/装饰）。
const RIDE_CODES = {
  '02天下第一': '解锁全部装备'
};

function redeemRideCode(text) {
  const code = String(text || '').trim();
  if (!RIDE_CODES[code]) return false;
  if (typeof rideProfile === 'undefined' || !rideProfile || typeof rideProfile.unlockAll !== 'function') return false;
  return rideProfile.unlockAll()
}

function redeemRow() {
  return '<div class="setting"><span>兑换码</span><div class="choices redeemRow">' +
    '<input id="redeemCode" type="text" placeholder="输入兑换码" autocomplete="off" spellcheck="false" maxlength="32">' +
    '<button type="button" id="redeemBtn">兑换</button></div></div><div class="hint" id="redeemMsg"></div>'
}

function bindRedeem() {
  const input = document.getElementById('redeemCode'),
    button = document.getElementById('redeemBtn'),
    msg = document.getElementById('redeemMsg');
  if (!input || !button || !msg) return;
  const run = () => {
    const text = input.value.trim();
    const ok = redeemRideCode(text);
    msg.textContent = ok ? '兑换成功：已解锁全部装备' : (text ? '兑换码无效' : '请输入兑换码');
    msg.className = 'hint ' + (ok ? 'redeemOk' : 'redeemBad');
    if (ok) {
      input.value = '';
      try {
        window.game?.sound?.play('button')
      } catch (_) {}
    }
  };
  button.onclick = run;
  input.onkeydown = e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      run()
    }
  }
}
