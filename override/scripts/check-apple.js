// 此文件由 npm run build 生成，请勿直接修改。

/**
 * Apple 区域检测
 *
 * 检测对象：gspe1-ssl.ls.apple.com/pep/gcc 是 Apple 用于 iOS/macOS 系统区域协商
 * （Setup Assistant 等场景使用的 "GCC, Government/Geo Configurable Country" 接口），
 * 返回值即当前出口 IP 被 Apple 判定所在的国家/地区二字码。
 * 它反映的是 Apple 生态整体的地区判定（与 App Store / Apple ID 商店地区强相关），
 * 而不是 Apple Music 或 Apple TV+ 订阅内容库的实际可用性 —— 两者通常一致，
 * 但不能保证在所有情况下完全等价。不直接请求 apple.com 首页，因为首页无地区限制、
 * 访问成功与否无法反映任何区域信息。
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

$httpClient.get({ url: 'https://gspe1-ssl.ls.apple.com/pep/gcc' }, function(err, res, data) {
    if (!err && data && data.trim().length === 2) {
        const region = data.trim().toUpperCase();
        const emoji = countryCodeToEmoji(region);
        $done({ content: `${emoji}${region}` });
    } else {
        $done({ content: '检测失败，请刷新' });
    }
});
