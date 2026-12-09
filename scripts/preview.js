#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { services } = require('../src/services');

const root = path.join(__dirname, '..');

const SAMPLE_OUTPUTS = {
    apple: '🇺🇸US',
    netflix: '已完整解锁，🇺🇸US',
    disneyplus: '已解锁，🇺🇸US',
    primevideo: '已解锁，🇺🇸US',
    youtube: '已解锁，🇺🇸US',
    tiktok: '已解锁，🇺🇸US',
    bilibili: '港澳台 不可用 · 大陆 已解锁',
    spotify: '已解锁，🇺🇸US',
    chatgpt: 'Web + iOS 已解锁，🇺🇸US',
    gemini: '已解锁，🇺🇸USA',
    claude: '已解锁，🇺🇸US',
    muse: '已解锁，🇺🇸US',
};

function buildPreviewHtml() {
    const initialData = services.map((s) => ({
        id: s.id,
        name: s.name,
        panelTitle: s.panelTitle,
        icon: s.icon,
        backgroundColor: s.backgroundColor,
        sample: SAMPLE_OUTPUTS[s.id] || '已解锁，🇺🇸US',
    }));

    return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Stash 面板配色预览 - Unlock Checker</title>
  <style>
    :root {
      --bg: #f3f4f6;
      --card-bg: #ffffff;
      --text: #111827;
      --muted: #6b7280;
      --border: #e5e7eb;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px 16px 48px;
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Helvetica Neue", sans-serif;
      background: var(--bg);
      color: var(--text);
    }
    .layout {
      max-width: 980px;
      margin: 0 auto;
      display: grid;
      grid-template-columns: 390px 1fr;
      gap: 24px;
      align-items: start;
    }
    @media (max-width: 860px) {
      .layout { grid-template-columns: 1fr; justify-items: center; }
    }
    .phone-frame {
      width: 390px;
      background: #f5f5f7;
      border-radius: 28px;
      padding: 16px 14px 20px;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.12);
      border: 1px solid rgba(0, 0, 0, 0.08);
    }
    .phone-frame.dark {
      background: #1c1c1e;
      border-color: rgba(255, 255, 255, 0.08);
    }
    .phone-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 14px;
      padding: 0 4px;
      font-size: 15px;
      font-weight: 600;
    }
    .phone-frame.dark .phone-header { color: #f5f5f7; }
    .theme-btn {
      border: 1px solid var(--border);
      background: #fff;
      color: #111827;
      border-radius: 999px;
      padding: 4px 10px;
      font-size: 12px;
      cursor: pointer;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 10px;
    }
    .tile {
      position: relative;
      border-radius: 14px;
      padding: 10px;
      min-height: 92px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      color: #ffffff;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
      background-image: linear-gradient(180deg, rgba(255, 255, 255, 0.08), rgba(0, 0, 0, 0.08));
      overflow: hidden;
    }
    .tile img {
      width: 22px;
      height: 22px;
      object-fit: contain;
      display: block;
    }
    .tile-text { margin-top: 8px; }
    .tile-title {
      font-size: 13px;
      font-weight: 600;
      line-height: 1.25;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      text-shadow: 0 1px 2px rgba(0, 0, 0, 0.15);
    }
    .tile-sub {
      margin-top: 2px;
      font-size: 10.5px;
      line-height: 1.25;
      opacity: 0.92;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .editor {
      width: 100%;
      background: var(--card-bg);
      border-radius: 16px;
      padding: 18px;
      border: 1px solid var(--border);
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04);
    }
    .editor-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12px;
      gap: 12px;
      flex-wrap: wrap;
    }
    .editor h2 { margin: 0; font-size: 16px; }
    .actions { display: flex; gap: 8px; }
    .btn {
      border: 1px solid var(--border);
      background: #fff;
      color: var(--text);
      border-radius: 8px;
      padding: 6px 12px;
      font-size: 13px;
      cursor: pointer;
    }
    .btn.primary {
      background: #111827;
      color: #fff;
      border-color: #111827;
    }
    .rows {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
      gap: 10px;
    }
    .row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 8px 10px;
      border: 1px solid var(--border);
      border-radius: 10px;
      font-size: 13px;
    }
    .row-left {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }
    .row-left img { width: 18px; height: 18px; object-fit: contain; }
    .row-controls { display: flex; align-items: center; gap: 6px; }
    .hex-input {
      width: 76px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 12px;
      padding: 4px 6px;
      border: 1px solid var(--border);
      border-radius: 6px;
    }
    input[type="color"] {
      width: 28px;
      height: 28px;
      padding: 0;
      border: none;
      background: transparent;
      cursor: pointer;
    }
    .tip {
      margin: 12px 0 0;
      font-size: 12px;
      color: var(--muted);
    }
  </style>
