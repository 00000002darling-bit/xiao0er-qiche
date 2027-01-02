// 把网页版用代码搭出来的模型烘焙成数据文件（给原生渲染器用）。
// 用法：在页面控制台里 window.bakeAll()
(function () {
  const OUT = '/save/';
  const texCache = new Map();
  let texIndex = 0;

  function b64(buf) {
    const bytes = new Uint8Array(buf);
    let s = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) s += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    return btoa(s);
  }

  function texName(mat) {
    const map = mat && mat.map;
    if (!map || !map.image) return null;
    if (texCache.has(map.uuid)) return texCache.get(map.uuid);
    const img = map.image;
    let canvas = null;
    if (img instanceof HTMLCanvasElement) canvas = img;
    else if (img && (img.width || img.videoWidth)) {
      canvas = document.createElement('canvas');
      canvas.width = img.width || img.videoWidth;
      canvas.height = img.height || img.videoHeight;
      canvas.getContext('2d').drawImage(img, 0, 0);
    }
    if (!canvas) return null;
    const name = 'tex_' + (texIndex++) + '.png';
    const url = canvas.toDataURL('image/png');
    const bin = atob(url.split(',')[1]);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    fetch(OUT + name, { method: 'POST', body: arr });
    texCache.set(map.uuid, name);
    return name;
  }

  function collect(root) {
    const meshes = [];
    root.updateMatrixWorld(true);
    const m = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3();
    root.traverse(function (o) {
      if (!o.isMesh || !o.geometry) return;
      const g = o.geometry, p = g.attributes.position;
      if (!p) return;
      m.copy(o.matrixWorld);
      nm.getNormalMatrix(m);
      const vc = p.count;
      const pos = new Float32Array(vc * 3);
      for (let i = 0; i < vc; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z; }
      let nor = null;
      if (g.attributes.normal) {
        nor = new Float32Array(vc * 3);
        for (let i = 0; i < vc; i++) { v.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(nm).normalize(); nor[i * 3] = v.x; nor[i * 3 + 1] = v.y; nor[i * 3 + 2] = v.z; }
      }
      let uv = null;
      if (g.attributes.uv) { uv = new Float32Array(vc * 2); for (let i = 0; i < vc; i++) { uv[i * 2] = g.attributes.uv.getX(i); uv[i * 2 + 1] = g.attributes.uv.getY(i); } }
      let col = null;
      if (g.attributes.color) { col = new Float32Array(vc * 3); for (let i = 0; i < vc; i++) { col[i * 3] = g.attributes.color.getX(i); col[i * 3 + 1] = g.attributes.color.getY(i); col[i * 3 + 2] = g.attributes.color.getZ(i); } }
      let idx = null;
      if (g.index) { idx = new Uint32Array(g.index.count); for (let i = 0; i < g.index.count; i++) idx[i] = g.index.getX(i); }
      const mat = Array.isArray(o.material) ? o.material[0] : o.material;
      meshes.push({
        vc: vc,
        pos: b64(pos),
        nor: nor ? b64(nor) : null,
        uv: uv ? b64(uv) : null,
        col: col ? b64(col) : null,
        idx: idx ? b64(idx) : null,
        color: mat && mat.color ? [mat.color.r, mat.color.g, mat.color.b] : [1, 1, 1],
        opacity: mat && mat.opacity != null ? mat.opacity : 1,
        tex: texName(mat),
        two: !!(mat && mat.side === 2)
      });
    });
    return meshes;
  }

  async function save(name, root) {
    const meshes = collect(root);
    const body = JSON.stringify({ name: name, meshes: meshes });
    await fetch(OUT + name + '.json', { method: 'POST', body: body });
    return { name: name, meshes: meshes.length, bytes: body.length };
  }

  const LOOKS = ['original', 'white', 'suit', 'school', 'dressCoat', 'kimono'];

  async function bakeAll() {
    const jobs = [];
    for (const look of LOOKS) jobs.push(['rider_' + look, () => makeRider(true, look)]);
    jobs.push(['rider_stand', () => makeRider(false, 'original')]);
    jobs.push(['scooter', () => makeScooter({})]);
    for (const v of cityFleet) jobs.push(['vehicle_' + v.id, () => makeCityVehicle(v.id, {})]);
    for (const b of (typeof RideCityRules !== 'undefined' ? RideCityRules.fcBoys : [])) jobs.push(['friend_' + b.id, () => makeCityFriend(b.id, true)]);
    for (const d of cityDecor) jobs.push(['decor_' + d.id, () => makeCityDecor(d)]);

    window.__bake = { total: jobs.length, done: [], error: null, running: true };
    for (const [name, make] of jobs) {
      try {
        const made = make();
        const root = made && made.root ? made.root : made;
        if (!root || !root.isObject3D) throw new Error('not a Object3D: ' + Object.keys(made || {}).slice(0, 6).join(','));
        const info = await save(name, root);
        window.__bake.done.push(name + ':' + info.meshes + 'm/' + Math.round(info.bytes / 1024) + 'k');
      } catch (e) {
        window.__bake.error = name + ' -> ' + (e && e.message ? e.message : e);
        break;
      }
      await new Promise(r => setTimeout(r, 30));
    }
    window.__bake.running = false;
    return window.__bake;
  }

  window.bakeAll = bakeAll;
  window.__bake = { total: 0, done: [], running: false, error: null };
})();
