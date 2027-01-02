// logic/city_rules.js
// One source of truth for odds, partner abilities, reward tables and UI.
const FC_ODDS = Object.freeze({
  cost: 5,
  partner: .10,
  A: .20,
  B: .70,
  up: .70,
  hard: 60,
  duplicate: 5
});
const fcBoys = [{
    id: 'hiro',
    name: '广',
    color: '#5286dc',
    skill: '双人同步',
    desc: '骑行充能加快，解锁氮气强化、守护与双人同步。',
    line: '这次，换我陪你走。'
  },
  {
    id: 'goro',
    name: '五郎',
    color: '#529079',
    skill: '沉稳守护',
    desc: '每隔 16 秒，自动挡下一次路障减速。',
    line: '放心骑，后面交给我。'
  },
  {
    id: 'mitsuru',
    name: '满',
    color: '#477c8d',
    skill: '精确切线',
    desc: '起跳更高。每次越过路障，补充 25% 氮气。',
    line: '看准起跳点，再快一点。'
  },
  {
    id: 'zorome',
    name: '纯位数',
    color: '#9562c7',
    skill: '争先一步',
    desc: '车速上限提高 12%，追缉任务多得 5 金币。',
    line: '前面的家伙就交给我吧！'
  },
  {
    id: 'futoshi',
    name: '太',
    color: '#be7054',
    skill: '美食雷达',
    desc: '扩大拾取范围，解锁随身便当、补给护盾与美食时间。',
    line: '趁热送到吧！'
  }
];
// 注册表保留旧档角色。赛季名单是唯一的抽取、上阵许可。
const fcBanner = Object.freeze(['hiro', 'futoshi'].map(id => fcBoys.find(b => b.id === id)));
const fcStock = [{
    id: 'shield',
    name: '护盾',
    desc: '开局带一层花瓣盾',
    color: '#489bf2'
  },
  {
    id: 'magnet',
    name: '磁铁',
    desc: '前 25 秒扩大地面拾取范围',
    color: '#e35b70'
  },
  {
    id: 'boost',
    name: '氮气瓶',
    desc: '立即补满氮气槽',
    color: '#bf831c'
  }
];
const fcBase = {
  id: 'base',
  name: '红色小电驴',
  kind: '经典',
  price: 0,
  speed: 82,
  color: '#f65e5b',
  desc: '陪你一路骑来的老朋友。',
  entrance: '初次见面'
};
// 浏览器由构建表提供模型目录，Node 回归从同一模块读取，避免两份价格表。
const fcItems = typeof cityFleet !== 'undefined' ? cityFleet : require('../src/fleet.js').cityFleet;
const fcDecor = typeof cityDecor !== 'undefined' ? cityDecor : require('../src/friends.js').cityDecor;
const fcVehicles = [fcBase, ...fcItems];
// 材料共享，等级按车保存。基础车速作为唯一参照，升级不会累乘，也不改变旧车库的引擎等级。
function fcLevel(d, vehicleId) {
  const n = d?.levels?.[vehicleId];
  return Number.isInteger(n) && n >= 1 && n <= 30 ? n : 1
}

function fcCost(level) {
  if (!Number.isInteger(level) || level < 1 || level >= 30) return {
    B: 0,
    A: 0
  };
  const n = level + 1;
  return {
    B: 1 + Math.floor(level / 10),
    A: n === 30 ? 2 : n >= 20 || n >= 10 && n % 2 === 0 ? 1 : 0
  }
}
// 旧委托只校验已保存次数；不保留委托入口、奖励或驾驶参数。
const fcRetiredJobs = ['delivery', 'chase', 'leap', 'tour'];
// 经典驾驶以未改装的小电驴为 1。车行展示速度不是自由驾驶的绝对时速。
const fcHandling = Object.freeze({
  // 巡航、加速、氮气、恢复、横向和纵向包络
  base: [1, 1, 1, 1, 1, 1],
  mint: [.97, 1.14, .99, 1.12, .90, 1.02],
  petal: [1, 1.10, 1.06, 1.10, .96, 1.19],
  cargo: [1, 1.03, 1.10, 1.19, 1.15, 1.13],
  wave: [1.02, 1.05, 1.08, 1.18, 1.19, 1.08],
  rook: [1.04, 1.07, 1.12, 1.13, 1.05, 1.12],
  dune: [1.045, 1.15, 1.06, 1.16, .97, 1.04],
  rally: [1.06, 1.08, 1.13, 1.20, 1.09, 1.16],
  ray: [1.07, 1.12, 1.15, 1.12, 1.14, 1.09],
  bolt: [160 / 120, 1.16, 1.12, 1.06, 1.01, 1.1],
  nova: [180 / 120, 1.13, 1.19, 1.09, 1.02, 1.08]
});

