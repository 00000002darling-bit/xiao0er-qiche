// src/route.js
// 2027 元旦 • 从霞见市的放学街道，经海湾大桥，登上星见台。
// 全程保留原游戏相机。高程、切线与坡度对道路、模型和所有可碰撞实体共享。
function nyRouteRatio(d) {
  return (d - NYStory.origin) / NYStory.length
}

function nyPlace(d) {
  const u = nyRouteRatio(d);
  return u < .22 ? '霞见市' : u < .334 ? '灯町' : u < .391 ? '明霞桥' : u < .68 ? '松风岭' : u < .917 ? '星灯山道' : '星见台'
}

function nyZoneAt(k) {
  const t = nyRouteRatio((k + .5) * TILE);
  return t < .22 ? 'city' : t < .334 ? 'edge' : t < .391 ? 'bridge' : 'farm'
}
// 用五次 Hermite 曲线把每个弯心的位置、一阶和二阶导数一起拼接。
// 里程以 s.d 为准。进山之前沿用市区的弧线，最后 77 米保持直线进站。
function nyCityPath(u) {
  const a = .0189 * u + .12,
    b = .034 * u - .42,
    c = .0083 * u - .22,
    t = (u / NYStory.length - .35) / .13;
  const e = .32 + .68 * smooth(t),
    de = t > 0 && t < 1 ? .68 * 6 * t * (1 - t) / (.13 * NYStory.length) : 0;
  const axis = 21.5 * sin(a) + 3.28 * sin(b) + 8.8 * sin(c);
  return {
    x: e * axis,
    dx: de * axis + e * (.40635 * cos(a) + .11152 * cos(b) + .07304 * cos(c))
  }
}
let nyKnots = null;

function nyBends() {
  if (nyKnots) return nyKnots;
  const a = nyCityPath(780),
    dd = (nyCityPath(780.01).dx - nyCityPath(779.99).dx) / .02;
  const knots = [
    [780, a.x, dd],
    [891, -35, .0155],
    [1037, 43, -.0169],
    [1166, -28, .0167],
    [1309, 49, -.0161],
    [1447, -24, .0164],
    [1577, 42, -.0172],
    [1714, -36, .0169],
    [1844, 31, -.0157],
    [1950, 0, 0]
  ];
  nyKnots = [];
  for (let i = 0; i < knots.length - 1; i++) {
    const [s, x, h] = knots[i], [end, y, k] = knots[i + 1], l = end - s, delta = y - x;
    const b = i ? 0 : l * a.dx,
      c = .5 * h * l * l,
      g = .5 * k * l * l;
    nyKnots.push({
      s,
      end,
      x,
      l,
      b,
      c,
      d: 10 * delta - 6 * b - 3 * c + g,
      e: -15 * delta + 8 * b + 3 * c - 2 * g,
      f: 6 * delta - 3 * b - c + g
    })
  }
  return nyKnots
}

function nyHorizontal(u) {
  if (u < 780) return nyCityPath(u);
  if (u >= 1950) return {
    x: 0,
    dx: 0,
    bend: 0
  };
  const segments = nyBends();
  let i = 0;
  while (i < segments.length - 1 && u > segments[i].end) i++;
  const {
    s,
    x,
    l,
    b,
    c,
    d,
    e,
    f
  } = segments[i], t = clamp((u - s) / l);
  const dx = (b + t * (2 * c + t * (3 * d + t * (4 * e + t * 5 * f)))) / l;
  const dd = (2 * c + t * (6 * d + t * (12 * e + t * 20 * f))) / (l * l);
  return {
    x: x + t * (b + t * (c + t * (d + t * (e + t * f)))),
    dx,
    bend: dd / (1 + dx * dx)
  }
}
// 有符号转向强度。当前路面的切线角变化率，左负右正，角度与动作不使用不同的计时表。
function nyTurn(d) {
  if (!NYStory.active) return 0;
  const u = d - NYStory.origin;
  if (!(u > 780 && u < 1950)) return 0;
  return clamp(nyHorizontal(u).bend / .0175, -1, 1) * smooth((u - 780) / 16)
}

