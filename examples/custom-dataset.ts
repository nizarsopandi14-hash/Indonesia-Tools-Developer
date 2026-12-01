/**
 * Example 3 — custom region datasets.
 *
 * Run with: npx tsx examples/custom-dataset.ts
 *
 * Two approaches are shown:
 * 1. createRegionDataset() — patch records over the bundled dataset
 *    (add newly created regions, correct names, add your own legacy codes).
 * 2. A fully custom dataset object — complete control, including metadata.
 *
 * All NIKs below are synthetic (see examples/basic.ts).
 */
import { createRegionDataset, defaultRegionDataset, parseNIK, type RegionDataset } from '../src';

// --- 1. Patch the bundled dataset -----------------------------------------
const patched = createRegionDataset({
  // A kecamatan created after the dataset snapshot:
  districts: [{ code: '320499', name: 'Kecamatan Contoh Baru' }],
});

const patchedResult = parseNIK('3204990201900001', {
  referenceDate: new Date('2026-12-01'),
  regionDataset: patched,
});
console.log('Patched dataset  →', patchedResult.region?.district?.name); // Kecamatan Contoh Baru
console.log('Patched counts   →', patched.metadata.counts);

// --- 2. Fully custom dataset ------------------------------------------------
const custom: RegionDataset = {
  metadata: {
    source: 'internal master data',
    license: 'proprietary',
    retrievedAt: '2026-12-01',
    counts: { provinces: 1, regencies: 1, districts: 1 },
    notes: ['Example fixture — replace with your own data and document its origin.'],
  },
  provinces: [{ code: '81', name: 'Provinsi Contoh' }],
  regencies: [{ code: '8101', name: 'Kabupaten Contoh', type: 'Kabupaten' }],
  districts: [{ code: '810101', name: 'Kecamatan Contoh' }],
};

const customResult = parseNIK('8101010101800001', {
  referenceDate: new Date('2026-12-01'),
  regionDataset: custom,
});
console.log('Custom dataset   →', customResult.region?.province?.name); // Provinsi Contoh

// The bundled dataset is untouched:
console.log('Bundled counts   →', defaultRegionDataset.metadata.counts);
