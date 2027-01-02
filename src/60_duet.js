// src/duet.js
// 伙伴贴纸只在本局触发时生成。02 使用原骑行表情的同一套脸、发饰和白描边。
const DuetFaces = {
  hiro: {
    ride: ['smile', 'wink', '一起出发'],
    speed: ['grip', 'smirk', '抓稳啦'],
    skim: ['surprise', 'proud', '好险'],
    jump: ['shout', 'joy', '飞起来了'],
    danger: ['warn', 'panic', '小心'],
    guard: ['shield', 'surprised', '守护约定'],
    pickup: ['expect', 'joy', '准备好了吗'],
    landing: ['relief', 'tongue', '安全着陆'],
    sync: ['blush', 'sweet', '比翼之鸟']
  },
  futoshi: {
    ride: ['smile', 'wink', '出发啦'],
    dinner: ['star', 'yuck', '是牛排'],
    meal: ['full', 'joy', '真好吃'],
    speed: ['grip', 'smirk', '慢一点'],
    jump: ['panic', 'joy', '哇啊'],
    hurt: ['worried', 'sad', '没事吧'],
    guard: ['bold', 'joy', '交给我'],
    feast: ['star', 'expect', '一起开饭'],
    bento: ['bento', 'joy', '随身便当']
  }
};