function fcPerformance(id, level = 1) {
  const [speed, accel, nitro, recovery, width, length] = fcHandling[Object.prototype.hasOwnProperty.call(fcHandling, id) ? id : 'base'];
  const k = (Math.min(30, Math.max(1, Number.isInteger(level) ? level : 1)) - 1) / 29;
  return {
    speed: speed + k * .10,
    accel: accel + k * .12,
    nitro: nitro + k * .12,
    recovery: recovery + k * .12,
    width,
    length
  }
}

function fcChallengeParts(metres) {
  if (!Number.isFinite(metres) || metres < 0 || metres > Number.MAX_SAFE_INTEGER) return null;
  const [B, A] = metres >= 10000 ? [10, 3] : metres >= 5000 ? [7, 2] : metres >= 3000 ? [5, 2] : metres >= 1000 ? [3, 1] : [2, 1];
  return {
    B,
    A
  }
}
// 兼容构建 21 只留下的最近 30 条。只按可核实的记录补足，不推测遗失记录。
function fcProfile(o) {
  const d = o?.city27 || {};
  const ranks = {
      ...d.ranks
    },
    history = Array.isArray(d.history) ? d.history : [];
  // 旧版客户端仍可继续抽取。仅计入上次已确认序号之后留存且可验证的相遇，
  // 不把“重复”猜成两次记录，不追扣旧补偿，重复打开/迁移不会继续加命。
  const checked = d.rankAt27 ?? (typeof d.log27?.codes === 'string' ? d.log27.start + d.log27.codes.length / 2 - 1 : undefined);
  for (const {
      id
    }
    of fcBoys) {
    if (!d.got?.[id]) continue;
    const base = Number.isInteger(ranks[id]) ? ranks[id] : 0;
    let seen = 0,
      after = 0;
    for (const row of history)
      if (row?.id === id) {
        seen++;
        if (base && row.n > checked) after++
      }
    ranks[id] = Math.min(5, Math.max(1, base + after, seen))
  }
  return {
    v: 1,
    ride: 'base',
    boy: '',
    count: 0,
    guaranteed: false,
    draws: 0,
    stamp: 0,
    ...d,
    // 若玩家回退到旧版用掉了最后一份已选补给，下次开局自然取消选择。
    packed: fcStock.filter(i => d.supply?.[i.id] > 0 && String(d.packed || '').split(',').includes(i.id)).map(i => i.id).join(','),
    ranks,
    rankAt27: d.draws ?? 0,
    gear: {
      ...d.gear
    },
    got: {
      ...d.got,
      base: d.got?.base ?? 1
    },
    supply: {
      ...d.supply
    },
    tasks: {
      ...d.tasks
    },
    parts: {
      B: 0,
      A: 0,
      ...d.parts
    },
    levels: {
      ...d.levels
    },
    history: [...history]
  }
}

