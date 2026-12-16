import { DatamuseWord, WordResult, WordInfo } from "./types.js";
export declare function transformWords(raw: DatamuseWord[]): WordResult[];
export declare function transformWord(raw: DatamuseWord): WordResult;
export declare function transformWordInfo(raw: DatamuseWord[]): WordInfo | null;
