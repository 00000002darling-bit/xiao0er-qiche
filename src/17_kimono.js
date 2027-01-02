// src/kimono.js
// White-crane furisode. Head, face texture, fringe, hand constraints and limb lengths stay on the 064 rig.
const NYFurisode = (() => {
  const white = '#fff4df',
    silk = '#ffecd4',
    rose = '#e52f48',
    ruby = '#b0203e',
    gold = '#f8bd58',
    cream = '#fff2b2';
  const fabrics = new Map();
  // Procedural fabric maps are generated once per cut. The existing silk shader lights the dye with the body.
  function textile(sleeve) {
    if (fabrics.has(sleeve)) return fabrics.get(sleeve);
    const cv = makeCanvas(1024, 512),
      c = cv.getContext('2d');

    function ink(path, col, width = 0) {
      const shape = new Path2D(path);
      if (width) {
        c.lineCap = 'round';
        c.strokeStyle = col;
        c.lineWidth = width;
        c.stroke(shape)
      } else {
        c.fillStyle = col;
        c.fill(shape)
      }
    }

    function dot(x, y, r, color) {
      c.fillStyle = color;
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fill()
    }

    function plume(x, y, a, k, flip) {
      c.save();
      c.translate(x, y);
      c.rotate(a);
      c.scale(k * (flip ? -1 : 1), k);
      // Neck, crown and the staggered primary feathers of a rising crane.
      ink('M-61 11Q-21 12 -1 -7C27 -29 41 7 63 -28Q79 -50 96 -31L112 -31L91 -25Q81 -35 72 -17C48 24 12 1 -9 14L-67 33L-45 19Z', rose);
      ink('M89 -32L122 -29L89 -26Z', ruby);
      dot(84, -33, 2.8, cream);
      ink('M24 -7Q-16 -14 -29 -60Q-59 -58 -116 -113Q-108 -93 -83 -73L-108 -88Q-96 -68 -64 -51L-94 -64Q-72 -40 -43 -29L-76 -40Q-49 -9 -9 9Z', rose);
      ink('M-2 2Q-24 22 -12 61L-69 114Q-56 115 -36 100L-51 120Q-22 112 -4 85L-20 115Q-2 109 16 67Q38 44 22 -3Z', rose);
      ink('M-87 -80Q-53 -43 -33 -44Q-29 -22 -8 -13M-70 -50Q-48 -32 -38 -34Q-31 -19 -16 -14M-40 91L-5 64Q-14 36 1 24M-17 87L4 64Q-1 38 10 23M-7 13Q12 2 23 1', cream, 3.6);
      ink('M-47 22L-94 39M-39 27L-82 47', ruby, 3.4);
      c.restore()
    }

    function ume(x, y, r, col) {
      c.save();
      c.translate(x, y);
      for (let i = 0; i < 5; i++) {
        dot(0, -r * .62, .47 * r, col);
        c.rotate(TAU / 5)
      }
      for (let i = 0; i < 5; i++) {
        ink('M0 0 L0 ' + (-r * .53), cream, r * .066);
        dot(0, -r * .54, .088 * r, cream);
        c.rotate(TAU / 5)
      }
      dot(0, 0, .21 * r, gold);
      c.restore()
    }
    // Mist, gold cords, red plum branches and gilt flecks, with generous undyed fields between.
    for (let i = -1; i < 5; i++) {
      const x = i * 256;
      for (let j = 0; j < 4; j++) {
        c.save();
        c.translate(x, 395 + 14 * j);
        ink('M0 -3 Q70 -72 134 -43T256 -3', j === 0 ? '#efa855' : '#f7cf80', j === 0 ? 4 : 2.8);
        c.restore()
      }
      for (let j = 0; j < 8; j++) {
        c.save();
        c.translate(x + 25 + j * 27, 105 + 92 * cos(j * 2.38 + i * .57));
        c.rotate(PI / 4);
        c.fillStyle = j % 2 ? '#fad393' : '#f5ae73';
        c.fillRect(-5, -5, 10, 10);
        c.restore()
      }
    }
    for (const x of [138, 392, 644, 896]) {
      c.save();
      c.translate(x, 378);
      c.scale(x % 3 ? 1 : -1, 1);
      ink('M-62 90Q-21 80 6 16L43 -21M-3 35L-17 -7M-29 69L-67 55', '#dc8150', 4);
      ume(5, 7, 32, rose);
      ume(-22, -13, 18, '#ff8591');
      ume(38, -20, 19, ruby);
      ume(-65, 58, 22, '#ff8997');
      ume(-38, 63, 13, rose);
      c.restore()
    }
    if (sleeve) {
      for (const x of [231, 752]) plume(x, 205, -.22, 1.00, x > 500)
    } else {
      ink('M392 -7Q401 248 408 513', ruby, 6);
      plume(533, 221, -.2, .98, false);
      plume(952, 255, -.28, .85, true);
      plume(-72, 255, -.28, .85, true);
      plume(203, 291, .11, .70, true);
      for (const [x, y] of [
          [300, 172],
          [683, 104],
          [65, 154]
        ]) {
        ume(x, y, 25, rose);
        ume(x + 24, y - 21, 14, '#fc919c')
      }
    }
    for (const [y, h, col] of [
        [452, 5, '#e9ad53'],
        [464, 48, rose],
        [472, 5, '#ffd06e'],
        [486, 26, ruby]
      ]) {
      c.fillStyle = col;
      c.fillRect(0, y, 1024, h)
    }
    const mat = toon('silk', canvasTexture(cv));
    mat.fragmentShader = mat.fragmentShader.replace('vec3 c=vc;', 'vec4 dye=texture2D(paint,st);vec3 c=mix(vc,dye.rgb,dye.a);')
      .replace('vec4 a=texture2D(paint,st);', '').replace('c=mix(c,a.rgb,a.a);', '');
    fabrics.set(sleeve, mat);
    return mat
  }

  function plum(p, x, y, z, r, col) {
    const fl = group(p, 'Plum', x, y, z);
    fl.scale.setScalar(r);
    for (let i = 0; i < 5; i++) {
      const a = i * TAU / 5;
      orb(fl, .57 * sin(a), .57 * cos(a), 0, .44, .53, .19, col, 'silk', false, 10).rotation.z = -a;
      for (const s of [-1, 1]) orb(fl, .36 * sin(a), .36 * cos(a), s * .19, .067, .067, .053, cream, 'silk', false, 7)
    }
    orb(fl, 0, 0, 0, .245, .245, .296, gold, 'silk', false, 11);
    return fl
  }

  function bun(hair) {
    hair.name = 'Silk cord chignon';
    // Rebuild only the lower rear hemisphere. At v=1 the edge coincides with the unchanged crown.
    function cap(a, v, bias = 0) {
      const t = (1 - v) * 1.39,
        r = .523 * cos(t) + .035 * sin(2 * t) + bias;
      return [r * sin(a), .489 - .517 * sin(t), -.026 + (r + .055 * sin(t)) * cos(a)]
    }
    node(hair, grid(52, 19, (u, v) => {
      const a = mix(1.546, TAU - 1.546, u);
      return [...cap(a, v), blend('#e87c91', '#ffb4c1', .14 + .86 * v)]
    }, '#ffb4c1'), 'hair', true);
    for (const side of [-1, 1]) {
      sweep(hair, [
        [side * .465, .534, .046, .036, .037],
        [side * .49, .401, .059, .055, .079],
        [side * .475, .257, .004, .072, .094],
        [side * .403, .137, -.099, .068, .094],
        [side * .29, .072, -.28, .04, .037],
        [side * .22, .073, -.343, .003, .003]
      ], '#ffadba', 'hair', false, 14, 3, 1);
      // Directional comb marks, tapered at both the temples and the tie.
      for (let i = 0; i < 5; i++) {
        const strand = Array.from({
          length: 13
        }, (_, j) => {
          const u = j / 12,
            a = PI + side * mix(1.48, .21, u),
            v = mix(.21 + .19 * i, .48 + .066 * i, u) + .05 * sin(PI * u);
          return [...cap(a, min(1, v), .001), .0001 + (.003 + i * .00041) * sin(u * PI)]
        });
        sweep(hair, strand, i % 2 ? '#d5718c' : '#ffccd1', 'hair', false, 5, 1, 2)
      }
    }
    const knot = group(hair, 'Low bun', .195, .363, -.474);
    knot.scale.setScalar(1.11);
    knot.rotation.z = -.10;
    knot.rotation.y = -.19;
    orb(knot, 0, 0, 0, .252, .234, .203, '#ea839b', 'hair', true, 22);
    const coil = (a, r = .195) => [sin(a) * r, cos(a) * r * .91, -.068 - .016 * cos(3 * a)];
    for (let i = 0; i < 7; i++) {
      const path = Array.from({
        length: 11
      }, (_, j) => {
        const u = j / 10,
          a = TAU * (i + u * 1.81) / 7;
        return [...coil(a, .214 - .166 * u), .013 + .068 * sin(PI * u), .025 + .076 * sin(PI * u), 1 - .12 * u]
      });
      sweep(knot, path, i % 2 ? '#ffabbc' : '#ffb6c4', 'hair', false, 12, 2)
    }
    orb(knot, 0, 0, -.18, .09, .072, .04, '#f09bb1', 'hair', false, 12);
    const loop = Array.from({
      length: 45
    }, (_, i) => {
      const a = TAU * i / 44;
      return [.246 * sin(a), .232 * cos(a), -.051 - .067 * sin(a), .012]
    });
    sweep(knot, loop, ruby, 'silk', true, 8, 1);
    // +X is the character's left. The ornament rotates with the head in all cameras.
    sweep(hair, [
      [.294, .395, -.439, .014],
      [.421, .429, -.37, .014],
      [.553, .483, -.185, .013]
    ], ruby, 'silk', false, 8, 3);
    const fl = plum(hair, .551, .478, -.193, .116, rose);
    fl.rotation.y = -.58;
    pack(hair);
    const pin = group(hair, 'Kanzashi swing', .537, .412, -.193);
    for (let i = 0; i < 2; i++) {
      const x = .057 * i,
        h = .171 - .012 * i;
      rod(pin, [x, 0, 0], [x, -h, 0], .0055, ruby, 'silk', false, 6);
      orb(pin, x, -h, 0, .014, .018, .014, gold, 'silk', false, 9);
      const cord = group(pin, 'Tassel', x, -h - .017, 0);
      shell(cord, [
        [-.101, .001],
        [-.097, .022],
        [-.073, .022],
        [-.016, .015],
        [0, .004]
      ], rose, 'silk', true, 10, 1);
    }
    pack(pin);
    return (t, wind, lean, hang, air) => {
      pin.rotation.z = -lean * .12 + .048 * sin(3.7 * t) * wind;
      pin.rotation.x = wind * .135 + .13 * air
    }
  }

  function obi(p) {
    // Wrapped obi, gold obijime and floral front clasp.
    shell(p, [
      [.039, .243, .184],
      [.051, .249, .191],
      [.18, .233, .18],
      [.253, .231, .177],
      [.263, .223, .169]
    ], ruby, 'silk', true, 36, 2, .825);
    shell(p, [
      [.061, .252, .194],
      [.145, .24, .187],
      [.240, .236, .182]
    ], rose, 'silk', false, 36, 2, .82);
    for (const h of [.132, .151]) shell(p, [
      [h - .008, .246, .195],
      [h, .249, .198],
      [h + .008, .246, .195]
    ], gold, 'silk', false, 36, 1, .828);
    for (const s of [-1, 1]) {
      const cord = group(p, 'Obijime', 0, .143, .199);
      for (const h of [-1, 1]) sweep(cord, [
        [0, 0, .014, .009],
        [s * .039, h * .041, .006, .011],
        [s * .075, h * .03, 0, .01],
        [s * .061, h * .006, .003, .011],
        [s * .024, h * .002, .009, .01],
        [0, 0, .014, .008]
      ], gold, 'silk', true, 9, 3);
      sweep(cord, [
        [0, 0, .012, .009],
        [s * .022, -.025, .024, .009],
        [s * .034, -.086, .028, .008]
      ], gold);
      orb(cord, s * .034, -.094, .028, .016, .016, .015, cream, 'silk', false, 9);
      const fringe = group(cord, 'Fringe', s * .034, -.098, .028);
      shell(fringe, [
        [-.127, .001],
        [-.12, .027],
        [-.102, .027],
        [-.018, .018],
        [0, .004]
      ], gold, 'silk', true, 10, 1)
    }
    orb(p, 0, .143, .226, .024, .021, .017, cream, 'silk', true, 10);
    orb(p, 0, .15, -.186, .159, .089, .088, ruby, 'silk', true, 18);
    const loop = group(p, 'Obi butterfly', 0, .153, -.206);
    loop.rotation.y = PI;
    loop.scale.set(1.08, 1.23, 1);
    for (const s of [-1, 1]) {
      const path = [
        [.008, .005, .057, .04, .032],
        [.074, .015, .078, .084, .05],
        [.174, .036, .081, .114, .052],
        [.239, .039, .062, .123, .037],
        [.268, .039, .045, .089, .024],
        [.277, .04, .038, .018, .008],
        [.273, .04, .032, 0, 0]
      ];
      node(loop, grid(20, 15, (u, v) => {
        const [x, y, z, h, d] = interp(path, v), a = u * TAU, t = sp(sin(a), .66), f = sp(cos(a), .69);
        const fold = pow(1 - abs(t), 2) * (1 - v) * .045;
        return [x * s, y + h * t, z + d * f - fold, blend(ruby, '#ff4255', clamp(.46 + .57 * f - .4 * fold / .045))]
      }, rose, true, s > 0), 'silk', true);
      for (let edge of [-1, 1]) sweep(loop, path.slice(0, 5).map(([x, y, z, h, d]) => [x * s, y + edge * h * .82, z + .77 * d, .005]), gold, 'silk', false, 7, 2);
    }
    softBox(loop, 0, .003, .112, .106, .145, .095, .038, rose, 'silk', true, 20);
    for (const x of [-.034, .034]) sweep(loop, [
      [x, .06, .147, .004],
      [x, 0, .165, .005],
      [x, -.06, .147, .004]
    ], gold, 'silk', false, 6, 2);
    const drop = group(p.parent, 'Obi ends', 0, .131, -.266);
    drop.rotation.y = PI;
    for (const s of [-1, 1]) node(drop, grid(14, 9, (u, v) => {
      const a = 2 * u - 1,
        h = s > 0 ? .22 : .251;
      return [s * (.033 + .132 * v) + (.047 + .033 * v) * a, -.008 - h * v + .05 * pow(v, 4) * (1 - abs(a)) + .02 * s * a * v, .042 + .11 * v - .061 * sin(PI * v) + .016 * cos(a * PI), abs(a) > .81 && abs(a) < .95 ? gold : blend(ruby, rose, .85 * v)]
    }, rose, false, true), 'silk');
    pack(drop);
    return drop
  }

  function robe(chest, ride) {
    const top = group(chest, 'Crossed collar'),
      base = group(chest.parent, 'Woven crane train');
    shell(top, [
      [.081, .222, .164],
      [.235, .211, .16],
      [.365, .235, .159],
      [.439, .234, .151],
      [.498, .165, .131],
      [.52, .091, .078]
    ], white, 'silk', true, 36, 2, .833);
    shell(top, [
      [.442, .103, .118],
      [.515, .109, .116],
      [.59, .087],
      [.61, .005]
    ], skin, 'skin', false, 20, 1);
    // Left panel laid over right panel, red lining and narrow pale gold edge.
    for (const s of [-1, 1]) {
      const path = [
        [.084, .518, .074],
        [.114, .476, .128],
        [.052, .394, .165],
        [-.015, .326, .166],
        [-.078, .263, .137],
        [-.097, .239, .095]
      ];
      const points = path.map(([x, y, z], i) => [s * x, y, z + .017 * (s > 0 && i > 1)]);
      const front = (dy, z, r, c) => sweep(top, points.map(([x, y, v], i) => [x + (i === 0 ? 0 : s * dy), y, v + z, r, .008]), c, 'silk', false, 10, 3);
      front(0, .002, .037, white);
      front(-.024, .01, .009, rose);
      front(.025, .009, .004, gold)
    }
    const tails = obi(top);
    pack(top);
    const rows = 18,
      cols = 48;
    // A common vertex order lets the seated panel unfold into the flight panel without a second visible skirt.
    function panel(seat) {
      const cut = seat ? [
        [-.485, .366, .193, .306],
        [-.32, .371, .239, .262],
        [-.189, .368, .333, .165],
        [-.068, .343, .376, .077],
        [.058, .281, .238, .024],
        [.149, .212, .16, 0]
      ] : [
        [ride ? -.491 : -.707, ride ? .325 : .305, ride ? .251 : .215, ride ? -.058 : 0],
        [-.397, .311, ride ? .237 : .212, ride ? -.031 : 0],
        [-.233, .301, .205, 0],
        [-.077, .272, .193, 0],
        [.044, .249, .18, 0],
        [.142, .213, .164, 0]
      ];
      return grid(cols, rows, (u, v) => {
        const [y, w, d, z] = interp(cut, v), a = (u - .5) * TAU, f = cos(a), k = 1 - v;
        const back = seat ? smooth((.25 - f) / .89) : 0,
          shift = seat ? back * pow(k, 1.5) : 0;
        const fold = (.009 * cos(a * 12 + .5 * k) + .003 * cos(17 * a)) * k;
        const x = sp(sin(a), seat ? .63 : .81) * (w + fold);
        const Z = z + sp(f, seat ? .66 : .834) * (d + fold) - .504 * shift;
        const Y = y + .378 * shift + .009 * k * cos(6 * a) - .013 * k * max(0, sin(a));
        return [x, Y, Z, tint(white, .966 + .034 * cos(12 * a + .5 * k))]
      }, white, true)
    }
    const g = panel(ride),
      outer = node(base, g, textile(false), true, 'Crane hem');
    let from, to;
    if (ride) {
      from = g.attributes.position.array.slice();
      const unfolded = panel(false);
      to = unfolded.attributes.position.array.slice();
      unfolded.dispose();
      g.attributes.position.setUsage(T.DynamicDrawUsage);
      outer.frustumCulled = false
    }
    // Rose lining caps the opening while the flight camera is low to the ground.
    const lining = node(base, grid(cols, 1, (u, v) => {
      const i = Math.round(u * cols) * 3,
        arr = g.attributes.position.array;
      return [arr[i] * v, v ? arr[i + 1] : (ride ? -.185 : -.694), v ? arr[i + 2] : (ride ? .095 : 0), ruby]
    }, ruby, true, false), 'silk');
    const edge = lining.geometry.attributes.position;
    let prior = 0;
    base.motion = (t, hang, drive, pose) => {
      tails.rotation.x = pose ? 0 : .07 + .22 * drive + .059 * sin(t * 5.1) * drive;
      tails.rotation.z = pose ? 0 : .039 * sin(t * 3.8) * drive;
      if (!ride || prior === hang) return;
      prior = hang;
      const dst = g.attributes.position;
      for (let i = 0; i < from.length; i++) dst.array[i] = mix(from[i], to[i], hang);
      dst.needsUpdate = true;
      g.computeVertexNormals();
      for (let i = 0; i <= cols; i++) {
        edge.setXYZ(i, 0, mix(-.185, -.45, hang), mix(.095, .015, hang));
        edge.setXYZ(cols + 1 + i, dst.getX(i), dst.getY(i), dst.getZ(i))
      }
      edge.needsUpdate = true;
      lining.geometry.computeVertexNormals()
    };
    return base
  }

  function sleeve(p, s, ride) {
    // In the sleeve frame +Y is the upper limb axis and +Z is projected gravity.
    // A wide hanging pocket with a separate red return at the cuff gives a furisode silhouette.
    function shape(u, v) {
      const a = TAU * (u - .5),
        side = sp(sin(a), .68),
        fall = sp(cos(a), .66);
      const open = smooth(v / .48),
        k = smooth(v / .097);
      const portion = pow((fall + 1) * .5, 1.12),
        h = ride ? .206 : .338;
      const x = side * (.034 + .061 * k + .012 * v + .012 * open * portion);
      const y = .966 * v + (ride ? .014 : .537) * open * portion;
      const z = (.034 + .068 * k) * fall + h * portion * open + .012 * sin(PI * v) * fall;
      return [x, y, z]
    }
    node(p, grid(28, 16, (u, v) => {
      const pt = shape(u, v);
      return [...pt, tint(white, .966 + .034 * cos(TAU * u * 4)), u, 1 - v]
    }, white, true), textile(true), true);
    node(p, grid(28, 2, (u, v) => {
      const [x, y, z] = shape(u, 1);
      return [x * v, mix(.926, y, v), z * v]
    }, ruby, true, true), 'silk');
    shell(p, [
      [.858, .066],
      [.984, .078],
      [1, .067]
    ], silk, 'silk', false, 16, 1);
  }
  const down = V(),
    inv = new T.Quaternion(),
    turn = new T.Quaternion();

  function drape(arm, chest, up) {
    down.set(0, -1, 0).applyQuaternion(inv.copy(chest.quaternion).invert()).applyQuaternion(inv.copy(arm.quaternion).invert());
    arm.quaternion.multiply(turn.setFromAxisAngle(up, atan2(down.x, down.z)))
  }

  function leg(upper, shin, shoe, s) {
    shell(upper, [
      [-.465, .035],
      [-.419, .078],
      [-.155, .09],
      [0, .077]
    ], '#734151', 'silk', false, 16, 2);
    shell(shin, [
      [-.286, .055],
      [-.235, .061],
      [-.13, .076],
      [0, .074],
      [.042, .034]
    ], '#fff6ed', 'silk', true, 16, 2);
    const foot = group(shoe, 'Tabi and zori', 0, -.248, 0);
    shell(foot, [
      [.004, .003, .005, .048],
      [.008, .087, .145, .048],
      [.033, .09, .146, .048],
      [.05, .084, .139, .048]
    ], '#78323b', 'silk', true, 20, 2, .71);
    shell(foot, [
      [.035, .091, .147, .048],
      [.047, .087, .144, .048]
    ], gold, 'silk', false, 20, 1, .71);
    shell(foot, [
      [.048, .078, .136, .046],
      [.097, .08, .131, .046],
      [.123, .066, .105, .029],
      [.158, .064, .074],
      [.271, .069, .063],
      [.275, .005, .005]
    ], '#fff8f3', 'silk', true, 20, 2, .82);
    for (const side of [-1, 1]) sweep(foot, [
      [side * .085, .052, .026, .014],
      [side * .077, .104, .071, .014],
      [side * .047, .124, .101, .014],
      [-.016 * s, .115, .148, .014],
      [-.016 * s, .081, .169, .014]
    ], rose, 'silk', true, 8, 2)
  }
  return {
    robe,
    sleeve,
    drape,
    leg,
    bun
  }
})();

;
