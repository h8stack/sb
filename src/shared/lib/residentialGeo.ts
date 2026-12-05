import { invoke } from "@tauri-apps/api/core";

/** A residential location the engine can offer: its code and its name. */
export type GeoOption = { code: string; name: string };

/// The residential location catalogue automation's pickers read: countries,
/// then regions, cities and (premium only) ISPs, each under the level above.
/// These only list places; nothing is bought or changed.
export const resiCountries = (tier: string) =>
  invoke<{ results?: GeoOption[] }>("ps_countries", { proxyType: tier });
export const resiRegions = (tier: string, country: string) =>
  invoke<{ results?: GeoOption[] }>("ps_regions", { proxyType: tier, countryCode: country });
export const resiCities = (tier: string, country: string, region: string) =>
  invoke<{ results?: GeoOption[] }>("ps_cities", { proxyType: tier, countryCode: country, regionCode: region });
export const resiIsps = (tier: string, country: string, region: string, city: string) =>
  invoke<{ results?: GeoOption[] }>("ps_resi_isps", { tier, country, region, city });