function nyRouteAxis(d) {
  const u = d - NYStory.origin,
    t = u / NYStory.length;
  const lift = smooth((t - .39) / .55),
    k = 1 - smooth((t - .912) / .079);
  const {
    x,
    dx
  } = nyHorizontal(u);

  function slope(v) {
    return v > 0 && v < 1 ? 6 * v * (1 - v) : 0
  }
  const k1 = -slope((t - .912) / .079) / (.079 * NYStory.length);
  const y = 78 * lift + .43 * sin(.019 * u) * k;
  const dy = 78 * slope((t - .39) / .55) / (.55 * NYStory.length) + .00817 * cos(.019 * u) * k + .43 * sin(.019 * u) * k1;
  const yaw = Math.atan(dx),
    co = cos(yaw),
    si = sin(yaw);
  return {
    x,
    y,
    yaw,
    co,
    si,
    slope: Math.atan(dy * co),
    q: -Infinity
  }
}
// 弯心内侧的远山不能沿 54 米法线不断外推。前 18 米严格贴合路肩，之后逐渐沿横轴延展，远端不折返。
function nyTerrainPoint(d, x, h) {
  const offset = abs(x) - 18;
  if (offset <= 0) return roadPoint(d, x, h);
  const width = offset - 13 * (1 - exp(-offset / 13));
  const rest = Math.sign(x) * width * smooth((d - NYStory.origin - 792) / 34);
  const p = roadPoint(d, x - rest, h);
  p.x += rest;
  return p
}

function nyBank(d, side, span) {
  const t = nyRouteRatio(d),
    entry = smooth((t - .385) / .038);
  const face = 1 - smooth((t - .827) / .092),
    terrace = smooth((t - .902) / .047);
  const lip = max(0, span - 6.7 - terrace * 4);
  if (side > 0) return -.045 - entry * lip * (.68 + .105 * sin(d * .037));
  return -.045 + entry * (face * (lip * (.32 + .19 * sin(d * .048)) + .44 * sin(d * .077) * smooth(lip / 3)) - (1 - face) * lip * .59)
}

