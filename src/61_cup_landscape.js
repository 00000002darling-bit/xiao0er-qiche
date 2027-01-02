// src/cup_landscape.js
// 初日杯 • 远岸。只在比赛内使用，显示空间绘色，避免给骑行/元旦剧情叠加后处理。
function cupSkyline(scene) {
  const sky = group(scene, '曙光与雪峰'),
    random = rng(10702);
  const dome = node(sky, grid(94, 24, (u, v) => {
    const a = TAU * u,
      b = (v - .21) * 1.997;
    return [364 * sin(a) * cos(b), 364 * sin(b), 364 * cos(a) * cos(b), '#ffffff', u, clamp(.13 + 1.22 * b)]
  }, '#fff', true), routeSky(drawSky()));
  dome.renderOrder = -12;
  // 等距山脊按固定方位构造。积雪顶峰、背光沟壑和朝阳的金边各用一套顶点色。
  for (let j = 0; j < 3; j++) {
    const N = 512,
      R = 307 - 39 * j,
      band = [];
    const pal = [
      ['#dbe6f1', '#749ac1', '#5b7bb5'],
      ['#bacfdc', '#6894b0', '#426491'],
      ['#9bcbcc', '#548fa2', '#315e83']
    ][j];
    const sun = [.48, 1, .2][j],
      shift = j * 4.872;
    for (let i = 0; i < N; i++) {
      const a = i / N * TAU,
        peak = Math.acos(clamp(cos(a - PI - .33), -1, 1));
      let k = .122 - j * .038 + .021 * cos(8 * a + shift) + .021 * sin(13 * a + shift) + .014 * sin(19 * a - shift) + .008 * cos(47 * a - 3 * shift) + .006 * random();
      if (j === 0) k = max(k, .296 - .44 * max(0, peak - .029) + .014 * sin(33 * a) + .004 * sin(97 * a));
      if (j === 1) k += .061 * pow(.5 + .5 * sin(7 * a), 10);
      if (j === 2) k += .039 * pow(.5 + .5 * sin(12 * a), 3);
      band.push(k)
    }
    const shape = grid(N, 8, (u, v) => {
      const i = Math.round(u * N) % N,
        a = u * TAU,
        top = band[i],
        s = 1 - v;
      const theta = a + s * (.025 * sin(21 * a + shift) + .052 * sin(9 * a + 1.8) + .012 * cos(75 * a));
      const y = top * (1 - .80 * s) - .23 * pow(s, 6);
      const grad = clamp(.5 + 12 * (band[(i + N - 2) % N] - band[(i + 1) % N]) + .063 * sin(104 * a) + .15 * cos(47 * a));
      let c = blend(pal[1], pal[2], grad);
      if (j === 0) {
        const snow = clamp((y - .167 - .018 * sin(69 * a) - .017 * cos(123 * a)) * 105);
        c = blend(c, blend('#fff6dc', '#b1c7eb', grad), snow)
      }
      if (j === 2 && top > .047 && v > .92) c = blend(c, '#236a70', .38);
      c = blend(c, pal[0], clamp(.92 * pow(s, .67) + .047 * random()));
      c = blend(c, '#ffc9a6', .09 * (1 - grad) * sun);
      return [R * sin(theta), R * y, R * cos(theta), c]
    }, '#fff', true);
    const mat = toon('unlit').clone();
    mat.defines = {
      NO_SUN: 1
    };
    mat.uniforms.dayTones = dayTones;
    mat.uniforms.mist = haze;
    mat.uniforms.fog.value = new T.Vector2(480, 680);
    const ridge = node(sky, shape, mat);
    ridge.renderOrder = -7 + j
  }
  return sky
}

function cupSea() {
  // 每个像素只做轻量波纹，远处用雾色和水平细纹收边，无额外反射相机。
  const m = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: {
      t: weather,
      mist: haze,
      dusk: dayTones
    },
    vertexShader: [
      'varying vec3 w; varying float d;',
      'void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;vec4 v=viewMatrix*p;d=-v.z;gl_Position=projectionMatrix*v;}'
    ].join('\n'),
    fragmentShader: [
      'varying vec3 w;varying float d;uniform float t;uniform vec3 mist,dusk;',
      'void main(){',
      'vec3 ray=normalize(w-cameraPosition);',
      'float f=1.-smoothstep(23.,94.,d);',
      'float s=sin(w.z*1.41+sin(w.x*.38+t*.79)*1.53+t*1.01);',
      'float b=sin(w.z*.76+w.x*.44-t*1.16);',
      'float h=cos(w.z*3.64+2.3*b+cos(.5*w.x+t*1.1))*.6+sin(w.z*6.3+s*2.+t*.61)*.4;',
      'float n=sin(.098*w.z+t*.3+cos(w.x*.153))+.48*sin(w.x*.087+t*.45);',
      'n*=.4+.6*f;float ripples=(.054*s+.042*b+.064*h)*f+.037*n;',
      'vec3 sea=mix(vec3(.075,.464,.676),vec3(.288,.787,.822),.46+.24*n)+ripples;',
      'float edge=pow(1.-clamp(-ray.y,0.,1.),5.);',
      'sea=mix(sea,vec3(.56,.801,.94),.41*edge);',
      'float streak=pow(max(0.,dot(normalize(ray.xz),normalize(vec2(-.14,-1.)))),34.);',
      'float flash=smoothstep(.975,1.16,h+.25*b+.22*s);',
      'sea+=vec3(.45,.41,.29)*flash*f+vec3(.49,.31,.117)*streak*(.38+.63*flash+.21*h)*(.6+.7*dusk.x);',
      'sea=mix(sea,vec3(.055,.20,.388),.7*dusk.y);',
      'gl_FragColor=vec4(mix(sea,mist,smoothstep(58.,213.,d)),1.);}'
    ].join('\n')
  });
  const plane = new T.Mesh(new T.PlaneGeometry(550, 550), m);
  plane.rotation.x = -PI / 2;
  return plane
}

