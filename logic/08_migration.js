// logic/migration.js
// 三个原始键用字符串保存，null 表示当时不存在。迁移不读写旧版 .before_* 和其它应用数据。
(function(root) {
  'use strict';
  const KEYS = Object.freeze(['ch02ride_v01', 'ch02ride_garage_1', 'ch02ride_layout_1']);
  const [PREFS, GARAGE, LAYOUT] = KEYS;
  const JOURNAL = 'ch02ride_migration_1.pending',
    BACKUP = 'ch02ride_migration_1.backup';
  const BEFORE_CITY = 'ch02ride_migration_1.before_city27',
    BEFORE_CLASSIC = 'ch02ride_migration_1.before_classic27';
  const GAME = 'com.zerotwo.skyride',
    VERSION = 1,
    MAX_BYTES = 1024 * 1024;
  const owns = (o, key) => Object.prototype.hasOwnProperty.call(o, key);
  const record = o => o !== null && typeof o === 'object' && !Array.isArray(o);
  const exact = (o, keys) => record(o) && Object.keys(o).length === keys.length && keys.every(k => owns(o, k));
  const count = n => Number.isSafeInteger(n) && n >= 0;
  const range = (n, lo, hi) => Number.isFinite(n) && n >= lo && n <= hi;
  const flag = v => typeof v === 'boolean' || v === 0 || v === 1;
  const same = (a, b) => KEYS.every(k => a[k] === b[k]);
  const changed = '本机存档已变化，请关闭其他游戏页面，重新预览后再确认';
  const pending = '存档迁移尚未完成，请关闭其他游戏页面，检查存储空间后重新打开游戏';

  function check(ok, message) {
    if (!ok) throw Error(message)
  }

  function blocked(message = pending) {
    const error = Error(message);
    error.blocked = true;
    return error
  }

  function object(text, message) {
    try {
      const value = JSON.parse(text);
      if (record(value)) return value
    } catch {}
    throw Error(message)
  }

  function snapshot(data) {
    check(exact(data, KEYS) && KEYS.every(k => data[k] === null || typeof data[k] === 'string'),
      '存档缺少原始记录或类型错误');
    return Object.freeze(data)
  }

  function settings(o) {
    check(['score', 'distance', 'challengeBest'].every(k => !owns(o, k) || Number.isFinite(o[k]) && o[k] >= 0),
      '成绩或最远距离异常');
    check(['music', 'sfx'].every(k => !owns(o, k) || range(o[k], 0, 1)), '音乐或音效音量超出范围');
    check(['mute', 'skyCycle', 'taught', 'splitTaught', 'roadTaught', 'cameo'].every(k => !owns(o, k) || typeof o[k] === 'boolean') &&
      (!owns(o, 'quality') || [0, 1, 2].includes(o.quality)) &&
      (!owns(o, 'touchMode') || ['swipe', 'buttons'].includes(o.touchMode)) &&
      (!owns(o, 'touchRevision') || count(o.touchRevision)), '操作、画质或声音设置异常')
  }

  function layout(o) {
    check(o.version === 1, '按键布局版本不兼容');
    for (const mode of ['landscape', 'portrait']) {
      if (!owns(o, mode)) continue;
      const row = o[mode];
      check(record(row) && ['left', 'right', 'jump', 'boost', 'brake', 'summon'].every(k => {
        const b = row[k];
        return record(b) && range(b.x, 0, 1) && range(b.y, 0, 1) &&
          range(b.size, 70, 160) && range(b.alpha, 30, 100)
      }), (mode === 'portrait' ? '竖屏' : '横屏') + '按键布局不完整或数值超出范围')
    }
  }
  // 只展示已落盘的进度，不给旧档写入默认值，也不在存档摘要中显示昵称或私人留言。
  function progress(o) {
    const extra = {};
    if (owns(o, 'nyCup27')) {
      const cup = typeof Cup27 !== 'undefined' ? Cup27 : typeof module === 'object' && module.exports && typeof require === 'function' ? require('./cup27.js') : null;
      check(cup && cup.valid(o.nyCup27), '初日杯的签到或完赛记录异常');
      extra.cup = {
        days: cup.status(o.nyCup27).count,
        runs: o.nyCup27.runs,
        gold: o.nyCup27.gold
      }
    }
    if (!owns(o, 'city27') && !owns(o, 'nyFest27')) return extra;
    const rules = typeof RideCityRules !== 'undefined' ? RideCityRules :
      typeof module === 'object' && module.exports && typeof require === 'function' ? require('./city_rules.js') : null;
    check(rules, '缺少伙伴与载具存档校验模块，请更新游戏');
    if (owns(o, 'city27')) {
      check(rules.fcValid(o.city27), '伙伴与载具存档版本不兼容，或车辆、搭档、补给、邀约记录异常');
      const d = rules.fcProfile(o),
        countOwned = list => list.filter(i => d.got[i.id]).length;
      extra.city = {
        ride: rules.fcVehicles.find(i => i.id === d.ride).name,
        level: rules.fcLevel(d, d.ride),
        vehicles: countOwned(rules.fcVehicles),
        decor: countOwned(rules.cityDecor),
        boy: rules.fcBanner.find(i => i.id === d.boy)?.name || '未同乘',
        partners: countOwned(rules.fcBoys),
        hiro: d.ranks.hiro || 0,
        futoshi: d.ranks.futoshi || 0,
        other: rules.cityDecor.find(i => i.id === d.gear.other)?.name || '未佩戴',
        B: d.parts.B,
        A: d.parts.A,
        supplies: rules.fcStock.map(i => d.supply[i.id] ?? 0),
        tasks: d.stamp,
        draws: d.draws,
        count: d.count,
        guaranteed: d.guaranteed
      }
    }
    if (owns(o, 'nyFest27')) {
      check(rules.fcFestivalValid(o.nyFest27), '元旦礼盒版本不兼容或进度异常');
      extra.festival = o.nyFest27.completed ? '已完成' : o.nyFest27.opened ? '已开启' : '未开启'
    }
    return extra
  }
  // 仅检查已有的字段。统计沿用 garage.normalize 的首金赠送与老档累计规则，绝不把预览值写回。
  function garage(o, catalog) {
    check(!owns(o, 'v') || o.v === 1, '车库存档版本不兼容');
    check(['wallet', 'total', 'wins', 'picked', 'airPicked', 'revision'].every(k => !owns(o, k) || count(o[k])),
      '车库金币、拾取记录或胜场异常');
    check(['owned', 'on', 'accessories'].every(k => !owns(o, k) || record(o[k])), '车库权益或装备格式异常');
    check((!owns(o, 'paint') || ['mint', 'indigo', 'mango', 'sakura', 'night'].includes(o.paint)) &&
      (!owns(o, 'station') || ['dj', 'peach', 'night'].includes(o.station)), '车漆或电台选项异常');
    const wallet = o.wallet ?? 0,
      total = Math.max(wallet, o.total ?? 0);
    const owned = o.owned || {},
      on = o.on || {},
      worn = o.accessories || {};
    const has = key => key === 'original' || key === 'suit' && total > 0 || !!owned[key];
    const items = Object.entries(catalog);
    let looks = 0,
      accessories = 0;
    for (const [key, item] of items) {
      const v = owned[key];
      if (owns(owned, key)) {
        if (item.kind === 'part') check(flag(v) || count(v) && v <= item.prices.length, '车辆改装等级异常');
        else check(flag(v), '已购商品记录异常')
      }
      if (item.kind === 'style' && owns(on, key)) check(flag(on[key]) && (!on[key] || has(key)), '车辆功能开关与已购商品不符');
      if (has(key) && item.kind === 'look') looks++;
      if (has(key) && item.kind === 'accessory') accessories++
    }
    const look = owns(o, 'look') ? o.look : 'original';
    check(typeof look === 'string' && owns(catalog, look) && catalog[look].kind === 'look' && has(look),
      '当前服装与已购商品不符');
    for (const slot of ['head', 'eyewear', 'other']) {
      const key = worn[slot];
      if (key == null) continue;
      // 无在售商品的预留槽可有旧扩展标识，不参与展示、计数和解锁。
      if (slot === 'other' && typeof key === 'string' && /^[\w.-]+$/.test(key) &&
        !(key in catalog) && !items.some(([, item]) => item.slot === slot)) continue;
      check(typeof key === 'string' && owns(catalog, key) && catalog[key].kind === 'accessory' &&
        catalog[key].slot === slot && has(key), '佩戴的饰品与槽位或已购商品不符')
    }
    const label = slot => {
      const id = o.city27?.gear?.[slot];
      if (id) {
        const rules = typeof RideCityRules !== 'undefined' ? RideCityRules : typeof require === 'function' ? require('./city_rules.js') : null;
        const name = rules?.cityDecor.find(a => a.id === id && a.kind === slot)?.name;
        if (name) return name
      }
      return worn[slot] == null ? '未佩戴' : catalog[worn[slot]].name
    };
    return {
      ...progress(o),
      wallet,
      total,
      wins: o.wins ?? 0,
      picked: o.picked ?? 0,
      airPicked: o.airPicked ?? 0,
      looks,
      accessories,
      look: catalog[look].name,
      head: label('head'),
      eyewear: label('eyewear'),
      engine: Number(owned.engine ?? 0),
      chassis: Number(owned.chassis ?? 0),
      tank: Number(owned.tank ?? 0)
    }
  }

  function bytes(text) {
    check(typeof root.TextEncoder === 'function', '当前浏览器不支持存档编码，请升级浏览器或系统组件');
    check(typeof text === 'string' && text.length > 0, '请选择有效的 JSON 存档文件');
    const tooLarge = '存档文件超过 1 MiB，无法处理';
    check(text.length <= MAX_BYTES, tooLarge);
    const data = new root.TextEncoder().encode(text);
    check(data.length <= MAX_BYTES, tooLarge);
    return data
  }
  async function digest(payload) {
    const data = bytes(JSON.stringify(payload));
    try {
      const hash = await root.crypto.subtle.digest('SHA-256', data);
      check(hash.byteLength === 32, '校验失败');
      return Array.from(new Uint8Array(hash), n => n.toString(16).padStart(2, '0')).join('')
    } catch {
      throw Error('当前环境无法校验存档，请用 HTTPS 打开游戏或升级浏览器和系统组件')
    }
  }

  function header(file, minimum) {
    check(file.game === GAME, '文件不属于小零二骑车');
    check(file.saveVersion === VERSION && file.saveVersion >= minimum, '存档结构版本不兼容，请检查游戏更新');
    check(['pwa', 'android'].includes(file.platform) && count(file.build) && file.build > 0 &&
      typeof file.version === 'string' && /^\d{1,6}\.\d{1,6}\.\d{1,6}(?:[-+][\w.-]{1,40})?$/.test(file.version) &&
      typeof file.exportedAt === 'string' && Number.isFinite(Date.parse(file.exportedAt)) &&
      new Date(file.exportedAt).toISOString() === file.exportedAt, '存档来源、游戏版本或导出时间异常')
  }
  // 同步启动恢复不依赖 WebCrypto 和商品表。用 CRC-32 识别本地备份和日志意外损坏。
  function crc(text) {
    let c = -1;
    for (let i = 0; i < text.length; i++) {
      c ^= text.charCodeAt(i);
      for (let bit = 0; bit < 16; bit++) c = c >>> 1 ^ (c & 1 ? 0xedb88320 : 0)
    }
    return (~c >>> 0).toString(16).padStart(8, '0')
  }

  function pack(fields) {
    return JSON.stringify({
      ...fields,
      crc: crc(JSON.stringify(fields))
    })
  }

  function unpack(text, journal = false) {
    const issue = '本机迁移备份或日志已损坏，已停止写入';
    const {
      crc: checkValue,
      ...fields
    } = object(text, issue);
    check(fields.v === VERSION, issue);
    check(exact(fields, journal ? ['v', 'data', 'previous', 'id'] : ['v', 'data']), issue);
    snapshot(fields.data);
    if (journal) {
      check(typeof fields.id === 'string', issue);
      if (fields.previous !== null) {
        check(typeof fields.previous === 'string', issue);
        unpack(fields.previous)
      }
    }
    check(checkValue === crc(JSON.stringify(fields)), issue);
    return fields
  }

  function create(storage, meta, getCatalog, protectBeforeCity = false) {
    const sources = new WeakMap(),
      restores = new WeakMap();

    function read(key) {
      try {
        const value = storage.getItem(key);
        if (value === null || typeof value === 'string') return value
      } catch {}
      throw Error('本机存档读取失败，请确认已允许保存本地数据')
    }

    function write(key, text) {
      try {
        if (text === null) storage.removeItem(key);
        else storage.setItem(key, text)
      } catch {
        throw Error('存档写入失败，请检查本机存储权限和剩余空间')
      }
      check(read(key) === text, '存档写入后校验失败，请检查本机剩余空间')
    }

    function idle() {
      if (read(JOURNAL) !== null) throw blocked()
    }

    function collect() {
      return Object.freeze(Object.fromEntries(KEYS.map(k => [k, read(k)])))
    }

    function summary(data) {
      snapshot(data);
      const p = data[PREFS] === null ? {} : object(data[PREFS], '本机或文件中的成绩与设置无法读取');
      const g = data[GARAGE] === null ? {} : object(data[GARAGE], '本机或文件中的车库存档无法读取');
      const l = data[LAYOUT] === null ? {} : object(data[LAYOUT], '本机或文件中的按键布局无法读取');
      settings(p);
      if (data[LAYOUT] !== null) layout(l);
      return {
        empty: KEYS.every(k => data[k] === null),
        score: p.score ?? 0,
        distance: p.distance ?? 0,
        challengeBest: p.challengeBest ?? 0,
        portrait: !!l.portrait,
        landscape: !!l.landscape,
        ...garage(g, getCatalog())
      }
    }

    function current() {
      idle();
      const data = collect();
      summary(data);
      check(same(collect(), data), changed);
      idle();
      return data
    }
    // 一次性升级快照与可轮换的导入备份分开保存。包括未创建的键及原始空白字符。
    // 历史升级备份与本次升级备份相互独立。启动和 PWA 核验只读，第一次改写前拍下三键原文。
    const protectedText = new Map();

    function protect(key) {
      idle();
      const old = read(key);
      if (protectedText.has(key)) {
        check(old === protectedText.get(key), '升级前备份已变化，已停止写入，请重新打开游戏');
        return
      }
      if (old !== null) {
        unpack(old);
        protectedText.set(key, old);
        return
      }
      const data = collect(),
        text = pack({
          v: VERSION,
          data
        });
      check(read(key) === null && same(collect(), data), changed);
      idle();
      write(key, text);
      check(same(unpack(read(key)).data, data), '升级前备份回读不一致，已停止写入');
      check(same(collect(), data), changed);
      idle();
      protectedText.set(key, text)
    }

    function ensureCityBackup() {
      protect(BEFORE_CITY);
      if (meta?.build >= 23) protect(BEFORE_CLASSIC)
    }

    function before(key) {
      idle();
      const text = read(key);
      if (text === null) return null;
      const {
        data
      } = unpack(text);
      summary(data);
      check(read(key) === text, changed);
      idle();
      restores.set(data, {
        key,
        text
      });
      return data
    }

    function beforeCity() {
      return before(BEFORE_CITY)
    }

    function beforeClassic() {
      return before(BEFORE_CLASSIC)
    }

    function backup() {
      idle();
      const text = read(BACKUP);
      if (text === null) return null;
      const {
        data
      } = unpack(text);
      summary(data);
      check(read(BACKUP) === text, changed);
      idle();
      restores.set(data, {
        key: BACKUP,
        text
      });
      return data
    }
    async function exportFile() {
      const {
        platform,
        version,
        build
      } = meta;
      const exportedAt = new Date().toISOString(),
        data = current();
      const payload = {
        game: GAME,
        saveVersion: VERSION,
        platform,
        version,
        build,
        exportedAt,
        data
      };
      header(payload, meta.minSaveVersion ?? VERSION);
      const checksum = {
        algorithm: 'SHA-256',
        value: await digest(payload)
      };
      const text = JSON.stringify({
        ...payload,
        checksum
      });
      bytes(text);
      check(same(current(), data), changed);
      const name = 'Rider002_v' + version + '_b' + build + '_' + exportedAt.replace(/[-:.]/g, '') + '.json';
      return {
        name,
        text
      }
    }
    async function parse(text) {
      bytes(text);
      const bad = '存档文件格式不正确，请使用游戏导出的 JSON 文件';
      const {
        checksum,
        ...payload
      } = object(text.replace(/^\uFEFF/, ''), bad);
      check(exact(payload, ['game', 'saveVersion', 'platform', 'version', 'build', 'exportedAt', 'data']), bad);
      header(payload, meta.minSaveVersion ?? VERSION);
      snapshot(payload.data);
      check(exact(checksum, ['algorithm', 'value']) && checksum.algorithm === 'SHA-256' &&
        typeof checksum.value === 'string' && /^[0-9a-f]{64}$/.test(checksum.value) &&
        checksum.value === await digest(payload), '存档完整性校验失败，请重新导出原文件');
      const {
        data,
        platform,
        version,
        build,
        exportedAt,
        saveVersion
      } = payload;
      summary(data);
      sources.set(data, Object.freeze({
        platform,
        version,
        build,
        exportedAt,
        saveVersion
      }));
      return data
    }
    // 先缩小记录，再扩展。空间不足时，按同样规则回滚，跳过从未改变的键。
    function apply(marker, from, to) {
      const size = (o, k) => o[k] === null ? 0 : k.length + o[k].length;
      const delta = k => size(to, k) - size(from, k);
      const changes = [...KEYS, BACKUP].filter(k => from[k] !== to[k]).sort((a, b) => delta(a) - delta(b));
      for (const k of changes) {
        check(read(JOURNAL) === marker && read(k) === from[k], changed);
        write(k, to[k])
      }
      check(same(collect(), to) && read(BACKUP) === to[BACKUP] && read(JOURNAL) === marker,
        '迁移后读取校验失败')
    }

    function rollback(marker) {
      const {
        data,
        previous
      } = unpack(marker, true);
      apply(marker, {
        ...collect(),
        [BACKUP]: read(BACKUP)
      }, {
        ...data,
        [BACKUP]: previous
      });
      write(JOURNAL, null)
    }

    function recover() {
      let marker;
      try {
        marker = read(JOURNAL)
      } catch (error) {
        throw blocked(error.message)
      }
      if (marker === null) return false;
      try {
        rollback(marker);
        return true
      } catch (error) {
        throw blocked(error.message.includes('损坏') ? error.message : pending)
      }
    }
    // 日志含替换前的三键和上一次备份。删除日志是唯一提交点，之前的任何中断都回到原状。
    function replace(data, expectedCurrent) {
      summary(data);
      const before = current();
      check(same(before, snapshot(expectedCurrent)), changed);
      if (same(before, data)) return false;
      const previous = read(BACKUP);
      if (previous !== null) unpack(previous);
      if (restores.has(data)) {
        const {
          key,
          text
        } = restores.get(data);
        check(read(key) === text, changed)
      }
      if (protectBeforeCity) ensureCityBackup();
      const nextBackup = pack({
        v: VERSION,
        data: before
      });
      const id = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 13).padEnd(11, '0');
      const marker = pack({
        v: VERSION,
        data: before,
        previous,
        id
      });
      let started = false,
        committing = false;
      idle();
      try {
        write(JOURNAL, marker);
        check(same(collect(), before) && read(BACKUP) === previous && read(JOURNAL) === marker, changed);
        started = true;
        apply(marker, {
          ...before,
          [BACKUP]: previous
        }, {
          ...data,
          [BACKUP]: nextBackup
        });
        const result = collect();
        summary(result);
        check(same(result, data) && read(BACKUP) === nextBackup && read(JOURNAL) === marker, changed);
        committing = true;
        write(JOURNAL, null);
        return true
      } catch (error) {
        try {
          const here = read(JOURNAL);
          if (here === marker) {
            if (started) rollback(marker);
            else write(JOURNAL, null)
          } else {
            check(here === null, changed);
            if (committing && same(collect(), data) && read(BACKUP) === nextBackup) return true;
            if (started) check(same(collect(), before) && read(BACKUP) === previous, changed)
          }
        } catch {
          throw blocked()
        }
        throw error
      }
    }
    return Object.freeze({
      current,
      summary,
      backup,
      ensureCityBackup,
      beforeCity,
      beforeClassic,
      exportFile,
      parse,
      info: data => sources.get(data) || null,
      replace,
      recover
    })
  }
  const api = Object.freeze({
    create,
    KEYS,
    JOURNAL,
    BACKUP,
    BEFORE_CITY,
    BEFORE_CLASSIC,
    MAX_BYTES
  });
  root.RideMigration = api;
  if (typeof module === 'object' && module.exports) module.exports = api
})(globalThis);

;
