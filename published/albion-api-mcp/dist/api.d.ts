export declare class AlbionItemError extends Error {
}
export interface AlbionItem {
    id: string;
    type: string;
    category: string;
    tier: string;
    enchant: string;
    resource: string;
}
export declare function item(itemId: string): Promise<AlbionItem>;
export declare function formatItem(find: AlbionItem): string;