function cupTarmac() {
  const tex = asphalt(),
    q = tex.image.getContext('2d'),
    r = rng(1451);
  q.fillStyle = 'rgba(28,43,73,.30)';
  q.fillRect(0, 0, 768, 1024);
  // 车轮压痕和路肩细砂。低端机只上传一块可平铺的沥青纹理。
  for (const i of [140, 188, 359, 409, 585, 637]) {
    const a = q.createLinearGradient(i - 28, 0, i + 28, 0);
    a.addColorStop(0, '#211c4600');
    a.addColorStop(.44, '#18172c10');
    a.addColorStop(1, '#211c4600');
    q.fillStyle = a;
    q.fillRect(i - 28, 0, 56, 1024)
  }
  for (let j = 0; j < 375; j++) {
    q.fillStyle = r() < .42 ? '#22173f18' : '#fff4cb1a';
    q.fillRect(r() * 768, r() * 1024, .4 + r() * 1.4, 3 + r() * 55)
  }
  const m = toon('asphalt', tex);
  m.fragmentShader = m.fragmentShader.replace('c=mix(c,a.rgb,a.a);',
    'c=mix(c,a.rgb,a.a);float side=abs(st.x-.5)*2.;float lineZ=st.y*15.;float forest=smoothstep(810.,972.,lineZ)*(1.-smoothstep(1325.,1380.,lineZ));float shafts=sin(1.1*worldPos.x+.47*worldPos.z)+.65*sin(.75*worldPos.x+.31*worldPos.z);c*=1.-(.08+.14*forest)*smoothstep(.48,1.31,shafts)*smoothstep(.19,.95,side)-.18*smoothstep(.87,1.,side);c+=vec3(.034,.023,.021)*(.8-.5*abs(st.x-.32));');
  return m
}

function cupCedar(make) {
  const r = rng(12252);
  return make('雪松', g => {
    rod(g, [0, -.42, 0], [0, 7.2, 0], .221, '#634954', 'silk', false, 6, .045);
    for (let j = 0; j < 5; j++) {
      const R = 1.66 - j * .231,
        Y = .74 + j * 1.19,
        H = j === 4 ? 2.18 : 2.72;
      const h = Array.from({
        length: 18
      }, () => r() * .11);
      node(g, grid(18, 6, (u, v) => {
        const i = Math.round(u * 18) % 18,
          a = TAU * u + .702 * j,
          lobe = .5 + .5 * cos(9 * TAU * u);
        const k = R * (1 - v) * (.93 + .137 * lobe + h[i]),
          down = (1 - v) * (.24 * lobe + h[i]);
        const c = v < .16 ? '#154960' : v < .33 ? '#32868b' : v < .49 ? '#95c8d8' : v < .66 ? '#f5fcff' : '#e0efff';
        return [k * sin(a), Y + H * v - down, k * cos(a), tint(c, .93 + .055 * sin(3 * a) + .05 * v)]
      }, '#fff', true), 'leaf')
    }
  })
}