function makePartnerArt() {
  const cache = new Map(),
    size = 224;

  function paint(id, mood) {
    const key = id + '-' + mood;
    if (cache.has(key)) return cache.get(key);
    const cv = makeCanvas(size, size),
      c = cv.getContext('2d');
    c.save();
    c.translate(112, 112);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    const stroke = '#422739',
      white = '#fffaf5',
      warm = '#ffdfd1',
      cheek = '#f99b94';
    const path = (d, color, border = '', w = 3) => {
      const p = new Path2D(d);
      if (color) {
        c.fillStyle = color;
        c.fill(p)
      }
      if (border) {
        c.strokeStyle = border;
        c.lineWidth = w;
        c.stroke(p)
      }
      return p
    };

    function oval(x, y, w, h, color, angle = 0) {
      c.fillStyle = color;
      c.beginPath();
      c.ellipse(x, y, w, h, angle, 0, TAU);
      c.fill()
    }

    function star(x, y, r, col, edge = white, w = 3) {
      c.save();
      c.translate(x, y);
      c.scale(r / 15, r / 15);
      path('M0 -19 Q2 -4 14 0 Q2 3 0 19 Q-2 4 -14 0 Q-2 -4 0 -19', col, edge, w);
      c.restore()
    }

    function sweat(x, y, k = 1) {
      c.save();
      c.translate(x, y);
      c.scale(k, k);
      path('M0 -19 C-4 -9 -13 -4 -11 6 C-9 19 12 18 11 6 Q11 -2 0 -19', '#7ddbff', white, 7);
      path('M0 -19 C-4 -9 -13 -4 -11 6 C-9 19 12 18 11 6 Q11 -2 0 -19', null, '#335679', 2.8);
      oval(-4, 5, 2, 4, white);
      c.restore()
    }

    function blush(x, y, strong = false) {
      oval(x, y, 15, 6.7, strong ? '#fb8387' : cheek, .14);
      path('M' + (x - 6) + ' ' + (y - 3) + ' l-2 5 m7 -4 l-2 5 m7 -4 l-2 5', null, '#ffcec4', 2.1)
    }

    function heart(x, y) {
      c.save();
      c.translate(x, y);
      c.rotate(.21);
      const d = 'M0 15 C-35 -6 -11 -24 0 -9 C13 -24 34 -6 0 15Z';
      path(d, '#ff6787', white, 9);
      path(d, null, '#923452', 2.8);
      oval(-8, -6, 2, 4, white, .6);
      c.restore()
    }
    if (id === '02') {
      const base = ({
        wink: 'smirk',
        sweet: 'smirk',
        surprised: 'shock',
        tongue: 'smirk',
        sad: 'yuck',
        panic: 'shock',
        expect: 'proud'
      })[mood] || mood;
      c.save();
      c.translate(-149, -115);
      sticker(c, base, true);
      c.restore();
      c.rotate(.085);
      if (mood === 'tongue') path('M-4 68 Q1 84 9 67 L8 63 Q2 66 -4 66Z', '#ff8b9c', '#9e3b51', 2);
      if (mood === 'sweet' || mood === 'wink') {
        blush(49, 48, true);
        blush(-49, 48, true);
        heart(69, -62)
      } else if (mood === 'sad') {
        sweat(49, 54, .57);
        sweat(-49, 54, .57);
        path('M-12 70 Q0 55 12 70', null, '#b94555', 4)
      } else if (mood === 'panic' || mood === 'yuck') sweat(69, -26, .96);
      else if (mood === 'surprised' || mood === 'expect') {
        star(-77, -48, 16, '#ffbe31');
        star(75, -32, 12, '#ffbe31');
        if (mood === 'surprised') path('M-9 62 Q0 65 9 61 Q2 84 -9 62', '#e06979', '#993553', 2)
      } else if (mood === 'proud' || mood === 'smirk') star(73, 2, 15, '#ffe568');
    } else {
      const broad = id === 'futoshi',
        hair = broad ? '#a75c46' : '#313650',
        shadow = broad ? '#783b39' : '#21233c',
        shine = broad ? '#e49272' : '#667394';
      const tense = ['grip', 'warn', 'worried', 'panic'].includes(mood),
        surprise = ['surprise', 'shout', 'panic', 'warn'].includes(mood),
        guard = mood === 'shield' || mood === 'bold',
        shut = ['full', 'relief', 'blush', 'bento'].includes(mood),
        glint = ['star', 'expect'].includes(mood);
      c.rotate(broad ? .028 : -.058);
      const silhouette = broad ?
        'M-86 16 Q-106 -62 -53 -74 Q-23 -99 9 -85 Q41 -86 43 -93 Q44 -85 42 -80 Q94 -69 87 10 Q108 38 83 47 Q76 85 -2 86 Q-73 84 -83 46 Q-108 34 -86 16Z' :
        'M-82 11 Q-95 -23 -78 -53 L-90 -61 L-64 -61 Q-29 -95 -7 -82 Q-1 -96 18 -95 L12 -86 Q49 -87 65 -65 L86 -66 L77 -51 Q93 -33 87 -20 L95 -11 L84 -12 L89 17 Q104 43 76 49 Q63 80 0 83 Q-54 82 -71 52 Q-100 45 -82 11Z';
      path(silhouette, shadow, white, 15);
      path(silhouette, null, stroke, 4.1);
      for (const side of [-1, 1]) {
        c.save();
        c.scale(side, 1);
        c.translate(broad ? 82 : 74, 29);
        path('M-10 -9 Q6 -27 13 -8 Q20 14 -7 18', warm, '#7b4244', 3);
        path('M0 -3 Q10 -8 7 5', null, '#da8977', 3);
        c.restore()
      }
      const face = broad ?
        'M-80 7 Q-81 -44 -6 -49 Q64 -59 78 -4 Q106 89 -4 85 Q-100 88 -80 7Z' :
        'M-71 1 Q-41 -55 44 -45 Q72 -39 73 5 Q83 70 21 80 Q-10 86 -41 74 Q-78 61 -71 1Z';
      path(face, warm, '#723b43', 3.3);
      for (const side of [-1, 1]) {
        c.save();
        c.scale(side, 1);
        blush(broad ? 58 : 51, 43, mood === 'blush' || mood === 'full');
        c.translate(36, 22);
        if (broad) c.scale(.84, .93);
        path(tense ? 'M-14 -33 Q3 -22 19 -22' : guard ? 'M-19 -17 Q5 -23 18 -30' : 'M-18 -22 Q1 -31 18 -22', null, stroke, broad ? 7 : 4);
        if (shut || mood === 'panic') {
          path(mood === 'relief' ? 'M-17 -3 Q-2 10 17 -4' : mood === 'panic' ? 'M16 -13 L-14 0 L16 6' : 'M-17 1 Q0 -18 17 1', null, stroke, 5)
        } else {
          c.rotate(guard ? -.2 : tense ? .13 : 0);
          const shape = surprise ? 'M-20 -13 Q-4 -24 19 -13 Q23 18 0 17 Q-21 18 -20 -13Z' : 'M-19 -9 Q-3 -14 21 -9 Q17 16 0 15 Q-17 15 -19 -9Z';
          const eye = path(shape, white, '#8d534e', 2);
          c.save();
          c.clip(eye);
          const iris = c.createLinearGradient(0, -12, 0, 14);
          iris.addColorStop(0, shadow);
          iris.addColorStop(.65, broad ? '#895f48' : '#5dc2c1');
          iris.addColorStop(1, broad ? '#efbd83' : '#c4f6eb');
          const r = surprise ? 8 : 14;
          oval(-side, 0, r, r + 2, '#292135');
          oval(-side, 0, r - 1.4, r + .7, iris);
          oval(-side, -2, 4, 7, shadow);
          if (glint) star(-side, 0, 9, '#ffef74', white, 1.45);
          else {
            oval(-side * 5, -4, 3.5, 3.5, white);
            oval(side * 5, 6, 2.2, 1.9, white)
          }
          c.restore();
          path(surprise ? 'M-21 -13 Q-5 -24 20 -13' : 'M-21 -9 Q-4 -15 22 -10', null, stroke, broad ? 5.8 : 5)
        }
        c.restore()
      }
      if (surprise || glint || mood === 'bento' || mood === 'full') {
        if (mood === 'surprise') {
          oval(0, 56, 7, 10, '#7a2e46');
          oval(0, 60, 4, 4, '#f49198')
        } else {
          const d = tense ? 'M-15 60 Q0 32 15 60 Q0 68 -15 60Z' : 'M-16 47 Q0 51 16 47 Q4 81 -16 47Z';
          path(d, '#943750', stroke, 3);
          oval(0, 59, 8, 4, '#fd8996')
        }
      } else path(tense ? 'M-14 58 Q-5 47 0 55 Q9 48 14 57' : guard ? 'M-10 56 Q0 61 14 51' : mood === 'relief' ? 'M-8 53 Q1 59 7 52' : 'M-13 51 Q-1 64 14 50', null, '#90374a', 3.4);
      const fringe = broad ?
        'M-82 14 Q-97 -57 -56 -66 Q-37 -94 -4 -81 Q30 -77 39 -87 L33 -78 Q88 -75 84 8 L71 -4 L65 9 Q55 -25 31 -26 L39 -17 Q9 -23 -1 -35 Q-16 -19 -45 -19 L-35 -28 Q-64 -24 -74 8 L-76 0 Z' :
        'M-77 24 L-85 -5 L-81 -32 L-74 -52 L-84 -57 L-60 -58 Q-29 -89 -6 -79 Q0 -91 12 -91 L6 -81 Q41 -87 64 -60 L80 -61 L73 -52 Q87 -34 82 -21 L91 -13 L79 -14 L84 17 L75 11 L65 32 L57 -10 L47 1 L39 -27 L29 0 L21 -12 L12 -29 Q16 -5 -12 9 L-7 -14 Q-19 0 -35 -1 L-30 -19 Q-56 -8 -56 8 L-65 -2 L-70 27Z';
      path(fringe, hair, shadow, 3.7);
      path(broad ? 'M-67 -22 Q-54 -58 -17 -63 Q-59 -64 -67 -22 M10 -62 Q59 -61 67 -23 Q54 -63 10 -62' :
        'M-70 -29 L-57 -53 L-58 -41 Q-40 -61 -6 -64 Q-37 -64 -70 -29 M7 -68 L31 -55 L28 -65 L60 -41 Q50 -70 7 -68', shine);
      path(broad ? 'M-8 -72 Q-24 -34 -52 -32 M0 -67 Q8 -39 34 -33' :
        'M-42 -48 Q-48 -27 -62 -21 M-27 -32 Q-27 -21 -41 -12 M17 -52 Q21 -35 32 -28 M53 -54 Q60 -32 66 -31', null, shadow, 3.3);
      path('M-53 -44 l9 -6 m1 6 l6 -5 M50 -41 l5 3', null, broad ? '#f3b188' : '#8799b9', 5);
      if (tense) sweat(72, -28, .98);
      if (mood === 'grip') {
        for (const side of [-1, 1]) {
          c.save();
          c.scale(side, 1);
          c.translate(46, 73);
          path('M-20 1 Q-22 -18 -5 -17 Q13 -22 21 -6 L16 9 Q-14 22 -20 1', warm, white, 9);
          path('M-20 1 Q-22 -18 -5 -17 Q13 -22 21 -6 L16 9 Q-14 22 -20 1 M-7 -16 L-7 -6 M5 -15 L5 -7', null, stroke, 3.6);
          c.restore()
        }
        path('M-71 82 Q-18 64 71 82', null, white, 14);
        path('M-71 82 Q-18 64 71 82', null, stroke, 8)
      }
      if (mood === 'blush') heart(70, -54);
      if (guard) {
        c.save();
        c.translate(72, 53);
        const d = 'M0 -25 L24 -19 L22 1 Q19 18 0 27 Q-19 18 -22 1 L-24 -19Z';
        path(d, broad ? '#ffab35' : '#48a5ef', white, 10);
        path(d, null, '#313754', 3);
        star(0, 0, 12, white, white, 2);
        c.restore()
      } else if (mood === 'shout' || mood === 'surprise' || mood === 'warn') {
        path('M62 -65 L58 -44 M75 -55 L68 -41 M86 -44 L75 -35', null, white, 12);
        path('M62 -65 L58 -44 M75 -55 L68 -41 M86 -44 L75 -35', null, mood === 'warn' ? '#fa4766' : '#ffbd31', 7)
      } else if (glint) {
        star(69, -51, 14, '#ffb538');
        star(84, -27, 7, '#ffdc4e')
      } else if (mood === 'relief') path('M27 57Q49 54 52 59Q65 52 68 64Q80 77 60 79Q44 80 44 70Z', '#c0eef8', white, 4);
      else if (mood === 'bento' || mood === 'full') {
        c.save();
        c.translate(61, 60);
        c.rotate(-.21);
        path('M-29 3 Q-10 -35 25 -16 Q45 2 18 20 Q-6 35 -29 12 Q-37 7 -29 3', '#b64c35', white, 9);
        path('M-29 3 Q-10 -35 25 -16 Q45 2 18 20 Q-6 35 -29 12 Q-37 7 -29 3', null, stroke, 3);
        path('M-17 2 L-7 -8 M-5 5 L8 -9 M8 6 L19 -6', null, '#ffbd54', 5);
        c.restore()
      }
    }
    c.restore();
    cache.set(key, cv);
    return cv
  }
  return paint
}