function nyVerge(strip, paint, side, D) {
  const masonry = nyRouteRatio(D) > .938;
  // 每个红白路肩段端点都使用和柏油路相同的横截面，外侧亮色帮助判断转向。
  if (!masonry)
    for (let j = 0; j < 8; j++) {
      const d = D + 3 * j,
        bend = nyTurn(d + 1.5);
      if (abs(bend) < .287) continue;
      const outside = side * bend < 0;
      node(paint, grid(1, 6, (u, v) => {
        const p = roadPoint(d + v * 3, side * mix(5.015, 5.46, u), .025);
        return [p.x, p.y, p.z + D]
      }, j % 2 === 0 ? '#fff1cc' : outside ? '#f44537' : '#d05950'), 'neon')
    }
  const colors = masonry ? ['#a58174', '#b5927c'] : ['#65866f', '#32645d'];
  let from = 5.16;
  for (const to of [5.45, 6.65, 8.4, 11.8, 16, 21, 29, 39, 54]) {
    const lo = from;
    strip(paint, side * lo, side * to, (x, v) => nyBank(D + v * TILE, side, abs(x)),
      (u, v) => lo === 5.16 ? '#e9b79e' : lo === 5.45 ? '#ab9386' : blend(colors[0], colors[1], clamp(.3 + .24 * sin(1.2 * mix(lo, to, u) + D * .36 + v * 6) + u * .23)));
    from = to
  }
  if (masonry)
    for (let i = 0; i < 6; i++) {
      const P = roadPoint(D + 2 + i * 4, side * 8.65, -.025);
      box(paint, P.x, P.y, P.z + D, 4.08, .025, .094, '#d7b39a', 'unlit')
    }
}
// 只在首次进剧情时生成模板。后续重开依旧使用原版 atlas 的实例批次。
function nyFestivalKit(atlas) {
  if (atlas.map.has('nyLamp')) return;
  const cedar = '#673341',
    dark = '#45283b',
    leaf = '#c93739',
    gold = '#f6b84c';
  const put = (k, g) => atlas.add(k, pack(g));

  function lantern(p, x, h, b = 1) {
    const q = group(p, 'paper', x, h, 0);
    q.scale.setScalar(b);
    node(q, grid(12, 12, (u, v) => {
      const a = u * TAU,
        r = .29 * (.52 + .48 * pow(sin(v * PI), .7)) * (.97 + .03 * cos(v * PI * 12));
      const col = blend('#ff4c37', '#ffcf63', .63 * sin(v * PI) * (.86 + .14 * cos(a * 12)));
      return [r * sin(a), .72 * (v - .5), r * cos(a), col]
    }, leaf, true), 'neon');
    for (const y of [-.35, .35]) rod(q, [0, y - .041, 0], [0, y + .041, 0], .165, dark, 'unlit', false, 8);
    rod(q, [0, -.39, 0], [0, -.59, 0], .024, gold, 'neon', false, 5);
    orb(q, 0, -.588, 0, .041, .047, .041, '#ffbf53', 'neon', false, 6)
  }
  const g = group(null);
  box(g, 0, 1.91, 0, .118, 3.96, .118, cedar);
  box(g, 0, .3, 0, .31, .67, .3, dark);
  box(g, 0, .62, 0, .321, .04, .31, gold, 'neon');
  box(g, .368, 3.76, 0, 1.209, .124, .135, cedar);
  rod(g, [0, 3.14, 0], [.486, 3.74, 0], .044, cedar, 'unlit', false, 5);
  box(g, .72, 3.62, 0, .027, .26, .027, dark);
  orb(g, 0, 3.97, 0, .103, .111, .103, gold, 'neon', false, 8);
  lantern(g, .72, 3.054, 1.14);
  put('nyLamp', g);
  const gate = group(null);
  for (const side of [-1, 1]) {
    const x = 6.06 * side;
    box(gate, x, 3.39, 0, .34, 6.94, .363, leaf);
    box(gate, x, .495, 0, .56, 1.09, .54, dark);
    box(gate, x, 1, 0, .571, .104, .55, gold, 'neon');
    box(gate, x, 6.39, 0, .46, .411, .44, dark);
    for (let n = 0; n < 3; n++) {
      const a = side * (4.99 - n * 1.251);
      box(gate, a, 5.98, 0, .048, .55, .048, dark);
      lantern(gate, a, 5.48, .96);
    }
    rod(gate, [x, 4.91, 0], [x - side * 1.28, 6.21, 0], .108, leaf, 'silk', false, 6)
  }
  box(gate, 0, 6.199, 0, 14.8, .277, .425, leaf);
  box(gate, 0, 6.92, 0, 15.46, .222, .71, dark);
  box(gate, 0, 6.736, 0, 15.013, .085, .58, gold, 'neon');
  // 一块内嵌横匾，正对驶来的玩家。灯笼和横匾保持在道路净空以上。
  const canvas = makeCanvas(512, 160),
    ctx = canvas.getContext('2d');
  ctx.fillStyle = '#7e1d3b';
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = '#ffc97a';
  ctx.lineWidth = 7;
  ctx.strokeRect(7, 7, 498, 146);
  ctx.font = '900 92px "PingFang SC","Microsoft YaHei",sans-serif';
  ctx.fillStyle = '#fff2c6';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('星 见 台', 256, 81, 472);
  box(gate, 0, 6.31, .36, 3.32, 1.16, .309, cedar);
  node(gate, grid(1, 1, (u, v) => [(u - .5) * 3.25, 6.31 + (v - .5) * 1.06, .528], '#fff'), toon('signFace', canvasTexture(canvas)));
  put('nyGate', gate);
  const barrier = group(null);
  box(barrier, 0, .417, 0, .144, .946, .14, cedar);
  box(barrier, 0, .877, 0, .227, .132, .214, gold, 'neon');
  for (const h of [.298, .689]) box(barrier, 0, h, -1.51, .103, .117, 3.14, leaf);
  put('nyBarrier', barrier);
  for (const sign of [-1, 1]) {
    const turn = group(null, 'Hairpin reflectors');
    box(turn, 0, .797, 0, .11, 1.685, .115, '#49374b');
    box(turn, 0, .851, 0, .124, .155, .13, '#ffca64', 'neon');
    box(turn, 0, 1.718, 0, 1.685, 1.143, .116, '#293046', 'neon');
    box(turn, 0, 1.718, .072, 1.577, 1.036, .041, '#ffd368', 'neon');
    for (const x of [-.327, .327])
      for (const arm of [-1, 1]) {
        box(turn, x, 1.718 + .174 * arm, .122, .628, .204, .057, '#372941', 'neon').rotation.z = -sign * arm * .783
      }
    put(sign < 0 ? 'nyTurnLeft' : 'nyTurnRight', turn)
  }
}

