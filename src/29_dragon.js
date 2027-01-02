// src/dragon.js

// 叫龙 · 以用户的正、侧、背设定为轮廓坐标。模型长在真实路面，镜头间共用一套几何与动作。
// 贴图仅画能量脉络。头胸、角、前臂、手指、分趾脚均是实体曲面。
function mineralVeins(arm = false) {
  const w = arm ? 640 : 720,
    h = arm ? 256 : 830,
    canvas = makeCanvas(w, h),
    ctx = canvas.getContext('2d'),
    r = rng(arm ? 401 : 517);
  const pigment = ctx.createLinearGradient(0, 0, 0, h);
  pigment.addColorStop(0, '#08aacc');
  pigment.addColorStop(.32, '#96fcff');
  pigment.addColorStop(.68, '#3ae5ff');
  pigment.addColorStop(1, '#04a2d8');
  ctx.fillStyle = pigment;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  function curve(p) {
    ctx.fill(new Path2D(p))
  }

  function spike(x, y, X, Y, w) {
    const dx = X - x,
      dy = Y - y,
      L = Math.hypot(dx, dy),
      sx = dy * w / L,
      sy = -dx * w / L;
    ctx.beginPath();
    ctx.moveTo(x + sx, y + sy);
    ctx.quadraticCurveTo(x + .27 * dx, y + .34 * dy, X, Y);
    ctx.quadraticCurveTo(x + .33 * dx - sx * .28, y + .21 * dy - sy * .36, x - sx, y - sy);
    ctx.closePath();
    ctx.fill()
  }
  if (!arm) {
    ctx.translate(360, 0);
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.scale(s, 1);
      curve('M-1 238 Q17 251 45 242 C116 225 183 163 197 72 Q199 56 201 53 C211 101 182 184 147 209 Q118 236 85 246 L100 247 Q48 255 40 272 C55 289 76 302 87 328 Q111 363 132 377 Q149 409 164 410 L170 386 Q171 422 160 449 Q142 475 131 501 L104 565 Q115 505 116 463 L102 476 Q124 421 91 390 L78 377 L86 424 Q69 375 57 363 Q35 337 23 337 Q10 353 7 388 L4 458 L1 527 L-1 525Z');
      for (const q of [
          [7, 254, 3, 188, 8],
          [21, 254, 43, 201, 8],
          [32, 249, 61, 222, 6],
          [34, 262, 88, 270, 8],
          [49, 257, 79, 241, 5],
          [37, 278, 86, 291, 8],
          [31, 294, 85, 309, 7],
          [61, 315, 95, 325, 8],
          [73, 334, 128, 338, 8],
          [100, 374, 130, 343, 7],
          [126, 394, 139, 366, 7],
          [151, 418, 174, 384, 9],
          [149, 439, 186, 419, 8],
          [132, 478, 158, 452, 6],
          [126, 481, 122, 516, 8],
          [120, 437, 105, 465, 6],
          [108, 405, 90, 427, 10],
          [86, 375, 90, 425, 9],
          [61, 348, 69, 413, 7],
          [51, 332, 56, 393, 8],
          [30, 325, 49, 441, 9],
          [22, 331, 29, 405, 8],
          [13, 338, 24, 454, 6],
          [7, 311, 12, 420, 9],
          [32, 299, 49, 358, 9],
          [80, 239, 114, 241, 5]
        ]) spike(...q);
      ctx.restore()
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0)
  } else {
    // 首尾咬合的裂口，避免前臂转到背面时中断。
    ctx.beginPath();
    const band = x => 123 + 19 * cos(TAU * x / w + 1.03) - 11 * sin(2 * TAU * x / w) + 4 * cos(6 * TAU * x / w);
    for (let j = 0; j <= 40; j++) ctx.lineTo(j * 16, band(j * 16) - 39 + (j % 40 ? r() * 19 : 10));
    for (let j = 40; j >= 0; j--) ctx.lineTo(j * 16, band(j * 16) + 42 - (j % 40 ? r() * 17 : 9));
    ctx.closePath();
    ctx.fill();
    for (let n = 1; n < 32; n++) {
      const x = n * 20,
        y = band(x);
      spike(x, y - 20, x + r() * 21 - 7, y - 34 - r() * 47, 13 + r() * 7);
      spike(x + 3, y + 20, x - 15 * r(), y + 31 + r() * 44, 12 + r() * 7)
    }
  }
  ctx.globalCompositeOperation = 'source-atop';
  const s = arm ? 22 : 15;
  // 小晶面与白边共用同一随机格，静止不闪动。
  let row = Array.from({
    length: Math.ceil(w / s) + 2
  }, (_, i) => [(i - 1) * s, -s]);
  for (let j = 0; j <= h / s + 1; j++) {
    const more = row.map((v, i) => [s * (i - 1 + r() * .89), s * (j + r() * .9)]);
    for (let i = 0; i < row.length - 1; i++) {
      ctx.beginPath();
      ctx.moveTo(...row[i]);
      ctx.lineTo(...row[i + 1]);
      ctx.lineTo(...more[i + 1]);
      ctx.lineTo(...more[i]);
      ctx.closePath();
      ctx.fillStyle = r() < .5 ? 'rgba(25,137,235,' + (r() * .37) + ')' : 'rgba(234,255,255,' + (.09 + r() * .45) + ')';
      ctx.fill();
      ctx.lineWidth = .31 + r() * 1.3;
      ctx.strokeStyle = 'rgba(239,255,255,.83)';
      ctx.stroke();
      if (r() > .46) {
        ctx.beginPath();
        ctx.moveTo(...row[i]);
        ctx.lineTo(...more[i + 1]);
        ctx.lineWidth = .85;
        ctx.stroke()
      }
    }
    row = more
  }
  if (!arm) {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = '#000';
    ctx.translate(360, 0);
    for (const sign of [-1, 1]) {
      ctx.save();
      ctx.scale(sign, 1);
      curve('M7 268 Q12 248 28 271 L37 284 Q23 290 7 268 M3 278 Q13 292 7 295 L2 288Z M10 300 Q27 294 30 302 L25 315 L18 308 L15 321 L9 306Z M26 303 Q37 304 45 317 L36 315 L46 334 Q26 320 26 303Z');
      for (let [x, y, l, a] of [
          [53, 244, 10, -.5],
          [38, 260, 7, -.7],
          [23, 331, 14, -.44],
          [68, 356, 13, -.57],
          [91, 377, 23, -.64],
          [131, 415, 9, -.62],
          [117, 444, 14, .36],
          [148, 442, 7, .4],
          [120, 472, 9, .4],
          [77, 329, 11, -.64],
          [17, 233, 6, .37],
          [6, 341, 9, -.1]
        ]) {
        ctx.beginPath();
        ctx.ellipse(x, y, l * .31, l, a, 0, TAU);
        ctx.fill()
      }
      ctx.restore()
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0)
  }
  const map = canvasTexture(canvas);
  if (arm) map.wrapS = T.RepeatWrapping;
  return map
}

