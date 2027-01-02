// src/festival.js
// The welcome letter is fixed at the moment of opening. Never reroll on replay.
const nyGreetings = [
  '愿你喜欢的人，也正朝你的方向跑来。',
  '新的一年，愿你每一次出发，都有人在终点等你。',
  '骑慢一点也没关系，今晚的烟花会等你。',
  '愿你走过弯弯的山路，总能遇见想看的风景。',
  '愿你有说走就走的勇气，也有随时能回去的家。',
  '愿你想做的事，在今年有一个漂亮的开头。',
  '愿你的日子里有晴天、有晚风，还有刚刚好的好运。',
  '把第一朵烟花送给你。愿你一路平安，笑声不断。',
  '愿你等了很久的好消息，在今年敲门。',
  '愿你有勇气拐进一条新路，也有朋友陪你兜风。',
  '今年也给自己放几次假，去看看傍晚的云吧。',
  '愿你忙完一天，回家总有一盏灯为你亮着。',
  '愿你攒了很久的心愿，今年能一件件打上勾。',
  '愿你和想念的人，下次见面不用等太久。',
  '新的一年，愿你有睡到自然醒的早晨，也有舍不得散场的夜晚。',
  '愿你偶尔绕点远路，刚好撞见一场好看的日落。',
  '愿你说出「我想试试」的时候，身边有人说「走啊」。',
  '愿你新的一年，笑起来的次数比烟花的星点还多。',
  '今年的第一阵山风，替我把好运捎给你。',
  '明年再来这里吧。到时候，记得告诉我愿望实现了没。'
];

function nyShowcase(renderer) {
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(),
    hero = makeRider(false, 'kimono');
  scene.add(hero.root);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const saved = light.value.clone(),
    shade = dayTones.value.clone();
  return t => {
    let ar = innerWidth / Math.max(1, innerHeight),
      vertical = ar <= 1.08,
      H = vertical ? max(5.54, 2.25 / ar) : 3.3,
      W = ar * H,
      side = vertical ? .5 : .267,
      top = vertical ? .26 : .497;
    Object.assign(cam, {
      left: -W * side,
      right: W * (1 - side),
      top: H * top,
      bottom: -H * (1 - top)
    });
    cam.updateProjectionMatrix();
    cam.position.set(0, 1.61, 10);
    cam.lookAt(0, 1.227, 0);
    hero.animate(t, {
      pose: true
    });
    let p = reduced.matches ? 1 : smooth(t / 1.52),
      zoom = reduced.matches ? 1 : clamp(t / .43);
    hero.root.rotation.y = (p - 1) * Math.PI * 2 + .15 * sin(t * 1.56);
    hero.root.scale.setScalar(.64 + .36 * smooth(zoom) + .12 * sin(Math.PI * zoom));
    hero.root.position.y = (1 - zoom) * .18 + .03 * sin(3 * t);
    const prev = sunMode.value;
    saved.copy(light.value);
    shade.copy(dayTones.value);
    try {
      sunMode.value = 0;
      light.value.set(-.47, .81, .92).normalize();
      dayTones.value.set(0, 0, 0);
      renderer.render(scene, cam)
    } finally {
      light.value.copy(saved);
      dayTones.value.copy(shade);
      sunMode.value = prev
    }
  }
}

