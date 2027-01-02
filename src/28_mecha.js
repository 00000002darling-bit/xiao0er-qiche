// src/mecha.js

// 鹤望兰。模型局部 +Z 朝前，1 单位 = 不含角和外展头冠的头高。
function makeStrelizia() {
  const root = group(null, 'Strelizia'),
    body = group(root, 'Airframe'),
    core = group(body, 'Thorax'),
    head = group(body, 'Neck', 0, 1.5, 0),
    helmet = group(head, 'PearlHelmet');
  const white = '#fff5f6',
    silver = '#e5d9e7',
    red = '#ef3649',
    dark = '#554052',
    lip = '#a52338',
    amber = '#ffa825',
    gold = '#ffda64',
    blue = '#213b85';
  const arms = [],
    legs = [],
    ribbons = [],
    eyes = [],
    wings = [];
  const plate = (p, pts, c, m = 'silk', line = false) => patch(p, pts, c, m, line, .005);
  const oval = (p, x, y, z, w, h, d, c, m = 'silk', edge = false) => orb(p, x, y, z, w, h, d, c, m, edge, 16);
  const limb = (p, rows, c = white, line = true, n = 16) => shell(p, rows, c, 'silk', line, n, 2);
  const line = (p, r, c = dark) => sweep(p, r, c, 'silk', false, 6, 2);
  // 头盔和脸。面甲下沿让眼白始终外露。
  limb(helmet, [
    [.037, .06, .07, -.022],
    [.11, .271, .33, -.015],
    [.28, .406, .418, -.052],
    [.49, .47, .503, -.08],
    [.72, .401, .47, -.081],
    [.925, .263, .308, -.058],
    [1, .019, .029, -.064]
  ], silver, true, 30);
  limb(helmet, [
    [.138, .068, .089, -.085],
    [.284, .375, .466, -.119],
    [.53, .473, .54, -.124],
    [.779, .411, .439, -.113],
    [.933, .253, .298, -.064],
    [1, .031, .04, -.05]
  ], white, true, 32);
  const eyelid = makeStreliziaMask(helmet);
  for (let side of [-1, 1]) {
    const s = side,
      mirror = (arr) => arr.map(([x, ...p]) => [x * s, ...p]);
    const panel = (p, arr, c, m) => plate(p, mirror(arr), c, m);
    const tube = (p, arr, c, m = 'silk', stroke = true, n = 12) => sweep(p, mirror(arr), c, m, stroke, n, 3, 0);
    const retina = group(head, 'RubyEye', s * .153, .241, .407);
    // 保留原来的眼睛变换节点和眼距，实际眼层只绘制到一体面甲上。
    group(retina, 'Eye');
    eyes.push(retina);
    // 层叠 V 形红白额甲，双侧金线
    panel(helmet, [
      [0, .217, .485],
      [0, .598, .47],
      [.282, .827, .398],
      [.565, .754, .26],
      [.446, .419, .22],
      [.235, .328, .368]
    ], lip);
    panel(helmet, [
      [.005, .245, .509],
      [0, .634, .48],
      [.274, .841, .41],
      [.565, .785, .263],
      [.432, .444, .264],
      [.376, .437, .33]
    ], red, 'paint');
    panel(helmet, [
      [0, .223, .533],
      [.002, .548, .516],
      [.278, .779, .432],
      [.495, .701, .342],
      [.384, .421, .322],
      [.239, .334, .411]
    ], amber);
    panel(helmet, [
      [0, .235, .542],
      [0, .533, .535],
      [.272, .749, .458],
      [.459, .682, .367],
      [.362, .421, .36],
      [.235, .339, .428]
    ], white);
    tube(helmet, [
      [0, .234, .545, .006],
      [.234, .34, .43, .006],
      [.363, .419, .361, .004],
      [.436, .444, .296, .004]
    ], dark, 'silk', false, 6);
    tube(helmet, [
      [.064, .554, .525, .005],
      [.28, .751, .465, .01],
      [.456, .69, .38, .005]
    ], '#fff8d6', 'unlit', false, 6);
    panel(helmet, [
      [.444, .444, .285],
      [.55, .781, .258],
      [.466, .714, -.019],
      [.409, .412, .045]
    ], '#b22343');
    panel(helmet, [
      [.303, .25, .151],
      [.485, .442, .241],
      [.465, .674, -.17],
      [.194, .447, -.63],
      [.306, .208, -.313]
    ], silver);
    panel(helmet, [
      [.01, .1, -.51],
      [.446, .54, -.353],
      [.251, .266, -.46],
      [0, .057, -.475]
    ], '#c5b8ce');
    tube(helmet, [
      [.008, .146, -.529, .004],
      [.166, .28, -.542, .006],
      [.33, .432, -.518, .003]
    ], '#fffbee', 'silk', false, 7);
    const crown = group(head, 'TwinCrest', s * .09, .744, .16);
    // 双弧头冠沿头尾方向分叉，内层深色，尖端红色
    const path = [
      [.005, 0, 0, .083, .052],
      [.1, .182, -.13, .137, .081],
      [.288, .42, -.361, .145, .093],
      [.503, .357, -.58, .126, .082],
      [.614, .122, -.707, .1, .066],
      [.63, -.176, -.818, .068, .052]
    ];
    for (let j = 0; j < 2; j++) {
      const contour = path.map(([x, y, z, w, h]) => [x - (j ? .02 : 0), y + (j ? -.039 : .015), z + (j ? -.045 : .023), w * .78, h]);
      sweep(crown, mirror(contour), j ? '#766071' : white, 'silk', !j, 14, 4, 0, .54)
    }
    sweep(crown, mirror([
      [.625, -.059, -.774, .079, .066],
      [.633, -.18, -.83, .071, .06],
      [.612, -.354, -.937, .051, .048],
      [.555, -.529, -1.026, .003, .003]
    ]), red, 'paint', true, 14, 3);
    pack(crown);
    wings.push(crown);
    for (let rear of [0, 1]) {
      const ribbon = group(head, rear ? 'GoldRibbonB' : 'GoldRibbonA', s * (rear ? .33 : .324), .42, rear ? -.181 : .274);
      let points = [
        [0, 0, 0, .036, .023],
        [.002, -.22, .024, .045, .017],
        [-.015, -.55, .074, .05, .014],
        [0, -.738, .126, .052, .016],
        [.044, -.818, .181, .063, .013],
        [.069, -.866, .191, .002, .002]
      ];
      if (rear) points = points.map(([x, y, z, w, d]) => [x - y * .32, y * .942, z + y * .47, w, d]);
      sweep(ribbon, mirror(points), amber, 'silk', true, 8, 3, 0, .39);
      sweep(ribbon, mirror(points.map(([x, y, z, w, d]) => [x + w * .54, y, z + d * .89, w * .19, d * .35])), gold, 'unlit', false, 6, 3);
      pack(ribbon);
      ribbons.push({
        ribbon,
        s,
        rear
      })
    }
  }
  const horn = group(head, 'CobaltHorn', 0, .499, .546);
  sweep(horn, [
    [0, -.051, .001, .006],
    [0, .072, 0, .084, .046],
    [0, .178, .04, .061, .042],
    [0, .741, .219, .032, .027],
    [0, 1.075, .337, .007, .005]
  ], blue, 'chrome', true, 8, 3);
  plate(horn, [
    [-.053, .117, .028],
    [0, .798, .265],
    [0, .156, .095]
  ], '#4768bd');
  line(horn, [
    [0, .121, .073, .007],
    [0, .65, .237, .005],
    [0, 1.027, .326, .001]
  ], '#87b5ff');
  pack(horn);
  pack(helmet);
  // 胸甲，短腰和金色领结
  limb(core, [
    [.796, .128, .111],
    [.913, .208, .154],
    [.998, .224, .188],
    [1.071, .173, .126],
    [1.19, .181, .171],
    [1.276, .256, .244, .016],
    [1.38, .232, .181, .006],
    [1.45, .127, .122],
    [1.52, .112, .091]
  ], white);
  limb(core, [
    [1.431, .124, .11],
    [1.512, .129, .113],
    [1.56, .099]
  ], dark);
  plate(core, [
    [0, 1.166, .207],
    [-.083, 1.256, .301],
    [0, 1.401, .253],
    [.083, 1.256, .301]
  ], red, 'paint', true);
  oval(core, 0, 1.398, .226, .051, .043, .032, red, 'paint', true);
  line(core, [
    [0, .908, .164, .016],
    [0, .986, .2, .021],
    [0, 1.076, .139, .021],
    [0, 1.154, .178, .018]
  ], red);
  pack(core);

  for (const s of [-1, 1]) {
    const shoulder = group(body, 'Petal', s * .299, 1.351, 0);
    limb(shoulder, [
      [-.287, .085, .045, -.006, s * .207],
      [-.242, .247, .184, 0, s * .212],
      [-.121, .328, .242, 0, s * .218],
      [.04, .246, .24, 0, s * .157],
      [.118, .172, .155, 0, s * .128],
      [.149, .019, .037, 0, s * .138]
    ], white, true, 22);
    limb(shoulder, [
      [.026, .265, .263, 0, s * .154],
      [.044, .263, .255, 0, s * .154],
      [.086, .23, .224, 0, s * .14],
      [.144, .143, .15, 0, s * .13],
      [.171, .004, .007, 0, s * .124]
    ], amber, true, 26);
    sweep(shoulder, [
      [s * .31, -.139, .124, .066, .107],
      [s * .429, -.21, .083, .073, .112],
      [s * .55, -.28, 0, .053, .093],
      [s * .594, -.364, -.014, .004, .01]
    ], red, 'paint', true, 12, 2, 0, .58);
    pack(shoulder);
    const arm = group(body, 'UpperArm', s * .396, 1.222, 0);
    limb(arm, [
      [-.34, .071],
      [-.301, .119],
      [-.124, .126],
      [0, .079]
    ], silver);
    oval(arm, 0, -.312, 0, .096, .096, .096, dark, 'silk', true);
    pack(arm);
    const elbow = group(arm, 'Elbow', 0, -.309, 0);
    limb(elbow, [
      [-.317, .067],
      [-.267, .104],
      [-.166, .117],
      [-.057, .098],
      [.024, .067]
    ], white);
    limb(elbow, [
      [-.335, .083],
      [-.306, .111],
      [-.247, .115],
      [-.223, .101]
    ], red);
    pack(elbow);
    const palm = group(elbow, 'Palm', 0, -.325, 0);
    oval(palm, 0, -.069, .01, .091, .113, .049, white, 'silk', true);
    sweep(palm, [
      [s * -.065, -.042, .006, .033],
      [s * -.098, -.081, .041, .031],
      [s * -.095, -.135, .078, .02]
    ], white, 'silk', true, 8, 2);
    const fingers = group(palm, 'Fingers', 0, -.124, .025);
    for (let j = 0; j < 4; j++) {
      const xx = (j - 1.5) * .042,
        yy = .139 - abs(j - 1.3) * .023;
      sweep(fingers, [
        [xx, .025, 0, .024],
        [xx * 1.14, -yy * .42, .004, .023],
        [xx * 1.23, -yy * .94, .023, .02],
        [xx * 1.27, -yy, .047, .009]
      ], white, 'silk', true, 8, 2);
    }
    pack(fingers);
    arms.push({
      s,
      shoulder,
      arm,
      elbow,
      palm,
      fingers
    });
    const hip = group(body, 'Hip', s * .235, .89, 0);
    limb(hip, [
      [-.453, .098, .105],
      [-.281, .174, .188],
      [-.118, .201, .197],
      [0, .154, .142]
    ], silver);
    limb(hip, [
      [-.264, .16, .182, 0, .065 * s],
      [-.203, .232, .245, 0, .039 * s],
      [-.104, .227, .209, 0, .042 * s],
      [.082, .111, .14, 0, .01 * s],
      [.116, .018, .026]
    ], white);
    for (let b of [-1, 1]) {
      let slot = softBox(hip, .03 * s, -.189, b * .215, .219, .098, .097, .029, red, 'paint', true, 14);
      slot.rotation.z = .52 * s;
      softBox(hip, .03 * s, -.205, b * .269, .15, .04, .01, .004, lip).rotation.z = .52 * s
    }
    oval(hip, 0, -.391, 0, .119, .121, .122, dark);
    pack(hip);
    const knee = group(hip, 'Knee', 0, -.391, 0);
    limb(knee, [
      [-.326, .086, .107],
      [-.184, .121, .142],
      [-.071, .145, .164],
      [.02, .101, .13]
    ], white);
    oval(knee, 0, .015, .112, .088, .089, .052, white, 'silk', true);
    pack(knee);
    const foot = group(knee, 'Ankle', 0, -.279, 0);
    limb(foot, [
      [-.165, .115, .202, .091],
      [-.116, .124, .222, .089],
      [.013, .112, .131, .012],
      [.072, .082, .099]
    ], white);
    softBox(foot, 0, -.176, .174, .24, .068, .314, .027, amber, 'silk', true);
    softBox(foot, 0, -.205, .179, .217, .036, .309, .014, dark);
    softBox(foot, 0, -.162, -.077, .107, .119, .089, .023, red, 'silk', true);
    pack(foot);
    legs.push({
      hip,
      knee,
      foot,
      s
    })
  }
  for (const q of arms) q.grip = group(q.palm, 'Grip', 0, -.127, .048);
  // 双手分别解算。先确定抓握点，再将上臂、前臂约束到向外屈曲的肘部。
  function hold(hands, contact) {
    const down = V(0, -1, 0),
      world = V(),
      joint = V(),
      target = V(),
      elbowV = V(),
      axis = V();
    const align = (g, delta, len) => {
      let n = delta.length();
      g.scale.y = n / len;
      g.quaternion.setFromUnitVectors(down, delta.normalize())
    };
    root.updateWorldMatrix(true, true);
    for (let j = 0; j < 2; j++) {
      const {
        s,
        arm,
        elbow,
        palm,
        grip,
        fingers
      } = arms[j];
      hands[j].getWorldPosition(world);
      body.worldToLocal(world);
      target.copy(world);
      if (contact < 1) {
        target.lerp(arm.position.clone().add(V(s * .32, -.351, .642)), 1 - contact)
      }
      // 用独立关节避免父级缩放引发剪切。
      if (elbow.parent !== body) {
        body.add(elbow);
        body.add(palm)
      }
      palm.rotation.set(-1.058, -s * .31, s * .098, 'XYZ');
      palm.position.copy(target).sub(axis.copy(grip.position).applyQuaternion(palm.quaternion));
      joint.copy(palm.position).sub(arm.position);
      let bend = Math.sqrt(max(.0031, .399 * .399 - joint.lengthSq() * .25));
      axis.set(s * .93, .073, -.25);
      axis.addScaledVector(joint, -axis.dot(joint) / max(.01, joint.lengthSq())).normalize();
      elbowV.copy(arm.position).addScaledVector(joint, .5).addScaledVector(axis, bend);
      elbow.position.copy(elbowV);
      align(arm, elbowV.sub(arm.position), .309);
      align(elbow, joint.copy(palm.position).sub(elbow.position), .325);
      fingers.rotation.x = -.05 - 1.39 * contact
    }
  }

  function pose(t, f, reach, bank, open, look, side = 1) {
    head.rotation.set(-.66 * f + look * .22, side * .24 * reach, -bank * .08);
    for (const [j, {
        arm,
        elbow,
        palm,
        fingers,
        shoulder,
        s
      }] of arms.entries()) {
      const pick = s === side ? reach : 0;
      arm.rotation.set(-.189 + f * .88 - pick * .81, 0, s * (.46 + open * .41 + pick * .698), 'ZXY');
      elbow.rotation.x = -.24 - .19 * open - .165 * pick;
      palm.rotation.set(-.129 + pick * .57, -s * (.38 + .45 * pick), s * .11);
      fingers.rotation.x = -.57 + .54 * open;
      shoulder.rotation.z = s * (open * .106 + bank * s * .047);
      const {
        hip,
        knee,
        foot
      } = legs[j];
      hip.rotation.x = -.04 + f * (.13 + .17 * s) + .08 * f * sin(t * 6 + s);
      hip.rotation.z = s * (.06 + .13 * f);
      knee.rotation.x = f * (.516 - .229 * s + .127 * sin(t * 5 + s));
      foot.rotation.x = f * .566;
      eyes[j].scale.y = 1 - .83 * clamp(look);
      if (j === 0) eyelid.value = 1 - eyes[j].scale.y;
      wings[j].rotation.x = -.048 * f + .042 * f * cos(t * 6 + s)
    }
    for (let {
        ribbon,
        s,
        rear
      }
      of ribbons) {
      ribbon.rotation.order = 'YXZ';
      ribbon.rotation.set(f * (rear ? .77 : .34) + .17 * f * sin(t * 6 + s), s * (-.29 * f) + .13 * bank, s * ((rear ? .31 : .21) * f + .073 * f * sin(t * 4.6 + s)), 'YXZ')
    }
  }
  pose(0, 0, 0, 0, 0, 0);
  return {
    root,
    body,
    head,
    helmet,
    arms,
    legs,
    crown: wings,
    horn,
    ribbons,
    hold,
    pose
  }
}



