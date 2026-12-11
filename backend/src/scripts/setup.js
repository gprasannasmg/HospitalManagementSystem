// Drops and recreates the public schema, applies db/schema.sql and loads seed data.
// WARNING: destroys existing data. Usage: npm run db:setup
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const pool = require('../db');
const seed = require('./seed');

(async () => {
  await pool.query('DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;');
  await pool.query(fs.readFileSync(path.join(__dirname, '../../db/schema.sql'), 'utf8'));
  await seed(pool);
  const c = await pool.query('SELECT (SELECT COUNT(*) FROM departments) d, (SELECT COUNT(*) FROM doctors) dr, (SELECT COUNT(*) FROM patients) p, (SELECT COUNT(*) FROM appointments) a');
  console.log('Database ready:', c.rows[0]);
  await pool.end();
})().catch((e) => { console.error(e); process.exit(1); });
