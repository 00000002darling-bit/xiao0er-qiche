// src/fleet.js
// 共用车库。车头朝 +Z，轮径和位移按米。speed 保留为存档年代的车型参数，赛道数值另由驾驶系统结算。
const cityFleet = [{
    id: 'mint',
    name: '薄荷邮局',
    kind: '邮差自行车',
    price: 25,
    speed: 70,
    color: '#40c3a4',
    desc: '小铜铃、藤编筐，还有一封盖着红蜡的信。',
    entrance: '来信轻跃'
  },
  {
    id: 'petal',
    name: '樱花铃',
    kind: '双人自行车',
    price: 38,
    speed: 76,
    color: '#f47ea6',
    desc: '双排曲柄一起转，花瓣轮迎着春风。',
    entrance: '樱花回旋'
  },
  {
    id: 'cargo',
    name: '蜜橘商店',
    kind: '货运三轮车',
    price: 50,
    speed: 80,
    color: '#ff9a29',
    desc: '橘子堆满车筐，后轮两边各挂一间小铺。',
    entrance: '橘子摇摆'
  },
  {
    id: 'wave',
    name: '蓝湾边斗',
    kind: '边三轮摩托车',
    price: 65,
    speed: 87,
    color: '#4aabec',
    desc: '救生圈系在舷边，小海豹坐稳了。',
    entrance: '浪尖滑行'
  },
  {
    id: 'rook',
    name: '黑糖咖啡',
    kind: '巡航摩托车',
    price: 80,
    speed: 93,
    color: '#92503b',
    desc: '焦糖皮座、黄铜圆灯，双缸低声轰鸣。',
    entrance: '铜光翘头'
  },
  {
    id: 'dune',
    name: '沙丘跳跳',
    kind: '越野摩托车',
    price: 100,
    speed: 101,
    color: '#ffce22',
    desc: '高翘挡泥板和大颗粒胎，准备起跳。',
    entrance: '飞坡甩尾'
  },
  {
    id: 'rally',
    name: '极地远征',
    kind: '旅行摩托车',
    price: 120,
    speed: 108,
    color: '#499574',
    desc: '卷好睡袋，锁上边箱，点亮两盏探照灯。',
    entrance: '穿越雪线'
  },
  {
    id: 'ray',
    name: '星鳐双舵',
    kind: '倒三轮摩托车',
    price: 145,
    speed: 116,
    color: '#18c8d2',
    desc: '双前轮张开鳍翼，像鳐鱼掠过浅海。',
    entrance: '鳐翼侧滑'
  },
  {
    id: 'bolt',
    name: '赤焰赛道',
    kind: '竞速摩托车',
    price: 175,
    speed: 132,
    color: '#f73b44',
    desc: '红白整流罩、双排气口和棋盘格尾翼。',
    entrance: '压弯冲线'
  },
  {
    id: 'nova',
    name: '脉冲零号',
    kind: '环轮电摩',
    price: 220,
    speed: 145,
    color: '#9976ff',
    desc: '中空光轮环绕车身，蓝紫脉冲驱动。',
    entrance: '星环降落'
  }
];

// 车体局部 +Z 向前、+Y 向上。脚踏取上表面，手把取掌心，车座取坐垫上表面。
// 驾驶员的 .033 是原模型骨盆到座面的距离。各车型坐姿在原始骨架上求解，接应时平滑回原飞行姿势。
// 列依次为 前座[y,z]、车把[x,y,z]、脚踏[x,y,z]、前倾、膝盖方向；
// 后座[x,y,z]、扶手[半距,y,z]、脚踏[半距,y,z]、前倾、膝盖方向；挂件安全区。
const ridePoseTable = {
  base: [
    [.955, -.270],
    [.484, 1.294, .440],
    [.274, .312, .093], .077, .092,
    [0, .791, -1.655],
    [.409, 1.046, -1.426],
    [.388, .348, -1.302], .044, .136,
    [.379, .589, -1.984]
  ],
  mint: [
    [1.024, -.315],
    [.452, 1.331, .371],
    [.286, .326, .084], .144, .078,
    [0, .907, -1.700],
    [.401, 1.162, -1.432],
    [.329, .383, -1.367], .054, .131,
    [.266, .636, -1.983]
  ],
  petal: [
    [1.047, -.307],
    [.451, 1.267, .423],
    [.286, .326, .084], .176, .077,
    [0, .952, -1.821],
    [.407, 1.287, -1.234],
    [.311, .432, -1.492], .179, .106,
    [.273, .614, -2.173]
  ],
  cargo: [
    [.961, -.290],
    [.500, 1.320, .421],
    [.292, .344, .124], .079, .135,
    [0, .883, -1.669],
    [.426, 1.136, -1.426],
    [.341, .388, -1.311], .029, .144,
    [.337, .665, -2.400]
  ],
  wave: [
    [.947, -.290],
    [.515, 1.317, .389],
    [.334, .361, .142], .061, .139,
    [1.20, .678, -.66],
    [.409, .999, -.326],
    [.229, .303, -.166], .036, .052,
    [.269, .641, -1.253]
  ],
  rook: [
    [.97, -.341],
    [.531, 1.368, .344],
    [.352, .384, .173], .032, .138,
    [0, .883, -1.813],
    [.429, 1.137, -1.548],
    [.396, .437, -1.449], .026, .138,
    [.306, .631, -2.075]
  ],
  dune: [
    [1.048, -.295],
    [.519, 1.379, .403],
    [.343, .438, .073], .173, .128,
    [0, .956, -1.746],
    [.422, 1.19, -1.497],
    [.447, .432, -1.381], .095, .177,
    [.261, .551, -2.02]
  ],
  rally: [
    [1.025, -.334],
    [.509, 1.358, .404],
    [.337, .415, .114], .101, .144,
    [0, .942, -1.817],
    [.417, 1.198, -1.594],
    [.453, .453, -1.436], .032, .174,
    [.396, .583, -2.535]
  ],
  ray: [
    [1.017, -.310],
    [.526, 1.281, .457],
    [.349, .422, .078], .151, .139,
    [0, .926, -1.747],
    [.436, 1.204, -1.533],
    [.381, .427, -1.389], .104, .158,
    [.283, .563, -2.046]
  ],
  bolt: [
    [1.034, -.326],
    [.477, 1.258, .501],
    [.341, .452, .020], .243, .152,
    [0, .909, -1.810],
    [.438, 1.189, -1.490],
    [.457, .412, -1.432], .163, .175,
    [.291, .606, -2.132]
  ],
  nova: [
    [1.054, -.326],
    [.486, 1.269, .465],
    [.376, .43, .077], .193, .167,
    [0, .954, -1.832],
    [.428, 1.213, -1.566],
    [.407, .433, -1.476], .106, .159,
    [.265, .546, -2.156]
  ]
};

function ridePoseFor(id) {
  const [front, grip, foot, pitch, knee, rear, rail, peg, bend, spread, mod] = ridePoseTable[id] || ridePoseTable.base;
  const pair = (p, x = 0) => [
    [-p[0] + x, p[1], p[2]],
    [p[0] + x, p[1], p[2]]
  ];
  const driver = {
    seat: [0, ...front],
    hands: pair(grip),
    feet: pair(foot),
    pitch,
    knee
  };
  const passenger = {
    tandem: id === 'petal',
    seat: rear.slice(),
    hands: pair(rail, rear[0]),
    feet: pair(peg, rear[0]),
    pitch: bend,
    knee: spread
  };
  if (id !== 'petal' && id !== 'wave') {
    const [z, y, x] = ({
      base: [-1.047, .918, .493],
      mint: [-1.31, .974, .296],
      cargo: [-1.161, .967, .353],
      rook: [-1.224, .974, .358],
      dune: [-1.22, 1.026, .36],
      rally: [-1.228, 1.021, .366],
      ray: [-1.194, 1.021, .365],
      bolt: [-1.238, 1.033, .372],
      nova: [-1.226, 1.049, .377]
    })[id];
    const center = id === 'base' ? z : z - .072;
    passenger.seat = [0, y, center];
    passenger.hands = pair([.234, y + .128, center + .358]);
    // 满改装时给鞋尖和气瓶留出余量，脚踏网格与乘员共用这个落点。
    const step = id === 'base' ? .223 : id === 'mint' ? .253 : .134;
    passenger.feet = pair([x, id === 'base' ? .419 : y - .555, center + step]);
    passenger.pitch = id === 'base' ? -.09 : 0;
  }
  return {
    id,
    driver,
    passenger,
    seatDistance: Math.hypot(rear[0], passenger.seat[2] - front[1]),
    clearances: {
      wheel: [],
      frame: id === 'base' ? .434 : id === 'cargo' ? .34 : .234,
      mod: pair(mod)
    }
  }
}

