// src/layout.js

// 触屏布局单独存档。以每个按键在安全矩形内可移动的行程为 0~1，原版位置从 CSS 实测。
// 改的是六个真实按钮本身，触控区域、按压动画、图标与可见位置始终一致。
function createTouchLayout(view, sim, steer) {
  const names = {
      left: '左转',
      right: '右转',
      jump: '跳跃',
      boost: '加速',
      brake: '刹车',
      summon: '召唤'
    },
    ids = Object.keys(names);
  const db = 'ch02ride_layout_1',
    play = get('play'),
    touch = get('touch'),
    summon = get('summon');
  // 与设置、车库共用备份及写入校验。只在玩家真正保存布局时落盘。
  const layoutRecord = rideRecord(globalThis.RideStorage?.store || {
      getItem: k => localStorage.getItem(k),
      setItem: (k, v) => localStorage.setItem(k, v)
    }, db,
    o => o.version === 1);
  let layoutSource = null,
    saved = read(),
    draft = {},
    active = false,
    preview = false,
    selected = 'boost',
    drag = null,
    mode = '',
    dirty = false,
    dirtySize = false;
  let frame = null,
    pads = {},
    base = {},
    rect, overlay, probe, halo, flashTimer, resizePending = 0;

  function isObject(o) {
    return o && typeof o === 'object' && !Array.isArray(o)
  }

  function read() {
    try {
      layoutSource = layoutRecord.load();
      if (layoutSource.text !== null) return layoutSource.value
    } catch {
      layoutSource = null
    }
    return {
      version: 1
    }
  }

  function valid(row) {
    const bounded = (x, a, b) => Number.isFinite(x) && x >= a && x <= b;
    return isObject(row) && ids.every(id => {
      const b = row[id];
      return isObject(b) && bounded(b.x, 0, 1) && bounded(b.y, 0, 1) && bounded(b.size, 70, 160) && bounded(b.alpha, 30, 100)
    })
  }

  function prepare() {
    if (probe) return;
    probe = document.createElement('div');
    probe.id = 'padBounds';
    probe.setAttribute('aria-hidden', 'true');
    document.body.appendChild(probe);
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(requestLayout).observe(probe)
  }
  const orientation = () => innerWidth > innerHeight ? 'landscape' : 'portrait';

  function requestLayout() {
    if (!resizePending) resizePending = requestAnimationFrame(() => {
      resizePending = 0;
      release();
      dirtySize = true;
      if (active) {
        refresh();
        render()
      } else apply()
    })
  }

  function bounds() {
    const b = probe.getBoundingClientRect();
    rect = {
      l: b.left,
      t: b.top,
      r: b.right,
      b: b.bottom
    };
  }

  function apply() {
    if (active) return;
    if (!mobileInput() || steer.isTouch() || !valid(saved[orientation()])) {
      play.classList.remove('customPads');
      return
    }
    prepare();
    mode = orientation();
    measure();
    place(saved[mode])
  }

  function measure() {
    bounds();
    const slide = play.classList.contains('swipe'),
      air = touch.classList.contains('inSky');
    play.classList.remove('customPads', 'swipe');
    touch.classList.remove('inSky');
    for (const id of ids) {
      const el = get(id),
        b = el.getBoundingClientRect();
      base[id] = {
        x: b.x + b.width * .5,
        y: b.y + b.height * .5,
        d: b.width || 48,
        alpha: id === 'summon' ? 100 : 94
      }
    }
    play.classList.toggle('swipe', slide);
    touch.classList.toggle('inSky', air)
  }

  function sizeRange(id) {
    const d = base[id].d;
    return {
      min: Math.min(100, Math.max(70, Math.ceil(44 / d))),
      max: Math.min(160, Math.max(100, Math.floor(Math.min(rect.r - rect.l, rect.b - rect.t) * 100 / d)))
    }
  }

  function encode(p) {
    return {
      x: clamp((p.x - p.d / 2 - rect.l) / Math.max(1, rect.r - rect.l - p.d)),
      y: clamp((p.y - p.d / 2 - rect.t) / Math.max(1, rect.b - rect.t - p.d)),
      size: p.size,
      alpha: p.alpha
    }
  }

  function position(id, row) {
    const source = base[id],
      limit = sizeRange(id),
      size = clamp(row?.size ?? 100, limit.min, limit.max),
      d = source.d * size / 100;
    const x = row ? rect.l + d / 2 + row.x * (rect.r - rect.l - d) : source.x;
    const y = row ? rect.t + d / 2 + row.y * (rect.b - rect.t - d) : source.y;
    return {
      id,
      x,
      y,
      d,
      size,
      alpha: row?.alpha ?? source.alpha
    }
  }
  // 按键半径和安全区边界构成有限个候选点。吸附最近的无重叠位置，避免靠边或大小改变时相互盖住。
  function fit(p, others) {
    const r = p.d * .5,
      minX = rect.l + r,
      maxX = rect.r - r,
      minY = rect.t + r,
      maxY = rect.b - r;
    if (maxX < minX || maxY < minY) return null;
    const x0 = clamp(p.x, minX, maxX),
      y0 = clamp(p.y, minY, maxY);

    function free(x, y) {
      for (const q of others) {
        const gap = (p.d + q.d) / 2 + 5;
        if ((x - q.x) ** 2 + (y - q.y) ** 2 < (gap - .04) ** 2) return false
      }
      return true
    }
    if (free(x0, y0)) return {
      ...p,
      x: x0,
      y: y0
    };
    const xs = [x0, minX, maxX],
      ys = [y0, minY, maxY];
    for (const q of others) {
      const gap = (p.d + q.d) / 2 + 5;
      xs.push(q.x - gap, q.x + gap);
      ys.push(q.y - gap, q.y + gap);
      const dist = Math.hypot(x0 - q.x, y0 - q.y);
      if (dist > 0 && dist < gap) {
        xs.push(q.x + (x0 - q.x) * gap / dist);
        ys.push(q.y + (y0 - q.y) * gap / dist)
      }
    }
    let nearest = null,
      cost = Infinity;
    for (const x of xs)
      for (const y of ys) {
        if (x < minX || x > maxX || y < minY || y > maxY) continue;
        const distance = (x - x0) ** 2 + (y - y0) ** 2;
        if (distance < cost && free(x, y)) {
          nearest = {
            ...p,
            x,
            y
          };
          cost = distance
        }
      }
    return nearest
  }

  function paint(p) {
    const el = get(p.id),
      v = el.style;
    v.setProperty('--keyX', p.x - p.d / 2 + 'px');
    v.setProperty('--keyY', p.y - p.d / 2 + 'px');
    v.setProperty('--keyD', p.d + 'px');
    v.setProperty('--keyOpacity', p.alpha / 100);
    if (active && selected === p.id) {
      halo.style.left = p.x + 'px';
      halo.style.top = p.y + 'px';
      halo.style.width = halo.style.height = p.d + 10 + 'px'
    }
  }

  function place(row) {
    const custom = valid(row),
      list = [];
    for (const id of ids) {
      const k = fit(position(id, custom ? row[id] : null), list);
      if (!k) {
        if (custom) {
          place(null);
          return
        }
        play.classList.remove('customPads');
        return
      }
      list.push(k)
    }
    play.classList.add('customPads');
    for (const p of list) {
      pads[p.id] = p;
      paint(p)
    }
  }

  function writeDraft() {
    const row = {
      ...draft[mode]
    };
    for (const id of ids) row[id] = {
      ...row[id],
      ...encode(pads[id])
    };
    draft[mode] = row
  }

  function flash(text) {
    const hint = get('padHint');
    hint.textContent = text;
    hint.hidden = false;
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => hint.hidden = true, 2050)
  }

  function select(id) {
    selected = id;
    const p = pads[id],
      limit = sizeRange(id),
      size = get('padSize');
    get('padKey').textContent = names[id];
    size.min = limit.min;
    size.max = limit.max;
    size.value = p.size;
    get('padAlpha').value = p.alpha;
    for (const k of ids) get(k).classList.toggle('chosenPad', k === id);
    paint(p);
    values()
  }

  function values() {
    for (const id of ['padSize', 'padAlpha']) {
      const slider = get(id);
      get(id + 'Value').textContent = slider.value + '%';
      slider.style.setProperty('--amount', (slider.value - slider.min) * 100 / (slider.max - slider.min || 1) + '%')
    }
  }

  function adjust(e) {
    if (!active || preview) return;
    const p = pads[selected],
      size = +get('padSize').value,
      alpha = +get('padAlpha').value;
    const next = fit({
      ...p,
      size,
      alpha,
      d: base[selected].d * size / 100
    }, Object.values(pads).filter(q => q !== p));
    if (!next) {
      select(selected);
      flash('附近空间不足，先挪开其他按键');
      return
    }
    pads[selected] = next;
    paint(next);
    values();
    writeDraft()
  }

  function prevent(e) {
    if (e.cancelable) e.preventDefault();
    e.stopImmediatePropagation()
  }

  function begin(e) {
    if (!active) return;
    const b = e.target.closest('button');
    prevent(e);
    if (!b || !ids.includes(b.id) || preview || drag || e.button > 0) return;
    select(b.id);
    const p = pads[b.id];
    drag = {
      id: e.pointerId,
      key: b.id,
      dx: e.clientX - p.x,
      dy: e.clientY - p.y
    };
    try {
      b.setPointerCapture(e.pointerId)
    } catch {}
    overlay.classList.add('dragPad')
  }

  function move(e) {
    if (!drag || drag.id !== e.pointerId) return;
    prevent(e);
    const p = pads[drag.key],
      x = e.clientX - drag.dx,
      y = e.clientY - drag.dy;
    if (Math.abs(x - p.x) + Math.abs(y - p.y) < .5) return;
    const next = fit({
      ...p,
      x,
      y
    }, Object.values(pads).filter(q => q !== p));
    if (next) {
      pads[p.id] = next;
      paint(next);
      writeDraft()
    }
  }

  function release(e) {
    if (!drag || e && e.pointerId !== undefined && drag.id !== e.pointerId) return;
    if (e?.type === 'pointerup') move(e);
    const prev = drag;
    drag = null;
    overlay.classList.remove('dragPad');
    const el = get(prev.key);
    if (el.hasPointerCapture?.(prev.id)) el.releasePointerCapture(prev.id)
  }

  function togglePreview(v) {
    release();
    preview = v;
    overlay.classList.toggle('testPads', v);
    play.classList.toggle('padPreview', v);
    get('padHint').hidden = true
  }

  function refresh() {
    release();
    mode = orientation();
    get('padDirection').textContent = mode === 'portrait' ? '竖屏' : '横屏';
    measure();
    place(draft[mode]);
    select(selected)
  }

  function reset() {
    release();
    delete draft[mode];
    refresh();
    flash('已恢复当前方向的默认位置，保存后生效')
  }

  function saveLayout() {
    release();
    try {
      if (!layoutSource || ['portrait', 'landscape'].some(k => saved[k] !== undefined && !valid(saved[k]))) {
        flash('原布局无法读取，已保留原档');
        return
      }
      layoutSource = layoutRecord.write(layoutSource, draft);
      saved = layoutSource.value
    } catch {
      flash('未能保存布局，请确认本机存储可用');
      return
    }
    if (steer.isTouch()) {
      saveData.touchMode = 'buttons';
      if (!save()) {
        saveData.touchMode = 'swipe';
        flash('布局已存，暂时无法启用按键，请检查本机存储');
        return
      }
      document.querySelectorAll('[data-input]').forEach(b => b.classList.toggle('on', b.dataset.input === 'buttons'))
    }
    close()
  }

  function build() {
    prepare();
    overlay = document.createElement('section');
    overlay.id = 'controlEditor';
    overlay.hidden = true;
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-label', '自定义按键布局');
    overlay.setAttribute('aria-modal', 'true');
    overlay.innerHTML = `<div id="padHalo"></div><div id="padPanel">
     <div class="padTitle">${icon('pad')}<strong>自定义按键布局</strong><small id="padDirection"></small><span>拖动按键调整位置</span></div>
     <div class="padActions">
       <button id="padCancel" type="button">取消</button>
       <button id="padReset" type="button">${icon('retry')}恢复默认</button>
       <button id="padView" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12Q12 -2 22 12Q12 26 2 12Z"/><circle cx="12" cy="12" r="3.5"/></svg>预览</button>
       <button id="padSave" type="button"></button>
     </div>
     <div class="padFields">
       <b id="padKey"></b>
       <label>大小<input aria-label="按键大小" id="padSize" type="range" min="70" max="160"><output id="padSizeValue" for="padSize"></output></label>
       <label>透明度<input aria-label="按键透明度" id="padAlpha" type="range" min="30" max="100"><output id="padAlphaValue" for="padAlpha"></output></label>
     </div>
   </div>
   <button id="padEdit" type="button">${icon('pad')}返回编辑</button><div id="padHint" role="status" hidden></div>`;
    document.body.appendChild(overlay);
    imgs(overlay);
    halo = get('padHalo');
    get('padSave').onclick = saveLayout;
    get('padReset').onclick = reset;
    get('padCancel').onclick = close;
    get('padView').onclick = () => togglePreview(true);
    get('padEdit').onclick = () => togglePreview(false);
    // 一次快速拖动后，WebView 有时会吞掉紧接着的合成 click。
    // 工具栏直接确认同一手指在按钮内的抬起，并阻止该次触摸重复合成 click。
    // 鼠标和键盘保留原生按钮行为，滑块继续使用浏览器的 input 事件。
    for (const b of overlay.querySelectorAll('button')) {
      let finger = null;
      b.addEventListener('touchstart', e => {
        if (e.cancelable) e.preventDefault();
        if (active && !drag && e.touches.length === 1) finger = e.changedTouches[0].identifier
      }, {
        passive: false
      });
      b.addEventListener('touchcancel', () => {
        finger = null
      });
      b.addEventListener('touchend', e => {
        if (e.cancelable) e.preventDefault();
        const t = Array.from(e.changedTouches).find(t => t.identifier === finger);
        if (!t) return;
        finger = null;
        if (active && !drag && !e.touches.length && b.contains(document.elementFromPoint(t.clientX, t.clientY))) b.click()
      }, {
        passive: false
      })
    }
    get('padSize').oninput = get('padAlpha').oninput = adjust;
    play.addEventListener('pointerdown', begin, true);
    play.addEventListener('click', e => {
      if (active) prevent(e)
    }, true);
    window.addEventListener('pointermove', move, true);
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur', 'pagehide']) window.addEventListener(type, release, true);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) release()
    })
  }

  function open() {
    if (active || !mobileInput() || !['menu', 'pause'].includes(sim.s.mode)) return;
    if (!overlay) build();
    const s = sim.s;
    saved = read();
    draft = {
      ...saved
    };
    active = true;
    dirty = true;
    frame = {
      menu: s.mode === 'menu',
      hide: play.classList.contains('hidden'),
      air: touch.classList.contains('inSky'),
      boost: get('boost').classList.contains('ready'),
      jumpText: get('jumpLabel').textContent,
      boostText: get('boostLabel').textContent,
      summon: summon.classList.contains('hidden'),
      focus: document.activeElement
    };
    document.body.classList.add('arrangingPads');
    get('landing').inert = get('shade').inert = true;
    play.classList.remove('hidden', 'swipe');
    play.classList.add('arrange');
    play.classList.toggle('fromLanding', frame.menu);
    touch.classList.remove('inSky');
    touch.setAttribute('aria-hidden', 'false');
    summon.classList.remove('hidden');
    get('boost').classList.add('ready');
    get('jumpLabel').textContent = '跳跃';
    get('boostLabel').textContent = '加速';
    overlay.hidden = false;
    get('padSave').textContent = steer.isTouch() ? '保存并启用按键' : '保存布局';
    selected = 'boost';
    togglePreview(false);
    refresh();
    render();
    get('padCancel').focus({
      preventScroll: true
    })
  }

  function render() {
    if (!active || (!dirty && !dirtySize)) return;
    dirty = false;
    dirtySize = false;
    const s = sim.s;
    // 主菜单用当前人物、车辆、场景切到骑行镜头。暂停入口沿用本局镜头和位置，全程不推进模拟。
    view.frame(frame.menu ? {
      ...s,
      mode: 'ride',
      menu: 0
    } : s);
    view.draw()
  }

  function close() {
    if (!active) return;
    release();
    clearTimeout(flashTimer);
    active = false;
    overlay.hidden = true;
    document.body.classList.remove('arrangingPads');
    get('landing').inert = get('shade').inert = false;
    play.classList.remove('arrange', 'padPreview', 'fromLanding');
    play.classList.toggle('hidden', frame.hide);
    touch.classList.toggle('inSky', frame.air);
    summon.classList.toggle('hidden', frame.summon);
    get('boost').classList.toggle('ready', frame.boost);
    get('jumpLabel').textContent = frame.jumpText;
    get('boostLabel').textContent = frame.boostText;
    for (const id of ids) get(id).classList.remove('chosenPad');
    steer.configure();
    apply();
    if (frame.focus?.isConnected) frame.focus.focus({
      preventScroll: true
    });
    frame = null
  }

  function back() {
    if (preview) togglePreview(false);
    else close()
  }
  window.addEventListener('resize', requestLayout);
  window.visualViewport?.addEventListener('resize', requestLayout);
  apply();
  return {
    get active() {
      return active
    },
    apply,
    open,
    render,
    back
  }
}

;
