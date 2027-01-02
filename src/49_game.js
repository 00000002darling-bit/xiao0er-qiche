// src/game.js

function gameView(renderer) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(48, 1, .056, 450),
    world = makeWorld(scene);
  const runner = group(scene, 'Driver'),
    tilt = group(runner, 'Bank'),
    chassis = group(tilt, 'Pitch');
  const assembly = makeRideAssembly(rideProfile.loadout()),
    {
      moto,
      girl
    } = assembly;
  chassis.add(moto.root);
  const dark = group(scene, 'Shadow');
  shadow(dark, 0, 0, 1.344, 3.165, .43);
  shadow(dark, .467, -.14, 2.21, 3.28, .26, .016);
  shadow(dark, 0, .74, .55, 1.14, .5, .019);
  shadow(dark, 0, -.79, .538, .836, .52, .019);
  runner.traverse(o => {
    if (o.isMesh && o.name !== 'ink') o.layers.enable(1)
  });
  const skyRide = flightView(scene, moto, girl, assembly),
    airTrail = makeAirTrail(scene, skyRide);
  const sunlight = localShadows(renderer, scene);
  let sunArgs = [0, 1, 0];
  const offset = V(),
    camAt = V(),
    pos = V();
  let width, height, ratio, baseRatio = 1,
    minScale = .685,
    scale = 1,
    samples = 0,
    accum = 0,
    smoothCount = 0,
    down = 0;

  function adjust(dt) {
    if (!mobileInput() || dt <= 0 || dt > .17) return;
    accum += dt;
    samples++;
    if (accum > 1.55) {
      let budget = samples / accum,
        update = false;
      accum = samples = 0;
      if (budget < 32 && scale > minScale) {
        scale = max(minScale, scale * .854);
        smoothCount = 0;
        update = true
      } else if (budget > 54 && scale < .997) {
        if (++smoothCount >= 5) {
          scale = min(1, scale + .083);
          update = true;
          smoothCount = 0
        }
      } else smoothCount = 0;
      if (update && abs(renderer.getPixelRatio() - baseRatio * scale) > .012) renderer.setPixelRatio(baseRatio * scale)
    }
  }

  function resize(res = null) {
    width = innerWidth;
    height = innerHeight;
    ratio = width / height;
    baseRatio = res ?? min(devicePixelRatio || 1, [1.21, 1.45, 1.8][saveData.quality], sqrt([860000, 1610000, 2650000][saveData.quality] / (width * height)));
    scale = 1;
    renderer.setPixelRatio(baseRatio);
    renderer.setSize(width, height, false);
    camera.aspect = ratio;
    camera.updateProjectionMatrix()
  }
  resize();

  function frame(state) {
    const {
      d,
      t,
      x = 0,
      lean = 0,
      boost = 0,
      air = 0,
      jump = 0,
      pitch = 0,
      mood = 'idle',
      menu = 0,
      shock = 0,
      speed = 11,
      quality = 1,
      camX = x * .69
    } = state;
    const portrait = ratio <= 1,
      steer = -lean * .198,
      bump = sin(d * 1.46) * .009 + sin(d * 4.76) * .0029 - shock * .051;
    let rd = road(d);
    const bikeX = state.phase === 'road' ? x : state.followX;
    placeOnRoad(runner, d, bikeX, jump + .002, PI);
    placeOnRoad(dark, d, bikeX, .034);
    if (NYStory.active && state.slide27?.yaw) runner.rotateY(-state.slide27.yaw * .35);
    tilt.rotation.z = (state.phase === 'road' ? lean : state.followLean) * .312;
    chassis.rotation.x = pitch + (state.drive.boost === 'yellow' ? .056 * boost : 0);
    moto.animate(d, steer, bump);
    const info = skyRide.frame(state);
    const az = menu * 2.522,
      dist = mix((portrait ? 8.58 : 8.06) + boost * .33, portrait ? 6.355 : 5.55, menu);
    const fov = mix((portrait ? 59 : 48) + boost * (portrait ? 8.8 : 9.9), portrait ? 51 : (ratio < 1.36 ? 38.7 : 34.8), menu);
    pos.copy(roadPoint(d, camX, 0));
    offset.set(-sin(az) * dist, mix((portrait ? 4.54 : 3.948) + jump * .39 - boost * .13, 1.46, menu), cos(az) * dist);
    offset.applyAxisAngle(V(0, 1, 0), -rd.yaw);
    camera.position.copy(pos).add(offset);
    const ahead = roadPoint(d + 4.87, camX, (portrait ? 1.923 : 1.837) + jump * .23);
    camAt.copy(ahead).lerp(roadPoint(d, x, 1.255), smooth(menu * 1.65));
    camera.fov = fov;
    const match = state.duel;
    if (match && state.phase === 'road') {
      const dx = match.rider.x - x;
      const focus = smooth(match.age / .84) * (1 - smooth((abs(match.lead) - 2.5) / 8)) * (match.phase === 'done' ? 1 - smooth(match.clock / .8) : 1);
      camera.fov += focus * (portrait ? 4.38 : 1.2);
      camAt.addScaledVector(V(rd.co, 0, rd.si), focus * clamp(dx * .21, -.65, .65));
      camera.position.y += .21 * focus
    }
    const hunter = state.hunt;
    if (hunter && state.phase === 'road') {
      const look = hunter.rear ? 0 : smooth((hunter.age - .27) / .79) * (1 - smooth((hunter.gap + 7.5) / 7.6));
      const urgent = hunter.heat,
        weight = look * .92;
      // 先把路肩和前轮都留在画面里，进入追击后玩家的左右方向始终不变。
      camera.fov += look * (portrait ? 9.4 : 2.2) + urgent * 2.3;
      camAt.addScaledVector(V(rd.co, 0, rd.si), hunter.side * weight * (portrait ? 1.051 : .43));
      camera.position.y += .17 * look + .034 * urgent * sin(hunter.phase * 2);
      if (hunter.shot > 0 && saveData.cameo !== false) {
        // 前方跟车镜头。靠路中央的一侧取景，同时保持角色与叫龙投影分离。
        const side = hunter.side;
        const dist = (portrait ? 7.44 : 6.96) - .49 * (1 - clamp(hunter.shot));
        const offset = portrait ? 1.41 : 2.68;
        camera.position.copy(roadPoint(d + dist, clamp(x + offset * side, -4.36, 4.36), 1.36 + .156 * hunter.shot));
        const riderAt = roadPoint(d, x, portrait ? 1.81 : 1.79),
          pursuerAt = roadPoint(hunter.d, hunter.x, 2.135);
        const lead = riderAt.clone().sub(camera.position),
          tail = pursuerAt.clone().sub(camera.position);
        const radius = lead.length(),
          angle = lead.angleTo(tail);
        camAt.copy(camera.position).addScaledVector(lead.normalize().lerp(tail.normalize(), .5), radius);
        camera.fov = portrait ? clamp(360 / PI * Math.atan((angle * .51 + 1.146 / radius) / ratio), 48, 76) : 34.8
      }
    }
    skyRide.camera(state, camera, camAt, info, portrait, ratio);
    camera.lookAt(camAt);
    camera.setViewOffset(width, height, width * (portrait ? -.018 : -.166) * menu, height * (portrait ? (.034 * menu + .019 * (1 - menu)) : 0), width, height);
    camera.updateProjectionMatrix();
    airTrail.frame(state, camera);
    light.value.set(-.63, .91, mix(.59, -.69, menu)).normalize();
    weather.value = t;
    updateDayRoute(view, state);
    world.update(d, t, camera, menu === 1 ? 1 : menu > 0 || state.phase === 'pickup' ? 2 : state.hunt?.shot > 0 && saveData.cameo !== false ? 3 : 0, quality, boost > .3, !!state.hunt?.rear || !!state.race);
    scene.updateMatrixWorld();
    sunArgs = [d, quality, menu];
  }

  function equip(config = rideProfile.loadout()) {
    return assembly.equip(config)
  }
  const view = {
    scene,
    camera,
    renderer,
    runner,
    equip,
    assembly,
    get friend() {
      return assembly.friend
    },
    get look() {
      return assembly.kit.look
    },
    shadowNode: dark,
    moto,
    girl,
    skyRide,
    airTrail,
    world,
    resize,
    adjust,
    frame,
    draw() {
      if (world.nyOpening) {
        try {
          sunlight(...sunArgs);
          renderer.render(scene, camera)
        } finally {
          dayTones.value.set(0, 0, 0);
          haze.value.set(.73, .858, .967)
        }
      } else {
        sunlight(...sunArgs);
        renderer.render(scene, camera)
      }
      view.hunter?.mirror(width, height)
    }
  };
  return view
}



