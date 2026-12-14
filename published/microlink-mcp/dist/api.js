const UA = 'mrfentmen-microlink-mcp/1.0';
export async function preview(args) {
    const url = (args.url ?? '').trim();
    if (!/^https?:\/\//i.test(url))
        return 'Provide a full URL like https://github.com.';
    const res = await fetch(`https://api.microlink.io/?url=${encodeURIComponent(url)}`, {
        headers: { 'User-Agent': UA, Accept: 'application/json' },
        signal: AbortSignal.timeout(25000),
    });
    if (!res.ok)
        throw new Error(`Microlink returned ${res.status}`);
    const d = (await res.json());
    const data = d.data;
    if (d.status !== 'success' || !data)
        throw new Error('Microlink: could not preview that URL');
    return [
        `Microlink preview for ${url}:`,
        `Title: ${data.title ?? '?'}`,
        `Description: ${data.description ?? 'n/a'}`,
        `Language: ${data.lang ?? '?'}`,
        data.image?.url ? `Image: ${data.image.url}` : null,
    ].filter(Boolean).join('\n');
}
// ---- muxB tools:
const ML_UA = 'mrfentmen-microlink-mcp/1.0';
async function mlCall(params) {
    const res = await fetch(`https://api.microlink.io/?${params.toString()}`, {
        headers: { 'User-Agent': ML_UA, Accept: 'application/json' },
        signal: AbortSignal.timeout(45000),
    });
    if (!res.ok)
        throw new Error(`Microlink API error ${res.status}`);
    return (await res.json());
}
const mlField = (value, fallback = 'not reported') => value != null && String(value) !== '' ? String(value) : fallback;
export async function pageMetadata(args) {
    const url = (args.url ?? '').trim();
    if (!url)
        throw new Error('Provide a URL to inspect.');
    const d = await mlCall(new URLSearchParams({ url, meta: 'true' }));
    const meta = d.data ?? {};
    const title = meta.title ?? '(no title)';
    return [
        `Page metadata for ${url}`,
        `Status: ${mlField(d.status, 'unknown')}${d.statusCode != null ? ` (${d.statusCode})` : ''}`,
        `Title: ${title}`,
        `Description: ${mlField(meta.description).slice(0, 400)}`,
        `Language: ${mlField(meta.lang)}`,
        `Author: ${mlField(meta.author)}`,
        `Publisher: ${mlField(meta.publisher)}`,
        `Date: ${mlField(meta.date)}`,
        `Image: ${mlField(meta.image)}`,
        `Logo: ${mlField(meta.logo)}`,
    ].join('\n');
}
export async function pageScreenshot(args) {
    const url = (args.url ?? '').trim();
    if (!url)
        throw new Error('Provide a URL to render.');
    const width = Math.min(Math.max(Math.round(args.width ?? 1280), 320), 1920);
    const params = new URLSearchParams({
        url,
        screenshot: 'true',
        meta: 'false',
        'viewport.width': String(width),
        'viewport.device': args.mobile ? 'iPhone 12' : 'Desktop Chrome',
    });
    const d = await mlCall(params);
    const shot = d.data?.screenshot;
    if (!shot?.url)
        throw new Error(`Microlink did not return a screenshot (status ${mlField(d.status, 'unknown')}).`);
    return [
        `Screenshot of ${url}`,
        `Image: ${shot.url}`,
        `Format: ${mlField(shot.type)}`,
        `Size: ${shot.width ?? '?'}x${shot.height ?? '?'} px`,
        `Viewport: ${width} px${args.mobile ? ', mobile' : ', desktop'}`,
    ].join('\n');
}