// 贴纸定位只在出现、横竖屏改变或 HUD 重排时复算，避开已保存的自定义按键和飞行钱包。
function makeDuet(view, sim, sound) {
  const s = sim.s,
    hud = get('play'),
    art = makePartnerArt(),
    d = PartnerTune.duet;
  const effects = get('effects').getContext('2d'),
    projected = V();
  hud.insertAdjacentHTML('beforeend', '<aside id="rideDuet" hidden><div id="duetFaces"></div><b id="duetLabel" role="status"></b></aside>');
  const panel = get('rideDuet'),
    line = get('duetFaces'),
    label = get('duetLabel'),
    bar = get('nitroBar');
  const talk = makeCanvas(300, 263);
  talk.id = 'rideTalk';
  talk.hidden = true;
  hud.append(talk);

  function placeTalk(left, a, remain) {
    const who = left ? view.friend : view.girl;
    talk.hidden = true;
    if (!who || !view.friend || s.partner.rank !== 5) return;
    who.head.getWorldPosition(projected);
    projected.y += 1;
    projected.project(view.camera);
    if (projected.z > 1 || projected.z < -1) return;
    const w = innerWidth,
      h = innerHeight,
      W = get('bubble').offsetWidth;
    const x = (projected.x + 1) * w * .5,
      y = (1 - projected.y) * h * .5;
    const bounds = get('hud').getBoundingClientRect(),
      lo = max(4, bounds.left),
      hi = min(w - 4, bounds.right);
    const avoid = [...blockers, label].filter(n => !n.hidden && !n.closest('.hidden')).map(n => n.getBoundingClientRect()).filter(r => r.width && r.height);
    for (const size of [W, W * .83, W * .69]) {
      const l = clamp(x + (left ? -1.612 : .612) * size, lo, hi - size);
      if (left ? l + size > x - .29 * size : l < x + .29 * size) continue;
      for (const delta of [0, -.29, .24, -.56]) {
        const top = max(h * .112, y - size * (.732 - delta));
        if (avoid.some(r => l + size * .92 > r.left && l + .08 * size < r.right && top + .81 * size > r.top && top + .08 * size < r.bottom)) continue;
        const sc = (1 - .32 * exp(-a * 11) * cos(a * 25)) * (.98 + .026 * sin(6 * a));
        Object.assign(talk.style, {
          width: size + 'px',
          opacity: clamp(remain * 5),
          transformOrigin: left ? '85% 86%' : '15% 86%',
          transform: 'translate(' + l + 'px,' + top + 'px) scale(' + sc + ')'
        });
        talk.hidden = false;
        return
      }
    }
  }
  const blockers = hud.querySelectorAll('#pause,.stats,.heartBox,.gauge,#meter,#place,#touch button,#summon,#hunt,#rush,#roadNote,#tips,#roadMoney,#airCount,#airBadge,#duelPanel,#medal02,#raceCall,#level02,#nitroBar');
  let current = null,
    pending = null,
    last = -999,
    note = '',
    until = 0,
    light = 0,
    shell = 0,
    meal = 0,
    arranged = '',
    fast = false;
  let first = null,
    second = null,
    answer = false,
    refresh = 0;
  const reset = () => {
    talk.hidden = true;
    current = pending = first = second = null;
    line.replaceChildren();
    last = -999;
    note = arranged = '';
    fast = false;
    light = shell = until = meal = refresh = 0;
    panel.hidden = true;
    label.hidden = true;
    hud.classList.remove('duoReply');
    bar?.classList.remove('duetPulse')
  };

  function arrange(w, h, two, withFace, chip) {
    const portrait = w < h,
      rects = [];
    for (const el of blockers) {
      if (el.hidden || el.closest('.hidden')) continue;
      const b = el.getBoundingClientRect();
      if (b.width > 0 && b.height > 0 && b.left < w && b.right > 0 && b.bottom > 0) rects.push(b)
    }
    rects.sort((a, b) => a.top - b.top);
    const margin = Math.max(6, Math.round(Math.min(w, h) * .02));
    const bounds = get('hud').getBoundingClientRect();
    const left = Math.max(margin, bounds.left),
      right = Math.min(w - margin, bounds.right);
    const preferred = Math.min(104, Math.floor(Math.min(w, h) * (portrait ? .136 : .15)));
    // 优先左侧钱包下方。竖屏遇到狭窄空隙时上下错开，不侵入中央道路。
    let slot = null;
    for (const dim of [preferred, Math.floor(preferred * .86), Math.max(30, Math.floor(preferred * .72))]) {
      for (const stack of two && portrait ? [false, true] : [false]) {
        const wide = Math.ceil(Math.max(chip ? (portrait ? 84 : 96) : 0, withFace ? dim * (two && !stack ? 1.92 : 1) : 0));
        if (wide > w * (portrait ? .302 : .29)) continue;
        const tall = Math.ceil((withFace ? dim * (stack ? 1.94 : 1.03) : 0) + (chip ? 24 : 0));
        for (const side of [0, 1]) {
          const x = Math.round(side ? right - wide : left);
          let y = Math.max(margin, bounds.top);
          for (const r of rects) {
            if (x + wide + 4 <= r.left || x >= r.right + 4 || y + tall + 5 <= r.top || y >= r.bottom + 5) continue;
            y = Math.ceil(r.bottom + 6)
          }
          if (y + tall > h * (portrait ? .535 : .684)) continue;
          const cost = y + side * h * .054 + stack * h * .09 + (preferred - dim) * 3;
          if (!slot || cost < slot.cost) slot = {
            x,
            y,
            dim,
            wide,
            tall,
            stack,
            cost
          }
        }
      }
    }
    if (!slot) {
      panel.hidden = true;
      return
    }
    panel.hidden = false;
    Object.assign(panel.style, {
      left: slot.x + 'px',
      top: slot.y + 'px',
      width: slot.wide + 'px'
    });
    panel.style.setProperty('--head', slot.dim + 'px');
    panel.classList.toggle('duetStack', slot.stack);
    panel.classList.toggle('duetCompact', slot.wide < 96)
  }

  function open(key, solo = false) {
    const id = s.partner.id,
      def = DuetFaces[id]?.[key];
    if (!def) return;
    current = {
      key,
      start: s.t,
      solo,
      def
    };
    last = s.t;
    answer = false;
    arranged = '';
    panel.dataset.event = key;
    panel.dataset.replied = '0';
    panel.dataset.id = id;
    first = art(id, def[0]);
    second = solo ? null : art('02', def[1]);
    sticker(talk.getContext('2d'), 'idle', false, first, true);
    hud.classList.add('duoReply');
    panel.setAttribute('aria-label', (id === 'hiro' ? '广' : '太') + (solo ? '' : '和零二') + '，' + def[2])
  }

  function interact(key, priority = 0) {
    if (!key || !DuetFaces[s.partner.id]?.[key]) return;
    if (s.partner.rank !== 5 || !view.friend || view.friend.id !== s.partner.id) return;
    const solo = key === 'jump' || key === 'skim';
    if (!priority && s.t - last < d.cooldown) return;
    if (current && s.t - current.start < (current.solo ? d.solo : d.duration)) {
      if (priority > 0 && (!pending || pending.priority <= priority)) pending = {
        key,
        priority,
        solo
      };
      return
    }
    open(key, solo)
  }

  function signal(msg, length = 1.31) {
    note = msg;
    until = s.t + length;
    arranged = '';
    panel.dataset.id = s.partner.id
  }

  function event(k, data) {
    if (k === 'menu' || k === 'begin' || k === 'end') {
      reset();
      return
    }
    const p = s.partner;
    if (!p?.rank || !p.started || s.mode !== 'ride' || NYStory.active) return;
    if (k === 'partner') {
      const hi = p.hiro > 0,
        boost = Math.round((PartnerTune.hiro.nitro - 1) * 100);
      switch (data) {
        case 'ready':
          signal('守护就绪');
          sound.play('item');
          break;
        case 'guard':
          shell = s.t + 1.06;
          signal('挡下碰撞');
          interact('guard', 3);
          sound.play('crack');
          break;
        case 'sync':
          interact('sync', 2);
          light = s.t + 1.12;
          sound.play('item');
          break;
        case 'landing':
          signal('氮气 +' + Math.round(PartnerTune.hiro.landingNitro * 100) + '%');
          light = s.t + .81;
          interact('landing', 1);
          break;
        case 'pulse':
          if (hi && !s.drive.burn) {
            light = s.t + .68;
            signal('擦肩加成 ' + boost + '%', .94)
          }
          break;
        case 'feast':
          meal = s.t + 1.38;
          interact('feast', 2);
          sound.play('feast');
          break;
        case 'bento':
          meal = s.t + 1.32;
          signal('便当回血');
          interact('bento', 3);
          sound.play('healed');
          break;
        case 'steak':
          meal = s.t + .76;
          signal('充能 +' + Math.round(PartnerTune.futoshi.steak * 100) + '%');
          break;
        case 'bite':
          meal = s.t + .74;
          break
      }
    }
    if (p.rank < 5) return;
    switch (k) {
      case 'ride':
        interact('ride', 1);
        break;
      case 'pickup':
        interact('pickup');
        break;
      case 'dangerAhead':
        interact('danger');
        break;
      case 'dinnerAhead':
        interact('dinner');
        break;
      case 'feast':
      case 'healed':
        interact('meal');
        break;
      case 'skim':
        interact('skim');
        break;
      case 'jump':
        interact('jump');
        break;
      case 'ouch':
      case 'skid':
        interact('hurt');
        break;
      case 'nitro':
        interact('speed');
        break
    }
  }

  function glow(w, h, t, p) {
    if (s.phase !== 'road') return;
    const blue = t < light || p.sync > 0,
      food = t < meal || p.feast > 0,
      guard = t < shell;
    if (!blue && !food && !guard) return;
    const c = effects,
      unit = Math.min(w, h),
      a = p.hiro ? '#72eeff' : '#ffe992',
      b = p.hiro ? '#318fff' : '#ff9a23';
    c.save();
    c.lineCap = 'round';
    if (blue || food) {
      const f = blue ? Math.max(clamp((light - t) * 2.1), clamp(p.sync * 3)) : Math.max(clamp((meal - t) * 2), clamp(p.feast * 2));
      for (let side = -1; side <= 1; side += 2) {
        const pink = side === 1 && p.sync > 0;
        c.strokeStyle = pink ? '#ff527c' : b;
        c.fillStyle = pink ? '#ffc7d5' : a;
        for (let j = 0; j < 6; j++) {
          const q = (t * (blue ? 1.84 : .64) + j * .39) % 1;
          const x = w * (.5 + side * (.465 - .151 * (1 - q))),
            y = h * (.42 + (j % 3 - 1) * (.12 + q * .258) + .15 * q);
          c.globalAlpha = f * sin(q * PI) * .76;
          if (blue) {
            c.beginPath();
            c.moveTo(x, y);
            c.lineTo(x + side * w * .068, y + (y - h * .36) * .25);
            c.lineWidth = 1.5 + unit * .004;
            c.stroke();
            c.strokeStyle = c.fillStyle;
            c.lineWidth = 1.35;
            c.stroke();
            c.strokeStyle = pink ? '#ff527c' : b
          } else {
            const r = unit * (.009 + .005 * sin(j));
            c.beginPath();
            c.moveTo(x - r, y);
            c.lineTo(x, y - r * 1.8);
            c.lineTo(x + r, y);
            c.lineTo(x, y + r * 1.8);
            c.closePath();
            c.fill();
            c.lineWidth = 1.6;
            c.stroke()
          }
        }
      }
    }
    if (guard && view.girl?.head) {
      view.girl.head.getWorldPosition(projected);
      projected.project(view.camera);
      const x = (projected.x + 1) * w * .5,
        y = (1 - projected.y) * h * .5;
      const fade = clamp((shell - t) * 2.2),
        r = unit * (.135 + .062 * (1 - fade));
      c.translate(x, y);
      c.globalAlpha = fade * .84;
      c.lineWidth = Math.max(2, r * .041);
      c.strokeStyle = a;
      const g = c.createRadialGradient(0, 0, r * .65, 0, 0, r * 1.22);
      g.addColorStop(0, '#ffffff00');
      g.addColorStop(1, b);
      c.fillStyle = g;
      c.beginPath();
      c.ellipse(0, 0, r * .96, r * 1.16, 0, 0, TAU);
      c.fill();
      c.stroke();
      c.save();
      c.scale(r * .006, r * .006);
      c.translate(112, -62);
      const shield = new Path2D('M0 -33 L30 -24 L28 8 Q22 28 0 37 Q-22 28 -28 8 L-30 -24 Z');
      c.fillStyle = b;
      c.fill(shield);
      c.strokeStyle = '#ffffff';
      c.stroke(shield);
      c.beginPath();
      c.moveTo(-13, 0);
      c.lineTo(-3, 11);
      c.lineTo(14, -10);
      c.stroke();
      c.restore()
    }
    c.restore()
  }

  function draw() {
    talk.hidden = true;
    const p = s.partner,
      t = s.t;
    if (s.mode !== 'ride' || !p?.rank || !p.started || NYStory.active) return;
    const w = innerWidth,
      h = innerHeight;
    const rapid = s.phase === 'road' && s.drive.boost && s.speed * 3.6 >= 108;
    if (p.rank === 5 && rapid && !fast) interact('speed');
    fast = rapid;
    if (current) {
      const age = t - current.start,
        len = current.solo ? d.solo : d.duration;
      if (age >= len) {
        current = null;
        first = second = null;
        line.replaceChildren();
        hud.classList.remove('duoReply');
        panel.dataset.replied = '0';
        panel.dataset.event = '';
        arranged = '';
        if (pending) {
          open(pending.key, pending.solo);
          pending = null
        }
      }
    }
    if (current) {
      const age = t - current.start,
        len = current.solo ? d.solo : d.duration;
      const reply = second && age >= d.reply;
      if (reply && !answer) {
        sticker(talk.getContext('2d'), 'idle', false, second);
        panel.dataset.replied = '1';
        answer = true
      }
      placeTalk(!reply, reply ? age - d.reply : age, (reply || !second ? len : d.reply) - age)
    }
    const sky = s.phase !== 'road';
    const chip = t < until ? note : p.sync ? '同步 ' + Math.ceil(p.sync) + ' 秒' : p.feast && !sky ? '开饭 ' + Math.ceil(p.feast) + ' 秒' : p.guard && !sky ? '守护就绪' : '';
    if (!current && !chip) {
      if (!panel.hidden) panel.hidden = true;
      arranged = ''
    } else {
      if (chip !== label.textContent) label.textContent = chip;
      if (label.hidden === !!chip) label.hidden = !chip;
      if (!current && panel.hasAttribute('aria-label')) panel.removeAttribute('aria-label');
      const key = w + 'x' + h + '-' + s.phase + '-' + (!!second + 2 * !!first + 4 * !!chip + 8 * !!s.hunt + 16 * !!s.duel + 32 * !!s.errand + 64 * !!s.drive.scissors + 128 * !!s.airRow);
      if (arranged !== key || refresh < t) {
        arrange(w, h, false, false, !!chip);
        refresh = t + .35;
        arranged = key
      }
    }
    if (bar && bar.classList.contains('duetPulse') !== (t < light || !!p.sync)) bar.classList.toggle('duetPulse', t < light || !!p.sync);
    glow(w, h, t, p)
  }
  return {
    event,
    draw
  }
}


;
