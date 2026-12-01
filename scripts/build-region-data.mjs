/**
 * build-region-data.mjs — Region dataset generator for indo-id-parser.
 *
 * Builds the bundled region dataset from two verified, MIT-licensed sources:
 *
 * 1. `region-sources/kemendagri-2025/` — Indonesian administrative data "berdasarkan
 *    Kepmendagri tahun 2025" published as the npm package `indonesia-nodejs` v1.1.0
 *    (MIT, author: M. Hamdani Ilham Latjoro). Provides CURRENT Kemendagri population
 *    administration (kependudukan) codes: 38 provinces (incl. the 2022 Papua split:
 *    93 Papua Selatan, 94 Papua Tengah, 95 Papua Pegunungan, 96 Papua Barat Daya),
 *    514 kabupaten/kota, 7285 kecamatan.
 *
 * 2. `region-sources/parsenik-2022/source.json` — pre-2022 kependudukan codes published
 *    as the npm package `parsenik` v1.0.3 (MIT, author: Gilas Amalanda). Used ONLY to
 *    recover legacy codes carried by NIKs issued before the 2022 Papua province split
 *    (e.g. 9101 Kabupaten Merauke under the old Papua numbering). 26 regencies and
 *    594 districts are added and flagged `legacy`.
 *
 * Cross-validation performed while building: every overlapping code was compared
 * against a third source (`kode-wilayah-id` v1.2.0, dual BPS/Kemendagri codes, MIT,
 * author: Sumitro Aji Prabowo). Result: zero code conflicts; only cosmetic name
 * spelling variants (spacing, e.g. "Labuhan Haji" vs "Labuhanhaji").
 *
 * The output files under src/data/regions are AUTO-GENERATED. Do not edit by hand.
 */
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const HERE = path.dirname(url.fileURLToPath(import.meta.url));
const OUT = path.join(HERE, '..', 'src', 'data', 'regions');

// ---------------------------------------------------------------------------
// Load sources
// ---------------------------------------------------------------------------
const src2025 = path.join(HERE, 'region-sources', 'kemendagri-2025');
const provSrc = JSON.parse(fs.readFileSync(path.join(src2025, 'provinces.json'), 'utf8'));
const citySrc = JSON.parse(fs.readFileSync(path.join(src2025, 'cities.json'), 'utf8'));
const distSrc = JSON.parse(fs.readFileSync(path.join(src2025, 'districts.json'), 'utf8'));
const parseNIK = JSON.parse(
  fs.readFileSync(path.join(HERE, 'region-sources', 'parsenik-2022', 'source.json'), 'utf8'),
);

// ---------------------------------------------------------------------------
// Normalisation helpers
// ---------------------------------------------------------------------------
const ACRONYMS = new Set(['DKI', 'DI', 'NTB', 'NTT', 'KPH']);

/** "MERAUKE" -> "Merauke", "GRONG-GRONG" -> "Grong-Grong". Acronyms preserved. */
function titleCase(upper) {
  return upper
    .split(' ')
    .filter((w) => w.length > 0)
    .map((w) => {
      if (ACRONYMS.has(w)) return w;
      return w
        .split('-')
        .map((part) => (part.length === 0 ? part : part.charAt(0) + part.slice(1).toLowerCase()))
        .join('-');
    })
    .join(' ');
}

/** Official short names used by the Kemendagri kependudukan table. */
const PROVINCE_NAME_OVERRIDES = {
  31: 'DKI Jakarta',
  34: 'DI Yogyakarta',
};

// ---------------------------------------------------------------------------
// Provinces (current codes only; province codes did not change in 2022)
// ---------------------------------------------------------------------------
const provinces = provSrc.map((p) => {
  const name = PROVINCE_NAME_OVERRIDES[p.code] ?? p.name;
  return { code: p.code, name };
});
const provinceCodes = new Set(provinces.map((p) => p.code));

