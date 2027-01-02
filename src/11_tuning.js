// src/tuning.js
'use strict';
// 速度 km/h, 时间秒, 长度米
const Tune = {
  cruise: 40 * 1.15,
  brake: 18,
  laneWidth: 1.736,
  rise: 2.62,
  flightFloor: 3.12,
  reaction: 1.48,
  spawnAhead: 146,
  jumpHeight: 1.57,
  flight: 0.94,
  jumpCooldown: 0.24,
  turn: 9.15,
  road: 10.4,
  scoreBoost: 1.5,
  scoreLeap: 30,
  lives: 3,
  tile: 24,
  tilesInLoop: 54
};
const T = THREE,
  PI = Math.PI,
  TAU = PI * 2,
  {
    sin,
    cos,
    sqrt,
    pow,
    abs,
    min,
    max,
    exp,
    atan2
  } = Math;
const clamp = (x, l = 0, h = 1) => max(l, min(h, x)),
  mix = (a, b, u) => a + (b - a) * u,
  damp = (x, y, k, dt) => mix(x, y, 1 - exp(-k * dt)),
  smooth = t => clamp(t) ** 2 * (3 - 2 * clamp(t)),
  rng = s => () => ((s = Math.imul(1664525, s) + 1013904223 >>> 0) / 4294967296);
const V = (x, y, z) => new T.Vector3(x, y, z),
  get = id => document.getElementById(id),
  makeCanvas = (w, h) => {
    let c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c
  };

function group(p, name = '', x = 0, y = 0, z = 0) {
  let g = new T.Group();
  g.name = name;
  g.position.set(x, y, z);
  if (p) p.add(g);
  return g
}
const setAt = (m, x = 0, y = 0, z = 0) => {
  m.position.set(x, y, z);
  return m
};
const colcache = new Map();

function rgb(hex) {
  if (typeof hex !== 'string' && typeof hex !== 'number') return hex;
  if (!colcache.has(hex)) {
    let c = new T.Color(hex).convertLinearToSRGB();
    colcache.set(hex, [c.r, c.g, c.b])
  }
  return colcache.get(hex)
}

function tint(c, s) {
  return rgb(c).map(v => v * s)
}

function blend(c, b, s) {
  c = rgb(c);
  b = rgb(b);
  return c.map((v, i) => mix(v, b[i], s))
}

;
