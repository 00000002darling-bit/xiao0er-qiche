#!/usr/bin/env python3
"""把多文件源码重新打包成单文件 HTML（改完源码后跑这个）。
音频/贴图会以 data URI 注入 window.__AUDIO_FILES / citySheets，仍然是单文件自包含。"""
import re, json, base64, pathlib, mimetypes

ROOT = pathlib.Path(__file__).resolve().parent.parent
html = (ROOT/'index.html').read_text(encoding='utf-8')

# 1) CSS 内联
css = (ROOT/'css'/'style.css').read_text(encoding='utf-8')
html = html.replace('<link rel="stylesheet" href="css/style.css">', '<style>\n'+css+'\n</style>')

# 2) 音频 -> data URI 映射表
audio = {}
for p in sorted((ROOT/'assets'/'audio').iterdir()):
    if p.suffix not in ('.mp3', '.wav'):
        continue
    mime = mimetypes.guess_type(p.name)[0] or 'audio/mpeg'
    audio[p.name] = f'data:{mime};base64,' + base64.b64encode(p.read_bytes()).decode()
audio_js = '<script>window.__AUDIO_FILES=' + json.dumps(audio) + ';</script>'

# 3) JS 内联（保持原顺序）
def inline_js(m):
    src = m.group(1)
    text = (ROOT/src).read_text(encoding='utf-8')
    if src == 'src/00_assets.js':               # 贴图回填成 data URI
        for p in (ROOT/'assets'/'city').glob('*.webp'):
            b64 = base64.b64encode(p.read_bytes()).decode()
            text = text.replace(f'assets/city/{p.name}', f'data:image/webp;base64,{b64}')
    return '<script>\n'+text+'\n</script>'

first = re.search(r'<script src="[^"]+"></script>', html)
html = html[:first.start()] + audio_js + '\n' + html[first.start():]
html = re.sub(r'<script src="([^"]+)"></script>', inline_js, html)

out = ROOT/'dist'/'小零二骑车_单文件.html'
out.parent.mkdir(exist_ok=True)
out.write_text(html, encoding='utf-8')
print(f'built {out}  {out.stat().st_size/1024/1024:.2f} MB')
