export class ToolError extends Error {
    constructor(message) {
        super(message);
        this.name = "ToolError";
    }
}
export function errorMessage(error) {
    return error instanceof Error ? error.message : String(error);
}
export function text(value) {
    return { content: [{ type: "text", text: value }] };
}
export function fail(message) {
    return { isError: true, content: [{ type: "text", text: message }] };
}