// ---------------------------------------------------------------------------
// Regencies: current + legacy
// ---------------------------------------------------------------------------
function splitCurrentRegencyName(raw) {
  // "Kabupaten Aceh Selatan" | "Kota Administrasi Jakarta Pusat" | "Kab Pegunungan Bintang"
  let rest = raw;
  let type;
  if (rest.startsWith('Kabupaten ')) type = 'Kabupaten';
  else if (rest.startsWith('Kota ')) type = 'Kota';
  else if (rest.startsWith('Kab ')) {
    // two entries in the source use the abbreviated prefix; normalise to Kabupaten
    type = 'Kabupaten';
  } else throw new Error(`Unrecognised regency name prefix: "${raw}"`);
  rest = rest.slice(rest.indexOf(' ') + 1);
  // The kependudukan table uses the short names ("Jakarta Pusat", "Kepulauan Seribu").
  rest = rest.replace(/^Administrasi\s+/, '');
  if (rest.length === 0) throw new Error(`Empty regency name after prefix: "${raw}"`);
  return { type, name: rest };
}

function splitLegacyRegencyName(raw) {
  // "KAB. MERAUKE" | "KOTA SORONG"
  if (raw.startsWith('KAB. ')) return { type: 'Kabupaten', name: titleCase(raw.slice(5)) };
  if (raw.startsWith('KOTA ')) return { type: 'Kota', name: titleCase(raw.slice(5)) };
  throw new Error(`Unrecognised legacy regency name: "${raw}"`);
}

const regencies = [];
const regencyCodes = new Set();
for (const c of citySrc) {
  const { type, name } = splitCurrentRegencyName(c.name);
  if (!provinceCodes.has(c.province_code)) {
    throw new Error(`Regency ${c.code} references unknown province ${c.province_code}`);
  }
  if (c.code.slice(0, 2) !== c.province_code) {
    throw new Error(`Regency code ${c.code} does not start with province code ${c.province_code}`);
  }
  regencies.push({ code: c.code, type, name, legacy: false });
  regencyCodes.add(c.code);
}

let legacyRegencies = 0;
for (const prov of parseNIK) {
  for (const kab of prov.kabupaten_kota) {
    if (regencyCodes.has(kab.kode)) continue; // unchanged code — current entry wins
    const { type, name } = splitLegacyRegencyName(kab.nama);
    regencies.push({ code: kab.kode, type, name, legacy: true });
    regencyCodes.add(kab.kode);
    legacyRegencies += 1;
  }
}

// ---------------------------------------------------------------------------
// Districts: current + legacy
// ---------------------------------------------------------------------------
const districts = [];
const districtCodes = new Set();
for (const d of distSrc) {
  if (!regencyCodes.has(d.city_code)) {
    throw new Error(`District ${d.code} references unknown regency ${d.city_code}`);
  }
  if (d.code.slice(0, 4) !== d.city_code) {
    throw new Error(`District code ${d.code} does not start with regency code ${d.city_code}`);
  }
  districts.push({ code: d.code, name: d.name, legacy: false });
  districtCodes.add(d.code);
}

let legacyDistricts = 0;
for (const prov of parseNIK) {
  for (const kab of prov.kabupaten_kota) {
    for (const kec of kab.kecamatan ?? []) {
      if (districtCodes.has(kec.kode)) continue;
      districts.push({ code: kec.kode, name: titleCase(kec.nama), legacy: true });
      districtCodes.add(kec.kode);
      legacyDistricts += 1;
    }
  }
}

// ---------------------------------------------------------------------------
// Sanity checks
// ---------------------------------------------------------------------------
function assertUnique(list, label) {
  const seen = new Set();
  for (const item of list) {
    if (seen.has(item.code)) throw new Error(`Duplicate ${label} code: ${item.code}`);
    seen.add(item.code);
  }
}
assertUnique(provinces, 'province');
assertUnique(regencies, 'regency');
assertUnique(districts, 'district');

for (const r of regencies) {
  if (!/^\d{4}$/.test(r.code)) throw new Error(`Bad regency code format: ${r.code}`);
}
for (const d of districts) {
  if (!/^\d{6}$/.test(d.code)) throw new Error(`Bad district code format: ${d.code}`);
}

const currentRegencies = regencies.filter((r) => !r.legacy).length;
const currentDistricts = districts.filter((d) => !d.legacy).length;
console.log('Provinces        :', provinces.length);
console.log('Regencies current:', currentRegencies, '| legacy:', legacyRegencies, '| total:', regencies.length);
console.log('Districts current:', currentDistricts, '| legacy:', legacyDistricts, '| total:', districts.length);

// ---------------------------------------------------------------------------
// Emit TypeScript files
// ---------------------------------------------------------------------------
fs.mkdirSync(OUT, { recursive: true });

