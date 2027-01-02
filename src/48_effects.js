// src/effects.js

function makeVFX(view, sim) {
  const {
    s
  } = sim, canvas = get('effects'), ctx = canvas.getContext('2d'), r = rng(71828);
  const puffs = [],
    lines = [],
    petals = [];
  let last = 0,
    flash = 0,
    color = '',
    puffTime = 0;
  for (let i = 0; i < 48; i++) lines.push([TAU * r(), r() * .381, r(), .43 + r() * 2.3]);
  for (let i = 0; i < 40; i++) petals.push([r(), r(), r() * TAU, r() * .86 + .31, r() * .945 + .2]);

  function resize() {
    const k = min(1.42, window.devicePixelRatio || 1);
    canvas.width = innerWidth * k;
    canvas.height = innerHeight * k;
    ctx.setTransform(k, 0, 0, k, 0, 0)
  }
  resize();

  const engine = group(view.moto.spring, 'Dust', .244, .218, -1.17);
  const sphere = new T.SphereGeometry(1, 8, 6);
  const proj = V();

  function screen(p, w, h) {
    const q = proj.copy(p).project(view.camera);
    return [(1 + q.x) * w * .5, (1 - q.y) * h * .5, q.z]
  }
  // 以轮轴与路面切线作透视基准。车轮边缘的短色带随轮速脉动。
  function streaks(w, h) {
    const yellow = s.drive.boost === 'yellow' && !s.kit.neon && !s.drive.burn,
      b = s.boost,
      air = s.jump;
    if (s.phase !== 'road' || s.menu > 0 || b < .12) return;
    ctx.save();
    ctx.globalAlpha = Math.min(.91, b);
    let glimmer = (sin(31 * s.t) + 1) * .06;
    for (const j of [-1, 1]) {
      const start = screen(roadPoint(s.d - .79, s.x + j * .219, air + .124), w, h);
      const end = screen(roadPoint(s.d - 1.01 - b * (yellow ? 1.91 : 1.174) - glimmer, s.x + j * .446 - s.lean * .46, air + .13), w, h);
      const mid = screen(roadPoint(s.d - 1.6, s.x + j * .291 - s.lean * .159, air + .124), w, h);
      let gr = ctx.createLinearGradient(start[0], start[1], end[0], end[1]);
      gr.addColorStop(0, '#fffef1');
      gr.addColorStop(.24, yellow ? '#fff59c' : '#cbfdff');
      gr.addColorStop(.53, yellow ? '#ffb12f' : '#5ceaff');
      gr.addColorStop(1, yellow ? '#ff982900' : '#56bfff00');
      ctx.strokeStyle = gr;
      ctx.lineCap = 'round';
      ctx.lineWidth = max(1, h * .008 * b);
      ctx.shadowColor = yellow ? '#ff962a' : '#0a9bff';
      ctx.shadowBlur = h * .018;
      ctx.beginPath();
      ctx.moveTo(...start.slice(0, 2));
      ctx.quadraticCurveTo(mid[0], mid[1], end[0], end[1]);
      ctx.stroke();
      ctx.lineWidth = max(1, h * .003 * b);
      ctx.beginPath();
      ctx.moveTo(start[0] + j * h * .017, start[1] - h * .003);
      ctx.lineTo(end[0] + j * h * .029, end[1] - h * .013);
      ctx.stroke()
    }
    ctx.restore()
  }

  function touch(w, h) {
    if (s.phase !== 'pickup') return;
    const time = 1.2 - s.drive.phaseLeft;
    if (time < .386 || time > 1.12) return;
    const unit = min(h, w);
    for (let {
        s: side,
        grip
      }
      of view.skyRide.mech.arms) {
      const [x, y, z] = screen(grip.getWorldPosition(V()), w, h);
      if (z < 0 || z > 1) continue;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(side, 1);
      const swing = clamp((time - .386) / .326),
        ping = clamp((time - .632) / .36);
      if (swing > 0 && swing < 1) {
        ctx.globalAlpha = .94 * sin(PI * swing);
        ctx.beginPath();
        ctx.strokeStyle = '#fffced';
        ctx.lineWidth = .0032 * unit;
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-unit * .116, -unit * .029, -unit * .085, -unit * .159 * (1 - swing));
        ctx.stroke()
      }
      if (ping > 0 && ping < 1) {
        ctx.globalAlpha = .98 * (1 - ping);
        ctx.lineWidth = max(1, unit * .0035 * (1 - ping));
        ctx.strokeStyle = '#ffe690';
        ctx.beginPath();
        ctx.ellipse(0, 0, unit * (.012 + .108 * ping), unit * (.009 + .064 * ping), .15, 0, TAU);
        ctx.stroke();
        for (let i = 0; i < 12; i++) {
          ctx.save();
          ctx.rotate(i * 2.4);
          ctx.translate(unit * (.039 + ping * (.06 + .052 * cos(i))), 0);
          ctx.rotate(s.t + i * 7.2);
          ctx.fillStyle = i % 2 ? '#ffb8c7' : '#fff7d3';
          ctx.beginPath();
          ctx.ellipse(0, 0, unit * .007, unit * .0036, 0, 0, TAU);
          ctx.fill();
          ctx.restore()
        }
      }
      ctx.restore()
    }
  }
  // 速度线沿车行方向由远及近，按已走里程推进；中间留出机甲与骑手的轮廓。
  function dashWind(w, h, now, b) {
    if (b < .018) return;
    const unit = min(w, h),
      portrait = w < h,
      flying = s.phase !== 'road',
      u = smooth(b);
    const cx = .5 - .022 * s.lean,
      cy = flying ? .39 : .425;
    const elapsed = s.distance * .0104 + now * .37;
    const arc = clamp((road(s.d + 10).yaw - road(s.d).yaw) * .27, -.025, .025);
    const rays = portrait ? 30 : 35;
    ctx.save();
    ctx.lineCap = 'round';
    for (const sign of [-1, 1]) {
      for (let k = 0; k < rays; k++) {
        const j = k + (sign > 0 ? 3 : 0);
        const q = mod(elapsed * (.71 + (j % 7) * .063) + j * .61803 + sign * .132, 1);
        const y = .036 + .93 * mod(j * .382 + sign * .019, 1);
        const x0 = portrait ? .25 : .143,
          tx = x0 + .061 * mod(j * .236, 1),
          ty = (y - cy) * tx * 1.84;
        const f = q * (.57 + .43 * q),
          x = tx + f * (.55 - tx),
          len = (.014 + .077 * u + .089 * f * u) * (.55 + .175 * (j % 5));
        const startX = (cx + sign * x + arc * f) * w,
          startY = (cy + ty * x / tx) * h;
        const endX = (cx + sign * (x + len) + arc * (f + len)) * w,
          endY = (cy + ty * (x + len) / tx) * h;
        const amp = b * sin(PI * q),
          width = unit * (.0011 + .00049 * (j % 6)) * (.65 + u) * (.52 + f);
        const hot = j % 9 === 0;
        ctx.globalAlpha = amp * (hot ? .85 : .69);
        ctx.fillStyle = hot ? '#fff7cb' : j % 3 ? '#eeffff' : '#81eeff';
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(endX, endY - width);
        ctx.lineTo(endX + sign * width * 5, endY);
        ctx.lineTo(endX, endY + width);
        ctx.closePath();
        ctx.fill();
        if (k % 3 === 1 && flying) {
          ctx.globalAlpha = amp * .9;
          ctx.fillStyle = k % 2 ? '#b5fcff' : '#fff6db';
          ctx.beginPath();
          ctx.arc(startX - sign * width * 5, startY, width * 1.06, 0, TAU);
          ctx.fill()
        }
      }
      // 窗沿和路肩各留一道弧形气流；边缘弧线在车速降低时自然消退。
      for (let k = 0; k < 4; k++) {
        const q = mod(elapsed * (.61 + .09 * k) + k * .29 + sign * .08, 1),
          upper = k === 3;
        const begin = portrait ? .231 : .129;
        const x = (cx + sign * (begin + .03 * k + .038 * q)) * w,
          y = (cy + (upper ? -.059 : .082 + .057 * k)) * h;
        const endX = (.5 + sign * .52) * w,
          endY = (upper ? .14 + .12 * q : .992 - .127 * k + .077 * q) * h;
        const gradient = ctx.createLinearGradient(x, y, endX, endY);
        gradient.addColorStop(0, '#88ffff00');
        gradient.addColorStop(.4, '#92ecff84');
        gradient.addColorStop(.84, k % 2 ? '#f2ffff' : '#b5fbff');
        gradient.addColorStop(1, '#dfffff00');
        ctx.strokeStyle = gradient;
        ctx.globalAlpha = (.24 + .58 * sin(PI * q)) * b;
        ctx.lineWidth = unit * (k ? .0023 : .0043) * (.4 + u);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(mix(x, endX, .35) + arc * w, mix(y, endY, upper ? .2 : .43), endX, endY);
        ctx.stroke()
      }
    }
    ctx.restore()
  }

  function guides(w, h) {
    if (s.phase !== 'road' || s.mode !== 'ride' || s.hunt?.shot > 0 || s.menu > .05) return;
    const unit = min(w, h);
    const mark = (x, d, y) => screen(roadPoint(d, x, y), w, h);
    let meal = null,
      herd = null;
    for (const a of sim.obs) {
      if (a.herd && !a.hit && !a.pass && a.d - s.d < 92 && a.d > s.d + 3 && (!herd || a.d < herd.d)) herd = a;
      if (a.hit || a.pass || a.fun || a.deflected || a.d < s.d + 1 || a.d - s.d > 68) continue;
      if (a.key === 'steak' && (!meal || a.d < meal.d)) meal = a;

    }
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const token = s.token;
    if (token && !token.hit && token.d > s.d && token.d < s.d + 117) {
      const d = token.d - s.d,
        [x, y, z] = mark(token.x, token.d, 2.65 + .14 * sin(s.t * 3.55));
      if (z > 0 && z < 1) {
        ctx.save();
        ctx.translate(x, y);
        const dim = clamp(unit * .081 * 28 / (d + 9), 17, 43);
        ctx.globalAlpha = smooth((117 - d) / 13) * smooth(d / 3);
        ctx.shadowColor = '#ffad1f';
        ctx.shadowBlur = dim * .72;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '900 ' + dim + 'px Arial';
        ctx.strokeStyle = '#9e4510';
        ctx.lineWidth = 3.9;
        ctx.strokeText('★', 0, 0);
        ctx.fillStyle = '#fff57f';
        ctx.fillText('★', 0, 0);
        for (let j = 0; j < 4; j++) {
          let a = s.t * 2.1 + j * 1.57;
          ctx.save();
          ctx.translate(cos(a) * dim * .94, sin(a) * dim * .62);
          ctx.scale(.53, .92);
          ctx.fillStyle = '#fff8be';
          ctx.fillRect(-dim * .058, -dim * .146, dim * .116, dim * .292);
          ctx.restore()
        }
        ctx.restore()
      }
    }
    if (herd) {
      const gap = herd.d - s.d,
        [x, y, z] = mark(herd.x, herd.d, herd.h + 1.27);
      if (z > 0 && z < 1) {
        const size = clamp(unit * .043 * 32 / (gap + 8), 10, 22);
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(size, size);
        ctx.globalAlpha = smooth((92 - gap) / 11) * smooth((gap - 3) / 9);
        ctx.fillStyle = '#ffbd3c';
        ctx.strokeStyle = '#643541';
        ctx.lineWidth = .125;
        ctx.beginPath();
        ctx.moveTo(0, -1.08);
        ctx.lineTo(1, .75);
        ctx.lineTo(-1, .75);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.lineWidth = .185;
        ctx.beginPath();
        ctx.moveTo(0, -.43);
        ctx.lineTo(0, .09);
        ctx.moveTo(0, .41);
        ctx.lineTo(0, .43);
        ctx.stroke();
        ctx.restore()
      }
    }
    if (meal) {
      const z = meal.d - s.d,
        [x, y] = mark(meal.x, meal.d, 2.35 + .065 * sin(4 * s.t));
      const dim = clamp(unit * .103 * 14 / (z + 8), unit * .04, unit * .089);
      if (z < 56 && z > 1) {
        ctx.globalAlpha = smooth((56 - z) / 12) * smooth((z - 1) / 4);
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(dim, dim);
        ctx.beginPath();
        ctx.moveTo(0, .28);
        ctx.bezierCurveTo(-.83, -.18, -.28, -.57, 0, -.27);
        ctx.bezierCurveTo(.28, -.57, .83, -.18, 0, .28);
        ctx.fillStyle = '#ff4164';
        ctx.lineWidth = .076;
        ctx.strokeStyle = '#fff7d8';
        ctx.stroke();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-.11, -.082);
        ctx.lineTo(.11, -.082);
        ctx.moveTo(0, -.19);
        ctx.lineTo(0, .026);
        ctx.stroke();
        ctx.restore()
      }
    }
    if (s.collection > .02) {
      ctx.globalAlpha = clamp(s.collection * 1.5);
      for (let i = 0; i < 10; i++) {
        const k = clamp((1.21 - s.collection) * (1.08 + i * .024)),
          angle = i * 2.4,
          ls = unit * (.047 + .15 * k);
        const x = w * .5 + ls * cos(angle),
          y = h * .644 + ls * sin(angle) - unit * k * .157;
        const length = unit * (.017 + .006 * sin(i)) * sin(k * PI);
        ctx.beginPath();
        ctx.moveTo(x, y - length);
        ctx.lineTo(x + length * .37, y);
        ctx.lineTo(x, y + length);
        ctx.lineTo(x - length * .37, y);
        ctx.closePath();
        ctx.fillStyle = i % 2 ? '#ffe385' : '#fff6eb';
        ctx.fill()
      }
    }
    if (s.race && !s.race.exit) {
      const r = s.race,
        inside = r.cars.some(a => abs(a.x - s.x) < a.w + .35 && s.d - a.d > -2.64);
      const lanes = r.fleet ? [0, -r.side * 3.18] : [r.mark];
      for (const lane of lanes) {
        for (const sign of [-1, 1]) {
          ctx.beginPath();
          for (let i = 0; i < 15; i++) {
            const p = mark(clamp(lane + sign * (r.fleet ? 1.32 : .911), -4.95, 4.95), s.d - 2 + 10 * i / 14, .057);
            const obscure = abs(lane + sign * (r.fleet ? 1.32 : .911) - s.x) < 1.01;
            ctx[i && !(obscure && i < 11) ? 'lineTo' : 'moveTo'](p[0], p[1])
          }
          ctx.globalAlpha = (.52 + .19 * sin(s.t * 10)) * smooth(r.age / .26);
          ctx.setLineDash([unit * .043, unit * .012]);
          ctx.lineDashOffset = mod(s.d * unit * .056, unit * .055);
          ctx.strokeStyle = inside ? '#ff405e' : '#ffc858';
          ctx.lineWidth = unit * .009;
          ctx.stroke();
          ctx.setLineDash([])
        }
      }
    }
    ctx.restore()
  }

  function puff(pos, velocity, size, life, col) {
    let o = puffs.find(p => p.life <= 0);
    if (!o) {
      if (puffs.length >= 42) return;
      let obj = new T.Mesh(sphere, new T.MeshBasicMaterial({
        transparent: true,
        depthWrite: false
      }));
      view.scene.add(obj);
      o = {
        obj
      };
      puffs.push(o)
    }
    o.v = velocity;
    o.life = o.max = life;
    o.size = size;
    o.obj.visible = true;
    o.obj.position.copy(pos);
    o.obj.material.color.set(col);
    o.obj.scale.setScalar(.001)
  }
  // 在已有特效画布内复用收币轨迹。坐标来自机甲拾取点与钱包中的实物图标。
  const sparks = Array.from({
      length: 3
    }, () => ({
      live: false
    })),
    anchor = V();
  let sparkHead = 0;

  function goldStar(x, y, r, angle, arms = 4) {
    ctx.beginPath();
    for (let i = 0; i < arms * 2; i++) {
      const k = r * (i % 2 ? .37 : 1),
        a = i * PI / arms + angle;
      ctx.lineTo(x + cos(a) * k, y + sin(a) * k)
    }
    ctx.closePath();
    ctx.stroke();
    ctx.fill()
  }

  function collectFX(data) {
    const a = sparks[sparkHead++ % sparks.length],
      to = get('roadMoney').firstElementChild.getBoundingClientRect();
    a.live = true;
    a.start = s.t;
    a.place = true;
    a.dy = data.y;
    a.dx = data.x - s.x;
    a.dz = data.d - s.d;
    a.n = data.taken;
    a.tx = (to.left + to.width * .5) / innerWidth;
    a.ty = (to.top + to.height * .5) / innerHeight;
    a.size = to.height
  }

  function paintAir(w, h) {
    if (s.phase !== 'flight' || !s.airRow) return;
    const unit = min(w, h);
    for (const a of sparks) {
      if (!a.live) continue;
      const t = (s.t - a.start) / .47;
      if (t >= 1) {
        a.live = false;
        continue
      }
      if (a.place) {
        if (view.airTrail) view.airTrail.pickupPoint(anchor);
        else roadPoint(s.d + a.dz, s.x + a.dx, a.dy, anchor);
        anchor.project(view.camera);
        a.x = clamp((1 + anchor.x) * .5, .08, .92);
        a.y = clamp((1 - anchor.y) * .5, .08, .84);
        a.place = false
      }
      const x = a.x * w,
        y = a.y * h,
        sz = clamp(unit * .019, 6, 17);
      ctx.save();
      ctx.lineWidth = max(1, sz * .16);
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#cc7219';
      const f = 1 - (1 - t) ** 2;
      for (let j = 0; j < 7; j++) {
        const an = j * 2.399 + a.n,
          rad = sz * (1 + (3.08 + (j % 3) * 1.47) * f);
        ctx.globalAlpha = clamp(1.36 - t * 1.53);
        ctx.fillStyle = j % 3 ? '#ffdd4d' : '#ffffcd';
        goldStar(x + cos(an) * rad, y + sin(an) * rad + sz * t * t, sz * (.94 - .14 * (j % 3)) * (1 - t * .78), an + .57 * t)
      }
      const u = smooth(t * 1.26);
      if (u < 1) {
        const cx = mix(x, a.tx * w, u) - sin(PI * u) * .085 * unit,
          cy = mix(y, a.ty * h, u) - sin(PI * u) * .071 * unit;
        const dim = clamp(a.size * .6, 7, 22) * (1 - .39 * u);
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#ffbc24';
        ctx.strokeStyle = '#aa5d23';
        ctx.lineWidth = dim * .19;
        ctx.beginPath();
        ctx.arc(cx, cy, dim, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fff8b2';
        ctx.strokeStyle = '#ffdf62';
        ctx.lineWidth = .13 * dim;
        goldStar(cx, cy, dim * .78, -PI / 2 + u * 2.4, 5)
      }
      ctx.restore()
    }
  }

  function event(k, data) {
    if (k === 'credit' && data.reason === 'air') {
      if (data.effect === 'stars') collectFX(data);
      return
    }
    if (k === 'return' || k === 'hover' || k === 'end' || k === 'menu' || k === 'begin' || k === 'land')
      for (const a of sparks) a.live = false;
    if (k === 'credit' || k === 'skim') {
      if (k === 'credit') {
        flash = .83;
        color = '255,207,49'
      }
      for (let j = 0; j < (k === 'credit' ? 18 : 9); j++) {
        const ang = j * 2.38,
          off = k === 'credit' ? cos(ang) * .51 : data.sign * .612;
        puff(roadPoint(s.d + .67 + r() * .42, s.x + off, .67 + r() * .46), V((k === 'credit' ? 3 : 1.6) * cos(ang), 2.2 + r() * 3, -s.speed * .61 + r() * 4), .037 + .056 * r(), .263 + .26 * r(), j % 2 ? '#fff9ba' : k === 'credit' ? '#ffb537' : '#73f6ff')
      }
    }
    if (k === 'nitro') {
      flash = 1;
      color = '83,234,255'
    }
    if (k === 'swipeHit')
      for (let j = 0; j < 10; j++) puff(roadPoint(s.d - 1.97 + r(), data.x + r() - .5, .14), V(r() * 4.7 - 2.35, 1.21 + r() * 2.9, r() * 4), .112 + r() * .217, .353 + r() * .236, j % 2 ? '#a7faff' : '#fff1d8');
    if (k === 'begin' || k === 'menu') {
      for (let q of puffs) {
        q.life = 0;
        q.obj.visible = false
      }
      flash = 0
    }
    if (k === 'blue' || k === 'yellow' || k === 'scissors' || k === 'flight' || k === 'healed' || k === 'ouch' || k === 'bounce') {
      flash = 1;
      color = k === 'ouch' ? '255,54,85' : k === 'flight' ? '76,222,255' : k === 'healed' ? '255,149,104' : '255,224,146'
    }
    if (k === 'hay' || k === 'scatter') {
      for (let j = 0; j < (k === 'hay' ? 19 : 5); j++) puff(roadPoint(data.d, data.x, .74), V(r() * 5 - 2.5, 2.53 + r() * 3.933, r() * 3.61 - 1.88), .079 + r() * .153, .52 + r() * .371, r() > .5 ? '#ffe59d' : '#e7a145')
    }
    if (k === 'land' || k === 'landJump' || k === 'ouch' || k === 'bounce' || k === 'skid') {
      for (let j = 0; j < (k === 'land' ? 12 : 17); j++) {
        let a = TAU * r(),
          q = 1 + r() * 2;
        puff(roadPoint(s.d + sin(a) * .349, s.x + cos(a) * .41, .188), V(q * cos(a), r() * 1.423, q * sin(a)), .11 + r() * .25, .341 + r() * .35, k === 'skid' ? '#acd24f' : k === 'bounce' ? '#fff3a6' : '#fff4e4')
      }
    }
  }
  let flashAlpha = .2;

  function draw(dt) {
    dt = min(.12, max(.001, dt));
    let w = innerWidth,
      h = innerHeight,
      b = s.boost,
      t = s.t;
    ctx.clearRect(0, 0, w, h);
    let showPetals = zoneName(s.d) === '风铃牧场' || s.menu > .1;
    if (showPetals) {
      for (let [u, v, a, k, f] of petals) {
        let x = mod(u + t * .104 * f + sin(a + t) * .018, 1.1) - .05,
          y = mod(v + t * .087 * f, 1.15) - .075;
        if (s.menu < .7 && (x > .192 && x < .808 || k > .872)) continue;
        ctx.save();
        ctx.translate(x * w, y * h);
        ctx.rotate(a + t * f * 2.805);
        ctx.scale(.42 + .58 * abs(sin(a + 2 * t)), 1);
        let scale = clamp(min(w, h) / 656, .66, 1.75) * k;
        ctx.scale(7 * scale, 8 * scale);
        ctx.beginPath();
        ctx.moveTo(0, 1);
        ctx.bezierCurveTo(-.9, .3, -.61, -1.14, -.219, -.9);
        ctx.lineTo(.015, -.581);
        ctx.bezierCurveTo(.579, -1.169, .986, -.106, 0, 1);
        ctx.fillStyle = 'rgba(255,214,224,.826)';
        ctx.fill();
        ctx.restore()
      }
    }
    if (s.phase === 'road' && b > .04) {
      for (let [a, k, speed, l] of lines) {
        let f = mod(t * (1.57 + speed) + k * 4, 1),
          cx = w * .5,
          cy = h * .419,
          tx = w * .758 * cos(a),
          ty = h * .812 * sin(a);
        ctx.beginPath();
        ctx.moveTo(cx + tx * (.55 + f * .441), cy + ty * (.55 + f * .441));
        ctx.lineTo(cx + tx * (.738 + f * .602), cy + ty * (.738 + f * .602));
        ctx.lineWidth = l * b * 1.279;
        ctx.strokeStyle = `rgba(255,255,232,${.68*b*sin(PI*f)})`;
        ctx.stroke()
      }
    }
    if (s.phase === 'road' && (flash > .015 || s.iframes > .13)) {
      let g = ctx.createRadialGradient(w * .5, h * .5, h * .218, w * .5, h * .5, Math.hypot(w, h) * .5);
      g.addColorStop(0, `rgba(${color||'255,145,155'},0)`);
      g.addColorStop(1, `rgba(${color||'255,145,155'},${.63*flash+(s.iframes?(.145+.096*sin(17*t)):0)})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
    flash *= exp(-6 * dt)
    if (t - s.lastSkim < .42 && s.phase === 'road') {
      const f = (t - s.lastSkim) / .42;
      ctx.save();
      ctx.globalAlpha = .85 * (1 - f);
      for (let j = 0; j < 8; j++) {
        const side = s.skimSide || 1,
          u = min(w, h),
          k = f * .59 + (j % 3) * .09;
        let x = w * .5 + side * u * (.117 + k * .5 + .053 * sin(13 * j)),
          y = h * .59 + u * (.13 * sin(j * 4) + k * .254);
        ctx.lineWidth = (1.5 + (j % 3) * .8) * (1 - f * .86);
        ctx.strokeStyle = j % 3 ? '#fff4a0' : '#6bfaff';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + side * u * (.049 + .12 * f), y + u * .026);
        ctx.stroke()
      }
      ctx.restore()
    }
    if (NYStory.active) nyDrawSlip(ctx, s, screen, w, h);
    guides(w, h);
    dashWind(w, h, t, s.drive.burn ? .54 : s.drive.wind);
    streaks(w, h);
    touch(w, h);
    paintPursuit(s, ctx, w, h, view);
    paintAir(w, h);
    if (s.phase === 'road' && t - puffTime > (b > .3 ? .039 : s.menu ? .326 : .219)) {
      puffTime = t;
      let pos = engine.getWorldPosition(V());
      puff(pos, V(r() * .462, .45 + r() * .47, .074), .087 + .132 * b, .476 + b * .201, b > .31 ? '#fff7df' : '#fff9f5');
      if (s.slip) puff(roadPoint(s.d - .576, s.x + r() - .5, .36), V(.513, 2.461, .136), .264, .67, '#ace266')
    }
    for (let q of puffs)
      if (q.life > 0) {
        q.life -= dt;
        q.obj.visible = q.life > 0;
        q.obj.position.addScaledVector(q.v, dt);
        q.obj.material.opacity = clamp(q.life / q.max) * .686;
        q.obj.scale.setScalar(q.size * (1.49 - q.life / q.max))
      }
  }
  return {
    event,
    draw,
    resize
  }
}

;
