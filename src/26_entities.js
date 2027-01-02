// src/entities.js

// Obstacles modelled facing +Z. Foot pivots always follow local travel direction.
const sizes = {
  coin: [.81, .9, 1.45],
  steak: [.69, .76, 1.75],
  battery: [.45, .5, 1.3],
  petal: [.5, .5, 1.36],
  cone: [.43, .46, .81],
  van: [1.015, 2.15, 2.13],
  cow: [.76, 1.27, 1.82],
  sheep: [.63, .979, 1.322],
  pig: [.544, .812, .958],
  hen: [.352, .432, .792],
  chick: [.256, .279, .565],
  duck: [.427, .521, .877],
  poop: [.501, .459, .355],
  banana: [.45, .529, .246],
  crate: [.589, .586, 1.091],
  block: [.895, .31, .85],
  tractor: [1.08, 1.798, 2.48],
  car: [.971, 1.923, 1.781],
  taxi: [.968, 1.908, 1.77],
  bus: [1.232, 3.67, 3.146],
  truck: [1.25, 3.116, 3.22],
  bicycle: [.496, .863, 1.773],
  ebike: [.564, 1.129, 1.814]
};
const critters = ['cow', 'sheep', 'pig', 'hen', 'chick', 'duck'],
  traffic = ['tractor', 'car', 'taxi', 'bus', 'truck', 'bicycle', 'ebike', 'van'];
const lightItems = ['crate', 'block', 'poop', 'banana', 'cone'];
const skitters = ['hen', 'chick', 'duck'];

