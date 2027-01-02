// src/shop.js

// 试装台与赛道共用建模函数。试装只修改预览，点击确认后才扣款和装备。
const stamp02 = '<span class="gold02" aria-hidden="true">★</span>';
const garageIcons = {
  whiteCap: '<path d="M4 15Q-1 2 14 5L26 8q6 2 2 7l-2 6H6zM5 15h22M6 21q10 12 20 0M13 15l3-3 3 3-3 3z"/>',
  kimono: '<path d="M12 3l4 6 4-6 9 5-2 12-5-3 2 12H8l2-12-5 3L3 8zM10 5l6 9m6-9-6 9M10 14h12v3H10zM11 28l7-11"/>',
  dressCoat: '<path d="M10 4l6 6 6-6 5 4 3 12-5 1-3-7 3 14h-7l-2-12-2 12H7l3-14-3 7-5-1L5 8zM9 6l3 3-2 1 6 6 6-6-2-1 3-3"/>',
  shades: '<path d="M2 10q7-2 12 0l-1 8c-1 5-10 5-10-1zM30 10q-7-2-12 0l1 8c1 5 10 5 10-1zM14 12q2-2 4 0M6 14l2-2m14 2 2-2"/>',
  original: '<path d="M11 4l5 6 5-6 7 4-2 7-4-2 2 15H8l2-15-4 2-2-7z"/><path d="M16 10v18m-4-11h.1m8 0h.1m-8 5h.1m8 0h.1"/>',
  white: '<path d="M4 6l6-2 6 4 6-4 6 2-3 10-1 9-8 3-8-3-1-9zM8 9l8 5 8-5M10 16l6 4 6-4"/>',
  school: '<path d="M10 4h12l-2 6h-8zM13 10l-3 13 6 5 6-5-3-13M11 18l8-4m-7 9 8-4"/>',
  suit: '<path d="M4 6l6-2 6 4 6-4 6 2-3 10-1 9-8 3-8-3-1-9zM8 9l8 5 8-5M10 16l6 4 6-4"/>',
  chassis: '<circle cx="7" cy="23" r="4"/><circle cx="25" cy="23" r="4"/><path d="M7 19l4-9m14 9-4-9M5 6h22M4 11h24m-16 9h8m-7-6 3 3 3-3"/>',
  engine: '<path d="M3 14h4l5-5h8l3 4h3v3h3v8h-6l-3 3H9l-2-5H3zM11 5h10m-5 4V5m1 8-4 5h6l-4 5"/>',
  tank: '<rect x="7" y="7" width="18" height="22" rx="5"/><path d="M12 3h8m-4 0v4m2 5-6 7h8l-6 6"/>',
  neon: '<path d="M18 3C18 9 9 11 10 17c-3-2-3-3-3-5-7 15 14 23 19 10 2-5-1-9-4-12 1 6-1 7-2 7C23 10 20 6 18 3Z"/><path d="M14 28c-4-5 3-7 2-9 3 4 5 6 2 9"/>',
  sound: '<rect x="6" y="3" width="20" height="26" rx="3"/><circle cx="16" cy="19.5" r="6"/><circle cx="16" cy="8" r="1.5"/>',
  color: '<path d="M16 3C11 10 6 14 6 19a10 10 0 0 0 20 0c0-5-5-9-10-16ZM11 18c0 4 1 5 5 6"/>'
};
const shopMark = k => `<svg class="partGlyph" viewBox="0 0 32 32" aria-hidden="true">${garageIcons[k]||garageIcons.shades}</svg>`;
// 商城与仓库只读取同一份账本。“预览”在副本上换物，交易成功后才刷新出战配置。
Object.assign(garageIcons, {
  vehicle: '<circle cx="6" cy="22" r="4"/><circle cx="26" cy="22" r="4"/><path d="M6 22l4-8h8l3 3-3 5H6M26 22 21 7h-5M5 12h6M23 13h4"/>',
  decor: '<path d="M3 11l7 4 6-10 6 10 7-4-4 14H7ZM8 21h16"/>',
  boy: '<circle cx="12" cy="12" r="6"/><path d="M2 28q0-9 10-9t10 9M21 7a5 5 0 1 1 0 10m0 3q8 0 8 8"/>',
  stock: '<path d="M3 12L16 5l13 7v11l-13 6-13-6ZM3 12l13 6 13-6M16 18v11M10 9l13 6v6"/>',
  store: '<path d="M6 15v12h20V15M6 5h20l3 9q-4 5-9 0-4 5-8 0-4 5-9 0ZM13 26v-7h6v7M13 5l-1 9m7-9 1 9"/>',
  invite: '<rect x="3" y="6" width="26" height="20" rx="3"/><path d="m4 8 12 10L28 8M4 24l8-9m16 9-8-9"/>',
  sparkle: '<path d="m13 2 3 10 10 3-10 3-3 10-3-10-8-3 8-3zM25 2v8m-4-4h8m-4 15v8m-4-4h8"/>',
  left: '<path d="M20 7 10 16l10 9"/>',
  details: '<circle cx="16" cy="16" r="12"/><path d="M16 14v8m0-13v.5"/>',
  check: '<path d="m5 17 7 7L27 8" stroke-width="3"/>',
  history: '<path d="M3 7v7h7M4 13a12 12 0 1 1 0 7M16 9v7l5 3"/>',
  rotate: '<path d="M10 22C-2 20 0 11 16 11c15 0 18 8 5 11m0-5-5 5 5 5M10 12l5-5-5-5"/>',
  bicycle: '<circle cx="7" cy="22" r="5"/><circle cx="25" cy="22" r="5"/><path d="M7 22l6-10h8l-6 10H7m8 0L11 8H8m17 14L19 6h4"/>',
  cargo: '<path d="M2 12h14v8H2zM3 12V8h12v4M4 21h15l3-9h4m-1 9L20 6h-3"/><circle cx="8" cy="24" r="4"/><circle cx="25" cy="24" r="4"/>',
  race: '<circle cx="6" cy="22" r="4"/><circle cx="26" cy="22" r="4"/><path d="M6 22l7-8 5-4 7 3-7 9h-6l-3-6-6-5h7l3 3M26 22l-6-15h-3"/>',
  airsprout: '<path d="M16 28v-8Q3 22 3 9q12 0 13 11Q14 5 29 4q1 13-13 16M9 26q8-3 15 0"/>',
  strawberry: '<path d="M11 11Q5 1 4 6l6 6q-10 2-4 10t11 1q6-10-6-12Zm11 1q-2-7 5-7l-5 7q10-1 6 8t-10 1q-2-6 4-9ZM8 17h.2m4 3h.2m11-4h.2"/>',
  lunarbow: '<path d="M13 14Q4 5 3 11v12q3 3 10-5m6-4q9-9 10-3v12q-3 3-10-5M12 19l-3 9m11-9 3 9"/><circle cx="16" cy="16" r="4"/>',
  catbell: '<path d="M4 19Q2 13 5 5l9 7h4l9-7q3 8 1 14M7 17l1-4 3 2m14 2-1-4-3 2M12 23h8m-4 0v5"/><circle cx="16" cy="23" r="6"/>',
  peachround: '<circle cx="9" cy="17" r="6"/><circle cx="23" cy="17" r="6"/><path d="M3 16 1 11m28 5 2-5M15 16h2"/>',
  heartframe: '<path d="M9 23Q-1 15 4 11q2-2 5 1 3-3 5-1 5 4-5 12Zm14 0q-10-8-5-12 2-2 5 1 3-3 5-1 5 4-5 12Z"/>',
  stargold: '<path d="M9 11l6 3v6l-6 3-6-3v-6zM23 11l6 3v6l-6 3-6-3v-6zM15 16h2M24 3v5m-2.5-2.5h5"/>',
  mintscarf: '<path d="M6 5q11 7 20 0l3 9q-15 6-26 0Zm4 12-3 10 6 2 3-11M5 10q10 5 22 0"/>',
  pawbag: '<path d="m6 15 1-6 4 3q5-3 10 0l4-3 1 6v10q-10 4-20 0ZM10 11a6 6 0 1 1 12 0M11 18h.1m9.9 0h.1M15 21h2"/>',
  camera: '<path d="M4 10h6l3-5h6l3 5h6v16H4ZM23 14h1"/><circle cx="16" cy="18" r="5"/>'
});
const boutiqueIcons = {
  A: '<path d="m20 2 16 11-5 17-11 8L8 30 4 13Z" fill="#f1d8ff" stroke="#6445a1" stroke-width="1.8"/><path d="m5 13 15-10-6 10Z" fill="#fffdff"/><path d="M14 13h12l-6 23Z" fill="#fcf3ff"/><path d="M20 3l6 10h9Z" fill="#a57bfa"/><path d="m5 13 9 0 6 24-11-8Z" fill="#b878ed"/><path d="m35 13-9 0-6 24 10-8Z" fill="#7953c5"/><path d="M5 13h30M14 13l6-10 6 10" stroke="#eeefff" fill="none"/>',
  B: '<g stroke-linecap="square"><g stroke="#316897" stroke-width="7">' + [0, 45, 90, 135].map(d => `<path d="M20 5v30" transform="rotate(${d} 20 20)"/>`).join('') + '</g><circle cx="20" cy="20" r="15" fill="#316897"/><g stroke="#84d6ff" stroke-width="4.5">' + [0, 45, 90, 135].map(d => `<path d="M20 4v32" transform="rotate(${d} 20 20)"/>`).join('') + '</g></g><circle cx="20" cy="20" r="13.5" fill="#97dcff"/><circle cx="20" cy="20" r="9.5" fill="#438ccb" stroke="#efffff" stroke-width="2"/><circle cx="20" cy="20" r="4.5" fill="#274e80"/>',
  S: '<rect x="3" y="8" width="34" height="24" rx="3" fill="#fff3c6" stroke="#b2683c" stroke-width="1.7"/><path d="m4 10 16 11 16-11M5 30l12-10m18 10L23 20" fill="none" stroke="#eca155" stroke-width="2"/><path d="M20 26Q9 17 16 16q2-1 4 2 3-4 6 0 2 2-6 8" fill="#ee505f"/>',
  coin: '<circle cx="20" cy="20" r="17" fill="#ffae1d" stroke="#c06d11" stroke-width="2"/><circle cx="20" cy="19" r="14" fill="#feb629" stroke="#ffed8c" stroke-width="3"/><path d="m20 8 3 7 8 1-6 6 1 7-6-4-7 4 2-7-6-6 8-1Z" fill="#fff7bc"/>',
  shield: '<path d="m20 3 15 5v13q-3 11-15 16Q7 32 5 21V8Z" fill="#54b5ff" stroke="#4860a2" stroke-width="2"/><path d="M20 7v26Q9 27 9 19v-8Z" fill="#d9f7ff"/><path d="m20 10 2.5 6.5L30 19l-7.5 2.5L20 28l-2.5-6.5L10 19l7.5-2.5Z" fill="#fff"/>',
  magnet: '<g transform="rotate(28 20 20)" stroke="#8c384b" stroke-width="2"><path d="M5 6h10v15a5 5 0 0 0 10 0V6h10v15a15 15 0 0 1-30 0Z" fill="#ff6c75"/><path d="M5 5h10v8H5zM25 5h10v8H25z" fill="#fff9e3"/></g>',
  boost: '<g transform="rotate(16 20 20)" stroke="#835334" stroke-width="2"><path d="M15 3h10v6H15z" fill="#fe8451"/><rect x="9" y="8" width="22" height="28" rx="6" fill="#ffd555"/><path d="m20 13 6 0-4 7h4l-10 11 2-8h-4Z" fill="#fffde4" stroke="#ee9520" stroke-width="1.1"/></g>'
};

