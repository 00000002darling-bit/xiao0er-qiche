// src/errandArt.js

// 任务小剧场。所有道具均为本地三维实体；不改动 root 的位姿或显隐。
// 同一任务类型建议复用实例。人物脚底为零点，riding 以座垫上表面为零点。
function makeErrandArt(kind) {
  const root = group(null, 'Errand.' + kind),
    sides = [-1, 1],
    night = '#3b334e',
    milk = '#fff6e6',
    gold = '#ffc548',
    navy = '#263e65',
    pool = '#25cabd',
    hot = '#f35760';
  const ball = (p, x, y, z, w, h, d, c, n = 10) => orb(p, x, y, z, w, h, d, c, 'silk', false, n);
  const round = (p, x, y, z, w, h, d, r, c) => softBox(p, x, y, z, w, h, d, r, c, 'silk', false, 16);
  const stroke = (p, pts, c) => sweep(p, pts, c, 'silk', false, 7, 2);

  function star(p, x, y, z, size, c) {
    const shape = [];
    for (let k = 0; k < 10; k++) {
      const a = PI / 2 + k * PI / 5,
        b = size * (k % 2 ? .465 : 1);
      shape.push([x + cos(a) * b, y + sin(a) * b, z])
    }
    return patch(p, shape, c, 'unlit', false, .01)
  }

  function iconBolt(p, x, y, z, r, c) {
    const pts = [
      [-.08, .5],
      [.32, .5],
      [.04, .09],
      [.37, .09],
      [-.23, -.54],
      [-.058, -.063],
      [-.34, -.063]
    ];
    for (const tri of [
        [0, 1, 2, 5, 6],
        [2, 3, 4, 5]
      ]) patch(p, tri.map(i => [x + pts[i][0] * r, y + pts[i][1] * r, z]), c, 'unlit', false, 0)
  }

  function sign(p, x, y, z, w, h, text, bg, fg, stamp = false) {
    const W = h / w > .66 ? 192 : 512,
      H = Math.round(W * h / w);
    return decal(p, x, y, z, w, h, (ctx, W, H) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = fg;
      ctx.font = '900 ' + Math.floor(min(.79 * H, .957 * W / text.length)) + 'px "Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif';
      if (stamp) {
        ctx.lineWidth = 4;
        ctx.strokeStyle = fg;
        ctx.strokeRect(7, 7, W - 14, H - 14)
      }
      ctx.fillText(text, W / 2, H * .545, W * .95)
    }, W, H);
  }
  // 五官直接绘在圆润的颊面上，表情只在眨眼和任务状态变化时更新。
  function face(p, person, silver) {
    const tex = canvasTexture(makeCanvas(384, 300)),
      ctx = tex.image.getContext('2d');
    const brown = '#4a2d3b',
      peach = person === 'grandpa' ? '#ffd7b6' : '#ffe0c8',
      junior = person === 'child';
    shell(p, [
        [-.238, .008, .01, .074],
        [-.231, .086, .088, .062],
        [-.192, .184, .173, .043],
        [-.12, .246, .222, .027],
        [.008, .253, .233, .013],
        [.126, .226, .209],
        [.198, .161, .162],
        [.241, .008, .01]
      ], peach, toon('skin', tex), true, 32, 2, .86,
      (x, y, z, a) => [x, y, z, peach, z < .02 ? .001 : .5 + x / .555, .5 + y / .43]);
    let last = '';
    return (t, m) => {
      const sad = person === 'grandma' && m === 'wait',
        happy = m === 'thanks',
        blink = t % 3.24 > 3.13;
      const id = sad * 4 + happy * 2 + blink;
      if (id === last) return;
      last = id;
      ctx.clearRect(0, 0, 384, 300);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      function dot(x, y, a, b, c) {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.ellipse(x, y, a, b, 0, 0, TAU);
        ctx.fill()
      }

      function line(d, c, w) {
        ctx.lineWidth = w;
        ctx.strokeStyle = c;
        ctx.stroke(new Path2D(d))
      }
      ctx.save();
      ctx.translate(192, 163);
      for (let s of sides) {
        ctx.save();
        ctx.scale(s, 1);
        dot(109, 48, 28, 12, '#ff968480');
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.moveTo(94 + 10 * i, 45);
          ctx.lineTo(91 + 10 * i, 52);
          ctx.strokeStyle = '#ef9784';
          ctx.lineWidth = 2;
          ctx.stroke()
        }
        line(sad ? 'M38 -44Q65 -22 94 -28' : 'M37 -33 Q59 -54 91 -42', junior ? '#794137' : silver, junior ? 7 : 13);
        if (happy || blink || person === 'grandpa') line(blink ? 'M43 9Q64 19 87 9' : 'M42 14 Q63 -13 86 11', brown, 8);
        else if (sad) line('M79 -3L52 10L80 18', brown, 8);
        else if (junior) {
          dot(64, 7, 34, 35, '#fffbef');
          dot(63, 5, 24, 34, brown);
          dot(63, 21, 18, 14, '#bf6040');
          dot(64, 4, 13, 20, '#322738');
          dot(64 - s * 9, -7, 8, 8, 'white');
          dot(64 + s * 9, 20, 3, 3, 'white');
          line('M30 -8Q52 -33 92 -20L102 -26', brown, 9)
        } else {
          dot(62, 6, 9, 17, brown);
          dot(60, 0, 3, 3, '#fff9e4')
        }
        if (!junior) {
          line('M106 20L123 16 M105 27L119 28', '#c58574', 2.8)
        }
        ctx.restore()
      }
      if (happy || junior && !blink && m === 'wait') {
        ctx.fillStyle = '#863c4c';
        ctx.fill(new Path2D('M-24 62Q0 66 24 62Q21 97 0 96Q-19 96 -24 62'));
        dot(0, 87, 13, 7, '#ff8b89')
      } else line(sad ? 'M-18 76Q-7 66 1 73Q12 69 19 76' : 'M-18 65Q0 86 19 65', '#923e46', 5);
      ctx.restore();
      tex.needsUpdate = true;
    }
  }

  function people() {
    const child = kind === 'child',
      nana = kind === 'grandma',
      farmer = kind === 'grandpa',
      skin = farmer ? '#ffd7b6' : '#ffe0c8';
    const hair = child ? '#6d3f34' : nana ? '#cbc4d8' : '#e8e1d6',
      hair2 = child ? '#954f3a' : nana ? '#f3e8ef' : '#fff4de';
    const coat = child ? '#31517c' : nana ? '#a971ae' : '#6ca291',
      trim = child ? '#ee5352' : nana ? '#ffe1ae' : '#e87b4e',
      pants = farmer ? '#455471' : child ? '#334264' : '#5d486f';
    const base = group(root, 'Pelvis'),
      body = group(base, 'Spine'),
      out = group(body, 'Costume'),
      head = group(body, 'Head', 0, .563, .005),
      limbs = [];
    const shade = shadow(root, 0, .012, .97, .64, .28),
      draw = face(head, kind, hair2);
    shell(out, [
      [-.081, .006],
      [-.065, .138, .12],
      [-.005, .153, .125],
      [.174, .135, .095],
      [.264, .16, .113],
      [.324, .11, .083],
      [.342, .018]
    ], coat, 'silk', true, 20, 2, .8);
    ball(out, 0, .345, .006, .082, .089, .072, skin);
    for (let s of sides) {
      ball(head, s * .248, -.061, -.005, .041, .054, .036, skin);
      ball(head, s * .267, -.058, .017, .016, .032, .014, '#f2a698');
      patch(out, [
        [s * .119, .312, .064],
        [0, .309, .108],
        [s * .065, .214, .117],
        [s * .12, .264, .082]
      ], milk);
      if (!farmer)
        for (let i = 0; i < 2; i++) ball(out, s * .056, .071 + .067 * i, .116, .014, .014, .008, gold, 8);
    }
    // 发旋、耳侧发束和束发形状各不相同，背后跟车也能认出乘客。
    ball(head, 0, .028, -.078, .28, .259, .222, hair, 20);
    ball(head, 0, .139, -.012, .276, .154, .22, hair, 20);
    for (let s of sides) {
      const turn = ball(head, s * .225, .071, .106, .063, .156, .071, hair, 13);
      turn.rotation.z = s * .21;
      if (child) {
        const bun = ball(head, s * .254, -.068, -.144, .116, .147, .112, hair, 14);
        bun.rotation.z = s * .24;
        for (let j of sides) ball(head, s * .265, .037, -.082 + j * .052, .046, .052, .075, trim).rotation.x = j * .4;
        ball(head, s * .296, .033, -.078, .03, .031, .035, gold);
      } else {
        for (let j = 0; j < 3; j++) ball(head, s * (.13 + j * .047), .164 - j * .074, .115, .103 - j * .014, .097, .075, hair, 12);
      }
    }
    if (child) {
      for (let j = -2; j <= 2; j++) {
        const x = .084 * j;
        stroke(head, [
          [x * .8, .234, .085, .042],
          [x, .167, .173 - x * x * 1.23, .069, .05],
          [x - .016, .082 + abs(x) * .16, .213 - x * x * 1.27, .052, .042],
          [x - .032, .062 + abs(x) * .12, .235 - x * x * 1.4, .002]
        ], hair)
      }
      // 小黄帽、红蝴蝶结、硬壳双肩书包与反光星。
      ball(head, 0, .25, -.014, .258, .12, .244, '#ffbd35', 20);
      ball(head, 0, .23, .045, .298, .028, .307, '#ffcc47', 20);
      ball(head, 0, .263, -.009, .256, .03, .243, '#df7b3a', 20);
      ball(head, 0, .367, -.012, .026, .018, .026, '#f6a635');
      star(head, 0, .283, .24, .05, milk);
      for (const s of sides) {
        ball(out, .045 * s, .257, .122, .057, .04, .025, hot).rotation.z = s * .2;
        stroke(out, [
          [.118 * s, .045, .084, .018],
          [.128 * s, .22, .086, .021],
          [.122 * s, .314, .058, .022],
          [.121 * s, .314, -.056, .021],
          [.12 * s, .241, -.143, .021]
        ], trim);
      }
      ball(out, 0, .252, .139, .025, .029, .021, '#db3645');
      round(out, 0, .136, -.154, .283, .332, .136, .041, '#a2324a');
      round(out, 0, .138, -.175, .283, .326, .144, .041, '#eb414c');
      round(out, 0, .181, -.247, .266, .221, .043, .022, '#ff6662');
      round(out, 0, .074, -.271, .062, .048, .012, .004, '#ffd371');
      round(out, 0, .149, -.27, .206, .017, .012, .004, milk);
      star(out, 0, .217, -.282, .043, '#ffe592');
      shell(out, [
        [-.074, .007],
        [-.073, .186, .14],
        [-.045, .182, .136],
        [.045, .147, .122]
      ], pants, 'silk', false, 20, 1);
    } else if (nana) {
      ball(head, 0, .243, -.201, .139, .127, .132, hair, 15);
      const hairBand = ring(head, 0, .186, -.178, .12, .014, trim, 'silk', false, 15, 5);
      hairBand.rotation.x = PI / 2 - .47;
      for (const s of sides) {
        const lock = ball(head, s * .077, .17, .153, .137, .075, .095, hair2, 15);
        lock.rotation.z = -s * .48;
        const lens = ring(head, s * .094, -.025, .245, .077, .0065, '#733e53', 'silk', false, 20, 6);
        lens.rotation.y = s * .198;
        rod(head, [s * .17, -.026, .231], [s * .263, -.035, .04], .005, '#773546', 'silk', false, 6);
        ball(head, s * .256, -.115, .044, .017, .024, .017, '#fff3c2');
      }
      stroke(head, [
        [-.019, -.022, .259, .005],
        [0, -.014, .263, .005],
        [.019, -.022, .259, .005]
      ], '#773546');
      ball(out, 0, .304, 0, .166, .062, .116, trim, 14);
      stroke(out, [
        [.128, .307, .076, .045, .022],
        [.079, .205, .101, .046, .021],
        [.103, .102, .102, .041, .016]
      ], trim);
      for (let i = 0; i < 6; i++) ball(out, .103 + .027 * cos(i * TAU / 6), .247 + .026 * sin(i * TAU / 6), .132, .017, .017, .012, '#e97772', 7);
      ball(out, .103, .247, .144, .018, .018, .012, '#ffd357');
    } else {
      ball(head, 0, .21, -.008, .405, .041, .392, '#edae52', 22);
      ball(head, 0, .216, -.009, .398, .035, .38, '#ffdb80', 22);
      shell(head, [
        [.205, .278, .266],
        [.265, .257, .246],
        [.341, .221, .214],
        [.365, .177, .177],
        [.368, .012]
      ], '#f7c46b', 'silk', false, 24, 2);
      shell(head, [
        [.238, .27, .262],
        [.284, .256, .245]
      ], '#d55943', 'silk', false, 24, 1);
      for (const s of sides) {
        ball(head, s * .057, -.073, .252, .078, .035, .04, hair2, 12).rotation.z = s * .173;
        round(out, s * .101, .231, .092, .036, .155, .04, .012, pants);
        ball(out, s * .104, .218, .13, .015, .015, .009, gold)
      }
      ball(head, 0, -.051, .262, .035, .032, .027, '#efae86');
      round(out, 0, .103, .092, .216, .236, .076, .032, pants);
      for (let s of sides) stroke(out, [
        [s * .103, .295, -.073, .015, .009],
        [s * .029, .192, -.107, .02, .01],
        [-s * .1, .043, -.104, .016, .011]
      ], pants);
      round(out, 0, .111, .134, .152, .091, .011, .004, '#687c91');
      ball(out, 0, .307, .002, .163, .042, .117, trim, 14);
      patch(out, [
        [-.094, .314, .114],
        [.092, .314, .114],
        [.007, .228, .151]
      ], trim);
    }
    pack(out);
    pack(head);
    for (const s of sides) {
      const arm = group(body, 'Wave', s * .149, .26, 0),
        leg = group(base, 'Hip', s * .084, 0, 0),
        upper = group(leg, 'Thigh'),
        lower = group(leg, 'Knee', 0, -.175, 0);
      stroke(arm, [
        [0, .034, 0, .001],
        [s * .004, 0, 0, .064],
        [s * .022, -.13, .018, .057],
        [s * .013, -.214, .061, .044]
      ], coat);
      rod(arm, [s * .016, -.19, .046], [s * .012, -.226, .065], .054, child ? milk : trim, 'silk', false, 9);
      ball(arm, s * .012, -.259, .079, .055, .063, .049, skin);
      ball(arm, -s * .026, -.242, .109, .024, .037, .022, skin);
      rod(upper, [0, .019, 0], [0, -.181, 0], .065, pants, 'silk', false, 10, .053);
      ball(upper, 0, -.175, 0, .053, .055, .053, pants);
      rod(lower, [0, .004, 0], [0, -.158, 0], .052, child ? milk : pants, 'silk', false, 10, .045);
      if (child) rod(lower, [0, -.019, 0], [0, -.037, 0], .053, trim, 'silk', false, 10);
      round(lower, 0, -.16, .031, .124, .089, .192, .041, child ? '#8c3940' : night);
      round(lower, 0, -.194, .031, .127, .023, .194, .01, child ? '#fcb66f' : '#be8468');
      pack(arm);
      pack(upper);
      pack(lower);
      limbs.push({
        s,
        arm,
        leg,
        lower
      });
    }
    let old = '';
    return (t, m) => {
      const ride = m === 'riding',
        fall = nana && m === 'wait',
        joy = m === 'thanks',
        move = m === 'run',
        u = sin(t * 3.5),
        step = sin(t * 10);
      base.position.y = ride ? .078 : fall ? .098 : .38 + (move ? .023 * abs(step) : 0);
      body.position.y = ride ? 0 : .005 * u;
      body.rotation.x = fall ? -.23 : joy ? .18 + .12 * u : ride ? .043 + .024 * u : move ? .197 : 0;
      body.rotation.z = fall ? .14 : ride ? .037 * sin(3 * t) : .027 * u;
      head.rotation.set(fall ? .133 : joy ? -.086 : ride ? -.028 : -.07, ride ? .154 * sin(t * 1.96) : .087 * sin(t * 2.06), fall ? -.2 : .076 * sin(t * 2.1));
      shade.visible = !ride;
      shade.position.z = fall ? .123 : 0;
      for (const {
          s,
          arm,
          leg,
          lower
        }
        of limbs) {
        const wave = !ride && !move && (joy || !nana && s === 1 || fall && s === -1);
        arm.rotation.order = 'ZXY';
        arm.rotation.z = s * (wave ? 2.192 + .276 * sin(t * 8.75 + s) : ride ? .086 : fall ? .62 : .164);
        arm.rotation.x = wave ? -.22 : ride ? -1.296 : fall ? .22 : move ? s * step * .747 : -.15;
        leg.rotation.order = 'YXZ';
        leg.rotation.y = s * (ride ? .942 : fall ? .21 : .066);
        leg.rotation.x = ride ? -1.48 : fall ? -1.893 : move ? s * step * .68 : 0;
        lower.rotation.x = ride ? 1.564 + .067 * sin(t * 5 + s) : fall ? .457 : move ? .42 * max(0, step * s) : 0;
        lower.rotation.y = ride ? -s * .42 : 0;
      }
      const code = m + Number(t % 3.24 > 3.13);
      if (code !== old) {
        draw(t, m);
        old = code
      }
    }
  }

  function pig() {
    const torso = group(root, 'Belly'),
      meat = group(torso, 'Saddle'),
      head = group(torso, 'Snout', 0, .621, .351),
      legs = [],
      stars = group(root, 'Stars', 0, 1.171, .34);
    const skin = '#ffae9f',
      ear = '#f47771',
      dark = '#763f55';
    shadow(root, 0, 0, 1.48, 1.89, .32);
    orb(meat, 0, .478, -.139, .494, .397, .63, skin, 'silk', true, 18);
    ball(meat, 0, .371, -.161, .452, .32, .598, '#ffcab0', 14);
    // 头巾在追逐的背视角有鲜明的对比色。
    ball(meat, 0, .558, .155, .455, .34, .256, '#25b8c0', 16);
    for (const s of sides) {
      stroke(meat, [
        [0, .78, .084, .091],
        [s * .141, .873, -.217, .107, .032],
        [s * .207, .897, -.492, .094, .027],
        [s * .267, .862, -.56, .052, .024]
      ], '#39bfcb');
      ball(meat, .317 * s, .73, -.299, .083, .027, .102, '#ff8378', 11).rotation.z = -s * .638;
    }
    ball(meat, 0, .858, -.051, .097, .075, .085, pool);
    const tail = group(torso, 'Tail', 0, .564, -.698);
    stroke(tail, [
      [0, 0, 0, .032],
      [.067, .061, -.094, .027],
      [.084, .156, -.12, .026],
      [-.019, .18, -.139, .025],
      [-.064, .103, -.161, .024],
      [.014, .078, -.185, .021],
      [.093, .099, -.204, .016]
    ], ear);
    orb(head, 0, 0, 0, .492, .351, .37, skin, 'silk', true, 20);
    ball(head, 0, -.105, .301, .202, .124, .099, ear, 14);
    ball(head, 0, -.097, .341, .185, .107, .076, '#ff9885', 15);
    for (let s of sides) {
      const side = group(head, 'Ear', s * .315, .191, -.012);
      side.rotation.z = -s * .594;
      shell(side, [
        [-.071, .068, .039],
        [.071, .147, .061],
        [.193, .109, .042, .016],
        [.267, .023, .009, .071]
      ], ear, 'silk', false, 12, 2);
      patch(side, [
        [-.084, .082, .055],
        [0, .209, .074],
        [.09, .075, .054],
        [0, .017, .054]
      ], '#c74f61');
      ball(head, s * .08, -.097, .415, .03, .044, .011, dark, 9);
      ball(head, s * .325, -.09, .26, .079, .035, .021, '#f37975').rotation.y = s * .581;
      stroke(head, [
        [s * .166, .138, .307, .013],
        [s * .244, .172, .24, .016],
        [s * .304, .172, .195, .008]
      ], dark);
    }
    const eyes = group(head, 'Eyes'),
      spirals = group(head, 'Spirals');
    for (let s of sides) {
      for (const e of [eyes, spirals]) {
        const eye = group(e, 'Eye', s * .241, .044, .321);
        eye.rotation.y = s * .46;
        if (e === eyes) {
          ball(eye, 0, 0, .006, .061, .076, .026, night, 12);
          ball(eye, -.015, .029, .029, .017, .02, .007, milk, 7);
        } else {
          ball(eye, 0, 0, .008, .097, .091, .029, milk, 10);
          stroke(eye, Array.from({
            length: 27
          }, (_, i) => [.0033 * i * cos(.48 * i), .0033 * i * sin(.48 * i), .04, .01]), night);
        }
      }
      for (let z of [-1, 1]) {
        const leg = group(root, 'Trot', .244 * s, .394, .351 * z - .094);
        rod(leg, [0, 0, 0], [0, -.31, .011], .115, skin, 'silk', false, 10, .087);
        round(leg, 0, -.335, .022, .192, .112, .214, .043, dark);
        pack(leg);
        legs.push({
          leg,
          s: s * z
        });
      }
    }
    const orbit = [];
    for (let j = 0; j < 4; j++) {
      const k = group(stars, 'Star'),
        size = j % 2 ? .071 : .125;
      star(k, 0, 0, 0, size, '#eb7829');
      star(k, 0, 0, .009, size * .82, j % 2 ? milk : '#ffe347');
      pack(k);
      orbit.push(k)
    }
    pack(tail);
    pack(meat);
    pack(eyes);
    pack(spirals);
    // pack 头部结构时保留两套独立的眼部网格。
    head.remove(eyes, spirals);
    pack(head);
    head.add(eyes, spirals);
    return (t, m) => {
      const dazed = m === 'dizzy',
        run = m === 'run',
        v = sin(t * 16),
        w = sin(t * 3.65);
      stars.visible = spirals.visible = dazed;
      eyes.visible = !dazed;
      torso.position.y = dazed ? 0 : run ? .086 * abs(v) : .013 * w;
      torso.scale.y = dazed ? .764 + .028 * w : 1;
      head.rotation.set(dazed ? -.158 : run ? .059 * v : -.076, dazed ? .253 * w : run ? .088 * v : .107 * w, dazed ? .178 + .12 * w : .054 * w);
      tail.rotation.z = .54 * sin(t * 10);
      for (const {
          leg,
          s
        }
        of legs) {
        leg.rotation.x = run ? .746 * v * s : 0;
        leg.rotation.z = dazed ? s * .442 : 0
      }
      if (dazed) orbit.forEach((k, i) => {
        let a = i * PI * .5 + 4.23 * t;
        k.position.set(.468 * sin(a), -.182 + .105 * cos(a), .337 * cos(a));
        k.rotation.z = t * 3 + i
      })
    }
  }

  function cell() {
    const cargo = group(root, 'Capsule'),
      core = group(cargo, 'Body'),
      glow = group(cargo, 'Spark');
    shadow(root, 0, 0, 1.53, 1.21, .25);
    round(core, 0, 0, 0, .92, 1.238, .735, .128, '#90491d');
    round(core, 0, .018, 0, .914, 1.212, .746, .128, gold);
    round(core, 0, .021, 0, .892, .932, .793, .12, '#15616f');
    round(core, 0, .008, 0, .927, .856, .742, .121, '#13b3ba');
    round(core, 0, .64, 0, .435, .221, .406, .059, '#b86e31');
    round(core, 0, .69, 0, .414, .131, .418, .039, '#ffe479');
    for (let s of sides) {
      round(core, 0, s * .524, 0, .962, .178, .788, .061, '#ffb027');
      round(core, 0, s * .478, 0, .951, .055, .791, .023, '#ffe481');
      ring(core, 0, 0, s * .394, .354, .032, '#73fff7', 'unlit', false, 24, 6);
      ball(core, 0, 0, s * .403, .34, .34, .04, '#12546b', 14);
      let badge = group(core, 'Power', 0, 0, s * .45);
      if (s < 0) badge.rotation.y = PI;
      iconBolt(badge, 0, -.006, 0, .574, '#ee8b21');
      iconBolt(badge, 0, .02, .015, .536, '#ffe459');
      iconBolt(badge, -.006, .034, .019, .402, '#fff9c7');
      for (let j = -1; j <= 1; j++) box(core, .466 * s, .198 * j, 0, .021, .123, .405, '#83fff1', 'unlit');
      star(glow, s * .58, s * .349, .023, s === 1 ? .119 : .066, '#ffffe4');
      star(glow, s * .614, s * -.168, .046, s === 1 ? .051 : .093, '#72fff2');
    }
    // 轻透光晕在外壳后方，不覆盖闪电图标。
    const sprite = new T.Sprite(new T.SpriteMaterial({
      map: blob,
      color: 0x72fff4,
      transparent: true,
      opacity: .37,
      depthWrite: false,
      blending: T.AdditiveBlending
    }));
    sprite.position.z = -.11;
    cargo.add(sprite);
    pack(core);
    pack(glow);
    return t => {
      cargo.position.y = 1.064 + .094 * sin(t * 3.72);
      cargo.rotation.z = .097 * sin(t * 2);
      cargo.rotation.y = .64 * sin(t * 2.45);
      glow.rotation.z = .184 * sin(t * 3.1);
      glow.scale.setScalar(1 + .149 * sin(t * 7));
      sprite.scale.setScalar(2.13 + .24 * sin(t * 5.2));
    }
  }

  function ambulance() {
    const car = group(root, 'Rescue'),
      beacon = group(root, 'Blue'),
      flash = group(root, 'Orange'),
      doors = [];
    shadow(root, 0, 0, 3.597, 6.05, .42);
    const blue = '#2e779e',
      aqua = '#54d2db',
      glass = '#2d425d',
      white = '#fff9eb';
    round(car, 0, 1.45, -.43, 2.047, 2.156, 3.191, .161, white);
    round(car, 0, 1.539, -.419, 2.073, .31, 3.193, .072, aqua);
    round(car, 0, .721, -.419, 2.077, .185, 3.19, .049, blue);
    round(car, 0, 1.182, 1.152, 2.046, 1.629, 1.126, .183, white);
    round(car, 0, .856, 1.739, 2.065, 1.022, .629, .161, white);
    round(car, 0, 1.607, 1.325, 1.972, .94, .872, .156, glass);
    round(car, 0, 1.631, 1.342, 1.884, .765, .873, .128, '#609eb7');
    round(car, 0, 2.058, 1.241, 2.026, .205, 1.198, .078, white);
    round(car, 0, .871, 2.026, 1.114, .367, .106, .056, glass);
    for (let i = -1; i <= 1; i++) box(car, 0, .859 + .086 * i, 2.082, .867, .034, .011, blue);
    for (let s of sides) {
      round(car, 0, .391, 2.018 * s, 2.113, .217, .202, .065, glass);
      for (let z of [-1.229, 1.255]) {
        const hub = group(car, 'Hub', s * .959, .415, z);
        hub.rotation.y = s * PI / 2;
        ring(hub, 0, 0, 0, .299, .111, night, 'silk', false, 18, 6);
        rod(hub, [0, 0, .003], [0, 0, .097], .23, '#dbeaf1', 'silk', false, 14);
        rod(hub, [0, 0, .095], [0, 0, .116], .116, blue, 'silk', false, 10)
      }
      round(car, s * 1.033, 1.626, 1.385, .049, .641, .579, .022, glass);
      round(car, s * 1.057, 1.623, 1.382, .022, .531, .486, .01, '#76bacd');
      round(car, s * 1.039, 1.163, 1.209, .042, .053, .199, .018, blue);
      round(car, s * 1.032, .824, 1.469, .047, .151, .739, .021, aqua);
      round(car, s * 1.126, 1.611, 1.786, .139, .249, .097, .035, glass);
      rod(car, [s * .996, 1.452, 1.689], [s * 1.126, 1.613, 1.786], .024, glass, 'silk', false, 7);
      round(car, s * .798, .955, 2.014, .363, .248, .12, .059, '#fff3a5');
      round(car, s * .795, .823, 2.038, .329, .062, .065, .025, '#f2a34e');
      // 车厢两侧心电图与急救标志。
      let graphic = group(car, 'Medic', s * 1.048, 1.58, -.536);
      graphic.rotation.y = s * PI / 2;
      round(graphic, 0, .063, 0, 2.17, 1.039, .05, .02, white);
      round(graphic, -.654, .074, .04, .71, .71, .04, .019, aqua);
      stroke(graphic, [
        [-.943, .065, .071, .036],
        [-.816, .065, .071, .036],
        [-.736, .267, .071, .036],
        [-.601, -.126, .071, .036],
        [-.529, .065, .071, .036],
        [-.366, .065, .071, .036]
      ], white);
      sign(graphic, .355, .1, .048, 1.167, .556, '急救', white, blue);
      round(car, s * .785, 2.604, -1.69, .381, .148, .39, .064, s === 1 ? aqua : '#ff846e');
      round(car, s * .914, 1.096, -1.989, .123, .649, .179, .043, night);
      for (let j = -1; j <= 1; j++) box(car, s * .914, 1.11 + j * .185, -2.078, .097, .134, .029, j === 0 ? '#ffdf95' : '#f65b5a', 'unlit');
      // 后门转轴以局部 -Z 为车外方向。
      let door = group(root, 'Door', s * .823, .529, -2.053);
      round(door, -s * .411, .837, 0, .808, 1.681, .146, .038, blue);
      round(door, -s * .411, .837, -.04, .76, 1.622, .118, .033, white);
      round(door, -s * .411, 1.134, -.092, .625, .703, .106, .064, glass);
      round(door, -s * .411, 1.154, -.125, .552, .588, .085, .031, '#76bacd');
      box(door, -s * .411, .289, -.106, .759, .197, .028, aqua);
      box(door, -s * .411, .169, -.109, .761, .035, .027, blue);
      round(door, -s * .718, .659, -.128, .058, .214, .078, .019, glass);
      const heart = group(door, 'Heart', -s * .409, 1.133, -.177);
      for (let i of sides) ball(heart, i * .074, .043, 0, .106, .116, .029, '#ff515d', 12);
      patch(heart, [
        [-.178, .007, 0],
        [0, -.178, 0],
        [.178, .007, 0],
        [0, .075, 0]
      ], '#ff515d');
      stroke(heart, [
        [-.219, .025, -.036, .014],
        [-.105, .025, -.036, .014],
        [-.067, .095, -.036, .014],
        [.012, -.066, -.036, .014],
        [.063, .025, -.036, .014],
        [.208, .025, -.036, .014]
      ], white);
      pack(door);
      doors.push({
        s,
        door
      });
      for (let z of [-1.705, 1.241]) {
        const lamp = z < 0 ? 2.631 : 2.261;
        round(car, s * .412, lamp, z, .711, .179, .339, .062, s === 1 ? '#2470cb' : '#fb7641');
        softBox(s === 1 ? beacon : flash, s * .412, lamp + .013, z, .725, .196, .355, .063, s === 1 ? '#67ffff' : '#ffce58', 'unlit', false, 16)
      }
    }
    // 后门开启时露出带医护床的内舱和登车踏板。
    round(car, 0, 1.35, -2.029, 1.658, 1.729, .033, .012, glass);
    round(car, 0, .598, -2.068, 1.246, .166, .056, .024, aqua);
    round(car, 0, .757, -2.073, 1.14, .195, .053, .02, white);
    round(car, 0, .951, -2.072, .793, .181, .05, .018, '#baddeb');
    box(car, 0, .305, -2.108, 1.588, .087, .257, '#8695a3');
    let number = group(car, 'Service', 0, 2.322, -2.047);
    number.rotation.y = PI;
    sign(number, 0, 0, .082, .763, .19, '1 2 0', blue, milk);
    pack(car);
    pack(beacon);
    pack(flash);
    let openT = 0,
      open = false;
    return (t, m) => {
      beacon.visible = (t * 3) % 1 < .39;
      flash.visible = (t * 3 + .5) % 1 < .39;
      if (open !== (m === 'thanks')) {
        open = m === 'thanks';
        openT = t
      }
      for (let {
          s,
          door
        }
        of doors) door.rotation.y = -s * 1.43 * (open ? smooth((t - openT) * 2.24) : 0)
    }
  }

  function gate() {
    const school = kind === 'school',
      arch = group(root, 'Arch'),
      a = group(root, 'Light A'),
      b = group(root, 'Light B');
    const beam = school ? '#b94d47' : '#116e7a',
      body = school ? '#ffecd0' : '#d5f2ea',
      trim = school ? '#fbb562' : '#42dacd';
    for (let s of sides) {
      let post = group(arch, 'Pillar', s * 6.27, 0, 0);
      shadow(root, s * 6.27, 0, 4.512, 3.62, .32);
      box(post, 0, 3.981, 0, 1.396, 7.962, 1.536, body);
      box(post, 0, 1.358, 0, 1.661, 2.716, 1.725, beam);
      box(post, 0, .183, 0, 1.837, .366, 1.873, night);
      for (let y of [2.66, 7.408, 7.752]) box(post, 0, y, 0, 1.724, .196, 1.751, trim);
      box(post, 0, 6.906, 0, 1.511, .772, 1.65, beam);
      for (let j = 0; j < 5; j++) {
        const z = j * .41 + .58;
        box(post, 0, z, .864, 1.579, .034, .04, body);
        box(post, (-.4 + .8 * (j % 2)), z + .198, .864, .032, .376, .04, body)
      }
      if (school) {
        box(post, 0, 4.777, .791, .828, 2.93, .097, beam);
        for (let j = 0; j < 4; j++) sign(post, 0, 5.834 - .691 * j, .852, .68, .68, '樱丘小学' [j], beam, milk);
        box(post, 0, 8.64, 0, 1.493, 1.49, 1.651, body);
        shell(post, [
          [9.194, 1.006, .932],
          [9.36, .883, .871],
          [9.912, .16, .13],
          [9.962, .015]
        ], '#528796', 'silk', false, 12, 1, .34);
        rod(post, [0, 9.858, 0], [0, 11, 0], .036, gold);
        patch(post, [
          [0, 10.369, .047],
          [s * .885, 10.67, .047],
          [0, 10.944, .047]
        ], hot);
        for (let j = -1; j <= 1; j++) box(post, .309 * j, 8.617, .848, .212, .61, .07, '#6893a1');
      } else {
        round(post, 0, 4.686, .784, 1.133, 3.309, .178, .073, navy);
        round(post, 0, 4.684, .861, .943, 3.191, .099, .041, '#132d46');
        for (let j = 0; j < 5; j++) box(j % 2 === 0 ? a : b, 6.27 * s, 3.474 + j * .596, .934, .749, .326, .068, '#70fff1', 'unlit');
        round(post, 0, 8.142, 0, 1.824, 1.704, 1.944, .19, navy);
        ring(post, 0, 8.205, .986, .64, .071, gold, 'unlit', false, 20, 5);
        iconBolt(post, 0, 8.195, 1.048, .992, '#ffdc5f')
      }
    }
    // 立柱内缘 5.35 m，横梁最低 7.6 m，供起飞时通过。
    box(arch, 0, 8.328, 0, 11.75, 1.303, .961, beam);
    box(arch, 0, 7.673, 0, 11.775, .146, 1.051, trim);
    box(arch, 0, 9.014, 0, 11.775, .189, 1.113, trim);
    if (school) {
      round(arch, 0, 8.327, .394, 5.516, 1.383, .341, .112, '#ffcd70');
      sign(arch, 0, 8.327, .569, 5.255, 1.197, '樱 丘 小 学', beam, milk, true);
      // 钟楼钟面与指针。
      rod(arch, [0, 9.857, .202], [0, 9.857, .451], 1.088, navy, 'silk', false, 28);
      rod(arch, [0, 9.857, .453], [0, 9.857, .481], .935, milk, 'silk', false, 28);
      ring(arch, 0, 9.857, .515, 1.016, .064, gold, 'silk', false, 28, 5);
      for (let j = 0; j < 12; j++) {
        const r = TAU * j / 12;
        box(arch, .776 * sin(r), 9.857 + .776 * cos(r), .515, .057, j % 3 === 0 ? .218 : .118, .04, navy).rotation.z = -r
      }
      rod(arch, [0, 9.857, .56], [0, 10.529, .56], .042, navy);
      rod(arch, [0, 9.857, .57], [-.457, 9.652, .57], .061, beam);
      ball(arch, 0, 9.857, .61, .107, .107, .054, beam);
      for (const s of sides)
        for (let j = 0; j < 3; j++) {
          const x = s * (3.239 + j * .819);
          patch(arch, [
            [x - .36, 8.617, .551],
            [x, 8.001, .55],
            [x + .36, 8.617, .55]
          ], [gold, pool, '#ff9393'][j]);
          box(arch, x, 8.654, .542, .82, .055, .058, milk)
        }
    } else {
      round(arch, 0, 8.597, 0, 6.244, 1.952, 1.288, .21, navy);
      sign(arch, 0, 8.572, .654, 5.478, 1.226, '电 芯 站', navy, '#a2fff6', true);
      for (let s of sides)
        for (let j = 0; j < 3; j++) {
          const x = s * (3.666 + .623 * j);
          patch(j % 2 === 0 ? a : b, [
            [x - .22 * s, 8.317, .548],
            [x + .089 * s, 8.778, .548],
            [x + .362 * s, 8.778, .548],
            [x + .048 * s, 8.317, .548]
          ], '#70fff2', 'unlit');
          patch(j % 2 === 0 ? a : b, [
            [x - .22 * s, 8.317, .548],
            [x + .089 * s, 7.86, .548],
            [x + .362 * s, 7.86, .548],
            [x + .048 * s, 8.317, .548]
          ], '#70fff2', 'unlit')
        }
    }
    // 终点图样直接贴合地平面，不产生碰撞体。
    for (let j = 0; j < 20; j++)
      for (let i = 0; i < 2; i++)
        box(arch, -4.94 + j * .52, .029, .53 * i - .265, .519, .016, .528, (j + i) % 2 === 0 ? body : beam);
    pack(arch);
    pack(a);
    pack(b);
    return t => {
      a.visible = sin(t * 6) > .043;
      b.visible = sin(t * 6) < .65
    }
  }
  const pose = kind === 'pig' ? pig() : kind === 'cell' ? cell() : kind === 'ambulance' ? ambulance() : kind === 'school' || kind === 'station' ? gate() : people();
  pose(0, 'wait');
  return {
    root,
    pose
  }
}

;
