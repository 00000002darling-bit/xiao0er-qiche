// src/geometry.js

// 色彩在显示空间创作，法线和投影光照在视图空间计算
const light = {
    value: V(-.56, .86, .62).normalize()
  },
  haze = {
    value: V(.73, .858, .967)
  },
  fogSpan = {
    value: new T.Vector2(23, 143)
  },
  weather = {
    value: 0
  };
const dirSpace = {
    value: new T.Matrix4()
  },
  shadeMap = {
    value: null
  },
  sunMode = {
    value: 0
  },
  shadeScale = {
    value: .00098
  };
// 用显示色混合晨昏天光、夜空反射与实际发光部件。商店和普通骑行的系数均为零。
const dayTones = {
    value: V()
  },
  lampOrigin = {
    value: new T.Vector4(0, 0, 0, 1)
  };
const materials = new Map(),
  cache = {};

function toon(type = 'silk', map = null) {
  if (!map && materials.has(type)) return materials.get(type);
  const outlines = type === 'ink',
    glow = ['unlit', 'neon', 'signFace', 'asphalt'].includes(type),
    plant = type === 'grass' || type === 'leaf';
  const m = new T.ShaderMaterial({
    name: type,
    side: outlines ? T.BackSide : T.DoubleSide,
    defines: map ? {
      PAINT: 1
    } : {},
    vertexShader: `
 uniform vec3 sun;uniform float time;varying vec3 vc,vn,vp,L;varying vec2 st;
 attribute vec3 color;
 uniform mat4 sunMatrix;
 varying vec4 shadeV;
 varying vec3 worldPos;
 void main(){
   vec3 p=position, n=normal;vc=color;st=uv;
   #ifdef USE_INSTANCING
   p=(instanceMatrix*vec4(p,1.)).xyz;
   mat3 mat=mat3(instanceMatrix);
   n=mat*(n/vec3(dot(mat[0],mat[0]),dot(mat[1],mat[1]),dot(mat[2],mat[2])));
   #endif
   vec4 wp=modelMatrix*vec4(p,1.);
   vn=normalize(normalMatrix*n);
   ${plant?`wp.x+=${type==='grass'?'.082*uv.y':'.052'}*sin(time*2.1+wp.x*.75+wp.z*.65);`:''}
   worldPos=wp.xyz;
   shadeV=sunMatrix*wp;vec4 here=viewMatrix*wp;
   ${outlines?`here.xyz+=vn*clamp(.00285-here.z*.00024,.0031,.010);
   here.z-=.001;`:''}
   vp=here.xyz;L=mat3(viewMatrix)*sun;
   gl_Position=projectionMatrix*here;
 }`,
    fragmentShader: `
 varying vec3 vc,vn,vp,L;varying vec2 st;uniform vec3 mist;uniform vec2 fog;
 varying vec4 shadeV; varying vec3 worldPos;
 uniform sampler2D sunDepth;
 uniform float shadeOn, pixel;
 uniform vec3 dayTones;
 uniform vec4 lampOrigin;
 float checkShadow(vec2 u,float d){
   return smoothstep(.00001,.00045,d-texture2D(sunDepth,u).r);
 }
 float occlusion(vec3 sc){
   vec3 p=sc*.5+.5;
   if(shadeOn<.5||p.z>1.||p.z<0.)return 0.;
   vec2 rad=abs(p.xy-.5);
   float end=1.-smoothstep(.402,.5,max(rad.x,rad.y));if(end<=0.)return 0.;
   float dep=p.z-.00121;
   vec2 a=vec2(pixel*.78,0.),b=vec2(0.,pixel*.78),uv=p.xy;
   float sum=.24*checkShadow(uv,dep)+.19*(checkShadow(uv+a,dep)+checkShadow(uv-a,dep)+checkShadow(uv+b,dep)+checkShadow(uv-b,dep));
   return sum*end;
 }
 #ifdef PAINT
 uniform sampler2D paint;
 #endif
 void main(){
   vec3 n=normalize(vn);vec3 v=normalize(-vp);
   float facing=abs(dot(n,v));
   vec3 c=vc;
   ${outlines?`c=c*.31+vec3(.087,.035,.074);`:glow?'':`
     if(!gl_FrontFacing)n=-n;
     float d=dot(n,L);
     float lit=.48*smoothstep(-.16,.48,d)+.28*smoothstep(-.65,.85,d)+.24*max(0.,d);
     float glint=max(0.,dot(n,normalize(L+v)));
     float rim=pow(1.-facing,3.);
     ${type==='skin'?`c*=mix(vec3(.979,.88,.87),vec3(1.035,1.03,.996),lit);
       c+=vec3(.04,.031,.024)*rim;`:
      type==='hair'?`c*=mix(vec3(.935,.80,.835),vec3(1.028,1.029,1.015),lit*.85+.089);
       c+=vec3(.124,.1,.086)*rim+vec3(.064,.046,.05)*pow(glint,15.);`:
      `c*=mix(vec3(.744,.699,.79),vec3(1.105,1.082,1.022),lit);
       c+=vec3(.09,.085,.095)*rim;
       ${type==='paint'||type==='chrome'?`c+=vec3(.38,.32,.27)*pow(glint,48.)+vec3(.082,.067,.048)*pow(glint,6.);`:type==='silk'?`c+=vec3(.046,.04,.037)*pow(glint,15.);`:''}`}`}
   #ifdef PAINT
     vec4 a=texture2D(paint,st);
     c=mix(c,a.rgb,a.a);
   #endif
   #ifndef NO_SUN
   float oc=occlusion(shadeV.xyz)*${type==='skin'||type==='hair'?'.09':type==='paint'?'.32':type==='silk'?'.57':type==='leaf'?'.41':'1.'};
   c*=mix(vec3(1.),vec3(.705,.718,.832),oc);
   if(worldPos.y<10.&&-vp.z>4.){
      float dapple=sin(worldPos.z*.31+.381*worldPos.x)+sin(.89*worldPos.z+.24*worldPos.x);
      c*=mix(vec3(1.),vec3(.885,.905,.966),smoothstep(.43,1.87,dapple));
   }
   #endif
   float amber=dayTones.x,night=dayTones.y,electric=dayTones.z;
   if(amber+night>.0001){
     #ifdef NO_SUN
      c=mix(c,c*vec3(1.06,.77,.73)+vec3(.12,.032,.064),amber);
      c=mix(c,c*vec3(.16,.22,.41)+vec3(.048,.054,.162),night);
     #else
      vec3 base=c;
      float warm=(1.-facing)*(1.-facing)*amber;
      c=mix(c,c*vec3(1.08,.796,.76)+vec3(.056,.013,.038),amber);
      c+=warm*vec3(.086,.034,.016);
      ${type==='signFace'?'c=base;':type==='neon'?'c=mix(c,base*vec3(.94,.926,.984),night);':`
      float nearBike=1.-smoothstep(2.5,11.,length(worldPos.xz-lampOrigin.xy));
      vec3 nightCol=base*vec3(.314,.391,.65)+vec3(.016,.028,.068);
      nightCol+=vec3(.076,.082,.154)*(1.-facing)*(1.-facing);
      ${type==='asphalt'?`
       vec2 ray=worldPos.xz-lampOrigin.xy;
       float along=dot(ray,lampOrigin.zw),crossRoad=abs(dot(ray,vec2(-lampOrigin.w,lampOrigin.z)));
       float beam=(1.-smoothstep(.1,1.15,crossRoad/max(1.,.24*along+.47)))*smoothstep(1.,3.3,along)*(1.-smoothstep(7.,20.,along));
       nightCol+=beam*vec3(.355,.297,.166)+nearBike*vec3(.042,.031,.038);`:
       type==='window'?`
        float room=step(.321,vc.r);
        vec3 litWindow=mix(vec3(1.,.716,.402),vec3(1.,.904,.647),smoothstep(.2,.95,st.y));
        litWindow=mix(litWindow,vec3(.576,.845,1.),step(.52,vc.r));
        nightCol=mix(nightCol,litWindow,.217+room*.765);`:
       type==='hair'||type==='skin'?`
        nightCol=mix(nightCol,base*vec3(.96,.851,.98)+vec3(.015,.018,.052),.83);
        nightCol+=vec3(.147,.098,.079)*pow(1.-facing,2.);`:
       type==='leaf'||type==='grass'?`nightCol*=vec3(.92,.938,.96);`:
       type==='ink'?`nightCol=mix(nightCol,base,.54);`:
       `nightCol=mix(nightCol,base*vec3(1.035,.866,.93),nearBike*.633);
        ${type==='unlit'?`nightCol=mix(nightCol,base,.42);if(vc.g>.935&&vc.r>.86)nightCol=mix(nightCol,base,.56);`:''}
        ${type==='paint'?`if((vc.r>.974&&vc.g>.96&&vc.b>.756)||(vc.r>.96&&vc.g<.303&&vc.b<.33))nightCol=base*vec3(1.36,1.23,1.07);`:''}`}
      c=mix(c,nightCol,${type==='window'?'electric':'night'});`}
     #endif
   }
   float f=smoothstep(fog.x,fog.y,-vp.z);
   gl_FragColor=vec4(mix(c,mist,clamp(f+.0028*max(0.,-vp.z-5.)*(1.-f),0.,1.)),1.);
 }`,
    uniforms: {
      dayTones,
      lampOrigin,
      sunDepth: shadeMap,
      sunMatrix: dirSpace,
      shadeOn: sunMode,
      pixel: shadeScale,
      sun: light,
      paint: {
        value: map
      },
      mist: haze,
      fog: fogSpan,
      time: weather
    }
  });
  if (!map) materials.set(type, m);
  return m
}

