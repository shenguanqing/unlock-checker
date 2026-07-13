'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { services } = require('../src/services');

const root = path.join(__dirname, '..');

test('服务 ID 唯一且对应源码与发布脚本完整', () => {
    const ids = services.map((service) => service.id);
    assert.equal(new Set(ids).size, ids.length);

    for (const id of ids) {
        assert.ok(fs.existsSync(path.join(root, 'src', 'checks', `${id}.js`)));
        assert.ok(fs.existsSync(path.join(root, 'override', 'scripts', `check-${id}.js`)));
    }
});

test('Stash 发布脚本来自唯一源码并使用发布运行时路径', () => {
    for (const { id } of services) {
        const source = fs.readFileSync(path.join(root, 'src', 'checks', `${id}.js`), 'utf8');
        const output = fs.readFileSync(path.join(root, 'override', 'scripts', `check-${id}.js`), 'utf8');
        const expectedBody = source.replace("require('../runtimes/node')", "require('./node-runtime')");
        assert.ok(output.endsWith(expectedBody));
    }
});

test('面板中的 tile 与 provider 使用同一服务 ID', () => {
    const panel = fs.readFileSync(path.join(root, 'override', 'panel.stoverride'), 'utf8');
    for (const { id } of services) {
        assert.ok(panel.includes(`- name: check-${id}`));
        assert.ok(panel.includes(`check-${id}:`));
        assert.ok(panel.includes(`/check-${id}.js`));
    }
    assert.ok(!panel.includes('check-disney.js'));
});
