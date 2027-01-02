// src/parts.js

// 改装共用同一车架与悬挂，不重建车上挂点。
function customParts(parent, frame, bar) {
  const parts = {};

  function part(name) {
    const mesh = group(parent, 'Part ' + name);
    parts[name] = mesh;
    return mesh
  }
  const motor = part('engine'),
    shock = part('chassis'),
    tank = part('tank'),
    glow = part('neon'),
    club = part('sound');
  for (const sign of [-1, 1]) {
    const x = sign * .365;
    rod(motor, [sign * .258, .269, -.733], [x, .35, -1.277], .088, '#51384f', 'chrome', true, 20, .097);
    rod(motor, [x, .343, -1.235], [x, .364, -1.31], .107, '#e8d7bd', 'chrome', true, 24, .102);
    rod(motor, [x, .361, -1.308], [x, .365, -1.317], .079, '#292538', 'silk', false, 24);
    ring(motor, x, .363, -1.32, .069, .009, '#ff7740', 'unlit');
    const pipe = group(tank, 'N2O', .449 * sign, .534, -.848);
    pipe.rotation.x = -.773;
    shell(pipe, [
      [-.239, .018],
      [-.231, .077],
      [-.193, .092],
      [.148, .092],
      [.182, .077],
      [.208, .048],
      [.212, .032]
    ], '#46aafa', 'paint', true, 20, 2, .902);
    for (let y of [-.125, .121]) rod(pipe, [0, y - .026, 0], [0, y + .026, 0], .096, '#e0e5ff', 'chrome', false, 20);
    softBox(pipe, 0, .217, 0, .097, .089, .077, .017, '#58526a', 'chrome', true);
    const panel = group(pipe);
    panel.rotation.y = sign * 2.11;
    patch(panel, [
      [.015, .104, .094],
      [-.054, .004, .094],
      [-.016, .004, .094],
      [-.028, -.096, .094],
      [.052, .02, .094],
      [.016, .02, .094]
    ], '#f7fdff', 'unlit');
    rod(shock, [.385 * sign, .212, -.637], [.427 * sign, .208, .531], .047, '#363750', 'chrome', true, 12);
    for (let i = 0; i < 4; i++) box(shock, .432 * sign, .216, .191 - i * .104, .029, .045, .05, '#ffd05f', 'unlit').rotation.x = -.42;
    rod(shock, [sign * .136, .28, .819], [sign * .148, .682, .674], .041, '#ecaf48', 'chrome', true);
    const speaker = group(club, 'Bass', sign * .379, .75, -1.063);
    speaker.rotation.y = sign * 2.56;
    speaker.rotation.x = -.103;
    softBox(speaker, 0, 0, 0, .279, .347, .22, .044, '#42364f', 'silk', true);
    for (const [y, r] of [
        [-.043, .094],
        [.096, .038]
      ]) {
      rod(speaker, [0, y, .101], [0, y, .121], r, '#1c1b38', 'silk', true, 24);
      ring(speaker, 0, y, .123, r, .012, '#fd549a', 'unlit');
      ring(speaker, 0, y, .124, r * .69, .008, '#97edff', 'unlit');
      orb(speaker, 0, y, .133, r * .45, r * .45, .017, '#5d5c9f', 'chrome');
    }
    const led = group(glow, 'LED rail');
    sweep(led, [
      [sign * .248, .361, -1.19, .022],
      [sign * .434, .333, -.79, .024],
      [sign * .428, .216, -.29, .019],
      [sign * .452, .227, .463, .022],
      [sign * .417, .449, .593, .019],
      [sign * .391, .818, .59, .014]
    ], '#60feff', 'unlit');
    for (let tag of [-.72, .807]) ring(led, .095 * sign, .31, tag, .19, .019, '#64efff', 'unlit').rotation.y = PI / 2
  }
  for (const mesh of Object.values(parts)) pack(mesh);
  const strip = makeCanvas(128, 128),
    ctx = strip.getContext('2d'),
    gr = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, '#5dfdff');
  gr.addColorStop(.51, '#37deff94');
  gr.addColorStop(1, '#7d6fff00');
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, 128, 128);
  const ground = new T.Mesh(new T.PlaneGeometry(2.08, 3.05), new T.MeshBasicMaterial({
    map: canvasTexture(strip),
    transparent: true,
    depthWrite: false,
    opacity: .91,
    blending: T.AdditiveBlending
  }));
  ground.rotation.x = -PI / 2;
  ground.position.y = .058;
  glow.add(ground);
  const repaint = panelPainter([frame, bar], verm, lip);

  function apply(kit = {}) {
    for (const key in parts) parts[key].visible = !!kit[key];
    repaint(kit)
  }
  return {
    parts,
    apply
  }
}
// 合批后记录属于原色漆面的顶点，改色只更新当前车辆，避免污染引用同一材质的其它模型。
function panelPainter(pieces, baseColor, accent) {
  const bodyPanels = [];
  for (const piece of pieces) piece.traverse(o => {
    if (!o.isMesh) return;
    const a = o.geometry.attributes.color,
      ids = [];
    const first = rgb(baseColor),
      second = accent && rgb(accent);
    for (let i = 0; i < a.count; i++) {
      const same = c => abs(a.getX(i) - c[0]) + abs(a.getY(i) - c[1]) + abs(a.getZ(i) - c[2]) < .0001;
      if (same(first)) ids.push(i * 2);
      else if (second && same(second)) ids.push(i * 2 + 1)
    }
    if (ids.length) bodyPanels.push([a, ids])
  });
  let paint = false;

  function apply(kit = {}) {
    const choice = kit.color ? kit.paint || 'mint' : false;
    if (paint !== choice) {
      paint = choice;
      const colors = ({
        mint: ['#58d4c7', '#278c9e'],
        indigo: ['#9486ff', '#553c9b'],
        mango: ['#ffc531', '#e17120'],
        sakura: ['#ff99bd', '#dc4771'],
        night: ['#384861', '#222238']
      } [paint] || [baseColor, accent || baseColor]).map(c => rgb(c));
      for (const [a, ids] of bodyPanels) {
        for (const i of ids) a.setXYZ(i >> 1, ...colors[i & 1]);
        a.needsUpdate = true
      }
    }
  }
  return apply
}
// 将改装件放在车架避让区。灯带走底梁、双瓶走前座下方或后货架，音响锁在尾箱/后架支座。
function rideHardware(parent, panels, pose, paint, compact = false) {
  const {
    shell,
    rod,
    orb,
    ring,
    sweep
  } = modelPrimitives(compact);
  const {
    id
  } = pose, bike = id === 'mint' || id === 'petal', cargo = id === 'cargo', wave = id === 'wave', ray = id === 'ray';
  const ice = '#f4f7ff',
    dark = '#332f44',
    steel = '#697696',
    cyan = '#71edfa',
    pink = '#fb6b9a';
  const parts = {};
  const part = k => parts[k] = group(parent, 'Part ' + k);
  const motor = part('engine'),
    frame = part('chassis'),
    boost = part('tank'),
    glow = part('neon');
  const anchor = wave ? -.923 : pose.passenger.seat[2];
  const sideX = bike ? .172 : cargo ? .285 : .268;
  const tankX = cargo ? .356 : bike ? .191 : wave ? .317 : .309,
    tankY = cargo ? .574 : bike ? .539 : wave ? .535 : .536;
  const tankZ = cargo ? -.68 : bike ? -.72 : wave ? -.70 : -.722;
  // 高转电机与压缩式弹簧。自行车电助力装在中轴两侧，不占脚踏的扫掠面。
  for (const s of [-1, 1]) {
    const r = bike ? .063 : .090,
      z = bike ? -.298 : -.471,
      y = bike ? .403 : .478;
    const x = s * (bike ? .102 : cargo ? .244 : id === 'nova' ? .207 : .231);
    rod(motor, [x * .55, y, z], [x, y, z], r + .026, dark, 'chrome', true, 14);
    rod(motor, [x, y, z], [x + .036 * s, y, z], r, steel, 'chrome', true, 16);
    ring(motor, x + .038 * s, y, z, r * .84, .009, '#ffb039', 'unlit', false, 18, 6).rotation.y = PI / 2;
    for (let i = -1; i <= 1; i++) box(motor, x + .04 * s, y + .021 * i, z, .016, .009, r * 1.02, ice, 'chrome');
    const bx = s * sideX;
    rod(frame, [bx * .54, .327, .204], [bx, .644, anchor * .576], .031, steel, 'chrome', true, 10);
    rod(frame, [bx, .644, anchor * .576], [bx, .794, anchor * .74], .027, dark, 'chrome', true, 8);
    for (let i = 0; i < 4; i++) {
      const left = .62 + i * .081,
        right = left + .037;
      const spring = u => [bx * (.54 + .46 * u), .327 + .317 * u, mix(.204, anchor * .576, u)];
      rod(frame, spring(left), spring(right), .041, '#f9c658', 'chrome', false, 8)
    }
    // 瓶箍与车梁有实体连杆，从车后斜侧方可以看到气瓶标志。
    const tx = s * tankX;
    rod(boost, [bx * .56, .638, tankZ - .051], [tx, tankY, tankZ], .033, steel, 'chrome', true, 10);
    const pipe = group(boost, 'N2O', tx, tankY, tankZ);
    pipe.rotation.x = .98;
    shell(pipe, [
      [-.182, .017],
      [-.175, .053],
      [-.153, .073],
      [.132, .073],
      [.162, .059],
      [.183, .029],
      [.2, .022]
    ], '#3387f9', 'paint', true, 16, 2, .9);
    for (const h of [-.098, .085]) rod(pipe, [0, h - .015, 0], [0, h + .015, 0], .078, ice, 'chrome', false, 12);
    softBox(pipe, 0, .195, 0, .079, .054, .068, .012, dark, 'chrome', true, 12);
    const plate = group(pipe, 'Charge');
    plate.rotation.y = s * PI / 2;
    patch(plate, [
      [-.005, .068, .075],
      [-.042, -.009, .075],
      [-.009, -.009, .075],
      [-.024, -.068, .075],
      [.029, .014, .075],
      [.003, .014, .075]
    ], ice, 'unlit');
    sweep(glow, [
      [bx, .649, anchor, .018],
      [bx, .367, anchor * .598, .02],
      [s * sideX, .235, -.322, .018],
      [bx, .236, .231, .02],
      [s * .147, .669, .536, .016]
    ], cyan, 'unlit', false, 8, 2);
  }
  for (const [x, r, z, , t] of pose.clearances.wheel)
    for (const s of [-1, 1])
      ring(glow, x + s * (t + .014), r, z, r * .696, .013, cyan, 'neon', false, 24, 5).rotation.y = PI / 2;
  for (const v of Object.values(parts)) pack(v);
  if (!cache.rideGlow) cache.rideGlow = new T.MeshBasicMaterial({
    map: blob,
    color: 0x5dd9ff,
    transparent: true,
    depthWrite: false,
    opacity: .82,
    blending: T.AdditiveBlending
  });
  const ground = new T.Mesh(new T.PlaneGeometry(wave ? 3.2 : 2.04, 3.25), cache.rideGlow);
  ground.position.set(wave ? .548 : 0, .057, -.366);
  ground.rotation.x = -PI / 2;
  glow.add(ground);
  const repaint = () => {}; // 商城车辆保留原厂材质
  function apply(kit = {}) {
    for (const k in parts) parts[k].visible = !!kit[k];
    repaint(kit)
  }
  return {
    parts,
    apply
  }
}

function roadCoin(compact = false) {
  const {
    ring,
    rod
  } = modelPrimitives(compact);
  const root = group(null, 'Gold star'),
    p = group(root, 'Medallion');
  rod(p, [0, 0, -.103], [0, 0, .103], .622, '#f59816', 'paint', true, 40);
  for (let sign of [-1, 1]) {
    const face = group(p);
    face.rotation.y = sign < 0 ? PI : 0;
    rod(face, [0, 0, .104], [0, 0, .121], .54, '#ffbe23', 'paint', false, 40);
    ring(face, 0, 0, .101, .554, .064, '#ffed83', 'paint', true, 38, 8);
    ring(face, 0, 0, .129, .453, .016, '#d87211', 'unlit', false, 32, 6);
    for (const [y, z, c] of [
        [-.034, .137, '#c66511'],
        [0, .152, '#fff6a9']
      ]) {
      const pts = [];
      for (let j = 0; j < 10; j++) {
        const a = j * PI / 5,
          r = j % 2 ? .205 : .405;
        pts.push([r * sin(a), y + r * cos(a), z])
      }
      patch(face, pts, c, 'unlit')
    }
  }
  pack(p);
  return {
    root
  }
}


;
