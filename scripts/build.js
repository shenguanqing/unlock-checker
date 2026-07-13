#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { services } = require('../src/services');
const packageJson = require('../package.json');

const root = path.join(__dirname, '..');
const checksDirectory = path.join(root, 'src', 'checks');
const outputDirectory = path.join(root, 'override', 'scripts');
const generatedNotice = '// 此文件由 npm run build 生成，请勿直接修改。\n\n';

function buildCheckScripts() {
    fs.mkdirSync(outputDirectory, { recursive: true });
    const expectedFiles = new Set(services.map((service) => `check-${service.id}.js`));

    for (const file of fs.readdirSync(outputDirectory)) {
        if (file.startsWith('check-') && file.endsWith('.js') && !expectedFiles.has(file)) {
            fs.unlinkSync(path.join(outputDirectory, file));
        }
    }

    for (const service of services) {
        const sourcePath = path.join(checksDirectory, `${service.id}.js`);
        const outputPath = path.join(outputDirectory, `check-${service.id}.js`);
        const source = fs.readFileSync(sourcePath, 'utf8');
        const nodeRequire = "require('../runtimes/node')";
        if (!source.includes(nodeRequire)) {
            throw new Error(`${sourcePath} 缺少 Node 运行时入口`);
        }
        const output = source.replace(nodeRequire, "require('./node-runtime')");
        fs.writeFileSync(outputPath, generatedNotice + output);
    }

    const runtime = fs.readFileSync(path.join(root, 'src', 'runtimes', 'node.js'), 'utf8');
    fs.writeFileSync(path.join(outputDirectory, 'node-runtime.js'), generatedNotice + runtime);
}

function buildPanel() {
    const rawBaseUrl = packageJson.config.rawBaseUrl.replace(/\/$/, '');
    const tiles = services.map((service) => `  - name: check-${service.id}
    title: ${service.panelTitle}
    icon: ${service.icon}
    backgroundColor: '${service.backgroundColor}'
    collapsed: true`).join('\n\n');

    const providers = services.map((service) => `  check-${service.id}:
    url: ${rawBaseUrl}/override/scripts/check-${service.id}.js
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

buildCheckScripts();
buildPanel();
console.log(`已生成 ${services.length} 个 Stash 检测脚本和面板配置。`);
