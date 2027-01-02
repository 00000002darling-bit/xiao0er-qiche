// src/storage.js
// 在任何业务存档初始化之前恢复中断的迁移。业务层只能用受保护的读写口，迁移独占原始三键。
(function(root) {
  'use strict';
  const api = root.RideMigration,
    meta = root.RIDE_META;
  const raw = {
    getItem: key => root.localStorage.getItem(key),
    setItem: (key, value) => root.localStorage.setItem(key, value),
    removeItem: key => root.localStorage.removeItem(key)
  };
  const migration = api.create(raw, meta, () => root.rideProfile.catalog, true);
  const conflict = '另一个窗口已迁移存档。为保护进度，当前页面已停止写入，请重新进入。';
  const unavailable = '无法读取本机存档，请允许本地存储并重新打开。请勿删除网站数据或卸载游戏。';
  const lockName = 'com.zerotwo.skyride.save.v1';
  let reason = '',
    closed = false,
    recovered = false,
    recovering = false,
    backupAtOpen;
  let held, leave, lock, writer = false;
  let resolveWriter;
  const initialWriter = new Promise(resolve => {
    resolveWriter = resolve
  });
  try {
    lock = navigator.locks
  } catch {}

  function stop(message) {
    reason = message;
    root.dispatchEvent(new Event('ride-save-blocked'))
  }

  function guard() {
    if (closed || reason || recovering) throw Error(reason || '存档切换中');
    if (raw.getItem(api.JOURNAL) !== null || raw.getItem(api.BACKUP) !== backupAtOpen) {
      stop(conflict);
      throw Error(conflict)
    }
  }
  const store = Object.freeze({
    getItem(k) {
      guard();
      return raw.getItem(k)
    },
    setItem(k, v) {
      guard();
      if (lock && !writer) throw Error('存档仍在检查，请稍后重试');
      const old = raw.getItem(k);
      if (old === v) return;
      migration.ensureCityBackup();
      guard();
      if (raw.getItem(k) !== old) throw Error('存档已在别处更新');
      raw.setItem(k, v)
    }
  });
  // 单机游戏同源只让一个活动页面写入，包括导入、赛道结算和消费。
  // 沿用旧版的锁名，不能与此前只持有共享锁的网页同时写入。
  function enter() {
    if (!lock || held || closed || reason) return;
    const release = new Promise(resolve => {
      leave = resolve
    });
    held = lock.request(lockName, {
      mode: 'exclusive',
      ifAvailable: true
    }, async l => {
      if (!l) {
        resolveWriter(false);
        stop('另一窗口正在使用本机存档。请关闭其他游戏窗口后重新打开，进度会保留。');
        return
      }
      writer = true;
      resolveWriter(true);
      try {
        await release
      } finally {
        writer = false
      }
    }).catch(() => {
      lock = null;
      resolveWriter(true)
    })
  }
  async function exclusive(fn) {
    if (!lock || writer) return fn();
    if (held) {
      leave();
      await held;
      held = null
    }
    try {
      return await lock.request(lockName, {
        ifAvailable: true
      }, l => {
        if (!l) throw Error('请先关闭其他游戏窗口，再确认迁移。');
        return fn()
      })
    } finally {
      enter()
    }
  }
  const recover = () => {
    recovered = migration.recover();
    backupAtOpen = raw.getItem(api.BACKUP)
  };
  try {
    if (lock && raw.getItem(api.JOURNAL) !== null) {
      recovering = true;
      // 页内其他模块暂时只读。完成后必须重新装载，禁止用默认值覆盖恢复结果。
      exclusive(recover).then(() => location.reload(), e => stop(e.message || unavailable))
    } else {
      recover();
      enter();
      if (!lock) resolveWriter(true)
    }
  } catch (e) {
    reason = e.blocked ? e.message : unavailable
  }
  root.addEventListener('storage', e => {
    if (!closed && !recovering && (e.key === api.JOURNAL || e.key === api.BACKUP || e.key === null)) stop(conflict)
  });
  root.addEventListener('pagehide', () => {
    if (held) {
      leave();
      held = null
    }
  });
  // 移动端 WebView 的恢复事件可能没有 persisted。是否丢失写锁以本页实际持有状态为准。
  root.addEventListener('pageshow', () => {
    if (held || closed || reason || recovering) return;
    try {
      guard();
      enter()
    } catch {
      if (!reason) stop(unavailable)
    }
  });

  function flush() {
    guard();
    rideProfile.sync();
    if (rideProfile.blocked || !rideProfile.flush() || rideProfile.dirty) throw Error(rideProfile.issue || '奖励尚未写入，请检查剩余空间。');
    if (!prefsInitial) throw Error('本机设置读取异常，已停止导入和导出。');
    if ((prefsIssue || Object.keys(saveData).some(k => saveData[k] !== prefSeen[k])) && !save()) throw Error(prefsIssue || '无法保存当前设置。');
    return migration.current()
  }
  async function apply(snapshot, expected) {
    guard();
    return exclusive(() => {
      try {
        flush();
        if (!migration.replace(snapshot, expected)) return false;
        // 从提交点到新页启动，所有 pagehide、定时器和旧 UI 操作都无权再次写入。
        closed = true;
        setTimeout(() => location.reload(), 160);
        return true
      } catch (e) {
        if (e.blocked) stop(e.message);
        throw e
      }
    })
  }
  // 试启动只传递三键摘要和构建号，绝不把玩家档案交给 Service Worker 或网络。
  const checkKey = 'ch02ride_update_check_v1';
  async function digest(data) {
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(data)));
    return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('')
  }
  async function prepareUpdate(next) {
    const data = flush(),
      sha = await digest(data);
    guard();
    if (!api.KEYS.every(k => raw.getItem(k) === data[k])) throw Error('存档已变化，请重新检查更新。');
    sessionStorage.setItem(checkKey, JSON.stringify({
      sha,
      build: next.build,
      version: next.version
    }))
  }
  async function confirmUpdate() {
    const update = root.RideUpdate;
    if (!update) return true;
    const trial = update.state.trial || new URL(location.href).searchParams.has('__rider002_try');
    if (!trial) {
      try {
        sessionStorage.removeItem(checkKey)
      } catch {}
      return update.confirm(true)
    }
    let ok = false;
    try {
      const expected = JSON.parse(sessionStorage.getItem(checkKey));
      guard();
      ok = expected.build === meta.build && expected.version === meta.version &&
        !rideProfile.blocked && !prefsIssue && expected.sha === await digest(migration.current())
    } catch {}
    const accepted = await update.confirm(ok);
    if (accepted) try {
      sessionStorage.removeItem(checkKey)
    } catch {}
    return accepted
  }
  root.RideStorage = Object.freeze({
    store,
    migration,
    flush,
    apply,
    prepareUpdate,
    confirmUpdate,
    initialWriter,
    get reason() {
      return reason
    },
    get recovering() {
      return recovering
    },
    get recovered() {
      return recovered
    },
    get closed() {
      return closed
    }
  })
})(window);

;
