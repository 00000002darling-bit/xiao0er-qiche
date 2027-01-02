// logic/partners.js
// 普通与挑战共用同一张表。技能只使用模拟时钟，禁止以真实时间或绘制次数计时。
const PartnerTune = Object.freeze({
  hiro: Object.freeze({
    energy: 1.15,
    energyPlus: 1.35,
    nitro: 1.35,
    extraSeconds: .6,
    guardSeconds: 45,
    landingNitro: .30,
    opening: .30,
    chain: 3,
    syncSeconds: 5,
    cooldown: 35,
    syncNitro: 1.5,
    syncThrottle: 1.15
  }),
  futoshi: Object.freeze({
    range: 1.4,
    coinRange: 1.30,
    steak: .15,
    meals: 5,
    heal: 1,
    period: 40,
    duration: 8,
    feastRange: 1.82,
    feastNitro: .12
  }),
  pack: Object.freeze({
    seconds: 25,
    range: 1.55
  }),
  protection: 1.16,
  duet: Object.freeze({
    cooldown: 13.5,
    reply: 1.08,
    duration: 2.32,
    solo: 1.31
  })
});

function partnerSkills(id) {
  const h = PartnerTune.hiro,
    f = PartnerTune.futoshi,
    pct = x => Math.round(x * 100) + '%',
    inc = x => pct(x - 1);
  if (id === 'hiro') return [{
      name: '与你同行',
      desc: '召唤能量获取提高 ' + inc(h.energy) + '。'
    },
    {
      name: '心跳加速',
      desc: '擦肩获得的氮气增加 ' + inc(h.nitro) + '，每次喷射延长 ' + h.extraSeconds + ' 秒。'
    },
    {
      name: '守护约定',
      desc: '每 ' + h.guardSeconds + ' 秒储存一次守护，抵消一次碰撞伤害与减速。'
    },
    {
      name: '双人驾驶',
      desc: '召唤能量加成提升至 ' + inc(h.energyPlus) + '，机甲归位时补充 ' + pct(h.landingNitro) + ' 氮气。'
    },
    {
      name: '比翼之鸟',
      desc: '开局获得 ' + pct(h.opening) + ' 召唤能量。连续擦肩或飞跃障碍 ' + h.chain + ' 次，同步 ' + h.syncSeconds + ' 秒，氮气获取增加 ' + inc(h.syncNitro) + '，地面加速提高 ' + inc(h.syncThrottle) + '。冷却 ' + h.cooldown + ' 秒。'
    }
  ];
  if (id === 'futoshi') return [{
      name: '美食雷达',
      desc: '补给吸附范围扩大 ' + inc(f.range) + '，地面金币吸附范围扩大 ' + inc(f.coinRange) + '。'
    },
    {
      name: '分享美味',
      desc: '捡到蜂蜜牛排额外获得 ' + pct(f.steak) + ' 召唤能量，满血也有效。'
    },
    {
      name: '满满的幸福',
      desc: '每拾取 ' + f.meals + ' 件补给获得一层保护盾，最多一层。金币不计入。'
    },
    {
      name: '随身便当',
      desc: '每局首次掉到一颗心时，自动恢复一颗心。'
    },
    {
      name: '一起开饭',
      desc: '地面骑行每 ' + f.period + ' 秒开饭 ' + f.duration + ' 秒。补给吸附范围扩大 ' + inc(f.feastRange) + '，每件额外获得 ' + pct(f.feastNitro) + ' 氮气，首次拾取再恢复一颗心。'
    }
  ];
  return []
}

