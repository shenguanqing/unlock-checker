/**
 * Muse AI 访问检测
 * 检测当前节点能否访问 Muse AI（muse.ai），并通过 Cloudflare trace 获取出口地区。
 *
 * 检测逻辑：
 *   1. 请求 https://muse.ai 与 https://www.cloudflare.com/cdn-cgi/trace（获取 loc 国家码）
 *   2. 若被重定向至 auth.muse.ai 或响应包含 Meta aymh 反爬网关特征 → 需人机验证
 *   3. HTTP 2xx → 已解锁
 *   4. HTTP 403 / 451 → 不可用
 *   5. 其余情况 → 连接失败
 */

var $httpClient, $done;

if (typeof module !== 'undefined' && module.exports) {
    ({ $httpClient, $done } = require('../runtimes/node').createRuntime());
}

const MUSE_URL = 'https://muse.ai';
const TRACE_URL = 'https://www.cloudflare.com/cdn-cgi/trace';
const AYMH_ERROR_MARKERS = [
    'Sorry, something went wrong',
    'static.facebook.com/images/logos',
];

function countryCodeToEmoji(code) {
    if (!code) return '';
    code = code.toUpperCase().slice(0, 2);
    return String.fromCodePoint(...[...code].map((c) => 127397 + c.charCodeAt(0)));
}

function isAuthHost(url) {
    if (!url) return false;
    try {
        return new URL(url, MUSE_URL).hostname === 'auth.muse.ai';
    } catch {
        return false;
    }
}

function getRegion() {
    return new Promise((resolve) => {
        $httpClient.get({ url: TRACE_URL }, (error, _response, data) => {
            if (error || typeof data !== 'string') {
                resolve(null);
                return;
            }
            for (const line of data.split('\n')) {
                if (line.startsWith('loc=')) {
                    const code = line.slice(4).trim().toUpperCase();
                    resolve(/^[A-Z]{2}$/.test(code) ? code : null);
                    return;
                }
            }
            resolve(null);
        });
    });
}

function checkMuseStatus() {
    return new Promise((resolve) => {
        $httpClient.get({ url: MUSE_URL }, (error, response, data) => {
            if (error || !response) {
                resolve('连接失败');
                return;
            }

            const status = response.status ?? 0;
            const body = typeof data === 'string' ? data : '';
            const finalUrl = response.url || response.headers?.location || response.headers?.Location || '';
            const behindAntiBot = isAuthHost(finalUrl) || AYMH_ERROR_MARKERS.some((marker) => body.includes(marker));

            if (behindAntiBot) {
                resolve('需人机验证');
                return;
            }
            if (status >= 200 && status < 300) {
                resolve('已解锁');
                return;
            }
            if (status === 403 || status === 451) {
                resolve('不可用');
                return;
            }
            resolve('连接失败');
        });
    });
}

async function parseMuse() {
    const [status, locCode] = await Promise.all([checkMuseStatus(), getRegion()]);
    if (status === '连接失败') return status;
    const regionLabel = locCode ? `，${countryCodeToEmoji(locCode)}${locCode}` : '';
    return `${status}${regionLabel}`;
}

(async () => {
    try {
        const content = await parseMuse();
        $done({ content });
    } catch (e) {
        console.log(`[Muse AI Error] ${e?.message || JSON.stringify(e)}`);
        $done({ content: '连接失败' });
    }
})();
