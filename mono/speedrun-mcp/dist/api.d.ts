export declare class SpeedrunError extends Error {
}
export interface Game {
    id: string;
    name: string;
    abbreviation: string;
    released: string;
    url: string;
}
export interface Category {
    id: string;
    name: string;
    type: string;
    url: string;
}
export interface Run {
    place: number;
    player: string;
    time: string;
    date: string;
    url: string;
}
export declare function searchGames(term: string, limit: number): Promise<Game[]>;
export declare function formatGames(term: string, games: Game[]): string;
export declare function game(id: string): Promise<{
    game: Game;
    categories: Category[];
}>;
export declare function formatGame(item: Game, categories: Category[]): string;
export declare function leaderboard(gameId: string, categoryId: string, top: number): Promise<Run[]>;
export declare function formatLeaderboard(gameId: string, categoryId: string, runs: Run[]): string;
