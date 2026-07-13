// 此文件由 npm run build 生成，请勿直接修改。

/**
 * Gemini 访问检测
 * 检测当前节点能否访问 Gemini，并识别落地区域。
 *
 * 检测逻辑（与 Rust check_gemini 完全对齐）：
 *   1. 请求 gemini.google.com 页面源码
 *   2. 定位标记 ',2,1,200,"' 后提取 3 位大写字母（alpha-3 国家码）
 *   3. 对照封锁列表（CHN RUS BLR CUB IRN PRK SYR HKG MAC）判断可用性
 *   4. 使用完整 ISO-3166 alpha-3 → alpha-2 映射生成 emoji，地区文本保留 alpha-3
 */

var $httpClient, $done;

if (typeof module !== 'undefined' && module.exports) {
    ({ $httpClient, $done } = require('./node-runtime').createRuntime());
}

const BLOCKED_CODES = new Set(['CHN', 'RUS', 'BLR', 'CUB', 'IRN', 'PRK', 'SYR', 'HKG', 'MAC']);
const REGION_MARKER = ',2,1,200,"';

// 完整 ISO-3166-1 国家码集合。
// 每项固定为 3 位 alpha-3 + 2 位 alpha-2，紧凑存储以减小面板脚本体积。
const ISO_CODE_PAIRS = 'AFGAF ALAAX ALBAL DZADZ ASMAS ANDAD AGOAO AIAAI ATAAQ ATGAG ARGAR ARMAM ABWAW AUSAU AUTAT AZEAZ BHSBS BHRBH BGDBD BRBBB BLRBY BELBE BLZBZ BENBJ BMUBM BTNBT BOLBO BESBQ BIHBA BWABW BVTBV BRABR IOTIO BRNBN BGRBG BFABF BDIBI CPVCV KHMKH CMRCM CANCA CYMKY CAFCF TCDTD CHLCL CHNCN CXRCX CCKCC COLCO COMKM COGCG CODCD COKCK CRICR CIVCI HRVHR CUBCU CUWCW CYPCY CZECZ DNKDK DJIDJ DMADM DOMDO ECUEC EGYEG SLVSV GNQGQ ERIER ESTEE SWZSZ ETHET FLKFK FROFO FJIFJ FINFI FRAFR GUFGF PYFPF ATFTF GABGA GMBGM GEOGE DEUDE GHAGH GIBGI GRCGR GRLGL GRDGD GLPGP GUMGU GTMGT GGYGG GINGN GNBGW GUYGY HTIHT HMDHM VATVA HNDHN HKGHK HUNHU ISLIS INDIN IDNID IRNIR IRQIQ IRLIE IMNIM ISRIL ITAIT JAMJM JPNJP JEYJE JORJO KAZKZ KENKE KIRKI PRKKP KORKR KWTKW KGZKG LAOLA LVALV LBNLB LSOLS LBRLR LBYLY LIELI LTULT LUXLU MACMO MDGMG MWIMW MYSMY MDVMV MLIML MLTMT MHLMH MTQMQ MRTMR MUSMU MYTYT MEXMX FSMFM MDAMD MCOMC MNGMN MNEME MSRMS MARMA MOZMZ MMRMM NAMNA NRUNR NPLNP NLDNL NCLNC NZLNZ NICNI NERNE NGANG NIUNU NFKNF MKDMK MNPMP NORNO OMNOM PAKPK PLWPW PSEPS PANPA PNGPG PRYPY PERPE PHLPH PCNPN POLPL PRTPT PRIPR QATQA REURE ROURO RUSRU RWARW BLMBL SHNSH KNAKN LCALC MAFMF SPMPM VCTVC WSMWS SMRSM STPST SAUSA SENSN SRBRS SYCSC SLESL SGPSG SXMSX SVKSK SVNSI SLBSB SOMSO ZAFZA SGSGS SSDSS ESPES LKALK SDNSD SURSR SJMSJ SWESE CHECH SYRSY TWNTW TJKTJ TZATZ THATH TLSTL TGOTG TKLTK TONTO TTOTT TUNTN TURTR TKMTM TCATC TUVTV UGAUG UKRUA AREAE GBRGB USAUS UMIUM URYUY UZBUZ VUTVU VENVE VNMVN VGBVG VIRVI WLFWF ESHEH YEMYE ZMBZM ZWEZW';
const ALPHA3_TO_2 = Object.fromEntries(
    ISO_CODE_PAIRS.split(' ').map(pair => [pair.slice(0, 3), pair.slice(3)])
);

function countryCodeToEmoji(code) {
    if (!code) return '';
    const alpha2 = ALPHA3_TO_2[code.toUpperCase()];
    if (!alpha2) return '';
    return String.fromCodePoint(...[...alpha2].map(c => 127397 + c.charCodeAt(0)));
}

async function parseGemini() {
    return new Promise((resolve) => {
        $httpClient.get({ url: 'https://gemini.google.com' }, (error, response, data) => {
            if (error || !data) { resolve('连接失败'); return; }

            const markerIdx = data.indexOf(REGION_MARKER);
            if (markerIdx === -1) { resolve('连接失败'); return; }

            const candidate = data.slice(markerIdx + REGION_MARKER.length, markerIdx + REGION_MARKER.length + 3);
            if (!/^[A-Z]{3}$/.test(candidate)) { resolve('连接失败'); return; }

            const regionLabel = `，${countryCodeToEmoji(candidate)}${candidate}`;
            resolve(BLOCKED_CODES.has(candidate) ? `不可用${regionLabel}` : `已解锁${regionLabel}`);
        });
    });
}

(async () => {
    try {
        const content = await parseGemini();
        $done({ content });
    } catch (e) {
        console.log(`[Gemini Error] ${e?.message || JSON.stringify(e)}`);
        $done({ content: '连接失败' });
    }
})();