function nyDressing(atlas, objs, place, D, k, r, zone) {
  nyFestivalKit(atlas);
  const u = nyRouteRatio(D),
    plaza = u > .938;
  if (zone === 'city' || zone === 'edge') {
    if (!isJunction(k))
      for (const side of [-1, 1])
        if (k % 3 === 0 || side === (k % 2 ? 1 : -1))
          place(objs, 'nyLamp', D + 11.96, side * 5.96, .031, .92, side > 0 ? PI : 0);
    return
  }
  if (zone === 'bridge') {
    for (const s of [-1, 1]) place(objs, 'nyLamp', D + 1.79, s * 6.04, 0, 1.01, s === 1 ? PI : 0);
    return
  }
  if (D <= NYStory.origin + NYStory.length - 38 && D + TILE > NYStory.origin + NYStory.length - 38) {
    place(objs, 'nyGate', NYStory.origin + NYStory.length - 38, 0, 0)
  }
  for (const side of [-1, 1]) {
    const cliff = side > 0 || u > .86;
    if (!plaza)
      for (const offset of [1.31, 12.98]) {
        const d = D + offset,
          bend = nyTurn(d);
        if (side * bend < -.46) {
          // 外弯侧的双箭头牌略转向驶来方向，最靠内的边缘仍在车道外。
          const yaw = .58 * (road(d).yaw - road(d - 17).yaw) - side * .196;
          place(objs, bend < 0 ? 'nyTurnLeft' : 'nyTurnRight', d, side * 6.29, -.041, 1, yaw)
        }
      }
    if (cliff)
      for (let n = 0; n < 8; n++) {
        const dist = D + 3 * n,
          x = side * (plaza ? 10.53 : 5.916),
          a = roadPoint(dist, x),
          b = roadPoint(dist + 3, x);
        const bar = place(objs, 'nyBarrier', dist, x, -.034, [1, 1, a.distanceTo(b) / 3]);
        bar.rot = -atan2(b.x - a.x, a.z - b.z);
        bar.slope = Math.atan((b.y - a.y) / max(.001, a.distanceTo(b)))
      }
    const lampX = plaza ? 8.94 : 6.51;
    const light = (key, at, x, scale = 1) => place(objs, key, D + at, side * x, -.041, scale, side === 1 ? PI : 0);
    if (u > .72 || k % 2 === 0 || side === -1) light('nyLamp', 4.53, lampX, 1.063);
    if (plaza) light('nyLamp', 16.53, lampX, 1.063);
    if (side < 0 && !plaza && k % 2 === 0) light('lamp', 17, 6.42, .96);
    const tree = (key, z, x, size) => {
      const p = place(objs, key, D + z, side * x, nyBank(D + z, side, x) - .12, size, r() * TAU);
      if (x > 18) {
        const tr = nyTerrainPoint(D + z, side * x, 0);
        p.x = tr.x;
        p.z = tr.z
      }
    };
    if (!cliff) {
      tree(k % 4 === 0 ? 'sakura' : 'maple', 9.594, 9.45, 1.186);
      tree('cedar', 19.4, 12.3, 1.195 + r() * .77);
      for (let j = 0; j < 5; j++) tree('cedar', j * 4.6 + .57, 18 + r() * 9, 1.31 + r() * .66);
      for (let j = 0; j < 3; j++) tree('bush', 4.3 + j * 7, 7.98, .76 + r() * .29)
    } else if (!plaza && k % 3 === 0) {
      tree('cedar', 14, 12.78, .82)
    } else if (plaza && k % 2 === 0) tree('sakura', 11.62, 9.51, 1.041);
    if (side === -1 || plaza) tree('flowers' + mod(k, 2), 11.11, plaza ? 7.46 : 5.982, .862)
  }
}
// 远处山腰下方的城市。三圈错落楼群共用一个顶点缓冲和材质。
// 立面窗格以楼层和朝向生成，夜间暖灯逐渐亮起，无外部贴图。
function nyValley(parent) {
  const group0 = group(parent, 'NY / Kasumi Bay');
  const pos = [],
    uv = [],
    shade = [],
    idx = [],
    r = rng(1012027);
  const face = (a, b, c, d, cols, rows, k, side, fade) => {
    const n = pos.length / 3;
    pos.push(...a, ...b, ...c, ...d);
    uv.push(0, 0, cols, 0, cols, rows, 0, rows);
    for (let q = 0; q < 4; q++) shade.push(k, side, fade);
    idx.push(n, n + 1, n + 2, n, n + 2, n + 3)
  };
  // 只铺设与进山视角相交的半圆，节省后方无用三角形。
  for (let layer = 0; layer < 3; layer++) {
    const R = [158, 129, 104][layer],
      count = [93, 89, 84][layer];
    for (let j = 0; j < count; j++) {
      const angle = (j / count - .5) * 4.0 + layer * .042;
      const x = R * sin(angle) + 4 * r(),
        z = -R * cos(angle) + 4 * r();
      const q = .6 + .4 * cos(angle * 11 + layer);
      const top = [11, 6, 0][layer] + q * 7 + r() ** 2 * 13,
        w = 2.4 + r() * 2.7;
      const floor = -45;
      const point = (i, h) => [x + (i === 0 || i === 3 ? -w : w), h, z + (i < 2 ? w : -w)];
      const k = r(),
        n = Math.floor(1.32 * w),
        m = Math.floor((top - floor) / 1.66);
      for (let i = 0; i < 4; i++) {
        let b = (i + 1) % 4;
        face(point(i, floor), point(b, floor), point(b, top), point(i, top), n, m, k, i % 2 ? .64 : .99, .2 * layer)
      }
      face(point(0, top), point(1, top), point(2, top), point(3, top), 0, 0, k, 1.31, .2 * layer)
    }
  }
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: {
      dayTones,
      mist: haze
    },
    vertexShader: `
    varying vec2 st; varying vec3 cut;
    attribute vec3 color;
    void main(){
      st=uv;cut=color;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader: `
    varying vec2 st; varying vec3 cut;
    uniform vec3 dayTones,mist;
    void main(){
      vec3 rose=mix(vec3(.38,.31,.46),vec3(.74,.46,.47),cut.x);
      vec3 wall=mix(rose,vec3(.055,.083,.239)+vec3(.093,.066,.11)*cut.x,dayTones.y)*cut.y;
      vec2 w=abs(fract(st)-.5);
      float square=(1.-smoothstep(.208,.39,w.x))*(1.-smoothstep(.14,.34,w.y));
      float n=fract(sin(dot(floor(st),vec2(23.319,27.25))+cut.x*87.)*1194.37);
      vec3 light=mix(vec3(.37,.75,1.),vec3(1.,.707,.3),step(.304,n));
      light=mix(light,vec3(1.,.937,.716),step(.78,n));
      vec3 city=mix(wall,light,square*smoothstep(.19,.46,n)*dayTones.z);
      gl_FragColor=vec4(mix(city,mist,.49-cut.z),1.);
    }`
  });
  const g = geom(pos, uv, shade, idx);
  node(group0, g, mat);
  // 山谷中广播塔的两层展望厅与轮廓灯，亮点作为夜色中稳定的方位参照。
  const tower = group(group0, 'Red beacon', 31, 0, -96);
  for (let i = 0; i < 4; i++) {
    const p = (h, r, j = i) => [r * sin(PI * .5 * j + .78), h, r * cos(PI * .5 * j + .78)];
    for (let j = 0; j < 5; j++) {
      const h = j * 4,
        q = 5 - j * .82,
        q2 = q - .82;
      rod(tower, p(h, q), p(h + 4, q2), .33, '#ff6450', 'neon', false, 4);
      rod(tower, p(h, q), p(h + 4, q2, i + 1), .118, '#ffb365', 'neon', false, 4);
      rod(tower, p(h, q), p(h, q, i + 1), .086, '#fc8252', 'neon', false, 4)
    }
  }
  for (let i = 0; i < 6; i++) {
    rod(tower, [0, 20 + i * 3, 0], [0, 23 + i * 3, 0], 1.18 - i * .186, i % 2 ? '#ffe5ae' : '#f95141', 'neon', false, 6, 1.01 - i * .186)
  }
  for (const h of [20, 28]) rod(tower, [0, h, 0], [0, h + 1.2, 0], h === 20 ? 2.67 : 1.81, '#ffde89', 'neon', false, 8);
  orb(tower, 0, 38.3, 0, .45, .54, .45, '#ff5644', 'neon', false, 7);
  pack(tower);
  const farGlow = toon('neon').clone();
  farGlow.defines = {
    NO_SUN: 1
  };
  farGlow.uniforms.fog.value.set(175, 345);
  farGlow.uniforms.dayTones = dayTones;
  farGlow.uniforms.mist = haze;
  for (const child of tower.children) child.material = farGlow;
  return group0
}

function makeNYRoute(view) {
  const sky = view.world.sky,
    dome = sky.children[0],
    mountains = sky.children.slice(1);
  let bay = null,
    was = false,
    hanabi = null;
  const motion = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;

  function clear() {
    if (!was) return;
    for (const mesh of mountains) mesh.position.y = 0;
    if (bay) bay.visible = false;
    dome.material.uniforms.nyTime.value = -1;
    was = false
  }

  function update(s, dt) {
    const opening = !NYStory.active && s.mode === 'menu';
    if (hanabi) hanabi.visible = false;
    if (!NYStory.active) {
      clear();
      if (opening && !motion?.matches) {
        if (!hanabi) hanabi = view.world.nyFX = nyMenuHanabi(view.scene);
        const u = hanabi.material.uniforms;
        hanabi.visible = true;
        u.clock.value = s.t;
        u.screenRatio.value = view.camera.aspect;
        const canvas = view.renderer?.domElement;
        u.pixelSpan.value = canvas ? min(canvas.width, canvas.height) : min(innerWidth, innerHeight)
      }
      return
    }
    const t = clamp(NYStory.progress),
      ascent = smooth((t - .31) / .54);
    was = true;
    dome.material.uniforms.nyTime.value = t;
    for (let i = 0; i < mountains.length; i++) mountains[i].position.y = -[18, 16, 17, 16][i] * ascent - 7;
    if (!bay && t > .255) bay = nyValley(view.scene);
    if (bay) {
      bay.visible = t > .303;
      const c = view.camera.position;
      bay.position.set(c.x * .69, c.y - 73 + 55 * ascent - 3 * smooth((t - .835) / .15), c.z);
      // 登顶后逐渐显出终点正前方的灯火。
      bay.rotation.y = .083 * sin(t * 5);
      bay.updateMatrixWorld()
    }
    sky.updateMatrixWorld()
  }

  function dispose() {
    clear();
    if (hanabi) {
      hanabi.removeFromParent();
      hanabi.geometry.dispose();
      hanabi.material.dispose();
      hanabi = view.world.nyFX = null
    }
    if (!bay) return;
    bay.removeFromParent();
    bay.traverse(m => {
      if (m.isMesh) {
        m.geometry.dispose();
        m.material.dispose()
      }
    });
    bay = null
  }
  return {
    update,
    dispose
  }
}
// 终点最后一个路段改成木质展望平台。前方 14 米处留安全护栏。
// 最后 12 米道路上不会再有中线、灯杆或其他穿过车道的物体。
function nyEndTile(D) {
  const d = NYStory.origin + NYStory.length;
  return Math.floor(d / TILE) * TILE
}

function nyDeck(tile, D) {
  const stop = NYStory.origin + NYStory.length,
    span = stop + 14 - D;
  const deck = group(tile, 'NY / Observation deck');
  const xy = road(D);
  box(deck, xy.x, xy.y - .487, -span * .5, 21.6, .974, span, '#754858', 'unlit');
  const count = Math.ceil(span / .61);
  for (let j = 0; j < count; j++) {
    const y = (j + .5) * span / count;
    box(deck, 0, xy.y + .001, -y, 21.55, .006, span / count - .04, j % 4 === 0 ? '#c28468' : j % 2 ? '#c79074' : '#cc967b', 'unlit')
  }
  for (const sign of [-1, 1]) {
    const x = 10.53 * sign;
    for (const y of [.29, .688]) box(deck, x, xy.y + y, -span * .5, .105, .124, span, '#cf5847');
    for (let z = 0; z < span; z += 3) {
      box(deck, x, xy.y + .456, -z, .149, .912, .151, '#6e3546');
      box(deck, x, xy.y + .956, -z, .202, .086, .202, '#ffc553', 'neon')
    }
  }
  for (const y of [.29, .688]) box(deck, 0, xy.y + y, -span, 21.06, .124, .098, '#cf5847');
  for (let j = -4; j <= 4; j++) {
    const x = 10.53 * j * .25;
    box(deck, x, xy.y + .456, -span, .149, .912, .151, '#6e3546');
    box(deck, x, xy.y + .956, -span, .202, .086, .202, '#ffc553', 'neon')
  }
  pack(deck)
}

// 片头花火。三簇独立种子共享一个静态粒子缓冲，花火落在远景层。
// 屏幕坐标只控制构图，深度仍由实际相机投影，前景的角色、树木会自然遮住花火。
function nyMenuHanabi(scene) {
  const geometry = new T.BufferGeometry(),
    pos = [],
    tint = [],
    seed = [],
    rand = rng(270101);
  const palettes = [
    [
      [1, .48, .24],
      [1, .91, .49],
      [1, .32, .53]
    ],
    [
      [.33, .82, 1],
      [.59, .41, 1],
      [.81, 1, .98]
    ],
    [
      [1, .31, .41],
      [1, .67, .62],
      [1, .91, .48]
    ]
  ];
  for (let id = 0; id < 3; id++) {
    const pal = palettes[id];
    for (let band = 0; band < 3; band++) {
      const count = [47, 34, 20][band];
      for (let j = 0; j < count; j++) {
        const angle = (j + .21 * rand()) * TAU / count + id * .16;
        const speed = [1, .73, .39][band] * (.92 + .14 * rand()),
          phase = rand();
        const c = pal[(band + (j % 6 === 0 ? 1 : 0)) % 3];
        for (let q = 0; q < 7; q++) {
          pos.push(cos(angle) * speed, sin(angle) * speed, q / 7);
          tint.push(...c);
          seed.push(id, phase, band === 0 ? 0 : band === 1 ? -.130 : -.269)
        }
      }
    }
    // 火种升起、星屑尾迹、开花瞬间的散射光。
    for (let j = 0; j < 36; j++) {
      pos.push(0, 0, j / 36);
      tint.push(1, .73, .37);
      seed.push(id, rand(), 1)
    }
    pos.push(0, 0, 0);
    tint.push(...pal[1]);
    seed.push(id, 0, 2)
  }
  for (const [key, a] of [
      ['position', pos],
      ['ember', tint],
      ['seed', seed]
    ])
    geometry.setAttribute(key, new T.Float32BufferAttribute(a, 3));
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthTest: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      clock: {
        value: 0
      },
      screenRatio: {
        value: 1
      },
      pixelSpan: {
        value: 640
      }
    },
    vertexShader: `
   attribute vec3 ember,seed; uniform float clock,screenRatio,pixelSpan;
   varying vec4 dye;
   void main(){
     float k=seed.x,speed=1.+.019*k;
     float u=mod((clock+1.14)*speed+5.81-1.893*k,5.81)-.805;
     float sec=u-.212*position.z+min(seed.z,0.);
     bool wide=screenRatio>1.;
     vec2 center;
     if(wide){
       center=k<.5?vec2(.501,.155):k<1.5?vec2(.806,.168):vec2(.919,.318);
       if(screenRatio<1.34){center.x+=k<.5?-.025:.02;}
     }else center=k<.5?vec2(.178,.295):k<1.5?vec2(.827,.337):vec2(.872,.242);
     float radius=(k<.5?.136:k<1.5?.153:.104)*(wide?1.:.87);
     float age=max(0.,sec);
     float scale=1.-exp(-3.55*age);
     vec2 p=radius*position.xy*scale;
     p.y+=radius*.193*age*age;
     p.x+=.011*age;
     vec3 hue=mix(vec3(1.,.955,.82),ember,smoothstep(.034,.454,age));
     float alpha=step(0.,sec)*(1.-smoothstep(.63+seed.y*.56,1.92+seed.y*.28,age));
     alpha*=exp(-2.36*position.z)*(.82+.18*cos(age*21.+seed.y*35.));
     // 内瓣延时绽开，复用原先的一次提交和粒子数。
     float size=.0115-.0058*position.z-.006*min(0.,seed.z);
     if(seed.z<0.)hue=mix(hue,vec3(1.,.77,.46),.21);
     if(seed.z>.5&&seed.z<1.5){
       float q=clamp(-u+position.z*.235,0.,1.);
       p=vec2(-.051*q+.004*sin(q*10.),.48*q*q+.052*q);
       alpha=(1.-smoothstep(-.025,.075,sec))*(1.-smoothstep(.52,.806,q))*(1.-position.z);
       hue=ember;size=.015-.009*position.z;
     }else if(seed.z>1.5){
       alpha=.36*step(0.,u)*(1.-smoothstep(0.,.526,u));
       size=.089+.124*scale;
     }
     vec2 uv=center+p*vec2(min(1.,1./screenRatio),min(screenRatio,1.));
     // 竖屏标题居上、菜单居下，横屏标题在左。保留左右上角的系统按键区域。
     if(wide)alpha*=smoothstep(.414,.466,uv.x)*(1.-smoothstep(.421,.51,uv.y));
     else alpha*=smoothstep(.192,.25,uv.y)*(1.-smoothstep(.452,.5,uv.y));
     if(uv.x>.882)alpha*=smoothstep(.106,.154,uv.y);
     vec4 clip=projectionMatrix*vec4(0.,0.,-73.+6.*k,1.);
     clip.xy=(vec2(uv.x,1.-uv.y)*2.-1.)*clip.w;
     gl_Position=alpha<.001?vec4(2.,2.,2.,1.):clip;
     gl_PointSize=clamp(size*pixelSpan,2.,119.);
     dye=vec4(hue,alpha);
   }`,
    fragmentShader: `
   varying vec4 dye;
   void main(){
     vec2 q=gl_PointCoord*2.-1.;
     float dist=dot(q,q);
     float a=exp(-5.*dist)*.47+exp(-27.*dist)*.74;
     gl_FragColor=vec4(dye.rgb,dye.a*a);
   }`
  });
  const o = new T.Points(geometry, mat);
  o.name = 'NY / Opening fireworks';
  o.frustumCulled = false;
  o.renderOrder = -2;
  scene.add(o);
  return o
}

;
