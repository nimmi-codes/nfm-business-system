import mongoose from 'mongoose';

export class HttpError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export function isDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(value) && value >= '2000-01-01';
}

export const isId = (value) => typeof value === 'string' && mongoose.isValidObjectId(value) && value.length === 24;

// Reads fields from a request body and collects one error message per wrong field.
export function reader(body = {}) {
  const errors = {};
  const fail = (field, message) => {
    errors[field] ??= message;
  };

  return {
    fail,
    text(field, { label, required = false, max = 200 } = {}) {
      const value = typeof body[field] === 'string' ? body[field].trim() : '';
      if (required && !value) fail(field, `Enter ${label}`);
      if (value.length > max) fail(field, `Use ${max} letters or fewer`);
      return value;
    },
    date(field, { label, required = false } = {}) {
      const value = body[field];
      if (!value) {
        if (required) fail(field, `Choose ${label}`);
        return null;
      }
      if (!isDate(value)) fail(field, 'Enter a correct date');
      return value;
    },
    // Money arrives as whole cents.
    cents(field, { label, required = false, min = 0 } = {}) {
      const value = body[field];
      if (value === undefined || value === null || value === '') {
        if (required) fail(field, `Enter ${label}`);
        return null;
      }
      if (!Number.isSafeInteger(value) || value < min || value > 1e13) {
        fail(field, min > 0 ? 'Enter an amount above 0' : 'Enter a correct amount');
      }
      return value;
    },
    choice(field, options, { label } = {}) {
      const value = body[field];
      if (!options.includes(value)) fail(field, `Choose ${label}`);
      return value;
    },
    id(field, { label, required = false } = {}) {
      const value = body[field];
      if (!value) {
        if (required) fail(field, `Choose ${label}`);
        return null;
      }
      if (!isId(value)) fail(field, `Choose ${label}`);
      return value;
    },
    check() {
      if (Object.keys(errors).length) throw new HttpError(400, 'Please fix the marked fields', errors);
    },
  };
}

export async function findOr404(Model, id, name) {
  const doc = isId(id) ? await Model.findById(id) : null;
  if (!doc) throw new HttpError(404, `${name} not found`);
  return doc;
}