function makeFestival(view, sim, renderer, sound, hud) {
  const s = sim.s,
    P = rideProfile,
    w = get('nyWindow'),
    body = document.body;
  const panel = {
    write: 'nyForm',
    gift: 'nyBox',
    card: 'nyCard',
    route: 'nyRoutePanel',
    end: 'nyDone'
  };
  const shots = [13.37, 14.82, 15.61, 16.41, 17.62, 17.83, 18.692, 18.93, 19.44];
  let page = '',
    clock = 0,
    hero = null,
    movie = null,
    cut = null,
    nextShot = 0,
    again = false,
    endW = 0,
    endH = 0;

  function stopCut() {
    if (cut) {
      cut.dispose();
      cut = null;
      sound.unlock();
      sound.vol()
    }
  }
  const read = () => P.state.nyFest27 || {};
  const txt = (id, text) => get(id).textContent = text;

  function open(key) {
    page = key;
    clock = 0;
    w.dataset.page = key;
    show('nyWindow', !!key);
    get('nyStage').hidden = !panel[key];
    for (const k in panel) get(panel[k]).hidden = k !== key;
    get('nyShow').hidden = key !== 'film';
    get('nyError').hidden = true;
    get('landing').inert = !!key;
    show('landing', !key && s.mode === 'menu');
    body.classList.toggle('nyGallery', key === 'card');
    body.classList.toggle('nyFilm', key === 'film' || key === 'fade' || key === 'end');
    if (key) {
      sim.clearInput();
      document.activeElement?.blur?.()
    } else queueMicrotask(() => hud.platform.menu())
  }

  function error() {
    get('nyError').hidden = false
  }

  function form() {
    open('write');
    const entry = read();
    get('nyName').value = entry.name || '';
    txt('nyTip', '昵称仅保存在这台设备上')
  }

  function gift() {
    open('gift');
    get('nyBox').classList.remove('opened');
    get('nyUnbox').disabled = false;
    txt('nyTo', '送给 ' + read().name + ' 的礼物')
  }

  function welcome() {
    P.sync();
    if (P.blocked) {
      form();
      error();
      return
    }
    if (!read().name) form();
    else if (!read().opened || !P.state.owned.kimono) gift();
    else if (!read().blessing && !P.festival('open')) {
      open('route');
      error()
    } else open('')
  }

  function letter(old) {
    const a = read();
    again = old;
    if (!hero) hero = nyShowcase(renderer);
    txt('nyGot', old ? '我的新年贺卡　/　2027' : '新装已入衣橱　/　元旦赠礼');
    txt('nyRecipient', a.name + '，新年快乐！');
    txt('nyReply', a.blessing);
    txt('nyCardBack', old ? '返回剧情' : '回到主页');
    txt('nyCardGo', old ? '再去看看' : '前往剧情');
    if (old) txt('nyCardGo', a.completed ? '重看烟花' : '骑车出发');
    open('card')
  }

  function invite() {
    P.sync();
    const a = read();
    if (!a.opened || !P.state.owned.kimono) {
      welcome();
      return
    }
    if (!a.blessing && !P.festival('open')) {
      open('route');
      error();
      return
    }
    txt('nyQuestion', a.completed ? '你已经体验过这段故事，是否再次体验？' : '从夕阳下的街道出发，沿着山路的灯火，去赴一场烟花之约。');
    txt('nySlideHint', !mobileInput() ? '山路漂移　向弯内转向并按住 S，蓄满松开 S。' : saveData.touchMode === 'buttons' ? '山路漂移　按住弯内方向和刹车，蓄满松刹车。' : '山路漂移　左手滑向弯内，右手下滑按住，蓄满松右手。');
    get('nyViewFilm').hidden = !a.completed;
    txt('nyGo', a.completed ? '再次体验' : '骑车出发');
    open('route')
  }

  function start() {
    P.sync();
    if (!read().opened || !P.state.owned.kimono) {
      welcome();
      return
    }
    sound.unlock();
    open('');
    NYStory.active = true;
    NYStory.progress = 0;
    body.classList.add('nyRide');
    view.equip(nyKit());
    sim.clearInput();
    sim.start(true, 20270101, false);
    txt('nyRem', '2,027')
  }

  function restore() {
    stopCut();
    NYStory.active = false;
    NYStory.progress = 0;
    body.classList.remove('nyRide');
    if (movie) {
      movie.dispose();
      movie = null
    }
    P.sync();
    view.equip(P.loadout());
    open('')
  }

  function home() {
    const fromTrip = NYStory.active || s.mode !== 'menu';
    restore();
    if (fromTrip) sim.menu()
  }

  function finish() {
    if (page !== 'film' && page !== 'fade') return;
    stopCut();
    if (movie) movie.render(20);
    const persisted = P.festival('finish');
    const a = read();
    txt('nySign', a.name + '，谢谢你赶来。今年也要一起骑车呀。');
    txt('nyPostcard', a.blessing);
    open('end');
    if (!persisted) error()
  }

  function film() {
    if (!NYStory.active && !read().completed) return;
    sim.clearInput();
    s.mode = 'end';
    NYStory.active = true;
    NYStory.progress = 1;
    body.classList.remove('nyRide');
    show('play', false);
    show('tips', false);
    stopCut();
    nextShot = 0;
    txt('nyLine', '');
    open('fade');
    sound.tick(s)
  }

  function after() {
    if (!NYStory.active || s.mode !== 'ride') return;
    const left = max(0, NYStory.length - s.distance);
    txt('nyRem', Math.ceil(left).toLocaleString('en-US'));
    if (left < .0001) film()
  }

  function render(dt) {
    if (!page) return false;
    const step = clamp(dt, 0, .08);
    clock += step;
    if (page === 'gift' && get('nyUnbox').disabled && clock > .81) letter(false);
    if (page === 'card') {
      hero(clock);
      sound.tick(s);
      return true
    }
    if (page === 'fade') {
      if (clock > .32 && !movie) {
        movie = makeNYEnding(renderer);
        movie.render(0)
      }
      if (clock > .62) {
        open('film');
        movie.render(0);
        if (nyEndingSrc) {
          sound.suspend();
          cut = nyVideoLayer(nyEndingSrc, get('nyShow'))
        }
      }
      return true
    }
    if (page === 'film') {
      if (cut) {
        const at = cut.tick(step);
        if (at === null) {
          stopCut()
        } else clock = at
      }
      if (cut) {
        txt('nyLine', '');
        if (clock >= 20) finish();
        return true
      }
      movie.render(clock);
      sound.tick(s);
      txt('nyLine', clock < .43 ? '' : clock < 4.36 ? '广　「零二，这边！」' : clock < 5.4 ? '' : clock < 8.98 ? '零二　「我来啦！」' : clock < 16.6 ? '' : '2027　新 年 快 乐');
      if (nextShot < shots.length && clock >= shots[nextShot]) {
        nextShot++;
        sound.play('nyFire')
      }
      if (clock >= 20) finish();
      return true
    }
    if (page === 'end') {
      if (endW !== innerWidth || endH !== innerHeight) {
        movie?.render(20);
        endW = innerWidth;
        endH = innerHeight
      }
      return true
    }
    return false
  }

  function back() {
    if (!get('nyError').hidden) {
      home();
      return
    }
    if (page === 'write') {
      home();
      return
    }
    if (page === 'card') again ? invite() : home();
    else if (page === 'route' || page === 'end') home();
    else if (page === 'gift' && !get('nyUnbox').disabled) form();
    else if (page === 'film') finish()
  }
  get('nyLater').onclick = home;
  get('nyNameForm').onsubmit = e => {
    e.preventDefault();
    if (page !== 'write') return;
    sound.unlock();
    const name = get('nyName').value.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '').trim();
    if (!name || [...name].length > 12) {
      txt('nyTip', '请输入 1–12 字昵称');
      return
    }
    if (P.festival('write', {
        name
      })) gift();
    else if (read().opened) invite();
    else error()
  };
  get('nyUnbox').onclick = () => {
    if (page !== 'gift' || get('nyUnbox').disabled) return;
    if (!P.festival('open')) {
      error();
      return
    }
    clock = 0;
    get('nyUnbox').disabled = true;
    get('nyBox').classList.add('opened');
    sound.play('nyOpen')
  };
  get('nyRewrite').onclick = () => {
    if (!get('nyUnbox').disabled) form()
  };
  get('nyCardBack').onclick = () => again ? invite() : home();
  get('nyCardGo').onclick = () => again ? (read().completed ? film() : start()) : invite();
  get('nyTicket').onclick = () => {
    if (!hud.shop.opened && !hud.dialog && !hud.platform.open() && !page && s.mode === 'menu') invite()
  };
  get('nyReturn').onclick = home;
  get('nyGo').onclick = start;
  get('nySkip').onclick = finish;
  get('nyExit').onclick = home;
  get('nyAgain').onclick = film;
  get('nyViewCard').onclick = () => letter(true);
  get('nyViewFilm').onclick = film;
  get('nyCancel').onclick = home;
  return {
    welcome,
    render,
    after,
    start,
    restore,
    back,
    busy: () => !!page,
    get page() {
      return page
    }
  }
}
if (typeof module === 'object' && module.exports) module.exports = {
  nyGreetings
};

;
