// src/city_stage.js
// 只在商城打开且需要模型时初始化。站姿按服装缓存，双人预览和赛道共用装配逻辑，
// 不共享可动骨架。独立的正交试装台不会改变赛道相机、玩家装备或驾驶状态。
function makeBoutiqueStage(canvas) {
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-1, 1, 1, -1, .05, 32);
  const portraits = new Map(),
    guests = new Map(),
    sun = V(),
    tones = V(),
    pivot = group(scene, '展台');
  const shade = group(pivot, '接触阴影');
  shadow(shade, 0, 0, 1.46, .96, .32);
  const floor = group(pivot, '车轮阴影');
  shadow(floor, 0, 0, 1.22, 3.93, .32);
  shadow(floor, 0, 0, 2.12, 3.54, .15);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const angles = [0, -PI / 2, -PI, -.86],
    buttons = Array.from(get('bkAngles').querySelectorAll('button'));
  const basePose = {
    drive: .16,
    lean: 0,
    steer: 0,
    boost: 0,
    air: 0,
    mood: 'idle',
    menu: true,
    shock: 0,
    grasp: 0,
    hang: 0,
    lift: 0
  };
  const stand = {
      pose: true
    },
    state = {
      t: 0,
      speed: 0,
      phase: 'road',
      menu: 1,
      drive: {},
      air: 0,
      boost: 0,
      lean: 0,
      shock: 0
    };
  let model = null,
    assembly = null,
    offsetX = 0,
    offsetZ = 0,
    renderer = null,
    mode = '',
    kit = null,
    focus = '',
    yaw = 0,
    aim = 0,
    pointer = null,
    ox = 0;
  let elapsed = 0,
    dirty = true,
    last = 0,
    width = 0,
    height = 0,
    reveal = 1,
    flash = false,
    stopped = false;

  function reset() {
    dirty = true;
    pointer = null;
    width = height = last = 0
  }

  function angle(n, now = false) {
    if (!model) return;
    const target = angles[n] || 0;
    aim = yaw + atan2(sin(target - yaw), cos(target - yaw));
    if (now || reduced.matches) yaw = aim;
    for (const b of buttons) b.setAttribute('aria-pressed', String(+b.dataset.angle === n));
    dirty = true
  }
  for (const b of buttons) b.onclick = () => angle(+b.dataset.angle);
  canvas.addEventListener('pointerdown', e => {
    if (pointer !== null || !model || e.button !== 0 || reveal < 1) return;
    pointer = e.pointerId;
    ox = e.clientX;
    try {
      canvas.setPointerCapture(pointer)
    } catch {}
  });
  canvas.addEventListener('pointermove', e => {
    if (pointer !== e.pointerId || !model) return;
    const dx = e.clientX - ox;
    if (abs(dx) < 1) return;
    ox = e.clientX;
    yaw += dx * TAU / max(canvas.clientWidth, 250);
    aim = yaw;
    dirty = true;
    for (const b of buttons) b.setAttribute('aria-pressed', 'false')
  });
  const cancel = e => {
    if (pointer === e.pointerId) pointer = null
  };
  for (const t of ['pointercancel', 'lostpointercapture', 'pointerup']) canvas.addEventListener(t, cancel);
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    stopped = true
  });
  canvas.addEventListener('webglcontextrestored', () => {
    stopped = false;
    reset()
  });

  function detach() {
    model?.root.removeFromParent();
    model = null;
    mode = '';
    focus = '';
    kit = null;
    reset()
  }

  function select(kind, item, selection, turn = true) {
    const prior = mode;
    model?.root.removeFromParent();
    model = null;
    mode = kind;
    kit = selection;
    focus = item?.id || '';
    reveal = 1;
    flash = false;
    shade.visible = kind === 'standing' || kind === 'pal';
    floor.visible = kind === 'motor';
    canvas.hidden = !(shade.visible || floor.visible);
    get('bkAngles').hidden = canvas.hidden || kind === 'pal' && get('garage').dataset.page === 'invite';
    reset();
    if (canvas.hidden) return;
    if (!renderer) {
      renderer = new T.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'low-power'
      });
      renderer.setClearColor(0, 0)
    }
    if (kind === 'standing') {
      if (!portraits.has(kit.look)) portraits.set(kit.look, makeRider(false, kit.look));
      model = portraits.get(kit.look);
      model.accessories.apply(kit.accessories);
      fitCityDecor(model, kit.gear)
    } else if (kind === 'pal') {
      if (!guests.has(focus)) guests.set(focus, makeCityFriend(focus, false));
      model = guests.get(focus)
    } else {
      if (!assembly) assembly = makeRideAssembly(kit);
      else assembly.equip(kit);
      model = assembly.moto;
      model.reveal(1, elapsed);
      state.kit = kit;
      floor.scale.x = kit.vehicle === 'wave' || kit.vehicle === 'cargo' ? 1.64 : 1;
      offsetX = kit.vehicle === 'wave' ? .61 : 0;
      offsetZ = kit.vehicle === 'wave' ? -.16 : kit.vehicle === 'base' ? -.2 : -.42
    }
    pivot.add(model.root);
    if (turn || prior !== mode) angle(kind === 'motor' ? 3 : 0, true)
  }

  function entry(u, show = true) {
    reveal = clamp(u);
    flash = show;
    dirty = true
  }

  function draw(now = performance.now()) {
    if (!model || stopped) return;
    if (!width || !height) {
      width = canvas.clientWidth;
      height = canvas.clientHeight
    }
    const w = width,
      h = height;
    if (!w || !h) return;
    const turn = abs(aim - yaw) > .001,
      changing = turn || pointer !== null || reveal < 1;
    if (!dirty && !turn && !changing && (reduced.matches || mode === 'standing' || last && now - last < 1000 / 24 - 1)) return;
    const dt = last ? clamp((now - last) * .001, 0, .08) : 1 / 60;
    last = now;
    dirty = false;
    if (!reduced.matches) elapsed += dt;
    const ratio = min(2, max(1.5, devicePixelRatio || 1), sqrt(1060000 / (w * h)));
    if (canvas.width !== Math.floor(w * ratio) || canvas.height !== Math.floor(h * ratio)) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false)
    }
    yaw = turn ? mix(yaw, aim, 1 - exp(-dt * 18)) : aim;
    const drive = mode === 'motor',
      rotation = yaw + (drive ? 0 : flash ? -TAU * (1 - smooth(reveal)) : 0);
    // 人物绕地面中点转动。车体轴心偏前，换方向时对驾驶位和后座一同居中。
    const z = drive ? offsetZ : 0,
      x = drive ? offsetX : 0;
    model.root.rotation.y = rotation;
    model.root.position.set(-sin(rotation) * z - cos(rotation) * x, 0, -cos(rotation) * z + sin(rotation) * x);
    if (drive) {
      floor.rotation.y = rotation;
      state.t = elapsed;
      model.animate(0, 0, 0);
      assembly.animate(state, basePose);
      model.reveal(reveal, elapsed)
    } else if (mode === 'standing') model.animate(0, stand);
    else model.animate(elapsed, 0);
    const tall = kit.gear?.head === 'airsprout' || kit.look === 'kimono';
    const leap = drive && flash && reveal < 1 ? (.75 * (kit.vehicle === 'dune' ? 1 : .42)) * sin(PI * reveal) : 0;
    const y = drive ? 1.45 + leap * .68 : mode === 'standing' ? (tall ? 1.34 : 1.23) : 1.22;
    const span = drive ? (kit.vehicle === 'wave' ? 4.85 : 4.48) : 2.04;
    const H = max(drive ? (tall ? 3.95 : 3.8) + leap : mode === 'standing' ? (tall ? 3.03 : 2.84) : 2.78, span * h / w),
      W = H * w / h;
    Object.assign(cam, {
      left: -W / 2,
      right: W / 2,
      top: H / 2,
      bottom: -H / 2
    });
    cam.updateProjectionMatrix();
    cam.position.set(0, y + (drive ? 1.86 : .8), 10);
    cam.lookAt(0, y, 0);
    const prev = sunMode.value;
    sun.copy(light.value);
    tones.copy(dayTones.value);
    try {
      sunMode.value = 0;
      light.value.set(-.47, .81, .92).normalize();
      dayTones.value.set(0, 0, 0);
      renderer.render(scene, cam)
    } finally {
      light.value.copy(sun);
      dayTones.value.copy(tones);
      sunMode.value = prev
    }
  }
  return {
    select,
    draw,
    reset,
    entry,
    detach,
    get model() {
      return model
    },
    get assembly() {
      return assembly
    }
  }
}

;
