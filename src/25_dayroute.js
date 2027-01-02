// src/dayroute.js

// 沿用旧天空画布的云层分布，晨昏和夜色在球幕上混合，星光使用独立的等距天区。
function routeSky(tex) {
  const stars = makeCanvas(2048, 512),
    g = stars.getContext('2d'),
    r = rng(2526);
  for (let i = 0; i < 1660; i++) {
    const x = stars.width * r(),
      y = stars.height * r(),
      w = .34 + r() * .64 + (i % 29 === 0 ? .81 : 0);
    g.fillStyle = ['#fff2cc', '#eae8ff', '#aff5ff', '#ffd9df'][i % 4];
    g.globalAlpha = .38 + .62 * r();
    g.beginPath();
    g.ellipse(x, y, w, w * 1.91, 0, 0, TAU);
    g.fill();
    if (i % 29 === 0) {
      g.globalAlpha = .4;
      g.fillRect(x - .37, y - 10, .74, 20);
      g.fillRect(x - 5, y - .66, 10, 1.32)
    }
  }
  const dots = canvasTexture(stars);
  dots.wrapS = T.RepeatWrapping;
  return new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      paint: {
        value: tex
      },
      stars: {
        value: dots
      },
      dayTones,
      time: weather,
      nyTime: {
        value: -1
      }
    },
    vertexShader: `varying vec2 st; varying vec3 axis;
   void main(){st=uv;axis=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 st; varying vec3 axis;uniform sampler2D paint,stars;uniform float nyTime;uniform vec3 dayTones;uniform float time;
   void main(){
     vec3 ray=normalize(axis);
     vec3 original=texture2D(paint,st).rgb;
     vec3 day=mix(original*12.92,1.055*pow(max(original,vec3(.00001)),vec3(.41667))-.055,step(vec3(.0031308),original));
     float y=smoothstep(.015,.61,ray.y);
     float cloud=smoothstep(.872-.44*y,.985-.094*y,day.r);
     vec3 lit=mix(vec3(1.,.765,.467),vec3(.866,.52,.635),smoothstep(.0,.292,ray.y));
     lit=mix(lit,vec3(.256,.284,.626),smoothstep(.165,.66,ray.y));
     lit=mix(lit,vec3(1.,.834,.819)-y*vec3(.179,.23,.095),cloud*.85);
     vec3 night=mix(vec3(.546,.402,.659),vec3(.152,.253,.524),smoothstep(.033,.348,ray.y));
     night=mix(night,vec3(.035,.059,.227),smoothstep(.134,.596,ray.y));
     night+=cloud*vec3(.098,.086,.136);
     vec4 a=texture2D(stars,vec2(st.x,clamp(.029+ray.y*1.21,0.,1.)));
     float shimmer=.87+.13*sin(2.42*time+ray.y*81.+ray.x*37.);
     night+=a.rgb*a.a*shimmer*smoothstep(.077,.26,ray.y)*(1.-.51*cloud);
     vec3 orb=normalize(nyTime<0.?vec3(.067,.248,-1.):vec3(-.145,.164,-1.));
     float circle=distance(ray,orb),inside=distance(ray,normalize(orb+vec3(.018,.012,0.)));
     float moon=1.-smoothstep(.038,.041,circle);
     night+=vec3(.42,.52,.67)*exp(-18.*circle)+vec3(.49,.43,.45)*exp(-43.*abs(circle-.035))*.23;
     night=mix(night,vec3(.99,.99,.862),moon*(.06+.94*smoothstep(.032,.035,inside)));
     if(nyTime>=0.){
       lit=mix(lit,vec3(1.,.504,.304),.57*(1.-smoothstep(.08,.28,ray.y))*(1.-.54*cloud));
       lit+=vec3(.076,.024,.03)*cloud;
     }
     float solar=distance(ray,normalize(nyTime<0.?vec3(-.137,.213,-1.):vec3(-.066,.184-.115*nyTime,-1.)));
     lit+=vec3(.39,.298,.128)*exp(-solar*10.);
     lit=mix(lit,vec3(1.,.984,.79),1.-smoothstep(.045,.05,solar));
     gl_FragColor=vec4(mix(mix(day,lit,dayTones.x),night,dayTones.y),1.);
   }`
  })
}
// 灯晕和地面光斑按网格实例化，不启动实时点光源。
function makeRouteLights(atlas) {
  const spot = group(null, 'Road light pool'),
    halo = group(null, 'Lamp halo');
  const pool = new T.MeshBasicMaterial({
    map: blob,
    color: 0xffbb68,
    opacity: 0,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide
  });
  const haze = pool.clone(),
    plane = new T.PlaneGeometry(1, 1);
  node(spot, plane, pool).rotation.x = -PI * .5;
  node(halo, plane, haze);
  atlas.add('lampPool', spot);
  atlas.add('lampGlow', halo);
  return (alpha) => {
    pool.opacity = .206 * alpha;
    haze.opacity = .53 * alpha
  }
}