function canvasTexture(c) {
  let t = new T.CanvasTexture(c);
  t.anisotropy = 4;
  return t
}

function geom(pos, uv, colors, idx, nrm) {
  const g = new T.BufferGeometry(),
    attr = (name, a, n = 3) => g.setAttribute(name, new T.Float32BufferAttribute(a, n));
  attr('position', pos);
  attr('uv', uv, 2);
  attr('color', colors);
  g.setIndex(idx);
  if (nrm) attr('normal', nrm);
  else g.computeVertexNormals();
  return g
}

function grid(u, v, fn, c, loop = false, flip = false) {
  const p = [],
    uv = [],
    colors = [],
    idx = [];
  for (let j = 0; j <= v; j++)
    for (let i = 0; i <= u; i++) {
      const x = i / u,
        y = j / v,
        a = fn(x, y);
      p.push(a[0], a[1], a[2]);
      uv.push(a[4] ?? x, a[5] ?? y);
      colors.push(...rgb(a[3] ?? c));
      if (i < u && j < v) {
        const n = j * (u + 1) + i,
          m = n + u + 1;
        if (flip) idx.push(n, m, n + 1, n + 1, m, m + 1);
        else idx.push(n, n + 1, m, n + 1, m + 1, m)
      }
    }
  const g = geom(p, uv, colors, idx);
  if (loop) {
    const n = g.attributes.normal,
      va = V(),
      vb = V();
    for (let j = 0; j <= v; j++) {
      let i = j * (u + 1);
      va.fromBufferAttribute(n, i).add(vb.fromBufferAttribute(n, i + u)).normalize();
      n.setXYZ(i, va.x, va.y, va.z);
      n.setXYZ(i + u, va.x, va.y, va.z)
    }
  }
  return g
}

