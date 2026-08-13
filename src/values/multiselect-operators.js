/**
 * Constants for multiselect field operators
 * Used in segment builder conditions to define inclusion/exclusion logic
 */

// Operator keys - used internally in the application
export const OPERATOR_KEYS = {
  ANY: 'any',
  INCLUDE: 'include',
  EXCLUDE: 'exclude',
  EXCLUDE_EXCEPT: 'exclude_except',
  INCLUDE_ONLY: 'include_only',
};

// Operator labels - user-facing text displayed in the UI
export const OPERATOR_LABELS = {
  [OPERATOR_KEYS.ANY]: 'Any',
  [OPERATOR_KEYS.INCLUDE]: 'Has any of the following',
  [OPERATOR_KEYS.EXCLUDE]: 'Does not have any of the following',
  [OPERATOR_KEYS.EXCLUDE_EXCEPT]: 'Has any except the following',
  [OPERATOR_KEYS.INCLUDE_ONLY]: 'Does not have any except the following',
};

// Short labels for inclusion dropdown (ContactsV2)
export const INCLUSION_LABELS = {
  [OPERATOR_KEYS.ANY]: 'any',
  [OPERATOR_KEYS.INCLUDE]: 'any of the following',
  [OPERATOR_KEYS.EXCLUDE]: 'any except the following',
};

// All available operators
export const ALL_OPERATORS = [
  OPERATOR_KEYS.ANY,
  OPERATOR_KEYS.INCLUDE,
  OPERATOR_KEYS.EXCLUDE_EXCEPT,
  OPERATOR_KEYS.EXCLUDE,
  OPERATOR_KEYS.INCLUDE_ONLY,
];

// Default operators for backward compatibility
export const DEFAULT_AVAILABLE_OPERATORS = [
  OPERATOR_KEYS.ANY,
  OPERATOR_KEYS.INCLUDE,
  OPERATOR_KEYS.EXCLUDE,
];