function updateDayRoute(view, s) {
  view.world.nyOpening = !NYStory.active && s.mode === 'menu';
  if (view.world.nyFX && !view.world.nyOpening) view.world.nyFX.visible = false;
  const t = NYStory.active ? 27.8 + 20.4 * smooth((NYStory.progress - .32) / .68) : (view.world.nyOpening ? 48 : nightDepth(s));
  const windowAt = (a, b, c, d) => smooth((t - a) / (b - a)) * (1 - smooth((t - c) / (d - c)));
  const amber = windowAt(12, 28, 34, 47) + windowAt(68, 80, 84, 99);
  const night = windowAt(29, 48, 65, 83);
  const lamps = windowAt(26, 40, 74, 87);
  dayTones.value.set(amber, night, lamps);
  haze.value.set(...blend(blend([.73, .858, .967], [.998, .73, .677], amber), [.249, .265, .472], night));
  const rd = road(s.d),
    headlight = roadPoint(s.d, s.phase === 'road' ? s.x : s.followX);
  lampOrigin.value.set(headlight.x, headlight.z, sin(rd.yaw), -cos(rd.yaw));
  view.world.nightLights(lamps);
  const lift = s.phase === 'road' ? 0 : s.phase === 'pickup' ? 1 - s.drive.phaseLeft / 1.2 : s.phase === 'return' ? s.drive.phaseLeft / 1.2 : 1;
  worldSignals.arch = 1 + .824 * smooth(lift * 1.62);
  worldSignals.skyShot = s.phase !== 'road';
  worldSignals.sight = roadPoint(s.d, s.x, 1.872, worldSignals.sight);
  if (!view.rearLamp) {
    const m = new T.MeshBasicMaterial({
      map: blob,
      color: 0xff4332,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false
    });
    const mesh = node(view.moto.spring, new T.PlaneGeometry(.71, .392), m);
    mesh.position.set(0, .615, -1.28);
    mesh.rotation.y = PI;
    view.rearLamp = mesh
  }
  view.rearLamp.material.opacity = lamps * (s.brakePulse ? .92 : .62);
  view.rearLamp.visible = lamps > 0
}
// 路牌保留在路侧门架上，使用同一张内存贴图，不随每次路口重绘。
function forkBoards(atlas) {
  const bridge = group(null, 'Route gantry'),
    sign = group(null, 'Destination signs');
  const canvas = makeCanvas(1536, 336),
    q = canvas.getContext('2d');
  q.textBaseline = 'middle';
  q.textAlign = 'center';
  q.lineJoin = 'round';
  q.lineCap = 'round';
  for (const dir of [-1, 1]) {
    const green = dir === -1;
    q.save();
    q.translate(green ? 384 : 1152, 168);
    const g = q.createLinearGradient(0, -168, 0, 168);
    g.addColorStop(0, green ? '#169773' : '#2b74c6');
    g.addColorStop(1, green ? '#076551' : '#244780');
    q.fillStyle = g;
    q.fillRect(-384, -168, 768, 336);
    q.strokeStyle = '#ffeac5';
    q.lineWidth = 11;
    q.strokeRect(-369, -153, 738, 306);
    q.fillStyle = '#fff9e7';
    q.font = '900 192px "Microsoft YaHei","PingFang SC",sans-serif';
    q.fillText(green ? '牧场' : '城市', -dir * 88, -25, 419);
    q.font = 'bold 53px Arial';
    q.fillText(green ? 'F A R M' : 'C I T Y', -dir * 88, 99, 345);
    q.scale(dir, 1);
    q.translate(238, 1);
    q.rotate(-.63);
    q.strokeStyle = '#fffac5';
    q.lineWidth = 29;
    q.beginPath();
    q.moveTo(-88, 0);
    q.lineTo(83, 0);
    q.moveTo(20, -64);
    q.lineTo(84, 0);
    q.lineTo(20, 64);
    q.stroke();
    q.restore();
    const x = dir * 6.42;
    rod(bridge, [x, -.41, 0], [x, 8.107, 0], .145, '#515875', 'silk', false, 10, .112);
    for (let i = 0; i < 4; i++) rod(bridge, [x, i * .356, 0], [x, (i + 1) * .356, 0], .16, i % 2 ? '#f3b350' : '#4a4257', 'silk', false, 8);
    orb(bridge, x, 8.19, 0, .189, .154, .192, '#ffdf74', 'neon');
    box(bridge, x, .1, 0, .67, .357, .67, '#ceb8a9')
  }
  for (let y of [6.43, 7.96]) box(bridge, 0, y, 0, 12.82, .152, .16, '#525679');
  box(sign, 0, 7.186, 0, 11.3, 2.525, .312, '#303558');
  const board = node(sign, grid(1, 1, (u, v) => [(u - .5) * 11.172, 7.186 + (v - .5) * 2.444, .183], '#fff'), toon('signFace', canvasTexture(canvas)));
  board.name = '牧场 / 城市';
  atlas.add('forkBeam', pack(bridge));
  atlas.add('forkSigns', pack(sign))
}