function ridePartIcon(k) {
  return `<svg class="ridePartIcon" width="1.34em" height="1.34em" viewBox="0 0 40 40" aria-hidden="true">${boutiqueIcons[k]||boutiqueIcons.coin}</svg>`
}
const BoutiqueBook = (() => {
  const slots = {
      head: '头饰',
      eyewear: '眼镜',
      other: '其它'
    },
    paints = {
      mint: ['薄荷', '#58d4c7'],
      indigo: ['暮紫', '#9486ff'],
      mango: ['芒果', '#ffc531'],
      sakura: ['樱粉', '#ff99bd'],
      night: ['深海', '#384861']
    };
  const variants = {
    color: paints,
    sound: {
      dj: ['鬼火 DJ'],
      peach: ['晴空电台'],
      night: ['夜行电台']
    }
  };
  const stories = {
    original: ['经典款', '#e04e58', '双排扣红制服，戴上明亮的橙色领带。'],
    school: ['学院风', '#709ace', '浅灰西装、斜纹领带，配上蓝灰格裙和棕色乐福鞋。'],
    white: ['纯白系列', '#9784c1', '白色高领与肩甲，点缀一抹绯红。'],
    suit: ['首金成就', '#bb4859', '首次获得金币，解锁这套深红色驾驶服。'],
    dressCoat: ['原作系列', '#b59076', '象牙白披风大衣配红制服，军帽可在饰品栏单独搭配。'],
    kimono: ['元旦限定', '#eb7d56', '在元旦活动拆开礼盒，领取朱鹤盘发和服。穿上后会收起军帽。'],
    whiteCap: [slots.head, '#b69164', '原作白色军帽，佩戴时会收起双角和发箍。'],
    shades: [slots.eyewear, '#61598a', '深色镜片配黑边，戴着兜风刚刚好。'],
    engine: ['动力', '#f28b3e'],
    chassis: ['操控', '#8071c6'],
    tank: ['氮气', '#60aff4'],
    neon: ['灯光', '#736ace', '车轮与底盘亮起青色霓虹。'],
    color: ['车漆', '#47bcab', '购买一次即可使用全部五种车漆，关闭恢复原色。'],
    sound: ['音乐', '#f45a7d', '选择电台试听，冲刺时可切入鬼火 DJ。']
  };
  const stats = {
    speed: '速度',
    accel: '加速',
    nitro: '氮气',
    recovery: '恢复'
  };
  const role = {
    hiro: '高速 · 机甲协同',
    futoshi: '生存 · 补给收集'
  };
  const stock = {
    A: ['A级核心', '用于载具升至关键等级。挑战结算和伙伴邀约均可获得。', '#9463d7'],
    B: ['B级齿轮', '每次升级载具都需要齿轮。挑战结算和伙伴邀约均可获得。', '#469dd9'],
    shield: ['护盾', '抵消一次有效碰撞的伤害。', '#469dd9'],
    magnet: ['磁铁', '开局 25 秒扩大地面拾取范围。', '#ef647f'],
    boost: ['氮气瓶', '开局补满氮气，长按加速即可喷射。', '#e7a020']
  };
  const tabs = {
    look: '服装',
    vehicle: '载具',
    decor: '饰品',
    boy: '伙伴',
    stock: '材料与道具',
    tune: '车辆改装',
    upgrade: '载具升级'
  };

  function entries(tab, P, d, kit) {
    const native = Object.keys(P.catalog).map(k => P.getItem(k)).filter(Boolean);

    function classic(item) {
      const {
        key: id,
        slot,
        price,
        locked,
        lv
      } = item;
      const [type, color, desc] = stories[id] || [slots[slot], item.color || '#f15b77', item.preview?.note];
      const active = slot ? (kit.gear[slot] || kit.accessories[slot]) === id : item.active;
      return {
        id,
        tab,
        native: true,
        owned: !!lv,
        active,
        locked,
        price,
        slot,
        name: item.name,
        type,
        desc,
        color,
        item,
        icon: id
      }
    }
    if (tab === 'look') return native.filter(i => i.wear).map(classic);
    if (tab === 'tune') return native.filter(i => (i.kind === 'part' || i.switchable) && (!['sound', 'color'].includes(i.id) || kit.vehicle === 'base')).map(classic);
    if (tab === 'decor') return [...native.filter(i => i.accessory).map(classic), ...cityDecor.map(i => ({
      ...i,
      tab,
      slot: i.kind,
      type: slots[i.kind],
      owned: !!d.got[i.id],
      active: kit.gear[i.kind] === i.id,
      icon: i.id
    }))];
    if (tab === 'vehicle' || tab === 'upgrade') return fcVehicles.map(i => ({
      ...i,
      tab,
      type: ({
        base: '经典电动车',
        nova: '科幻电摩'
      })[i.id] || i.kind,
      level: fcLevel(d, i.id),
      owned: !!d.got[i.id],
      active: i.id === kit.vehicle,
      icon: ({
        mint: 'bicycle',
        petal: 'bicycle',
        cargo: 'cargo',
        bolt: 'race',
        nova: 'race'
      })[i.id] || 'vehicle'
    }));
    if (tab === 'boy') return fcBanner.map(i => ({
      ...i,
      tab,
      type: role[i.id],
      rank: d.ranks[i.id] || 0,
      owned: !!d.got[i.id],
      active: kit.boy === i.id
    }));
    if (tab === 'stock') return Object.entries(stock).map(([id, [name, desc, color]]) => {
      const qty = (d.parts[id] ?? d.supply[id]) || 0,
        material = id === 'A' || id === 'B';
      return {
        id,
        tab,
        name,
        desc,
        color,
        qty,
        material,
        owned: qty > 0,
        type: material ? '升级材料' : '随车补给',
        active: d.packed.split(',').includes(id)
      }
    });
    return []
  }
  return {
    slots,
    stats,
    tabs,
    variants,
    role,
    stock,
    entries
  }
})();

;
