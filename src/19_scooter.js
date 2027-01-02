// src/scooter.js

const verm = '#fa5c49',
  lip = '#d63b36',
  chassis = '#783637',
  cream = '#fff1d9',
  rubber = '#372f41',
  metal = '#af9a9a';

function makeWheel(p, z, compact = false) {
  const {
    ring,
    rod
  } = modelPrimitives(compact);
  const wheel = group(p, z > 0 ? 'Wheel.F' : 'Wheel.R', 0, .308, z);
  let axle = group(wheel, 'Hub');
  axle.rotation.y = PI / 2;
  ring(axle, 0, 0, 0, .217, .091, rubber, 'silk', true, 44, 14);
  for (let s of [-1, 1]) {
    ring(axle, 0, 0, .081 * s, .207, .008, '#55465a', 'silk', false, 32, 6);
    ring(axle, 0, 0, .067 * s, .159, .021, cream, 'chrome', false, 32, 6);
    rod(axle, [0, 0, s * .022], [0, 0, s * .073], .151, metal, 'chrome', true, 24);
    rod(axle, [0, 0, s * .065], [0, 0, s * .09], .072, cream, 'chrome', true, 24);
    for (let k = 0; k < 6; k++) {
      let a = k * TAU / 6;
      rod(axle, [.114 * cos(a), .114 * sin(a), .07 * s], [.114 * cos(a), .114 * sin(a), .077 * s], .016, '#756772', 'silk', false, 8)
    }
  }
  for (let k = 0; k < 30; k++) {
    let a = k * TAU / 30,
      tread = box(axle, .302 * cos(a), .302 * sin(a), .0, .012, .019, .061, '#46394a');
    tread.rotation.z = a
  }
  pack(wheel);
  return wheel
}

function plate(p, x, y, z, w, h, number = '002') {
  let g = group(p, 'Number', x, y, z);
  softBox(g, 0, 0, 0, w + .026, h + .026, .039, .01, rubber, 'silk', true);
  decal(g, 0, 0, .021, w, h, (ctx, W, H) => {
    ctx.fillStyle = '#fff4e9';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#382b36';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '1000 107px Arial';
    ctx.fillText(number, W / 2, H * .545);
    for (let x of [15, W - 15]) {
      ctx.beginPath();
      ctx.arc(x, 14, 6, 0, TAU);
      ctx.fillStyle = '#ba9882';
      ctx.fill()
    }
  });
  return g
}

function paw(p, x, y, z, k, col) {
  const g = group(p, 'Paw', x, y, z);
  g.scale.setScalar(k);
  orb(g, 0, -.021, 0, .039, .031, .008, col);
  for (let s of [-1, 1]) {
    orb(g, s * .019, .025, 0, .014, .019, .009, col).rotation.z = -s * .17;
    orb(g, s * .051, .008, 0, .012, .016, .008, col).rotation.z = -s * .36
  }
  return g
}