// 5 段连续路块，先拓宽再分开。中央分隔带在实体路面完全分离后才长出绿篱。
function branchGround(tile, D, offset, pavement) {
  const paint = group(tile, '分岔标线');

  function path(band, y, c, mat = 'unlit', length = TILE, from = 0) {
    node(mat === pavement ? tile : paint, grid(1, Math.ceil(length * 2), (u, v) => {
      const t = from + v * length,
        a = routeAxis(D + t),
        x = band(u, forkPitch(offset + t), offset + t),
        h = typeof y === 'function' ? y(u, t) : y;
      return [a.x + x * a.co, a.y + h, -t + x * a.si, typeof c === 'function' ? c(u, t) : c, u, (t + offset) / 12]
    }, c), mat)
  }
  for (const side of [-1, 1]) {
    const edge = (offset) => ((u, f) => side * (f + half + offset(u)));
    // 半幅从中心向外展开。两片顶面始终无重叠，保证远景细线稳定。
    path((u, f) => side * mix(max(0, f - half), f + half, u), 0, '#ffffff', pavement);
    path(edge(u => -.37 + .17 * u), .014, '#fff3d8');
    path(edge(u => -.087 + .18 * u), .013, '#ddcfbd');
    path(edge(u => .074 + u * 5.07), -.014, side < 0 ? '#94bd58' : '#d4bbb4');
    path(edge(u => 5.11 + u * 61), -.043, side < 0 ? '#8ebc58' : '#83ac69');
    path((u, f) => side * max(0, f - half) * u, -.021, '#79aa56');
    path((u, f) => side * max(0, f - half + .21 + .14 * u), .015, '#fff0c9');
    path((u, f) => side * max(0, f - half - .15 + .17 * u), .041, '#ffd797');
    for (let j = 0; j < 4; j++) {
      if (offset === 0 && j < 3 || offset === 96 && j >= 2) continue;
      path((u, f, q) => side * (max(f, 2.8 - .13 * (q < 10 ? q : 120 - q)) + .127 * (u - .5)), .015, side < 0 ? '#defbea' : '#cef0ff', 'unlit', 2.5, j * 6 + 1)
    }
    if (offset === 0) {
      for (const at of [1.25, 8.4]) {
        const conv = (x, t) => {
          const a = routeAxis(D + t);
          x = side * (x + 2.084 + forkPitch(t) * .194);
          return [a.x + x * a.co, a.y + .036, -t + x * a.si]
        };
        const A = [
          [-.245, 0],
          [.245, 0],
          [.245, 1.63],
          [.887, 1.63],
          [.206, 3.78],
          [-.887, 1.63],
          [-.245, 1.63]
        ];
        const pts = A.map(([x, y]) => conv(x + .196 * y, y + at));
        for (let [a, b, c] of [
            [0, 1, 2],
            [2, 6, 0],
            [3, 4, 5]
          ]) patch(paint, [pts[a], pts[b], pts[c]], side < 0 ? '#bfffea' : '#c2ebff', 'neon', false, 0)
      }
    }
  }
  pack(paint)
}

