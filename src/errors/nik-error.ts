/**
 * Error codes, structured issues, and the {@link NIKError} exception type.
 *
 * @packageDocumentation
 */

/** Field of a NIK (or of the parser input) an issue refers to. */
export type NIKIssueField = 'length' | 'characters' | 'birthDate' | 'gender' | 'region';

/**
 * Machine-readable codes reported in `errors[]` / `warnings[]`.
 *
 * The ten codes documented in the README are validation results and never
 * thrown. `INVALID_INPUT` is different: it is *thrown* as a {@link NIKError}
 * for programmatic misuse (a non-string NIK, invalid options, a malformed
 * custom dataset) and never appears inside a validation result.
 */
export type NIKErrorCode =
  /** Not exactly 16 characters after normalisation. */
  | 'INVALID_LENGTH'
  /** Characters other than digits 0-9 after normalisation. */
  | 'INVALID_CHARACTERS'
  /** The birth date components do not form a valid calendar date. */
  | 'INVALID_BIRTH_DATE'
  /** Day component is `00` or otherwise out of range. */
  | 'INVALID_DAY'
  /** Month component is `00` or greater than `12`. */
  | 'INVALID_MONTH'
  /** Resolved birth year is implausible (e.g. a future date under an explicit `yearPivot`). */
  | 'INVALID_YEAR'
  /** Day component is outside the male (01-31) and female (41-71) ranges. */
  | 'INVALID_GENDER_DATE'
  /** Province code is not present in the active region dataset. */
  | 'INVALID_REGION_CODE'
  /** Province is known but the kabupaten/kota or kecamatan code is not. */
  | 'REGION_NOT_FOUND'
  /** The two-digit birth year is plausible in more than one century. */
  | 'AMBIGUOUS_BIRTH_YEAR'
  /** Thrown only for programmatic misuse; never part of a validation result. */
  | 'INVALID_INPUT';

/**
 * A single, structured problem or caveat. Fatal issues go to `errors[]`,
 * non-fatal ones to `warnings[]`.
 */
export interface NIKIssue {
  /** Machine-readable code — see {@link NIKErrorCode}. */
  code: NIKErrorCode;
  /** Part of the NIK the issue refers to, when applicable. */
  field?: NIKIssueField;
  /** Human-readable, English explanation. */
  message: string;
}

/** Convenience factory for {@link NIKIssue} objects. */
export function issue(code: NIKErrorCode, message: string, field?: NIKIssueField): NIKIssue {
  const result: NIKIssue = { code, message };
  if (field !== undefined) result.field = field;
  return result;
}

/**
 * Exception thrown for programmatic misuse only (non-string NIK, invalid
 * options, malformed custom dataset). Validation problems themselves are
 * *returned* as structured issues, not thrown.
 */
export class NIKError extends Error {
  /** Machine-readable code — always `'INVALID_INPUT'` for thrown errors. */
  readonly code: NIKErrorCode;
  /** Input part the error refers to, when applicable. */
  readonly field?: NIKIssueField;

  constructor(code: NIKErrorCode, message: string, field?: NIKIssueField) {
    super(message);
    this.name = 'NIKError';
    this.code = code;
    if (field !== undefined) this.field = field;
  }
}
