// src/drift.js
// Signed curvature is sampled from the same road centreline as camera and vehicle.
// Braking + steering into one mountain bend charges a burst. No changes to the base RideDrive.
function nySlideReset(s) {
  s.slide27 = {
    side: 0,
    power: 0,
    yaw: 0,
    carry: 0,
    locked: 0,
    timer: 0,
    grade: 0,
    flash: 0,
    spent: 0,
    last: 0,
    grace: 0,
    entry: 0,
    coast: 0,
    approach: 0,
    next: 0
  }
}

function nySlideStep(s, keys, dt, events, courseTurn = null) {
  const a = s.slide27,
    D = s.drive,
    brake = keys.brake || s.brakePulse > 0;
  a.flash = max(0, a.flash - dt);
  a.timer = max(0, a.timer - dt);
  a.grace = max(0, a.grace - dt);
  const mountain = courseTurn || s.distance > 775 && s.distance < NYStory.length - 90;
  const curveAt = courseTurn || (mountain && nyTurn);
  const roadCurve = mountain ? curveAt(s.d + min(6, s.speed * .22)) : 0;
  const bend = abs(roadCurve) > .27 ? Math.sign(roadCurve) : 0;
  const ahead = mountain ? curveAt(s.d + clamp(s.speed * .9, 12, 32)) : 0;
  a.grade = bend;
  a.next = abs(ahead) > .27 ? Math.sign(ahead) : 0;
  if (!brake && !a.side) {
    a.approach = s.speed;
    a.coast = .42
  } else a.coast = max(0, a.coast - dt);
  const button = Number(!!keys.right) - Number(!!keys.left);
  const dx = s.target === undefined ? 0 : s.target - s.x;
  const intent = button || (abs(dx) > .09 ? Math.sign(dx) : abs(s.vx) > 1.3 ? Math.sign(s.vx) : 0);
  if (intent) {
    a.last = intent;
    a.grace = .28
  }
  if (a.locked && a.locked !== bend && a.timer <= 0) a.locked = 0;
  const blocked = !mountain || s.phase !== 'road' || s.stun > 0 || s.slip > 0 || s.launch > 0 || D._recover > 0;
  if (blocked || a.side && (intent === -a.side || bend === -a.side)) {
    a.side = 0;
    a.power = 0;
    a.carry = 0
  }
  if (!a.side && !blocked && !a.locked && a.timer <= 0 && brake && !a.releaseLock && !D.burn && bend && a.last === bend && a.grace > 0 && s.speed >= 4.9) {
    a.side = bend;
    a.entry = max(11, s.speed, a.coast > 0 ? a.approach : 0);
    a.power = 0;
    a.carry = 0;
    events('nyDrift', bend)
  }
  if (a.side) {
    if (!brake || !bend || a.carry >= 1.28) {
      const strength = a.power,
        side = a.side;
      a.side = 0;
      a.power = 0;
      if (strength >= .99 && !blocked) {
        // Reuse the existing nitro clock and its responsive impact/cancel behaviour.
        D.burn = D.burnTicks;
        D.boostWait = 0;
        a.timer = 1.45;
        a.locked = side;
        a.flash = .8;
        a.spent++;
        a.last = 0;
        a.grace = 0;
        events('nitro');
        a.releaseLock = !!brake
      }
    } else {
      a.carry += dt;
      a.power = clamp(a.carry / .33)
    }
  }
  if (!brake) a.releaseLock = false;
  a.yaw = damp(a.yaw, a.side * (.7 + .3 * a.power), a.side ? 10 : 7, dt);
  if (abs(a.yaw) < .001) a.yaw = 0;
  // Auto-release consumes this brake hold once. A new press can cancel nitro.
  return !!(brake && !a.side && !a.releaseLock)
}

function nyGuide(s) {
  const a = s.slide27;
  if (!a) return '';
  if (a.side) return a.power > .99 ? '松刹车 · 氮气出弯' : a.side < 0 ? '↶ 左漂移' : '右漂移 ↷';
  if (s.drive.burn) return '氮气加速';
  if (a.grade && !a.locked) return a.grade < 0 ? '↶ 左弯' : '右弯 ↷';
  if (a.next && !a.grade && !a.locked) return a.next < 0 ? '前方左弯' : '前方右弯';
  return ''
}

function nyDrawSlip(ctx, s, screen, w, h) {
  const a = s.slide27;
  if (!a || abs(a.yaw) < .05 || s.air > .05) return;
  const y = a.yaw,
    u = min(w, h),
    tail = s.t * 3.9;
  ctx.save();
  ctx.lineCap = 'round';
  for (let j = 0; j < 14; j++) {
    const v = (tail + j / 14) % 1,
      side = j % 2 ? 1 : -1;
    const pos = screen(roadPoint(s.d - .64 - v * 2.9, s.x - y * (.31 + v * .88) + side * (.05 + .21 * v), .09 + .27 * v), w, h);
    if (!Number.isFinite(pos[0]) || pos[2] >= 1) continue;
    ctx.globalAlpha = (1 - v) * abs(y) * .69;
    if (j % 3 === 0) {
      ctx.fillStyle = '#fff5e1';
      ctx.beginPath();
      ctx.arc(pos[0], pos[1], u * (.006 + v * .028), 0, TAU);
      ctx.fill()
    } else {
      ctx.strokeStyle = a.power >= .99 ? '#83ffff' : '#ffcd74';
      ctx.lineWidth = u * .003;
      ctx.beginPath();
      ctx.moveTo(pos[0], pos[1]);
      ctx.lineTo(pos[0] - u * (.01 + v * .028) * y, pos[1] + u * .015);
      ctx.stroke()
    }
  }
  ctx.restore()
}

;