// 机甲专用白面甲。仅替代原有肤色表面、鼻嘴与分离眼片。
// 顶点仍走游戏同一套投影、灯光与雾，色值和 toon 一致，直接在显示空间分色。
function makeStreliziaMask(helmet) {
  const base = toon('silk'),
    eyeLid = {
      value: 0
    };
  const shader = base.fragmentShader,
    lo = shader.indexOf('float lit='),
    hi = shader.indexOf('#ifdef PAINT', lo);
  if (lo < 0 || hi < 0 || !base.uniforms.sunDepth) throw Error('鹤望兰面甲材质与当前渲染器不匹配');
  const mask = new T.ShaderMaterial({
    name: 'StreliziaMask',
    side: T.FrontSide,
    depthTest: true,
    depthWrite: true,
    transparent: false,
    vertexShader: base.vertexShader,
    uniforms: {
      ...base.uniforms,
      coverEye: eyeLid
    },
    extensions: {
      derivatives: true
    },
    fragmentShader: `uniform float coverEye;
   // 在面甲自己的 UV 中合成眼白、红虹膜、竖瞳及高光，只有一份深度。以负值表示图案内部。
   float paintEdge(float d,float aa){return 1.-smoothstep(-aa,aa,d);}
   float disc(vec2 p,vec2 radii,float aa){
     return paintEdge((length(p/radii)-1.)*min(radii.x,radii.y),aa);
   }
   vec3 ruby(vec2 p,vec3 shell,float aa){
     float x=abs(p.x), y=p.y;
     float f=clamp((x-.057)/.219,0.,1.);
     float top=.228+.125*f-.011*f*f;
     float lower=.205+.023*pow(1.-f,4.)+.137*pow(f,5.49);
     float line=mix(top,lower,coverEye);
     float span=max(.057-x,x-.276);
     float high=y-line,low=lower-y;
     float hole=max(max(high,low),span);
     vec2 q=vec2(x-.153,y-.276);
     vec3 enamel=vec3(254.,250.,255.)/255.;
     vec3 frame=vec3(41.,28.,43.)/255.;
     vec3 iris=mix(vec3(241.,82.,84.),vec3(181.,39.,56.),smoothstep(-.022,-.009,q.y))/255.;
     iris+=vec3(.044,.119,.091)*disc(q-vec2(0.,-.053),vec2(.019,.007),aa);
     vec3 paint=mix(enamel,vec3(.275,.106,.147),disc(q,vec2(.053,.0675),aa));
     paint=mix(paint,iris,disc(q,vec2(.0475,.0625),aa));
     paint=mix(paint,vec3(59.,28.,43.)/255.,disc(q-vec2(0.,-.001),vec2(.0143,.041),aa));
     paint*=mix(vec3(1.),vec3(.808,.759,.817),smoothstep(-.041,-.018,high));
     paint=mix(paint,vec3(1.),disc(q-vec2(-sign(p.x)*.027,-.021),vec2(.0058,.0058),aa));
     float rim=(.0016+.006*pow(f,4.))*(1.-coverEye)*smoothstep(.001,.022,top-lower);
     shell=mix(shell,vec3(.295,.181,.275),paintEdge(hole-rim,aa)*smoothstep(.060,.119,x));
     shell=mix(shell,paint,paintEdge(hole+rim,aa));
     float lidWidth=(.0034+.008*f)*smoothstep(.049,.102,x)*(1.-smoothstep(.267,.286,x));
     float lid=max(abs(high)-lidWidth,max(.055-x,x-.281+clamp(-high,0.,.008)));
     return mix(shell,frame,paintEdge(lid,aa));
   }
   ` + shader.slice(0, lo) + `
     vec2 xy=(st-vec2(.5,0.))*vec2(.66,.52);
     float ax=abs(xy.x);
     float aa=clamp(.51*max(fwidth(xy.x),fwidth(xy.y)),.00033,.014);
     vec3 shadowTint=vec3(180.,165.,202.)/255.,baseTint=vec3(239.,229.,244.)/255.,lightTint=vec3(255.,251.,255.)/255.;
     float wrap=.795*(1.-smoothstep(.23,.348,ax));
     c=mix(shadowTint,baseTint,mix(wrap,1.,smoothstep(-.47,-.055,d)));
     c=mix(c,lightTint,.81*smoothstep(.423,.659,d));
     // V 形眉甲下方一条浅阴影，中央仅靠连续曲面法线折光。没有高光或反射。
     float gap=.221+ax*.473-xy.y;
     c=mix(c,shadowTint,.69*(1.-smoothstep(.008,.033,gap)));
     c=ruby(xy,c,aa);
   ` + shader.slice(hi).replace('occlusion(shadeV.xyz)*.57', 'occlusion(shadeV.xyz)*.13')
  });
  // 单片曲面从左侧绕过中线到右侧，颌底向内翻至头盔里。横向共用中列顶点，面部没有镜像切口。
  const nx = 88,
    ny = 36;
  const geo = grid(nx, ny, (u, v) => {
    const x = (u - .5) * .66,
      ax = abs(x),
      soft = sqrt(x * x + .010 * .010) - .010,
      r = ax / .33;
    const bottom = .404 * soft + .011 * pow(r, 5) + .097 * pow(r, 16);
    const depth = y => {
      const bend = .153 - y;
      return .504 - .239 * soft - 1.025 * x * x - .173 * pow(r, 9) +
        .104 * bend - .282 * (bend + sqrt(bend * bend + .00022)) - .51 * max(0, y - .366)
    };
    const i = Math.round(v * ny),
      fold = depth(bottom + .011);
    let y, z;
    if (i < 8) {
      const k = i / 8;
      y = bottom + (.079 + .042 * r) * (1 - k);
      z = mix(.045, fold - .012, k)
    } else if (i <= 11) {
      const a = (i - 8) * PI / 6;
      y = bottom + .011 * (1 - cos(a));
      z = fold - .012 + .012 * sin(a)
    } else {
      y = mix(bottom + .011, .52, (i - 11) / (ny - 11));
      z = depth(y)
    }
    const texY = i < 11 ? (bottom + .011) * i / 11 : y;
    return [x, y, z, '#efe5f4', u, texY / .52]
  }, '#efe5f4');
  const n = geo.attributes.normal;
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx / 2; i++) {
      const a = j * (nx + 1) + i,
        b = j * (nx + 1) + nx - i;
      const avg = V(n.getX(a) - n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
      // 两颊连续插值，保留侧面轮廓的短折面，避免下颌出现横向明暗带。
      if (j >= 11) {
        const x = geo.attributes.position.getX(a);
        const guide = V(2.25 * x + .145 * x / sqrt(x * x + .00028), -.098, 1).normalize();
        const w = .73 * smooth((j - 10) / 2) * (1 - smooth((abs(x) - .182) / .118));
        avg.lerp(guide, w).normalize()
      }
      n.setXYZ(a, avg.x, avg.y, avg.z);
      n.setXYZ(b, -avg.x, avg.y, avg.z)
    }
  const panel = node(helmet, geo, mask, false, 'StreliziaMask');
  // 正视保留下颌轮廓。转到斜侧时，近侧内翻面上的描边沿视深方向平滑收细，避免在颊面出现第二条线。
  const ink = toon('ink');
  const hemLine = new T.ShaderMaterial({
    name: 'ink',
    side: T.BackSide,
    uniforms: ink.uniforms,
    vertexShader: ink.vertexShader.replace('here.xyz+=vn*clamp', 'here.xyz+=vn*(1.-smoothstep(.025,.085,position.x*normalize(modelViewMatrix[0].xyz).z))*clamp'),
    fragmentShader: ink.fragmentShader
  });
  node(panel, geo, hemLine, false, 'ink');
  // 封住原 V 额甲与眼窝之间的开口，沿既有前沿向内收；不改红金外框及独角。
  for (const side of [-1, 1]) {
    const edge = [
      [0, .234, .545],
      [.234, .34, .43],
      [.363, .419, .361],
      [.436, .444, .296]
    ];
    const bevel = [
      [0, .221, .536],
      [.234, .329, .423],
      [.363, .397, .352],
      [.436, .431, .288]
    ];
    const hem = [
      [0, .215, .512],
      [.234, .323, .397],
      [.363, .379, .327],
      [.436, .413, .267]
    ];
    const inner = [
      [0, .213, .44],
      [.234, .321, .28],
      [.363, .379, .19],
      [.436, .413, .174]
    ];
    node(helmet, grid(3, 3, (u, v) => {
      let j = Math.round(3 * v);
      let [x, y, z] = [edge, bevel, hem, inner][j][Math.round(3 * u)];
      return [x * side, y, z, ['#b4a5c8', '#aa9bb9', '#94839f', '#73627f'][j]]
    }, '#a99bb7', false, side > 0), 'unlit')
  }
  return eyeLid
}


;