</head>
<body>
  <div class="layout">
    <div class="phone-frame" id="phoneFrame">
      <div class="phone-header">
        <span>第三方服务（Stash 预览）</span>
        <button class="theme-btn" id="toggleTheme">切换深色背景</button>
      </div>
      <div class="grid" id="tileGrid"></div>
    </div>

    <div class="editor">
      <div class="editor-head">
        <h2>实时调色板（可直接修改预览）</h2>
        <div class="actions">
          <button class="btn" id="resetBtn">重置默认</button>
          <button class="btn primary" id="copyBtn">复制配色 JSON</button>
        </div>
      </div>
      <div class="rows" id="colorRows"></div>
      <p class="tip">提示：调整右侧颜色后，左侧手机面板会实时刷新；确认满意后可复制配色更新 <code>src/services.js</code>，再运行 <code>npm run build</code>。</p>
    </div>
  </div>

  <script>
    const INITIAL_SERVICES = ${JSON.stringify(initialData, null, 2)};
    const state = INITIAL_SERVICES.map((item) => ({ ...item }));

    const tileGrid = document.getElementById('tileGrid');
    const colorRows = document.getElementById('colorRows');
    const phoneFrame = document.getElementById('phoneFrame');
    const toggleTheme = document.getElementById('toggleTheme');
    const resetBtn = document.getElementById('resetBtn');
    const copyBtn = document.getElementById('copyBtn');

    function renderGrid() {
      tileGrid.innerHTML = state.map((s) => \`
        <div class="tile" style="background-color: \${s.backgroundColor}">
          <img src="\${s.icon}" alt="\${s.name}" />
          <div class="tile-text">
            <div class="tile-title">\${s.panelTitle}</div>
            <div class="tile-sub">\${s.sample}</div>
          </div>
        </div>
      \`).join('');
    }

    function renderRows() {
      colorRows.innerHTML = state.map((s, idx) => \`
        <div class="row">
          <div class="row-left">
            <img src="\${s.icon}" alt="\${s.name}" />
            <span>\${s.name}</span>
          </div>
          <div class="row-controls">
            <input type="color" value="\${s.backgroundColor}" data-idx="\${idx}" />
            <input type="text" class="hex-input" value="\${s.backgroundColor}" data-idx="\${idx}" />
          </div>
        </div>
      \`).join('');

      colorRows.querySelectorAll('input[type="color"]').forEach((el) => {
        el.addEventListener('input', (e) => {
          const idx = Number(e.target.dataset.idx);
          state[idx].backgroundColor = e.target.value;
          const hexInput = colorRows.querySelector(\`input.hex-input[data-idx="\${idx}"]\`);
          if (hexInput) hexInput.value = e.target.value;
          renderGrid();
        });
      });

      colorRows.querySelectorAll('input.hex-input').forEach((el) => {
        el.addEventListener('input', (e) => {
          const val = e.target.value.trim();
          if (/^#[0-9a-fA-F]{6}$/.test(val)) {
            const idx = Number(e.target.dataset.idx);
            state[idx].backgroundColor = val;
            const colorInput = colorRows.querySelector(\`input[type="color"][data-idx="\${idx}"]\`);
            if (colorInput) colorInput.value = val;
            renderGrid();
          }
        });
      });
    }

    toggleTheme.addEventListener('click', () => {
      const dark = phoneFrame.classList.toggle('dark');
      toggleTheme.textContent = dark ? '切换浅色背景' : '切换深色背景';
    });

    resetBtn.addEventListener('click', () => {
      INITIAL_SERVICES.forEach((s, idx) => { state[idx].backgroundColor = s.backgroundColor; });
      renderGrid();
      renderRows();
    });

    copyBtn.addEventListener('click', async () => {
      const map = Object.fromEntries(state.map((s) => [s.id, s.backgroundColor]));
      await navigator.clipboard.writeText(JSON.stringify(map, null, 2));
      copyBtn.textContent = '已复制';
      setTimeout(() => { copyBtn.textContent = '复制配色 JSON'; }, 1500);
    });

    renderGrid();
    renderRows();
  </script>
</body>
</html>
`;
}

const outPath = path.join(root, 'preview.html');
fs.writeFileSync(outPath, buildPreviewHtml());
console.log(`已生成本地预览页面：${outPath}`);
