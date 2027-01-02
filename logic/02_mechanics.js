// logic/mechanics.js

// 固定 120 Hz。速度积分、仪表、碰撞和结算共用一个时钟。
(function(root) {
  'use strict';
  const HZ = 120,
    PICKUP = 144,
    FLIGHT = 960,
    RETURN = 144;
  const clamp = (a, l = 0, h = 1) => Math.max(l, Math.min(h, a)),
    ease = x => (x = clamp(x), x * x * (3 - 2 * x)),
    lerp = (a, b, x) => a + (b - a) * x;
  class RideDrive {
    static get dashSeconds() {
      return FLIGHT / HZ
    }
    static get dashKmh() {
      return 575
    }
    static get throttleKmh() {
      return 120
    }
    static get maxGround() {
      return 250
    }
    constructor(onEvent = () => {}, city = false, cruise = 46, equip = {}) {
      this._notify = onEvent;
      this.city = city;
      this.base = cruise;
      // 车辆配置只在创建时解析，严禁在帧循环内累乘。原小电驴全部系数为 1。
      const perf = equip.performance || {},
        factor = k => Number.isFinite(perf[k]) ? clamp(perf[k], .8, 1.4) : 1;
      this.speedFactor = Number.isFinite(perf.speed) ? clamp(perf.speed, .8, 1.6) : 1;
      this.accelFactor = factor('accel');
      this.nitroFactor = factor('nitro');
      this.recovery = factor('recovery');
      this.vehicleWidth = factor('width');
      this.vehicleLength = factor('length');
      const Partner = typeof RidePartner !== 'undefined' ? RidePartner : require('./partners.js').RidePartner;
      this.partner = new Partner(equip, HZ);
      this.engine = clamp(equip.engine | 0, 0, 3);
      this.chassis = clamp(equip.chassis | 0, 0, 3);
      this.tank = clamp(equip.tank | 0, 0, 3);
      this._time = this._fraction = this._guard = this._phase = this.tier = this._clean = this._power = this._recover = 0;
      this._charge = 0;
      this._tap = 0;
      this._held = false;
      this.boost = null;
      this.phase = 'road';
      this._entry = this.meters = this.chargeLock = 0;
      this.nitro = 0;
      this.burn = 0;
      this.boostWait = 0;
      this.burnTicks = 240 + this.tank * 48 + this.partner.extraBurn;
      this._burst = 0;
      this._peak = 330;
      this._from = 100;
    }
    get level() {
      return this.city ? Math.min(8, Math.floor(this.meters / 1000)) : 0
    }
    get growth() {
      return this.city ? Math.min(8, this.meters / 1000) : Math.min(5, this.meters / 2600)
    }
    get charge() {
      return this._charge / this.cap
    }
    get cap() {
      return 2350 + this.level * 360
    }
    get scissors() {
      return this._charge >= this.cap - 1e-7
    }
    get energy() {
      return Math.floor(this.charge * 100 + 1e-6)
    }
    get throttle() {
      return ease(this._power / 54)
    }
    _cruiseAt(m) {
      return Math.round(((this.city ? 54 : this.base) + this.tier * 5 + (this.city ? Math.min(8, m / 1000) * 5.5 : Math.min(5, m / 2600) * 2)) * 10) / 10 * this.speedFactor
    }
    get cruise() {
      return this._cruiseAt(this.meters)
    }
    get speedGain() {
      return clamp(this.meters / (this.city ? 8000 : 16000))
    }
    get sprint() {
      return (120 + this.engine * 4 + (RideDrive.maxGround - 156) * this.speedGain) * this.speedFactor
    }
    get roadMax() {
      return this.sprint + 24 * this.nitroFactor
    }
    get dashPeak() {
      return this.phase === 'road' ? Math.round(330 + (RideDrive.dashKmh - 330) * this.speedGain) : this._peak
    }
    // 风压按实际表速变化，接应和放下时分别淡入、淡出。
    get wind() {
      if (this.phase === 'road') return 0;
      const a = clamp((this.kmh - 95) / (RideDrive.dashKmh - 95));
      const fade = this.phase === 'pickup' ? ease(1 - this._phase / PICKUP) : this.phase === 'return' ? ease(this._phase / RETURN) : 1;
      return fade * (.21 * ease(a * 5) + .79 * Math.pow(a, .67))
    }
    _flightSpeed(left, m = this.meters) {
      const t = (FLIGHT - left) / HZ;
      // 三段推力交叠，升速连续。最后 0.4 秒开始收推力，接上回落时的减速曲线。
      const push = .42 * ease(t / 1.80) + .36 * ease((t - .94) / 2.35) + .22 * ease((t - 2.65) / 2.14);
      return lerp(lerp(this._from, this._peak, push), this._cruiseAt(m), ease((t - 7.6) / 1.48))
    }
    get kmh() {
      switch (this.phase) {
        case 'pickup': {
          const r = (PICKUP - this._phase + 1) / HZ;
          return lerp(this._entry, this._from, ease(r / 1.2))
        }
        case 'flight':
          return this._flightSpeed(this._phase);
        case 'hover':
          return this._flightSpeed(0);
        case 'return':
          return this._flightSpeed(this._phase - RETURN);
        default:
          return lerp(this.cruise, this.sprint, this.throttle) + 24 * this.nitroFactor * ease(this._burst)
      }
    }
    get multiplier() {
      return this.kmh / this.base
    }
    get phaseLeft() {
      return this._phase / HZ
    }
    get invulnerable() {
      return this.phase !== 'road' || this._guard > 0
    }
    get protectedLeft() {
      return this._guard / HZ
    }
    get nitroLeft() {
      return this.burn / HZ
    }
    _emit(type) {
      this._notify({
        type,
        at: this._time / HZ
      })
    }
    // 短按提供独立的 0.92 秒油门，不计作长按，不会消耗满格氮气。
    tap() {
      if (this.phase !== 'road' || this.braking) return false;
      this._tap = 110;
      return true
    }
    cancelTap() {
      this._tap = 0
    }
    press() {
      if (this.phase !== 'road' || this._held) return false;
      this._tap = 0;
      this._held = true;
      this.boostWait = this.nitro >= 1 && !this.burn ? 26 : 0;
      return true
    }
    release() {
      this._held = false;
      this.boostWait = 0
    }
    earn(points) {
      if (typeof NYStory !== 'undefined' && NYStory.active) return;
      if (this.phase !== 'road' || this.scissors || this.chargeLock || points <= 0 || !Number.isFinite(points)) return;
      this._charge = Math.min(this.cap, this._charge + points * this.partner.energy);
      if (this.scissors) this._emit('scissors')
    }
    addCharge(points) {
      this.earn(points)
    }
    // 开局、拾取及归位奖励按整槽比例添加。仅真实地面奖励可走这条路径，固定赠送量不乘擦肩加成。
    addEnergyFraction(value) {
      if (this.phase !== 'road' || this.scissors || !Number.isFinite(value) || value <= 0) return;
      this._charge = Math.min(this.cap, this._charge + this.cap * value);
      if (this.scissors) this._emit('scissors')
    }
    battery() {
      this.earn(this.cap * .09)
    }
    graze(fraction) {
      if (this.burn) return;
      this.refillNitro(fraction * this.nitroFactor * this.partner.graze)
    }
    refillNitro(fraction) {
      if (this.phase !== 'road' || this.nitro >= 1 || !Number.isFinite(fraction) || fraction <= 0) return;
      this.nitro = Math.min(1, this.nitro + fraction);
      if (this.nitro >= 1) this._emit('nitroReady')
    }
    hit() {
      if (this.invulnerable) return false;
      this._tap = 0;
      this.boost = null;
      this._clean = this._power = this._burst = this.burn = this.boostWait = 0;
      this._recover = Math.round((55 - this.chassis * 6) / this.recovery);
      this.tier = Math.max(0, this.tier - 1);
      this._guard = HZ;
      this.chargeLock = HZ;
      this._emit('hit');
      return true
    }
    summon() {
      if (this.phase !== 'road' || !this.scissors) return false;
      const entry = this.kmh;
      this.partner.takeOff();
      this._tap = 0;
      this._entry = entry;
      this._held = false;
      this.boost = null;
      this._from = Math.max(this._entry + 5, 100 + this.growth * 6);
      this._peak = Math.max(this._from, this.dashPeak);
      this._charge = this._guard = this._power = this._recover = this.burn = this.boostWait = this._burst = 0;
      this._setPhase('pickup', PICKUP);
      return true
    }
    landingMetres() {
      // 与 tick 使用相同的 120Hz 速度样本。积分包含归位，不用恒速近似落点。
      let m = this.meters;
      for (let n = this._phase; n > -RETURN; --n) m += this._flightSpeed(n, m) / (HZ * 3.6);
      return m - this.meters
    }
    _setPhase(name, ticks) {
      this.phase = name;
      this._phase = ticks;
      this._emit(name)
    }
    _air(canLand) {
      if (this._phase > 0 && --this._phase > 0) return;
      if (this.phase === 'pickup') this._setPhase('flight', FLIGHT);
      else if (this.phase === 'return') {
        this.phase = 'road';
        this._guard = 2 * HZ;
        this.chargeLock = 4 * HZ;
        this._emit('land')
      } else if (canLand) {
        this._entry = this.kmh;
        this._setPhase('return', RETURN)
      } else if (this.phase !== 'hover') this._setPhase('hover', 0)
    }
    _road() {
      if (this._guard) this._guard--;
      if (this.chargeLock) this.chargeLock--;
      if (this._recover) this._recover--;
      if (this.tier < 3 && ++this._clean === HZ * 6) {
        this._clean = 0;
        this.tier++;
        this._emit('tier')
      }
      if (this.burn > 0) this.burn--;
      if (this.braking) {
        this._tap = 0;
        this.burn = 0;
        this.boostWait = 0
      }
      if (this._held && this.boostWait && !this._recover && !--this.boostWait && this.nitro >= 1) {
        this.nitro = 0;
        this.burn = this.burnTicks;
        this._emit('nitro')
      }
      const thrust = (this._held || this._tap > 0 || this.burn > 0) && !this._recover && !this.braking;
      if (this._tap) this._tap--;
      this._power = clamp(this._power + (thrust ? (1.5 + .22 * this.engine) * this.accelFactor * this.partner.throttle : -1), 0, 54);
      this._burst = clamp(this._burst + (this.burn > 0 ? .046 : -.035));
      if (thrust && !this.boost) {
        this.boost = 'yellow';
        this._emit('yellow')
      } else if (!thrust && this.boost) {
        this.boost = null;
        this._emit('coast')
      }
    }
    tick(seconds, canLand = false) {
      if (!Number.isFinite(seconds) || seconds < 0 || seconds > 60) throw new RangeError('tick 需要 0 至 60 秒的游戏时长');
      if (typeof canLand !== 'boolean') throw new TypeError('canLand 必须为布尔值');
      this._fraction += seconds * HZ;
      const count = Math.floor(this._fraction + 1e-9);
      this._fraction -= count;
      let weighted = 0;
      for (let i = 0; i < count; i++) {
        this._time++;
        if (this.phase === 'road') {
          this._road();
          weighted += this.multiplier
        } else {
          weighted += this.multiplier;
          this._air(canLand)
        }
      }
      return weighted / HZ
    }
    distance(value) {
      const prior = this.level,
        fraction = this.charge;
      this.meters = value;
      if (prior !== this.level) {
        this._charge = this.cap * fraction;
        this._emit('kilometre')
      }
    }
  }
  if (typeof module === 'object' && module.exports) module.exports = RideDrive;
  else root.RideDrive = RideDrive
})(globalThis)

;
