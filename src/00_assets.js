// 资源定位与加载。
// 立绘：原打包文件里是 data:image/webp;base64 内嵌字符串，已解包成 assets/city/*.webp
const citySheets = {
  "hiro": "assets/city/hiro.webp",
  "goro": "assets/city/goro.webp",
  "mitsuru": "assets/city/mitsuru.webp",
  "zorome": "assets/city/zorome.webp",
  "futoshi": "assets/city/futoshi.webp",
  "invite": "assets/city/invite.webp"
};

// 音频：原本是 6.5MB 的 base64 字符串 + atob 同步解码，
// 现在改成 fetch 相对路径，单文件打包时由 tools/build.py 把地址换成 data URI。
const audioURL = name => (window.__AUDIO_FILES && window.__AUDIO_FILES[name]) || ('assets/audio/' + name);
function loadAudioBuffer(ac, name) {
  const url = audioURL(name);
  // 单文件打包后是 data URI：file:// 页面里直接 atob 解码，避免 fetch 的跨源限制。
  if (url.startsWith('data:')) {
    const b64 = url.slice(url.indexOf(',') + 1);
    const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    return Promise.resolve(ac.decodeAudioData(bytes.buffer));
  }
  return fetch(url).then(r => {
    if (!r.ok) throw new Error('audio ' + name + ' -> HTTP ' + r.status);
    return r.arrayBuffer();
  }).then(buf => ac.decodeAudioData(buf));
}
