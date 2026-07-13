// 此文件由 npm run build 生成，请勿直接修改。

/**
 * 哔哩哔哩解锁检测
 * 检测当前节点能否访问哔哩哔哩港澳台及大陆限定内容。
 *
 * 检测逻辑（与 Rust check_bilibili_hk_mc_tw / check_bilibili_china_mainland 完全对齐，
 * 两者并发执行后合并为单条输出）：
 *   - 港澳台：请求港澳台限定番剧播放接口（avid=18281381, ep_id=183799），code=0 则可用
 *   - 大陆：请求大陆限定番剧播放接口（avid=82846771, ep_id=307247），code=0 则可用
 *   - code=0 → 已解锁；code=-10403 → 不可用；其余（含请求异常）→ 连接失败
 */

var $httpClient, $done;

if (typeof module !== 'undefined' && module.exports) {
    ({ $httpClient, $done } = require('./node-runtime').createRuntime());
}

function fetchJson(url) {
    return new Promise((resolve) => {
        $httpClient.get({ url }, (error, response, data) => {
            if (error || !data) { resolve(null); return; }
            try { resolve(JSON.parse(data)); }
            catch { resolve(null); }
        });
    });
}

function codeToStatus(code) {
    if (code === 0) return '已解锁';
    if (code === -10403) return '不可用';
    return '连接失败';
}

/**
 * 检测哔哩哔哩港澳台内容的可用性。
 * 通过请求一个港澳台限定番剧的播放 URL 接口，根据响应 code 判断。
 */
async function checkBilibiliHKMCTW() {
    const data = await fetchJson(
        'https://api.bilibili.com/pgc/player/web/playurl?avid=18281381&cid=29892777&qn=0&type=&otype=json&ep_id=183799&fourk=1&fnver=0&fnval=16&module=bangumi'
    );
    const code = typeof data?.code === 'number' ? data.code : null;
    return code !== null ? codeToStatus(code) : '连接失败';
}

/**
 * 检测哔哩哔哩大陆限定内容的可用性。
 * 通过请求一个大陆限定番剧的播放 URL 接口，根据响应 code 判断。
 */
async function checkBilibiliMainland() {
    const data = await fetchJson(
        'https://api.bilibili.com/pgc/player/web/playurl?avid=82846771&qn=0&type=&otype=json&ep_id=307247&fourk=1&fnver=0&fnval=16&module=bangumi'
    );
    const code = typeof data?.code === 'number' ? data.code : null;
    return code !== null ? codeToStatus(code) : '连接失败';
}

async function parseBilibili() {
    // 两个地区检测互相独立，任一异常不影响另一个
    const [hkmctw, mainland] = await Promise.allSettled([
        checkBilibiliHKMCTW(),
        checkBilibiliMainland(),
    ]);

    const hkmctwStatus = hkmctw.status === 'fulfilled' ? hkmctw.value : '连接失败';
    const mainlandStatus = mainland.status === 'fulfilled' ? mainland.value : '连接失败';

    return `港澳台 ${hkmctwStatus} · 大陆 ${mainlandStatus}`;
}

(async () => {
    try {
        const content = await parseBilibili();
        $done({ content });
    } catch (e) {
        console.log(`[Bilibili Error] ${e?.message || JSON.stringify(e)}`);
        $done({ content: '连接失败' });
    }
})();
