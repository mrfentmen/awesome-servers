export declare class NamSorError extends Error {
}
export interface NameInput {
    id?: string;
    firstName: string;
    lastName: string;
}
export interface GenderPrediction {
    id?: string;
    firstName?: string;
    lastName?: string;
    likelyGender?: string;
    genderScale?: number;
    score?: number;
    probabilityCalibrated?: number;
}
export interface CountryPrediction {
    id?: string;
    firstName?: string;
    lastName?: string;
    country?: string;
    countryIso2?: string;
    countryScale?: number;
    score?: number;
    probabilityCalibrated?: number;
}
export interface EthnicityScore {
    ethnicity: string;
    score?: number;
}
export interface DiasporaPrediction {
    id?: string;
    firstName?: string;
    lastName?: string;
    countryIso2?: string;
    ethnicities: EthnicityScore[];
}
export interface RaceEthnicityScore {
    race: string;
    score?: number;
}
export interface UsRaceEthnicityPrediction {
    id?: string;
    firstName?: string;
    lastName?: string;
    race?: string;
    ethnicity?: string;
    raceEthnicities: RaceEthnicityScore[];
}
export interface NameCandidates {
    id?: string;
    names: string[];
    score?: number;
}
export declare function getApiStatus(): Promise<unknown>;
export declare function getApiUsage(): Promise<unknown>;
export declare function getApiKeyInfo(): Promise<unknown>;
export declare function listApiServices(): Promise<unknown>;
export declare function inferGender(firstName: string, lastName?: string): Promise<GenderPrediction>;
export declare function inferGenderFull(fullName: string): Promise<GenderPrediction>;
export declare function inferGenderFullGeo(fullName: string, countryIso2: string): Promise<GenderPrediction>;
export declare function inferGenderBatch(names: NameInput[]): Promise<GenderPrediction[]>;
export declare function inferCountry(personalNameFull: string): Promise<CountryPrediction>;
export declare function inferCountryBatch(names: NameInput[]): Promise<CountryPrediction[]>;
export declare function inferDiaspora(countryIso2: string, firstName: string, lastName: string): Promise<DiasporaPrediction>;
export declare function inferDiasporaBatch(names: NameInput[]): Promise<DiasporaPrediction[]>;
export declare function inferUsRaceEthnicity(firstNameLastName: string, zip5Code: string, countryIso2: string): Promise<UsRaceEthnicityPrediction>;
export declare function inferUsRaceEthnicityBatch(names: NameInput[]): Promise<UsRaceEthnicityPrediction[]>;
export declare function chineseNameCandidates(chineseSurnameLatin: string, chineseGivenNameLatin: string): Promise<NameCandidates>;
export declare function matchChineseName(chineseSurnameLatin: string, chineseGivenNameLatin: string, chineseName: string): Promise<unknown>;
export declare function japaneseNameKanjiCandidates(japaneseSurnameLatin: string, japaneseGivenNameLatin: string): Promise<NameCandidates>;
export declare function formatGender(g: GenderPrediction, index?: number): string;
export declare function formatCountry(c: CountryPrediction, index?: number): string;
export declare function formatDiaspora(d: DiasporaPrediction, index?: number): string;
export declare function formatUsRaceEthnicity(p: UsRaceEthnicityPrediction, index?: number): string;
export declare function formatCandidates(label: string, c: NameCandidates, index?: number): string;
export declare function formatBatch<T>(label: string, items: T[], format: (item: T, index: number) => string): string;
/** Pretty-print an arbitrary API payload (status, usage, key info, services). */
export declare function formatFlat(title: string, value: unknown): string;
