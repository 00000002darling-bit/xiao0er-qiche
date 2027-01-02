// src/main.js

function setup() {
  if (window.rideBootInterrupted || !ridePlatformStart()) return;
  let canvas = get('screen'),
    renderer;
  try {
    renderer = new T.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance'
    });
    if (!renderer.capabilities.isWebGL2) saveData.quality = 0
  } catch (e) {
    ridePlatformError('当前设备无法启动 3D 画面。请开启硬件加速，或用新版 Chrome、Edge 或 Safari 打开。');
    window.RideUpdate?.confirm(false);
    return
  }

  const view = gameView(renderer),
    sound = typeof makeAudio === 'function' ? makeAudio() : {
      play() {},
      unlock() {},
      vol() {},
      tick() {},
      suspend() {}
    };
  let hud, vfx, duet;
  const sim = simulator(view, (k, d) => {
      hud?.event(k, d);
      vfx?.event(k, d);
      duet?.event(k, d)
    }),
    s = sim.s;
  s.quality = saveData.quality;
  hud = ui(view, sim, sound);
  vfx = typeof makeVFX === 'function' ? makeVFX(view, sim) : null;
  duet = makeDuet(view, sim, sound);
  const festival = nyUI = makeFestival(view, sim, renderer, sound, hud),
    route = makeNYRoute(view);
  const cup = makeCupUI(view, sim, renderer, sound, hud, festival);
  window.game = {
    view,
    sim,
    sound,
    hud,
    vfx,
    duet,
    cup
  };
  let lost = false,
    retryTimer;
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    lost = true;
    window.skyPause();
    // 旧路段解绑必须早于 Three.js 重建上下文，以免旧缓冲区在新上下文被释放。
    view.world.rebuild();
    ridePlatformError('3D 画面正在恢复，游戏已暂停。', false);
    clearTimeout(retryTimer);
    retryTimer = setTimeout(() => {
      if (lost) ridePlatformError('3D 画面暂未恢复。可重新打开游戏，已保存的存档会保留。')
    }, 15000)
  });
  let prev = performance.now(),
    first = true,
    wasStopped = false,
    cacheW = 0,
    cachedD = NaN;
  const resetClock = () => {
    prev = performance.now();
    wasStopped = false
  };
  document.addEventListener('visibilitychange', resetClock);
  window.addEventListener('pageshow', resetClock);
  window.addEventListener('focus', resetClock);
  window.addEventListener('sky-resume', resetClock);
  rideViewport({
    view,
    vfx,
    hud,
    resetClock
  });
  canvas.addEventListener('webglcontextrestored', () => {
    clearTimeout(retryTimer);
    lost = false;
    view.resize();
    vfx?.resize();
    resetClock();
    if (!RideStorage.reason && window.ready) show('boot', false)
  });
  async function firstFrame() {
    if (window.RideUpdate?.state.trial) {
      if (!await RideStorage.confirmUpdate()) return
    } else RideStorage.confirmUpdate();
    if (RideStorage.reason || !await RideStorage.initialWriter || RideStorage.closed) return;
    if (lost) {
      first = true;
      return
    }
    if (RIDE_META.platform === 'android' && !document.hidden && !saveData.mute) {
      try {
        sound.unlock()
      } catch (_) {}
    }
    show('boot', false);
    show('landing', true);
    window.ready = true;
    // Let a pending Android file result or PWA recovery finish before the first holiday greeting.
    await hud.platform.menu();
    cup.ready();
    if (s.mode === 'menu' && !document.hidden && !hud.dialog && !hud.layout.active && !hud.shop.opened && !hud.platform.open() && !festival.busy() && !RideStorage.closed && !RideStorage.reason) festival.welcome()
  }

  function advance(now) {
    requestAnimationFrame(advance);
    const dt = Math.max(0, (now - prev) * .001);
    prev = now;
    if (document.hidden || lost || RideStorage.closed || RideStorage.reason) return;
    if (cup.render(dt)) {
      wasStopped = false;
      return
    }
    if (festival.render(dt)) {
      wasStopped = false;
      return
    }
    if (hud.layout.active) {
      hud.layout.render();
      wasStopped = false;
      return
    }
    if (hud.shop.opened) {
      hud.shop.render(now);
      return
    }
    if (s.mode === 'pause' || s.mode === 'end') {
      if (wasStopped && cacheW === innerWidth && cachedD === s.d) return;
      wasStopped = true
    } else wasStopped = false;
    cacheW = innerWidth;
    cachedD = s.d;
    sim.tick(dt);
    view.adjust(dt);
    if (NYStory.active) NYStory.progress = clamp(s.distance / NYStory.length);
    view.frame(s);
    route.update(s, dt);
    view.draw();
    hud.draw();
    vfx?.draw(dt);
    duet?.draw();
    sound.tick(s);
    festival.after();
    if (first) {
      first = false;
      firstFrame().catch(() => {
        ridePlatformError('启动校验失败，请重新打开游戏。');
        window.RideUpdate?.confirm(false)
      })
    }
  }
  // Distribute first-use geometry construction; retain one spare of each type.
  const kitOrder = ['cow', 'crate', 'poop', 'sheep', 'banana', 'pig', 'duck', 'chick', 'hen', 'tractor', 'block', 'car', 'taxi', 'ebike', 'truck', 'bus', 'bicycle', 'petal', 'battery', 'steak', 'cone', 'van', 'coin'];

  function warm() {
    const limit = performance.now() + 3.3;
    do {
      const actor = objectFor(kitOrder.shift());
      releaseObj({
        actor
      })
    } while (kitOrder.length && performance.now() < limit)
    if (kitOrder.length) requestAnimationFrame(warm)
  }
  requestAnimationFrame(warm);
  requestAnimationFrame(advance)
}
requestAnimationFrame(() => requestAnimationFrame(setup))