function branchScenery(tile, D, offset, place) {
  const list = tile.items,
    r = rng(20261 + mod(D, 1902));

  function put(key, t, x, y = 0, size = 1, rot = 0, fit = false) {
    const d = D + t,
      a = routeAxis(d);
    let entry = {
      key,
      x: a.x + x * a.co,
      y: a.y + y,
      z: -d + x * a.si,
      s: size,
      rot: rot - a.yaw,
      slope: fit ? a.slope : 0
    };
    list.push(entry);
    return entry
  }

  function verge(key, t, x, y = 0, size = 1, rot = 0) {
    return put(key, t, x + Math.sign(x) * forkPitch(offset + t), y, size, rot)
  }
  for (let j = 0; j < 8; j++) {
    const t = j * 3;
    let a = verge('fence', t, -6.41),
      b = routeAxis(D + t + 3),
      x = -6.41 - forkPitch(offset + t + 3);
    const dx = b.x + x * b.co - a.x,
      dz = a.z + D + t + 3 - x * b.si;
    a.rot = -atan2(dx, dz);
    a.s = [1, 1, Math.hypot(dx, dz) / 3];
    a.slope = Math.atan2(b.y - a.y, Math.hypot(dx, dz));
    verge('flowers' + (j % 2), t + 1.43, -5.942, .01, .88);
    verge('bush', t + 1.5, 6.98, -.07, .7 + r() * .319);
    const room = forkPitch(offset + t) - half;
    if (room > 1.1) {
      put('bush', t, 0, -.048, min(1.23, room * .73));
      if (room > 3.65)
        for (let side of [-1, 1]) put('bush', t, side * 2.66, -.083, .81);
      if (room > 3.95 && j % 3 === 2) put((j + offset / 24) % 2 ? 'sakura' : 'linden', t, 0, -.094, .76 + r() * .23, r() * TAU)
    }
  }
  for (let j = 0; j < 4; j++) verge('wheat', j * 6 + 3, -10.16, -.084);
  verge('sakura', 5.4, -10.1, -.136, .997);
  verge('linden', 16.9, -9.01, -.124, .96);
  for (let j = 0; j < 6; j++) verge(j % 2 ? 'cedar' : 'maple', r() * 23, -28 - r() * 12, -.334, 1.46 + r() * .718);
  if (offset === 24) {
    const p = verge('mill', 12, -18.6, 0, 1.36, .451);
    const sail = verge('sails', 12, -18.6, 7.293 * 1.36, 1.36, .451);
    sail.x += sin(p.rot) * 2.63 * 1.36;
    sail.z += cos(p.rot) * 2.63 * 1.36
  } else verge(offset === 48 ? 'barn' : 'cottage', 12, -17.1, -.136, 1.077, 1.07);
  for (const sign of [-1, 1]) verge('lamp', 13, 6.059 * sign, 0, 1, sign === 1 ? PI : 0);
  for (const n of [5.956, 17.842]) {
    verge('shop' + Math.floor(r() * 8), n, 16.96, -.11, 1, -PI * .5);
    verge('shop' + (4 + Math.floor(r() * 4)), n, 29.46, -.11, 1.35, -PI * .5);
    verge('linden', n, 8.103, -.18, .823)
  }
}

