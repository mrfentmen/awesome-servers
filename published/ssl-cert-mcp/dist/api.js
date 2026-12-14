import { connect } from "node:tls";
export class CertError extends Error {
}
export async function certInfo(args) {
    const host = (args.host ?? "").trim();
    if (!host)
        throw new CertError("Provide a hostname");
    const port = Math.min(Math.max(args.port ?? 443, 1), 65535);
    const cert = await new Promise((resolve, reject) => {
        const socket = connect({ host, port, servername: host, rejectUnauthorized: false, timeout: 15000 }, () => {
            const c = socket.getPeerCertificate();
            socket.end();
            resolve(c);
        });
        socket.on("error", (e) => reject(new CertError(`TLS error: ${e.message}`)));
        socket.on("timeout", () => { socket.destroy(); reject(new CertError("TLS handshake timed out")); });
    });
    if (!cert || !cert.subject)
        throw new CertError("No certificate returned");
    const san = (cert.subjectaltname ?? "").split(", ").slice(0, 10).join(", ");
    return [
        `Host: ${host}:${port}`,
        `Subject: ${cert.subject.CN ?? ""} (${cert.subject.O ?? ""})`,
        `Issuer: ${cert.issuer.CN ?? ""} (${cert.issuer.O ?? ""})`,
        `Valid from: ${cert.valid_from ?? ""}`,
        `Valid to: ${cert.valid_to ?? ""}`,
        `Serial: ${cert.serialNumber ?? ""}`,
        `Bits: ${cert.bits ?? ""}`,
        san ? `SAN: ${san}` : "",
    ].filter(Boolean).join("\n");
}
// ---- muxC tools:
/**
 * Open one TLS connection and hand the live socket to the caller, so a tool can
 * read both the certificate and what the handshake actually negotiated.
 */
function tlsConnect(host, port) {
    return new Promise((resolve, reject) => {
        const socket = connect({ host, port, servername: host, rejectUnauthorized: false, timeout: 15000 }, () => {
            const cert = socket.getPeerCertificate(true);
            resolve({ socket, cert });
        });
        socket.on("error", (e) => reject(new CertError(`TLS error: ${e.message}`)));
        socket.on("timeout", () => {
            socket.destroy();
            reject(new CertError("TLS handshake timed out"));
        });
    });
}
function hostPort(args) {
    const host = (args.host ?? "").trim();
    if (!host)
        throw new CertError("Provide a hostname");
    const port = Math.min(Math.max(args.port ?? 443, 1), 65535);
    return { host, port };
}
export async function tlsDetails(args) {
    const { host, port } = hostPort(args);
    const { socket, cert } = await tlsConnect(host, port);
    try {
        const cipher = socket.getCipher();
        let depth = 0;
        let node = cert;
        while (node?.issuerCertificate && node.issuerCertificate !== node && depth < 10) {
            node = node.issuerCertificate;
            depth++;
        }
        return [
            `Host: ${host}:${port}`,
            `Protocol: ${socket.getProtocol() ?? 'unknown'}`,
            cipher ? `Cipher: ${cipher.name} (${cipher.version ?? 'unknown'})` : 'Cipher: not reported',
            `Certificate trusted by Node: ${socket.authorized ? 'yes' : 'no'}`,
            socket.authorizationError ? `Authorization error: ${String(socket.authorizationError)}` : '',
            `Chain length: ${depth + 1} certificate(s)`,
            `Leaf subject: ${cert?.subject?.CN ?? 'unknown'}`,
            `Leaf issuer: ${cert?.issuer?.CN ?? 'unknown'}`,
            `Key: ${cert?.bits ?? '?'} bits`,
        ].filter(Boolean).join('\n');
    }
    finally {
        socket.end();
        socket.destroy();
    }
}
export async function certExpiry(args) {
    const { host, port } = hostPort(args);
    const { socket, cert } = await tlsConnect(host, port);
    try {
        const notAfter = cert?.valid_to ? new Date(cert.valid_to) : null;
        const notBefore = cert?.valid_from ? new Date(cert.valid_from) : null;
        if (!notAfter || Number.isNaN(notAfter.getTime()))
            throw new CertError('The certificate reports no valid_to date');
        const days = Math.floor((notAfter.getTime() - Date.now()) / 86400000);
        const total = notBefore ? Math.round((notAfter.getTime() - notBefore.getTime()) / 86400000) : null;
        return [
            `Host: ${host}:${port}`,
            `Expires: ${notAfter.toISOString().slice(0, 10)}`,
            total != null ? `Lifetime: ${total} day(s)` : '',
            days < 0 ? `Expired ${Math.abs(days)} day(s) ago.` : `Days left: ${days}`,
            days >= 0 && days < 15 ? 'Warning: renew soon.' : '',
            `SHA-256 fingerprint: ${cert?.fingerprint256 ?? 'not reported'}`,
        ].filter(Boolean).join('\n');
    }
    finally {
        socket.end();
        socket.destroy();
    }
}
