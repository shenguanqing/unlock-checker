// 此文件由 npm run build 生成，请勿直接修改。

/**
 * Disney+ 解锁检测
 * 检测当前节点能否访问 Disney+，并识别可用 / 即将登陆区域。
 * 新版 BAMTech device → token → graphql 三步认证流程，取代旧版 registerDevice 单步调用。
 *
 * 检测逻辑（与 Rust check_disney_plus 完全对齐）：
 *   1. POST /devices 注册匿名设备，获取 assertion
 *      - HTTP 403 → 不可用（IP 被封禁）
 *      - 无法提取 assertion → 连接失败
 *   2. POST /token 用 assertion 换取 refresh_token
 *      - 响应含 "forbidden-location" / "403 ERROR" → 不可用（IP 被封禁）
 *      - 无法提取 refresh_token → 连接失败
 *   3. POST /graph/v1/device/graphql 执行 refreshToken mutation
 *   4. GET disneyplus.com 检查落地 URL 是否包含 preview/unavailable（真正内容不可用的信号）
 *   5. 综合 graphql 响应中的 countryCode / inSupportedLocation 及第 4 步结果判定：
 *      - countryCode 缺失 → 回退主页 region 字段，仍无则"不可用"
 *      - region === JP → 恒为已解锁（特例）
 *      - 第 4 步判定不可用 → 不可用
 *      - inSupportedLocation === false → 即将登陆
 *      - inSupportedLocation === true → 已解锁
 */

var $httpClient, $done;

if (typeof module !== 'undefined' && module.exports) {
    ({ $httpClient, $done } = require('./node-runtime').createRuntime());
}

const AUTH_HEADER = 'Bearer ZGlzbmV5JmJyb3dzZXImMS4wLjA.Cu56AgSfBTDag5NiRA81oLHkDZfu5L3CKadnefEAY84';

function countryCodeToEmoji(code) {
    if (!code) return '';
    code = code.toUpperCase().slice(0, 2);
    return String.fromCodePoint(...[...code].map(c => 127397 + c.charCodeAt(0)));
}

function regionLabel(code) {
    const upper = code.toUpperCase();
    return `${countryCodeToEmoji(upper)}${upper}`;
}

function post(url, headers, body) {
    return new Promise((resolve, reject) => {
        $httpClient.post({ url, headers, body }, (error, response, data) => {
            if (error) { reject(error); return; }
            resolve({ status: response?.status ?? 0, data: data || '' });
        });
    });
}

function get(url, headers) {
    return new Promise((resolve, reject) => {
        $httpClient.get({ url, headers }, (error, response, data) => {
            if (error) { reject(error); return; }
            resolve({ status: response?.status ?? 0, data: data || '', finalUrl: response?.url || url });
        });
    });
}

function toFormBody(obj) {
    return Object.entries(obj)
        .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
        .join('&');
}

function timeout(ms, label) {
    return new Promise((_, reject) => {
        const timer = setTimeout(() => reject(new Error(label || 'Timeout')), ms);
        timer?.unref?.();
    });
}

