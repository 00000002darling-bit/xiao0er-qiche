# 小零二骑车历险记 · 昼夜奇遇

作者：抖音夜无静

## 在线预览
https://00000002darling-bit.github.io/xiao0er-qiche/

## 这一版

- 游戏本体：v0.6.12 / build 34（解包后的多文件源码，可直接改）
- 新增：设置面板里的「兑换码」一栏
  - `02天下第一` → 解锁全部装备（车库 14 件 + 城市车队 5 伙伴 / 11 载具 / 9 装饰，金币 999999）
  - 其他兑换码见 `src/65_redeem.js`
- 已移除旧的 `cheat.js` 外挂脚本

## 目录

```
index.html      入口
css/            样式
src/            58 个游戏模块
logic/          6 个纯逻辑模块
assets/         立绘 webp + 音频 mp3/wav
vendor/         three.js r160
tools/build.py  多文件 -> 单文件（可选）
```

## 本地运行

```bash
python3 -m http.server 8765
# 打开 http://127.0.0.1:8765/index.html
```
