/**
 * Internal record shapes used by the generated data files and dataset builder.
 *
 * @packageDocumentation
 */

import type { ProvinceInfo, RegencyType } from '../../types/region';

/** Row shape emitted by scripts/build-region-data.mjs for provinces. */
export interface ProvinceEntry {
  code: string;
  name: string;
}

/** Row shape emitted by scripts/build-region-data.mjs for kabupaten/kota. */
export interface RegencyEntry {
  code: string;
  type: RegencyType;
  name: string;
  legacy?: boolean;
}

/** Row shape emitted by scripts/build-region-data.mjs for kecamatan. */
export interface DistrictEntry {
  code: string;
  name: string;
  legacy?: boolean;
}

/** Maps from region code to the corresponding record, per dataset level. */
export interface RegionIndex {
  provinces: Map<string, ProvinceInfo>;
  regencies: Map<string, RegencyEntry>;
  districts: Map<string, DistrictEntry>;
}
