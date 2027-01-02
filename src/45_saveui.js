// src/saveui.js
// File access and confirmation only. The migration module owns validation and the three-key transaction.
function makeSavePanel({
  migration,
  meta,
  flush,
  apply,
  onClose
}) {
  const android = meta.platform === 'android',
    apple = !android && (/iPhone|iPad|iPod/.test(navigator.userAgent) ||
      /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const desktop = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const platform = p => p === 'android' ? '安卓安装包' : '网页版';
  const panel = document.createElement('div');
  panel.id = 'savePanel';
  panel.hidden = true;
  // This template is constant. File content, names, version labels and errors are text nodes.
  panel.innerHTML = '<section class="panel" role="dialog" aria-modal="true" aria-labelledby="saveTitle">' +
    '<h2 id="saveTitle" tabindex="-1"></h2>' +
    '<button type="button" class="circle" data-save="back" aria-label="返回"><i aria-hidden="true"><svg><use href="#i-x"/></svg></i></button>' +
    '<div class="saveScroll"><div id="saveNotice" role="status" aria-live="polite" aria-atomic="true"></div><div class="saveBody"></div></div>' +
    '<div class="saveFooter"></div><input id="saveFile" type="file" accept=".json,application/json" hidden></section>';
  document.body.append(panel);
  const find = s => panel.querySelector(s),
    title = find('h2'),
    scroll = find('.saveScroll'),
    body = find('.saveBody'),
    footer = find('.saveFooter'),
    notice = find('#saveNotice'),
    input = find('input'),
    shade = document.getElementById('shade');
  let page = '',
    previous = null,
    pending = null,
    download = null,
    busy = false,
    committed = false;
  const number = n => n.toLocaleString('zh-CN', {
    maximumFractionDigits: 2
  });
  const isOpen = () => !panel.hidden;

  function el(tag, name = '', value) {
    const x = document.createElement(tag);
    if (name) x.className = name;
    if (value !== undefined) x.textContent = value;
    return x
  }

  function button(id, text, primary = false, symbol = '') {
    const b = el('button', 'action' + (primary ? ' main' : ''));
    b.type = 'button';
    b.dataset.save = id;
    if (symbol) {
      const i = el('i'),
        ns = 'http://www.w3.org/2000/svg',
        svg = document.createElementNS(ns, 'svg'),
        use = document.createElementNS(ns, 'use');
      i.setAttribute('aria-hidden', 'true');
      use.setAttribute('href', '#i-' + symbol);
      svg.append(use);
      i.append(svg);
      b.append(i)
    }
    b.append(text);
    return b
  }

  function message(text = '', error = false) {
    notice.classList.toggle('saveError', error);
    notice.textContent = text;
    scroll.scrollTop = 0
  }

  function failure(e) {
    return typeof e?.message === 'string' && /[\u3400-\u9fff]/.test(e.message) ? e.message.slice(0, 220) :
      '暂时无法操作存档，请检查文件、存储权限与剩余空间。'
  }

  function screen(id, label) {
    page = id;
    pending = null;
    download = null;
    input.value = '';
    panel.dataset.page = id;
    title.textContent = label;
    body.replaceChildren();
    footer.replaceChildren();
    message();
    title.focus({
      preventScroll: true
    })
  }

  function close() {
    if (busy || !isOpen()) return;
    panel.hidden = true;
    pending = null;
    download = null;
    input.value = '';
    body.replaceChildren();
    footer.replaceChildren();
    shade?.classList.remove('saveUnderlay');
    previous?.focus({
      preventScroll: true
    });
    previous = null;
    onClose?.()
  }

  function back() {
    if (!isOpen()) return false;
    if (!busy) {
      if (page === 'home') close();
      else home()
    }
    return true
  }

  function open() {
    if (isOpen()) return;
    previous = document.activeElement;
    shade?.classList.add('saveUnderlay');
    panel.hidden = false;
    home()
  }

  function home(text = '', error = false) {
    screen('home', '存档管理');
    let s;
    try {
      s = migration.summary(migration.current())
    } catch (e) {
      message(failure(e), true);
      body.append(el('div', 'saveHint', '未能读取完整存档，已暂停导入和导出。'), button('retry', '重新读取', true, 'retry'));
      return
    }
    const stats = el('div', 'saveStats');
    if (number(s.wallet).length > 9 || number(s.score).length > 9) stats.classList.add('saveLarge');
    for (const [name, value] of [
        ['金币余额', s.wallet],
        ['最高分', s.score],
        ['服装', s.looks],
        ['饰品', s.accessories + (s.city?.decor || 0)]
      ]) {
      const stat = el('div'),
        label = el('span', '', name);
      if (name === '金币余额') label.prepend(el('span', 'gold02', '★'));
      stat.append(label, el('b', '', number(value)));
      stats.append(stat)
    }
    const actions = el('div', 'saveActions');
    actions.append(button('export', '导出存档', android, 'arrow'), button('import', '导入存档', !android, 'arrow'),
      button('info', '查看存档信息', false, 'cup'), button('restore', '恢复迁移前备份', false, 'retry'));
    if (s.empty) body.append(el('div', 'saveHint', '本机尚无存档，以下为初始状态。'));
    const hint = apple && !desktop() ? '请先用 Safari 添加到主屏幕，再从桌面图标打开游戏导入。网页和桌面存档可能分开。' :
      (apple ? '从「文件」中选择游戏导出的 JSON 存档。' : '换设备时，请把导出的 JSON 文件传到新设备再导入。') + '两端不会自动同步。';
    body.append(stats, actions, el('div', 'saveHint', hint));
    message(text, error)
  }

  function details(current, incoming, label) {
    const table = el('table', 'saveTable'),
      top = table.createTHead().insertRow(),
      rows = table.createTBody();

    function cell(value, style = '') {
      const td = el('td', style, value);
      if (value.length > 10 && value.includes(',')) {
        const groups = value.split(',');
        td.replaceChildren(groups[0]);
        for (const group of groups.slice(1)) td.append(',', el('wbr'), group)
      }
      return td
    }
    top.append(el('th', '', '项目'), el('th', '', '当前存档'));
    if (incoming) top.append(el('th', '', label));
    for (const [name, read] of [
        ['金币余额', s => number(s.wallet)],
        ['最高分', s => number(s.score)],
        ['已拥有服装', s => s.looks + ' 套'],
        ['已拥有饰品', s => (s.accessories + (s.city?.decor || 0)) + ' 件'],
        ['累计金币', s => number(s.total)],
        ['最远距离', s => number(s.distance) + ' m'],
        ['挑战最高分', s => number(s.challengeBest)],
        ['赢过小黄', s => number(s.wins) + ' 次'],
        ['路上拾取', s => number(s.picked) + ' 枚'],
        ['空中拾取', s => number(s.airPicked) + ' 枚'],
        ['当前服装', s => s.look],
        ['头饰', s => s.head],
        ['眼镜', s => s.eyewear],
        ['引擎等级', s => s.engine + ' 级'],
        ['底盘等级', s => s.chassis + ' 级'],
        ['氮气等级', s => s.tank + ' 级'],
        ...(current.city || incoming?.city ? [
          ['拥有载具', s => s.city ? s.city.vehicles + ' 辆' : '初始车辆'],
          ['当前座驾', s => s.city ? s.city.ride + ' · ' + s.city.level + ' 级' : '红色小电驴 · 1 级'],
          ['新款饰品', s => (s.city?.decor ?? 0) + ' 件'],
          ['已结识伙伴', s => (s.city?.partners ?? 0) + ' 人'],
          ['当前同乘', s => s.city?.boy ?? '未同乘'],
          ['历史委托', s => number(s.city?.tasks ?? 0) + ' 单'],
          ['齿轮 / 核心', s => number(s.city?.B ?? 0) + ' / ' + number(s.city?.A ?? 0)],
          ['盾 / 磁铁 / 氮气', s => (s.city?.supplies ?? [0, 0, 0]).map(number).join(' / ')],
          ['其他饰品', s => s.city?.other || '未佩戴'],
          ['广 / 太', s => (s.city?.hiro || 0) + ' 命 / ' + (s.city?.futoshi || 0) + ' 命'],
          ['累计邀约', s => number(s.city?.draws ?? 0) + ' 抽'],
          ['伙伴保底', s => (s.city?.count ?? 0) + ' / 60'],
          ['下位伙伴', s => s.city?.guaranteed ? '必得广' : '正常概率']
        ] : []),
        ...(current.cup || incoming?.cup ? [
          ['累计签到', s => (s.cup?.days ?? 0) + ' 天'],
          ['完赛 / 奖金', s => (s.cup?.runs ?? 0) + ' 场 / ' + number(s.cup?.gold ?? 0) + ' 枚']
        ] : []),
        ...(current.festival || incoming?.festival ? [
          ['元旦礼盒', s => s.festival ?? '未开启']
        ] : []),
        ['横屏布局', s => s.landscape ? '已保存' : '默认'],
        ['竖屏布局', s => s.portrait ? '已保存' : '默认']
      ]) {
      const row = rows.insertRow(),
        value = read(current);
      row.append(el('th', '', name), cell(value));
      if (incoming) {
        const next = read(incoming);
        row.append(cell(next, next === value ? '' : 'saveChanged'))
      }
    }
    body.append(table)
  }

  function info() {
    const s = migration.summary(migration.current());
    screen('info', '存档信息');
    body.append(el('div', 'saveHint', platform(meta.platform) + ' · v' + meta.version + ' · 构建 ' + meta.build + (s.empty ? ' · 初始状态' : '')));
    details(s);
    footer.append(button('cancel', '返回', true));
    const v3 = migration.beforeClassic?.();
    if (v3 && !migration.summary(v3).empty) body.append(button('beforeClassic', '查看经典回归前备份', false, 'retry'));
    const original = migration.beforeCity?.();
    if (original && !migration.summary(original).empty) body.append(button('beforeCity', '查看升级前备份', false, 'retry'))
  }

  function preview(snapshot, restore) {
    const expected = migration.current(),
      old = migration.summary(expected),
      next = migration.summary(snapshot),
      source = migration.info(snapshot);
    screen('preview', restore ? '恢复预览' : '导入预览');
    pending = {
      snapshot,
      expected,
      restore
    };
    const note = next.empty ? '这是一份空存档，确认会清空本机进度。' : '确认后会先备份，再替换本机全部存档并重启游戏。';
    body.append(el('div', next.empty ? 'saveError' : 'saveWarning', note + '金币和物品不会合并，两端不会自动同步。'));
    if (source) {
      const time = new Date(source.exportedAt).toLocaleString('zh-CN', {
        hour12: false
      });
      body.append(el('div', 'saveHint', platform(source.platform) + ' · v' + source.version + ' · ' + time + ' 导出'))
    }
    details(old, next, restore === 'classic' ? '经典回归前备份' : restore === 'city' ? '升级前备份' : restore ? '迁移前备份' : '即将导入');
    footer.append(button('cancel', restore ? '取消恢复' : '取消导入'), button('confirm', restore ? '确认恢复' : '确认导入', true))
  }
  async function sync() {
    if (await flush() === false) throw Error('还有进度未保存，请检查剩余空间并重试。')
  }
  async function confirm() {
    const {
      snapshot,
      expected,
      restore
    } = pending;
    await sync();
    if (restore) {
      const latest = restore === 'classic' ? migration.beforeClassic() : restore === 'city' ? migration.beforeCity() : migration.backup();
      if (!latest || Object.keys(snapshot).some(k => latest[k] !== snapshot[k])) throw Error('备份已变更，请重新预览。')
    }
    if (await apply(snapshot, expected) === false) {
      home('两份存档相同，已保留当前进度和原备份。');
      return
    }
    // The caller blocks old runtime writes and reloads after verification.
    committed = true;
    screen('done', restore ? '恢复成功' : '导入成功');
    message('正在重新启动游戏…')
  }

  function native() {
    const files = window.Capacitor?.Plugins?.RideFiles;
    if (!files) throw Error('系统文件接口不可用，请检查安卓安装包版本。');
    return files
  }

  function checkSize(size) {
    if (!Number.isSafeInteger(size) || size <= 0) throw Error('存档文件为空或不可读取，请重新选择。');
    if (size > RideMigration.MAX_BYTES) throw Error('存档超过 1 MiB，请选择游戏导出的 JSON 文件。')
  }
  async function readFile(file) {
    checkSize(file.size);
    const buffer = typeof file.arrayBuffer === 'function' ? await file.arrayBuffer() : await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reader.onabort = () => reject(Error('无法读取存档，请先把文件保存到本机。'));
      reader.readAsArrayBuffer(file)
    });
    if (buffer.byteLength !== file.size) throw Error('文件未读取完整，请重新选择。');
    try {
      return new TextDecoder('utf-8', {
        fatal: true
      }).decode(buffer)
    } catch {
      throw Error('文件编码有误，请选择游戏导出的 UTF-8 存档。')
    }
  }
  async function read(text) {
    if (typeof text !== 'string' || !text.trim()) throw Error('存档文件为空，请重新选择。');
    const snapshot = await migration.parse(text.replace(/^\uFEFF/, ''));
    await sync();
    preview(snapshot, false)
  }

  function choose() {
    if (android) {
      run('请在系统文件中选择存档…', async () => {
        const result = await native().read();
        if (result?.cancelled) {
          home('已取消选择。');
          return
        }
        await read(result?.text)
      })
    } else {
      // iOS requires a direct user gesture. Older pickers do not always fire cancel.
      input.value = '';
      message('请选择游戏导出的 JSON 文件。');
      try {
        input.click()
      } catch {
        home('无法打开文件选择器，请在系统浏览器中重试。', true)
      }
    }
  }

  function importSave() {
    if (!apple || desktop()) {
      choose();
      return
    }
    screen('apple', '请先添加到主屏幕');
    body.append(el('div', 'saveWarning', '网页和桌面应用可能各自保存进度。在这里导入，桌面游戏可能读不到。'),
      el('div', 'saveSteps', '1. 在 Safari 中轻点「分享」，选择「添加到主屏幕」。'),
      el('div', 'saveSteps', '2. 从主屏幕图标启动游戏，打开「设置」里的「存档管理」。'),
      el('div', 'saveSteps', '3. 点「导入存档」，从「文件」中选取 JSON 文件。'),
      button('cancel', '返回', true), button('browser', '仅导入当前网页'))
  }

  function downloadFile({
    name,
    blob
  }) {
    const link = el('a'),
      url = URL.createObjectURL(blob);
    link.href = url;
    link.download = name;
    link.rel = 'noopener';
    link.target = '_blank';
    link.hidden = true;
    panel.append(link);
    try {
      link.click()
    } finally {
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000)
    }
    home('已请求下载，请到「下载」或「文件」中确认已保存。')
  }
  async function exportSave() {
    await sync();
    const {
      name,
      text
    } = await migration.exportFile();
    if (typeof text !== 'string' || !text.trim()) throw Error('未生成有效存档，请重新导出。');
    const blob = new Blob([text], {
      type: 'application/json'
    });
    checkSize(blob.size);
    if (android) {
      const result = await native().write({
        name,
        text
      });
      if (result?.cancelled) {
        home('已取消导出。');
        return
      }
      if (!result?.verified) throw Error('导出文件未能校验，请重新导出。');
      home('存档已导出，文件内容已核对。');
      return
    }
    if (!apple) {
      downloadFile({
        name,
        blob
      });
      return
    }
    // Keep the share sheet behind its own gesture after asynchronous integrity checks.
    screen('download', '保存存档文件');
    download = {
      name,
      blob
    };
    try {
      const file = new File([blob], name, {
        type: blob.type
      });
      if (navigator.share && navigator.canShare?.({
          files: [file]
        })) download.file = file
    } catch {} // Older share implementations may reject file payloads. Keep the download option.
    if (download.file) {
      body.append(el('div', 'saveHint', '打开分享菜单，选择「存储到文件」，再选择保存位置。'), button('share', '打开分享菜单', true))
    }
    body.append(el('div', 'saveHint', name), button('download', '下载 JSON 存档', !download.file))
  }
  async function shareFile() {
    try {
      await navigator.share({
        files: [download.file]
      });
      home('请在「文件」中确认存档已保存。')
    } catch (e) {
      message(e?.name === 'AbortError' ? '已取消分享。' : '无法打开分享菜单，可尝试直接下载。', e?.name !== 'AbortError')
    }
  }
  async function run(label, task) {
    if (busy || !isOpen()) return;
    busy = true;
    panel.setAttribute('aria-busy', 'true');
    message(label);
    try {
      await task()
    } catch (e) {
      home(failure(e), true)
    } finally {
      if (!committed) {
        busy = false;
        panel.removeAttribute('aria-busy')
      }
    }
  }
  input.oncancel = () => {
    if (!busy && isOpen()) message('已取消选择。')
  };
  input.onchange = () => {
    const file = input.files?.[0];
    if (!file || busy || !isOpen() || (page !== 'home' && page !== 'apple')) return;
    run('正在检查存档文件…', async () => read(await readFile(file)))
  };
  panel.onclick = e => {
    const target = e.target.closest('button[data-save]');
    if (!target || busy) return;
    switch (target.dataset.save) {
      case 'back':
      case 'cancel':
        back();
        break;
      case 'retry':
        home();
        break;
      case 'info':
        run('正在读取…', async () => {
          await sync();
          info()
        });
        break;
      case 'beforeClassic':
        run('正在核对经典回归前备份…', async () => {
          await sync();
          const snapshot = migration.beforeClassic();
          if (snapshot && !migration.summary(snapshot).empty) preview(snapshot, 'classic');
          else home('没有可恢复的升级前进度。')
        });
        break;
      case 'beforeCity':
        run('正在核对升级前备份…', async () => {
          await sync();
          const snapshot = migration.beforeCity();
          if (snapshot && !migration.summary(snapshot).empty) preview(snapshot, 'city');
          else home('没有可恢复的升级前进度。')
        });
        break;
      case 'restore':
        run('正在读取备份…', async () => {
          await sync();
          const snapshot = migration.backup();
          if (snapshot) preview(snapshot, true);
          else home('暂无迁移前备份。首次替换存档后可在这里恢复。')
        });
        break;
      case 'export':
        run('正在核对并导出存档…', exportSave);
        break;
      case 'share':
        run('请在分享菜单选择保存位置…', shareFile);
        break;
      case 'download':
        run('正在下载存档…', () => downloadFile(download));
        break;
      case 'import':
        importSave();
        break;
      case 'browser':
        choose();
        break;
      case 'confirm':
        run('正在备份并替换存档，请勿关闭游戏…', confirm);
        break
    }
  };
  panel.onkeydown = e => {
    if (e.key !== 'Tab') return;
    const buttons = panel.querySelectorAll('button'),
      first = buttons[0],
      last = buttons[buttons.length - 1];
    if (e.shiftKey && (e.target === first || e.target === title)) {
      e.preventDefault();
      last.focus()
    } else if (!e.shiftKey && e.target === last) {
      e.preventDefault();
      first.focus()
    }
  };
  // 安卓在系统选择器停留期间可能回收整个游戏进程。导入结果永远重新预览。
  function resumeFile(result) {
    if (!android || !result?.available || !isOpen() || busy || page !== 'home') return false;
    run('正在核对上一次文件操作…', async () => {
      if (result.error) throw Error(result.error);
      if (result.cancelled) {
        home('已取消上一次文件操作。');
        return
      }
      if (result.writing) {
        if (!result.verified) throw Error('上次导出未完成校验，请重新导出。');
        home('存档已导出，文件内容已核对。');
        return
      }
      await read(result.text)
    });
    return true
  }
  return {
    open,
    close,
    back,
    isOpen,
    resumeFile
  }
}

;
