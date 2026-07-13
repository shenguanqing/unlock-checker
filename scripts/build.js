#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { services } = require('../src/services');
const packageJson = require('../package.json');

const root = path.join(__dirname, '..');

function buildPanel() {
    const rawBaseUrl = packageJson.config.rawBaseUrl.replace(/\/$/, '');
    const tiles = services.map((service) => `  - name: check-${service.id}
    title: ${service.panelTitle}
    icon: ${service.icon}
    backgroundColor: '${service.backgroundColor}'
    collapsed: true`).join('\n\n');

    const providers = services.map((service) => `  check-${service.id}:
    url: ${rawBaseUrl}/src/checks/${service.id}.js
    interval: 86400`).join('\n');

    const panel = `# 此文件由 npm run build 生成，请勿直接修改。
name: 🌐 连通性检测面板
desc: 流媒体解锁 / AI 服务
icon: https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Global.png
category: BLNF

tiles:
${tiles}

script-providers:
${providers}
`;

    fs.writeFileSync(path.join(root, 'override', 'panel.stoverride'), panel);
}

buildPanel();
console.log(`已生成包含 ${services.length} 个服务的 Stash 面板配置。`);
