export declare class EtherpadError extends Error {
    constructor(message: string);
}
/** Etherpad is self-hosted, so the base URL is always the user's own instance. */
export declare function baseUrl(): string;
export interface PadRef {
    padID: string;
    message?: string;
}
/** createPad */
export declare function createPad(padID: string, text?: string): Promise<PadRef>;
/** deletePad */
export declare function deletePad(padID: string): Promise<void>;
/** copyPad */
export declare function copyPad(sourceID: string, destinationID: string, force?: boolean): Promise<PadRef>;
/** movePad */
export declare function movePad(sourceID: string, destinationID: string, force?: boolean): Promise<PadRef>;
/** getText */
export declare function getText(padID: string, rev?: string): Promise<string>;
/** setText */
export declare function setText(padID: string, text: string): Promise<void>;
/** appendText */
export declare function appendText(padID: string, text: string): Promise<void>;
/** getHTML */
export declare function getHTML(padID: string, rev?: string): Promise<string>;
/** getRevisionsCount */
export declare function getRevisionsCount(padID: string): Promise<number>;
/** getSavedRevisionsCount */
export declare function getSavedRevisionsCount(padID: string): Promise<number>;
/** listSavedRevisions */
export declare function listSavedRevisions(padID: string): Promise<number[]>;
/** saveRevision */
export declare function saveRevision(padID: string, rev: number): Promise<void>;
/** getLastEdited */
export declare function getLastEdited(padID: string): Promise<number>;
/** listAllPads */
export declare function listAllPads(): Promise<string[]>;
/** listPads */
export declare function listPads(groupID: string): Promise<string[]>;
/** createGroup */
export declare function createGroup(): Promise<string>;
/** deleteGroup */
export declare function deleteGroup(groupID: string): Promise<void>;
/** listGroups */
export declare function listGroups(): Promise<string[]>;
/** createGroupPad */
export declare function createGroupPad(groupID: string, padName: string, text?: string): Promise<PadRef>;
/** listGroupPads */
export declare function listGroupPads(groupID: string): Promise<string[]>;
/** listAuthorsOfPad */
export declare function listAuthorsOfPad(padID: string): Promise<string[]>;
export interface PadUser {
    id?: string;
    name?: string;
    colorId?: string;
    timestamp?: number;
}
/** padUsers */
export declare function padUsers(padID: string): Promise<PadUser[]>;
/** padUsersCount */
export declare function padUsersCount(padID: string): Promise<number>;
/** createAuthor */
export declare function createAuthor(name?: string): Promise<string>;
/** getAuthorName */
export declare function getAuthorName(authorID: string): Promise<string>;
/** setPublicStatus */
export declare function setPublicStatus(padID: string, publicStatus: boolean): Promise<void>;
/** getPublicStatus */
export declare function getPublicStatus(padID: string): Promise<boolean | undefined>;
/** setPassword */
export declare function setPassword(padID: string, password: string): Promise<void>;
/** isPasswordProtected */
export declare function isPasswordProtected(padID: string): Promise<boolean>;
/** getReadOnlyID */
export declare function getReadOnlyID(padID: string): Promise<string>;
/** checkToken */
export declare function checkToken(): Promise<boolean>;
/** createSession */
export declare function createSession(groupID: string, authorID: string, validUntil: number): Promise<string>;
/** listSessionsOfGroup */
export declare function listSessionsOfGroup(groupID: string): Promise<string[]>;
/** appendChatMessage */
export declare function appendChatMessage(padID: string, text: string, authorID: string, time?: number): Promise<void>;
export declare function formatPadRef(ref: PadRef): string;
export declare function formatPads(ids: string[], label: string): string;
export declare function formatText(text: string): string;
export declare function formatCount(value: number, label: string): string;
export declare function formatPadUsers(users: PadUser[]): string;
export declare function formatYesNo(value: boolean | undefined, label: string): string;
export declare function formatTimestamp(ms: number, label: string): string;
