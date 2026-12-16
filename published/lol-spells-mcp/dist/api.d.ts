export declare class LolSpellsError extends Error {
}
export interface Spell {
    id: string;
    name: string;
    cooldown: string;
    text: string;
}
export declare function spells(query: string | undefined, limit: number): Promise<Spell[]>;
export declare function formatSpells(query: string | undefined, list: Spell[]): string;
