// src/city_ui.js
function makeBoutique(view, sim, sound) {
  const P = rideProfile,
    book = BoutiqueBook,
    shop = get('garage'),
    desk = get('bkDesk'),
    list = get('goods');
  const modal = get('bkModal'),
    letter = get('bkLetter'),
    card = get('bkCard'),
    stage = makeBoutiqueStage(get('shopRender'));
  const mark = shopMark,
    art = ridePartIcon,
    coin = art('coin'),
    reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const filters = {
    all: '全部',
    owned: '已拥有',
    locked: '未拥有'
  };
  const tabIds = {
    look: 'looks',
    vehicle: 'bikes',
    decor: 'accessories',
    boy: 'companions',
    stock: 'supplies'
  };
  let opened = false,
    page = '',
    tab = '',
    id = '',
    vehicle = '',
    filter = 'all',
    variant, preview = true,
    rev = 0,
    d, kit, row, rows = [],
    focus, origin = '';
  let act = null,
    offer = false,
    draw = null,
    busy = false,
    lastPay = -1e4,
    lastTarget = '',
    backFocus, music = false,
    timer = 0,
    historyOffset = 0;
  const current = () => page === 'invite',
    sub = () => tab === 'upgrade' || tab === 'tune';
  const money = n => Number(n).toLocaleString('en-US');
  const photo = k => `<img alt="" draggable="false" data-face="${k}">`;

  function faces(root) {
    for (const p of root.querySelectorAll('img[data-face]')) p.src = citySheets[p.dataset.face]
  }

  function html(k, v = '', hide = true) {
    const el = get(k);
    if (el.innerHTML !== v) el.innerHTML = v;
    if (hide) el.hidden = !v;
    return el
  }

  function btn(k, label, css = '', disabled = false) {
    return `<button id="${k}" class="${css}"${disabled?' disabled':''}>${label}</button>`
  }

  function main(label, off = false) {
    return btn('getPart', label, 'bkPrimary', off)
  }

  function tip(message = '', error = false) {
    clearTimeout(timer);
    const t = get('billMsg');
    t.hidden = !message;
    t.textContent = message;
    t.classList.toggle('isError', error);
    if (message) timer = setTimeout(() => {
      t.hidden = true;
      t.textContent = ''
    }, error ? 4400 : 2500)
  }

  function refresh() {
    P.sync();
    rev = P.state.revision;
    d = fcProfile(P.state);
    kit = P.loadout();
    const value = money(P.state.wallet);
    get('shopMoney').textContent = value;
    shop.classList.toggle('bkRich', value.length > 8);
    get('bkBalance').title = value + ' 金币';
    if (get('wallet')) get('wallet').textContent = money(P.state.wallet)
  }

  function applyKit() {
    sim.s.kit = P.loadout();
    view.equip(sim.s.kit)
  }

  function radio(on) {
    if (on) {
      sound.score?.preview(variant);
      music = true
    } else if (music) {
      music = false;
      sound.score?.preview(null);
      sound.tick(sim.s)
    }
  }

  function open(name = 'store', kind = 'look', target = '') {
    if (sim.s.mode !== 'menu' || opened) return;
    opened = true;
    origin = name;
    focus = document.activeElement;
    sound.unlock();
    sim.clearInput();
    get('landing').inert = true;
    show('landing', false);
    show('play', false);
    shop.hidden = false;
    shop.classList.remove('hidden');
    visit(name, kind, target);
    get('pitBack').focus({
      preventScroll: true
    })
  }

  function close() {
    if (!opened) return;
    dismiss();
    endAct();
    radio(false);
    tip();
    offer = false;
    if (P.dirty) P.flush();
    stage.detach();
    opened = false;
    shop.hidden = true;
    shop.classList.add('hidden');
    get('landing').inert = false;
    show('landing', true);
    refresh();
    applyKit();
    (focus?.isConnected && focus !== document.body && focus.offsetWidth ? focus : get(origin) || get('store'))?.focus({
      preventScroll: true
    });
    window.dispatchEvent(new Event('sky-resume'));
    queueMicrotask(() => window.game?.hud?.platform?.menu?.())
  }

  function back() {
    if (!opened) return false;
    if (draw) finishDraw();
    else if (!modal.hidden) dismiss();
    else if (act) endAct();
    else if (offer) {
      offer = false;
      details();
      previewStage(false)
    } else if (sub()) visit('bag', 'vehicle', vehicle);
    else close();
    return true
  }

  function visit(target, kind, key = '', which = 'all') {
    tip();
    endAct();
    dismiss();
    radio(false);
    refresh();
    page = target;
    tab = current() ? 'boy' : kind;
    filter = which;
    offer = false;
    if (sub()) {
      vehicle = fcVehicles.some(x => x.id === key && d.got[key]) ? key : kit.vehicle;
      key = tab === 'upgrade' ? vehicle : 'engine'
    }
    Object.assign(shop.dataset, {
      page,
      tab
    });
    get('bkTitle').textContent = current() ? '伙伴邀约' : page === 'store' ? '商城' : '个人仓库';
    html('bkSwitch', page === 'bag' ? mark('store') + '商城' : mark('stock') + '仓库');
    const cats = page === 'store' ? ['look', 'vehicle', 'decor'] : ['look', 'vehicle', 'decor', 'boy', 'stock'];
    html('bkTabs', current() ? `<strong>${mark('invite')} 伙伴档案</strong>` + btn('bkOdds', '概率详情') + btn('bkHistory', '邀约记录') :
      sub() ? btn('bkUp', mark('left') + '我的载具') + `<strong>${book.tabs[tab]}</strong>` + btn(tab === 'tune' ? 'bkUpgrade' : 'bkTune', tab === 'tune' ? '升级' : '改装') :
      cats.map(t => `<button id="${tabIds[t]}" data-tab="${t}" aria-pressed="${tab===t}">${mark(t==='look'?'original':t)}<span>${book.tabs[t]}</span></button>`).join(''));
    html('bkFilter', page === 'store' ? Object.entries(filters).map(([k, v]) => `<button data-filter="${k}" aria-pressed="${filter===k}">${v}</button>`).join('') :
      tab === 'tune' ? `<b>${fcVehicles.find(v=>v.id===vehicle).name}</b><span>音响与车漆仅限小电驴</span>` : '');
    list.scrollTop = 0;
    choose(key, true, true);
    if (P.issue) tip(P.issue, true)
  }

  function choose(target = '', reset = true, rebuild = false) {
    endAct();
    offer = false;
    tip();
    if (rebuild) {
      const all = book.entries(tab, P, d, tab === 'tune' ? {
        ...kit,
        vehicle
      } : kit);
      rows = all.filter(r => page === 'store' ? filter === 'all' || (filter === 'owned') === r.owned : current() || tab === 'tune' || r.owned);
      if (page === 'store') get('bkFilter').insertAdjacentHTML('beforeend', `<span class="bkCount">${rows.length} / ${all.length}</span>`)
    }
    row = rows.find(r => r.id === target) || (!current() && rows.find(r => r.active)) || rows[0];
    id = row?.id || '';
    variant = id === 'color' ? kit.paint : id === 'sound' ? kit.station : null;
    preview = true;
    radio(id === 'sound');
    drawList(rebuild);
    details();
    previewStage(reset);
    revealSelection()
  }

  function price(r) {
    return r.locked ? (r.id === 'suit' ? '首金解锁' : '元旦活动') : r.owned ? '已拥有' : `${coin}${r.price}`
  }

  function badge(r) {
    if (tab === 'stock') return r.active ? '已携带' : `×${money(r.qty)}`;
    if (tab === 'boy') return r.active ? '同行中' : `${r.rank} 命`;
    if (tab === 'tune' && r.item.kind === 'part') return r.active ? '已满级' : `Lv.${r.item.lv}`;
    if (tab === 'tune') return r.owned ? r.active ? '开启中' : '已关闭' : price(r);
    return r.active ? '使用中' : page === 'bag' ? r.level ? `Lv.${r.level}` : r.type : price(r)
  }

  function drawList(rebuild) {
    if (current()) {
      inviteList();
      return
    }
    if (tab === 'upgrade') {
      list.innerHTML = upgrade();
      return
    }
    if (!rows.length) {
      const label = page === 'store' ? (filter === 'owned' ? '还没有这类收藏' : '这类商品已全部拥有') : tab === 'boy' ? '还没有本期伙伴' : tab === 'stock' ? '暂时没有材料或补给' : '这一栏还没有收藏';
      list.innerHTML = `<div class="bkEmpty">${mark(tab==='boy'?'invite':'stock')}<b>${label}</b></div>`;
      return
    }
    if (rebuild) {
      list.innerHTML = rows.map(r => `<button class="bkGood" data-goods="${r.id}" aria-pressed="${r.id===id}" style="--item:${r.color}">
       <span class="bkEmblem">${tab==='stock'?art(r.id):tab==='boy'?photo(r.id):mark(r.icon)}</span>
       <span class="bkWords"><b>${r.name}</b><small class="${r.active?'isActive':!r.owned&&!r.locked?'hasCost':''}">${badge(r)}</small></span></button>`).join('');
      faces(list)
    } else
      for (const b of list.children) b.setAttribute('aria-pressed', String(id === b.dataset.goods));
  }

  function revealSelection() {
    const selected = list.querySelector('[aria-pressed="true"]');
    if (selected) {
      const top = selected.offsetTop,
        bottom = top + selected.offsetHeight;
      if (top < list.scrollTop) list.scrollTop = top;
      else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight + 2
    }
  }

  function kitVehicle(k, v) {
    k.vehicle = v;
    k.level = fcLevel(d, v);
    k.performance = fcPerformance(v, k.level)
  }

  function previewStage(turn) {
    const k = P.loadout();
    let kind = 'standing',
      label = '',
      poster = false,
      stock = '';
    html('bkSelector');
    html('bkCharacter');
    if (current()) {
      poster = id === 'hiro' || id === 'futoshi';
      kind = poster ? 'none' : 'pal';
      const image = get('bkHiroArt');
      image.src = id === 'hiro' ? citySheets.invite : citySheets.futoshi;
      image.alt = id === 'hiro' ? '广向你递出邀约信' : '太在夕阳草坡分享便当';
      get('bkPoster').classList.toggle('picnic', id === 'futoshi');
      html('bkCharacter', `<div><strong>${row.name}</strong><b>${id==='hiro'?'本期 UP':'常驻伙伴'}</b></div><span>${row.line}</span>`);
      faces(html('bkSelector', fcBanner.map(r => `<button data-hero="${r.id}" aria-pressed="${id===r.id}">${photo(r.id)}<span>${r.name}${r.id==='hiro'?' · UP':''}</span></button>`).join('')))
    } else if (tab === 'stock') {
      kind = 'none';
      stock = row ? `${art(id)}<b>${row.name}</b><span>持有 ${money(row.qty)}</span>` : mark('stock')
    } else if (tab === 'boy') {
      if (!row) {
        kind = 'none';
        stock = art('S')
      } else {
        kind = 'pal';
        label = row.active ? '正在同行' : `${row.rank} 命 · ${row.name}`
      }
    } else if (tab === 'look') {
      if (row && preview) k.look = id;
      label = k.look === kit.look ? '当前穿搭' : '试穿中'
    } else if (tab === 'decor') {
      const active = row?.active;
      if (row && preview) {
        k.gear[row.slot] = row.native ? '' : id;
        k.accessories[row.slot] = row.native ? id : null;
        if (id === 'whiteCap' && !P.compatible(id, k.look)) k.look = 'original'
      } else if (active) {
        k.gear[row.slot] = '';
        k.accessories[row.slot] = null
      }
      label = preview && row && !active ? '试戴中' : active && !preview ? '试摘中' : '当前穿搭'
    } else if (tab === 'vehicle' || sub()) {
      kind = 'motor';
      const v = sub() ? vehicle : preview && row ? id : kit.vehicle;
      kitVehicle(k, v);
      if (tab === 'tune') {
        if (row.item.kind === 'part') k[id] = Math.min(row.item.prices.length, row.item.lv + 1);
        else if (id === 'color') {
          k.paint = variant;
          k.color = !row.owned || kit.color || variant !== kit.paint
        } else if (!row.owned || id === 'sound' && variant !== kit.station) k[id] = true;
        label = '改装预览'
      } else label = v === kit.vehicle ? '当前座驾' : '载具预览'
    }
    get('bkPoster').hidden = !poster;
    html('bkStockArt', stock);
    html('tryTag', label ? `${mark('rotate')} ${label}` : '');
    html('tryAccessory', !row || offer || !['decor', 'look', 'vehicle'].includes(tab) || row.active && tab !== 'decor' ? '' : preview ? (row.active ? '试摘' : '对比当前') : ({
      look: '试穿',
      decor: '试戴',
      vehicle: '试驾'
    })[tab]);
    get('bkReplay').hidden = !(row?.owned && row.id !== 'base' && tab === 'vehicle' && preview && !offer);
    stage.select(kind, row, k, turn)
  }

  function setVariant(v) {
    if (!Object.prototype.hasOwnProperty.call(book.variants[id] || {}, v) || !row || variant === v) return;
    variant = v;
    radio(id === 'sound');
    details();
    previewStage(false)
  }

  const value = n => (Math.round(n * 1000) / 10).toFixed(1).replace('.0', '');

  function perf(r, full = false) {
    const l = r.level,
      levels = full ? [1, l, l === 30 ? null : l + 1, 30] : [l, l === 30 ? null : l + 1];
    const series = levels.map(lv => lv === null ? null : fcPerformance(r.id, lv));
    const table = Object.entries(book.stats).map(([k, n]) => `<div><b>${n}</b>${series.map(p=>`<span>${p?value(p[k]):'—'}</span>`).join('')}</div>`).join('');
    const head = (full ? ['基础', '当前', '下级', '满级'] : ['当前', '下级']).map((txt, i) => `<span>${txt}${levels[i]===null?'':' '+levels[i]}</span>`).join('');
    return `<div class="bkTable"><div><b>性能</b>${head}</div>${table}</div>`
  }

  function vehicleInfo() {
    popup(row.name, `<div class="bkDescription"><strong>${row.type} · Lv.${row.level} / 30</strong><b>${row.price?`${coin}${row.price}`:'初始载具'}</b></div>
     <p>${row.desc}</p>${perf(row,true)}<p>当前等级无改装起步满油门 ${Math.round(120*fcPerformance(row.id,row.level).speed)} km/h。以 1 级红色小电驴的各项性能为 100，另计改装件和伙伴的加成。所有载具共用升级材料，等级分别保存。</p>`)
  }

  function upgrade() {
    const lv = row.level,
      cap = lv === 30;
    return `<div class="bkUpgradePanel"><div class="bkLv"><span>${row.name}</span><b>Lv.${lv}${cap?' · 满级':` <em>→</em> ${lv+1}`}</b></div>
    <div class="bkProgress"><span style="width:${lv/30*100}%"></span></div>
    ${perf(row)}
    </div>`
  }

  function tuneNote() {
    const i = row.item,
      lv = i.lv,
      up = min(i.prices.length, lv + 1);
    if (id === 'engine') return `引擎响应更快，基础冲刺时速 ${120+lv*4}${up!==lv?' → '+(120+up*4):''} km/h。`;
    if (id === 'chassis') return `缩短碰撞后的动力恢复时间，当前 ${lv} / ${i.prices.length} 级。`;
    if (id === 'tank') return `氮气持续 ${(2+lv*.4).toFixed(1)}${up!==lv?' → '+(2+up*.4).toFixed(1):''} 秒。满槽后长按加速喷射。`;
    if (id === 'sound') return get('bgm')?.src ? '本地音乐播放中，恢复内置配乐后可试听。' : variant === 'dj' ? '鬼火 DJ 在冲刺时响起。点选其他电台可试听。' : '日常骑行播放，遇险和飞行时切换配乐。';
    return row.desc
  }

  function levelPrice() {
    const r = row,
      i = r.item;
    if (r.price !== undefined) return buyLabel(i.kind === 'part' ? '升级' : '安装');
    if (i.kind === 'part') return main('已满级', true);
    if (variant && variant !== (id === 'color' ? kit.paint : kit.station)) return main(id === 'color' ? '应用车漆' : '切换电台');
    return main(r.active ? '关闭' : '开启')
  }

  function buyLabel(label = '购买') {
    const need = row.price - P.state.wallet;
    return main(need > 0 ? `还差 ${coin}${money(need)}` : `${label} ${coin}${row.price}`, need > 0)
  }

  function skills(r) {
    return `<div class="bkSkills">${partnerSkills(r.id).map((sk,i)=>`<section class="${i<r.rank?'isMet':''}"><b>${i+1}</b>
     <div><strong>${sk.name}</strong><small>${i<r.rank?'已解锁':i+1+' 命解锁'}</small><p>${sk.desc}</p></div></section>`).join('')}</div>`
  }

  function rank(r) {
    return r.rank ? `${r.rank} 命${r.rank===5?' · 满命':''}` : '尚未结识'
  }

  function details() {
    if (current()) {
      drawButtons();
      return
    }
    const r = row;
    let title = '',
      desc = '',
      actions = '',
      variantButtons = '';
    if (!r) {
      desc = page === 'store' ? '切换筛选，看看其它款式。' : tab === 'boy' ? '在伙伴邀约中结识广和太。' : tab === 'stock' ? '参与挑战可获得升级材料，邀约还能获得补给。' : '去商城挑一件喜欢的吧。';
      actions = page === 'store' ? btn('bkAll', '查看全部', 'bkPrimary') : tab === 'boy' || tab === 'stock' ? btn('bkMeet', '伙伴邀约', 'bkPrimary') : btn('bkBrowse', '前往商城', 'bkPrimary')
    } else {
      title = `<strong>${r.name}</strong><small>${r.type}</small>`;
      desc = r.desc;
      if (tab === 'upgrade') {
        const cost = fcCost(r.level),
          short = ['A', 'B'].some(g => d.parts[g] < cost[g]);
        title = r.level === 30 ? '' : `<div class="bkParts"><b>持有 / 消耗</b>${['B','A'].map(g=>`<span class="${d.parts[g]<cost[g]?'isShort':''}">${art(g)}${money(d.parts[g])} / ${cost[g]}</span>`).join('')}</div>`;
        desc = r.level === 30 ? '本车已升至 30 级。' : short ? '材料不足，可通过挑战结算或伙伴邀约获得。' : '';
        actions = btn('bkInfo', '性能详情') + main(r.level === 30 ? '已满级' : short ? '材料不足' : '升级', short || r.level === 30)
      } else if (tab === 'tune') {
        desc = tuneNote();
        actions = levelPrice();
        if (book.variants[id]) variantButtons = Object.entries(book.variants[id]).map(([v, [label, c]]) => `<button data-choice="${v}" aria-pressed="${variant===v}">${c?`<em style="background:${c}"></em>`:''}${label}</button>`).join('')
      } else if (tab === 'stock') {
        desc += r.material ? '' : ' 普通或挑战开局生效，每次带一件。';
        actions = main(r.material ? '前往升级' : r.active ? '取消携带' : '下局携带')
      } else if (tab === 'boy') {
        title = `<strong>${r.name}</strong><small>${rank(r)}</small>`;
        actions = btn('bkMeet', '去邀约') + btn('bkSkills', '技能') + main(r.active ? '取消同行' : '一起出发')
      } else {
        if (tab === 'vehicle') {
          title = `<strong>${r.name}</strong><small>${r.type} · Lv.${r.level}/30</small>` + btn('bkInfo', '性能 ' + mark('details'));
          if (page === 'bag') actions = btn('bkTune', '改装') + btn('bkUpgrade', '升级')
        }
        const originalPrice = r.native ? r.item.prices[0] : r.price;
        if (page === 'store' && r.owned && originalPrice) title += `<small class="bkOldPrice">${coin}${originalPrice}</small>`;
        if (r.id === 'kimono' && r.owned) desc = '元旦活动已领取。朱鹤盘发搭配水引腰带，穿上后收起军帽。';
        if (id === 'whiteCap' && !P.compatible(id, kit.look)) {
          desc = '和服盘发时自动收起军帽，试戴以红制服展示。'
        }
        if (offer) {
          actions = btn('bkLater', '暂不使用') + btn('bkWear', tab === 'vehicle' ? '立即使用' : tab === 'look' ? '立即穿戴' : '立即佩戴', 'bkPrimary')
        } else if (r.locked) actions = main(id === 'suit' ? '首金成就解锁' : '元旦活动领取', true);
        else if (!r.owned) actions = buyLabel();
        else if (page === 'store' && tab === 'vehicle') actions = btn('bkOwned', '管理车辆') + main(r.active ? '使用中' : '立即使用', r.active);
        else if (tab === 'decor') actions = main(r.active ? '摘下' : '佩戴');
        else actions += main(r.active ? '使用中' : tab === 'vehicle' ? '使用' : '穿戴', r.active)
      }
    }
    html('bkName', title);
    html('itemNote', desc || '');
    html('variants', variantButtons);
    html('bkActions', actions);
    if (P.blocked || P.dirty)
      for (const el of shop.querySelectorAll('#getPart,#bkWear')) el.disabled = true
  }
  // 每笔交易只从当前页的版本号出发。先提交整份账本，再做动画；跳过不触发第二次交易。
  function transact(key, fn, done) {
    const now = performance.now();
    if (!opened || busy || !modal.hidden || !key.startsWith('upgrade/') && key === lastTarget && now - lastPay < 360) return;
    busy = true;
    try {
      const res = fn(rev);
      lastPay = now;
      lastTarget = key;
      if (!res?.ok) {
        const note = res?.msg || P.issue || '存档已更新，请重新确认';
        visit(page, tab, sub() ? vehicle : id, filter);
        tip(note, true);
        return
      }
      done(res.result)
    } finally {
      busy = false
    }
  }

  function commit(justWear = false) {
    if (!row) return;
    const r = row,
      action = tab === 'stock' ? 'pack' : tab === 'boy' ? 'invite' : tab === 'upgrade' ? 'upgrade' : tab === 'vehicle' ? 'car' : 'decor';
    if (r.material) {
      visit('bag', 'upgrade', kit.vehicle);
      return
    }
    const buy = !r.owned && tab !== 'tune',
      up = tab === 'upgrade',
      oldLv = r.level;
    if (justWear && (buy || r.active || !offer)) return;
    transact(`${tab}/${id}`, stamp => {
      if (!r.native) return P.city(buy ? 'buy' : action, r.id, stamp);
      const selected = variant && (r.price !== undefined || variant !== (id === 'color' ? kit.paint : kit.station)) ? variant : undefined;
      const how = tab === 'tune' ? selected : buy ? 'store' : r.slot && r.active ? 'remove' : undefined;
      return {
        ok: P.use(id, r.price, how, stamp)
      }
    }, () => {
      const next = buy && filter === 'locked' ? 'all' : filter;
      refresh();
      if (!buy) applyKit();
      if (filter !== next) {
        filter = next;
        for (const b of get('bkFilter').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.filter === next))
      }
      get('bkFilter').querySelector('.bkCount')?.remove();
      choose(id, buy, true);
      if (buy) {
        offer = true;
        details();
        get('tryAccessory').hidden = true;
        get('bkReplay').hidden = true;
        startAct('buy');
        lastTarget = 'purchase/' + id
      } else if (up) {
        sound.play('bought')
      } else {
        sound.play(tab === 'boy' && row.active ? 'onBoard' : 'bought');
        const message = tab === 'tune' ? row.item.kind === 'part' ? `已升至 ${row.item.lv} 级` : row.active ? '改装已启用' : '已关闭' : tab === 'stock' ? row.active ? '下局将携带' + r.name : '已取消携带' : tab === 'boy' ? row.active ? `${r.name}将与你同行` : '已取消同行' : tab === 'decor' && !row.active ? '已摘下' : id === 'whiteCap' && kit.look === 'kimono' ? '军帽已装备，切换服装后显示' : '已使用' + r.name;
        tip(message)
      }
    })
  }

  function startAct(kind, lv = 0) {
    endAct();
    const up = kind === 'upgrade',
      car = tab === 'vehicle',
      motion = !up && !reduced.matches;
    const title = up ? '强化成功' : car ? row.entrance : '已加入仓库';
    const span = up ? 860 : car ? 1800 : 1050;
    act = {
      start: performance.now(),
      ms: reduced.matches ? 480 : span,
      motion
    };
    get('bkReplay').hidden = true;
    get('bkSkip').hidden = false;
    html('bkCallout', `<span>${mark('sparkle')}${title}</span><strong>${row.name}${up?' · Lv.'+lv+' → '+row.level:''}</strong>`);
    shop.dataset.fx = up ? 'power' : 'gift';
    if (kind !== 'replay') sound.play(up ? 'powerCell' : 'bought', 1);
    if (car) sound.play('goRace');
    stage.entry(motion ? 0 : 1, motion)
  }

  function endAct() {
    if (!act) return;
    act = null;
    delete shop.dataset.fx;
    html('bkCallout');
    get('bkSkip').hidden = true;
    get('bkReplay').hidden = !(row?.owned && tab === 'vehicle' && row.id !== 'base' && !offer && preview);
    stage.entry(1, false)
  }

  function inviteList() {
    list.innerHTML = `<article class="bkBio"><div><strong>${row.name}</strong><span>${row.type}</span>
    <b>${rank(row)}</b></div><div class="bkStars" aria-label="当前 ${row.rank} 命">${Array.from({length:5},(_,i)=>`<span class="${i<row.rank?'isLit':''}">★</span>`).join('')}</div>
    </article>${skills(row)}`;
    list.scrollTop = 0
  }

  function drawButtons() {
    html('bkName', `<strong>至多 <b>${FC_ODDS.hard-d.count}</b> 抽必获伙伴</strong><small>${d.guaranteed?'下一位伙伴必为广':'下次伙伴 70% 为广'}</small>`);
    html('itemNote');
    html('variants');
    const roll = (n, k, title) => btn(k, `<span>${title}</span><span>${coin}${FC_ODDS.cost*n}</span>`, (n === 10 ? 'bkPrimary ' : '') + (FC_ODDS.cost * n > P.state.wallet ? 'bkLow' : ''), P.blocked || P.dirty);
    html('bkActions', roll(1, 'bkOnce', '单次邀约') + roll(10, 'bkTen', '十次邀约'))
  }

  function popup(title, content, actions = '') {
    if (modal.hidden) backFocus = document.activeElement;
    modal.hidden = false;
    desk.inert = true;
    letter.hidden = true;
    card.hidden = false;
    get('bkModTitle').textContent = title;
    const body = html('bkText', content);
    faces(body);
    body.scrollTop = 0;
    html('bkDecision', actions + btn('bkOk', '确定', 'bkPrimary'));
    get('bkOk').focus({
      preventScroll: true
    })
  }

  function dismiss() {
    if (modal.hidden) return;
    modal.hidden = true;
    desk.inert = false;
    letter.hidden = true;
    card.hidden = false;
    draw = null;
    delete modal.dataset.grade;
    delete modal.dataset.kind;
    if (backFocus?.isConnected) backFocus.focus({
      preventScroll: true
    })
  }

  function odds() {
    popup('邀约规则', `<div class="bkOdds">${['S','A','B'].map((g,i)=>`<div data-grade="${g}">${art(g)}<b>${['S 级伙伴','A 级核心','B 级齿轮'][i]}</b><strong>${[FC_ODDS.partner,FC_ODDS.A,FC_ODDS.B][i]*100}%</strong></div>`).join('')}</div>
    <p>每次邀约消耗 ${FC_ODDS.cost} 金币。获得 S 级时，广占 70%，太占 30%。未计保底时，每抽获得广的概率为 7%，太为 3%。</p>
    <p>单次和十次邀约共用保底，十连按顺序逐抽计算。连续 59 抽未遇伙伴，第 60 抽必出伙伴。抽到太后，下一位伙伴必为广，获得广后恢复基础概率。</p>
    <p>首次相遇解锁一命，此后同名伙伴每次提升一命。五命后再次相遇，每次补偿 ${FC_ODDS.duplicate} 金币。</p>
    <p>获得核心或齿轮时，另送一件随车补给。护盾、磁铁和氮气瓶机会均等，可在个人仓库选择携带。</p>`)
  }
  // 只解读账本已记录的奖励，旧版无品级的记录保留原文含义，禁止按新版推断补发。
  function loot(a) {
    const pal = fcBoys.find(b => b.id === a.id),
      g = pal ? 'S' : a.grade || '';
    const note = pal ? a.refund ? `满命补偿 +${a.refund} 金币` : a.rank ? a.rank > 1 ? `解锁 ${a.rank} 命` : '新伙伴 · 一命' : a.duplicate ? '曾经相遇' : '新伙伴' :
      g ? `+ ${book.stock[a.id][0]}` : '随车补给';
    return {
      name: pal?.name || book.stock[g || a.id][0],
      note,
      g,
      hard: a.hard ? '保底' : '',
      icon: pal ? photo(a.id) : art(g || a.id)
    }
  }

  function history(offset = 0) {
    historyOffset = max(0, offset);
    const logs = fcHistory(d, historyOffset, 31),
      more = logs.length > 30;
    const body = logs.length ? logs.slice(0, 30).map(a => {
      const l = loot(a);
      return `<div class="bkRecord" data-grade="${l.g}"><small>#${a.n}</small><b>${l.g}</b><strong>${l.name}</strong><span>${l.hard?l.hard+' · ':''}${l.note}</span></div>`
    }).join('') : '<p>还没有邀约记录。</p>';
    popup(`邀约记录 · 累计 ${money(d.draws)} 次`, body, (offset || more) ? btn('bkPrev', '上一页', '', !offset) + btn('bkNext', '下一页', '', !more) : '')
  }
  // 基础演出接口仅消费一次交易的回执；切后台、跳过和返回均不重新抽取。
  function presentDraw(receipt, done) {
    const grades = receipt.map(r => r.grade),
      g = grades.includes('S') ? 'S' : grades.includes('A') ? 'A' : 'B';
    draw = {
      receipt,
      done,
      start: performance.now(),
      ms: g === 'S' ? 1720 : 1150
    };
    if (reduced.matches) {
      finishDraw();
      return
    }
    backFocus = document.activeElement;
    desk.inert = true;
    modal.hidden = false;
    modal.dataset.grade = g;
    letter.hidden = false;
    card.hidden = true;
    get('bkSkipDraw').focus({
      preventScroll: true
    });
    sound.play(g === 'S' ? 'nyOpen' : 'powerCell', g === 'A' ? 2 : 1)
  }

  function finishDraw() {
    if (!draw) return;
    const {
      receipt,
      done
    } = draw;
    draw = null;
    done(receipt)
  }

  function showReceipt(receipt) {
    const refund = receipt.reduce((n, r) => n + r.refund, 0),
      title = receipt.length === 1 ? '收到回信' : '十次邀约';
    const items = receipt.map((r, i) => {
      const l = loot(r);
      return `<article data-reward="${r.id}" data-grade="${l.g}" style="--n:${i}"><span class="bkGrade">${l.g}${l.hard?' · '+l.hard:''}</span><div>${l.icon}</div>
      <b>${l.name}</b><small>${l.note}</small></article>`
    }).join('');
    delete modal.dataset.grade;
    modal.dataset.kind = 'result';
    popup(title, `<div class="bkResults">${items}</div><div class="bkTally">已存入仓库 · 消耗 ${coin}${receipt.length*FC_ODDS.cost}${refund?` · 补偿 ${coin}${refund}`:''}</div>`,
      btn('bkViewLoot', '前往仓库'));
    get('bkViewLoot').dataset.reward = receipt.find(r => r.grade === 'S')?.id || receipt[0].id;
    sound.play('bought')
  }

  function invite(n) {
    if (!current()) return;
    transact('draw', stamp => P.city('draw', n, stamp), receipt => {
      refresh();
      choose(id, false, true);
      presentDraw(receipt, showReceipt)
    })
  }

  function onPress(e) {
    const b = e.target.closest('button');
    if (!b || !b.isConnected || b.disabled || !opened || busy || !modal.hidden && !modal.contains(b)) return;
    const data = b.dataset;
    if (data.angle !== undefined) return;
    if (data.tab) return visit(page, data.tab);
    if (data.filter) return visit(page, tab, id, data.filter);
    if (data.goods) return choose(data.goods, true);
    if (data.hero) return choose(data.hero, true);
    if (data.choice) return setVariant(data.choice);
    switch (b.id) {
      case 'pitBack':
        close();
        break;
      case 'bkSwitch':
        current() ? visit('bag', 'boy', id) : page === 'store' ? visit('bag', tab, id) : visit('store', sub() ? 'vehicle' : ['stock', 'boy'].includes(tab) ? 'look' : tab, sub() ? vehicle : id);
        break;
      case 'bkUp':
        visit('bag', 'vehicle', vehicle);
        break;
      case 'bkBrowse':
        visit('store', tab);
        break;
      case 'bkOwned':
        visit('bag', 'vehicle', id);
        break;
      case 'bkMeet':
        visit('invite', 'boy', id);
        break;
      case 'bkAll':
        visit(page, tab);
        break;
      case 'bkTune':
        visit('bag', 'tune', sub() ? vehicle : id);
        break;
      case 'bkUpgrade':
        visit('bag', 'upgrade', sub() ? vehicle : id);
        break;
      case 'tryAccessory':
        endAct();
        preview = !preview;
        previewStage(false);
        break;
      case 'bkInfo':
        vehicleInfo();
        break;
      case 'bkSkip':
        endAct();
        break;
      case 'bkReplay':
        startAct('replay');
        break;
      case 'bkLater':
        endAct();
        offer = false;
        preview = false;
        details();
        previewStage(true);
        tip('已入库，保留当前装备');
        break;
      case 'bkWear':
        endAct();
        commit(true);
        break;
      case 'getPart':
        endAct();
        commit();
        break;
      case 'bkSkills':
        popup(`${row.name} · ${rank(row)}`, skills(row));
        break;
      case 'bkOdds':
        odds();
        break;
      case 'bkHistory':
        history();
        break;
      case 'bkPrev':
        history(historyOffset - 30);
        break;
      case 'bkNext':
        history(historyOffset + 30);
        break;
      case 'bkOnce':
        invite(1);
        break;
      case 'bkTen':
        invite(10);
        break;
      case 'bkSkipDraw':
        finishDraw();
        break;
      case 'bkViewLoot':
        visit('bag', fcBanner.some(r => r.id === data.reward) ? 'boy' : 'stock', data.reward);
        break;
      case 'bkOk':
        dismiss();
        break
    }
  }
  shop.addEventListener('click', onPress);
  modal.addEventListener('click', e => {
    if (e.target === modal && !draw) dismiss()
  });

  function resize() {
    stage.reset();
    if (opened) revealSelection()
  }
  window.addEventListener('resize', resize);
  if (window.ResizeObserver) new ResizeObserver(resize).observe(get('bkStage'));

  function render(now = performance.now()) {
    if (!opened) return;
    if (draw && now - draw.start >= draw.ms) finishDraw();
    if (!modal.hidden) {
      if (modal.dataset.kind !== 'result' && !draw) stage.draw(now);
      return
    }
    if (act) {
      const u = clamp((now - act.start) / act.ms);
      if (u === 1) endAct();
      else if (act.motion) stage.entry(u)
    }
    stage.draw(now)
  }
  return {
    open,
    close,
    back,
    render,
    resize,
    get opened() {
      return opened
    },
    get key() {
      return id
    },
    get preview() {
      return stage.model
    }
  }
}

;
