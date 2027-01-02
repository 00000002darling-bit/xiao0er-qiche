// src/rear.js

// 实时后视镜。背向相机拍摄同一处街道和同一只叫龙，低画质限制到 24 帧并缓存上一张。
// 深度和色彩始终保留在 GPU，避免 Android 逐帧拷贝像素。
function makeHunterStage(view) {
  const {
    renderer,
    scene,
    camera
  } = view, monster = crossingBeast(), mob = monster.root;
  mob.name = 'PursuingBeast';
  mob.visible = false;
  scene.add(mob);
  const cam = new T.PerspectiveCamera(38, 2.21, .082, 450);
  const overlay = new T.Scene(),
    ortho = new T.OrthographicCamera(-1, 1, 1, -1, .1, 8);
  ortho.position.z = 1;
  let output = null,
    W = 0,
    H = 0,
    last = -1,
    lastA = null,
    lastPhase = '',
    lastSize = '',
    count = 0,
    box = null;
  const copy = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    transparent: true,
    uniforms: {
      colorMap: {
        value: null
      },
      radius: {
        value: new T.Vector2()
      }
    },
    vertexShader: 'varying vec2 tex;void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `uniform sampler2D colorMap;uniform vec2 radius;varying vec2 tex;
   void main(){
     vec2 d=abs(tex-.5)-.5+radius;
     float edge=length(max(vec2(0.),d)/radius);
     if(edge>=1.)discard;
     vec3 c=texture2D(colorMap,vec2(1.-tex.x,tex.y)).rgb;
     float shade=.985-.205*pow(abs(tex.x-.5)*2.,3.);
     vec3 film=c*vec3(.88,.96,1.04)*shade+vec3(.012,.026,.054);
     gl_FragColor=vec4(film,1.-smoothstep(.94,1.,edge));
   }`
  });
  const pane = new T.Mesh(new T.PlaneGeometry(2, 2), copy);
  pane.frustumCulled = false;
  overlay.add(pane);
  const mirror = get('mirror'),
    housing = get('hunt');
  const p = V(),
    target = V(),
    vs = new T.Vector4(),
    ss = new T.Vector4(),
    fog = new T.Vector2();
  let a = null,
    state = null;

  function show(h, s) {
    a = h;
    state = s;
    if (!a) {
      mob.visible = false;
      housing.classList.add('hidden');
      return
    }
    const cameo = a.shot > 0 && saveData.cameo !== false,
      front = !a.rear || cameo;
    housing.classList.toggle('cameo', cameo);
    housing.classList.remove('hidden');
    housing.classList.toggle('front', front);
    if (!a.cars) {
      const alert = a.mode === 'wind' || a.mode === 'leap';
      const near = a.mode === 'turn' || a.mode === 'watch';
      const scale = .848;
      const faded = a.mode === 'out' ? 1 - smooth((a.clock - .36) / .945) : 1;
      const rushing = near ? smooth((a.gap + 9) / 19) * .8 : a.mode === 'out' ? .41 * faded : clamp((1 - a.heat * .62) * (1 - a.strike * .69));
      const phase = near ? -a.side * mix(.317, PI, smooth(a.turn)) : PI + clamp((a.x - s.x) * .059, -.31, .31) * (alert ? .21 : 1);
      const lift = a.mode === 'leap' ? sin(PI * a.action) * .37 : 0;
      placeOnRoad(mob, a.d, a.x, .042 + lift, phase);
      mob.scale.setScalar(scale);
      mob.visible = front;
      monster.pose(a.phase, rushing, (a.mode === 'miss' ? 1 - a.clock / .77 : a.mode === 'out' ? (1 - faded) * .6 : 0),
        sin(s.t * 5.72), a.heat * (1 - (a.mode === 'leap' ? a.action : 0)) * (1 - a.strike), a.mode === 'leap' ? a.action : a.strike, a.swing);
      mob.updateMatrixWorld(true);
    } else mob.visible = false;
    const key = [innerWidth, innerHeight, s.quality, devicePixelRatio].join('/');
    if (!front && (!box || key !== lastSize || lastA !== a || !lastSize)) {
      box = mirror.getBoundingClientRect();
      lastSize = key;
      last = -1
    }
  }

  function mirrorPass(width, height) {
    if (!a || !a.rear || a.shot > 0 && saveData.cameo !== false || !box || box.width <= 0 || state.phase !== 'road' || !['ride', 'pause', 'end'].includes(state.mode)) return;
    const r = renderer,
      q = state.quality,
      now = state.t;
    const update = lastA !== a || a.mode !== lastPhase || last < 0 || now < last || now - last >= 1 / [24, 30, 48][q] - .0001;
    const ratio = box.width / box.height,
      pxW = Math.min([360, 524, 698][q], Math.round(box.width * min(window.devicePixelRatio || 1, 1.56))),
      pxH = Math.floor(pxW / ratio);
    const auto = r.autoClear,
      scissor = r.getScissorTest();
    r.getViewport(vs);
    r.getScissor(ss);
    if (!output || W !== pxW || H !== pxH) {
      if (output) output.dispose();
      output = new T.WebGLRenderTarget(W = pxW, H = pxH, {
        minFilter: T.LinearFilter,
        magFilter: T.LinearFilter,
        generateMipmaps: false
      });
      copy.uniforms.colorMap.value = output.texture;
      copy.uniforms.radius.value.set(.161 / ratio, .161);
      last = -1
    }
    if (update || last === -1) {
      lastA = a;
      lastPhase = a.mode;
      last = now;
      count++;
      const gap = a.gap;
      // 广角保留整对角。扑击前景随世界距离变大，方向与屏幕内的车道一致。
      const upper = state.d + 1.23;
      const x = mix(state.x, a.x, .52);
      cam.position.copy(roadPoint(upper, x, 1.93, p));
      cam.lookAt(roadPoint(a.d, mix(a.x, state.x, .105), 2.35 + .284 * a.heat - .19 * smooth((gap - 13) / 6), target));
      cam.aspect = ratio;
      cam.fov = clamp(2 * Math.atan((2.69 + .09 * a.heat + .27 * a.strike) / (10.8 + .48 * (gap - 9))) * 180 / PI, 21.4, 52);
      if (a.cars) {
        const mid = a.fleet ? -a.side * .95 : a.mark;
        cam.position.copy(roadPoint(state.d + 1.16, mid, 1.85, p));
        cam.lookAt(roadPoint(state.d - gap, mid, 1.04, target));
        cam.fov = clamp(360 / PI * Math.atan((a.fleet ? 1.69 : 1.33) / (gap + 1.16)), 9, 54)
      }
      cam.updateProjectionMatrix();
      const ride = view.girl.root,
        C = view.runner,
        hide = [C, ride, view.shadowNode, view.skyRide.ghost, view.skyRide.mech.root, ...(view.hideInMirror || [])].filter(Boolean);
      const hidden = hide.map(o => o.visible);
      for (const o of hide) o.visible = false;
      mob.visible = !a.cars;
      const temp = [];
      if (a.cars)
        for (const car of a.cars)
          if (car.actor) {
            const root = car.actor.root;
            temp.push([root, root.visible, root.scale.x]);
            root.visible = true;
            root.scale.setScalar(1)
          }
      fog.copy(fogSpan.value);
      fogSpan.value.set(16, 42);
      const previous = scene.background;
      scene.background = new T.Color(0xbadaf7);
      r.setRenderTarget(output);
      r.autoClear = true;
      r.render(scene, cam);
      r.setRenderTarget(null);
      scene.background = previous;
      for (const [obj, visible, scale] of temp) {
        obj.visible = visible;
        obj.scale.setScalar(scale)
      }
      mob.visible = false;
      fogSpan.value.copy(fog);
      for (let j = 0; j < hide.length; j++) hide[j].visible = hidden[j]
    }
    r.setViewport(box.left, height - box.bottom, box.width, box.height);
    r.autoClear = false;
    r.render(overlay, ortho);
    r.setViewport(vs);
    r.setScissor(ss);
    r.setScissorTest(scissor);
    r.autoClear = auto
  }
  return {
    mob,
    cam,
    show,
    mirror: mirrorPass,
    monster,
    get frames() {
      return count
    },
    get output() {
      return output
    }
  }
}


;