function makeScooter(kit = {}, compact = false) {
  const {
    shell,
    orb,
    sweep,
    rod,
    ring
  } = modelPrimitives(compact);
  const root = group(null, 'Scooter_002'),
    spring = group(root, 'Suspension'),
    frame = group(spring, 'Enamel'),
    bar = group(spring, 'Steering', 0, 0, .51);
  const wheelR = makeWheel(root, -.72, compact),
    wheelF = makeWheel(root, .807, compact);
  softBox(frame, 0, .242, .016, .832, .095, 1.15, .036, lip, 'paint', true, 36);
  softBox(frame, 0, .272, .005, .863, .044, 1.086, .016, cream, 'chrome');
  softBox(frame, 0, .298, 0, .81, .019, 1.047, .006, '#5f4449');
  for (let s of [-1, 1])
    for (let j = 0; j < 3; j++) box(frame, (.195 + .077 * j) * s, .308, .017, .021, .008, .64, '#795653');
  const tail = group(frame, 'Motor', 0, 0, -.669);
  shell(tail, [
    [.298, .28, .388],
    [.321, .388, .474],
    [.386, .428, .533],
    [.555, .418, .53],
    [.686, .38, .49],
    [.767, .328, .43],
    [.791, .27, .372],
    [.796, .012, .014]
  ], verm, 'paint', true, 40, 3, .74);
  shell(tail, [
    [.356, .432, .541],
    [.379, .439, .546],
    [.403, .44, .548]
  ], cream, 'silk', true, 36, 2, .74);
  shell(tail, [
    [.746, .215, .31],
    [.762, .307, .432],
    [.83, .321, .443],
    [.915, .31, .44],
    [.942, .271, .429],
    [.955, .181, .319],
    [.957, .005, .008]
  ], '#483240', 'silk', true, 40, 3, .72);
  shell(tail, [
    [.783, .317, .444],
    [.792, .319, .446]
  ], '#ffb07e', 'silk', false, 40, 1, .72);
  softBox(tail, 0, .875, -.403, .422, .123, .113, .042, rubber, 'silk', true);
  for (let s of [-1, 1]) {
    const lug = group(tail, 'Wing', s * .425, .55, .01);
    lug.rotation.y = s * PI / 2;
    orb(lug, 0, 0, 0, .242, .105, .029, cream, 'silk', true, 24);
    paw(lug, .093, .003, .032, 1.05, lip);
    for (let j = -1; j <= 1; j++) softBox(lug, -.074 + .039 * j, 0, .033, .02, .085, .012, .004, lip).rotation.z = -.27;
    orb(tail, s * .223, .576, -.484, .057, .045, .04, '#ffb84c', 'paint', true);
    rod(tail, [.251 * s, .305, -.17], [.245 * s, .223, -.498], .041, rubber)
  }
  rod(tail, [.244, .224, -.366], [.244, .223, -.578], .071, metal, 'chrome', true, 18);
  rod(tail, [.244, .224, -.559], [.244, .223, -.588], .047, rubber);
  softBox(tail, 0, .6, -.509, .347, .16, .079, .045, cream, 'chrome', true);
  softBox(tail, 0, .6, -.552, .307, .124, .043, .027, '#ea2923', 'paint', true);
  softBox(tail, 0, .613, -.574, .211, .045, .012, .004, '#ff9772', 'unlit');
  plate(tail, 0, .323, -.55, .347, .177).rotation.y = PI;
  const panel = [
    [.24, .30, .036, .496],
    [.285, .411, .076, .507],
    [.395, .429, .096, .601],
    [.682, .404, .129, .616],
    [.92, .356, .121, .562],
    [1.098, .292, .117, .535],
    [1.15, .196, .097, .525],
    [1.173, .012, .018, .525]
  ];
  shell(frame, panel, verm, 'paint', true, 44, 3, .902);
  for (let s of [-1, 1]) {
    sweep(frame, panel.slice(1, 7).map(([y, w, d, z]) => [s * w, y, z, .014]), cream, 'silk', false, 10, 3);
    rod(frame, [s * .115, .314, .811], [s * .113, .906, .554], .038, metal, 'chrome', true);
    rod(frame, [s * .125, .299, .808], [s * .124, .537, .704], .053, lip, 'silk', true)
  }
  node(frame, grid(6, 36, (u, v) => {
    let [y, w, d, z] = interp(panel.slice(1, -1), v), x = (u - .5) * .092;
    return [x, y, z + d * sqrt(1 - (x / w) ** 2) + .006]
  }, cream), 'silk');
  let fender = group(frame, 'Fender', 0, .306, .81);
  node(fender, grid(16, 28, (u, v) => {
    const a = (v - .5) * 2.39 - .094,
      b = (u - .5) * PI,
      r = .335 + .031 * cos(b);
    return [.164 * sin(b), r * cos(a), -r * sin(a)]
  }, verm, false, false), 'paint', true);
  for (let s of [-1, 1]) sweep(fender, Array.from({
    length: 14
  }, (_, j) => {
    let a = (j / 13 - .5) * 2.39 - .094;
    return [s * .161, .336 * cos(a), -.336 * sin(a), .01]
  }), lip, 'silk', false, 8, 2, 1);
  rod(frame, [0, 1.057, .54], [0, 1.325, .51], .058, metal, 'chrome', true, 16);
  pack(frame);
  softBox(bar, 0, 1.287, .012, .781, .115, .123, .044, verm, 'paint', true);
  for (let s of [-1, 1]) {
    sweep(bar, [
      [s * .275, 1.288, 0, .045],
      [s * .38, 1.294, -.01, .043],
      [s * .467, 1.294, -.069, .04],
      [s * .596, 1.294, -.07, .039]
    ], rubber, 'silk', true, 14, 3, 2);
    rod(bar, [s * .573, 1.294, -.07], [s * .601, 1.294, -.07], .045, metal, 'chrome', true, 16);
    sweep(bar, [
      [s * .329, 1.309, 0, .017],
      [s * .382, 1.413, .024, .014],
      [s * .516, 1.544, .02, .016]
    ], rubber, 'chrome', true, 10, 3);
    let mirror = group(bar, 'Mirror', s * .54, 1.565, .02);
    mirror.rotation.y = -s * .213;
    orb(mirror, 0, 0, 0, .098, .092, .043, rubber, 'silk', true, 20);
    orb(mirror, 0, 0, -.02, .082, .074, .031, '#b4dbea', 'chrome');
    orb(bar, s * .309, 1.279, .065, .042, .03, .029, '#ffac4c', 'paint', true)
  }
  orb(bar, 0, 1.29, .05, .206, .21, .179, verm, 'paint', true, 30);
  ring(bar, 0, 1.291, .185, .164, .026, cream, 'chrome', true, 36);
  orb(bar, 0, 1.291, .191, .151, .151, .048, '#fff9d5', 'unlit', true, 32);
  orb(bar, 0, 1.311, .195, .135, .118, .051, '#fffff6', 'unlit', false, 28);
  paw(bar, 0, 1.289, .25, 1.39, '#ffe5ab');
  pack(bar);
  const custom = customParts(spring, frame, bar);
  custom.apply(kit);
  return {
    root,
    spring,
    bar,
    wheelF,
    wheelR,
    custom,
    animate(d, steer = 0, bump = 0) {
      bar.rotation.y = steer;
      wheelF.rotation.order = 'YXZ';
      wheelF.rotation.y = steer;
      wheelR.rotation.x = wheelF.rotation.x = d / .308;
      spring.position.y = bump
    }
  }
}


;
