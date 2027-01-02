// src/audio.js

// 本地配乐与即时音效分别控制音量。
function makeAudio() {
  const track = get('bgm');
  let score, lastState = null,
    sample, loading, duck = 0,
    count = 0;
  let gibberish, chatter, farmer, cupRadio;
  // 初日杯结算只响一次。把两层短音单独保存，离开面板、重开或切后台都能立刻收掉。
  const cupTones = new Set();

  function stopCupPayout() {
    for (const o of cupTones) {
      o.disconnect();
      o.stop()
    }
    cupTones.clear()
  }

  function cupTalk(index) {
    if (!cupRadio || !(index >= 1 && index <= 4)) return;
    // 四句原创无词电台音效。各取独立语气，只在本车附近及赛段变化时触发。
    const [from, end, rate] = [null, [0, 1.35, 1.14],
      [1.60, 2.29, .88],
      [3, 3.84, 1],
      [4.49, 5.27, .96]
    ][index];
    stopChat();
    const a = ac.createBufferSource(),
      g = ac.createGain(),
      t = ac.currentTime,
      len = (end - from) / rate;
    a.buffer = cupRadio;
    a.playbackRate.value = rate;
    g.gain.setValueAtTime(.01, t);
    g.gain.linearRampToValueAtTime(.75, t + .023);
    g.gain.setValueAtTime(.75, t + len - .06);
    g.gain.linearRampToValueAtTime(0, t + len);
    a.connect(g);
    g.connect(bus);
    a.start(t, from, end - from);
    chatter = a;
    duck = t + len + .22;
    a.onended = () => {
      if (chatter === a) chatter = null;
      a.disconnect();
      g.disconnect()
    }
  }

  function farmerTalk(end) {
    if (!farmer) return;
    stopChat();
    const a = ac.createBufferSource(),
      g = ac.createGain();
    a.buffer = farmer;
    const t = ac.currentTime;
    g.gain.value = .78;
    a.connect(g);
    g.connect(bus);
    a.start(t, end ? 2.25 : 0, end ? 3.15 : 2.17);
    chatter = a;
    duck = t + 2;
    a.onended = () => {
      if (chatter === a) chatter = null;
      a.disconnect();
      g.disconnect()
    }
  }

  function stopChat() {
    if (chatter) {
      chatter.stop();
      chatter = null
    }
  }

  function talk() {
    if (!gibberish) return;
    stopChat();
    const fx = ac.createBufferSource(),
      l = ac.createGain();
    fx.buffer = gibberish;
    fx.playbackRate.value = 1.06;
    fx.connect(l);
    l.connect(bus);
    const t = ac.currentTime;
    l.gain.setValueAtTime(.68, t);
    l.gain.setValueAtTime(.68, t + 2.04);
    l.gain.linearRampToValueAtTime(0, t + 2.49);
    fx.start(t);
    fx.stop(t + 2.5);
    chatter = fx;
    fx.onended = () => {
      if (chatter === fx) chatter = null;
      fx.disconnect();
      l.disconnect()
    };
    duck = t + 2.1
  }
  const pickupData = ['pickup_0.mp3', 'pickup_1.wav'];

  function prime(i = 0) {
    if (!ac || sample || i > 1) return;
    loading = loadAudioBuffer(ac, pickupData[i]).then(buffer => sample = buffer).catch(() => prime(i + 1))
  }

  function pickup() {
    const fire = () => {
      if (!sample) return;
      const fx = ac.createBufferSource();
      fx.buffer = sample;
      fx.connect(bus);
      fx.start();
      count++;
      fx.onended = () => fx.disconnect();
      duck = ac.currentTime + 1.48
    };
    if (sample) fire();
    else loading?.then(fire)
  }
  let ac, bus, power, filter, motor = [],
    motorGain, wind, noise, unlocked = false,
    muted = 0,
    lastAnimal = -9,
    io = 0;

  function unlock() {
    if (!ac) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      ac = new Audio();
      prime();
      bus = ac.createGain();
      bus.connect(ac.destination);
      score = rideScore(ac, track);
      loadAudioBuffer(ac, 'gibberish.mp3').then(b => gibberish = b).catch(() => {});
      loadAudioBuffer(ac, 'cupRadio.mp3').then(b => cupRadio = b).catch(() => {});
      loadAudioBuffer(ac, 'farmer.mp3').then(b => farmer = b).catch(() => {});
      noise = ac.createBuffer(1, ac.sampleRate * 1.56, ac.sampleRate);
      let arr = noise.getChannelData(0);
      for (let j = 0; j < arr.length; j++) arr[j] = Math.random() * 2 - 1;
      motorGain = ac.createGain();
      motorGain.gain.value = 0;
      filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 474;
      motorGain.connect(filter);
      filter.connect(bus);
      for (let [type, pitch, amp] of [
          ['sawtooth', 1, .22],
          ['triangle', 2.018, .492],
          ['sine', .496, .313],
          ['sine', 3.006, .121]
        ]) {
        const o = ac.createOscillator(),
          v = ac.createGain();
        v.gain.value = amp;
        o.type = type;
        o.frequency.value = 56 * pitch;
        o.connect(v);
        v.connect(motorGain);
        o.start();
        motor.push([o, pitch])
      }
      const hiss = ac.createBufferSource(),
        lp = ac.createBiquadFilter();
      lp.type = 'bandpass';
      lp.frequency.value = 865;
      lp.Q.value = .516;
      wind = ac.createGain();
      wind.gain.value = 0;
      hiss.buffer = noise;
      hiss.loop = true;
      hiss.connect(lp);
      lp.connect(wind);
      wind.connect(bus);
      hiss.start();
      vol()
    }
    if (ac.state === 'suspended' || ac.state === 'interrupted') ac.resume().catch(() => {});
    if (track.src && track.paused && !document.hidden) track.play().catch(() => {});
    unlocked = true
  }

  function vol() {
    track.muted = saveData.mute;
    if (bus) bus.gain.setTargetAtTime(saveData.mute ? 0 : saveData.sfx, ac.currentTime, .017);
    if (lastState && ac) {
      tick(lastState);
      return
    }
    track.volume = clamp(saveData.music);
    if (score) score.setLevel(saveData.mute ? 0 : saveData.music * .76)
  }

  function tick(s, items = window.game?.sim?.obs || []) {
    lastState = s;
    if (!ac) return;
    const t = ac.currentTime,
      go = s.mode === 'ride' || s.mode === 'intro',
      menu = s.mode === 'menu',
      v = s.speed / 11.11;
    const gain = saveData.music * (1 - .67 * clamp((duck - t) * 4));
    score?.tick(s, items, saveData.mute ? 0 : gain);
    const trackLevel = clamp(gain * (s.mode === 'pause' ? .17 : s.mode === 'end' ? .37 : 1));
    if (abs(track.volume - trackLevel) > .003) track.volume = trackLevel;
    const hz = 43.1 + v * 28.3 + s.air * 12.27 + sin(19 * t) * 1.089 + sin(6.23 * t) * 2.07;
    for (let [o, k] of motor) o.frequency.setTargetAtTime(hz * k, t, .056);
    filter.frequency.setTargetAtTime(346 + v * 98 + s.boost * 226, t, .097);
    motorGain.gain.setTargetAtTime(go ? (s.phase === 'road' ? .156 + s.boost * .063 : .032) : menu ? .047 : 0, t, .071);
    wind.gain.setTargetAtTime(go ? .018 + v * .023 + s.dash * .028 : 0, t, .151)
  }

  function sweep(type, curve, dt = .147, amp = .181, offset = 0, lp = 0) {
    const start = ac.currentTime + offset,
      o = type === 'noise' ? ac.createBufferSource() : ac.createOscillator(),
      v = ac.createGain(),
      f = ac.createBiquadFilter();
    let dest;
    if (type === 'noise') {
      o.buffer = noise;
      f.type = 'bandpass';
      f.Q.value = 1.09;
      dest = f.frequency
    } else {
      o.type = type;
      dest = o.frequency;
      f.type = 'lowpass';
      f.frequency.value = lp || 5800
    }
    dest.setValueAtTime(curve[0], start);
    for (let j = 1; j < curve.length; j++) dest.exponentialRampToValueAtTime(curve[j], start + dt * j / (curve.length - 1));
    v.gain.setValueAtTime(.00001, start);
    v.gain.exponentialRampToValueAtTime(amp, start + min(dt * .16, .022));
    v.gain.setValueAtTime(amp * .67, start + .317 * dt);
    v.gain.exponentialRampToValueAtTime(.0001, start + dt);
    o.connect(f);
    f.connect(v);
    v.connect(bus);
    o.start(start);
    o.stop(start + dt + .04);
    o.onended = () => {
      cupTones.delete(o);
      o.disconnect();
      v.disconnect();
      f.disconnect()
    };
    return o
  }

  function play(k, type) {
    if (!ac) return;
    let tone = (...q) => sweep('sine', ...q),
      pop = (...q) => sweep('triangle', ...q),
      whoosh = (...q) => sweep('noise', ...q);
    if (['begin', 'end', 'menu', 'pause'].includes(k)) {
      stopChat();
      stopCupPayout()
    }
    switch (k) {
      case 'cupPayout':
        stopCupPayout();
        if (saveData.mute || !saveData.sfx) break;
        cupTones.add(tone([1298, 2060, 1844], .218, .182));
        cupTones.add(pop([651, 1240], .182, .235, .012));
        break;
      case 'cupTalk':
        cupTalk(type);
        break;
      case 'material':
        pop([426, 211, 140], .12, .14, .19);
        tone([883, 1334, 1532], .2, .114, .25);
        tone([1728, 2390, 2160], .36, .127, .44);
        break;
      case 'nyOpen':
        duck = ac.currentTime + 1.25;
        whoosh([350, 870, 3230], .39, .45);
        pop([251, 97, 49], .23, .39, .28);
        whoosh([7200, 1484, 310], .62, .55, .29);
        tone([1250, 2360, 2270], .64, .13, .345);
        for (let i = 0; i < 10; i++) {
          let f = 2300 + Math.random() * 3100;
          tone([f, f * .981], .277, .036, .39 + i * .051)
        }
        break;
      case 'nyFire':
        tone([131, 63, 39], .57, .29);
        whoosh([940, 434, 93], .91, .41);
        for (let i = 0; i < 7; i++) whoosh([3800, 740], .13, .055, .12 + i * .053);
        break;
      case 'dispatch':
        if (type === 'pig') farmerTalk(false);
        else pop([446, 680, 869], .24, .16);
        break;
      case 'onBoard':
        pop([388, 843, 878], .21, .22);
        break;
      case 'delivered':
        if (type === 'pig') farmerTalk(true);
        break;
      case 'siren':
        for (let j = 0; j < 2; j++) sweep('sine', [678, 740, 762], .145, .085, j * .21);
        break;
      case 'powerCell':
        pop([524, 864 + type * 85, 1032 + type * 115], .26, .163);
        break;
      case 'routeChoice':
        pop([520, 750, 635], .163, .124);
        break;
      case 'banter':
        talk();
        pop([712, 1180, 972], .21, .12);
        break;
      case 'duelCount':
        tone([723, 747, 703], .141, .19);
        break;
      case 'goRace':
        whoosh([311, 2314, 638], .365, .245);
        tone([1404, 1568], .319, .19);
        break;
      case 'duelLost':
        pop([392, 318, 224], .422, .16);
        break;
      case 'rivalBrake':
        whoosh([1512, 3811, 1200], .217, .24);
        break;
      case 'goldAhead':
        tone([1147, 1594, 1744], .192, .175);
        break;
      case 'credit':
      case 'bought':
        if (type?.reason === 'air') {
          if (type.sound !== 'airCoin' || saveData.mute || !saveData.sfx) break;
          const f = 965 * Math.pow(1.098, min(6, max(0, type.taken - 1)));
          tone([f * .8, f * 1.113, f], .184, .161);
          pop([f * .48, f * .92], .129, .09, .014, 3000);
          if (type.perfect) {
            tone([f, f * 1.38, f * 1.32], .27, .115, .146);
            tone([f * .67, f * .99], .208, .053, .177)
          }
          break
        }
        for (let j = 0; j < (type?.value || 1); j++) {
          tone([1298, 2060, 1844], .25, .182, .13 * j);
          pop([651, 1240], .214, .235, .13 * j + .033)
        }
        break;
      case 'skim':
        whoosh([246, 3596, 615], .235, .32);
        pop([410, 1416, 1190], .159, .14);
        break;
      case 'nyDrift':
        whoosh([380, 1620, 3120, 910], .56, .28);
        sweep('triangle', [561, 710, 652, 512], .4, .061);
        break;
      case 'nitroReady':
        tone([822, 1341, 1713], .25, .19);
        break;
      case 'nitro':
        sweep('sawtooth', [72, 248, 180, 583], .715, .136, 0, 768);
        whoosh([196, 3820, 1366, 462], 1.23, .48);
        break;
      case 'button':
        pop([437, 922, 778], .106, .216);
        whoosh([2240, 623], .066, .139);
        break;
      case 'begin':
        sweep('sawtooth', [62, 97, 69, 163], .682, .181, 0, 571);
        whoosh([134, 784, 329], .515, .28);
        break;
      case 'react':
        tone([370, 932, 693], .126, .135, .025);
        break;
      case 'pickup':
        pickup();
        break;
      case 'flight':
        tone([112, 55, 43], .47, .234);
        whoosh([185, 2400, 3650, 723], .94, .46);
        sweep('triangle', [136, 439, 993, 670], .36, .181, .045, 1880);
        break;
      case 'return':
        whoosh([1860, 506, 112], .52, .207);
        break;
      case 'healed':
      case 'feast':
        pop([634, 1147, 1693], .208, .186);
        tone([1138, 1740, 2081], .26, .148, .112);
        whoosh([1261, 2388, 3862], .23, .17, .017);
        break;
      case 'courier':
        for (let lag of [0, .15]) {
          tone([1125, 1196, 1136], .228, .145, lag);
          tone([2224, 2213], .204, .064, lag)
        }
        break;
      case 'convoy':
        sweep('sawtooth', [226, 239, 203], .29, .18, 0, 917);
        sweep('sawtooth', [295, 293, 271], .36, .155, .237, 1050);
        whoosh([183, 626], 1.06, .226);
        break;
      case 'overfly':
        whoosh([78, 523, 1934, 496, 91], .621, .42);
        sweep('sawtooth', [122, 272, 181, 109, 76], .59, .156, 0, 661);
        break;
      case 'yellow':
        whoosh([293, 1570, 2367, 427], .89, .41);
        tone([104, 182, 752], .54, .219);
        break;
      case 'scissors':
        whoosh([6635, 2196], .12, .34);
        tone([1450, 2272], .267, .16, .083);
        break;
      case 'item':
        tone([820, 1327, 1211], .198, .19);
        break;
      case 'crack':
        whoosh([1976, 322, 187], .34, .34);
        break;
      case 'horn':
        sweep('sawtooth', [246, 244, 214], .283, .15, 0, 856);
        sweep('sawtooth', [305, 296], .289, .11, .247, 943);
        break;
      case 'notice':
      case 'disturb':
        tone([116, 51, 38], .612, .4);
        pop([566, 444, 218], .25, .103, .145, 1552);
        whoosh([1301, 190, 84], .61, .389);
        break;
      case 'tail':
      case 'snarl':
      case 'closing':
        sweep('sawtooth', [64, 58, 96, 72, 48], .95, .161, .03, 333);
        whoosh([263, 547, 374, 115], .86, .316);
        pop([86, 125, 72], .67, .212, .066, 493);
        break;
      case 'stomp': {
        const power = clamp(1 - (type.gap - 3) / 21, .068, .94);
        tone([137, 72, 45], .176, power * .202);
        whoosh([436, 179, 94], .155, power * .196, .015);
        break
      }
      case 'lock':
        for (const t of [0, .248]) {
          pop([820, 883, 628], .215, .148, t);
          tone([410, 464, 278], .156, .145, t)
        }
        sweep('sawtooth', [48, 97, 59, 118], 1.171, .113, .154, 423);
        whoosh([127, 275, 762], 1.124, .142);
        break;
      case 'lunge':
        whoosh([115, 638, 2532, 332], .411, .49);
        sweep('sawtooth', [52, 117, 102, 63], .487, .146, 0, 413);
        break;
      case 'swipeHit':
        tone([155, 55, 36], .392, .241);
        whoosh([635, 224, 110], .418, .215);
        break;
      case 'evade':
        whoosh([1512, 3792, 1525], .317, .228);
        pop([482, 838, 1244], .281, .14);
        break;
      case 'outpaced':
        whoosh([231, 2755, 759], .46, .274);
        pop([446, 1242, 1126], .345, .173, .049);
        tone([1605, 2461], .12, .048, .168);
        break;
      case 'rumble':
        tone([66, 34, 46], .672, .36);
        whoosh([240, 82], .64, .376);
        break;
      case 'scatter':
        whoosh([1253, 224], .247, .259);
        pop([249, 82], .145, .21);
        break;
      case 'hay':
        whoosh([384, 142, 173], .741, .57);
        tone([193, 42, 36], .573, .381);
        break;
      case 'roar':
        whoosh([110, 386, 128, 64], 1.25, .48);
        sweep('sawtooth', [47, 85, 68, 46], 1.132, .26, 0, 370);
        break;
      case 'blue':
        whoosh([144, 702, 1784, 326], 1.204, .609);
        pop([62, 91, 265, 481], .62, .256);
        tone([64, 118, 42], .58, .341, .066);
        whoosh([2415, 592, 713], .46, .295, .218);
        break;
      case 'rise':
      case 'jump':
        pop([138, 245, 386, 692], .381, .205);
        whoosh([503, 1916], .351, .239);
        break;
      case 'landJump':
      case 'land':
        tone([184, 68, 48], .172, .34);
        whoosh([527, 103], .178, .347);
        pop([93, 168], .166, .155, .06);
        break;
      case 'leap':
        tone([568, 1452, 1378], .252, .201);
        break;
      case 'bounce':
        pop([162, 463, 171, 367], .397, .246);
        whoosh([1109, 292], .148, .316);
        break;
      case 'skid':
        sweep('sawtooth', [322, 688, 546, 818, 304], .533, .143, 0, 1297);
        whoosh([755, 1776, 817], .633, .369);
        pop([163, 83, 115, 48], .36, .367, .036);
        break;
      case 'ouch':
        whoosh([1480, 461, 113], .27, .698);
        tone([169, 44, 28], .438, .379);
        pop([438, 118, 395, 94], .455, .227, .09);
        break;
      case 'end':
        pop([368, 301, 312, 121, 68], .977, .207, .142);
        break;
      case 'pass':
        pop([423, 385, 442], .321, .114);
        whoosh([721, 215], .684, .29);
        break;
      case 'animal':
        if (ac.currentTime - lastAnimal < 1.36) break;
        lastAnimal = ac.currentTime;
        if (type === 'cow') {
          sweep('sawtooth', [112, 181, 167, 109], .895, .137, 0, 452);
          tone([227, 355, 339, 245], .774, .102)
        }
        if (type === 'sheep') sweep('triangle', [422, 533, 475, 501, 422, 455, 340], .727, .148);
        if (type === 'pig') {
          pop([297, 192, 228], .194, .19);
          pop([228, 171, 269], .217, .194, .196);
          whoosh([365, 562], .297, .196)
        }
        if (type === 'chick' || type === 'hen') {
          tone([1681, 2396, 1516], .147, .104);
          tone([1833, 2266, 1561], .154, .097, .151)
        }
        if (type === 'duck')
          for (let i = 0; i < 2; i++) sweep('sawtooth', [419, 351, 198], .242, .112, i * .218, 1133);
    }
  }

  function suspend() {
    stopCupPayout();
    if (ac?.state === 'running') ac.suspend().catch(() => {});
    track.pause()
  }
  return {
    unlock,
    vol,
    tick,
    play,
    suspend,
    get pickupCount() {
      return count
    },
    get sample() {
      return sample
    },
    get ctx() {
      return ac
    },
    get master() {
      return bus
    },
    get score() {
      return score
    }
  }
}

;