function cupCrowd(make) {
  // 每排观众用一张手绘透明图集表现，保留立体看台、顶棚与栏杆，省去逐人球体绘制。
  return make('应援看台', g => {
    const W = 768,
      H = 112,
      c = makeCanvas(W, H),
      q = c.getContext('2d'),
      r = rng(2077);
    const dot = (x, y, w, h, color) => {
      q.beginPath();
      q.ellipse(x, y, w, h, 0, 0, TAU);
      q.fillStyle = color;
      q.fill()
    };
    const ink = '#44324b',
      milk = '#fff1d2',
      navy = '#303453',
      pink = '#f64461';
    for (let j = 0; j < 12; j++) {
      const x = 32 + j * 64,
        y = 51 + r() * 12,
        hair = pick(['#422c4b', '#765665', '#343a65', '#984846', '#bb7153'], r);
      const color = pick(['#fd6758', '#ffb536', '#f5ece1', '#579cf8', '#4bd8b7', '#f68bb8'], r);
      dot(x, y + 42, 22, 28, color);
      dot(x, y, 27, 27, hair);
      dot(x, y + 5, 22, 19, '#ffe0ba');
      for (const k of [-1, 1]) {
        dot(x + 9 * k, y + 5, 2.4, 4, ink);
        dot(x + 14 * k, y + 11, 3.4, 1.8, '#f98980');
        const up = (j + k + 13) % 4 < 2;
        q.beginPath();
        q.moveTo(x + k * 17, y + 38);
        q.lineTo(x + k * 27, y + (up ? -8 : 20));
        q.strokeStyle = color;
        q.lineCap = 'round';
        q.lineWidth = 9;
        q.stroke();
        dot(x + k * 27, y + (up ? -8 : 20), 5, 6, '#ffdbb2');
        if (up) {
          q.fillStyle = j % 3 === 2 ? '#64f8ff' : '#ffec76';
          q.fillRect(x + k * 27 - 2, y - 31, 5, 20)
        }
      }
      dot(x, y - 11, 22, 9, hair);
      dot(x - 11, y - 7, 9, 6, hair);
      if (j % 3) {
        dot(x, y - 18, 26, 14, color);
        q.fillStyle = milk;
        q.fillRect(x - 25, y - 16, 50, 4);
        if (j % 2) dot(x + 11, y - 33, 6, 7, milk)
      }
      dot(x, y + 13, 4, 3, '#f2736b')
    }
    const face = toon('unlit', canvasTexture(c));
    face.fragmentShader = face.fragmentShader.replace('c=mix(c,a.rgb,a.a);', 'if(a.a<.48)discard;c=a.rgb;');
    for (let i = 0; i < 4; i++) {
      const y = .43 + i * .57,
        z = -i * .88;
      box(g, 0, y - .25, z, 11.87, .57, .95, i % 2 ? '#546082' : navy);
      node(g, grid(1, 1, (u, v) => [(u - .5) * 11.55, y + v * 1.62, z + .08, '#ffffff', i % 2 ? u : 1 - u, v], milk), face)
    }
    for (const s of [-1, 1]) {
      box(g, 5.8 * s, 1.78, -2.1, .18, 5, .18, navy);
      box(g, 5.8 * s, 2.04, .58, .18, 4.24, .18, milk);
      rod(g, [5.79 * s, 3.9, .55], [5.79 * s, 3.12, -1.7], .084, '#e98c76', 'silk', false, 5)
    }
    box(g, 0, 4.21, -1.39, 12.34, .195, 5.6, pink).rotation.x = -.095;
    box(g, 0, 4.44, 1.37, 12.38, .29, .18, milk);
    for (let i = 0; i < 12; i++) box(g, -5.5 + i, 4.43, 1.49, .51, .29, .12, i % 2 ? pink : navy);
    box(g, 0, .42, .572, 11.89, .847, .18, navy);
    box(g, 0, .86, .589, 11.91, .11, .22, '#ffc456');
    for (let i = -5; i <= 5; i++) box(g, i, .432, .673, .54, .284, .05, i % 3 ? milk : pink).rotation.z = -.33
  })
}

