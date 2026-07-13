// 此文件由 npm run build 生成，请勿直接修改。

/**
 * Netflix 解锁检测
 * 检测当前节点能否访问 Netflix，并识别可用区域。
 *
 * 检测逻辑（与 Rust check_netflix 完全对齐）：
 *   1. CDN 快速路径：请求 api.fast.com 端点，有地区信息则直接返回
 *      - 只有 CDN 返回有效地区时才直接返回，403/解析失败均继续标题检测
 *   2. 依次请求两个测试标题（81280792 / 70143836）
 *      - 均 404 → 仅自制剧
 *      - 任一 403 → 不可用
 *      - 200/301 → 完全解锁，通过标题 80018499 的重定向头提取地区
 */

var $httpClient, $done;

if (typeof module !== 'undefined' && module.exports) {
    ({ $httpClient, $done } = require('./node-runtime').createRuntime());
}

const REQUEST_HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    'Accept-Language': 'en',
};

function countryCodeToEmoji(code) {
    if (!code) return '';
    code = code.toUpperCase().slice(0, 2);
    return String.fromCodePoint(...[...code].map(c => 127397 + c.charCodeAt(0)));
}

function get(url, options) {
    return new Promise((resolve, reject) => {
        $httpClient.get({ url, headers: REQUEST_HEADERS, ...options }, (error, response, data) => {
            if (error) reject(error);
            else resolve({ response, data: data || '' });
        });
    });
}

// CDN 快速路径
async function checkCDN() {
    try {
        const { data } = await get(
            'https://api.fast.com/netflix/speedtest/v2?https=true&token=YXNkZmFzZGxmbnNkYWZoYXNkZmhrYWxm&urlCount=5'
        );
        let json;
        try { json = JSON.parse(data); } catch { return null; }

        const country = json?.targets?.[0]?.location?.country;
        if (country) return { status: 'ok', region: country.toUpperCase() };
        return null;
    } catch { return null; }
}

// 检测单个标题页状态码
function checkTitle(filmId) {
    return new Promise((resolve) => {
        $httpClient.get(
            { url: `https://www.netflix.com/title/${filmId}`, headers: REQUEST_HEADERS },
            (error, response) => {
                if (error) { resolve(-1); return; }
                resolve(response.status);
            }
        );
    });
}

// 通过重定向头提取地区，请求成功但无 Location 时回退 US。
async function getRegionFromRedirect() {
    try {
        const { response } = await get('https://www.netflix.com/title/80018499');
        const location = response.headers?.location || response.headers?.Location || '';
        const parts = location.split('/');
        if (parts.length >= 4) {
            const code = (parts[3].split('-')[0] || 'us').toLowerCase();
            return { region: code };
        }
        return { region: 'us' };
    } catch { return { failed: true }; }
}

async function parseNetflix() {
    // 1. CDN 快速路径
    const cdn = await checkCDN();
    if (cdn?.status === 'ok') {
        const emoji = countryCodeToEmoji(cdn.region);
        return `已完整解锁，${emoji}${cdn.region}`;
    }

    // 2. 依次请求，任一请求失败即结束
    const s1 = await checkTitle(81280792);
    if (s1 === -1) return '连接失败';
    const s2 = await checkTitle(70143836);
    if (s2 === -1) return '连接失败';
    // 先判断"仅自制剧"，再判断"不可用"
    if (s1 === 404 && s2 === 404) return '仅自制剧';
    if (s1 === 403 || s2 === 403) return '不可用';

    if (s1 === 200 || s1 === 301 || s2 === 200 || s2 === 301) {
        const redirect = await getRegionFromRedirect();
        if (redirect.failed) return '已完整解锁（无法获取地区）';
        const emoji = countryCodeToEmoji(redirect.region);
        return `已完整解锁，${emoji}${redirect.region.toUpperCase()}`;
    }

    return '连接失败';
}

(async () => {
    try {
        const content = await parseNetflix();
        $done({ content });
    } catch (e) {
        console.log(`[Netflix Error] ${e?.message || JSON.stringify(e)}`);
        $done({ content: '连接失败' });
    }
})();