function fcFestivalValid(row) {
  if (row === undefined) return true;
  if (!row || typeof row !== 'object' || Array.isArray(row) || row.v !== 1) return false;
  // 老版允许手填 wish，也可能缺少 blessing。保留旧字段，不在读档时补发。
  if (row.name !== undefined && (typeof row.name !== 'string' || [...row.name].length > 12 ||
      /[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(row.name))) return false;
  if (row.blessing !== undefined && typeof row.blessing !== 'string') return false;
  return ['opened', 'completed'].every(k => row[k] === undefined || typeof row[k] === 'boolean')
}

function fcValid(old) {
  if (old === undefined) return true;
  const map = o => o && typeof o === 'object' && !Array.isArray(o),
    num = n => Number.isSafeInteger(n) && n >= 0;
  if (!map(old) || old.v !== 1) return false;
  for (const key of ['gear', 'got', 'supply', 'tasks', 'parts', 'levels', 'ranks'])
    if (old[key] !== undefined && !map(old[key])) return false;
  const d = fcProfile({
    city27: old
  });
  for (const {
      id
    }
    of fcBoys)
    if (old.ranks?.[id] !== undefined &&
      (!num(old.ranks[id]) || old.ranks[id] > 5 || !!old.ranks[id] !== !!d.got[id])) return false;
  if (old.packed !== undefined && old.packed !== '' && (typeof old.packed !== 'string' || old.packed.split(',').length > 3 || !old.packed.split(',').every(k => fcStock.some(i => i.id === k)))) return false;
  if (old.challenge !== undefined) {
    const c = old.challenge;
    if (!map(c) || !num(c.serial) || !c.serial || !num(c.paid) || c.paid !== c.serial || !num(c.metres) ||
      typeof c.id !== 'string' || !c.id || c.id.length > 110 || !fcVehicles.some(v => v.id === c.vehicle) || !d.got[c.vehicle]) return false
  }
  if (old.rankAt27 !== undefined && (!num(old.rankAt27) || old.rankAt27 > d.draws)) return false;
  if (![d.count, d.draws, d.stamp, d.parts.A, d.parts.B].every(num)) return false;
  for (const item of fcStock)
    if (d.supply[item.id] !== undefined && !num(d.supply[item.id])) return false;
  for (const id of fcRetiredJobs)
    if (d.tasks[id] !== undefined && !num(d.tasks[id])) return false;
  if (d.count >= FC_ODDS.hard || typeof d.guaranteed !== 'boolean') return false;
  const has = (items, id) => items.some(m => m.id === id);
  if (!has(fcVehicles, d.ride) || !d.got[d.ride] || d.boy !== '' && (!has(fcBoys, d.boy) || !d.got[d.boy])) return false;
  if (old.got?.base !== undefined && ![true, 1].includes(old.got.base)) return false;
  for (const item of [...fcVehicles, ...fcBoys, ...fcDecor]) {
    const flag = d.got[item.id];
    if (flag !== undefined && ![true, false, 0, 1].includes(flag)) return false
  }
  if (!Object.entries(d.levels).every(([k, n]) => has(fcVehicles, k) && d.got[k] && num(n) && n >= 1 && n <= 30)) return false;
  for (const slot of ['head', 'eyewear', 'other']) {
    const id = d.gear[slot];
    if (id === undefined) continue;
    if (id !== '' && (!d.got[id] || !fcDecor.some(i => i.id === id && i.kind === slot))) return false
  }
  // 兼容材料功能上线前的旧记录。当时的补给没有材料品级，不能给旧记录补发材料。
  const validRows = (rows, min, max) => Array.isArray(rows) && rows.length <= 30 && rows.every((row, i) => {
    if (!map(row) || !num(row.n) || row.n <= min || row.n > max || typeof row.hard !== 'boolean' || typeof row.duplicate !== 'boolean') return false;
    if (i > 0 && row.n >= rows[i - 1].n) return false;
    if (row.rank !== undefined && (!num(row.rank) || row.rank > 5 || !!row.rank !== has(fcBoys, row.id) ||
        (row.rank > 1) !== row.duplicate)) return false;
    if (row.refund !== undefined && !(row.refund === 0 || row.refund === FC_ODDS.duplicate && row.rank === 5 && row.duplicate)) return false;
    if (has(fcBoys, row.id)) return !!d.got[row.id] && (row.grade === undefined || row.grade === 'S');
    return has(fcStock, row.id) && !row.hard && !row.duplicate && (row.grade === undefined || row.grade === 'B' || row.grade === 'A')
  });
  if (old.history !== undefined && !validRows(old.history, 0, d.draws)) return false;
  if (old.pastLogs27 !== undefined && (!Array.isArray(old.pastLogs27) || old.log27 === undefined)) return false;
  let end = 0;
  if (old.log27 !== undefined)
    for (const book of [...(old.pastLogs27 || []), old.log27]) {
      if (!map(book) || !num(book.start) || book.start <= end || !validRows(book.legacy, 0, book.start - 1) ||
        typeof book.codes !== 'string' || !book.codes.length || book.codes.length % 2) return false;
      end = book.start - 1 + book.codes.length / 2;
      if (!num(end) || end > d.draws || old.rankAt27 !== undefined && old.rankAt27 < end) return false;
      for (let i = 0; i < book.codes.length; i += 2) {
        const code = book.codes[i],
          flag = book.codes[i + 1];
        if (code === 'a' || code === 'b') {
          if (!d.got[code === 'a' ? 'hiro' : 'futoshi'] || !'123459abcdlt'.includes(flag)) return false
        } else if (!'cdefgh'.includes(code) || flag !== '0') return false
      }
    }
  return true
}
// 暴露同一份规则给账本及迁移校验。该表只包含配置与纯函数，不读写正式存档。
const RideCityRules = Object.freeze({
  FC_ODDS,
  fcBoys,
  fcStock,
  fcBase,
  fcVehicles,
  cityDecor: fcDecor,
  fcLevel,
  fcCost,
  fcProfile,
  fcFestivalValid,
  fcValid,
  fcPull,
  fcPerformance,
  fcBanner,
  fcChallengeParts,
  fcRemember,
  fcHistory
});

function fcPull(d, rand = Math.random) {
  const hard = d.count >= FC_ODDS.hard - 1;
  const roll = hard ? 0 : rand(),
    person = hard || roll < FC_ODDS.partner;
  let result, duplicate = false,
    grade = 'S',
    rank = 0,
    refund = 0;
  if (person) {
    const up = d.guaranteed || rand() < FC_ODDS.up;
    result = fcBanner[up ? 0 : 1];
    d.guaranteed = !up;
    duplicate = !!d.got[result.id];
    const previous = duplicate ? (d.ranks[result.id] || 1) : 0;
    if (previous >= 5) refund = FC_ODDS.duplicate;
    rank = d.ranks[result.id] = Math.min(5, previous + 1);
    if (!duplicate) d.got[result.id] = 1;
  } else {
    // [0,.10) 为伙伴，[.10,.80) 为齿轮，[.80,1) 为核心。补给在第二次独立抽取中确定。
    grade = roll < 1 - FC_ODDS.A ? 'B' : 'A';
    d.parts[grade]++;
    result = fcStock[Math.floor(rand() * fcStock.length)];
    d.supply[result.id] = (d.supply[result.id] || 0) + 1
  }
  d.draws++;
  d.rankAt27 = d.draws;
  d.count = person ? 0 : d.count + 1;
  const info = {
    id: result.id,
    n: d.draws,
    duplicate,
    hard,
    grade,
    rank,
    refund
  };
  d.history = [info, ...d.history].slice(0, 30);
  return info
}
// history 维持旧客户端的 30 条窗口。新抽取另用每抽两字节的流水永久记录，随原三键一起导出。
function fcRemember(d, previous, rows) {
  const first = rows[0].n,
    old = d.log27;
  const book = old ? {
    ...old
  } : {
    start: first,
    legacy: [...(previous?.history || [])],
    codes: ''
  };
  // 如经旧版回退产生缺口，保留旧流水和可核实的最近记录。
  if (book.start + book.codes.length / 2 !== first) {
    d.pastLogs27 = [...(Array.isArray(d.pastLogs27) ? d.pastLogs27 : []), book];
    d.log27 = {
      start: first,
      legacy: [...(previous?.history || [])],
      codes: ''
    }
  } else d.log27 = book;
  for (const row of rows) {
    const i = row.grade === 'S' ? (row.id === 'hiro' ? 0 : 1) : 2 + (row.grade === 'A' ? 3 : 0) + fcStock.findIndex(a => a.id === row.id);
    d.log27.codes += 'abcdefgh' [i] + (row.rank + (row.hard ? 8 : 0) + (row.refund ? 16 : 0)).toString(32)
  }
}

function fcHistory(d, offset = 0, limit = 30) {
  if (!Number.isSafeInteger(offset) || offset < 0 || !Number.isSafeInteger(limit) || limit < 1) return [];
  if (!d.log27) return d.history.slice(offset, offset + limit);
  const books = [...(d.pastLogs27 || []), d.log27],
    list = [];
  const end = j => j < 0 ? 0 : books[j].start - 1 + books[j].codes.length / 2;
  // 历史按序号倒序合并。旧版回退时 history 窗口与已有流水可重叠，不重复也不补造缺页。
  function append(rows, after) {
    for (const row of rows) {
      if (row.n <= after || list.length === limit) break;
      if (offset) offset--;
      else list.push({
        ...row
      })
    }
  }
  append(d.history, end(books.length - 1));
  for (let j = books.length - 1; j >= 0 && list.length < limit; j--) {
    const book = books[j],
      n = book.codes.length / 2;
    const start = n - 1 - offset;
    offset = Math.max(0, offset - n);
    for (let i = start; i >= 0 && list.length < limit; i--) {
      const id = 'abcdefgh'.indexOf(book.codes[i * 2]),
        flags = parseInt(book.codes[i * 2 + 1], 32),
        rank = flags & 7;
      list.push({
        n: book.start + i,
        id: id < 2 ? fcBanner[id].id : fcStock[(id - 2) % 3].id,
        grade: id < 2 ? 'S' : id < 5 ? 'B' : 'A',
        rank,
        hard: !!(flags & 8),
        duplicate: rank > 1,
        refund: flags & 16 ? FC_ODDS.duplicate : 0
      })
    }
    append(book.legacy, end(j - 1))
  }
  return list
}
if (typeof module === 'object' && module.exports) module.exports = RideCityRules;

;
