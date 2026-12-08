export declare class KkboxError extends Error {
}
export interface KkboxImage {
    url?: string;
    width?: number;
    height?: number;
}
export interface KkboxArtist {
    id: string;
    name: string;
    url?: string;
    images?: KkboxImage[];
}
export interface KkboxAlbum {
    id: string;
    name: string;
    url?: string;
    release_date?: string;
    track_count?: number;
    artist?: KkboxArtist;
    images?: KkboxImage[];
}
export interface KkboxTrack {
    id: string;
    name: string;
    duration?: number;
    url?: string;
    isrc?: string;
    album?: {
        id?: string;
        name?: string;
    };
    artists?: KkboxArtist[];
}
export interface KkboxPlaylist {
    id: string;
    title?: string;
    name?: string;
    description?: string;
    url?: string;
    images?: KkboxImage[];
}
export interface KkboxChart {
    id: string;
    name: string;
    updated_at?: string;
    tracks?: {
        id?: string;
        name?: string;
    }[];
}
export interface KkboxCategory {
    id: string;
    name: string;
    subcategories?: KkboxCategory[];
}
export interface KkboxPaging {
    limit?: number;
    offset?: number;
    total?: number;
}
export interface KkboxList<T> {
    data?: T[];
    paging?: KkboxPaging;
    summary?: Record<string, number>;
}
export interface KkboxSearchResult {
    tracks?: KkboxList<KkboxTrack>;
    albums?: KkboxList<KkboxAlbum>;
    artists?: KkboxList<KkboxArtist>;
    playlists?: KkboxList<KkboxPlaylist>;
}
export interface KkboxTokens {
    access_token?: string;
    expires_in?: number;
    token_type?: string;
}
/** Territory scopes the catalogue (TW, HK, SG, MY, JP). */
export declare function territory(): string;
export declare function search(q: string, type: "track" | "album" | "artist" | "playlist", limit?: number, offset?: number): Promise<KkboxSearchResult>;
export declare function getTrack(trackId: string): Promise<KkboxTrack>;
export declare function getAlbum(albumId: string): Promise<KkboxAlbum>;
export declare function getArtist(artistId: string): Promise<KkboxArtist>;
export declare function getPlaylist(playlistId: string): Promise<KkboxPlaylist>;
export declare function getArtistAlbums(artistId: string, limit?: number, offset?: number): Promise<KkboxList<KkboxAlbum>>;
export declare function getAlbumTracks(albumId: string, limit?: number, offset?: number): Promise<KkboxList<KkboxTrack>>;
export declare function getCharts(): Promise<{
    data?: KkboxChart[];
}>;
export declare function getFeaturedPlaylists(limit?: number, offset?: number): Promise<KkboxList<KkboxPlaylist>>;
export declare function getNewReleases(): Promise<{
    data?: KkboxAlbum[];
    paging?: KkboxPaging;
}>;
export declare function getCategories(): Promise<{
    data?: KkboxCategory[];
}>;
/** KKBOX durations are milliseconds. */
export declare function formatDuration(ms?: number): string;
export declare function formatTrack(track: KkboxTrack, index?: number): string;
export declare function formatAlbum(album: KkboxAlbum, index?: number): string;
export declare function formatArtist(artist: KkboxArtist): string;
export declare function formatPlaylist(playlist: KkboxPlaylist, index?: number): string;
export declare function formatChart(chart: KkboxChart, index?: number): string;
export declare function formatCategory(category: KkboxCategory, index?: number): string;
export declare function formatPaging(paging?: KkboxPaging): string;
