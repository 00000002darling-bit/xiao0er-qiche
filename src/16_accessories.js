// src/accessories.js
// 造型工厂只返回独立的静态模型。局部原点在双眼之间，+Z 朝前。
function makeBlackShades() {
  const glasses = group(null, 'Black shades');
  const black = '#191623',
    edge = '#312c43';
  const front = x => -.55 * x * x;
  for (const side of [-1, 1]) {
    // 左右同形，外眼角稍高，底沿向内收。型面横向弯曲，贴合 Q 版脸颊。
    const eye = group(glasses, side > 0 ? 'Left lens' : 'Right lens');

    function contour(t, r, z, c) {
      const a = t * TAU,
        u = sp(cos(a), .53) * r,
        v = sp(sin(a), .57) * r;
      const x = side * (.189 + .158 * u * (1 + .095 * v)),
        y = .098 * v + .014 * u + .004 * u * u;
      return [x, y, front(x) + z, c]
    }
    // 镜框后沿、外壁、前倒角、内沿。与镜片共用轮廓，内外圈形成闭合截面。
    const rim = [
      [.847, -.018, black],
      [.952, -.018, black],
      [1, -.01, black],
      [1, .009, black],
      [.97, .018, edge],
      [.928, .021, '#292539'],
      [.841, .021, black],
      [.796, .013, '#110f1a'],
      [.796, -.011, black],
      [.847, -.018, black]
    ];
    node(eye, grid(48, rim.length - 1, (u, v) => {
      const [r, z, c] = rim[Math.round(v * (rim.length - 1))];
      return contour(u, r, z, c)
    }, black, true, side < 0), 'silk');
    const lensZ = (x, y) => front(x) + .012 - .46 * y * y;
    node(eye, grid(48, 8, (u, v) => {
      const [x, y] = contour(u, v * .836, 0);
      const c = blend('#211e35', '#575370', smooth((.025 - y) / .121) * .87);
      return [x, y, lensZ(x, y), c]
    }, black, true, side > 0), 'unlit');
    // 两片镜上的斜光来自同一方向，直接贴着弯曲的镜面生成。
    function glint(offset, len, width, tone) {
      node(eye, grid(3, 10, (u, v) => {
        const y = .049 - v * len;
        const x = side * .189 + offset - .063 * v + (u - .5) * width * (.96 - .22 * v);
        return [x, y, lensZ(x, y) + .0015]
      }, tone), 'unlit')
    }
    glint(-.004, .093, .039, '#8f90b2');
    glint(.039, .065, .012, '#d4d6e9');
    const px = side * .189 - .085,
      py = .024;
    orb(eye, px, py, lensZ(px, py) + .002, .011, .007, .0025, '#fff5e6', 'unlit', false, 10);
    // 镜腿绕过前侧鬓发，收向耳后。铰链和铆钉位于镜框外沿。
    const s = side;
    sweep(eye, [
      [.329 * s, .058, -.059, .013, .018],
      [.356 * s, .061, -.072, .014, .023],
      [.404 * s, .059, -.098, .012, .021],
      [.456 * s, .049, -.133, .011, .019],
      [.488 * s, .04, -.182, .010, .015],
      [.492 * s, .029, -.277, .009, .014],
      [.473 * s, .017, -.375, .009, .012],
      [.465 * s, -.03, -.418, .007, .01],
      [.464 * s, -.053, -.425, .001, .002]
    ], black, 'silk', false, 10, 3, 2, .57);
    orb(eye, .338 * s, .06, front(.338) + .021, .011, .006, .004, '#ffdfaf', 'unlit', false, 12);
  }
  sweep(glasses, [
      [-.053, .011, .001, .015, .009],
      [-.035, .025, .006, .014, .013],
      [0, .032, .008, .013, .014],
      [.035, .025, .006, .014, .013],
      [.053, .011, .001, .015, .009]
    ],
    black, 'silk', false, 12, 4, 0, .73);
  // 合批仅限于可拆卸墨镜内部，不触碰脸部、头发或红角。
  return pack(glasses)
}

const accessoryModels = {
  blackShades: makeBlackShades,
  whiteCap: makeWhiteCap
};
const accessoryTemplates = new Map();

function makeAccessoryRig(head, chest, look, riding, headband) {
  const baseHeadbandVisible = headband.visible;
  const {
    slots,
    catalog,
    compatible
  } = rideProfile;
  const mounts = {
    head: group(head, 'Headwear'),
    eyewear: group(head, 'Eyewear'),
    chest: group(chest, 'Chest accessory')
  };
  const models = new Map(),
    active = new Map();

  function instance(key, item) {
    if (!models.has(key)) {
      if (!accessoryTemplates.has(key)) accessoryTemplates.set(key, accessoryModels[item.model]());
      // 预览和赛道各用独立节点，静态几何与材质共享。缓存按单件建立，不组合生成整个人物。
      const obj = accessoryTemplates.get(key).clone();
      obj.userData.accessoryId = key;
      obj.position.fromArray(item.position);
      obj.rotation.set(...item.rotation);
      obj.scale.fromArray(item.scale);
      if (riding) obj.traverse(o => {
        if (o.isMesh && o.name !== 'ink') o.layers.enable(1)
      });
      models.set(key, obj)
    }
    return models.get(key)
  }

  function apply(selection = {}) {
    for (const slot of slots) {
      const key = selection[slot],
        item = catalog[key];
      const show = key && item?.slot === slot && compatible(key, look);
      const old = active.get(slot);
      if (show && old?.userData.accessoryId === key) continue;
      if (old) {
        old.removeFromParent();
        active.delete(slot)
      }
      if (show) {
        const obj = instance(key, item);
        mounts[item.mount].add(obj);
        active.set(slot, obj)
      }
    }
    // 只根据此人物真正挂上的头饰控制可见性。试装与赛道实例互相独立。
    const hat = active.get('head');
    headband.visible = baseHeadbandVisible && !(hat && catalog[hat.userData.accessoryId].hidesHeadband)
  }
  return {
    mounts,
    apply
  }
}

;
