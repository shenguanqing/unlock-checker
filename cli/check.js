#!/usr/bin/env node
'use strict';

const { execFile } = require('node:child_process');
const path = require('node:path');
const { promisify } = require('node:util');
const { services } = require('../src/services');

const execFileAsync = promisify(execFile);
const aliases = new Map([
    ['disney', 'disneyplus'],
    ['prime', 'primevideo'],
    ['youtube-premium', 'youtube'],
    ['ytb', 'youtube'],
    ['muse-ai', 'muse'],
]);

function displayWidth(text) {
    const wideCharacter = /[\u1100-\u115F\u2329\u232A\u2E80-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFE10-\uFE19\uFE30-\uFE6F\uFF00-\uFF60\uFFE0-\uFFE6]/u;
    return [...text].reduce((width, character) => width + (wideCharacter.test(character) ? 2 : 1), 0);
}

function padEnd(text, targetWidth) {
    return text + ' '.repeat(Math.max(0, targetWidth - displayWidth(text)));
}

async function runCheck(service) {
    const file = path.join(__dirname, '..', 'src', 'checks', `${service.id}.js`);
    try {
        const { stdout } = await execFileAsync(process.execPath, [file], {
            env: process.env,
            timeout: 90_000,
        });
        return { service, result: stdout.trim() || '无输出', failed: false };
    } catch (error) {
        const detail = error.stderr?.trim() || error.message;
        return { service, result: `执行失败：${detail}`, failed: true };
    }
}

function findService(input) {
    const id = aliases.get(input) || input;
    return services.find((service) => service.id === id);
}

function printUsage() {
    console.log(`用法：
  ucheck <service|all>
  unlock-check <service|all>
  node cli/check.js <service|all>

可用服务：
  ${services.map((service) => service.id).join(', ')}`);
}

async function main(args = process.argv.slice(2)) {
    const target = (args[0] || 'all').toLowerCase();
    if (target === '--help' || target === '-h' || target === 'help') {
        printUsage();
        return [];
    }

    if (target !== 'all') {
        const service = findService(target);
        if (!service) {
            printUsage();
            throw new Error(`未知服务：${target}`);
        }
        const result = await runCheck(service);
        console.log(result.result);
        if (result.failed) process.exitCode = 1;
        return [result];
    }

    console.log('\n🔍 正在检测流媒体与 AI 服务连通性...\n');
    const results = await Promise.all(services.map(runCheck));
    for (const { service, result } of results) {
        console.log(`${padEnd(service.name, 14)} ${result}`);
    }
    console.log('\n✅ 检测完成。\n');
    if (results.some((result) => result.failed)) process.exitCode = 1;
    return results;
}

if (require.main === module) {
    main().catch((error) => {
        console.error(error.message || error);
        process.exitCode = 1;
    });
}

module.exports = { findService, main, runCheck };