function critter(key) {
  const root = group(null, key),
    body = group(root, 'Body'),
    limbs = [],
    bird = ['hen', 'chick', 'duck'].includes(key),
    cow = key === 'cow',
    pig = key === 'pig',
    sheep = key === 'sheep',
    chick = key === 'chick',
    hen = key === 'hen';
  const color = pig ? '#ffaba0' : sheep ? '#fff5da' : cow ? '#fff8ed' : chick ? '#ffe04c' : hen ? '#ffeacf' : '#fff7de',
    spot = cow ? '#423444' : sheep ? '#835451' : pig ? '#ef7b79' : '#efa632',
    legColor = bird ? '#f69128' : sheep ? spot : color;
  const [w, l, h] = sizes[key], a = bird ? .397 : cow ? .535 : .485;
  const belly = h * a;
  orb(body, 0, belly, -l * .12, w, belly * .675, l * .83, color, 'silk', false, 20);
  if (cow) {
    for (let s of [-1, 1]) {
      orb(body, s * w * .837, belly * 1.18, -.28, w * .199, belly * .427, l * .321, spot, 'silk', false, 14).rotation.x = .27;
      orb(body, s * w * .661, belly * .939, -.776, w * .167, belly * .332, l * .203, spot);
      orb(body, s * w * .744, belly * 1.038, .361, w * .182, belly * .251, l * .173, spot)
    }
    orb(body, 0, belly * 1.538, -l * .324, w * .556, belly * .161, l * .395, spot);
    sweep(body, [
      [0, belly * 1.26, -l * .786, .054],
      [0, belly, -l * .999, .043],
      [.148, belly * .433, -l, .022]
    ], color, 'silk', false, 8, 3, 1);
    orb(body, .151, belly * .449, -l, .089, .144, .068, spot)
  }
  if (sheep)
    for (let i = 0; i < 26; i++) {
      let ang = TAU * i / 13,
        y = i < 13 ? .65 : .888;
      orb(body, w * y * sin(ang), belly * (i < 13 ? 1.346 : .953), -l * .135 + l * .788 * y * cos(ang), w * .406, w * .386, w * .424, color, 'silk', false, 9)
    }
  if (pig) {
    let o = ring(body, .026, belly * 1.133, -l * .967, .116, .027, spot);
    o.rotation.x = .15
  }
  if (bird) {
    for (let s of [-1, 1]) orb(body, s * w * .782, belly + .036, -l * .167, w * .322, h * .189, l * .681, chick ? '#ffbb34' : '#ebcba5', 'silk', false, 11).rotation.x = .26;
    for (let j = -1; j <= 1; j++) {
      let a = orb(body, j * w * .334, belly * 1.433, -l * .738, w * .191, h * .244, l * .213, hen ? '#633c48' : color, 'silk', false, 10);
      a.rotation.z = -.212 * j;
      a.rotation.x = -.81
    }
  }
  const head = group(root, 'Head', 0, h * (bird ? .691 : .706), l * (bird ? .281 : .61)),
    fw = w * (bird ? .802 : 1.011),
    fh = h * (bird ? .296 : .293),
    fd = l * (bird ? .56 : .376);
  orb(head, 0, 0, 0, fw, fh, fd, sheep ? spot : color, 'silk', false, 20);
  for (let s of [-1, 1]) {
    if (!bird) {
      const ear = orb(head, s * fw * .875, fh * .564, 0, fw * .352, fh * .24, fd * .25, spot, 'silk', false, 13);
      ear.rotation.z = s * (pig ? .83 : .296);
      if (cow) {
        orb(head, s * fw * .89, fh * .572, fd * .134, fw * .241, fh * .129, fd * .143, '#ffb099').rotation.z = ear.rotation.z;
        sweep(head, [
          [s * fw * .497, fh * .694, -.027, .117],
          [s * fw * .689, fh * 1.091, -.036, .073],
          [s * fw * .725, fh * 1.402, .036, .003]
        ], '#ebc889', 'silk', false, 10)
      }
    }
    if (cow && s === 1) orb(head, fw * .421, .051, fd * .666, fw * .422, fh * .491, fd * .267, spot, 'silk', false, 16);
    const eye = bird ? .636 : .495;
    orb(head, s * fw * eye, .013, fd * .83, fw * .114, fh * .184, fd * .111, '#2d2031', 'silk', false, 12);
    orb(head, s * fw * eye - fw * .029, fh * .092, fd * .923, fw * .038, fh * .057, fd * .041, '#fffdf4', 'unlit', false, 8);
    orb(head, s * fw * .714, -fh * .211, fd * .662, fw * .125, fh * .079, fd * .09, '#fb8c88', 'silk', false, 9)
  }
  if (bird) {
    orb(head, 0, -fh * .326, fd * .916, fw * (hen ? .384 : .546), fh * .182, fd * .493, '#ff931c');
    if (hen)
      for (let j = 0; j < 3; j++) orb(head, 0, fh * (1 + j * .04), fd * (j - 1) * .313, .073, fh * .467, .092, '#e64a39')
  } else if (sheep) {
    for (let j = -2; j <= 2; j++) orb(head, j * .19, fh * (.89 - .079 * j * j), .118, .213, .164, .218, color, 'silk', false, 10);
    orb(head, 0, -fh * .356, fd * .978, .106, .066, .056, '#592d32')
  } else {
    orb(head, 0, -fh * .416, fd * .857, fw * .639, fh * .527, fd * .403, pig ? spot : '#ffadaa');
    for (let s of [-1, 1]) orb(head, s * fw * .227, -fh * .358, fd * 1.229, fw * .076, fh * .108, fd * .062, pig ? '#b94c51' : '#6c3841')
  }
  for (let s of [-1, 1])
    for (let z of (bird ? [0] : [-1, 1])) {
      let h = belly * .865,
        leg = group(root, 'Walk', w * s * (bird ? .359 : .493), h, z * l * .486 - l * .13);
      let rr = w * (bird ? .075 : .2);
      rod(leg, [0, 0, 0], [0, -h + .026, 0], rr, legColor, 'silk', false, 9);
      if (bird) orb(leg, 0, -h + .034, .048, w * .254, .042, .093, legColor, 'silk', false, 8);
      else rod(leg, [0, -h * .748, 0], [0, -h + .011, 0], rr * 1.067, ink, 'silk', false, 9);
      pack(leg);
      limbs.push(leg)
    }
  pack(body);
  pack(head);
  return {
    root,
    body,
    head,
    limbs,
    base: head.position.y
  }
}