// 海岸、雪岭、灯市共用一条真实连续中心线。固定景物预合批，动态件另挂在本地支架下。
function cupDecorate({
  world,
  kit,
  make,
  pos,
  batches,
  bridge
}) {
  const C = Cup27,
    P = C.point,
    r = rng(71952);
  const ink = '#292d52',
    milk = '#fff4ce',
    red = '#ed485c',
    honey = '#ffbd46',
    teal = '#42cdbf';
  const shade = kit(make('grounding', g => {
    const m = toon('unlit', blob);
    m.transparent = true;
    m.depthWrite = false;
    m.fragmentShader = m.fragmentShader.replace('c=mix(c,a.rgb,a.a);', 'c=vec3(.093,.07,.162);').replace('*(1.-f),0.,1.)),1.);', '*(1.-f),0.,1.)),.38*a.a*(1.-f));');
    node(g, grid(1, 1, (u, v) => [(u - .5) * 6, 0, (v - .5) * 4, '#fff', u, v], milk), m)
  }), 100, 83);
  const reef = kit(make('玄武礁', g => {
    for (let k = 0; k < 4; k++) {
      const x = (k - 1.5) * 2.26,
        z = sin(k * 3) * 1.72,
        a = 1.4 + r() * 1.48;
      const b = orb(g, x, -.15, z, a, k === 2 ? 2.64 : 1.26 + r(), 1.79, k % 2 ? '#4f647f' : '#69828c', 'silk', false, 6);
      b.rotation.z = (r() - .5) * 1.3;
      orb(g, x, .018, z, a + 1.5, .079, 2.49, '#b3f5e2', 'unlit', false, 8);
      if (k === 2) orb(g, x, 2.06, z, .942, .553, 1.01, '#a9c961', 'leaf', false, 7)
    }
  }));

  function sailboat(color) {
    return kit(make('风帆', g => {
      shell(g, [
        [-.65, .4, 1.21],
        [-.27, .96, 2.96],
        [.39, 1.1, 3.92],
        [.52, 1.07, 3.94],
        [.56, .085, .19]
      ], milk, 'silk', false, 12, 1, .67);
      for (const s of [-1, 1]) box(g, s * 1.033, .238, 0, .111, .19, 4.69, color);
      box(g, 0, 5, 0, .086, 10, .086, ink);
      patch(g, [
        [0, 9.62, .27],
        [.7, 1.26, .18],
        [-.25, 1.26, 3.63]
      ], milk, 'silk', false, 0);
      patch(g, [
        [0, 9.93, -.117],
        [.42, 1.14, -.15],
        [0, 1.11, -3.8]
      ], color, 'silk', false, 0);
      patch(g, [
        [.06, 10, 0],
        [.06, 9.44, 0],
        [.06, 9.7, 1.8]
      ], red, 'unlit', false, 0);
      rod(g, [0, 1.09, -3.79], [0, 1.14, 3.46], .068, ink, 'silk', false, 5);
      orb(g, 0, .052, 0, 1.35, .07, 4.55, '#d1fafa', 'unlit', false, 10)
    }))
  }
  const boatA = sailboat(red),
    boatB = sailboat('#438ae0');
  for (const [d, x, s] of [
      [78, 29, 1.2],
      [137, 54, 1.14],
      [228, 33, 1.62],
      [319, 37, 1.1],
      [420, 40, 1.51],
      [496, -32, 1.37],
      [538, 29, 1.26],
      [575, -30, 1.55],
      [617, -39, 1.16],
      [687, -28, 1.09],
      [750, -39, 1.31],
      [1467, 41, 1.35],
      [1521, -35, 1.85],
      [1568, 32, 1.42]
    ]) {
    (r() > .5 ? boatA : boatB)(d, x, -P(d).y - .71, s, .67 + r() * .91)
  }
  for (let d = 80; d <= 784; d += 16) {
    const side = d >= 602 ? -1 : 1;
    const x = side * (d >= 432 && d < 608 ? 33 + r() * 23 : 13 + r() * 7);
    reef(d, x, -P(d).y - .69, .62 + r() * .72, r() * 2);
    if (d % 64 === 0) reef(d, -43, -P(d).y - .69, 2.74, r())
  }
  for (let d = 1388; d < 1594; d += 21)
    for (const x of [-1, 1]) reef(d, x * (23 + r() * 22), -P(d).y - .67, 2.6 + r() * 2.38, r() * 4);
  // 把桥尽头的直边拆成几层带草皮的六角柱，根部留浅礁泡沫，给远处的坡地补出轮廓。
  const ledge = kit(make('海岬石柱', g => {
    const coarse = rng(2372);
    const ring = Array.from({
      length: 9
    }, (_, i) => 1 + .136 * sin(i * 7.94));
    const levels = [
      [-1.5, 5.74, '#2b5264'],
      [.44, 5.32, '#446175'],
      [3.12, 5.01, '#506380'],
      [4, 4.72, '#716f83'],
      [7.7, 4.64, '#677484'],
      [9.87, 4, '#8a8e92'],
      [10.18, 4.2, '#738869'],
      [10.46, 3.76, '#bad67e'],
      [10.57, .02, '#80ac76']
    ];
    const h = Array.from({
      length: 9
    }, () => coarse() - .45);
    node(g, grid(9, levels.length - 1, (u, v) => {
      const i = Math.round(9 * u) % 9,
        j = Math.round(v * (levels.length - 1)),
        [y, w, c] = levels[j],
        a = TAU * u + .04 * j;
      return [w * ring[i] * sin(a) + .19 * j, y + h[i] * .84, w * ring[i] * cos(a), blend(c, '#2d374c', .21 * (1 + cos(a - .57)))]
    }, ink, true), 'unlit');
    orb(g, 0, .04, 0, 6.44, .08, 6.52, '#9adfdd', 'unlit', false, 9);
    for (const s of [-1, 1]) {
      orb(g, 1 + s * 1.46, 10.6, .15 + s * .93, 1.83, 1.13, 1.69, s > 0 ? '#77aa5a' : '#57835b', 'leaf', false, 7)
    }
  }), 35);
  const cliffs = rng(620);
  for (const side of [-1, 1]) {
    for (let j = 0; j < 7; j++) {
      const x = side * (16 + 6.54 * j),
        d = 1598 - 1.9 * j - cliffs() * 7;
      const size = 1.34 + cliffs() * .74 + j * .152 + .33 * sin(j * 1.92 + side * .7);
      ledge(d, x, -P(d).y - .69, size, cliffs() * PI);
      const toe = d - 9 - size * 2.6 * cliffs();
      ledge(toe, x + side * 3, -P(toe).y - .69, (.35 + cliffs() * .28) * size, cliffs() * PI)
    }
  }
  for (let j = 0; j < 6; j++) {
    const d = 608 - j * .97;
    ledge(d, 11 + j * 7.49, -P(d).y - .71, .41 + .112 * j, cliffs() * TAU)
  }
  const tower = kit(make('桥墩', g => {
    for (const s of [-1, 1]) {
      box(g, 5.1 * s, -18.6, 0, 1.34, 37, 1.3, '#605574');
      box(g, 5.1 * s, -2.5, 0, 1.77, .84, 1.67, '#e95656');
      rod(g, [5 * s, -4.1, 0], [1.47 * s, -.61, 0], .48, '#71677c', 'silk', false, 6)
    }
    box(g, 0, -.733, 0, 14.16, 1.22, 1.62, '#a58d8d')
  }));
  const cables = kit(make('扶栏', g => {
    for (const s of [-1, 1]) {
      box(g, 7.04 * s, .776, 0, .173, 1.5, .179, '#47557a');
      box(g, 7.04 * s, 1.54, 0, .34, .19, .32, '#ffe48c', 'neon');
      for (let j = 0; j < 2; j++) box(g, 7.04 * s, .83 + .54 * j, -2.005, .107, j ? .138 : .05, 4.14, j ? red : milk);
      box(g, 7.02 * s, .194, 0, .177, .47, 3.92, '#344560')
    }
  }));
  for (let d = 432; d < 1600; d += 4)
    if (bridge(d)) {
      if (d % 24 === 0) tower(d, 0);
      cables(d, 0, 0, 1, 0, true)
    }
  const fence = kit(make('侧栏', g => {
    for (const h of [.42, 1]) box(g, 0, h, 0, .14, .14, 4.17, '#996453');
    box(g, 0, .59, 0, .24, 1.46, .24, '#834f47');
    box(g, 0, 1.28, 0, .264, .25, .267, '#fff2d2')
  }));
  const garden = kit(make('矢车菊与金盏花', g => {
    for (let i = 0; i < 52; i++) {
      const x = (r() - .5) * 1.75,
        z = 7.87 * (r() - .5),
        h = .16 + .39 * r(),
        s = .112 + r() * .19;
      const green = pick(['#89b64e', '#499768', '#b9d762', '#509e80'], r);
      patch(g, [
        [x - .14, -.10, z],
        [x - .15, h * .9, z + .23],
        [x + .14, .14, z],
        [x + .32, h + .047, z - .26],
        [x + .14, -.08, z]
      ], green, 'leaf');
      const c = pick([milk, '#fffefd', '#da9dcb', '#ffe373', '#ffbc36'], r);
      if (i % 3) {
        patch(g, [
          [x - s, h, z],
          [x, h + s, z + .046],
          [x + s, h, z],
          [x, h - s, z - .076]
        ], c, 'unlit');
        patch(g, [
          [x, h, z - s],
          [x - .069, h + s, z],
          [x, h, z + s],
          [x + .07, h - s, z]
        ], c, 'unlit')
      }
    }
  }), 82, 92);
  const rock = kit(make('雪堆', g => {
    for (let i = -1; i <= 1; i++) {
      const w = .82 + r() * .65;
      orb(g, .45 * i, .26, 1.84 * i, w, .58 * w, 1.22, '#8194ad', 'silk', false, 7);
      orb(g, .45 * i, .67, 1.84 * i, w * 1.1, .42 * w, 1.28, '#edf8ff', 'unlit', false, 7)
    }
  }));
  const pole = kit(make('雪道路标', g => {
    for (let i = 0; i < 5; i++) box(g, 0, .23 + i * .405, 0, .12, .42, .124, i % 2 ? '#fffaf0' : red);
    box(g, 0, 2.19, 0, .42, .28, .18, ink);
    box(g, 0, 2.19, .099, .33, .16, .05, '#ffe470', 'neon')
  }));
  const dry = (s, d) => !bridge(d) && !(s === 1 && d < 432 || s === -1 && d >= 608 && d < 784);
  for (let d = -40; d < 2128; d += 8) {
    const winter = d >= 960 && d < 1376;
    for (const s of [-1, 1]) {
      if (d < 80 || d >= 1924) shade(d, s * 10, .043, 1.77, -s * PI * .5, true);
      if (!dry(s, d) || d < 78 || d > 1920) continue;
      if (winter) {
        rock(d + 1.8, s * 9.4, -.18, .64 + r() * .82);
        if (!(d % 16)) pole(d, s * 7.74, -.11);
        shade(d, s * 11.17, .03, 1.62, 0, true)
      } else if (d < 1597) {
        garden(d, s * 8.57, -.093, .89, 0, true);
        shade(d, s * 11.49, .029, 1.16, 0, true);
        for (let m = 0; m < 2; m++) fence(d + m * 4, s * 9.89, -.11, 1, 0, true)
      }
    }
  }
  // 一条跨过两个山弯的缆索。两个车厢反向循环，在相同的垂度曲线上平滑行进。
  const lifts = [];
  for (const [d, tilt] of [
      [1091, 29],
      [1307, -24]
    ]) {
    const station = pos(group(world, '双向缆车'), d);
    const fixed = group(station),
      vans = [];
    const wy = x => 11.55 + 3.84 * (x / 33) ** 2 + .076 * x;
    for (const side of [-1, 1]) {
      const x = side * 33,
        z = side * tilt;
      for (const j of [-1, 1]) rod(fixed, [x + j * 2, -14, z], [x + j * .69, wy(x) + .56, z], .252, ink, 'silk', false, 6);
      box(fixed, x, wy(x) + .13, z, 1.7, .528, 7, ink);
      for (let j = 0; j < 16; j++) {
        const a = -33 + 4.125 * j,
          b = a + 4.125;
        rod(fixed, [a, wy(a), a * tilt / 33 + side * 2.91], [b, wy(b), b * tilt / 33 + side * 2.91], .052, ink, 'silk', false, 4)
      }
      const v = make('缆车厢', g => {
        box(g, 0, -.96, 0, .142, 1.86, .142, ink);
        softBox(g, 0, -3.05, 0, 2.8, 2.72, 2.24, .29, red, 'silk', false, 10);
        softBox(g, 0, -2.91, 0, 2.87, 1.26, 2.32, .2, '#284e72', 'silk', false, 10);
        for (const k of [-1, 1]) {
          box(g, 0, -2.92, k * 1.16, .12, 1.31, .112, milk);
          box(g, k * 1.426, -2.92, 0, .085, 1.31, .126, milk)
        }
        box(g, 0, -1.88, 0, 2.9, .173, 2.34, milk);
        box(g, 0, -3.76, 0, 2.8, .14, 2.26, honey, 'neon')
      });
      station.add(v);
      v.rotation.y = -Math.atan2(tilt, 33);
      vans.push({
        side,
        v
      })
    }
    pack(fixed);
    lifts.push({
      station,
      vans,
      wy,
      d,
      tilt
    })
  }

  // 灯火街沿坡道错落排列，檐、格栅和纸灯用真实侧面模型，店号在一张小型绘制材质里。
  function shop(face, hue, word, mark) {
    return kit(make(word, g => {
      const wood = '#613444',
        edge = '#25294b',
        cream = '#ffdeb0';
      box(g, 0, 2.49, 0, 9.47, 6.71, 5.84, face);
      box(g, 0, 6.11, 0, 9.2, 1.1, 5.64, '#813d3f');
      for (const k of [-1, 1]) {
        box(g, 0, 6.67, k * 1.63, 10.2, .23, 4.31, edge).rotation.x = .38 * k;
        box(g, 0, 6, k * 3.49, 10.15, .22, .22, hue);
        box(g, k * 4.71, 2.7, 2.93, .22, 6.16, .235, wood);
        for (const y of [1.46, 4.36]) {
          box(g, k * 4.75, y, 0, .17, 1.46, 4.7, edge);
          for (let j = -2; j < 3; j++) box(g, k * 4.85, y, j * .876, .046, 1.27, .74, j === 1 ? '#ee814e' : cream, 'neon');
          box(g, k * 4.88, y + .14, 0, .097, .069, 4.61, wood)
        }
      }
      for (const h of [.02, 3.2, 5.55]) box(g, 0, h, 2.94, 9.58, .204, .21, wood);
      box(g, 0, 1.37, 2.97, 8.56, 2.4, .17, '#371f33');
      for (let j = -3; j <= 3; j++) {
        const x = j * 1.15;
        box(g, x, 4.41, 2.97, 1.05, 1.54, .14, cream, 'neon');
        box(g, x, 4.41, 3.054, .064, 1.54, .11, wood);
        box(g, x, 1.34, 3.065, 1.02, 2.18, .12, j % 2 ? '#ffc06b' : '#ff9e4e', 'neon');
        box(g, x, .36, 3.14, 1.08, .49, .15, wood)
      }
      box(g, 0, 4.7, 3.079, 8.44, .089, .14, wood);
      box(g, 0, 2.98, 3.55, 10.13, .19, 2.08, edge).rotation.x = .24;
      for (let j = -4; j <= 4; j++) box(g, j, 2.5, 4.33, .954, .62, .085, j % 2 ? hue : cream);
      for (const s of [-1, 1]) {
        box(g, s * 4.02, 2.21, 4.79, .079, 1.26, .08, edge);
        orb(g, s * 4.02, 1.99, 4.79, .389, .55, .36, '#ff633a', 'neon', false, 8);
        box(g, s * 4.02, 1.43, 4.79, .321, .14, .31, edge)
      }
      box(g, 0, 4.37, 3.16, 4.43, 1.59, .21, wood);
      decal(g, 0, 4.37, 3.286, 4.3, 1.45, (q, w, h) => {
        q.fillStyle = mark;
        q.fillRect(0, 0, w, h);
        q.strokeStyle = cream;
        q.lineWidth = 6;
        q.strokeRect(7, 7, w - 14, h - 14);
        q.fillStyle = milk;
        q.font = '900 88px "Microsoft YaHei",sans-serif';
        q.textAlign = 'center';
        q.textBaseline = 'middle';
        q.fillText(word, w * .5, h * .53)
      }, 384, 128)
    }))
  }
  const food = [shop('#c8754e', '#e53f52', '年糕铺', '#99233b'), shop('#f7c594', '#249693', '初日茶', '#176962'), shop('#d08065', '#ea6e43', '金鱼屋', '#533658')];
  const spruce = kit(plantGeometry('linden', r, true));
  const verges = kit(make('参道植栽', g => {
    // 石砌花坛和灯火街的路缘，给临街侧墙和空档增加有方向的细节。
    box(g, 0, .19, 0, 1.41, .66, 3.18, '#66516a');
    box(g, 0, .56, 0, 1.52, .12, 3.29, '#f9d59f');
    for (let j = -1; j <= 1; j++) {
      orb(g, 0, .85, j * .86, .8, j ? .7 : 1.04, .88, j ? '#358274' : '#8db251', 'leaf', false, 7);
      for (const s of [-1, 1]) orb(g, s * .59, 1.13, .92 * j, .23, .21, .22, j ? '#ef5677' : '#ffdb7a', 'unlit', false, 6)
    }
  }), 58, 122);
  const walk = kit(make('石板小径', g => {
    box(g, 0, -.031, 0, 3.7, .185, 4.058, '#926e79');
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 2; j++) box(g, 1.192 * (i - 1), .076, j * 2 - 1, 1.156, .049, 1.959, (i + j) % 2 ? '#d69883' : '#c68779');
    box(g, 1.85, .137, 0, .146, .25, 4.05, '#ffdbad')
  }), 96, 141);
  for (let at = 1602; at < 1921; at += 4)
    for (const s of [-1, 1]) walk(at, s * 9.29, -.034, 1, s > 0 ? PI : 0, true);
  for (let at = 1611; at < 1920; at += 13)
    for (const s of [-1, 1]) verges(at, s * 9.79, .16, .89, 0, true);
  for (let j = 0; j < 8; j++)
    for (const s of [-1, 1]) spruce(1600 + cliffs() * 8, s * (18 + j * 4.01), .12, 1.4 + cliffs() * 1.64);
  const snowHome = kit(cottage('#974551', '#e7eff2', r, 0));
  for (let d = 1605; d < 1921; d += 13) {
    for (const s of [-1, 1]) {
      const j = (d - 1605) / 13;
      if (j % 5 !== 1) food[(j + 1 + (s + 1)) % 3](d, s * (13.47 + .83 * r()), -.19, .87 + r() * .12, -s * 1.45);
      else spruce(d, s * 12.2, -.16, 1.48);
      shade(d, s * 10.01, .123, 1.45, 0, true)
    }
  }
  for (let d = 963; d < 1376; d += 61) snowHome(d, (d % 2 ? 1 : -1) * 21, .72, 1.07 + r() * .24, (d % 2 ? -1 : 1) * 1.23);
  // 灯串不穿过腾空区，弧线最低点高于车手和追尾镜头。
  const tie = kit(make('新年灯廊', g => {
    const top = x => 6.8 + x * x * .026;
    for (const s of [-1, 1]) {
      box(g, 7.79 * s, 4.38, 0, .198, 9.09, .198, ink);
      box(g, 7.79 * s, 8.93, 0, .48, .19, .46, honey);
      box(g, 7.79 * s, 1.22, 0, .434, 2.46, .453, red)
    }
    for (let k = 0; k < 12; k++) {
      const x = (k - 6) * 1.3;
      rod(g, [x, top(x), 0], [x + 1.3, top(x + 1.3), 0], .039, ink, 'silk', false, 5);
      if (!k) continue;
      const y = top(x) - .43;
      orb(g, x, y, 0, .269, .379, .263, k % 2 ? red : '#ffc65a', 'neon', false, 7);
      for (const s of [-1, 1]) box(g, x, y + .362 * s, 0, .281, .092, .281, ink);
      box(g, x, y - .52, 0, .056, .23, .048, '#ffce64', 'neon')
    }
  }));
  for (const d of [1629, 1660, 1701, 1759, 1806, 1848, 1903]) tie(d, 0);
  const bloom = kit(make('暖光', g => {
    // 一层低透明度的柔光，只混合在灯笼周围。
    const m = toon('unlit', blob);
    m.transparent = true;
    m.depthWrite = false;
    m.blending = T.AdditiveBlending;
    m.fragmentShader = m.fragmentShader.replace('c=mix(c,a.rgb,a.a);', 'c=vec3(1.,.513,.14);')
      .replace('*(1.-f),0.,1.)),1.);', '*(1.-f),0.,1.)),.43*a.a*(1.-f));');
    node(g, grid(1, 1, (u, v) => [(u - .5) * 2.66, (v - .5) * 2.66, .402, '#fff', u, v], milk), m)
  }), 96);
  for (let d = 1600; d < 1923; d += 8)
    for (const side of [-1, 1]) {
      if (C.turn(d) * side < -.34 && d % 16 === 0) continue;
      bloom(d, side * 7.48, 3.16, 1, -side * .39)
    }
  // 镜头沿途的飞鸟与终点花火仅含顶点和透明小圆点，按指定路段开启。
  const flock = group(world, '海鸥');
  const birds = Array.from({
    length: 7
  }, (_, i) => {
    const base = group(flock),
      wings = [];
    for (const s of [-1, 1]) {
      const a = group(base);
      patch(a, [
        [0, 0, .13],
        [s * .714, .325, .13],
        [s * 1.223, .031, .32],
        [s * .66, .19, -.041],
        [0, 0, -.3]
      ], milk, 'unlit');
      wings.push(a)
    }
    return {
      base,
      wings,
      i
    }
  });
  const origin = P(2048, -6, 0),
    fire = group(world, '迎新花火');
  const flowers = [];
  for (let i = 0; i < 5; i++) {
    const n = 90,
      geo = new T.BufferGeometry(),
      xyz = new Float32Array(n * 3),
      rays = [];
    for (let j = 0; j < n; j++) {
      const k = (j + .5) / n,
        a = TAU * k * 3;
      rays.push([(2 + j % 3) * sin(a), (2 + j % 3) * cos(a), (r() - .5) * 4])
    }
    const posn = new T.BufferAttribute(xyz, 3);
    geo.setAttribute('position', posn);
    const hue = [0xffb44c, 0xff6385, 0x67fdff, 0xffe7a4, 0xff9272][i];
    const mat = new T.PointsMaterial({
      color: hue,
      size: .71,
      transparent: true,
      opacity: .7,
      depthWrite: false,
      map: blob
    });
    const f = new T.Points(geo, mat);
    f.frustumCulled = false;
    fire.add(f);
    f.position.set(origin.x - 37 + 22 * i, origin.y + 13 + (i % 2) * 6, origin.z - 12 - i * 3);
    flowers.push({
      f,
      mat,
      rays,
      posn,
      i
    })
  }
  return function tick(t, d, lobby) {
    for (const {
        station,
        wy,
        d: at,
        vans,
        tilt
      }
      of lifts) {
      station.visible = d > at - 172 && d < at + 42;
      if (station.visible)
        for (const {
            v,
            side
          }
          of vans) {
          const x = side * 31 * sin(.21 * t + at);
          v.position.set(x, wy(x), tilt * x / 33 + side * 2.91);
          v.rotation.z = .049 * cos(t * 1.42 + side)
        }
    }
    const roost = d < 280 ? 148 : d < 640 ? 559 : d < 810 ? 729 : 1542;
    flock.visible = !lobby && d > roost - 176 && d < roost + 33;
    if (flock.visible)
      for (const {
          base,
          wings,
          i
        }
        of birds) {
        const v = P(roost + 3.3 * i + 6 * sin(t * .32 + i * .23), 19 * sin(.37 * t) + 2.4 * i - 7, 9.15 + sin(t * .71 + i) * 1.4 + .23 * i);
        base.position.set(v.x, v.y, v.z);
        base.rotation.y = -v.a + .76;
        wings[0].rotation.z = .28 * sin(6 * t + i);
        wings[1].rotation.z = -wings[0].rotation.z
      }
    fire.visible = d > 1858;
    if (fire.visible)
      for (const {
          f,
          mat,
          rays,
          posn,
          i
        }
        of flowers) {
        const k = (t * .54 + .37 * i) % 1,
          scale = (1 - pow(1 - k, 3)) * 2.74;
        mat.opacity = .93 * smooth(k * 12) * smooth((1 - k) * 3.9);
        for (let j = 0; j < rays.length; j++) {
          const v = rays[j];
          posn.setXYZ(j, v[0] * scale, v[1] * scale - 4 * k * k, v[2] * scale)
        }
        posn.needsUpdate = true
      }
  }
}

;
