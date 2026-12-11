const pool = require('./db');
const { ApiError } = require('./errors');

// Collects WHERE conditions with positional params. Every "?" in `sql` is replaced by the same $n.
class Where {
  constructor() { this.conds = []; this.params = []; }
  add(sql, value) {
    this.params.push(value);
    this.conds.push(sql.replace(/\?/g, `$${this.params.length}`));
    return this;
  }
  get sql() { return this.conds.length ? `WHERE ${this.conds.join(' AND ')}` : ''; }
}

const like = (s) => `%${String(s).trim().replace(/[\\%_]/g, '\\$&')}%`;

// Generic paginated list. `sortable` is a whitelist: { queryKey: 'sql expression {dir}' }
async function paginated({ select, from, where, query, sortable, defaultSort, defaultOrder = 'asc' }) {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 10, 1), 100);
  const dir = (query.order || defaultOrder).toLowerCase() === 'desc' ? 'DESC' : 'ASC';
  let expr = sortable[query.sort] || sortable[defaultSort];
  expr = expr.includes('{dir}') ? expr.replace(/\{dir\}/g, dir) : `${expr} ${dir}`;

  const total = (await pool.query(`SELECT COUNT(*) FROM ${from} ${where.sql}`, where.params)).rows[0].count;
  // select list must start with the id column: "1" is a stable tie-breaker for paging
  const rows = (await pool.query(
    `SELECT ${select} FROM ${from} ${where.sql} ORDER BY ${expr}, 1 LIMIT ${limit} OFFSET ${(page - 1) * limit}`,
    where.params
  )).rows;
  return { data: rows, meta: { page, limit, total, totalPages: Math.max(Math.ceil(total / limit), 1) } };
}

async function mustExist(table, id, field, label, extraWhere = '') {
  const { rows } = await pool.query(`SELECT * FROM ${table} WHERE id = $1 ${extraWhere}`, [id]);
  if (!rows[0]) throw new ApiError(400, 'VALIDATION_ERROR', 'Validation failed', { [field]: `Selected ${label.toLowerCase()} does not exist` });
  return rows[0];
}

module.exports = { Where, like, paginated, mustExist };