function node(p, g, m = 'silk', line = false, name = '') {
  let o = new T.Mesh(g, typeof m === 'string' ? toon(m) : m);
  o.name = name;
  p.add(o);
  if (line) {
    const e = new T.Mesh(g, toon('ink'));
    e.name = 'ink';
    o.add(e)
  }
  return o
}
const sp = (x, e) => Math.sign(x) * pow(abs(x), e);

function interp(arr, t) {
  const l = arr.length - 1,
    b = clamp(t) * l,
    i = min(l - 1, Math.floor(b)),
    k = b - i,
    a = arr[max(0, i - 1)],
    p = arr[i],
    q = arr[i + 1],
    d = arr[min(l, i + 2)];
  return p.map((x, j) => x + .5 * k * (q[j] - a[j] + k * (2 * a[j] - 5 * x + 4 * q[j] - d[j] + k * (3 * x - 3 * q[j] + d[j] - a[j]))))
}
// 横截面 [高度,半宽,半深,偏移Z,偏移X,明度]。超椭圆曲线控制颊部和衣褶。
function shell(p, rows, c, m = 'silk', line = true, n = 32, steps = 3, e = 1, paint = null) {
  const r = rows.map(([y, w, d = w, z = 0, x = 0, l = 1]) => [y, w, d, z, x, l]);
  let lastY, vals;
  return node(p, grid(n, (r.length - 1) * steps, (u, v) => {
    if (v !== lastY) {
      vals = interp(r, v);
      lastY = v
    }
    let [y, w, d, z, x, l] = vals, a = (u - .5) * TAU, X = x + sp(sin(a), e) * max(.0001, w), Z = z + sp(cos(a), e) * max(.0001, d);
    return paint ? paint(X, y, Z, a, v, l) : [X, y, Z, tint(c, l)]
  }, c, true), m, line)
}