// 夜巡只压迫路肩。夜深时两侧轮流出现小群，保留中间三条可骑行的路线。
function nightDepth(s) {
  return s.cityRun && s.skyCycle && !s.menu && s.mode !== 'menu' ? mod(s.clock || 0, 100) : 0
}

function nightThreats({
  s,
  view,
  hit,
  events,
  obs = []
}) {
  const random = rng((s.seed ^ 0x4397277) >>> 0),
    pack = s.nightPack = [];
  s.nightCount = 0;
  s.nightHits = 0;
  s.nightDepth = 0;
  let next = 0,
    prior = 0,
    repeat = 0,
    stage = null;

  const active = () => s.cityRun && s.skyCycle;
  const distance = () => Math.max(65, Math.min(104, (s.speed || 12) * 2.1));

  function clear() {
    pack.length = 0;
    next = prior = repeat = 0;
    s.nightDepth = 0;
    stage?.hide()
  }

  function blocked(d, side) {
    if (forkReserved(s, d) || typeof questReserved === 'function' && questReserved(s, d)) return true;
    const k = Math.floor(d / TILE),
      at = mod(d, TILE),
      farm = zoneAt(k) === 'farm';
    if (farm && min(abs(at - 3), abs(at - 12.4)) < 2.1) return true;
    if (!farm) {
      const j = routeIndex(k),
        cross = isJunction(k);
      if (min(abs(at - 1.35), abs(at - 24)) < 2.46) return true;
      if (cross ? min(abs(at - 3.86), abs(at - 20.28)) < 2.6 : min(abs(at - 4.096), abs(at - 20.632)) < 2.24) return true;
      if (!cross && side > 0 && j % 3 === 0 && abs(at - 14.416) < 3.4) return true;
    }
    return obs.some(o => !o.hit && o.x * side > 2.1 && abs(o.d - d) < (o.l || 1.55) + 3.35)
  }

  function add(d, side) {
    if (pack.length >= 10 || blocked(d, side)) return false;
    const scale = .53 + .082 * random();
    // 角色半宽 0.342 米。把最近的指尖放在车道外侧，正常按车道避让不会掉血。
    const edge = 3.69 + random() * .16,
      x = side * (edge + .342 + scale * 2.09);
    pack.push({
      key: 'nightDragon',
      d,
      side,
      scale,
      x,
      edge,
      phase: random() * TAU,
      hit: false,
      age: 0,
      w: scale * 2.09,
      l: .8,
      h: 5 * scale
    });
    s.nightCount++;
    return true
  }

  function tick(dt) {
    if (!active()) {
      if (pack.length || next) clear();
      return
    }
    if (s.mode !== 'ride') return;
    const clock = nightDepth(s),
      amount = smooth((clock - 32) / 16) * (1 - smooth((clock - 65) / 15));
    s.nightDepth = amount;
    if (amount <= .005) {
      if (pack.length || next) clear();
      return
    }
    if (!next) next = s.d + distance();
    const ahead = s.d + 123;
    // 离屏位置提前布置，低速也能看到两侧。高潮时每组约 18 至 28 米。
    if (next < s.d + 34) next = s.d + distance();
    while (next <= ahead) {
      const side = repeat >= 2 ? -prior : random() < .5 ? -1 : 1;
      let placed = false,
        at = next;
      for (let j = 0; j < 4 && !placed; j++) {
        at = next + j * 2.24;
        placed = add(at, side)
      }
      if (placed) {
        repeat = prior === side ? repeat + 1 : 1;
        prior = side;
        if (amount > .62 && random() < amount * .47) add(at + 2.1 + random() * 3, -side)
      }
      next = at + mix(63 + random() * 18, 17.6 + random() * 9.4, amount)
    }
    for (let j = pack.length - 1; j >= 0; j--) {
      const a = pack[j],
        dz = a.d - s.d;
      a.age += dt;
      if (dz < -9 || dz > 149) {
        pack.splice(j, 1);
        continue
      }
      if (!a.hit && dz < 1.39 && dz > -1.39 && s.x * a.side > a.edge && s.phase === 'road' &&
        !s.drive?.invulnerable && amount > .115 && a.age > .54) {
        if (hit(a)) {
          s.nightHits++;
          events?.('nightHit', a)
        }
      }
    }
  }

  function render() {
    if (!view?.scene || !pack.length || !s.nightDepth) {
      stage?.hide();
      return
    }
    if (!stage) stage = view.nightStage || (view.nightStage = makeNightStage(view));
    stage.draw(pack, s)
  }
  return {
    tick,
    render,
    clear
  }
}

