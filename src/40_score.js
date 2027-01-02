// src/score.js

// 四段配乐在同一个解码缓冲中。计时器用游戏时钟，音量和节拍交给音频时钟。
function rideScore(ac, track) {
  let djBuf;
  const radios = {};
  const resumeAt = {};
  const cues = {
    sun: [0, 32],
    drive: [32, 56],
    chase: [56, 80],
    sky: [80, 88],
    dj: [0, 24],
    peach: [0, 25.6],
    night: [0, 24]
  };
  const master = ac.createGain();
  master.gain.value = 0;
  master.connect(ac.destination);
  let buffer, active = null,
    pending = 'sun',
    until = 0,
    heat = 0,
    hold = 0,
    prev = 0,
    session = -1,
    level = -1;
  let title = 'sun',
    resumeCue = 'sun',
    prevT = -1,
    issue = '';

  function switchTo(name, rate = 1) {
    pending = name;
    if (!buffer) return;
    let t = ac.currentTime;
    if (!active && title === name && name === 'custom') return;
    if (name === active?.name) {
      if (rate !== active.rate) {
        active.rate = rate;
        active.source.playbackRate.setTargetAtTime(rate, t, .19)
      }
      return
    }
    const fade = name === 'custom' ? .045 : name === 'sky' ? .145 : name === 'chase' ? .26 : name === 'drive' ? .42 : .59;
    if (active) {
      const {
        source,
        mix
      } = active;
      if (radios[active.name] && active.name !== "nyRide") resumeAt[active.name] = ((resumeAt[active.name] || 0) + t - active.at) % source.loopEnd;
      mix.gain.cancelScheduledValues(t);
      mix.gain.setValueAtTime(clamp((t - active.at) / active.fade), t);
      mix.gain.linearRampToValueAtTime(0, t + fade);
      source.stop(t + fade + .007);
      active = null
    }
    title = name;
    if (name === 'custom') return;
    const [start, end] = cues[name], source = ac.createBufferSource(), mix = ac.createGain();
    source.buffer = radios[name] || buffer;
    source.loop = true;
    source.loopStart = start;
    source.loopEnd = min(source.buffer.duration, end);
    source.playbackRate.value = rate;
    source.connect(mix);
    mix.connect(master);
    mix.gain.value = 0;
    const duration = prevT < 0 ? .09 : fade;
    mix.gain.setValueAtTime(0, t);
    mix.gain.linearRampToValueAtTime(1, t + duration);
    source.onended = () => {
      source.disconnect();
      mix.disconnect()
    };
    const off = name === 'sun' && prevT > 0 && prevT % 2 > 1 ? 16 : 0;
    source.start(t, start + off + (resumeAt[name] || 0));
    active = {
      name,
      source,
      mix,
      fade: duration,
      at: t,
      rate
    };
    prevT = t
  }
  const decode = name => loadAudioBuffer(ac, name);
  const nyMusic = (file, name) => decode(file).then(buf => {
    radios[name] = buf;
    cues[name] = [0, buf.duration]
  }).catch(() => {});
  nyMusic('ny_menu.mp3', 'nyMenu');
  nyMusic('ny_ride.mp3', 'nyRide');
  const ready = Promise.all([decode('score_data.mp3'), decode('score_club.mp3').catch(() => null), decode('story_peach.mp3').catch(() => null), decode('story_night.mp3').catch(() => null)]).then(([decoded, dj, peach, night]) => {
    Object.assign(radios, {
      dj,
      peach,
      night
    });
    djBuf = dj;
    buffer = decoded;
    // 平滑切点的极短零交叉，避免各段首尾不同相位产生爆音。
    for (let ch = 0; ch < decoded.numberOfChannels; ch++) {
      const samples = decoded.getChannelData(ch),
        n = Math.ceil(decoded.sampleRate * .006);
      for (let [i, j] of [cues.sun, cues.drive, cues.chase, cues.sky]) {
        const head = Math.round(i * decoded.sampleRate),
          tail = min(samples.length, Math.round(j * decoded.sampleRate));
        for (let k = 0; k < n; k++) {
          const w = smooth(k / n);
          samples[head + k] *= w;
          samples[tail - 1 - k] *= w
        }
      }
    }
    switchTo(track.src ? 'custom' : pending);
    return true
  }).catch(e => {
    issue = String(e);
    console.warn('音乐未能解码', issue);
    return false
  });

  function setLevel(target) {
    if (abs(target - level) < .002) return;
    master.gain.setTargetAtTime(target, ac.currentTime, target < level ? .031 : .087);
    level = target
  }

  function tick(s, obs, volume) {
    if (session !== s.session || s.t < prev) {
      session = s.session;
      until = heat = hold = 0;
      prev = s.t
    }
    const dt = clamp(s.t - prev, 0, .18);
    prev = s.t;
    let wanted = 'sun',
      rate = 1;
    if (s.mode === 'ride') {
      const chase = (s.hunt && !s.hunt.exit && (s.hunt.mode !== 'watch' || s.hunt.taunt)) || (s.beast && !s.beast.pass && !s.beast.rushed) || (s.race && !s.race.exit && s.race.fleet);
      const sky = s.phase === 'flight' || s.phase === 'pickup' && s.drive.phaseLeft < .42 || s.phase === 'return' && s.drive.phaseLeft > 1;
      const versus = s.duel?.phase === 'run';
      const gas = versus || s.drive.throttle > .57 || s.race && !s.race.exit;
      // 单个普通路障不会改变音乐。连续两组三车道封锁或同时靠近的多车才进入高强度。
      let count = 0,
        pairs = 0,
        last = -1;
      for (let o of obs) {
        if (!routeThreat(o)) continue;
        const eta = (o.d - s.d) / max(1, s.speed - o.vs);
        if (eta < -.05 || eta > 3.7) continue;
        count++;
        if (o.pair && o.row !== last) {
          last = o.row;
          pairs++
        }
      }
      const busy = count >= 4 || pairs >= 2;
      heat = clamp(heat + (busy ? dt * 3 : -dt * 1.4));
      if (gas || heat > .64) hold = s.t + 1.42;
      if (chase) until = s.t + .54;
      if (s.phase !== 'road') until = hold = heat = 0;
      if (sky) {
        wanted = 'sky';
        rate = 1.018
      } else if (s.phase === 'pickup') {
        wanted = resumeCue
      } else if (s.t < until) {
        wanted = 'chase';
        rate = s.drive.throttle > .63 ? 1.05 : 1
      } else if (s.phase === 'road' && s.kit?.vehicle === 'base' && s.kit.sound && s.kit.station !== 'dj' && radios[s.kit.station]) wanted = s.kit.station;
      else if (djBuf && s.phase === 'road' && s.kit?.vehicle === 'base' && s.kit.sound && (gas || s.drive.burn || active?.name === 'dj' && s.t < hold)) wanted = 'dj';
      else if (s.t < hold) {
        wanted = 'drive';
        rate = s.drive.throttle > .63 ? 1.08 : 1
      }
    } else if (s.mode === 'pause') wanted = resumeCue;
    if (NYStory.active && radios.nyRide) {
      wanted = 'nyRide';
      rate = 1
    } else if (s.mode === 'menu' && radios.nyMenu) {
      wanted = 'nyMenu';
      rate = 1
    }
    resumeCue = wanted;
    if (track.src) wanted = 'custom';
    switchTo(wanted, rate);
    setLevel((s.mode === 'pause' ? .17 : s.mode === 'end' ? (NYStory.active ? .82 : .37) : 1) * volume * (wanted === 'sun' ? .81 : wanted === 'sky' ? .83 : .74))
  }
  let demoGeneration = 0;

  function preview(station) {
    const ticket = ++demoGeneration;
    if (track.src) return;
    if (!station) {
      switchTo('sun');
      return
    }
    ready.then(() => {
      if (ticket === demoGeneration && radios[station] && !track.src) switchTo(station)
    })
  }
  return {
    ready,
    tick,
    setLevel,
    master,
    preview,
    get cue() {
      return title
    },
    get issue() {
      return issue
    }
  }
}

;
