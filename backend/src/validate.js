const { z } = require('zod');
const { ApiError } = require('./errors');

// Validates data against a zod schema; throws 400 with { field: message } details
function parse(schema, data) {
  const r = schema.safeParse(data ?? {});
  if (r.success) return r.data;
  const details = {};
  for (const i of r.error.issues) {
    const k = i.path.join('.') || '_';
    if (!details[k]) details[k] = i.message;
  }
  throw new ApiError(400, 'VALIDATION_ERROR', 'Validation failed', details);
}

const blankToUndef = (v) => (v === '' || v === null ? undefined : v);

const text = (label, max = 100) =>
  z.string({ required_error: `${label} is required`, invalid_type_error: `${label} must be text` })
    .trim().min(1, `${label} is required`).max(max, `${label} must be at most ${max} characters`);

const optText = (label, max = 500) =>
  z.preprocess((v) => (v === '' ? null : v),
    z.string().trim().max(max, `${label} must be at most ${max} characters`).nullish().transform((v) => v || null));

const phone = (label = 'Phone') =>
  text(label, 20).regex(/^\+?[0-9][0-9\s-]{6,14}$/, `Enter a valid ${label.toLowerCase()} number`);

const emailField = z.string({ required_error: 'Email is required' }).trim().toLowerCase()
  .min(1, 'Email is required').email('Enter a valid email address').max(150);
const optEmail = z.preprocess(blankToUndef, emailField.nullish().transform((v) => v || null));

const num = (label) =>
  z.preprocess(blankToUndef, z.coerce.number({ required_error: `${label} is required`, invalid_type_error: `${label} must be a number` }));

const idField = (label) =>
  z.preprocess(blankToUndef,
    z.coerce.number({ required_error: `${label} is required`, invalid_type_error: `${label} is required` })
      .int(`${label} is required`).positive(`${label} is required`));

const validDate = (s) => !Number.isNaN(Date.parse(s)) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;
const dateStr = (label) =>
  z.string({ required_error: `${label} is required`, invalid_type_error: `${label} is required` })
    .regex(/^\d{4}-\d{2}-\d{2}$/, `${label} must be in YYYY-MM-DD format`)
    .refine(validDate, `Enter a valid ${label.toLowerCase()}`);

function idParam(req, name = 'id') {
  const n = Number(req.params[name]);
  if (!Number.isInteger(n) || n <= 0) throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid id', { [name]: 'Id must be a positive integer' });
  return n;
}

module.exports = { z, parse, text, optText, phone, emailField, optEmail, num, idField, dateStr, validDate, idParam };