function makeNightStage(view) {
  // 用既有叫龙的原网格与能量纹，静态合批后共享几何。整个路段只需 5 个绘制批次。
  const raw = (view.hunter?.monster || crossingBeast()).root.clone();
  raw.position.set(0, 0, 0);
  raw.rotation.set(0, 0, 0);
  raw.scale.setScalar(1);
  const omitted = [];
  // 路肩叫龙使用独立站姿，不将正在追击、扑击的后视镜角色冻结在空中。
  raw.traverse(o => {
    if (o.isMesh && (o.material.transparent || o.material.name === 'ink')) omitted.push(o);
    if (o.name === 'Spine') {
      o.position.set(0, 0, 0);
      o.rotation.set(0, 0, 0)
    }
    if (o.name === 'ShortLeg') {
      o.position.y = .687;
      o.position.z = 0;
      o.rotation.set(0, 0, 0)
    }
    if (o.name === 'LongArm') o.rotation.set(0, 0, Math.sign(o.position.x) * .028);
    if (o.name === 'Palm' || o.name === 'Knuckle') o.rotation.set(0, 0, 0)
  });
  for (const o of omitted) o.removeFromParent();
  pack(raw);
  const root = group(view.scene, '夜巡 · 路肩叫龙'),
    batches = [];

  function make(g, m) {
    const b = new T.InstancedMesh(g, m, 10);
    b.frustumCulled = false;
    b.instanceMatrix.setUsage(T.DynamicDrawUsage);
    b.count = 0;
    root.add(b);
    return b
  }
  for (const o of raw.children) {
    const src = o.material;
    const m = new T.ShaderMaterial({
      name: 'Night ' + src.name,
      side: src.side,
      uniforms: {
        ...src.uniforms,
        heat: {
          value: .72
        }
      },
      vertexShader: src.vertexShader,
      fragmentShader: src.fragmentShader.replace('float f=smoothstep(fog.x', `
       c=mix(c,ice*1.12,marks.a);
       c+=vec3(.025,.102,.18)*rim;
       float f=smoothstep(fog.x`)
    });
    batches.push(make(o.geometry, m))
  }
  const pad = make(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({
    map: blob,
    color: 0x399fff,
    transparent: true,
    opacity: .52,
    depthWrite: false,
    blending: T.AdditiveBlending
  }));
  const dummy = group(null, 'Night watch');

  function hide() {
    root.visible = false
  }

  function draw(list, s) {
    let count = 0;
    root.visible = true;
    for (const a of list) {
      const gap = a.d - s.d,
        near = smooth((gap + 1.92) / 1.62);
      const w = a.scale * near * smooth(a.age / .46) * smooth(s.nightDepth / .104) * (1 - smooth((gap - 89) / 33));
      if (w < .01) continue;
      const breath = sin(3.14 * s.t + a.phase),
        watch = 1 - smooth((gap - 4) / 24);
      placeOnRoad(dummy, a.d, a.x, .012, -a.side * (.22 + .478 * watch));
      dummy.scale.set(w, w * (1 + .022 * breath), w);
      dummy.rotateZ(a.side * (.022 * breath + .044 * watch));
      dummy.rotateX(.047 * watch);
      dummy.updateMatrix();
      for (const obj of batches) obj.setMatrixAt(count, dummy.matrix);
      placeOnRoad(dummy, a.d, a.x - a.side * .24, .127);
      dummy.scale.set(w * 6.86, w * 5.36, 1);
      dummy.rotateX(-PI * .5);
      dummy.updateMatrix();
      pad.setMatrixAt(count++, dummy.matrix)
    }
    for (const b of [...batches, pad]) {
      b.count = count;
      b.instanceMatrix.needsUpdate = true
    }
  }
  return {
    hide,
    draw,
    root
  }
}

;
