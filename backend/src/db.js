const { Pool, types } = require('pg');
types.setTypeParser(1082, (v) => v);                // DATE -> 'YYYY-MM-DD' string (no timezone shifts)
types.setTypeParser(1700, (v) => parseFloat(v));    // NUMERIC -> number
types.setTypeParser(20, (v) => parseInt(v, 10));    // BIGINT (COUNT) -> number

module.exports = new Pool({ connectionString: process.env.DATABASE_URL });