function roadside(key) {
  let root = group(null, key);
  if (key === 'poop') {
    for (let i = 0; i < 3; i++) orb(root, .045 * sin(i * 4), .096 + i * .117, 0, .487 - i * .119, .136 - i * .013, .423 - i * .095, '#8b5732', 'silk', false, 15);
    sweep(root, [
      [0, .314, 0, .179],
      [.039, .418, 0, .125],
      [-.076, .519, 0, .006]
    ], '#915830');
    for (let s of [-1, 1]) orb(root, s * .145, .203, .333, .041, .047, .036, ink)
  } else if (key === 'banana') {
    for (let i = 0; i < 4; i++) {
      let p = group(root);
      p.rotation.y = i * PI * .5 + .399;
      sweep(p, [
        [0, .172, 0, .039],
        [0, .209, .164, .132],
        [0, .059, .329, .109],
        [0, .071, .523, .013]
      ], '#ffda18', 'silk', false, 12, 3, 2)
    }
    rod(root, [0, .14, 0], [0, .391, .076], .053, '#ffcc22')
  } else if (key === 'crate') {
    box(root, 0, .548, 0, 1.152, 1.085, 1.151, '#b67837');
    for (let i = 0; i < 4; i++) {
      let p = group(root);
      p.rotation.y = i * PI / 2;
      for (let h of [.111, .989]) box(p, 0, h, .586, 1.164, .125, .082, '#fec273');
      for (let x of [-.511, .511]) box(p, x, .552, .579, .13, .893, .103, '#e9a458');
      for (let x of [-.241, .004, .236]) box(p, x, .546, .578, .025, .824, .006, '#814623');
      box(p, 0, .554, .606, .131, 1.192, .086, '#ffbb65').rotation.z = .814;
      box(p, 0, 1.107, .506, 1.157, .062, .127, '#ffc472')
    }
  } else {
    for (let s of [-1, 1]) {
      box(root, .606 * s, .386, 0, .121, .755, .186, '#c8593c');
      box(root, .606 * s, .081, 0, .319, .13, .631, ink)
    }
    box(root, 0, .599, 0, 1.802, .407, .144, '#fff0c8');
    for (let j = -2; j <= 2; j++) box(root, .34 * j, .599, 0, .178, .443, .153, '#f45837').rotation.z = -.479
  }
  pack(root);
  return {
    root
  }
}


