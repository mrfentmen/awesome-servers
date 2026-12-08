export declare class ToolError extends Error {
    constructor(message: string);
}
export declare function errorMessage(error: unknown): string;
export declare function text(value: string): {
    content: {
        type: "text";
        text: string;
    }[];
};
export declare function fail(message: string): {
    isError: boolean;
    content: {
        type: "text";
        text: string;
    }[];
};
