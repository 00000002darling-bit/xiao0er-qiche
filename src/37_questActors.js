// src/questActors.js

// 任务只读渲染。每个场景缓存一套，重开时收起乘客、车座和路线标记。
const errandScenes = new WeakMap();

function makeQuestActors(view) {
  if (!view?.scene || !view.moto?.spring || typeof makeErrandArt !== 'function') return {
    render() {},
    clear() {}
  };
  if (errandScenes.has(view)) return errandScenes.get(view);
  const world = group(view.scene, 'Errands'),
    spring = view.moto.spring,
    anchor = group(spring, 'Pillion', 0, .958, -1.463);
  const pool = new Map(),
    active = [],
    frame = new T.Object3D(),
    target = new T.Object3D();
  const shift = V(),
    seat = group(anchor, 'Fold out', 0, 0, .327);
  let job = null,
    phase = '',
    hadPassenger = false,
    finishX = 0,
    finishD = 0,
    pigX = 0,
    pigD = 0;
  // 任务和接应使用同一辆车的坐垫。侧边有座位时，人物只能从该侧上下车。
  let lastApproach = .52,
    delay = 0,
    late = false;
  const seatSide = fallback => abs(anchor.position.x) > .5 ? -Math.sign(anchor.position.x) : fallback;
  let lastTime = 0,
    lastPigX = 0,
    pigAngle = 0,
    coast = 0,
    lastD = 0,
    boardingSide = 1,
    pickupGap = 0;
  const sides = [-1, 1];
  // 夹具和扶手以车尾原有座垫为支点，避开下方的音响和改装排气管。
  softBox(seat, 0, -.102, -.296, .361, .066, .661, .031, '#8b4e54', 'silk', false, 16);
  softBox(seat, 0, -.059, -.318, .381, .114, .642, .039, '#3c3148', 'silk', true, 16);
  softBox(seat, 0, -.089, -.318, .385, .016, .644, .007, '#ffc174', 'silk', false, 16);
  softBox(seat, 0, -.105, -.632, .189, .046, .03, .013, '#ff654b', 'unlit', false, 12);
  for (const s of sides) {
    const x = .149 * s;
    rod(seat, [x, -.109, .037], [x, -.126, -.538], .027, '#695065', 'silk', false, 7);
    rod(seat, [x, -.118, .032], [x, -.079, -.431], .018, '#e4bab0', 'chrome', false, 7);
    rod(seat, [x, -.126, -.199], [.239 * s, -.217, -.197], .024, '#695065', 'silk', false, 8);
    rod(seat, [.213 * s, -.216, -.197], [.315 * s, -.216, -.197], .033, '#4e3d52', 'silk', false, 8);
    rod(seat, [x, -.071, -.053], [x, .328, -.053], .015, '#dfb3a7', 'chrome', false, 8);
    rod(seat, [.092 * s, .33, -.053], [.224 * s, .33, -.053], .023, '#633e46', 'silk', false, 8)
  }
  pack(seat);
  anchor.visible = false;
  // 在相遇点下方做一个贴地的光圈，不遮车道、头顶或 HUD。
  const mark = group(world, 'Meeting point');
  ring(mark, 0, .037, 0, .839, .026, '#ffc046', 'unlit', false, 30, 4).rotation.x = PI / 2;
  ring(mark, 0, .037, 0, .72, .013, '#fff9d6', 'unlit', false, 30, 4).rotation.x = PI / 2;
  pack(mark);
  mark.visible = false;

  function getArt(kind, id = kind, parent = world) {
    let part = pool.get(id);
    if (!part) {
      part = makeErrandArt(kind);
      pool.set(id, part);
      if (kind === 'child' || kind === 'grandma') {
        part.moves = [];
        part.root.traverse(o => {
          if (o.isGroup && ['Pelvis', 'Spine', 'Head', 'Wave', 'Hip', 'Knee'].includes(o.name))
            part.moves.push({
              node: o,
              p: V(),
              q: new T.Quaternion()
            });
          if (o.material?.map === blob) part.shade = o
        })
      }
    }
    if (part.root.parent !== parent) parent.add(part.root);
    part.root.visible = true;
    active.push(part.root);
    return part
  }

  function clear() {
    hide();
    world.visible = false;
    anchor.visible = false;
    delete spring.userData.guestWind;
    job = null;
    hadPassenger = false;
    phase = '';
    pigAngle = 0;
    lastTime = 0;
    lastApproach = .52;
    delay = 0
  }

  function hide() {
    for (const p of active) p.visible = false;
    active.length = 0;
    mark.visible = false
  }

  function place(part, d, x, heading = 0, y = .023, scale = 1) {
    placeOnRoad(part.root, d, x, y, heading);
    part.root.scale.setScalar(scale)
  }

  function location(s, detail, d, x, rot = 0, scale = 1) {
    const z = d - s.d;
    if (z < -10 || z > 148) return;
    const who = getArt(detail);
    place(who, d, x, rot, .023, scale);
    who.pose(s.t, 'wait');
    if (detail === 'child' || detail === 'grandma' || detail === 'grandpa') {
      mark.visible = true;
      placeOnRoad(mark, d, x, .018);
      mark.scale.setScalar(scale * (1 + .066 * sin(s.t * 5.6)))
    }
    return who
  }
  // 模拟步先于主相机。用与 gameView.frame 相同的俯仰、倾斜和悬挂来计算本帧的座垫世界位置。
  function saddle(s) {
    const road = s.phase === 'road' || !s.phase;
    placeOnRoad(frame, s.d, road ? s.x : s.followX, (s.jump || 0) + .002, PI);
    frame.rotateZ(((road ? s.lean : s.followLean) || 0) * .312);
    frame.rotateX((s.pitch || 0) + (s.drive?.boost === 'yellow' ? .056 * s.boost : 0));
    const bump = sin(s.d * 1.46) * .009 + sin(s.d * 4.76) * .0029 - (s.shock || 0) * .051;
    // 在车体局部坐标取偏移量，再变回世界，避免压弯中切换父节点跳一下。
    shift.copy(anchor.position);
    shift.y += bump;
    frame.position.add(shift.applyQuaternion(frame.quaternion));
  }

  function sit(who, t, m, u) {
    if (u >= .9999) {
      who.pose(t, 'riding');
      return
    }
    if (u <= .0001) {
      who.pose(t, m);
      return
    }
    who.pose(t, 'riding');
    for (const a of who.moves) {
      a.p.copy(a.node.position);
      a.q.copy(a.node.quaternion)
    }
    who.pose(t, m);
    for (const a of who.moves) {
      a.node.position.lerp(a.p, u);
      a.node.quaternion.slerp(a.q, u)
    }
    if (who.shade) who.shade.visible = false
  }

  function approach(s, q, t = q.time) {
    const side = boardingSide;
    lastApproach = min(.52, t);
    if (t >= .52) {
      const who = getArt(q.kind, q.kind, anchor);
      who.root.position.set(0, 0, 0);
      who.root.rotation.set(0, 0, 0);
      who.root.scale.setScalar(1);
      who.pose(s.t, 'riding');
      return
    }
    const who = getArt(q.kind),
      step = clamp(t / .52),
      u = smooth(step),
      lift = sin(PI * step);
    saddle(s);
    // 先在车头外侧向座椅一边让行，再平行绕过驾驶位，从侧方落座。
    // 迟到的换道会让起点靠近车身，先在原侧让开车轮再绕行。
    const x = s.phase === 'road' ? s.x : s.followX;
    const sx = q.startX - x;
    const offset = max(1.19, abs(anchor.position.x) + .25);
    const broad = late ? smooth(step / .213) : 0;
    const move = smooth(late ? (step - .19) / .317 : step / .422);
    const past = smooth(late ? (step - .44) / .401 : (step - .25) / .567);
    const join = smooth((step - .53) / .47);
    const forward = mix(mix(pickupGap, 1.86, broad), anchor.position.z, past);
    const nearX = x + mix(mix(sx, Math.sign(sx || side) * offset, broad), side * offset, move);
    place(who, s.d + forward, nearX, -Math.sign(q.startX) * .28, .023, 1.16 - .16 * u);
    who.root.position.y += lift * (q.kind === 'grandma' ? .274 : .426) + (frame.position.y - .023) * u;
    who.root.position.lerp(frame.position, join);
    who.root.quaternion.slerp(frame.quaternion, u);
    sit(who, s.t, 'wait', smooth((step - .11) / .824))
  }

  function arrive(s, q, ok) {
    const nana = q.kind === 'grandma',
      side = seatSide(abs(finishX) > 1.08 ? -Math.sign(finishX) : Math.sign(finishX || q.startX) || 1),
      t = max(0, q.time - delay);
    const x = s.phase === 'road' ? s.x : s.followX;
    const step = clamp(t / (nana && ok ? .98 : .59)),
      u = smooth(step),
      swing = sin(PI * step);
    const door = nana && ok,
      viewLimit = clamp((view.camera?.aspect || 1) * 3.125, 1.27, 2.81);
    const exitX = door ? q.x : finishX + side * max(1.23, min(1.98, viewLimit - .3 * side * finishX));
    const gateD = door ? q.d - 3.5 : finishD + coast + u * .571;
    if (!door && gateD < s.d - 5.7) return;
    saddle(s);
    const who = getArt(q.kind),
      board = door ? smooth((t - .707) / .88) : 0;
    placeOnRoad(target, gateD + board * 1.484, exitX, .026 + board * .63, door ? PI : side * -.49);
    const p = who.root;
    if (door) {
      // 救护车可能在折座另一边。先沿外侧走过车头再朝后门靠拢。
      const spread = side * max(1.254, abs(anchor.position.x) + .182);
      const d = mix(anchor.position.z, 1.189, smooth((step - .188) / .503));
      roadPoint(s.d + d, x + spread, .035, shift);
      p.position.lerpVectors(frame.position, shift, smooth(step / .432)).lerp(target.position, smooth((step - .564) / .436))
    } else p.position.lerpVectors(frame.position, target.position, u);
    p.position.y += swing * (door ? .191 : .354);
    const arc = side * (door ? .107 : .252) * swing,
      rd = road(s.d);
    p.position.x += arc * rd.co;
    p.position.z += arc * rd.si;
    p.quaternion.copy(frame.quaternion).slerp(target.quaternion, u);
    p.scale.setScalar((1 + .137 * u) * (door ? 1 - smooth((board - .786) / .214) : 1));
    if (p.scale.x < .012) {
      p.visible = false;
      return
    }
    sit(who, s.t, ok ? 'thanks' : 'run', 1 - smooth((step - .1) / .811));
    if (who.shade && board > 0) who.shade.visible = false
  }

  function render(s) {
    const q = s.errand;
    if (q && view.moto.guestSeat) {
      anchor.position.fromArray(view.moto.guestSeat);
      seat.visible = !!view.moto.needsGuestPad
    }
    if (!q) {
      if (job) clear();
      return
    }
    const first = job !== q;
    if (first) {
      clear();
      job = q;
      lastPigX = q.x
    }
    hide();
    world.visible = true;
    const child = q.kind === 'child',
      nana = q.kind === 'grandma',
      passenger = child || nana,
      ok = q.phase === 'finish',
      done = ok || q.phase === 'fail';
    const t = s.t,
      dt = clamp(t - lastTime, .001, .15);
    lastTime = t;
    if (phase !== q.phase) {
      phase = q.phase;
      if (phase === 'ride') {
        hadPassenger = true;
        pickupGap = clamp(q.startD - s.d + q.time * s.speed, -1.38, 2.8);
        boardingSide = seatSide(abs(q.startX - s.x) > .58 ? Math.sign(q.startX - s.x) : abs(s.x) > 2.91 ? -Math.sign(s.x) : Math.sign(q.startX) || 1);
        late = pickupGap < 1.64 && boardingSide * (q.startX - s.x) < -.56
      }
      if (done) {
        finishX = s.x;
        finishD = s.d;
        pigX = q.x;
        pigD = q.d;
        lastD = s.d;
        coast = 0;
        if (ok && passenger) hadPassenger = true;
        if (passenger && hadPassenger && !ok) delay = max(0, .52 - lastApproach)
      }
    }
    if (done) {
      // 落地后沿路滑行一小段再减速，绝不随镜头倒退。
      coast += max(0, s.d - lastD) * (1 - smooth((q.time - delay - .481) / .496));
      lastD = s.d
    }
    if (passenger) {
      const collecting = q.phase === 'wait',
        remain = (q.startD - s.d) / max(9, s.speed || 12);
      const fold = collecting ? smooth(1 - remain / .73) : done ? hadPassenger ? 1 - smooth((q.time - delay - .286) / .417) : 0 : 1;
      anchor.visible = fold > .014;
      seat.scale.z = max(.005, fold);
      if (fold > .001) spring.userData.guestWind = mix(1.52, .195 + .042 * (s.boost || 0), smooth(fold * 1.78));
      else delete spring.userData.guestWind;
      if (collecting || !hadPassenger) {
        if (q.startD - s.d > -3.746) location(s, q.kind, q.startD, q.startX, -Math.sign(q.startX) * .28, 1.16);
        return
      }
      const dist = q.d - s.d;
      if (nana && dist < 142 && dist > -3.28) {
        const car = getArt('ambulance');
        place(car, q.d, q.x, PI);
        car.pose(t, ok ? 'thanks' : 'wait');
        if (ok) {
          // 以任务时钟驱动车门。乘客进入后再合拢，跳帧时也与接人动作对齐。
          const wide = 1.43 * smooth(q.time / .436) * (1 - smooth((q.time - 1.545) / .391));
          for (const piece of car.root.children)
            if (piece.name === 'Door') piece.rotation.y = -Math.sign(piece.position.x) * wide
        }
      } else if (child) location(s, 'school', q.d, 0);
      if (!done) approach(s, q);
      else if (q.time < delay) approach(s, q, .52 - delay + q.time);
      else arrive(s, q, ok);
      return
    }
    if (q.kind === 'pig') {
      if (q.startD > s.d - 3.265) location(s, 'grandpa', q.startD, q.startX, -Math.sign(q.startX) * .44, 1.19);
      const f = ok ? smooth(q.time / .317) : 0;
      // 竖屏优先向镜头中央的空侧弹开，保留两眼与星星，不滑出屏幕。
      const mid = finishX * .70,
        limit = clamp((view.camera?.aspect || 1) * 3.96, 1.36, 3.105);
      const side = abs(finishX - mid) > .463 ? -Math.sign(finishX) : Math.sign(pigX - finishX) || 1;
      const dest = clamp(finishX + side * 1.53, mid - limit, mid + limit);
      const px = ok ? mix(pigX, dest, f) : q.x;
      const pd = ok ? pigD + coast + f * 1.07 : q.d;
      if (pd < s.d - 4.675 || pd > s.d + 132) return;
      const who = getArt('pig');
      pigAngle = damp(pigAngle, clamp((q.x - lastPigX) / dt * .083, -.587, .587), 9.3, dt);
      lastPigX = q.x;
      place(who, pd, px, PI - pigAngle * (1 - f) + side * PI * f, .028 + .189 * sin(PI * f), 1.065);
      who.pose(t, ok ? 'dizzy' : 'run');
      return
    }
    if (q.kind === 'cell') {
      location(s, 'station', q.d, 0);
      let slot = 0;
      for (const c of q.cells || []) {
        if (c.passed || c.taken || c.d < s.d - 2.395 || c.d > s.d + 118) continue;
        const who = getArt('cell', 'cell' + slot++);
        place(who, c.d, c.x);
        who.pose(t + c.d * .097, 'wait')
      }
    }
  }
  const result = {
    render,
    clear
  };
  errandScenes.set(view, result);
  return result
}

;
