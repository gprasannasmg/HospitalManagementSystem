class ApiError extends Error {
  constructor(status, code, message, details = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

// Express 4 does not catch rejected promises, so wrap async handlers.
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Friendly messages for named DB constraints
const CONSTRAINTS = {
  uq_departments_name: { field: 'name', message: 'A department with this name already exists' },
  uq_doctors_email: { field: 'email', message: 'A doctor with this email already exists' },
  uq_doctor_slot_active: { field: 'time_slot', message: 'This doctor already has an appointment in that date and time slot' },
};

function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  let e = err;
  if (!(e instanceof ApiError)) {
    if (err.type === 'entity.parse.failed') e = new ApiError(400, 'INVALID_JSON', 'Request body is not valid JSON');
    else if (err.code === '23505') {
      const c = CONSTRAINTS[err.constraint];
      e = new ApiError(409, 'CONFLICT', c?.message || 'Duplicate value', c ? { [c.field]: c.message } : {});
    } else if (err.code === '23503') e = new ApiError(409, 'CONFLICT', 'This record is referenced by other records');
    else if (err.code === '23514' || err.code === '22P02' || err.code === '22007') e = new ApiError(400, 'VALIDATION_ERROR', 'Invalid value supplied');
    else {
      console.error(err);
      e = new ApiError(500, 'INTERNAL_ERROR', 'Something went wrong on the server');
    }
  }
  res.status(e.status).json({ error: { code: e.code, message: e.message, details: e.details } });
}

module.exports = { ApiError, wrap, errorHandler };
