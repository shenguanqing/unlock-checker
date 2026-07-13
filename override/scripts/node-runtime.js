// 此文件由 npm run build 生成，请勿直接修改。

'use strict';

const DEFAULT_TIMEOUT_MS = 20_000;

function createHttpClient(fetchImpl) {
    async function request(method, options, callback) {
        const requestOptions = typeof options === 'string' ? { url: options } : options;
        const { url, headers, body, ...rest } = requestOptions;
        const controller = rest.signal ? null : new AbortController();
        const timeoutMs = Number(process.env.CHECK_TIMEOUT_MS) || DEFAULT_TIMEOUT_MS;
        const timer = controller
            ? setTimeout(() => controller.abort(new Error(`请求超时（${timeoutMs}ms）`)), timeoutMs)
            : null;
        timer?.unref?.();

        try {
            const fetchOptions = {
                method,
                headers,
                ...rest,
                signal: rest.signal || controller.signal,
            };
            if (method !== 'GET' && body !== undefined) fetchOptions.body = body;

            const fetchResponse = await fetchImpl(url, fetchOptions);
            const data = await fetchResponse.text();
            const responseHeaders = {};

            fetchResponse.headers.forEach((value, key) => {
                responseHeaders[key] = value;
            });

            const location = fetchResponse.headers.get('location');
            if (location) responseHeaders.location = location;
            if (!responseHeaders.location && fetchResponse.url && fetchResponse.url !== url) {
                responseHeaders.location = fetchResponse.url;
            }

            callback(null, {
                status: fetchResponse.status,
                headers: responseHeaders,
                url: fetchResponse.url || url,
            }, data);
        } catch (error) {
            callback(error, null, null);
        } finally {
            if (timer) clearTimeout(timer);
        }
    }

    return {
        get(options, callback) {
            request('GET', options, callback);
        },
        post(options, callback) {
            request('POST', options, callback);
        },
    };
}

function createRuntime() {
    if (typeof globalThis.fetch !== 'function') {
        throw new Error('Node.js 18 或更高版本才支持直接运行检测脚本');
    }

    return {
        $httpClient: createHttpClient(globalThis.fetch.bind(globalThis)),
        $done({ content }) {
            console.log(content);
        },
    };
}

module.exports = { createRuntime };
