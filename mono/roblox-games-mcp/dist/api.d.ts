export declare class RobloxError extends Error {
}
export interface Game {
    id: number;
    name: string;
    creator: string;
    playing: number;
    visits: number;
    favorites: number;
    maxPlayers: number;
    created: string;
    genre: string;
}
export declare function game(universeId: string): Promise<Game>;
export declare function formatGame(game: Game): string;