function makeCityVehicle(id, kit = {}, compact = false) {
  const {
    shell,
    orb,
    sweep,
    rod,
    ring
  } = modelPrimitives(compact);
  const model = cityFleet.find(v => v.id === id);
  if (!model) id = 'base';
  const pose = ridePoseFor(id),
    driver = pose.driver,
    pad = pose.passenger;
  const root = group(null, 'Ride / ' + (model?.name || '小电驴')),
    stage = group(root, 'Arrival');
  const base = id === 'base' ? makeScooter(kit, compact) : null;
  if (base) stage.add(base.root);
  const spring = base?.spring || group(stage, 'Suspension'),
    bar = base?.bar || group(spring, 'Steering', 0, 0, .51);
  const body = group(spring, 'Frame / ' + id),
    seat = pad.seat,
    sides = [-1, 1];
  const [gx, gy, gz] = driver.hands[1], [fx, fy, fz] = driver.feet[1];
  const rear = group(spring, 'Pillion frame');
  const bike = id === 'mint' || id === 'petal',
    tandem = id === 'petal',
    cargo = id === 'cargo',
    wave = id === 'wave',
    rook = id === 'rook',
    dune = id === 'dune',
    rally = id === 'rally',
    ray = id === 'ray',
    bolt = id === 'bolt',
    nova = id === 'nova';
  const sport = ray || bolt || nova,
    trail = dune || rally,
    classic = wave || rook;
  const paint = model?.color || verm,
    ice = '#fff7e4',
    rim = '#c3d4e5',
    iron = '#444359',
    dark = '#282539',
    tire = '#312e3c',
    gold = '#efad56',
    redLED = '#ff4459',
    blueLED = '#77f9ff',
    mintLED = '#75ffba',
    lamp = '#fff7b9',
    violet = '#5b42a6',
    trim = ({
      mint: gold,
      petal: '#ffdd66',
      cargo: '#77ba53',
      wave: ice,
      rook: gold,
      dune: violet,
      rally: '#fbab45',
      ray: ice,
      bolt: ice,
      nova: blueLED
    })[id] || cream,
    leather = ({
      mint: '#9a5140',
      petal: '#763854',
      cargo: '#773f31',
      wave: '#904332',
      rook: '#c17742',
      dune: violet,
      rally: '#42353d',
      nova: '#292347'
    })[id] || rubber;
  const rf = bike ? .389 : cargo ? .309 : trail ? .421 : ray ? .316 : nova ? .416 : .36,
    rr = bike ? .379 : cargo ? .302 : trail ? .374 : ray ? .394 : nova ? .399 : .361,
    tf = bike ? .034 : trail ? .081 : ray ? .085 : nova ? .098 : rook ? .068 : .089,
    tr = bike ? .037 : cargo ? .071 : rally ? .094 : dune ? .084 : sport ? .126 : .103,
    zf = rook ? 1.095 : trail ? .95 : ray ? .803 : bolt ? .9 : nova ? .984 : bike ? .813 : .842,
    zr = cargo ? -1.883 : tandem ? -1.927 : bike ? -1.408 : trail ? -1.399 : nova ? -1.446 : bolt ? -1.448 : wave ? -1.104 : -1.348;
  const wheels = [],
    cranks = [],
    bearings = [];
  const wheelBounds = pose.clearances.wheel;
  if (base) wheelBounds.push([0, .308, .807, .308, .091], [0, .308, -.72, .308, .091]);
  const block = (p, x, y, z, w, h, d, c, m = 'paint', l = true, r = .04) => softBox(p, x, y, z, w, h, d, r, c, m, l, 16);
  const tube = (p, a, b, r, c, m = 'chrome', l = false, n = 10, r2 = r) => rod(p, a, b, r, c, m, l, n, r2);
  const curve = (p, rows, c, m = 'paint', l = false, n = 10) => sweep(p, rows, c, m, l, n, 2, 1);
  const band = (p, x, y, z, r, t, c, m = 'chrome', n = 28) => ring(p, x, y, z, r, t, c, m, false, n, 6);
  const lightBox = (p, x, y, z, w, h, d, c) => block(p, x, y, z, w, h, d, c, 'neon', false, .015);
  const boltCap = (p, x, y, z, r, c) => tube(p, [x - .017, y, z], [x + .017, y, z], r, c, 'chrome', false, 12);

  function headlight(p, x, y, z, r, c = iron, col = lamp) {
    orb(p, x, y, z - .045, r * 1.08, r * 1.08, r * .74, c, 'paint', true, 18);
    band(p, x, y, z + .037, r * .91, r * .132, rim);
    orb(p, x, y, z + .04, r * .838, r * .838, r * .39, col, 'neon', true, 18);
    orb(p, x - r * .25, y + r * .25, z + r * .35 + .04, r * .25, r * .128, .013, '#ffffff', 'unlit', false, 10)
  }

  function pedalPair(anchors, second = false) {
    const [w, surface, z] = anchors[1], y = surface - .021, arm = second ? .089 : .071;
    const rotor = group(spring, second ? 'Crank.B' : 'Crank.A', 0, y, z);
    band(rotor, .084, 0, 0, .106, .013, gold).rotation.y = PI / 2;
    for (const s of sides) {
      tube(rotor, [.12 * s, 0, 0], [.12 * s, arm * s, 0], .022, iron);
      tube(rotor, [0, arm * s, 0], [(w + .067) * s, arm * s, 0], .014, rim);
      const tread = group(spring, 'Pedal', s * w, y, z);
      block(tread, 0, 0, 0, .18, .042, .113, dark, 'silk', true, .014);
      lightBox(tread, 0, 0, -.056, .117, .018, .006, gold);
      pack(tread);
      cranks.push({
        s,
        tread,
        y,
        z,
        arm,
        at: anchors[s > 0 ? 1 : 0]
      })
    }
    pack(rotor);
    bearings.push(rotor)
  }

  function wheel(x, z, r, t, front = false, sidecar = false) {
    wheelBounds.push([x, r, z, r, t]);
    const label = sidecar ? 'Wheel.S' : front ? 'Wheel.F' : 'Wheel.R';
    const wheel = group(stage, label, x, r, z),
      hub = group(wheel, 'Hub');
    wheel.rotation.order = 'YXZ';
    hub.rotation.y = PI / 2;
    const knob = trail ? .024 : 0,
      rrim = r - t * 1.85 - knob;
    ring(hub, 0, 0, 0, r - t - knob, t, tire, 'silk', true, 36, 10);
    for (const s of sides) {
      band(hub, 0, 0, t * .68 * s, r - 1.53 * t - knob, bike ? .011 : .015, classic || bike || wave ? ice : paint);
      band(hub, 0, 0, t * .35 * s, rrim, .019, sport ? iron : rim);
      if (nova) band(hub, 0, 0, t * .54 * s, rrim, .014, s < 0 ? blueLED : '#ff7df5', 'neon')
    }
    if (!nova) {
      const n = bike && !tandem ? 14 : tandem ? 5 : trail ? 10 : ray ? 3 : rook ? 12 : 6;
      for (let k = 0; k < n; k++) {
        const a = k * TAU / n,
          b = a + (sport ? .35 : bike && k % 2 ? .22 : 0);
        tube(hub, [.029 * cos(a), .029 * sin(a), 0], [rrim * cos(b), rrim * sin(b), 0], bike || rook ? .008 : sport ? .044 : .023, bike || rook ? rim : sport ? trim : iron, 'chrome', false, 6, sport ? .019 : bike ? .006 : .014);
        if (tandem) {
          const petal = orb(hub, rrim * .58 * cos(a), rrim * .58 * sin(a), 0, rrim * .37, .051, .016, paint, 'paint', true, 10);
          petal.rotation.z = a;
          orb(hub, rrim * .66 * cos(a), rrim * .66 * sin(a), .015, .023, .023, .006, ice, 'silk', false, 8)
        }
      }
      tube(hub, [0, 0, -t * .85], [0, 0, t * .85], bike ? .045 : rrim * .6, bike ? gold : iron, 'chrome', true, 16);
      for (const s of sides) {
        band(hub, 0, 0, t * .86 * s, bike ? .036 : rrim * .5, .01, trim);
        tube(hub, [0, 0, t * .86 * s], [0, 0, (t + .014) * s], .033, trim, 'chrome', false, 8)
      }
    }
    const steps = trail ? 22 : bike ? 4 : nova ? 12 : 24;
    for (let k = 0; k < steps; k++) {
      const a = k * TAU / steps;
      if (bike || nova) {
        const rad = nova ? rrim + .026 : rrim * .91;
        box(hub, rad * cos(a), rad * sin(a), 0, .028, nova ? .043 : .064, t * 1.77, k % 2 ? trim : nova ? '#fc7fff' : paint, 'neon').rotation.z = a
      } else {
        const rad = r - knob * .5 - .003;
        const grip = box(hub, rad * cos(a), rad * sin(a), 0, knob + .008, trail ? .063 : .018, t * (trail ? 1.49 : .93), trail ? iron : '#4a4354', 'silk');
        grip.rotation.order = 'ZXY';
        grip.rotation.z = a;
        grip.rotation.x = (k % 2 ? 1 : -1) * .25
      }
    }
    pack(wheel);
    wheels.push({
      wheel,
      front,
      r
    });
    return wheel
  }

  function fender(x, z, r, t, c, a0 = -1, a1 = 1) {
    const p = group(body, 'Mudguard', x, r, z),
      h = t + .036;
    node(p, grid(10, 20, (u, v) => {
      const a = mix(a0, a1, v),
        b = (u - .5) * PI,
        R = r + .04 + .031 * cos(b);
      return [h * sin(b), R * cos(a), -R * sin(a)]
    }, c), 'paint', true);
    for (const s of sides) curve(p, Array.from({
      length: 10
    }, (_, i) => {
      const a = mix(a0, a1, i / 9);
      return [h * s, (r + .041) * cos(a), -(r + .041) * sin(a), .01]
    }), trim, 'chrome', false, 6)
  }

  function cushion(p, z, w, d, y, stitch) {
    // 后座用薄型支撑面，留出后轮在着地压缩悬挂时的上行空间。
    const low = p === rear;
    block(p, 0, y - (low ? .082 : .111), z, w + .018, low ? .039 : .08, d + .012, stitch, 'paint', true, low ? .017 : .036);
    block(p, 0, y - (low ? .038 : .061), z, w, low ? .076 : .122, d, leather, 'silk', true, low ? .034 : .055);
    if (rook || wave || rally)
      for (let k = -2; k <= 2; k++)
        block(p, 0, y - .013, z + k * d * .136, w * .866, .025, d * .112, leather, 'silk', false, .012)
  }

  function passenger() {
    const [, y, z] = seat;
    // 边斗有独立内舱，不能再叠加普通后座。
    if (wave) return;
    const rearWidth = tandem ? .462 : bike ? .466 : rook || cargo ? .614 : .563;
    cushion(rear, z, rearWidth, tandem ? .389 : .536, y, base ? cream : trim);
    for (const s of sides) {
      const x = s * (bike ? .126 : .212),
        [hx, hy, hz] = pad.hands[s > 0 ? 1 : 0],
        [px, py, pz] = pad.feet[s > 0 ? 1 : 0];
      tube(rear, [x, base ? .72 : .789, -.544], [x, y - .119, z - .18], .029, iron);
      tube(rear, [base ? .213 * s : s * (tr + .058), base ? .407 : rr, base ? -.72 : zr], [x, y - .124, z - .15], .034, base ? metal : paint);
      if (!tandem) {
        tube(rear, [x, y - .133, z + .052], [px * .738, py - .048, pz], .027, rim);
        tube(rear, [px * .697, py - .05, pz], [px + s * .087, py - .05, pz], .028, iron, 'silk', true);
        block(rear, px, py - .02, pz, .192, .04, .184, dark, 'silk', true, .017);
        curve(rear, [
          [x, y - .094, z + .105, .026],
          [hx, hy - .11, hz - .178, .027],
          [hx, hy, hz - .108, .029],
          [hx, hy, hz + .114, .029],
          [hx * .89, y - .066, hz + .178, .026],
          [x, y - .109, z + .248, .025]
        ], rim, 'chrome');
        tube(rear, [hx, hy, hz - .093], [hx, hy, hz + .09], .034, leather, 'silk', true)
      }
      if (!sport && !tandem) curve(rear, [
        [x, y - .083, z - .079, .02],
        [x, y - .021, z - .29, .021],
        [x, y + .091, z - .299, .022],
        [0, y + .103, z - .296, .021]
      ], rim, 'chrome');
    }
    if (base) {
      // 折叠后架用两点斜撑连接到原车底盘，托住音响，脚踏与双排气管错开。
      for (const s of sides) {
        tube(rear, [.216 * s, .596, -.792], [.218 * s, y - .116, z - .146], .036, metal, 'chrome', true);
        tube(rear, [.218 * s, y - .116, z - .113], [.352 * s, .614, -1.963], .032, iron, 'silk', true);
        tube(rear, [.231 * s, .529, -1.495], [.322 * s, .549, -1.935], .021, iron, 'silk', true);
        tube(rear, [.208 * s, .417, -.815], [.231 * s, .529, -1.495], .027, iron, 'silk', true);
        tube(rear, [.231 * s, .529, -1.495], [.218 * s, y - .116, z - .113], .025, rim, 'chrome', true)
      }
      block(rear, 0, .655, z - .19, .498, .084, .157, base ? cream : trim, 'paint', true, .033)
    }
    if (!sport) {
      block(rear, 0, y - .172, z - .228, .292, .112, .083, dark, 'silk');
      lightBox(rear, 0, y - .164, z - .272, .211, .064, .021, redLED)
    }
    pack(rear)
  }
  if (tandem) passenger();
  else if (!wave) {
    const [, y, z] = seat;
    if (!base) {
      const end = bike ? z + .245 : driver.seat[2] - .285;
      const start = z - (bike ? .245 : .28);
      cushion(body, (end + start) / 2, bike ? .36 : .448, end - start, y, trim);
      block(body, 0, y - .136, (end + start) / 2, bike ? .292 : .36, .072, end - start, paint);
      if (rally || dune || id === 'mint' || rook) {
        const z0 = bike ? -1.58 : rally ? -1.74 : -1.55;
        for (const s of sides) {
          tube(body, [s * .12, y - .13, z + .13], [s * .16, .80, z0], .03, iron);
          tube(body, [s * .16, .8, z0], [s * .17, rr, zr], .022, iron)
        }
        if (rally) block(body, 0, .79, z0, .86, .05, .18, iron)
      }
      if (bike)
        for (const s of sides) {
          tube(body, [s * .085, rr, zr], [s * .129, y - .158, z - .16], .021, iron);
          tube(body, [s * .085, rr, zr], [s * .129, y - .158, z + .16], .021, iron);
          tube(body, [s * .129, y - .158, z + .16], [s * .078, .79, -.291], .019, paint)
        }
    }
    for (const [x, h, f] of pad.hands) {
      tube(body, [x * .68, y - .103, z + .08], [x, h, f - .082], .021, iron);
      tube(body, [x, h, f - .082], [x, h, f + .078], .025, leather, 'silk', true)
    }
    for (const [x, h, f] of pad.feet) {
      const side = Math.sign(x);
      tube(body, [side * (bike ? .086 : .159), y - .19, z + .17], [x * .8, h - .035, f], .026, iron);
      tube(body, [x * .76, h - .031, f], [x + side * .083, h - .031, f], .031, rim);
      block(body, x, h - .021, f, .153, .042, .132, dark, 'silk', true, .016)
    }
  }
  if (!base) {
    if (ray)
      for (const s of sides) wheel(.553 * s, zf, rf, tf, true);
    else wheel(0, zf, rf, tf, true);
    if (cargo)
      for (const s of sides) wheel(.544 * s, zr, rr, tr);
    else wheel(0, zr, rr, tr);
    // 单独的握把关节，世界坐标与 makeRider 的双手约束一致。
    for (const s of sides) {
      sweep(bar, [
        [0, sport ? 1.203 : 1.219, .037, .034],
        [.248 * s, 1.249, .026, .031],
        [(gx - .114) * s, gy, gz - .492, .032],
        [(gx + .108) * s, gy, gz - .51, .035]
      ], rim, 'chrome', true, 10, 2, 2);
      tube(bar, [(gx - .102) * s, gy, gz - .51], [(gx + .103) * s, gy, gz - .51], .041, leather, 'silk', true);
      tube(bar, [(gx + .099) * s, gy, gz - .51], [(gx + .13) * s, gy, gz - .51], .045, trim, 'chrome', true);
      tube(bar, [(gx - .115) * s, gy, gz - .453], [(gx + .082) * s, gy - .037, gz - .418], .013, iron);
      if (classic || rally || cargo) {
        tube(bar, [.333 * s, 1.285, -.018], [.529 * s, 1.497, .05], .014, iron);
        orb(bar, .544 * s, 1.514, .05, .103, .075, .036, paint, 'paint', true);
        orb(bar, .544 * s, 1.514, .028, .086, .063, .024, '#acddef', 'chrome')
      }
      // 前叉、后摇臂与脚托。
      if (!ray && !nova) {
        const x = s * (tf + .046);
        tube(body, [x, rf, zf], [x, 1.102, .538], bike ? .023 : trail ? .052 : .041, trail ? gold : rim, 'chrome', true);
        tube(body, [x, rf - .022, zf], [x, mix(rf, 1.102, .425), mix(zf, .538, .425)], bike ? .03 : .057, paint, 'paint', true);
        boltCap(body, x + s * .043, rf, zf, bike ? .023 : .043, trim)
      }
      if (!nova) {
        const x = (tr + .05) * s;
        tube(body, [x, rr, zr], [.099 * s, .407, .096], bike ? .021 : .047, bike ? paint : iron, 'paint', true);
        tube(body, [x, rr, zr], [x, .781, bike ? -.394 : -.779], bike ? .02 : .046, bike ? paint : rim, 'chrome', true);
        if (!bike)
          for (let k = 0; k < 5; k++) tube(body, [x, mix(rr, .781, .34 + k * .091), mix(zr, -.779, .34 + k * .091)], [x, mix(rr, .781, .387 + k * .091), mix(zr, -.779, .387 + k * .091)], .066, trim, 'paint', false, 8)
      }
      if (!bike) {
        tube(body, [0, fy - .042, fz], [(fx + .049) * s, fy - .043, fz], .028, iron);
        block(body, fx * s, fy - .025, fz, .211, .05, .264, iron, 'silk', true, .02)
      }
    }
    tube(body, [0, .848, .603], [0, 1.257, .512], bike ? .037 : .078, iron, 'chrome', true);
    block(bar, 0, 1.224, .014, .309, .084, .132, paint, 'paint', true);
    block(bar, 0, 1.273, .009, .178, .045, .089, iron, 'silk', false, .017).rotation.x = .45;
    lightBox(bar, 0, 1.296, -.009, .129, .012, .041, blueLED).rotation.x = .45;
    if (!ray && !nova) fender(0, zf, rf, tf, paint, trail ? -.433 : -1.185, trail ? .736 : .85);
    if (!cargo && !nova && !sport) fender(0, zr, rr, tr, paint, -.722, 1.41);
    if (!bike && driver.seat[1] > .994) block(body, 0, .865, driver.seat[2], .351, .122, .414, iron, 'silk', false, .047);
    cushion(body, driver.seat[2], bike ? .328 : .452, bike ? .389 : .594, driver.seat[1], paint);
    if (!bike) {
      block(body, 0, .809, -.737, .368, .102, 1.461, paint);
      block(body, 0, .697, -.398, .336, .202, .392, iron, 'silk')
    }
  }
  // 两款自行车共享可驱动牙盘。邮差车低跨，双人车两段菱形车架。
  if (bike) {
    tube(body, [0, .284, .099], [0, driver.seat[1] - .093, -.327], .044, paint, 'paint', true);
    tube(body, [0, driver.seat[1] - .119, -.311], [0, .768, -.263], .031, rim);
    curve(body, [
      [0, .316, .095, .052],
      [0, .437, .342, .054],
      [0, .879, .579, .056],
      [0, 1.045, .56, .061]
    ], paint, 'paint', true);
    curve(body, [
      [0, tandem ? .767 : .624, tandem ? -.261 : -.151, .032],
      [0, tandem ? .81 : .607, .149, .039],
      [0, tandem ? .876 : .739, .511, .043],
      [0, .897, .579, .044]
    ], paint, 'paint', true);
    for (const y of [.812, .985]) tube(body, [0, y, .579], [0, y + .022, .579], .063, trim);
    for (const k of [-1, 1]) tube(body, [.089, .305 + k * .103, .111], [.089, rr + k * .052, zr], .008, iron);
    pedalPair(driver.feet);
    orb(bar, .325, 1.335, -.033, .057, .054, .051, gold, 'chrome', true);
    orb(bar, .325, 1.392, -.033, .018, .016, .016, iron);
    if (!tandem) {
      // 藤编邮筐与两封错开的信。
      const basket = group(bar, 'Letter basket', 0, .951, .427);
      for (const s of sides) tube(bar, [s * .055, 1.203, 0], [s * .177, .958, .287], .017, iron);
      block(basket, 0, .024, 0, .46, .039, .309, '#bf7743');
      for (let k = 0; k <= 4; k++) block(basket, 0, .059 + .053 * k, 0, .464 + k * .033, .046, .331 + k * .024, k % 2 ? '#e59a58' : '#ffd18a', 'silk', false, .02);
      for (let k = -3; k <= 3; k++) tube(basket, [.066 * k, .033, .16], [.084 * k, .286, .21], .012, '#ae6341', 'silk');
      for (let k = -1; k <= 1; k++)
        for (const s of sides) tube(basket, [.228 * s, .033, .105 * k], [.295 * s, .286, .13 * k], .012, '#ae6341', 'silk');
      for (const s of sides) {
        const mail = group(basket, 'Mail', s * .057, .294, s * .068);
        mail.rotation.z = -s * .175;
        block(mail, 0, 0, 0, .34, .234, .031, s > 0 ? ice : '#a9e7f7', 'silk', true, .01);
        for (const n of sides) tube(mail, [n * .165, .111, .019], [0, .005, .019], .006, iron, 'silk', false, 6);
        orb(mail, 0, .026, .019, .033, .033, .012, redLED, 'paint', true, 12)
      }
      headlight(basket, 0, .146, .236, .084, paint);
      for (const s of sides) {
        const pouch = group(body, 'Postbag', s * .221, .579, -1.585);
        pouch.rotation.y = s * PI / 2;
        block(pouch, 0, 0, 0, .368, .353, .168, leather, 'silk');
        block(pouch, 0, .084, .049, .385, .149, .118, '#bc754a', 'silk');
        block(pouch, 0, .028, .115, .066, .084, .019, gold, 'chrome', false, .008)
      }
    } else {
      pedalPair(pad.feet, true);
      const [, py, pz] = pad.feet[1], z = seat[2], h = seat[1];
      tube(body, [0, py - .021, pz], [0, h - .101, z], .038, paint, 'paint', true);
      tube(body, [0, py - .021, pz], [0, .767, -.263], .033, paint, 'paint', true);
      tube(body, [0, py - .021, pz], [0, .305, fz], .028, paint, 'paint', true);
      const [hx, hy, hz] = pad.hands[1];
      tube(body, [0, .798, -.658], [0, hy - .039, hz], .033, rim);
      for (const s of sides) {
        tube(body, [0, hy - .039, hz], [(hx + .118) * s, hy, hz], .027, iron);
        tube(body, [(hx - .112) * s, hy, hz], [(hx + .098) * s, hy, hz], .039, leather, 'silk', true);
        curve(bar, [
          [gx * s, gy, gz - .49, .028],
          [gx * s, gy - .084, gz - .391, .027],
          [gx * s, gy - .142, gz - .449, .028],
          [gx * s, gy - .142, gz - .574, .029]
        ], leather, 'silk', true)
      }
      for (let k = 0; k < 5; k++) {
        const a = k * TAU / 5;
        orb(bar, .117 * sin(a), 1.264 + .117 * cos(a), .108, .064, .092, .031, paint, 'paint', true, 14).rotation.z = -a
      }
      headlight(bar, 0, 1.264, .122, .102, gold);
      for (const s of sides)
        for (const k of [-1, 1])
          curve(body, [
            [.16 * s, .879, -1.627, .029, .014],
            [s * (.247 + .076 * k), .829, -1.734, .043, .016],
            [s * (.26 + .111 * k), .7 + .074 * k, -1.956, .025, .009]
          ], k > 0 ? paint : trim, 'silk', true)
    }
  }
  if (cargo) {
    tube(body, [-.652, rr, zr], [.652, rr, zr], .061, iron);
    block(body, 0, .417, -1.003, .41, .157, 2.325, paint);
    block(body, 0, .528, -1.055, .41, .227, 1.643, ice);
    block(body, 0, .512, -1.956, .951, .215, .543, ice);
    block(body, 0, .594, -.302, .317, .369, .327, paint);
    block(body, 0, .712, -.302, .347, .061, .363, ice);
    for (const s of sides)
      for (let j = -1; j <= 1; j++) block(body, .212 * s, .512, -.84 + j * .083, .024, .086, .036, paint, 'paint', false, .009).rotation.x = -.31;
    block(body, 0, .293, .194, .685, .098, .638, paint);
    shell(body, [
      [.291, .23, .081, .432],
      [.377, .289, .123, .496],
      [.815, .308, .118, .563],
      [1.14, .188, .061, .546],
      [1.164, 0, 0, .53]
    ], paint, 'paint', true, 20, 2, .63);
    for (const s of sides) {
      fender(.544 * s, zr, rr, tr, paint, -1.424, 1.253);
      const shop = group(body, 'Fruit stall', s * .568, .766, -1.991);
      block(shop, 0, 0, 0, .331, .217, .521, paint);
      block(shop, 0, .095, 0, .374, .072, .568, trim);
      for (let j = -2; j <= 2; j++) {
        block(shop, 0, .16, j * .113, .398, .094, .113, j % 2 ? ice : paint, 'silk', false);
        orb(shop, .184 * s, .114, j * .115, .025, .064, .058, j % 2 ? ice : paint, 'silk', false, 8)
      }
      block(shop, 0, 0, -.298, .261, .169, .062, ice);
      lightBox(shop, 0, 0, -.336, .118, .068, .033, redLED);
      headlight(bar, s * .247, 1.228, .105, .078, ice)
    }
    const crate = group(body, 'Oranges', 0, .818, .895);
    for (const s of sides) {
      for (const j of [-1, 1]) block(crate, .303 * s, .119, .192 * j, .055, .293, .052, '#9b6334');
      for (let k = 0; k < 3; k++) {
        block(crate, 0, .044 + .088 * k, .202 * s, .644, .074, .036, '#ffc673', 'silk', false, .009);
        block(crate, .308 * s, .044 + .088 * k, 0, .042, .074, .401, '#e49644', 'silk', false, .009)
      }
    }
    for (let k = 0; k < 8; k++) {
      const x = k < 6 ? (k % 3 - 1) * .185 : k === 6 ? .085 : -.085,
        y = k < 6 ? .234 : .37,
        z = k < 6 ? (k < 3 ? -.081 : .083) : 0;
      orb(crate, x, y, z, .105, .095, .103, k % 3 ? '#ff8822' : '#ffa933', 'paint', true, 12);
      orb(crate, x + .039, y + .096, z, .06, .022, .029, trim, 'silk', true, 10).rotation.z = .42
    }
    orb(crate, 0, .137, .23, .122, .122, .026, ice, 'silk', true);
    for (let k = 0; k < 6; k++) {
      const a = k * TAU / 6;
      orb(crate, .057 * sin(a), .137 + .057 * cos(a), .259, .023, .047, .007, paint, 'paint', false, 10).rotation.z = -a
    }
  }
  if (classic || trail) {
    const accent = rook ? gold : rally ? trim : dune ? violet : rim;
    block(body, 0, .478, -.13, .323, .473, .651, iron, 'silk');
    for (const s of sides) {
      tube(body, [s * .12, .286, .157], [s * .12, .956, .551], .044, iron);
      tube(body, [s * .126, .332, -.522], [s * .162, .75, -.408], .034, rim);
      boltCap(body, s * .161, .489, -.122, .168, rim);
      boltCap(body, s * .183, .489, -.122, .123, dark);
      boltCap(body, s * .211, .489, -.122, .064, accent);
      for (const sign of sides) {
        const bank = group(body, 'Cylinder', s * .13, .625, -.046 + sign * .176);
        bank.rotation.x = sign * .439;
        block(bank, 0, 0, 0, .117, .222, .213, dark, 'silk');
        for (let j = 0; j < 4; j++) box(bank, 0, .044 * j - .063, 0, .131, .019, .221, j === 3 ? accent : rim, 'chrome')
      }
      const outletZ = trail ? -1.596 : -1.368,
        outletY = trail ? .279 : .29;
      curve(body, [
        [s * .143, .644, .187, .036],
        [s * .185, .293, .058, .038],
        [s * .251, .232, -.413, .042],
        [s * .278, outletY - .059, outletZ + .43, .044]
      ], rim, 'chrome', true);
      tube(body, [s * .278, outletY - .073, outletZ + .525], [s * .304, outletY, outletZ], .079, iron, 'chrome', true, 14, .098);
      tube(body, [s * .301, outletY - .016, outletZ + .075], [s * .304, outletY, outletZ - .013], .103, accent, 'chrome', true, 14);
      tube(body, [s * .304, outletY, outletZ - .012], [s * .304, outletY, outletZ - .026], .067, dark, 'silk', false, 14)
    }
    if (classic) {
      // 油箱从膝盖前方开始收腰，前叉斜度区分巡航车和短轴边斗。
      shell(body, [
        [.681, .029, .04, .166],
        [.746, .155, .288, .178],
        [.89, .219, .337, .239],
        [1.037, .211, .303, .267],
        [1.13, .127, .213, .301],
        [1.143, .018, .03, .311]
      ], paint, 'paint', true, 24, 2, .9);
      tube(body, [0, 1.122, .252], [0, 1.161, .252], .073, rim, 'chrome', true, 16);
      for (const s of sides) {
        orb(body, .21 * s, .911, .252, .024, .074, .133, trim, 'chrome', true);
        if (rook) {
          orb(body, .235 * s, .911, .252, .018, .058, .089, '#61332c', 'silk', true).rotation.x = .395;
          curve(body, [
            [.253 * s, .954, .196, .006],
            [.253 * s, .924, .239, .006],
            [.253 * s, .913, .272, .006],
            [.253 * s, .87, .311, .006]
          ], ice, 'silk');
          tube(body, [s * .225, .514, -1.154], [s * .225, .823, -1.452], .038, gold);
          block(body, s * .314, .615, -1.554, .241, .308, .383, paint, 'silk');
          block(body, s * .314, .734, -1.554, .258, .138, .397, leather, 'silk');
          for (const k of sides) block(body, s * .442, .631, -1.554 + k * .108, .027, .192, .05, trim, 'chrome', false, .009)
        }
        orb(bar, s * .261, 1.156, .156, .054, .049, .043, gold, 'paint', true, 12);
        tube(bar, [s * .261, 1.156, .102], [0, 1.156, .102], .017, iron)
      }
      headlight(bar, 0, 1.199, .201, .177, trim);
      band(bar, 0, 1.199, .266, .164, .014, trim)
    }
  }
  if (wave) {
    // 开口边斗。车轮在斗外，脚放在舱底，双手分别落在两侧不锈钢扶手上。
    const k = seat[0],
      wx = k + .582,
      wz = -.566;
    wheel(wx, wz, .299, .072, false, true);
    fender(wx, wz, .299, .072, paint, -1.225, 1.341);
    tube(body, [0, .225, wz], [wx + .063, .225, wz], .043, iron);
    tube(body, [0, .319, .319], [k, .22, .139], .036, rim);
    const pod = group(body, 'Dinghy', k, 0, -.352);
    const hull = (y, w, r, depth) => [y, w, r, depth];
    shell(pod, [hull(.162, 0, 0, 0), hull(.19, .362, .672, 0), hull(.258, .442, .892, 0), hull(.458, .462, .938, 0),
      hull(.664, .478, .923, 0), hull(.778, .468, .889, 0), hull(.793, .448, .866, 0), hull(.764, .416, .817, 0),
      hull(.361, .397, .773, 0), hull(.254, .376, .745, 0), hull(.237, .04, .04, 0)
    ], paint, 'paint', true, 40, 2, .505);
    shell(pod, [
      [.523, .472, .947],
      [.583, .477, .941],
      [.623, .48, .94]
    ], ice, 'silk', false, 40, 1, .505);
    headlight(pod, 0, .563, .925, .099, iron);
    block(pod, 0, .269, .016, .72, .058, 1.285, iron, 'silk');
    block(pod, 0, .476, -.347, .63, .388, .493, leather, 'silk');
    block(pod, 0, .609, -.337, .698, .138, .511, leather, 'silk', true, .052);
    block(pod, 0, .709, -.583, .687, .464, .136, leather, 'silk', true, .05).rotation.x = -.08;
    for (const s of sides) {
      const ix = s === 1 ? 1 : 0;
      const [x, y, z] = pad.hands[ix], [u, v, w] = pad.feet[ix];
      curve(body, [
        [x, .741, z - .305, .025],
        [x, y - .021, z - .251, .026],
        [x, y, z - .12, .026],
        [x, y, z + .163, .026],
        [x, .786, z + .244, .024]
      ], rim, 'chrome');
      tube(body, [x, y, z - .116], [x, y, z + .116], .035, leather, 'silk', true);
      block(body, u, v - .017, w, .221, .034, .292, dark, 'silk', true, .012)
    }
    const life = group(pod, 'Life ring', .461, .570, .496);
    life.rotation.y = PI / 2;
    ring(life, 0, 0, 0, .161, .043, ice, 'silk', true, 26, 8);
    for (let j = 0; j < 4; j++) box(life, .163 * cos(j * PI / 2), .163 * sin(j * PI / 2), 0, .09, .086, .09, '#ef463f', 'paint').rotation.z = j * PI / 2;
    block(pod, 0, .722, .643, .768, .133, .427, ice, 'silk', true, .054);
    const seal = group(pod, 'Seal', .018, .992, .656);
    seal.rotation.y = .194;
    orb(seal, 0, -.095, 0, .221, .198, .196, ice, 'silk', true);
    orb(seal, 0, .041, 0, .232, .208, .214, ice, 'silk', true, 20);
    orb(seal, 0, .008, .214, .036, .022, .019, dark, 'silk', true, 10);
    for (const s of sides) {
      orb(seal, .094 * s, .053, .193, .021, .034, .013, dark, 'silk', true, 10);
      orb(seal, .086 * s, .067, .207, .007, .009, .005, ice);
      orb(seal, .141 * s, .002, .161, .039, .021, .012, '#ffaaa9');
      orb(seal, .211 * s, -.086, .11, .094, .044, .071, ice, 'silk', true).rotation.z = s * .46
    }
    tube(seal, [0, .206, 0], [0, .254, 0], .143, '#31406f', 'silk', true, 16);
    tube(seal, [0, .254, 0], [0, .309, 0], .166, ice, 'silk', true, 16, .134);
    orb(seal, 0, .321, 0, .053, .053, .053, redLED, 'paint', true, 12)
  }

  function shield(y, z, w, h, c) {
    // 前风挡弧面。
    node(body, grid(14, 8, (u, v) => {
      const a = 2 * u - 1;
      return [a * w * (1 - .294 * v), y + h * v - .049 * a * a, z - .155 * v - .102 * a * a]
    }, c), 'chrome', true);
    for (const s of sides) tube(body, [s * w, y - .049, z - .102], [.706 * s * w, y + h - .049, z - .257], .013, iron)
  }

  function checker(p, x, y, z, num, step) {
    for (let i = 0; i < num; i++)
      for (let j = 0; j < 2; j++)
        box(p, x + (i - (num - 1) * .5) * step, y + j * step, z, step, step, .014, (i + j) % 2 ? dark : ice, 'silk')
  }
  if (trail) {
    shell(body, [
      [.674, .052, .223, .229],
      [.795, .152, .361, .255],
      [.96, .211, .311, .322],
      [1.093, .163, .271, .307],
      [1.108, .017, .045, .269]
    ], paint, 'paint', true, 20, 2, .5);
    for (const s of sides) {
      const fair = group(body, 'Shroud', .202 * s, .878, .287);
      fair.rotation.y = PI * s / 2;
      block(fair, 0, 0, 0, .403, .234, .068, paint).rotation.z = -s * .3;
      for (let j = -1; j <= 1; j++) block(fair, j * .081, 0, .047, .044, .168, .012, trim, 'paint', false, .005).rotation.z = -s * .433;
      block(bar, s * .47, 1.292, .046, .329, .133, .064, paint).rotation.y = s * .274;
      lightBox(bar, s * .475, 1.301, .081, .169, .029, .018, ice).rotation.y = s * .274
    }
    // 高位鸟嘴挡泥板。
    curve(body, [
      [0, .944, .64, .038, .122],
      [0, .969, .939, .055, .133],
      [0, .936, 1.221, .031, .12],
      [0, .891, 1.355, .014, .051]
    ], paint, 'paint', true, 12);
    if (dune) {
      const bib = group(body, 'Racing bib', 0, 1.163, .791);
      bib.rotation.x = -.219;
      block(bib, 0, 0, 0, .467, .422, .081, paint);
      block(bib, 0, 0, .049, .393, .348, .032, ice);
      checker(bib, 0, .098, .07, 8, .041);
      // 手绘号码 02，离线环境不创建字体贴图。
      for (const s of sides) {
        const x = .093 * s;
        for (const y of [-.106, .056]) block(bib, x, y, .078, .123, .034, .018, violet, 'silk', false, .006);
        if (s < 0)
          for (const n of sides) block(bib, x + .05 * n, -.025, .078, .029, .15, .018, violet, 'silk', false, .006);
        else
          for (const n of sides) block(bib, x + .05 * n, -.025 + n * .041, .078, .029, .082, .018, violet, 'silk', false, .006)
      }
      block(bib, .093, -.025, .078, .122, .031, .018, violet, 'silk', false, .006);
      lightBox(bib, 0, -.181, .069, .227, .034, .021, lamp);
      for (const s of sides) {
        const race = group(body, 'Tail decal', s * .238, .735, -1.524);
        race.rotation.y = s * PI / 2;
        block(race, 0, 0, 0, .381, .203, .076, paint);
        checker(race, 0, -.026, .048, 6, .049)
      }
    } else {
      shield(1.199, .878, .312, .469, '#688797');
      block(body, 0, 1.12, .754, .691, .312, .212, paint);
      for (const s of sides) {
        headlight(body, .161 * s, 1.129, .903, .121, dark, ice);
        tube(body, [.177 * s, .285, .261], [.362 * s, .8, .479], .026, rim);
        tube(body, [.362 * s, .8, .479], [.267 * s, 1.096, .687], .026, rim);
        // 铝箱退至小腿后方，箱盖低于大腿下缘；两根承重杆接到座架。
        tube(body, [.188 * s, .801, -1.37], [.352 * s, .664, -1.458], .026, iron);
        tube(body, [.186 * s, .601, -1.334], [.338 * s, .527, -1.622], .026, rim);
        const packer = group(body, 'Expedition case', .445 * s, .526, -1.556);
        block(packer, 0, 0, 0, .348, .474, .443, iron, 'silk');
        block(packer, 0, .038, 0, .367, .343, .454, paint);
        block(packer, 0, .231, 0, .378, .073, .471, rim, 'chrome');
        for (const n of sides) {
          block(packer, n * .128, 0, -.228, .052, .387, .029, dark, 'silk', false, .011);
          block(packer, .182 * s, .005, n * .16, .033, .41, .06, iron, 'silk', false, .012)
        }
        lightBox(packer, 0, -.063, -.238, .156, .064, .023, redLED);
        block(packer, 0, .168, -.242, .109, .094, .041, trim, 'chrome', true, .012)
      }
      tube(body, [-.484, .923, -1.736], [.484, .923, -1.736], .118, '#cc7a3a', 'silk', true, 16);
      for (const s of sides) {
        tube(body, [s * .274, .923, -1.736], [s * .327, .923, -1.736], .13, dark, 'silk', false, 16);
        band(body, s * .485, .923, -1.736, .081, .009, '#ffbf72', 'silk', 18).rotation.y = PI / 2
      }
    }
  }
  if (sport) {
    // 用沿 Z 轴连续变化的截面，分别塑造鳐翼、赛道整流罩与悬浮光轮的轮廓。
    function hull(rows, c, m = 'paint', e = .59) {
      const p = group(body, 'Fairing');
      p.rotation.x = PI / 2;
      shell(p, rows.map(([z, w, h, y, x = 0]) => [z, w, h, -y, x]), c, m, true, 22, 2, e)
    }
    hull([
      [-1.662, .02, .015, .744],
      [-1.287, .18, .097, .768],
      [-.672, .172, .187, .674],
      [-.37, .164, .277, .551],
      [.271, .153, .303, .564],
      [.408, .11, .244, .644],
      [.575, .01, .023, .876]
    ], nova ? dark : iron);
    hull([
      [-.259, .04, .059, .767],
      [.015, .136, .159, .86],
      [.339, .212, .184, .946],
      [.537, .169, .164, 1.012],
      [.661, .026, .076, 1.058]
    ], paint);
    for (const s of sides) {
      hull([
        [-1.835, .014, .013, .798, .308 * s],
        [-1.546, .116, .087, .804, .261 * s],
        [-1.391, .064, .084, .731, .214 * s],
        [-1.218, .045, .062, .717, .152 * s],
        [-.756, .027, .051, .706, .157 * s]
      ], nova ? iron : paint);
      lightBox(body, .272 * s, .793, -1.753, .145, .043, .054, nova ? '#ff71e2' : redLED).rotation.y = s * .35;
      for (let j = 0; j < 3; j++) {
        const fin = group(body, 'Cooling fin', s * (.178 + j * .01), .529 + j * .071, -.317 + j * .051);
        fin.rotation.x = -.252;
        block(fin, 0, 0, 0, .046, .049, .306, trim, nova ? 'neon' : 'chrome', false, .018)
      }
    }
    if (ray) {
      hull([
        [.187, .105, .12, .683],
        [.482, .276, .28, .779],
        [.872, .354, .194, .878],
        [1.114, .231, .108, .803],
        [1.319, .021, .013, .72]
      ], ice);
      hull([
        [.468, .054, .076, .895],
        [.744, .243, .145, 1.006],
        [.995, .193, .111, 1.005],
        [1.289, .011, .026, .766]
      ], paint);
      shield(1.085, .955, .197, .279, '#31526d');
      for (const s of sides) {
        fender(.553 * s, zf, rf, tf, paint, -1.326, 1.194);
        for (const y of [.276, .442]) {
          tube(body, [.119 * s, y, .332], [.512 * s, rf, zf], .036, iron);
          tube(body, [.223 * s, y + .177, .694], [.512 * s, rf, zf], .038, rim)
        }
        tube(body, [.31 * s, .695, .692], [.553 * s, .525, .892], .054, paint, 'chrome', true);
        hull([
          [.281, .036, .024, .844, .265 * s],
          [.634, .176, .067, .814, .427 * s],
          [.869, .201, .065, .81, .524 * s],
          [.983, .022, .021, .918, .781 * s]
        ], paint);
        lightBox(body, s * .449, .819, 1.004, .381, .052, .041, blueLED).rotation.y = s * .339;
        lightBox(body, s * .242, .78, 1.068, .216, .052, .052, lamp).rotation.z = s * .356
      }
    } else if (bolt) {
      hull([
        [.149, .111, .077, .735],
        [.349, .239, .356, .683],
        [.497, .293, .299, .736],
        [.572, .293, .166, .952],
        [.778, .33, .198, 1.066],
        [1.098, .247, .111, .995],
        [1.259, .026, .023, .899]
      ], paint);
      shield(1.126, .995, .246, .319, '#424465');
      for (const s of sides) {
        hull([
          [.21, .023, .036, .333, .17 * s],
          [.377, .076, .127, .452, .234 * s],
          [.529, .096, .178, .672, .275 * s],
          [.891, .041, .106, .989, .313 * s],
          [1.109, .013, .019, .998, .207 * s]
        ], trim);
        lightBox(body, .176 * s, 1.022, 1.132, .227, .056, .063, ice).rotation.set(-.12, s * .431, s * .359);
        block(body, .369 * s, .662, .615, .026, .082, .226, iron, 'silk', false, .013).rotation.x = -.483;
        tube(body, [.24 * s, .282, -.317], [.268 * s, .263, -1.506], .075, iron, 'chrome', true, 14, .096);
        band(body, .268 * s, .263, -1.507, .09, .023, rim);
        band(body, .268 * s, .263, -1.517, .063, .011, '#ff7842', 'neon');
        tube(body, [.214 * s, .774, -1.49], [.398 * s, .972, -1.832], .027, iron)
      }
      block(body, 0, .96, -1.842, 1.046, .078, .196, paint);
      checker(body, 0, .943, -1.947, 22, .035)
    } else {
      for (const [z, r, t] of [
          [zf, rf, tf],
          [zr, rr, tr]
        ]) {
        for (const s of sides) {
          const x = s * (t + .03);
          band(body, x, r, z, r - .064, .049, iron).rotation.y = PI / 2;
          band(body, x + s * .047, r, z, r - .064, .013, blueLED, 'neon').rotation.y = PI / 2;
          const sign = z > 0 ? 1 : -1;
          tube(body, [s * .147, .416, .332 * sign], [x, r, z - sign * (r - .058)], .061, paint, 'paint', true);
          curve(body, [
            [x, r + .264, z, .064],
            [x, .798, z - sign * .203, .074],
            [s * .137, .661, .241 * sign, .041]
          ], iron, 'chrome', true)
        }
      }
      hull([
        [.147, .023, .061, .357],
        [.372, .18, .257, .523],
        [.541, .22, .223, .81],
        [.765, .279, .173, .994],
        [1.12, .136, .098, 1.03],
        [1.27, .023, .017, .978]
      ], dark);
      shield(1.135, 1.001, .19, .244, '#575297');
      for (const s of sides) {
        hull([
          [.202, .017, .037, .521, .173 * s],
          [.397, .081, .164, .59, .198 * s],
          [.646, .07, .141, .931, .28 * s],
          [1.118, .024, .026, 1.078, .19 * s]
        ], paint);
        curve(body, [
          [.211 * s, .374, .263, .018],
          [.271 * s, .573, .397, .018],
          [.326 * s, .969, .722, .024],
          [.144 * s, 1.016, 1.188, .011]
        ], blueLED, 'neon');
        hull([
          [-1.85, .022, .011, 1.018, .399 * s],
          [-1.599, .058, .072, .838, .362 * s],
          [-1.398, .032, .073, .733, .242 * s],
          [-1.147, .025, .051, .692, .178 * s],
          [-.793, .012, .012, .714, .155 * s]
        ], paint);
        curve(body, [
          [.404 * s, 1.019, -1.843, .021],
          [.395 * s, .825, -1.609, .023],
          [.247 * s, .694, -1.386, .013]
        ], '#ff82f5', 'neon');
        const core = group(body, 'Pulse', s * .191, .537, -.234);
        core.rotation.y = s * PI / 2;
        tube(core, [0, 0, 0], [0, 0, .08], .171, dark, 'chrome', true, 20);
        band(core, 0, 0, .087, .139, .018, blueLED, 'neon');
        band(core, 0, 0, .089, .078, .012, '#ff82f5', 'neon');
        orb(core, 0, 0, .092, .05, .05, .026, ice, 'neon')
      }
      lightBox(body, 0, .99, 1.222, .211, .051, .063, ice)
    }
  }
  pack(body);
  if (!base) pack(bar);
  const wheelF = base?.wheelF || wheels.find(a => a.front).wheel,
    wheelR = base?.wheelR || wheels.find(a => !a.front).wheel;
  let phase = 0,
    travel = 0,
    direction = 0;

  function spin(d, pedalDistance = d) {
    for (const item of wheels) {
      item.wheel.rotation.x = d / item.r;
      if (item.front) item.wheel.rotation.y = direction
    }
    if (!bike) return;
    phase = pedalDistance / 1.633;
    for (const crank of bearings) crank.rotation.x = phase;
    for (const {
        tread,
        s,
        y,
        z,
        arm,
        at
      }
      of cranks) {
      tread.position.y = y + s * arm * cos(phase);
      tread.position.z = z + s * arm * sin(phase);
      at[1] = tread.position.y + .021;
      at[2] = tread.position.z
    }
  }

  function animate(distance, steer = 0, bump = 0) {
    if (base) return base.animate(distance, steer, bump);
    travel = distance;
    direction = steer;
    bar.rotation.y = steer;
    spring.position.y = bump;
    spin(distance)
  }
  const custom = base?.custom || rideHardware(spring, [body, bar, rear, ...wheels.map(w => w.wheel)], pose, paint, compact);

  function applyKit(loadout = {}) {
    custom.apply(loadout);
    if (base) {
      const occupied = !!loadout.boy;
      rear.visible = occupied;
      custom.parts.sound.position.set(0, occupied ? -.055 : 0, occupied ? -.14 : 0);
      custom.parts.engine.position.set(0, occupied ? -.064 : 0, occupied ? .25 : 0);
      custom.parts.tank.position.z = occupied ? .431 : 0
    }
  }
  applyKit(kit);
  // 动画使用绝对进度。舞台与外层定位节点分离，反复预览、跳过均不累计变换。
  const sparks = group(root, 'Arrival glints');
  sparks.visible = false;

  function glints() {
    for (let k = 0; k < 12; k++) {
      const a = TAU * k / 12,
        r = 1.08 + .31 * (k % 3),
        x = r * cos(a),
        z = r * sin(a) - .166,
        y = .19 + (k % 5) * .188;
      const color = k % 3 === 0 ? ice : k % 3 === 1 ? trim : paint;
      if (wave) band(sparks, x, y, z, .051 + .021 * (k % 3), .011, color, 'neon', 12);
      else if (tandem || cargo || dune) orb(sparks, x, y, z, .046, tandem ? .087 : .045, .032, color, 'neon', false, 8).rotation.z = a;
      else {
        const p = group(sparks, 'Spark', x, y, z);
        p.rotation.y = a;
        orb(p, 0, 0, 0, .019, .125, .021, color, 'neon', false, 8);
        orb(p, 0, 0, 0, .075, .018, .016, color, 'neon', false, 8)
      }
    }
    pack(sparks)
  }

  function reveal(t) {
    t = clamp(t);
    const q = 1 - smooth(t),
      lift = sin(PI * t),
      arc = sin(TAU * t) * lift,
      hit = sin(3 * PI * t) * lift * lift;
    let x = 0,
      y = 0,
      z = 0,
      pitch = 0,
      yaw = 0,
      roll = 0,
      scale = 1;
    if (t < 1) switch (id) {
      case 'mint':
        z = -1.78 * q;
        y = .263 * abs(sin(TAU * t)) * q;
        pitch = -.109 * arc;
        yaw = .296 * q;
        break;
      case 'petal':
        yaw = TAU * q;
        x = .473 * arc;
        y = .255 * lift * lift;
        roll = -.189 * arc;
        break;
      case 'cargo':
        x = -1.68 * q + .14 * hit;
        z = -.41 * q;
        yaw = .833 * q + .126 * arc;
        roll = .091 * hit;
        break;
      case 'wave':
        x = 1.362 * q - .254 * lift;
        z = -1.675 * q;
        y = .18 * lift;
        pitch = -.146 * arc;
        yaw = -.61 * q;
        roll = .084 * arc;
        break;
      case 'rook':
        pitch = -.483 * lift * lift;
        yaw = -.546 * q;
        z = -1.557 * q;
        y = .062 * max(0, hit);
        break;
      case 'dune':
        y = .733 * lift;
        pitch = -.243 * arc;
        yaw = -1.19 * lift;
        roll = .267 * lift;
        z = -2.219 * q;
        break;
      case 'rally':
        x = .749 * q;
        z = -2.493 * q;
        y = .39 * q + .14 * abs(hit);
        pitch = .158 * hit;
        yaw = -.414 * q;
        break;
      case 'ray':
        x = -2.377 * q;
        z = .427 * lift;
        yaw = 1.51 * q - .419 * lift;
        roll = -.129 * lift;
        y = .184 * lift;
        break;
      case 'bolt':
        z = -3.226 * q;
        x = 1.865 * q - .567 * lift;
        yaw = -1.047 * q + .437 * arc;
        roll = .464 * lift * lift;
        break;
      case 'nova':
        y = 1.839 * q + .093 * hit;
        yaw = -TAU * q;
        scale = 1 - .71 * q;
        roll = -.099 * arc;
        break
    }
    stage.rotation.set(pitch, yaw, roll, 'YXZ');
    stage.scale.setScalar(scale);
    // 根据各个轮心补偿抬头和侧倾时的落地点。
    let clearance = 0;
    for (const item of wheels) {
      const p = item.wheel.position;
      clearance = max(clearance, item.r - p.x * sin(roll) - p.y * cos(pitch) * cos(roll) + p.z * sin(pitch) * cos(roll))
    }
    stage.position.set(x, y + clearance * scale, z);
    if (!base) spin(travel + z, travel);
    sparks.visible = !!model && t > .21 && t < .97;
    if (sparks.visible) {
      if (!sparks.children.length) glints();
      const f = (t - .21) / .76;
      sparks.position.set(x, .743 * f, z);
      sparks.scale.set(.574 + .79 * f, sin(f * PI), .574 + .79 * f);
      sparks.rotation.y = f * (nova ? -3.456 : 1.072)
    } else {
      sparks.position.set(0, 0, 0);
      sparks.scale.setScalar(1);
      sparks.rotation.y = 0
    }
  }
  animate(0);
  return {
    root,
    stage,
    spring,
    bar,
    seat,
    pose,
    wheelF,
    wheelR,
    animate,
    reveal,
    custom,
    applyKit,
    threeWheels: wheels.length === 3
  }
}

if (typeof module === 'object' && module.exports) module.exports = {
  cityFleet
};

;
