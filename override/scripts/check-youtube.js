// 此文件由 npm run build 生成，请勿直接修改。

/**
 * YouTube Premium 解锁检测
 * 检测当前节点能否访问 YouTube Premium，并识别可用区域。
 *
 * 检测逻辑（与 Rust check_youtube_premium 完全对齐）：
 *   1. 请求 /premium?hl=en 页面
 *   2. 含"premium is not available in your country/region" → 不可用
 *   3. HTTP 2xx 且含 "youtube premium" / "ad-free" / `"browseId":"SPunlimited"` → 已解锁
 *   4. 地区码按优先级提取：
 *      a. legacy DOM 元素 id="country-code"（2~3 位）
 *      b. JSON 字段 "GL"（大写键）
 *      c. JSON 字段 "countryCode"
 *      d. JSON 字段 "country_code"（下划线）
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

// 候选正则按优先级排列，命中第一个即返回
const REGION_PATTERNS = [
    /id=["']country-code["'][^>]*>\s*([A-Za-z]{2,3})\s*</,
    /"GL"\s*:\s*"([A-Za-z]{2})"/,
    /"countryCode"\s*:\s*"([A-Za-z]{2})"/,
    /"country_code"\s*:\s*"([A-Za-z]{2})"/,
];

function extractRegion(body) {
    for (const pattern of REGION_PATTERNS) {
        const match = body.match(pattern);
        if (match) return match[1].trim().toUpperCase();
    }
    return null;
}

function determineStatus(httpStatus, lowerBody) {
    if (
        lowerBody.includes('youtube premium is not available in your country') ||
        lowerBody.includes('premium is not available in your country') ||
        lowerBody.includes('premium is not available in your region')
    ) {
        return 'No';
    }

    if (
        httpStatus >= 200 && httpStatus < 300 &&
        (
            lowerBody.includes('youtube premium') ||
            lowerBody.includes('ad-free') ||
            lowerBody.includes('"browseid":"spunlimited"')
        )
    ) {
        return 'Yes';
    }

    return 'Failed';
}

async function parseYouTubePremium() {
    return new Promise((resolve) => {
        $httpClient.get(
            {
                url: 'https://www.youtube.com/premium?hl=en',
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
                    'Accept-Language': 'en',
                },
            },
            (error, response, data) => {
                if (error || typeof data !== 'string') { resolve('连接失败'); return; }

                const httpStatus = response?.status ?? 0;
                const lower = data.toLowerCase();
                const status = determineStatus(httpStatus, lower);
                const countryCode = extractRegion(data);
                const regionLabel = countryCode ? `，${countryCodeToEmoji(countryCode)}${countryCode}` : '';

                if (status === 'Yes') { resolve(`已解锁${regionLabel}`); return; }
                if (status === 'No') { resolve('不可用'); return; }
                resolve('连接失败');
            }
        );
    });
}

(async () => {
    try {
        const content = await parseYouTubePremium();
        $done({ content });
    } catch (e) {
        console.log(`[YouTube Error] ${e?.message || JSON.stringify(e)}`);
        $done({ content: '连接失败' });
    }
})();
