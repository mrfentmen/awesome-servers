import type { Issue } from "./types.js";
export interface XmlTag {
    name: string;
    attrs: Record<string, string>;
    close: boolean;
    selfClose: boolean;
    line: number;
}
export declare function scanTags(text: string): XmlTag[];
export declare function readRoot(text: string): string;
export declare function validateXml(text: string, root: string, displayName: string, issues: Issue[]): void;
