/**
 * Example 1 — basic parsing of a NIK into structured information.
 *
 * Run with: npm run examples  (or: npx tsx examples/basic.ts)
 *
 * The NIK below is SYNTHETIC: it follows the documented NIK structure and uses
 * real administrative region codes, but it is not an issued number and does
 * not belong to any real person. Never parse or store real NIKs in examples.
 */
import { formatNIK, getAge, getGender, parseNIK } from '../src';

const syntheticNIK = '3204050201900001'; // 320405 | 02-01-90 | 0001 (male, 1990-01-02)

const parsed = parseNIK(syntheticNIK, { referenceDate: new Date('2026-12-01') });

console.log('Formatted NIK :', formatNIK(syntheticNIK));
console.log('Valid         :', parsed.valid);
console.log('Birth date    :', parsed.birthDate?.formatted); // 1990-01-02
console.log('Century rule  :', parsed.birthDate?.resolution.rule); // century-fallback
console.log('Age           :', parsed.age?.formatted); // 36 years, 10 months, 29 days
console.log('Gender        :', getGender(syntheticNIK)); // male
console.log('Province      :', parsed.region?.province?.name); // Jawa Barat
console.log('Kabupaten/Kota:', parsed.region?.regency?.name); // Bandung
console.log('Kecamatan     :', parsed.region?.district?.name); // Cileunyi
console.log(
  'Warnings      :',
  parsed.warnings.map((w) => w.code),
); // []

// Convenience getters:
console.log(
  'Age only      :',
  getAge(syntheticNIK, { referenceDate: new Date('2026-12-01') })?.years,
  'years',
);