function orb(p, x, y, z, w, h, d, c, m = 'silk', line = false, n = 16) {
  let k = n + '/' + c;
  if (!cache[k]) {
    let g = new T.SphereGeometry(1, n, max(6, Math.round(n * .64)));
    let colors = [];
    for (let i = 0; i < g.attributes.position.count; i++) colors.push(...rgb(c));
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    cache[k] = g
  }
  let mesh = node(p, cache[k], m, line);
  mesh.scale.set(w, h, d);
  return setAt(mesh, x, y, z)
}
// 空间样条 [x,y,z,半宽,半厚,明度]
function sweep(p, rows, c, m = 'silk', line = false, n = 10, steps = 3, axis = 0, e = 1) {
  let r = rows.map(([x, y, z, w, d = w, l = 1]) => [x, y, z, w, d, l]),
    v0 = -1,
    pos, tan, h, b;
  return node(p, grid(n, (r.length - 1) * steps, (u, v) => {
    if (v !== v0) {
      v0 = v;
      pos = interp(r, v);
      tan = V(...interp(r, v + .0001)).sub(V(...interp(r, v - .0001))).normalize();
      let ax = axis === 0 ? V(0, 0, 1) : axis === 1 ? V(1, 0, 0) : axis === 2 ? V(0, 1, 0) : axis;
      if (abs(tan.dot(ax)) > .998) ax = V(1, 0, 0);
      h = tan.clone().cross(ax).normalize();
      b = h.clone().cross(tan).normalize()
    }
    let a = u * TAU,
      d = max(.0001, pos[3]) * sp(sin(a), e),
      z = max(.0001, pos[4]) * sp(cos(a), e);
    return [pos[0] + h.x * d + b.x * z, pos[1] + h.y * d + b.y * z, pos[2] + h.z * d + b.z * z, tint(c, pos[5])]
  }, c, true), m, line)
}

function rod(p, a, b, r, c, m = 'silk', line = false, n = 10, r2 = r) {
  const dir = V(...b).sub(V(...a)),
    l = dir.length(),
    mesh = shell(p, [
      [-l / 2, .001],
      [-l / 2, r],
      [l / 2, r2],
      [l / 2, .001]
    ], c, m, line, n, 1);
  mesh.position.copy(V(...a).lerp(V(...b), .5));
  mesh.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize());
  return mesh
}

function box(p, x, y, z, w, h, d, c, m = 'silk', line = false) {
  const k = 'cube' + c;
  if (!cache[k]) {
    let g = new T.BoxGeometry(),
      a = [];
    for (let i = 0; i < 24; i++) a.push(...rgb(c));
    g.setAttribute('color', new T.Float32BufferAttribute(a, 3));
    cache[k] = g
  }
  let o = node(p, cache[k], m, line);
  o.scale.set(w, h, d);
  return setAt(o, x, y, z)
}

function softBox(p, x, y, z, w, h, d, r, c, m = 'silk', line = false, n = 24) {
  let a = w / 2,
    b = h / 2,
    f = d / 2;
  r = min(r, a * .95, b * .95, f * .95);
  let rr = [
    [-b, .0005, .0005],
    [-b, a - r, f - r],
    [-b + r * .32, a - r * .25, f - r * .25],
    [-b + r, a, f],
    [b - r, a, f],
    [b - r * .32, a - r * .25, f - r * .25],
    [b, a - r, f - r],
    [b, .0005, .0005]
  ];
  return setAt(shell(p, rr, c, m, line, n, 1, .32), x, y, z)
}

function ring(p, x, y, z, r, t, c, m = 'silk', line = false, n = 32, k = 10) {
  let o = node(p, grid(n, k, (u, v) => {
    let a = u * TAU,
      b = v * TAU,
      R = r + t * cos(b);
    return [R * cos(a), R * sin(a), t * sin(b)]
  }, c, true), m, line);
  return setAt(o, x, y, z)
}

