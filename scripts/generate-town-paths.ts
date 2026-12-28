#!/usr/bin/env tsx
/**
 * generate-town-paths.ts — runs at the start of `npm run build`.
 *
 * The homepage only needs "town name -> page URL" to link its service-area
 * chips, but importing that from locationData.ts pulled ~1 MB of page copy for
 * every location into the homepage bundle. This writes just the lookup table
 * (same rules Home.tsx used inline) so Home can import a few KB instead.
 *
 * Rules (unchanged): service-area towns map first so their hand-written
 * /service-areas/ pages win any name collision; every other location then
 * maps to its /locations/ page. Keys are trimmed + lowercased.
 *
 * Regenerated on every build, so it can never drift from the source data.
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { ALL_LOCATIONS } from "../client/src/lib/locationData";
import { SERVICE_AREA_TOWNS } from "../client/src/lib/serviceAreaData";

const paths: Record<string, string> = {};
for (const town of SERVICE_AREA_TOWNS) {
  paths[town.name.trim().toLowerCase()] = `/service-areas/${town.slug}`;
}
for (const loc of ALL_LOCATIONS) {
  const key = loc.name.trim().toLowerCase();
  if (!(key in paths)) paths[key] = `/locations/${loc.slug}`;
}

const out = join(import.meta.dirname, "..", "client", "src", "lib", "townPaths.generated.json");
writeFileSync(out, JSON.stringify(paths, null, 2) + "\n");
console.log(`[town-paths] wrote ${Object.keys(paths).length} town links -> ${out}`);