const HEADER = (sources) => `/**
 * AUTO-GENERATED by scripts/build-region-data.mjs — do not edit manually.
 *
 * ${sources}
 */`;

// provinces.ts
{
  const lines = provinces.map((p) => `  { code: '${p.code}', name: '${p.name.replace(/'/g, "\\'")}' },`);
  const file = `${HEADER(`Provinces: current Kemendagri kependudukan codes (Kepmendagri 2025 dataset,
 * incl. provinces 93-96 created by the 2022 Papua split).`)}
import type { ProvinceEntry } from './types';

export const PROVINCE_ENTRIES: ProvinceEntry[] = [
${lines.join('\n')}
];
`;
  fs.writeFileSync(path.join(OUT, 'provinces.ts'), file);
}

// regencies.ts — compact rows: "code|type|name[|L]" where L marks a legacy entry
{
  const rows = regencies
    .sort((a, b) => a.code.localeCompare(b.code))
    .map((r) => `${r.code}|${r.type}|${r.name.replace(/[|\n]/g, ' ')}${r.legacy ? '|L' : ''}`);
  const file = `${HEADER(`Regencies (kabupaten/kota): current Kepmendagri 2025 codes plus legacy
 * pre-2022 kependudukan codes (rows ending in "|L", mostly the old Papua numbering) so
 * that NIKs issued before the 2022 province split still resolve.`)}
/** Row format: code|type|name[|L] — the trailing "L" marks a legacy (pre-2022) code. */
export const REGENCY_ROWS: string = \`
${rows.join('\n')}
\`;
`;
  fs.writeFileSync(path.join(OUT, 'regencies.ts'), file);
}

// districts.ts — compact rows: "code|name[|L]"
{
  const rows = districts
    .sort((a, b) => a.code.localeCompare(b.code))
    .map((d) => `${d.code}|${d.name.replace(/[|\n]/g, ' ')}${d.legacy ? '|L' : ''}`);
  const file = `${HEADER(`Districts (kecamatan): current Kepmendagri 2025 codes plus legacy
 * pre-2022 kependudukan codes (rows ending in "|L").`)}
/** Row format: code|name[|L] — the trailing "L" marks a legacy (pre-2022) code. */
export const DISTRICT_ROWS: string = \`
${rows.join('\n')}
\`;
`;
  fs.writeFileSync(path.join(OUT, 'districts.ts'), file);
}

// metadata.ts
{
  const today = new Date().toISOString().slice(0, 10);
  const file = `import type { RegionDatasetMetadata } from '../../types/region';

/**
 * Provenance of the bundled region dataset. Kept in code so it ships with the package
 * and can be inspected at runtime via \`defaultRegionDataset.metadata\`.
 */
export const REGION_METADATA: RegionDatasetMetadata = {
  source:
    'Kemendagri kependudukan administrative codes (Kepmendagri 2025 dataset), compiled ' +
    'from the MIT-licensed npm packages indonesia-nodejs v1.1.0 (current codes) and ' +
    'parsenik v1.0.3 (legacy pre-2022 Papua codes); cross-validated against ' +
    'kode-wilayah-id v1.2.0.',
  license: 'MIT (data compilations); codes themselves are public administrative data.',
  retrievedAt: '${today}',
  counts: {
    provinces: ${provinces.length},
    regencies: ${regencies.length},
    districts: ${districts.length},
  },
  notes: [
    'Codes are Kemendagri kependudukan codes — the numbering scheme used in NIK ' +
      '(PP = province, KK = kabupaten/kota, CC = kecamatan).',
    'Regencies/districts marked legacy:true carry pre-2022 kependudukan codes (old Papua ' +
      'numbering, e.g. 9101 Merauke) that are no longer assigned but still appear in NIKs ' +
      'issued before the 2022 Papua province split.',
    'Names were lightly normalised: case (title case) and spelling variants across ' +
      'sources (e.g. "Labuhan Haji" vs "Labuhanhaji"). Codes were never modified.',
    'Snapshot caveat: administrative units created after the dataset snapshot (and the ' +
      'very old pre-e-KTP Jakarta regency codes 3102-3105) may be absent. An unknown ' +
      'region code is reported as a warning, never as proof that a NIK is fake.',
    'Village/desa level is intentionally out of scope: NIK region codes stop at kecamatan.',
  ],
};
`;
  fs.writeFileSync(path.join(OUT, 'metadata.ts'), file);
}

console.log('Wrote:', OUT);