function patch(p, pts, c, m = 'silk', line = false, depth = .002) {
  const pos = [],
    idx = [],
    colors = [],
    uv = [];
  const mid = pts.reduce((s, q) => s.add(V(...q)), V()).multiplyScalar(1 / pts.length);
  mid.z += depth;
  for (let pt of [mid.toArray(), ...pts]) {
    pos.push(...pt);
    colors.push(...rgb(c));
    uv.push(0, 0)
  }
  for (let i = 1; i <= pts.length; i++) idx.push(0, i, i % pts.length + 1);
  const o = node(p, geom(pos, uv, colors, idx), m);
  if (line) sweep(p, [...pts, pts[0]].map(([x, y, z]) => [x, y, z + .002, .003]), '#602f41', 'silk', false, 5, 1);
  return o
}
// 只给显式请求简化的自由城行驶实例降低细分。沿用原曲线、尺寸、端点、UV 与关节。
// 不修改全局绘制函数或材质。车行近景、经典、挑战、飞行与元旦路线继续使用原网格。
function modelPrimitives(compact = false) {
  if (!compact) return {
    shell,
    sweep,
    orb,
    rod,
    ring
  };
  const count = n => n <= 8 ? n : Math.min(n, Math.max(8, Math.round(n * .15) * 4));
  return {
    shell: (p, rows, c, m, line, n = 32, steps = 3, ...rest) => shell(p, rows, c, m, line, count(n), Math.min(steps, 2), ...rest),
    sweep: (p, rows, c, m, line, n = 10, steps = 3, ...rest) => sweep(p, rows, c, m, line, count(n), Math.min(steps, 2), ...rest),
    orb: (p, x, y, z, w, h, d, c, m, line, n = 16) => orb(p, x, y, z, w, h, d, c, m, line, count(n)),
    rod: (p, a, b, r, c, m, line, n = 10, r2) => rod(p, a, b, r, c, m, line, count(n), r2),
    ring: (p, x, y, z, r, t, c, m, line, n = 32, k = 10) => ring(p, x, y, z, r, t, c, m, line, count(n), Math.min(6, k))
  }
}
// 只合并同一关节下的静态表面，保留法线、色彩、贴图及所有可动关节
function joinMeshes(entries) {
  let len = 0,
    n = 0;
  for (let [g] of entries) {
    len += g.attributes.position.count;
    n += g.index ? g.index.count : g.attributes.position.count
  }
  let pos = new Float32Array(len * 3),
    norm = new Float32Array(len * 3),
    colors = new Float32Array(len * 3),
    uv = new Float32Array(len * 2),
    idx = len > 65534 ? new Uint32Array(n) : new Uint16Array(n),
    v = 0,
    i = 0;
  let point = V(),
    nm = new T.Matrix3();
  for (let [g, mtx] of entries) {
    const a = g.attributes,
      l = a.position.count;
    nm.getNormalMatrix(mtx);
    colors.set(a.color.array, v * 3);
    uv.set(a.uv.array, v * 2);
    for (let j = 0; j < l; j++) {
      point.fromBufferAttribute(a.position, j).applyMatrix4(mtx).toArray(pos, (v + j) * 3);
      point.fromBufferAttribute(a.normal, j).applyNormalMatrix(nm).toArray(norm, (v + j) * 3);
    }
    if (g.index) {
      for (let k of g.index.array) idx[i++] = k + v
    } else
      for (let k = 0; k < l; k++) idx[i++] = k + v;
    v += l
  }
  const g = new T.BufferGeometry();
  for (let [s, a, d] of [
      ['position', pos, 3],
      ['normal', norm, 3],
      ['color', colors, 3],
      ['uv', uv, 2]
    ]) g.setAttribute(s, new T.BufferAttribute(a, d));
  g.setIndex(new T.BufferAttribute(idx, 1));
  return g
}

function pack(root) {
  root.updateWorldMatrix(true, true);
  const inv = root.matrixWorld.clone().invert(),
    batches = new Map();
  root.traverse(o => {
    if (o.isMesh) {
      let list = batches.get(o.material) || [];
      list.push([o.geometry, inv.clone().multiply(o.matrixWorld)]);
      batches.set(o.material, list)
    }
  });
  root.clear();
  for (let [m, list] of batches) {
    const o = node(root, joinMeshes(list), m);
    o.name = m.name
  }
  return root
}

function decal(p, x, y, z, w, h, draw, W = 256, H = 128) {
  let canvas = makeCanvas(W, H);
  let ctx = canvas.getContext('2d');
  draw(ctx, W, H);
  let tex = canvasTexture(canvas),
    o = node(p, grid(1, 1, (u, v) => [w * (u - .5), h * (v - .5), 0], '#ffffff'), toon('unlit', tex));
  return setAt(o, x, y, z)
}

function radialShadow() {
  const c = makeCanvas(128, 128),
    ctx = c.getContext('2d'),
    gr = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  [
    [0, 1],
    [.55, .74],
    [.82, .24],
    [1, 0]
  ].forEach(([f, a]) => gr.addColorStop(f, 'rgba(255,255,255,' + a + ')'));
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, 128, 128);
  return canvasTexture(c)
}
const blob = radialShadow(),
  blobs = new Map();

function shadow(p, x, z, w, d, str = .3, y = .012) {
  if (!blobs.has(str)) blobs.set(str, new T.MeshBasicMaterial({
    map: blob,
    color: 0x342744,
    transparent: true,
    depthWrite: false,
    opacity: str
  }));
  let o = new T.Mesh(new T.PlaneGeometry(w, d), blobs.get(str));
  p.add(o);
  o.rotation.x = -PI / 2;
  return setAt(o, x, y, z)
}








;
