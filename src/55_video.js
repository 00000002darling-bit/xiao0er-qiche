// src/video.js
// Optional local picture track. No media request at all in a build without the file.
// The game keeps its own sound mix, captions, timing and single completion handler.
function nyVideoLayer(src, container) {
  if (!src) return null;
  const v = document.createElement('video');
  let closed = false,
    failed = false,
    elapsed = 0,
    stall = 0;

  function play() {
    if (closed || failed || document.hidden) return;
    try {
      v.play()?.catch(() => {
        if (!closed && !document.hidden) failed = true
      })
    } catch (_) {
      failed = true
    }
  }

  function visibility() {
    if (document.hidden) v.pause();
    else if (!closed && !v.ended) play()
  }

  function dispose() {
    if (closed) return;
    closed = true;
    document.removeEventListener('visibilitychange', visibility);
    v.onerror = null;
    v.pause();
    v.removeAttribute('src');
    v.load();
    v.remove()
  }
  v.id = 'nyCut';
  v.muted = v.defaultMuted = saveData.mute || false;
  v.playsInline = true;
  v.preload = 'auto';
  v.setAttribute('playsinline', '');
  v.setAttribute('webkit-playsinline', '');
  v.setAttribute('aria-hidden', 'true');
  v.onerror = () => {
    failed = true
  };
  v.hidden = true;
  container.prepend(v);
  document.addEventListener('visibilitychange', visibility);
  v.src = src;
  play();

  function tick(step) {
    if (closed || failed || v.error) return null;
    if (document.hidden) return elapsed;
    if (v.ended) return 20;
    if (v.readyState >= 2 && Number.isFinite(v.currentTime) && v.currentTime > elapsed + .0001) {
      elapsed = v.currentTime;
      stall = 0;
      v.hidden = false
    } else stall += step;
    return stall > 4 ? null : Math.min(19.99, elapsed)
  }
  return {
    tick,
    dispose
  }
}

;