// 每次开局重新构建，仅读取当前搭档，不从仓库所有权反推技能。记录只存于本局。
class RidePartner {
  constructor(kit = {}, hz = 120) {
    const id = kit.boy;
    this.rank = (id === 'hiro' || id === 'futoshi') && Number.isInteger(kit.rank) ? Math.max(0, Math.min(5, kit.rank)) : 0;
    this.id = this.rank ? id : '';
    this.hiro = id === 'hiro' ? this.rank : 0;
    this.futoshi = id === 'futoshi' ? this.rank : 0;
    this.hz = hz;
    this.ticks = 0;
    this.groundTicks = 0;
    this.guard = false;
    this.guarded = 0;
    this.nextGuard = Math.round(PartnerTune.hiro.guardSeconds * hz);
    this.syncLeft = 0;
    this.cooldown = 0;
    this.chain = 0;
    this.syncs = 0;
    this.foodLeft = 0;
    this.served = false;
    this.bentoUsed = false;
    this.foods = 0;
    this.feasts = 0;
    this.landed = 0;
    this.started = false;
    this.notify = null;
    const h = PartnerTune.hiro;
    this.energy = this.hiro >= 4 ? h.energyPlus : this.hiro ? h.energy : 1;
    this.extraBurn = this.hiro >= 2 ? Math.round(h.extraSeconds * hz) : 0
  }
  emit(key) {
    this.notify?.('partner', key)
  }
  get sync() {
    return this.syncLeft / this.hz
  }
  get feast() {
    return this.foodLeft / this.hz
  }
  get throttle() {
    return this.syncLeft ? PartnerTune.hiro.syncThrottle : 1
  }
  get graze() {
    return this.hiro >= 2 ? PartnerTune.hiro.nitro * (this.syncLeft ? PartnerTune.hiro.syncNitro : 1) : 1
  }
  get readyIn() {
    return this.hiro >= 3 && !this.guard ? Math.max(0, this.nextGuard - this.ticks) / this.hz : 0
  }
  start(s, events) {
    if (this.started || s.mode !== 'ride') return;
    this.started = true;
    this.notify = events;
    if (this.hiro === 5) s.drive.addEnergyFraction(PartnerTune.hiro.opening)
  }
  step(road) {
    if (!this.started || !this.rank) return;
    this.ticks++;
    if (this.hiro) {
      if (this.hiro >= 3 && !this.guard && this.ticks >= this.nextGuard) {
        this.guard = true;
        this.emit('ready')
      }
      if (this.syncLeft > 0) --this.syncLeft;
      if (this.cooldown > 0) --this.cooldown
    } else if (road && this.futoshi === 5) {
      if (this.foodLeft > 0) --this.foodLeft;
      const f = PartnerTune.futoshi;
      if (++this.groundTicks % Math.round(f.period * this.hz) === 0) {
        this.foodLeft = Math.round(f.duration * this.hz);
        this.served = false;
        this.feasts++;
        this.emit('feast')
      }
    }
  }
  // 先执行原本的花瓣盾与受击保护；只有本次确实要扣血/减速时才使用同伴的守护。
  absorb(s) {
    if (!this.guard) return false;
    this.guard = false;
    this.guarded++;
    if (this.hiro) this.nextGuard = this.ticks + Math.round(PartnerTune.hiro.guardSeconds * this.hz);
    s.flowerGuard = PartnerTune.protection;
    s.iframes = Math.max(s.iframes, s.flowerGuard);
    this.emit('guard');
    return true
  }
  heal(s, cap) {
    if (s.life >= cap || s.life <= 0) return;
    const n = Math.min(cap - s.life, PartnerTune.futoshi.heal);
    s.life += n;
    s.hearts += n;
    s.collection = 1.21;
    s.healAt = s.roadTime + 8
  }
  hurt(s, cap) {
    if (this.futoshi < 4 || this.bentoUsed || s.life !== 1) return false;
    this.bentoUsed = true;
    this.heal(s, cap);
    this.emit('bento');
    return true
  }
  // 只认判定通过且首次过线的擦肩和飞跃。普通起跳、擦过同一物体的后续帧不计。
  success(skim) {
    if (this.hiro < 2) return;
    const h = PartnerTune.hiro;
    if (this.hiro === 5 && !this.cooldown && !this.syncLeft && ++this.chain >= h.chain) {
      this.chain = 0;
      this.syncLeft = Math.round(h.syncSeconds * this.hz);
      this.cooldown = Math.round(h.cooldown * this.hz);
      this.syncs++;
      this.emit('sync')
    } else if (skim) this.emit('pulse')
  }
  takeOff() {
    this.chain = 0;
    this.syncLeft = 0
  }
  land(s) {
    if (this.hiro < 4 || this.landed >= s.landed) return;
    this.landed = s.landed;
    s.drive.refillNitro(PartnerTune.hiro.landingNitro);
    this.emit('landing')
  }
  attraction(key, s) {
    const f = PartnerTune.futoshi,
      m = PartnerTune.pack;
    const range = this.futoshi ? (key === 'coin' ? f.coinRange : this.foodLeft ? f.feastRange : f.range) : 1;
    return s.packed?.includes('magnet') && s.roadTime < m.seconds ? Math.max(range, m.range) : range
  }
  // 只从 take 的未领取分支进入。地面币、空中币、活动道具均不进入补给计数器。
  supply(s, key, cap) {
    if (!this.futoshi || !['petal', 'battery', 'steak'].includes(key)) return;
    const f = PartnerTune.futoshi;
    if (key === 'steak' && this.futoshi >= 2) {
      s.drive.addEnergyFraction(f.steak);
      this.emit('steak')
    }
    if (this.futoshi >= 3 && ++this.foods >= f.meals) {
      this.foods = 0;
      if (!this.guard) {
        this.guard = true;
        this.emit('ready')
      }
    }
    if (this.foodLeft) {
      s.drive.refillNitro(f.feastNitro);
      if (!this.served) {
        this.served = true;
        this.heal(s, cap)
      }
      this.emit('bite')
    }
  }
}
if (typeof module === 'object' && module.exports) module.exports = {
  PartnerTune,
  RidePartner,
  partnerSkills
};

;