function crossingBeast() {
  const root = group(null, 'HornedKlaxosaur'),
    body = group(root, 'Spine'),
    hull = group(body, 'NavyShell');
  const arms = [],
    legs = [],
    field = {
      value: 0
    },
    navy = '#192137',
    low = '#242e46',
    coal = '#10192c',
    base = toon('silk');
  const line = toon('ink');
  const edge = new T.ShaderMaterial({
    name: 'ink',
    side: T.BackSide,
    uniforms: line.uniforms,
    vertexShader: line.vertexShader.replace('.00285-here.z*.00024,.0031,.010', '.0072-here.z*.00037,.006,.022'),
    fragmentShader: line.fragmentShader.replace('c=c*.31+vec3(.087,.035,.074)', 'c=vec3(.033,.061,.113)')
  });

  function satin(map, name) {
    let gl = base.fragmentShader,
      from = gl.indexOf('float lit='),
      to = gl.indexOf('#ifdef PAINT', from);
    const m = new T.ShaderMaterial({
      name,
      side: T.DoubleSide,
      uniforms: {
        ...base.uniforms,
        detail: {
          value: map
        },
        heat: field
      },
      vertexShader: base.vertexShader,
      fragmentShader: 'uniform float heat;uniform float time;uniform sampler2D detail;\n' + gl.slice(0, from) + `
      float key=smoothstep(-.19,.63,d);
      float rim=pow(1.-facing,3.);
      c*=mix(.726,1.12,key);
      c+=vec3(.035,.06,.103)*rim + vec3(.052,.19,.275)*rim*heat;
      vec4 marks=texture2D(detail,st);
      float pulse=.5+.5*sin(32.*st.y-time*8.+sin(st.x*26.+time));
      vec3 ice=marks.rgb*(.953+.085*pulse)+vec3(.103,.113,.093)*(pulse+.36)*heat;
      c=mix(c,ice,marks.a);
      ` + gl.slice(to).replace('occlusion(shadeV.xyz)*.57', 'occlusion(shadeV.xyz)*.57*(1.-marks.a)')
    });
    return m
  }
  const chest = satin(mineralVeins(false), 'IonCrystal'),
    band = satin(mineralVeins(true), 'PlasmaCuffs');
  const shellMat = satin(chest.uniforms.detail.value, 'Basalt');
  shellMat.fragmentShader = shellMat.fragmentShader.replace('vec4 marks=texture2D(detail,st);', 'vec4 marks=vec4(0.);');

  function outline(o) {
    const wire = o.children.find(x => x.name === 'ink');
    if (wire) wire.material = edge;
    return o
  }
  const mr = (arr, side) => arr.map(([x, ...rest]) => [x * side, ...rest]);
  const hullRows = [
    [.435, .044, .11, -.075],
    [.493, .634, .643, -.076],
    [.592, .808, .784, -.058],
    [.87, .903, .9, -.04],
    [1.23, .914, 1.057, -.02],
    [1.62, 1.004, 1.168, -.022],
    [2.13, 1.21, 1.233, -.079],
    [2.63, 1.453, 1.225, -.154],
    [3, 1.58, 1.168, -.166],
    [3.278, 1.494, 1.091, -.184],
    [3.563, 1.281, .956, -.19],
    [3.848, .943, .73, -.186],
    [4.037, .514, .442, -.186],
    [4.096, .208, .185, -.188],
    [4.105, .013, .012, -.184]
  ];
  const skin = (x, y, z, a) => [x, y, z, blend(low, navy, smooth((y - .42) / 2.14)), .5 + x * 160 / 720, (20 + y * 160) / 830];
  const bone = satin(chest.uniforms.detail.value, 'HornIce');
  // 去掉胸纹在背部和角根背后的投影。弯角正面占独立的一圈 UV。
  chest.fragmentShader = chest.fragmentShader.replace('float pulse=', 'marks.a*=1.-smoothstep(.699,.727,st.y)*smoothstep(.555,.614,abs(st.x-.5)+.5); float pulse=');
  const positionVariant = base.vertexShader.replace('varying vec3 worldPos;', 'varying vec3 worldPos; varying float localDepth;').replace('vec3 p=position,', 'localDepth=position.z;vec3 p=position,');
  chest.vertexShader = positionVariant;
  chest.fragmentShader = 'varying float localDepth;\n' + chest.fragmentShader.replace('float pulse=', 'marks.a*=smoothstep(.035,.29,localDepth); float pulse=');
  bone.fragmentShader = bone.fragmentShader.replace('float pulse=', 'marks.a*=1.-smoothstep(.499,.545,abs(st.x-.5)); float pulse=');
  outline(shell(hull, hullRows, navy, chest, true, 44, 3, .996, skin));
  for (const side of [-1, 1]) {
    // 外缘上扬，内弧朝内回钩。将晶纹投到前半角面，背侧仍是深蓝。
    const horn = outline(sweep(hull, mr([
      [.187, 3.36, .892, .077, .1],
      [.427, 3.493, .928, .189, .175],
      [.739, 3.607, .933, .266, .242],
      [1.069, 3.809, .896, .264, .229],
      [1.268, 4.067, .835, .206, .174],
      [1.336, 4.396, .793, .146, .136],
      [1.29, 4.671, .732, .089, .084],
      [1.173, 4.854, .693, .042, .053],
      [.967, 5.003, .68, .0005, .0005]
    ], side), navy, bone, true, 20, 4));
    const {
      position: pos,
      uv
    } = horn.geometry.attributes;
    for (let j = 0; j < pos.count; j++) uv.setXY(j, .5 + pos.getX(j) * 160 / 720, (20 + 160 * pos.getY(j)) / 830);
    const arm = group(body, 'LongArm', side * 1.302, 3.025, -.04),
      palm = group(arm, 'Palm', side * .388, -1.973, .264);
    const rows = [
      [-2.151, .308, .334, .272, .423],
      [-1.938, .443, .413, .241, .405],
      [-1.663, .433, .409, .205, .382],
      [-1.338, .42, .455, .125, .343],
      [-.981, .484, .505, .058, .29],
      [-.56, .506, .541, -.012, .207],
      [-.198, .493, .512, -.041, .09],
      [.109, .42, .455, -.076, -.002],
      [.334, .224, .299, -.092, -.089],
      [.391, .03, .065, -.106, -.125]
    ];
    for (let row of rows) row[4] *= side;
    outline(shell(arm, rows, navy, band, true, 22, 3, 1, (x, y, z, a) => [x, y, z, blend(low, navy, smooth((y + 2.08) / 1.87)), .5 + a * side / TAU, clamp(.5 + (y + 1.34 + .057 * sin(side * a)) * .944, .01, .99)]));
    outline(shell(palm, [
      [-.539, .122, .178, .1],
      [-.446, .396, .328, .1],
      [-.24, .435, .412, .081],
      [0, .437, .414, .012],
      [.168, .37, .351, -.026],
      [.266, .222, .243, -.036]
    ], low, shellMat, true, 22, 2, .88));
    const fingers = [];
    for (let j = -1; j <= 1; j++) {
      const finger = group(palm, 'Knuckle', side * (.275 * j + .027), -.323, .13),
        l = j === 0 ? .499 : j < 0 ? .45 : .384;
      outline(sweep(finger, mr([
        [.015, -.01, -.089, .164, .263],
        [.031, -l * .51, .035, .164, .248],
        [.009, -l * .826, .103, .144, .188],
        [-.009, -l, .128, .078, .11],
        [-.022, -l * 1.026, .14, .003, .002]
      ], side), low, shellMat, true, 12, 3, 0, .87));
      fingers.push(finger)
    }
    outline(sweep(palm, mr([
      [-.268, -.017, .059, .142, .164],
      [-.404, -.079, .185, .16, .181],
      [-.526, -.193, .275, .129, .146],
      [-.594, -.221, .386, .092, .107],
      [-.629, -.204, .422, .004, .004]
    ], side), low, shellMat, true, 12, 3));
    const leg = group(root, 'ShortLeg', side * .558, .687, 0);
    outline(shell(leg, [
      [-.681, .264, .398, .098],
      [-.662, .41, .511, .19],
      [-.555, .42, .546, .144],
      [-.346, .373, .445, .012],
      [-.104, .376, .508, -.04],
      [.142, .319, .515, -.071],
      [.467, .219, .298, -.036],
      [.611, .147, .077, -.012]
    ], low, shellMat, true, 20, 2, .848));
    for (let i = -1; i <= 1; i++) {
      const x = side * (i * .217);
      outline(shell(leg, [
        [-.685, .119, .156, .625, x],
        [-.659, .177, .23, .633 - .024 * abs(i), x],
        [-.591, .17, .241, .633 - .024 * abs(i), x],
        [-.52, .148, .233, .538, x],
        [-.432, .081, .148, .448, x]
      ], low, shellMat, true, 12, 2, .846))
    }
    pack(leg);
    for (const digit of fingers) palm.remove(digit);
    pack(palm);
    for (const digit of fingers) palm.add(digit);
    arms.push({
      s: side,
      arm,
      palm,
      fingers
    });
    legs.push({
      s: side,
      leg
    })
  }
  pack(hull);
  shadow(root, 0, .084, 5.035, 3.668, .485, .075);
  root.traverse(o => {
    if (o.isMesh && !o.material.transparent && o.name !== 'ink') o.layers.enable(1)
  });

  function pose(k, rush = 0, halt = 0, breath = 0, charge = 0, slam = 0, side = 1) {
    const step = sin(k),
      bounce = .5 - .5 * cos(k * 2),
      b = rush * step;
    field.value = clamp(charge + slam + .143 * rush);
    body.position.set(.035 * b, .078 * rush * bounce - .162 * halt + .033 * breath - .154 * charge - .085 * slam, .024 * rush - .077 * charge + .092 * slam);
    body.rotation.set(.057 * rush - .103 * charge + .184 * slam - .133 * halt, -.091 * b + side * (charge * .15 - slam * .289), -.053 * b + .114 * halt + .079 * charge * side);
    for (const a of arms) {
      const own = side === a.s ? 1 : 0;
      a.arm.rotation.set(a.s * .56 * b - .044 * breath - .095 * halt - .16 * charge - own * (charge * 1.79 + slam * 1.37),
        -a.s * (.076 * step * rush + own * .39 * slam), a.s * (.028 + .059 * rush + .267 * halt + charge * (.123 + own * .145) + .146 * slam));
      a.palm.rotation.x = .105 * breath + sin(k + .36) * a.s * .173 * rush + own * .337 * charge;
      for (let i = 0; i < a.fingers.length; i++) a.fingers[i].rotation.x = -.16 * charge - .097 * rush + .05 * sin(k + i) * rush
    }
    for (const {
        s,
        leg
      }
      of legs) {
      const lift = max(0, s * cos(k)),
        forward = -s * step;
      leg.rotation.x = -.13 * forward * rush;
      leg.position.y = .687 + .196 * lift * rush + max(0, -forward) * .09 * rush + max(0, forward) * .044 * rush;
      leg.position.z = .266 * forward * rush + .094 * s * slam;
      leg.rotation.z = -s * .08 * charge
    }
  }
  return {
    root,
    pose,
    body,
    arms,
    legs,
    hull
  }
}


;
