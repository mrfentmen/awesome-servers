const BASE_URL = "https://api.datamuse.com";
const TIMEOUT_MS = 10000;
const MAX_RETRIES = 3;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
class DatamuseClient {
    cache = new Map();
    async words(params) {
        return this.request("/words", params);
    }
    async suggest(params) {
        return this.request("/sug", params);
    }
    async request(endpoint, params) {
        const url = this.buildUrl(endpoint, params);
        // Check cache
        const cached = this.cache.get(url);
        if (cached && cached.expiry > Date.now()) {
            return cached.data;
        }
        // Fetch with retry
        let lastError = null;
        for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
            try {
                const controller = new AbortController();
                const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
                const response = await fetch(url, {
                    signal: controller.signal,
                    headers: { "User-Agent": "datamuse-mcp/1.0.0" },
                });
                clearTimeout(timeout);
                if (!response.ok) {
                    if (response.status === 429) {
                        throw new Error("Rate limit exceeded (100k requests/day)");
                    }
                    throw new Error(`HTTP error: ${response.status}`);
                }
                const data = (await response.json());
                // Cache response
                this.cache.set(url, {
                    data,
                    expiry: Date.now() + CACHE_TTL_MS,
                });
                return data;
            }
            catch (error) {
                lastError = error;
                if (attempt < MAX_RETRIES) {
                    await this.delay(1000 * attempt);
                }
            }
        }
        throw lastError ?? new Error("Request failed");
    }
    buildUrl(endpoint, params) {
        const url = new URL(endpoint, BASE_URL);
        for (const [key, value] of Object.entries(params)) {
            if (value !== undefined && value !== null && value !== "") {
                url.searchParams.set(key, String(value));
            }
        }
        return url.toString();
    }
    delay(ms) {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }
}
export const client = new DatamuseClient();
//# sourceMappingURL=client.js.map