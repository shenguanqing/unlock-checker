'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { services } = require('../src/services');

const root = path.join(__dirname, '..');

test('服务 ID 唯一且对应检测源码完整', () => {
    const ids = services.map((service) => service.id);
    assert.equal(new Set(ids).size, ids.length);

    for (const id of ids) {
        assert.ok(fs.existsSync(path.join(root, 'src', 'checks', `${id}.js`)));
    }
});

test('面板中的 tile 与 provider 直接引用同一服务源码', () => {
    const panel = fs.readFileSync(path.join(root, 'override', 'panel.stoverride'), 'utf8');
    for (const { id } of services) {
        assert.ok(panel.includes(`- name: check-${id}`));
        assert.ok(panel.includes(`check-${id}:`));
        assert.ok(panel.includes(`/src/checks/${id}.js`));
    }
    assert.ok(!panel.includes('/override/scripts/'));
});
