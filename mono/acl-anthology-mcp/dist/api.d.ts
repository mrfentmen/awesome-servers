export declare class AnthologyError extends Error {
}
export declare function normaliseId(id: string): string;
export declare function paper(id: string): Promise<string>;
export declare function bibtex(id: string): Promise<string>;
export declare function volumePapers(volumeId: string, limit?: number, offset?: number): Promise<string>;
export declare function findInVolume(volumeId: string, query: string): Promise<string>;
export declare function eventVolumes(eventId: string): Promise<string>;