/** 从主页 HTML 中提取 "region":"XX" 字段，作为 graphql 失败时的兜底 */
async function fetchMainPageRegion() {
    try {
        const { data } = await get('https://www.disneyplus.com/', {});
        const match = data.match(/region"\s*:\s*"([^"]+)/);
        return match ? match[1] : null;
    } catch { return null; }
}

async function disneyRegionFromMainPage() {
    const region = await fetchMainPageRegion();
    if (!region) return null;
    return `已解锁，${regionLabel(region)}（来自主页）`;
}

async function checkDisneyPlus() {
    // 1. 注册匿名设备
    let deviceResp;
    try {
        deviceResp = await post(
            'https://disney.api.edge.bamgrid.com/devices',
            { authorization: AUTH_HEADER, 'content-type': 'application/json; charset=UTF-8' },
            JSON.stringify({
                deviceFamily: 'browser',
                applicationRuntime: 'chrome',
                deviceProfile: 'windows',
                attributes: {},
            })
        );
    } catch {
        return '连接失败';
    }

    if (deviceResp.status === 403) return '不可用（IP 被封禁）';

    const assertionMatch = deviceResp.data.match(/"assertion"\s*:\s*"([^"]+)/);
    const assertion = assertionMatch ? assertionMatch[1] : null;
    if (!assertion) return '连接失败（无法提取 assertion）';

    // 2. 用 assertion 换取 refresh_token
    let tokenResp;
    try {
        tokenResp = await post(
            'https://disney.api.edge.bamgrid.com/token',
            { authorization: AUTH_HEADER, 'content-type': 'application/x-www-form-urlencoded' },
            toFormBody({
                grant_type: 'urn:ietf:params:oauth:grant-type:token-exchange',
                latitude: '0',
                longitude: '0',
                platform: 'browser',
                subject_token: assertion,
                subject_token_type: 'urn:bamtech:params:oauth:token-type:device',
            })
        );
    } catch {
        return '连接失败';
    }

    if (tokenResp.data.includes('forbidden-location') || tokenResp.data.includes('403 ERROR')) {
        return '不可用（IP 被封禁）';
    }

    let refreshToken = null;
    try {
        refreshToken = JSON.parse(tokenResp.data)?.refresh_token ?? null;
    } catch {
        const match = tokenResp.data.match(/"refresh_token"\s*:\s*"([^"]+)/);
        refreshToken = match ? match[1] : null;
    }
    if (!refreshToken) return '连接失败（无法提取 refresh token）';

    // 3. 执行 refreshToken graphql mutation
    const graphqlPayload = JSON.stringify({
        query: 'mutation refreshToken($input: RefreshTokenInput!) { refreshToken(refreshToken: $input) { activeSession { sessionId } } }',
        variables: { input: { refreshToken } },
    });

    let graphqlResp;
    try {
        graphqlResp = await post(
            'https://disney.api.edge.bamgrid.com/graph/v1/device/graphql',
            { authorization: AUTH_HEADER, 'content-type': 'application/json' },
            graphqlPayload
        );
    } catch {
        return '连接失败';
    }

    // 4. 检测预览/不可用落地页
    let isUnavailable = true;
    try {
        const preview = await get('https://disneyplus.com', {});
        const finalUrl = preview.finalUrl || '';
        isUnavailable = finalUrl.includes('preview') || finalUrl.includes('unavailable');
    } catch {
        isUnavailable = true;
    }

    const graphqlBody = graphqlResp.data;
    if (!graphqlBody || graphqlResp.status >= 400) {
        const fallback = await disneyRegionFromMainPage();
        if (fallback) return fallback;
        return '连接失败（GraphQL 错误）';
    }

    const regionMatch = graphqlBody.match(/"countryCode"\s*:\s*"([^"]+)/);
    const regionCode = regionMatch ? regionMatch[1] : null;
    const supportedMatch = graphqlBody.match(/"inSupportedLocation"\s*:\s*(false|true)/);
    const inSupportedLocation = supportedMatch ? supportedMatch[1] === 'true' : null;

    if (!regionCode) {
        const fallback = await disneyRegionFromMainPage();
        if (fallback) return fallback;
        return '不可用';
    }

    const region = regionCode.toUpperCase();

    // 特例：日本恒为已解锁
    if (region === 'JP') return `已解锁，${regionLabel(region)}`;

    if (isUnavailable) return '不可用';

    if (inSupportedLocation === false) return `即将登陆，${regionLabel(region)}`;
    if (inSupportedLocation === true) return `已解锁，${regionLabel(region)}`;
    return `连接失败（区域状态未知：${region}）`;
}

async function parseDisney() {
    try {
        return await Promise.race([checkDisneyPlus(), timeout(20000, '检测超时')]);
    } catch (e) {
        if (e?.message === '检测超时') return '检测超时';
        return '连接失败';
    }
}

(async () => {
    try {
        const content = await parseDisney();
        $done({ content });
    } catch (e) {
        console.log(`[Disney+ Error] ${e?.message || JSON.stringify(e)}`);
        $done({ content: '连接失败' });
    }
})();
