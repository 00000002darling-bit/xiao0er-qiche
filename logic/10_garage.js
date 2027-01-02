// logic/garage.js

// 存档分开保存，不覆盖旧版音量、最高分或画质。账本包含余额、解锁和装备。
// v0.6.4 沿用原存储键，分键备份，不触碰历史备份。启动只读，首次改动前保存旧字节，单次 setItem 是提交点。
// 只合并实际改动的字段。未知属性、旧记录和嵌套扩展不经过白名单裁剪。
function rideRecord(storage, key, validate = () => true) {
  const obj = o => o !== null && typeof o === 'object' && !Array.isArray(o);
  const backup = key + '.before_064';

  function load() {
    const text = storage.getItem(key) ?? null;
    const value = text === null ? {} : JSON.parse(text);
    // 新玩家没有旧记录，首次保存由调用方提供带版本号的默认结构。
    if (text !== null && (!obj(value) || !validate(value))) throw Error('存档内容异常');
    return {
      text,
      value
    }
  }

  function write(source, value) {
    const text = JSON.stringify(value),
      old = source.text;
    const here = storage.getItem(key) ?? null;
    // 相同内容也可能来自另一个页面的独立操作，不能把它当作本次成功。
    if (here !== old) throw Error('存档已在别处更新');
    if (here !== text) {
      if (old !== null && storage.getItem(backup) == null) {
        storage.setItem(backup, old);
        if (storage.getItem(backup) !== old) throw Error('备份失败')
      }
      // 备份也要经过受保护的三键存储入口。完成备份后再确认一次原始字节。
      if ((storage.getItem(key) ?? null) !== old) throw Error('存档已在别处更新');
      try {
        storage.setItem(key, text)
      } catch (error) {
        // 少数存储包装层会先保存再报错。只能核对已经提交的字节，绝不重新随机、扣款或写第二次。
        if (storage.getItem(key) !== text) throw error
      }
    }
    let result;
    try {
      result = load()
    } catch {
      result = load()
    }
    if (result.text !== text) throw Error('存档未能校验');
    return result
  }
  return {
    load,
    write,
    backup
  }
}
(function(root) {
  let creditNumber = 0;
  const db = 'ch02ride_garage_1',
    cap = Number.MAX_SAFE_INTEGER;
  // 历史工具会单独只读加载基础车库。缺少扩展模块时禁止改写带新字段的记录。
  const expansion = typeof RideCityRules !== 'undefined' ? RideCityRules :
    typeof module === 'object' && module.exports && typeof require === 'function' ? require('./city_rules.js') : null;
  const {
    FC_ODDS,
    fcVehicles,
    cityDecor,
    fcStock,
    fcLevel,
    fcCost,
    fcProfile,
    fcValid,
    fcFestivalValid,
    fcPull,
    fcBanner,
    fcPerformance,
    fcChallengeParts,
    fcRemember
  } = expansion || {};
  const cup = typeof Cup27 !== 'undefined' ? Cup27 : typeof module === 'object' && module.exports && typeof require === 'function' ? require('./cup27.js') : null;
  const currencies = {
    road: 1,
    race: 3,
    child: 3,
    grandma: 3,
    pig: 4,
    cell: 5
  };
  const isMap = v => v && typeof v === 'object' && !Array.isArray(v);
  const slots = Object.freeze(['head', 'eyewear', 'other']);
  const owns = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const valid = o => (o.v === undefined || o.v === 1) &&
    (o.rideCredits27 === undefined || Array.isArray(o.rideCredits27) && o.rideCredits27.length <= 32 &&
      o.rideCredits27.every(id => typeof id === 'string' && id.length > 0 && id.length <= 110) &&
      new Set(o.rideCredits27).size === o.rideCredits27.length) &&
    (o.city27 === undefined || expansion && fcValid(o.city27)) &&
    (o.nyCup27 === undefined || cup && cup.valid(o.nyCup27)) &&
    (o.nyFest27 === undefined || expansion && fcFestivalValid(o.nyFest27)) &&
    ['total', 'wallet', 'wins', 'picked', 'airPicked', 'revision'].every(k => o[k] === undefined || Number.isSafeInteger(o[k]) && o[k] >= 0) &&
    ['owned', 'on', 'accessories'].every(k => o[k] === undefined || isMap(o[k])) &&
    slots.every(k => o.accessories?.[k] == null || typeof o.accessories[k] === 'string') &&
    Object.keys(catalog).every(k => (catalog[k].kind !== 'accessory' && k !== 'dressCoat' && k !== 'kimono') || o.owned?.[k] === undefined ||
      typeof o.owned[k] === 'boolean' || o.owned[k] === 0 || o.owned[k] === 1);
  const catalog = {
    original: {
      name: '红色制服',
      kind: 'look',
      prices: []
    },
    suit: {
      name: '鹤望兰驾驶服',
      kind: 'look',
      prices: []
    },
    white: {
      name: '白色驾驶服',
      kind: 'look',
      prices: [20]
    },
    school: {
      name: '青春校服',
      kind: 'look',
      prices: [10]
    },
    // 以商品键作永久 ID。造型由 src/accessories.js 中的同名工厂提供。
    shades: {
      name: '黑色墨镜',
      kind: 'accessory',
      slot: 'eyewear',
      prices: [10],
      unlocked: () => true,
      mount: 'eyewear',
      model: 'blackShades',
      position: [0, .25, .495],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      hiddenWith: [],
      preview: {
        label: '眼镜',
        note: '黑框配深色镜片，骑车也要酷一点。只改变外观。'
      }
    },
    engine: {
      name: '疾风引擎',
      kind: 'part',
      prices: [1, 3, 6]
    },
    chassis: {
      name: '轻量底盘',
      kind: 'part',
      prices: [1, 3, 5]
    },
    tank: {
      name: '双瓶氮气',
      kind: 'part',
      prices: [2, 4, 7]
    },
    neon: {
      name: '鬼火底灯',
      kind: 'style',
      prices: [3]
    },
    sound: {
      name: '车载电台',
      kind: 'style',
      prices: [4]
    },
    color: {
      name: '车身改色',
      kind: 'style',
      prices: [3]
    },
    // 沿用构建 17 的正式定价。调价保留商品 ID 和已购权益。
    dressCoat: {
      name: '原作披风大衣',
      kind: 'look',
      prices: [100],
      trialPrice: false
    },
    kimono: {
      name: '鹤寄初霞',
      kind: 'look',
      prices: [0],
      unlocked: () => false
    },
    whiteCap: {
      name: '原作白色军帽',
      kind: 'accessory',
      slot: 'head',
      prices: [20],
      trialPrice: false,
      unlocked: () => true,
      mount: 'head',
      model: 'whiteCap',
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      hidesHeadband: true,
      hiddenWith: ['kimono'],
      preview: {
        label: '头饰',
        note: '戴上时收起双角和发箍，可与墨镜一起佩戴。'
      }
    }
  };

  function compatible(key, look) {
    return owns(catalog, key) && catalog[key].kind === 'accessory' && !catalog[key].hiddenWith?.includes(look)
  }
  const count = n => Number.isSafeInteger(n) ? Math.min(cap, Math.max(0, n)) : 0;

  function normalize(o = {}) {
    if (!o || typeof o !== 'object') o = {};
    const total = Math.max(count(o.total), count(o.wallet));
    const a = {
      ...o,
      v: o.v ?? 1,
      total,
      wallet: count(o.wallet),
      wins: count(o.wins),
      picked: count(o.picked),
      airPicked: count(o.airPicked),
      look: 'original',
      owned: {
        ...o.owned,
        original: 1,
        suit: total >= 1 || o.owned?.suit ? 1 : 0
      },
      on: {
        ...o.on
      },
      accessories: {
        ...o.accessories
      },
      revision: count(o.revision)
    };
    for (const [key, item] of Object.entries(catalog)) {
      if (item.prices.length) a.owned[key] = Math.min(o.owned?.[key] === true ? 1 : count(o.owned?.[key]), item.prices.length);
      if (item.kind === 'style') a.on[key] = !!(a.owned[key] && o.on?.[key])
    }
    for (const slot of slots) {
      const key = o.accessories?.[slot];
      a.accessories[slot] = typeof key === 'string' && owns(catalog, key) && catalog[key].kind === 'accessory' &&
        catalog[key].slot === slot && a.owned[key] ? key : null
    }
    if (Object.prototype.hasOwnProperty.call(catalog, o.look) && catalog[o.look].kind === 'look' && a.owned[o.look]) a.look = o.look;
    a.paint = ['mint', 'indigo', 'mango', 'sakura', 'night'].includes(o.paint) ? o.paint : 'mint';
    a.station = ['dj', 'peach', 'night'].includes(o.station) ? o.station : 'dj';
    return a
  }

  function createProfile(storage) {
    const record = rideRecord(storage, db, valid);
    let state = normalize(),
      source = null,
      pending = null,
      issue = '',
      locked = false;

    function sync() {
      if (pending) {
        flush();
        return state
      }
      try {
        const current = record.load();
        if (source?.text != null && current.text === null) throw Error('旧档不可用');
        if (!source || source.text !== current.text) {
          source = current;
          state = normalize(current.value)
        }
        issue = '';
        locked = false
      } catch {
        locked = true;
        issue = '存档读取异常，已保护原档，暂停写入'
      }
      return state
    }
    sync();
    // 暂存的只有本页已获得的奖励增量，不能把旧的角色、车辆和钱包快照盖回去。
    // 每次重试都从最新存档重新计算。短期流水覆盖落盘成功但回读中断的情形。
    function applyCredits(current, list) {
      let data = current.value,
        changed = false;
      for (const op of list) {
        const ids = data.rideCredits27 || [];
        if (ids.includes(op.id)) continue;
        const base = normalize(data);
        if (base.revision >= cap) throw Error('记录上限');
        const result = {
          ...(current.text === null && !changed ? base : data),
          revision: base.revision + 1
        };
        if (op.cup) {
          const row = {
            v: 1,
            stamps: 0,
            runs: 0,
            gold: 0,
            ...data.nyCup27
          };
          if (op.cup === 'login') {
            const q = cup.status(row, op.day);
            if (!q.can) {
              op.receipt.ok = false;
              op.receipt.msg = '该日签到已经处理';
              continue
            }
            row.first = q.first;
            row.lastLogin = op.day;
            row.loginCount = q.count + 1;
            if (q.index >= 0 && q.index < 7) row.stamps = q.mask | (1 << q.index)
          } else {
            if (row.last?.id === op.id) continue;
            if (op.serial !== row.runs + 1) {
              op.receipt.ok = false;
              op.receipt.msg = '本场已处理，未重复发奖';
              continue
            }
            row.last = {
              id: op.id,
              vehicle: op.vehicle,
              ms: op.ms,
              rank: op.rank
            };
            row.best = Math.min(row.best || op.ms, op.ms);
            row.runs++;
            row.gold += op.amount
          }
          result.nyCup27 = row;
          result.total = base.total + op.amount;
          result.wallet = base.wallet + op.amount;
          if (op.amount && !base.total && !base.owned.suit) result.owned = {
            ...result.owned,
            suit: 1
          }
        } else if (op.parts) {
          const d = fcProfile(base),
            c = d.challenge;
          if (c?.id === op.id) continue;
          if ((c?.serial || 0) + 1 !== op.token.serial) {
            // 已有同局次回执时不能再次发放。其他独立拾取的金币仍照常核对。
            op.receipt.ok = false;
            op.receipt.msg = '该局次已在另一窗口结算，未重复发放材料';
            continue
          }
          d.parts.B += op.parts.B;
          d.parts.A += op.parts.A;
          d.challenge = {
            ...c,
            ...op.token,
            paid: op.token.serial,
            metres: op.metres
          };
          result.city27 = d
        } else {
          result.total = base.total + op.amount;
          result.wallet = base.wallet + op.amount;
          if (op.field) result[op.field] = base[op.field] + 1;
          if (!base.total && !base.owned.suit) result.owned = {
            ...result.owned,
            suit: 1
          }
        }
        result.rideCredits27 = ids.slice(-31).concat(op.id);
        if (!valid(result)) throw Error('奖励数值超出范围');
        data = result;
        changed = true
      }
      return changed ? data : null
    }

    function flush() {
      if (!pending) return !locked;
      try {
        const latest = record.load();
        if (source.text !== null && latest.text === null) throw Error('原档丢失');
        const value = applyCredits(latest, pending);
        source = value ? record.write(latest, value) : latest;
        for (const op of pending)
          if (op.receipt?.ok) op.receipt.saved = true;
        pending = null;
        state = normalize(source.value);
        issue = '';
        locked = false;
        return true
      } catch {
        issue = '奖励尚未保存，请保留本页并在腾出空间后重试';
        return false
      }
    }

    function credit(op) {
      const result = applyCredits({
        text: source.text,
        value: state
      }, [op]);
      if (!result) return false;
      (pending ??= []).push(op);
      state = normalize(result);
      return flush()
    }

    function commit(next) {
      if (locked || pending || !source || state.revision >= cap || !valid(next)) return false;
      // 未变化的字段原样留存，包括历史扩展的外观和设置。消费必须成功落盘。
      const a = normalize(next),
        data = source.value;
      const value = source.text === null ? {
        ...a
      } : {
        ...data
      };
      for (const k of ['total', 'wallet', 'wins', 'picked', 'airPicked', 'look', 'paint', 'station']) {
        if (a[k] !== state[k]) value[k] = a[k]
      }
      for (const k of ['owned', 'on']) {
        for (const name of Object.keys(catalog)) {
          if (a[k][name] !== state[k][name]) value[k] = {
            ...value[k],
            [name]: a[k][name]
          }
        }
      }
      // 只改动本次选中的槽。未识别的旧字段、其他槽和暂时隐藏的选择原样保留。
      for (const slot of slots)
        if (a.accessories[slot] !== state.accessories[slot]) {
          value.accessories = {
            ...value.accessories,
            [slot]: a.accessories[slot]
          }
        }
      if (!data.owned?.suit && a.owned.suit && a.total > state.total && !state.total) value.owned = {
        ...value.owned,
        suit: 1
      };
      // 只在改动时加入新记录。旧档无 total 时，首次消费不能让累计收入随余额倒退。
      if (a.wallet < state.wallet && (data.total ?? 0) < state.total) value.total = a.total;
      if (a.nyFest27 !== state.nyFest27) value.nyFest27 = a.nyFest27;
      if (a.city27 !== state.city27) value.city27 = a.city27;
      value.revision = state.revision + 1;
      try {
        source = record.write(source, value);
        state = normalize(source.value);
        issue = '';
        return true
      } catch {
        sync();
        issue = issue || '此次变更未保存，请重试';
        return false
      }
    }

    function festival(op, payload = {}) {
      sync();
      if (!expansion || locked || pending) return false;
      const old = state.nyFest27;
      if (old !== undefined && (!isMap(old) || old.v !== 1)) return false;
      const row = {
        v: 1,
        ...old
      };
      let owned = state.owned;
      if (op === 'write') {
        if (row.opened && row.name) return false;
        if (typeof payload.name !== 'string') return false;
        const clean = q => q.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '').trim();
        row.name = clean(payload.name);
        if (!row.name || [...row.name].length > 12) return false
      } else if (op === 'open') {
        if (!row.name) return false;
        if (row.opened && owned.kimono && row.blessing) return true;
        if (!row.blessing) {
          const choices = typeof nyGreetings !== 'undefined' ? nyGreetings :
            typeof module === 'object' && module.exports && typeof require === 'function' ? require('../src/festival.js').nyGreetings : null;
          if (!choices?.length) return false;
          row.blessing = choices[Math.floor(Math.random() * choices.length)]
        }
        row.opened = true;
        owned = {
          ...owned,
          kimono: 1
        }
      } else if (op === 'finish') {
        if (!row.opened || !owned.kimono) return false;
        if (row.completed) return true;
        row.completed = true
      } else return false;
      return commit({
        ...state,
        owned,
        nyFest27: row
      })
    }
    // 新旧商品共用原子写入口与同一钱包。
    function city(action, id, expected) {
      sync();
      const fail = msg => ({
        ok: false,
        msg
      });
      if (!expansion || locked || pending || !fcValid(state.city27)) return fail('存档暂不可写，原数据已保留');
      if (expected !== undefined && expected !== state.revision) return fail('存档已更新，请重新确认');
      const d = fcProfile(state),
        next = {
          ...state,
          city27: d
        };
      const plus = n => {
        next.wallet += n;
        next.total += n
      };
      let result = null,
        parts;
      if (action === 'buy') {
        const item = [...fcVehicles, ...cityDecor].find(x => x.id === id);
        if (!item || d.got[id]) return fail('已拥有或商品不可用');
        if (next.wallet < item.price) return fail('金币不足，可在挑战模式收集');
        next.wallet -= item.price;
        d.got[id] = 1;
        // 购买确认后先入库，展示动画可以安全跳过。穿戴另行确认。
      } else if (action === 'upgrade') {
        if (!fcVehicles.some(a => a.id === id) || !d.got[id]) return fail('请先购买这辆车');
        const lv = fcLevel(d, id);
        if (lv >= 30) return fail('已达到最高等级');
        const cost = fcCost(lv);
        if (d.parts.B < cost.B || d.parts.A < cost.A) return fail('材料不足，可在挑战结算或伙伴邀约中获得');
        d.parts.B -= cost.B;
        d.parts.A -= cost.A;
        result = d.levels[id] = lv + 1
      } else if (action === 'car') {
        if (!d.got[id] || !fcVehicles.some(x => x.id === id) || d.ride === id) return fail('该车不可切换');
        d.ride = id
      } else if (action === 'decor') {
        const part = cityDecor.find(x => x.id === id);
        if (!part || !d.got[id]) return fail('请先购买');
        d.gear[part.kind] = d.gear[part.kind] === id ? '' : id;
        if (next.accessories[part.kind]) next.accessories = {
          ...next.accessories,
          [part.kind]: null
        }
      } else if (action === 'invite') {
        if (!d.got[id] || !fcBanner.some(x => x.id === id)) return fail('尚未结识');
        d.boy = d.boy === id ? '' : id
      } else if (action === 'draw') {
        const n = id;
        if (![1, 10].includes(n)) return fail('请选择单抽或十连');
        if (next.wallet < n * FC_ODDS.cost) return fail('金币不足，可在挑战模式收集');
        if (d.draws > cap - n) return fail('抽取次数已达上限');
        next.wallet -= n * FC_ODDS.cost;
        // 逐抽推进同一份候选快照，完整扣款后才抽取。所有结果只提交一次。
        result = Array.from({
          length: n
        }, () => fcPull(d));
        fcRemember(d, state.city27, result);
        for (const r of result)
          if (r.refund) plus(r.refund);
      } else if (action === 'pack') {
        if (!fcStock.some(x => x.id === id) || !(d.supply[id] > 0)) return fail('补给不足');
        const picks = new Set(d.packed.split(',').filter(Boolean));
        if (picks.has(id)) picks.delete(id);
        else picks.add(id);
        d.packed = [...picks].join(',')
      } else return fail('无效操作');
      if (!Number.isSafeInteger(next.total) || !Number.isSafeInteger(next.wallet) || !fcValid(d)) return fail('数据超出范围');
      if (!commit(next)) return fail('暂时无法保存，请检查存储空间');
      // UI 不能经返回值反向改写历史记录。
      if (Array.isArray(result)) result = result.map(row => ({
        ...row
      }));
      return {
        ok: true,
        result,
        parts
      }
    }

    function takePack() {
      sync();
      if (!expansion || locked || pending || !state.city27?.packed) return '';
      const d = fcProfile(state),
        id = d.packed;
      if (!id) return '';
      for (const key of new Set(id.split(','))) d.supply[key]--;
      d.packed = '';
      return commit({
        ...state,
        city27: d
      }) ? id : ''
    }
    // 只有开场结束、正式骑行时才签发本页本局票据。重开会替换，刷新后不能再使用旧票。
    // 最后一次已发奖序号和材料在同一次车库写入中提交，关闭面板、切页、恢复都不发奖。
    let run = null;

    function nonce27() {
      if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
      return Date.now().toString(36) + '-' + (++creditNumber).toString(36) + '-' + Math.random().toString(36).slice(2)
    }

    function beginChallenge(vehicle) {
      run = null;
      sync();
      if (!expansion || locked || pending) return null;
      const d = fcProfile(state),
        prev = d.challenge,
        serial = (prev?.serial || 0) + 1;
      vehicle = vehicle ?? d.ride;
      if (!Number.isSafeInteger(serial) || state.revision >= cap || !d.got[vehicle] || !fcVehicles.some(v => v.id === vehicle)) return null;
      const nonce = nonce27();
      // 未结算的开局只持有一次性的内存对象，不能通过读取旧档或导入重建。
      // 因此在暂停、重开和只调整按键的情况下不会改写原资产。
      run = Object.freeze({
        id: serial + '-' + nonce,
        serial,
        vehicle
      });
      return run
    }

    function cancelChallenge() {
      run = null
    }

    function finishChallenge(token, metres) {
      const reject = msg => ({
        ok: false,
        msg
      });
      if (!run || token !== run) return reject('本局未开跑或已结束');
      sync();
      if (locked || !expansion) return reject('正在保护存档，材料未写入');
      const parts = fcChallengeParts(metres),
        d = fcProfile(state),
        c = d.challenge;
      if (!parts || c?.id === token.id || (c?.serial || 0) + 1 !== token.serial) return reject('结算凭据无效或已结算');
      const B = d.parts.B + parts.B,
        A = d.parts.A + parts.A;
      if (!Number.isSafeInteger(B) || !Number.isSafeInteger(A) || state.revision >= cap) return reject('材料数量或记录已达上限');
      const receipt = {
        ok: true,
        parts,
        saved: false,
        vehicle: token.vehicle,
        serial: token.serial
      };
      run = null;
      const saved = credit({
        id: token.id,
        token,
        metres: Math.floor(metres),
        parts: {
          ...parts
        },
        receipt
      });
      if (!saved && !pending) return reject('奖励未写入，请检查存档');
      return receipt
    }
    // 签到位图、完赛票据和金币一次落盘。失去写锁、存储耗尽时沿用旧版延迟重试。
    let cupRun = null,
      cupRace = null;

    function cupCredit(op) {
      if (locked || pending || !source || state.revision >= cap || state.total > cap - op.amount) return null;
      const receipt = {
        ok: true,
        saved: false,
        value: op.amount,
        first: !!op.amount && !state.total && !state.owned.suit
      };
      const saved = credit({
        ...op,
        receipt
      });
      return (saved || pending) && receipt.ok ? receipt : null
    }

    function cupLogin(date = new Date()) {
      sync();
      if (!cup || locked || pending) return null;
      const day = cup.day(date);
      if (!Number.isInteger(day) || day < 0 || day > 1000000) return null;
      if (!cup.status(state.nyCup27, day).can) return {
        ok: true,
        value: 0,
        saved: true
      };
      return cupCredit({
        id: 'day27-' + day,
        cup: 'login',
        amount: 10,
        day
      })
    }

    function cupBegin(vehicle, race) {
      cupRun = cupRace = null;
      sync();
      if (!cup?.fresh(race, vehicle)) return null;
      if (!cup || !expansion || locked || pending || !fcProfile(state).got[vehicle] || !fcVehicles.some(v => v.id === vehicle)) return null;
      const serial = (state.nyCup27?.runs || 0) + 1;
      if (!Number.isSafeInteger(serial)) return null;
      cupRace = race;
      return cupRun = Object.freeze({
        id: 'cup27-' + nonce27(),
        serial,
        vehicle
      })
    }

    function cupCancel() {
      cupRun = cupRace = null
    }

    function cupFinish(token, race) {
      if (!cupRun || token !== cupRun || race !== cupRace || !race?.done || race.p?.vehicle !== token.vehicle || race.p.d !== cup.length) return null;
      const receipt = cup.finish(race);
      if (!receipt || receipt.vehicle !== token.vehicle) return null;
      const {
        ms,
        rank
      } = receipt;
      if (!Number.isSafeInteger(ms) || ms < 1 || ms >= 86400000 || !Number.isInteger(rank) || rank < 1 || rank > 5) return null;
      sync();
      if ((state.nyCup27?.runs || 0) + 1 !== token.serial) return null;
      const r = cupCredit({
        ...token,
        cup: 'race',
        rank,
        ms,
        amount: cup.prizes[rank - 1]
      });
      if (r) cupCancel();
      return r
    }

    function award(reason, amount) {
      const value = reason === 'air' ? amount : Object.prototype.hasOwnProperty.call(currencies, reason) ? currencies[reason] : 0;
      if (!Number.isSafeInteger(value) || value <= 0) return null;
      sync();
      const field = reason === 'race' ? 'wins' : reason === 'air' ? 'airPicked' : reason === 'road' ? 'picked' : '';
      if (locked || !source || state.revision >= cap || state.total > cap - value || field && state[field] >= cap) return null;
      const first = !state.total && !state.owned.suit;
      const saved = credit({
        id: nonce27(),
        amount: value,
        field
      });
      return saved || pending ? {
        first,
        saved,
        reason,
        value,
        balance: state.wallet
      } : null
    }

    function getItem(key, a = state) {
      if (!Object.prototype.hasOwnProperty.call(catalog, key)) return;
      const item = catalog[key],
        lv = a.owned[key],
        price = item.prices[lv ?? 0],
        wear = item.kind === 'look',
        switchable = item.kind === 'style';
      const accessory = item.kind === 'accessory';
      const locked = !lv && (key === 'suit' || !!item.unlocked && !item.unlocked(a));
      const active = accessory ? !a.city27?.gear?.[item.slot] && a.accessories[item.slot] === key : wear ? a.look === key : switchable ? a.on[key] : lv === item.prices.length;
      return {
        ...item,
        key,
        lv,
        price,
        wear,
        switchable,
        accessory,
        locked,
        active
      }
    }

    function use(key, expectedPrice, variant, expectedRevision) {
      const next = normalize(sync()),
        i = getItem(key, next);
      if (locked || pending || !i || i.locked || (expectedRevision !== undefined && expectedRevision !== state.revision)) return false;
      if (variant === 'store' && (i.price === undefined || !(i.wear || i.accessory))) return false;
      if (key === 'color' && variant && !['mint', 'indigo', 'mango', 'sakura', 'night'].includes(variant)) return false;
      if (key === 'sound' && variant && !['dj', 'peach', 'night'].includes(variant)) return false;
      // 摘下是显式操作。重发购买、重复点佩戴或旧页面的过期请求不能反向切换。
      if (i.accessory && variant === 'remove') {
        if (expectedPrice !== undefined || !i.active) return false;
        next.accessories[i.slot] = null;
        return commit(next)
      }
      if (i.price !== undefined) {
        if (expectedPrice !== i.price || next.wallet < i.price) return false;
        next.wallet -= i.price;
        next.owned[key]++
      } else if (expectedPrice !== undefined || (!i.wear && !i.switchable && !i.accessory) || (i.wear || i.accessory) && i.active) return false;
      if (variant === 'store') return commit(next);
      if (i.accessory) {
        next.accessories[i.slot] = key;
        if (next.city27?.gear?.[i.slot]) {
          next.city27 = fcProfile(next);
          next.city27.gear[i.slot] = ''
        }
      }
      if (i.wear) next.look = key;
      if (i.switchable) next.on[key] = !i.active;
      if (variant && ['color', 'sound'].includes(key)) {
        next[key === 'color' ? 'paint' : 'station'] = variant;
        next.on[key] = true
      }
      return commit(next)
    }

    function loadout(a = state) {
      const accessories = Object.fromEntries(slots.map(slot => [slot, a.accessories[slot]]));
      const d = expansion ? fcProfile(a) : null,
        vehicle = d?.ride || 'base',
        gear = {
          ...d?.gear
        };
      const level = d ? fcLevel(d, vehicle) : 1;
      const boy = d?.boy && fcBanner.some(i => i.id === d.boy) && d.got[d.boy] ? d.boy : '';
      for (const k of slots)
        if (gear[k]) accessories[k] = null;
      return {
        vehicle,
        level,
        gear,
        boy,
        rank: boy ? d.ranks[boy] : 0,
        performance: expansion ? fcPerformance(vehicle, level) : undefined,
        look: a.look,
        accessories,
        paint: a.paint,
        station: a.station,
        engine: a.owned.engine,
        chassis: a.owned.chassis,
        tank: a.owned.tank,
        neon: a.on.neon,
        sound: a.on.sound,
        color: a.on.color
      }
    }
    // 兑换码入口：把车库里的装扮/饰品全部买到顶，并把城市车队的伙伴、载具、装饰全部发放。
    function unlockAll() {
      const next = normalize(sync());
      for (const [key, item] of Object.entries(catalog)) {
        const max = (item.prices || []).length;
        next.owned[key] = item.kind === 'accessory' ? 1 : Math.max(1, max)
      }
      next.wallet = Math.max(next.wallet, 999999);
      next.total = Math.max(next.total, 999999);
      if (!next.city27 && expansion && typeof expansion.fcProfile === 'function') next.city27 = expansion.fcProfile({});
      if (next.city27 && expansion) {
        const city = next.city27;
        city.got = {
          ...(city.got || {})
        };
        city.ranks = {
          ...(city.ranks || {})
        };
        city.levels = {
          ...(city.levels || {})
        };
        city.parts = {
          B: 999,
          A: 999,
          ...(city.parts || {})
        };
        city.got.base = 1;
        for (const b of expansion.fcBoys || []) {
          city.got[b.id] = 1;
          city.ranks[b.id] = 5
        }
        for (const v of expansion.fcVehicles || []) {
          city.got[v.id] = 1;
          city.levels[v.id] = 30
        }
        for (const d of expansion.cityDecor || []) city.got[d.id] = 1
      }
      return commit(next)
    }

    return {
      get state() {
        return state
      },
      get issue() {
        return issue
      },
      get dirty() {
        return !!pending
      },
      get blocked() {
        return locked
      },
      sync,
      flush,
      festival,
      city,
      award,
      use,
      takePack,
      beginChallenge,
      cancelChallenge,
      finishChallenge,
      cupLogin,
      cupBegin,
      cupCancel,
      cupFinish,
      unlockAll,
      getItem,
      loadout,
      catalog,
      slots,
      compatible
    }
  }
  if (typeof module === 'object' && module.exports) module.exports = {
    createProfile,
    catalog,
    db,
    normalize,
    rideRecord,
    slots,
    compatible
  };
  else {
    let store;
    try {
      store = root.RideStorage?.store || window.localStorage
    } catch {}
    root.rideProfile = createProfile(store)
  }
})(globalThis)

;
