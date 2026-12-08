export declare class MinecraftProfileError extends Error {
}
export interface Profile {
    name: string;
    uuid: string;
    skin: string;
    avatar: string;
}
export declare function profile(name: string): Promise<Profile>;
export declare function formatProfile(find: Profile): string;
