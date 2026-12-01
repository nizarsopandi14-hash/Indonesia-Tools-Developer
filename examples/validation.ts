/**
 * Example 2 — validation: structural errors, warnings, and strict region mode.
 *
 * Run with: npx tsx examples/validation.ts
 *
 * All NIKs below are synthetic (see examples/basic.ts).
 */
import { validateNIK } from '../src';

const referenceDate = new Date('2026-12-01');

const samples: Array<{ label: string; nik: string; strict?: boolean }> = [
  { label: 'valid NIK', nik: '3204050201900001' },
  { label: 'formatted with spaces', nik: '3204 0502 0190 0001' },
  { label: 'too short', nik: '320405020190000' },
  { label: 'contains letters', nik: '32040502019A0001' },
  { label: 'impossible date (Feb 30)', nik: '3204053002040001' },
  { label: 'invalid gender day part (38)', nik: '3204053801900001' },
  { label: 'unknown province 99', nik: '9901010101900001' },
  { label: 'unknown province, strict region mode', nik: '9901010101900001', strict: true },
];

for (const sample of samples) {
  const { valid, errors, warnings } = validateNIK(sample.nik, {
    referenceDate,
    ...(sample.strict ? { strictRegion: true } : {}),
  });
  console.log(`\n[${sample.label}] → valid: ${valid}`);
  for (const error of errors) console.log('  ERROR  ', error.code, '—', error.message);
  for (const warning of warnings) console.log('  WARNING', warning.code, '—', warning.message);
}

// Structural vs region validation: by default an unknown region code is only a
// warning (it does not prove a NIK is fake); strictRegion makes it fatal.
