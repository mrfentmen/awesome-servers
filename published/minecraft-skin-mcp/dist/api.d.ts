export declare class MinecraftSkinError extends Error {
}
export interface Skin {
    uuid: string;
    name: string;
    skin: string;
    cape: string;
}
export declare function skin(who: string): Promise<Skin>;
export declare function formatSkin(find: Skin): string;
