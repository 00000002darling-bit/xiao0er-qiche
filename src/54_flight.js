// src/flight.js

// 机甲、车和骑手共享同一个路面坐标系，交接过程中通过世界空间进行插值。
function flightView(scene, moto, girl, assembly) {
  const mech = makeStrelizia(),
    root = mech.root;
  scene.add(root);
  root.visible = false;
  root.traverse(o => {
    if (o.isMesh && o.name !== 'ink') o.layers.enable(1)
  });
  let ghost = group(scene, 'IncomingShadow');
  shadow(ghost, 0, 0, 3.98, 4.83, .37);
  shadow(ghost, 0, 0, 5.24, 2.54, .25);
  ghost.visible = false;
  const field = new T.Mesh(new T.SphereGeometry(1, 26, 16), new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.FrontSide,
    uniforms: {
      petal: {
        value: 0
      },
      opacity: {
        value: 0
      },
      time: weather
    },
    vertexShader: `varying float p;void main(){vec4 w=modelViewMatrix*vec4(position,1.);p=1.-max(0.,dot(normalize(normalMatrix*normal),normalize(-w.xyz)));gl_Position=projectionMatrix*w;}`,
    fragmentShader: `varying float p;uniform float petal,time,opacity;void main(){gl_FragColor=vec4(mix(vec3(.37,.91,1.),vec3(1.,.54,.76),petal),opacity*((.76+.17*sin(time*5.))*pow(p,2.15)+.028));}`
  }));
  field.position.y = .85;
  field.scale.set(.935, 1.03, 1.46);
  moto.spring.add(field);
  let beacon = orb(moto.spring, 0, 1.29, .745, .167, .166, .044, '#ffffcc', 'unlit');
  const home = group(moto.spring, 'BikeSaddle', 0, .988, -.27),
    g0 = V(),
    g1 = V(),
    dest = V(),
    palm = V(),
    qp = new T.Quaternion(),
    qp1 = new T.Quaternion();

  function frame(s) {
    const rider = girl.root,
      D = s.drive,
      P = s.phase,
      pick = P === 'pickup',
      back = P === 'return',
      ground = P === 'road',
      leaving = ground && s.exitTime > 0;
    const u = pick ? 1 - D.phaseLeft / 1.2 : back ? D.phaseLeft / 1.2 : ground ? 0 : 1;
    const now = s.t,
      dash = D.wind;
    ghost.visible = !ground || leaving;
    const shield = s.shield ? 1 : 0,
      guard = smooth(s.iframes / .45);
    const halo = max(shield, guard, !ground ? (back ? 1 : smooth((u - .6) / .32)) : 0);
    field.visible = halo > .002;
    field.material.uniforms.opacity.value = halo;
    const trail = ground ? 0 : smooth((u - .66) / .27);
    beacon.visible = trail > .01;
    beacon.scale.set(.167 * trail, .166 * trail, .044 * trail);
    field.material.uniforms.petal.value = shield;
    if (rider.parent !== scene) scene.attach(rider);
    const side = s.launchX < -1.72 ? -1 : 1;
    const grasp = smooth((u - .237) / .267),
      touch = smooth((u - .335) / .192),
      lift = smooth((u - .542) / .452),
      hang = smooth((u - .571) / .273);
    const late = leaving ? smooth(1 - s.exitTime / .72) : 0,
      approach = smooth((u - .114) / .405);
    const bank = (s.lean * .138 + sin(now * 2.6) * .018) * lift;
    const drive = s.menu > 0 ? .736 : mix(.096 + min(1.35, s.speed / 20.4), 1.16 + dash * .26, lift);
    assembly.animate(s, {
      lift,
      drive: min(drive, moto.spring.userData.guestWind ?? Infinity),
      lean: mix(s.lean, s.lean * .57, lift),
      steer: -s.lean * .198,
      boost: max(s.boost, dash * .7),
      air: s.air,
      mood: s.mood,
      menu: s.menu > .96,
      shock: s.shock,
      grasp,
      hang
    });
    home.getWorldPosition(g0);
    home.getWorldQuaternion(qp);
    if (!ground) {
      const alt = Tune.flightFloor + s.alt + dash * .68 + .078 * sin(now * 4.23);
      roadPoint(s.d, s.x, alt, g1);
      qp1.setFromAxisAngle(V(0, 1, 0), PI - flightYaw(s.d, dash));
      qp1.multiply(new T.Quaternion().setFromEuler(new T.Euler(.058 + sin(now * 3.76) * .04, 0, bank)));
      g0.lerp(g1, lift);
      qp.slerp(qp1, lift);
      girl.head.rotation.x -= .094 * grasp * (1 - lift);
    }
    rider.scale.setScalar(1);
    rider.quaternion.copy(qp);
    rider.position.copy(g0).sub(dest.set(0, .988, -.27).applyQuaternion(qp));
    rider.updateWorldMatrix(true, true);
    root.visible = !ground && u > .018;
    if (ghost.visible) {
      const arrival = leaving ? 1 : 1 - approach;
      const lateral = leaving ? 1 : 1 - smooth((u - .096) / .239);
      const drift = smooth((.535 - u) / .287);
      const top = 2.476,
        scale = 1.815;
      placeOnRoad(ghost, s.d + arrival * 2.52, s.x - side * arrival * 2.87, .049);
      ghost.scale.setScalar(leaving ? 1 - late : clamp(u * 8));
      root.scale.setScalar(scale);
      mech.body.position.y = -1.222;
      const offset = dest.set(-side * lateral * 3.35, top + arrival * 4.25 + .337 * drift, .114 + arrival * 3.74);
      root.position.copy(g0).add(offset.applyQuaternion(qp));
      root.quaternion.copy(qp);
      const pitch = 1.241 + .084 * lift + .023 * hang * sin(now * 4.23);
      root.rotateY(-side * .43 * lateral);
      root.rotateZ(-side * .192 * lateral);
      root.rotateX(pitch);
      mech.pose(now, .92, 0, bank, .59, (1 - smooth((u - .201) / .183)) * .71, side);
      mech.head.rotation.x = -pitch + .15 + .22 * (1 - lift);
      for (const {
          s,
          knee,
          foot,
          hip
        }
        of mech.legs) {
        hip.rotation.x = .303 + .117 * s + .05 * sin(now * 5.2 + s);
        hip.rotation.z = s * .16;
        knee.rotation.x = .331 + .108 * sin(3.86 * now + s);
        foot.rotation.x = .195
      }
      for (const {
          s,
          ribbon,
          rear
        }
        of mech.ribbons) {
        ribbon.rotation.x = rear ? .274 : -.381;
        ribbon.rotation.z = s * (rear ? .43 : .185);
        ribbon.rotation.y = s * (.17 + .06 * sin(now * 4 + s))
      }
      mech.hold(girl.hands, touch);
      mech.arms[1].grip.getWorldPosition(palm)
    }
    return {
      u,
      carrying: lift,
      side,
      reach: touch,
      palm,
      ground,
      back
    }
  }
  // 在高速弯道沿前后切线做空间平均，避免追镜逐帧随短弯反复甩动。
  function flightYaw(d, b) {
    const a = road(d).yaw,
      weight = smooth((b - .20) / .77);
    if (!weight) return a;
    const span = 16 + weight * 51;
    const far = road(d + span),
      near = road(d - span);
    return mix(a, Math.atan2(far.x - near.x, span * 2), weight * .88)
  }

  function camera(s, cam, camAt, info, portrait, aspect) {
    if (info.ground) return;
    const {
      u,
      side,
      carrying
    } = info, phase = s.phase, dash = s.drive.wind;
    const cut = phase === 'pickup' ? smooth((u - .085) / .255) * (1 - smooth((u - .717) / .264)) : 0;
    const sky = phase === 'return' ? smooth(u) : smooth((u - .55) / .45);
    const base = road(s.d),
      v = V(),
      to = V();
    if (sky > 0) {
      const pathX = mix(s.camX, s.x, .64),
        anchor = roadPoint(s.d, pathX);
      const heading = flightYaw(s.d, dash),
        axis = V(0, 1, 0);
      const far = (portrait ? 12.6 : 12.25) - dash * (portrait ? 3.57 : 3.21);
      v.set(0, (portrait ? 8.22 : 7.95) - dash * .97 + s.alt * .79, far).applyAxisAngle(axis, -heading).add(anchor);
      to.set(0, 4.19 + dash * .56 + s.alt * .76, -4.84 - dash * 1.29).applyAxisAngle(axis, -heading).add(anchor);
      cam.position.lerp(v, sky);
      camAt.lerp(to, sky);
      cam.fov = mix(cam.fov, (portrait ? 56 : 47) + dash * (portrait ? 10.1 : 11.3), sky)
    }
    if (cut > 0) {
      let yaw = side * 2.875 * cut;
      let center = s.followX - side * .254;
      const dist = portrait ? 10.26 : 10.32;
      const eyeH = 1.96 + s.jump * .86 + carrying * 2.18;
      v.copy(cam.position).sub(roadPoint(s.d, s.camX)).applyAxisAngle(V(0, 1, 0), base.yaw);
      const dist0 = Math.hypot(v.x, v.z),
        R = mix(dist0, dist, cut) * (1 - .34 * pow(abs(sin(yaw)), 4));
      v.set(-sin(yaw) * R, mix(v.y, eyeH, cut), cos(yaw) * R).applyAxisAngle(V(0, 1, 0), -base.yaw);
      cam.position.copy(roadPoint(s.d, mix(s.camX, center, cut))).add(v);
      camAt.lerp(roadPoint(s.d, center, (portrait ? 3.29 : 3.19) + s.jump * .87 + carrying * 2.28), smooth(cut * 1.65));
      cam.fov = mix(cam.fov, portrait ? 57 : 45, cut)
    }
  }
  return {
    frame,
    camera,
    mech,
    palm,
    field,
    ghost,
    home
  }
}

;