function autoModel(key, paint = '#75b5c8') {
  const root = group(null, key),
    [W, L, H] = sizes[key],
    tractor = key === 'tractor',
    bus = key === 'bus',
    truck = key === 'truck',
    taxi = key === 'taxi';
  const shade = '#35455d',
    dark = '#26354a',
    body = taxi ? '#ffbc39' : tractor ? '#db4d33' : truck ? '#4eaeca' : bus ? '#7ec392' : paint;
  let shell = group(root, 'Cab'),
    wheels = [];
  if (tractor) {
    softBox(shell, 0, .871, .548, 1.465, 1.012, 2.362, .192, body);
    softBox(shell, 0, 1.511, -.621, 1.643, 1.774, 1.628, .164, body);
    box(shell, 0, 1.893, -.621, 1.677, .852, 1.654, shade);
    for (let s of [-1, 1])
      for (let i of [-1, 1]) box(shell, s * .823, 1.877, -.621 + .812 * i, .075, .889, .074, body);
    softBox(shell, 0, 2.351, -.64, 1.936, .147, 1.798, .064, '#f3d5b8');
    box(shell, 0, .943, 1.725, .883, .595, .062, dark);
    for (let i = -3; i <= 3; i++) box(shell, i * .12, .943, 1.769, .043, .521, .035, '#ceafb0');
    rod(shell, [-.564, 1.31, .657], [-.564, 2.12, .657], .073, dark, 'silk', false, 8)
  } else if (truck) {
    softBox(shell, 0, 1.911, -1.021, W * 1.943, 2.433, 4.14, .198, '#f6e0c7');
    for (let s of [-1, 1]) {
      box(shell, W * s * .974, 1.508, -1.031, .061, .516, 4.04, '#fb9969');
      for (let j = 0; j < 8; j++) box(shell, W * s * .979, 2.335, .797 - j * .524, .07, 1.231, .052, '#dabca8')
    }
    softBox(shell, 0, 1.477, 2.084, W * 1.835, 2.329, 2.062, .216, body);
    softBox(shell, 0, 1.988, 2.161, W * 1.861, .906, 1.973, .131, shade);
    box(shell, 0, .58, 0, 2.414, .283, 6.451, dark)
  } else if (bus) {
    softBox(shell, 0, 1.707, 0, W * 1.98, 2.665, L * 2, .218, '#ffefc6');
    softBox(shell, 0, .864, 0, W * 1.991, .635, L * 2.004, .161, body);
    softBox(shell, 0, 2.097, 0, W * 1.997, 1.146, L * 2.006, .176, shade);
    for (let s of [-1, 1]) {
      for (let j = 0; j < 7; j++) box(shell, s * W, 2.091, j - 3, .065, 1.188, .094, '#fff6e6');
      box(shell, s * .92, 2.147, s * L, .073, 1.117, .088, body);
      box(shell, 0, 2.705, s * L, 1.166, .218, .144, dark)
    }
    softBox(shell, 0, 3.039, -.845, 1.661, .201, 2.965, .066, body)
  } else {
    softBox(shell, 0, .671, 0, W * 2, .794, L * 2, .289, body);
    softBox(shell, 0, 1.21, -.209, W * 1.767, .913, 2.468, .375, shade, 'silk', false, 24);
    softBox(shell, 0, 1.613, -.211, W * 1.721, .197, 2.287, .099, body);
    for (let s of [-1, 1]) {
      for (let a of [-1, 1]) box(shell, s * .804, 1.277, a * 1.036 - .209, .137, .774, .144, body).rotation.x = -a * .249;
      box(shell, s * .862, 1.311, -.2, .033, .608, .123, body);
      softBox(shell, s * .932, 1.111, .866, .262, .201, .202, .063, body)
    }
    if (taxi) {
      softBox(shell, 0, 1.779, 0, .695, .212, .355, .069, cream);
      box(shell, 0, 1.801, -.183, .465, .092, .041, '#ff874e');
      for (let s of [-1, 1])
        for (let j = 0; j < 9; j++) box(shell, s * .98, .727, j * .337 - 1.351, .027, .166, .163, dark)
    }
  }
  for (let s of [-1, 1]) {
    if (!tractor) softBox(shell, 0, .443, s * L, W * 1.732, .165, .199, .061, '#ddd3c9');
    for (let n of [-1, 1]) {
      if (!tractor || n > 0) softBox(shell, s * W * .642, tractor ? .977 : .762, n * (L - .047), tractor ? .292 : .443, .198, .172, .088, n > 0 ? '#fffcd5' : '#ff474b', 'paint')
    }
    let pos = tractor ? -1.483 : -L;
    softBox(shell, 0, .722, pos - .043, .592, .224, .119, .043, '#fff7d3')
  }
  for (let s of [-1, 1])
    for (let j of [-1, 1]) {
      let rr = tractor ? (j < 0 ? .781 : .471) : bus || truck ? .468 : .367,
        xx = W * (tractor ? .811 : .903);
      let wheel = group(root, 'Tyre', s * xx, rr, j * L * .611);
      rod(wheel, [-.215, 0, 0], [.215, 0, 0], rr, rubber, 'silk', false, 16);
      rod(wheel, [s * .212, 0, 0], [s * .236, 0, 0], rr * .612, tractor ? '#fed462' : '#ccbebe', 'silk', false, 12);
      rod(wheel, [s * .228, 0, 0], [s * .249, 0, 0], rr * .251, dark, 'silk', false, 10);
      for (let a = 0; a < 4; a++) orb(wheel, .252 * s, .44 * rr * cos(a * PI / 2), .44 * rr * sin(a * PI / 2), .016, .069, .039, dark, 'silk', false, 7);
      pack(wheel);
      wheels.push(wheel)
    }
  pack(shell);
  return {
    root,
    wheels
  }
}

