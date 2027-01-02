// src/platform.js
// 与摄影机、模拟和操作曲线无关。这里只处理平台事件及存档移交。
function ridePlatformError(message, canReload = true) {
  const modal = document.getElementById('boot');
  modal.classList.remove('hidden');
  modal.classList.add('platformIssue');
  const box = document.createElement('div');
  box.className = 'platformNotice';
  const text = document.createElement('strong');
  text.textContent = message;
  box.append(text);
  if (canReload) {
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'action main';
    retry.textContent = '重新打开';
    retry.onclick = () => location.reload();
    box.append(retry)
  }
  modal.replaceChildren(box)
}

function ridePlatformStart() {
  const vault = window.RideStorage;
  if (vault.reason || vault.recovering) {
    ridePlatformError(vault.reason || '正在恢复上次未完成的存档迁移…', !!vault.reason);
    if (vault.reason) window.RideUpdate?.confirm(false);
    return false
  }
  return true
}
window.addEventListener('ride-save-blocked', () => {
  window.skyPause?.();
  ridePlatformError(RideStorage.reason)
});

function connectPlatform({
  sim,
  sound,
  canOpen,
  menuFree
}) {
  const {
    s
  } = sim, meta = window.RIDE_META, vault = window.RideStorage;
  const web = meta.platform === 'pwa' && typeof makeRideWeb === 'function' ? makeRideWeb({
    menuFree,
    vault
  }) : null;
  const saves = makeSavePanel({
    migration: vault.migration,
    meta,
    flush: vault.flush,
    apply: (snapshot, expected) => {
      if (!canOpen()) throw Error('请回到主菜单后迁移。');
      return vault.apply(snapshot, expected)
    }
  });
  const open = () => saves.isOpen() || !!web?.showing() || vault.closed || !!vault.reason;

  function controls() {
    const tip = s.mode === 'menu' ? '' : '<div class="hint">请先返回主菜单，再迁移存档或切换版本。</div>';
    const save = s.mode === 'menu' ? '<button id="manageSave" class="action" type="button"><i data-i="road"></i>存档管理</button>' : '';
    return '<section class="settingsExtras">' + save + (web?.entry() || '') + tip +
      `<div class="edition">${web?'网页版':'安卓版'} · v${meta.version} · 构建 ${meta.build}</div></section>`
  }

  function bind() {
    const save = get('manageSave');
    if (save) save.onclick = () => {
      if (canOpen()) saves.open()
    };
    web?.bind()
  }

  function back() {
    if (saves.isOpen()) return saves.back();
    if (web?.showing()) return web.back();
    return open()
  }

  function resume() {
    if (document.hidden || vault.closed || !sound.ctx) return;
    try {
      sound.unlock()
    } catch {}
  }
  // iOS 可能在 pointerup 或 click 才授予声音播放权限。没有用户手势不强制创建音频上下文。
  function enable() {
    if (document.hidden || vault.closed || vault.reason) return;
    if (sound.ctx?.state === 'running' && !get('bgm').src) return;
    try {
      sound.unlock()
    } catch {}
  }
  let polling = false,
    queued = null;
  async function files() {
    if (meta.platform !== 'android' || !window.ready || document.hidden || polling || open() || s.mode !== 'menu') return;
    const bridge = window.Capacitor?.Plugins?.RideFiles;
    if (!bridge || !menuFree() && !canOpen()) return;
    polling = true;
    try {
      if (!queued?.available) queued = await bridge.resumePending();
      if (!queued?.available || document.hidden || s.mode !== 'menu' || open()) return;
      if (menuFree()) get('settings').click();
      if (!canOpen()) return;
      saves.open();
      if (saves.resumeFile(queued)) queued = null
    } catch {
      /* 无待恢复的浏览器或旧封装仍能进行正常的文件操作。 */
    } finally {
      polling = false
    }
  }
  const menu = () => {
    web?.offer();
    return files()
  };
  const onPage = () => {
    resume();
    web?.visible();
    menu()
  };
  if (meta.platform === 'android') window.addEventListener('focus', files);
  if (web) window.addEventListener('sky-resume', () => queueMicrotask(web.offer));
  document.addEventListener('pointerup', enable, true);
  document.addEventListener('touchend', enable, {
    passive: true,
    capture: true
  });
  document.addEventListener('click', enable, true);
  document.addEventListener('keydown', enable, true);
  window.addEventListener('pageshow', onPage);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) onPage()
  });
  return {
    controls,
    bind,
    open,
    back,
    resume,
    menu
  }
}

function rideViewport({
  view,
  vfx,
  hud,
  resetClock
}) {
  let handle = 0,
    settle = 0,
    lastW = innerWidth,
    lastH = innerHeight;

  function measure() {
    handle = 0;
    if (!innerWidth || !innerHeight) return;
    // 视口晚于转屏通知时，以实际布局尺寸为准，仍走原有 resize 及输入复位函数。
    if (innerWidth !== lastW || innerHeight !== lastH) {
      window.dispatchEvent(new Event('resize'));
      return
    }
    hud.layout.apply();
    resetClock()
  }

  function later() {
    if (!handle) handle = requestAnimationFrame(measure);
    clearTimeout(settle);
    settle = setTimeout(measure, 280)
  }
  window.addEventListener('resize', () => {
    if (!innerWidth || !innerHeight) return;
    lastW = innerWidth;
    lastH = innerHeight;
    view.resize();
    vfx?.resize();
    resetClock()
  });
  window.visualViewport?.addEventListener('resize', later);
  window.addEventListener('pageshow', later);
  window.addEventListener('orientationchange', later);
  screen.orientation?.addEventListener?.('change', later);
  document.addEventListener('gesturestart', e => {
    if (e.target?.closest?.('#screen,#play,#landing')) e.preventDefault()
  }, {
    passive: false
  });
  document.addEventListener('contextmenu', e => {
    if (e.target?.closest?.('#play,#screen,#landing,#controlEditor')) e.preventDefault()
  })
}

;
