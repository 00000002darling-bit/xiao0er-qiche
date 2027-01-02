// src/riding.js
// 经典赛道、封面与展台共用一套装配器。车架和悬挂是常驻节点，换车不迁移镜头、机甲或奇遇的挂点。
// 角色与实际坐垫在同一米制局部空间。接应期间仅驾驶员离车；伙伴、儿童、长辈都留在车辆上。
function makeRideAssembly(initialKit = rideProfile.loadout(), small = false) {
  const root = group(null, 'Ride 002'),
    spring = group(root, 'Seat suspension'),
    girl = {};
  const cars = new Map(),
    wardrobe = new Map(),
    friends = new Map();
  const rest = {
    drive: .52,
    lean: 0,
    steer: 0,
    boost: 0,
    air: 0,
    mood: 'idle',
    pose: false,
    menu: false,
    shock: 0,
    grasp: 0,
    hang: 0,
    lift: 0
  };
  const options = {},
    baseGuest = [0, .958, -1.463],
    sideGuest = [-1.155, .756, -.969];
  let kit, car, rider, friend, looseHair, guestSeat, auxiliary = null;
  const layer = group => group.traverse(o => {
    if (o.isMesh && o.name !== 'ink') o.layers.enable(1)
  });

  function disposeCar(v) {
    // 仅回收车辆自己合批后的缓冲区，保留共享球体、立方体、全局阴影及三渲二材质。
    const kept = new Set(Object.values(cache));
    v.root.removeFromParent();
    v.root.traverse(o => {
      if (o.geometry && !kept.has(o.geometry)) o.geometry.dispose();
      const m = o.material;
      if (m?.uniforms?.paint?.value && m.name === 'unlit') {
        m.uniforms.paint.value.dispose();
        m.dispose()
      }
      if (m?.isMeshBasicMaterial && m !== cache.rideGlow && m.map && m.map !== blob) {
        m.map.dispose();
        m.dispose()
      }
    })
  }

  function obtainCar(id, loadout) {
    if (cars.has(id)) {
      const v = cars.get(id);
      cars.delete(id);
      cars.set(id, v);
      return v
    }
    // 只驻留当前车辆和最近浏览的两辆，连看全车库也不会同时渲染或无限积累模型。
    if (cars.size >= 3) {
      const [key, old] = cars.entries().next().value;
      disposeCar(old);
      cars.delete(key)
    }
    const v = makeCityVehicle(id, loadout, small);
    layer(v.root);
    cars.set(id, v);
    return v
  }

  function sideSaddle() {
    const p = group(spring, 'Fold out support');
    const [x, , back] = sideGuest;
    for (const z of [back - .18, back + .143]) {
      rod(p, [-.16, .482, z], [x, .59, z], .036, '#443555', 'silk', true, 9);
      rod(p, [-.244, .696, z], [x, .59, z], .023, '#ccae9e', 'chrome', true, 9)
    }
    softBox(p, x, .566, back - .01, .427, .106, .646, .041, '#c7475e', 'paint', true, 14);
    softBox(p, x, .579, back - .328, .388, .052, .041, .014, '#ffd481', 'neon', true, 12);
    pack(p);
    layer(p);
    return p
  }

  function equip(next = rideProfile.loadout()) {
    const id = Object.prototype.hasOwnProperty.call(ridePoseTable, next.vehicle) ? next.vehicle : 'base';
    const boy = next.boy === 'hiro' || next.boy === 'futoshi' ? next.boy : '';
    const look = next.look || 'original';
    kit = {
      ...next,
      vehicle: id,
      boy,
      look
    };
    if (!car || car.pose.id !== id) {
      car?.root.removeFromParent();
      car = obtainCar(id, kit);
      root.add(car.root);
      car.reveal(1);
      spring.rotation.set(0, 0, 0);
      spring.scale.setScalar(1);
      spring.position.set(0, car.spring.position.y, 0)
    }
    car.applyKit(kit);
    if (!rider || rider !== wardrobe.get(look)) {
      const where = rider?.root.parent || spring;
      rider?.root.removeFromParent();
      if (!wardrobe.has(look)) {
        rider = makeRider(true, look, small);
        layer(rider.root);
        wardrobe.set(look, rider)
      } else rider = wardrobe.get(look);
      Object.assign(girl, rider);
      where.add(girl.root);
      looseHair = girl.head.getObjectByName('Sakura veil')
    }
    girl.accessories.apply(kit.accessories);
    fitCityDecor(girl, kit.gear);
    if ((friend?.id || '') !== boy) {
      friend?.root.removeFromParent();
      if (boy) {
        if (!friends.has(boy)) friends.set(boy, makeCityFriend(boy, true, small));
        friend = friends.get(boy);
        spring.add(friend.root)
      } else friend = null
    }
    if (friend) friend.animate(0, 0, null, car.pose.passenger);
    if (auxiliary) auxiliary.visible = false;
    // 奇遇乘客腿短，空置后座也需加装原任务的增高座、自带短握把和脚蹬。
    const [x, y, z] = car.seat;
    guestSeat = friend ? sideGuest : id === 'base' ? baseGuest : [x, y + .136, z];
    return kit
  }

  function drive(d, steer = 0, bump = 0) {
    car.animate(d, steer, bump);
    spring.position.y = car.spring.position.y
  }

  function reveal(u) {
    car.reveal(u);
    const a = car.stage;
    spring.quaternion.copy(a.quaternion);
    spring.scale.copy(a.scale);
    spring.position.copy(car.spring.position).multiply(a.scale).applyQuaternion(a.quaternion).add(a.position)
  }
  const moto = {
    root,
    spring,
    animate: drive,
    reveal,
    get id() {
      return kit.vehicle
    },
    get vehicle() {
      return car
    },
    get bar() {
      return car.bar
    },
    get seat() {
      return car.seat
    },
    get pose() {
      return car.pose
    },
    get stage() {
      return car.stage
    },
    get guestSeat() {
      return guestSeat
    },
    needsGuestPad: true,
    get wheelF() {
      return car.wheelF
    },
    get wheelR() {
      return car.wheelR
    },
    get custom() {
      return car.custom
    }
  };

  function animate(s, input = {}) {
    const t = s.t || 0,
      lean = input.lean || 0;
    // 客人上车时双座车展开侧托。单人骑行直接使用空闲后座，原装车沿用旧折座。
    const hasGuest = 'guestWind' in spring.userData;
    if (hasGuest && friend && !auxiliary) auxiliary = sideSaddle();
    if (auxiliary) auxiliary.visible = !!friend && hasGuest;
    if (looseHair) {
      // 边斗与驾驶位并排。只收拢内侧发束，防止车速较高时发梢横扫同乘者。
      looseHair.userData.sidecar = kit.vehicle === 'wave';
      looseHair.userData.pillion = friend || hasGuest ? 1 - smooth((input.lift || 0) * 1.72) : 0
    }
    Object.assign(options, rest, input);
    options.braking = s.drive?.braking;
    options.impact = clamp((s.stun || 0) * 2.6);
    options.ridePose = car.pose;
    girl.animate(t, options);
    if (friend) friend.animate(t, s.phase && s.phase !== 'road' ? (s.followLean || 0) : lean, s, car.pose.passenger)
  }
  equip(initialKit);
  return {
    moto,
    girl,
    equip,
    animate,
    get kit() {
      return kit
    },
    get friend() {
      return friend
    },
    get pose() {
      return car.pose
    },
    get vehicle() {
      return car
    },
    get guestSeat() {
      return guestSeat
    }
  }
}

;