// Stabilised local depth for near shadows. Low preset keeps soft contact shadows.
function localShadows(renderer, scene) {
  let previous = -1,
    target, cam = new T.OrthographicCamera(-18, 18, 18, -18, .35, 92),
    mat = new T.MeshBasicMaterial({
      colorWrite: false,
      side: T.DoubleSide
    });
  cam.layers.set(1);
  const eye = V(),
    center = V(),
    proj = new T.Matrix4();
  let lastD = -500,
    lastMenu = -12,
    lastQ = -1;
  return function renderShadow(d, qt, menu) {
    if (qt === 0) {
      sunMode.value = 0;
      lastQ = -1;
      return
    }
    if (abs(lastD - d) < .245 && abs(lastMenu - menu) < .0025 && lastQ === qt) return;
    lastD = d;
    lastMenu = menu;
    lastQ = qt;
    const n = qt === 2 ? 1536 : 1024;
    if (previous !== n) {
      if (target) target.dispose();
      let dt = new T.DepthTexture(n, n, T.UnsignedIntType);
      target = new T.WebGLRenderTarget(n, n, {
        depthTexture: dt,
        depthBuffer: true
      });
      previous = n;
      shadeScale.value = 1 / n;
    }
    center.copy(roadPoint(d + mix(6, -5, menu)));
    eye.copy(light.value).multiplyScalar(46).add(center);
    cam.position.copy(eye);
    cam.lookAt(center);
    cam.updateMatrixWorld();
    proj.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    dirSpace.value.copy(proj);
    scene.overrideMaterial = mat;
    renderer.setRenderTarget(target);
    renderer.render(scene, cam);
    renderer.setRenderTarget(null);
    scene.overrideMaterial = null;
    shadeMap.value = target.depthTexture;
    sunMode.value = 1
  }
}

;
