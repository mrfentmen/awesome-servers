import { spawn } from "node:child_process";
export class ToolError extends Error {
}
/** Run a command without a shell and capture both streams. */
export function run(command, args, options = {}) {
    return new Promise((resolve, reject) => {
        const child = spawn(command, args, {
            cwd: options.cwd,
            stdio: ["pipe", "pipe", "pipe"],
        });
        let stdout = "";
        let stderr = "";
        let settled = false;
        const timeoutMs = options.timeoutMs ?? 30_000;
        const timer = setTimeout(() => {
            if (settled)
                return;
            settled = true;
            child.kill("SIGKILL");
            reject(new ToolError(`${command} timed out after ${timeoutMs}ms`));
        }, timeoutMs);
        child.on("error", (error) => {
            if (settled)
                return;
            settled = true;
            clearTimeout(timer);
            reject(new ToolError(`${command} could not start: ${error.message}`));
        });
        child.stdout.on("data", (chunk) => {
            stdout += chunk.toString();
        });
        child.stderr.on("data", (chunk) => {
            stderr += chunk.toString();
        });
        child.stdin.on("error", () => { });
        child.on("close", (code) => {
            if (settled)
                return;
            settled = true;
            clearTimeout(timer);
            resolve({ stdout, stderr, code: code ?? 0 });
        });
        if (options.input !== undefined)
            child.stdin.write(options.input);
        child.stdin.end();
    });
}
export function text(value) {
    return { content: [{ type: "text", text: value }] };
}
export function fail(value) {
    return { content: [{ type: "text", text: value }], isError: true };
}
export function errorMessage(error) {
    return error instanceof Error ? error.message : String(error);
}
