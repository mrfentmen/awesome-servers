export declare class DracoonError extends Error {
}
export interface Group {
    id?: number;
    name?: string;
    createdAt?: string;
    userCount?: number;
}
export interface Node {
    id?: number;
    name?: string;
    type?: string;
    size?: number;
    parentId?: number;
    createdAt?: string;
    updatedAt?: string;
    isFavorite?: boolean;
}
export interface Room {
    roomId?: number;
    name?: string;
    isGranted?: boolean;
    isWaitingRoom?: boolean;
}
export interface GroupUser {
    id?: number;
    firstName?: string;
    lastName?: string;
    email?: string;
    isMember?: boolean;
}
export interface UploadChannel {
    uploadId?: string;
    uploadUrl?: string;
    parts?: number;
    token?: string;
}
/** POST /v4/auth/login — password or basic login, returns the access token. */
export declare function login(userName: string, password: string): Promise<{
    token?: string;
}>;
export declare function listGroups(): Promise<Group[]>;
export declare function getGroup(groupId: number): Promise<Group>;
export declare function createGroup(name: string, description?: string): Promise<Group>;
export declare function updateGroup(groupId: number, name: string, description?: string): Promise<Group>;
export declare function deleteGroup(groupId: number): Promise<void>;
export declare function listGroupRooms(groupId: number): Promise<Room[]>;
export declare function listGroupUsers(groupId: number): Promise<GroupUser[]>;
export declare function addGroupUsers(groupId: number, userIds: number[]): Promise<void>;
export declare function removeGroupUsers(groupId: number, userIds: number[]): Promise<void>;
export declare function listNodes(parentId?: number, offset?: number, limit?: number): Promise<Node[]>;
export declare function deleteNodes(nodeIds: number[]): Promise<void>;
export declare function toggleFavorite(nodeIds: number[], isFavorite: boolean): Promise<void>;
/** POST /v4/nodes/files/uploads — opens a file upload channel in a folder. */
export declare function createUploadChannel(parentId: number, name: string, size: number, classification?: number): Promise<UploadChannel>;
/**
 * PUT to the pre-signed upload URL returned by the channel. S3 ignores our
 * bearer token, so this call is deliberately unauthenticated.
 */
export declare function uploadBytes(uploadUrl: string, content: string): Promise<{
    bytes: number;
}>;
/** PUT /v4/nodes/files/uploads/{upload_id} — finalise the upload. */
export declare function completeUpload(uploadId: string): Promise<{
    nodeId?: number;
    name?: string;
}>;
export declare function uploadStatus(uploadId: string): Promise<Node>;
export declare function formatGroup(g: Group): string;
export declare function formatNode(n: Node): string;
export declare function formatRoom(r: Room): string;
export declare function formatGroupUser(u: GroupUser): string;
