const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isNonEmptyString(value, min = 1, max = 500) {
  return typeof value === 'string' && value.trim().length >= min && value.trim().length <= max;
}

function isValidEmail(value) {
  return typeof value === 'string' && EMAIL_REGEX.test(value.trim());
}

function isOneOf(value, allowed) {
  return allowed.includes(value);
}

function isValidDateString(value) {
  if (value === null || value === undefined || value === '') return true;
  if (typeof value !== 'string' || !DATE_REGEX.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime());
}

function parsePositiveInt(value) {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

// Builds a LIKE pattern from user input. Without this, typing "%" or "_" in the
// search box would act as a wildcard. Use it together with ESCAPE '\' in the SQL.
function likePattern(term) {
  const escaped = String(term).trim().replace(/[\\%_]/g, (ch) => `\\${ch}`);
  return `%${escaped}%`;
}

module.exports = {
  likePattern,
  isNonEmptyString,
  isValidEmail,
  isOneOf,
  isValidDateString,
  parsePositiveInt,
};
