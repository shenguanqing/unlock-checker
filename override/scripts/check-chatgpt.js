// 此文件由 npm run build 生成，请勿直接修改。

/**
 * ChatGPT 访问检测
 * 检测当前节点能否访问 ChatGPT Web 及 iOS 端，并识别落地区域。
 *
 * 检测逻辑（与 Rust check_chatgpt_combined 完全对齐）：
 *   1. 通过 chat.openai.com/cdn-cgi/trace 获取落地国家码
 *   2. Web 端：请求 api.openai.com/compliance/cookie_requirements
 *      - 含 "unsupported_country" → 不支持的国家/地区
 *   3. iOS 端：请求 ios.chat.openai.com
 *      - 含完整特征句 "request is not allowed. please try again later." → 可用
 *      - 含 "disallowed isp"         → ISP 不支持
 *      - 含 "have been blocked"      → 已封锁
 *   4. 合并输出时保留 Web 和 iOS 两端独立状态，避免一端成功掩盖另一端异常
 */

var $httpClient, $done;

if (typeof module !== 'undefined' && module.exports) {
    ({ $httpClient, $done } = require('./node-runtime').createRuntime());
}

function countryCodeToEmoji(code) {
    if (!code) return '';
    code = code.toUpperCase().slice(0, 2);
    return String.fromCodePoint(...[...code].map(c => 127397 + c.charCodeAt(0)));
}

function get(url) {
    return new Promise((resolve, reject) => {
        $httpClient.get({ url }, (error, response, data) => {
            if (error) reject(error);
            else resolve({ response, data: data || '' });
        });
    });
}

async function getRegion() {
    try {
        const { data } = await get('https://chat.openai.com/cdn-cgi/trace');
        const map = {};
        data.split('\n').forEach(line => {
            const idx = line.indexOf('=');
            if (idx !== -1) map[line.slice(0, idx)] = line.slice(idx + 1).trim();
        });
        return map.loc ? map.loc.toUpperCase() : null;
    } catch { return null; }
}

async function checkWeb() {
    try {
        const { data } = await get('https://api.openai.com/compliance/cookie_requirements');
        return data.toLowerCase().includes('unsupported_country') ? 'Unsupported Country/Region' : 'Yes';
    } catch { return 'Failed'; }
}

async function checkiOS() {
    try {
        const { data } = await get('https://ios.chat.openai.com/');
        const body = data.toLowerCase();
        if (body.includes('you may be connected to a disallowed isp')) return 'Disallowed ISP';
        if (body.includes('request is not allowed. please try again later.')) return 'Yes';
        if (body.includes('sorry, you have been blocked')) return 'Blocked';
        return 'Failed';
    } catch { return 'Failed'; }
}

async function parseChatGPT() {
    const locCode = await getRegion();
    const iosStatus = await checkiOS();
    const webStatus = await checkWeb();

    const regionLabel = locCode ? `，${countryCodeToEmoji(locCode)}${locCode}` : '';
    if (webStatus === 'Yes' && iosStatus === 'Yes') {
        return `Web + iOS 已解锁${regionLabel}`;
    }

    const statusLabels = {
        Yes: '已解锁',
        'Unsupported Country/Region': '不支持当前国家/地区',
        'Disallowed ISP': 'ISP 不支持',
        Blocked: '已封锁',
        Failed: '连接失败',
    };

    return `Web ${statusLabels[webStatus]} · iOS ${statusLabels[iosStatus]}${regionLabel}`;
}

(async () => {
    try {
        const content = await parseChatGPT();
        $done({ content });
    } catch (e) {
        console.log(`[ChatGPT Error] ${e?.message || JSON.stringify(e)}`);
        $done({ content: '连接失败' });
    }
})();