function npc(bike = false) {
  const root = group(null, bike ? 'bicycle' : 'ebike'),
    p = group(root, 'Courier'),
    wheels = [];
  for (let s of [-1, 1]) {
    let w = group(root, 'Tyre', 0, .279, s * .625);
    ring(w, 0, 0, 0, .235, .047, rubber, 'silk', false, 18, 6).rotation.y = PI / 2;
    for (let j = 0; j < 4; j++) box(w, 0, 0, 0, .02, .439, .024, metal).rotation.x = PI * j / 4;
    rod(p, [0, .277, .625 * s], [0, .829, s * .468], .051, '#695343');
    pack(w);
    wheels.push(w)
  }
  if (!bike) {
    softBox(p, 0, .464, -.091, .517, .373, 1.021, .154, '#ffd055');
    softBox(p, 0, .948, -.696, .74, .729, .519, .116, '#ffad21');
    box(p, 0, 1.116, -.706, .762, .074, .528, ink);
    paw(p, 0, .876, -.963, 3.21, cream);
    softBox(p, 0, .7, .509, .41, .616, .31, .128, '#ffbd41')
  } else {
    rod(p, [0, .72, .479], [0, .312, 0], .047, '#5bb7c8');
    rod(p, [0, .312, 0], [0, .77, -.214], .041, '#5bb7c8');
    rod(p, [0, .277, -.625], [0, .312, 0], .039, '#5bb7c8');
  }
  orb(p, 0, .791, -.103, .26, .085, .299, ink);
  rod(p, [-.388, 1.048, .479], [.388, 1.048, .479], .046, ink);
  orb(p, 0, 1.064, -.061, .293, .327, .221, bike ? '#ef6871' : '#fbbe31');
  orb(p, 0, 1.483, .01, .323, .321, .304, skin);
  orb(p, 0, 1.627, .005, .361, .233, .343, bike ? '#59b0d2' : '#ffba1e');
  orb(p, 0, 1.574, .214, .355, .055, .24, bike ? '#279aae' : '#ee9314');
  for (let s of [-1, 1]) {
    orb(p, .121 * s, 1.466, .29, .033, .064, .038, ink);
    rod(p, [.223 * s, 1.179, 0], [.307 * s, 1.043, .471], .078, bike ? '#ef6476' : '#f8bd31');
    orb(p, .308 * s, 1.046, .478, .096, .092, .085, skin);
    sweep(p, [
      [s * .169, .834, -.063, .105],
      [s * .248, .685, .197, .107],
      [s * .227, .391, .051, .086]
    ], ink, 'silk', false, 10, 3, 1);
    orb(p, .225 * s, .365, .138, .109, .075, .165, cream)
  }
  pack(p);
  return {
    root,
    wheels
  }
}
const MODEL_POOL = new Map();

function objectFor(key, variant = 0) {
  let code = key + (key === 'car' ? variant : 0);
  if (!MODEL_POOL.has(code)) {
    let raw = extraActor(key) || (critters.includes(key) ? critter(key) : ['ebike', 'bicycle'].includes(key) ? npc(key === 'bicycle') : traffic.includes(key) ? autoModel(key, ['#57b8d4', '#e77568', '#7ac6a3', '#ffde9a'][variant]) : roadside(key));
    raw.root.traverse(o => {
      if (o.isMesh) o.layers.enable(1)
    });
    const [w, l] = sizes[key];
    shadow(raw.root, 0, 0, w * 3.11, l * 2.91, .39, .039);
    MODEL_POOL.set(code, {
      raw,
      idle: []
    })
  }
  let pool = MODEL_POOL.get(code);
  let item = pool.idle.pop();
  if (!item) {
    const root = pool.raw.root.clone();
    item = {
      root,
      pool,
      body: root.getObjectByName('Body'),
      head: root.getObjectByName('Head'),
      base: pool.raw.base,
      limbs: root.children.filter(x => x.name === 'Walk'),
      wheels: root.children.filter(x => x.name === 'Tyre')
    }
  }
  if (item.head) item.head.rotation.y = 0;
  if (item.body) item.body.rotation.x = 0;
  item.root.visible = true;
  item.root.scale.setScalar(1);
  item.root.rotation.set(0, 0, 0);
  return item
}

function releaseObj(a) {
  let item = a.actor;
  item.root.removeFromParent();
  item.pool.idle.push(item);
  a.actor = null
}

function animateObj(a, t) {
  const {
    body,
    head,
    limbs,
    wheels,
    base
  } = a.actor;
  if (body) {
    let k = t * (a.key === 'cow' ? 4.25 : a.key === 'sheep' ? 6.482 : 9.73) + a.phase;
    body.position.y = .028 * abs(sin(k));
    body.rotation.z = .046 * cos(k);
    head.position.y = base + .053 * sin(k - .44);
    head.rotation.x = .137 * cos(k * .81);
    limbs.forEach((leg, i) => leg.rotation.x = .37 * sin(k + PI * (i === 1 || i === 2 ? 1 : 0)))
  } else
    for (let w of wheels) w.rotation.x = t * (abs(a.vs) + abs(a.vx)) / .35
}


;
