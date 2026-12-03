


export const sanitizeMobile = (val: string): string => {
  if (!val) return '';
  return val.replace(/\D/g, '').slice(0, 10);
};

/**
 * Strips non-digit characters and clamps/limits to 3 digits (e.g. 1 to 120).
 */
export const sanitizeAge = (val: string): string => {
  if (!val) return '';
  return val.replace(/\D/g, '').slice(0, 3);
};

/**
 * Strips all non-digit characters for numeric monetary or count fields.
 */
export const sanitizeDigits = (val: string, maxLen?: number): string => {
  if (!val) return '';
  const digits = val.replace(/\D/g, '');
  return maxLen ? digits.slice(0, maxLen) : digits;
};

/**
 * Trims leading/trailing whitespaces and lowercases email address.
 */
export const sanitizeEmail = (val: string): string => {
  if (!val) return '';
  return val.trim().toLowerCase();
};


export const sanitizeAlphanumeric = (val: string, maxLen = 30): string => {
  if (!val) return '';
  return val.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, maxLen);
};


export const sanitizeText = (val: string, maxLen?: number): string => {
  if (!val) return '';
  // Remove HTML angle brackets to prevent accidental HTML injection
  const cleaned = val.replace(/[<>]/g, '');
  return maxLen ? cleaned.slice(0, maxLen) : cleaned;
};
