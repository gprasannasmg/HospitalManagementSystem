const router = require('express').Router();
const pool = require('../db');
const { ApiError, wrap } = require('../errors');
const { z, parse, text, optText, idParam } = require('../validate');
const { Where, like, paginated } = require('../query');

const schema = z.object({ name: text('Name', 100), description: optText('Description', 500) });

router.get('/', wrap(async (req, res) => {
  const w = new Where();
  if (req.query.search) w.add(`d.name ILIKE ?`, like(req.query.search));
  res.json(await paginated({
    select: `d.id, d.name, d.description, (SELECT COUNT(*) FROM doctors x WHERE x.department_id = d.id) AS doctor_count`,
    from: 'departments d', where: w, query: req.query,
    sortable: { id: 'd.id', name: 'lower(d.name)', doctor_count: 'doctor_count' }, defaultSort: 'name',
  }));
}));

router.get('/:id', wrap(async (req, res) => {
  const { rows } = await pool.query('SELECT id, name, description FROM departments WHERE id = $1', [idParam(req)]);
  if (!rows[0]) throw new ApiError(404, 'NOT_FOUND', 'Department not found');
  res.json(rows[0]);
}));

router.post('/', wrap(async (req, res) => {
  const b = parse(schema, req.body);
  const { rows } = await pool.query('INSERT INTO departments (name, description) VALUES ($1,$2) RETURNING id, name, description', [b.name, b.description]);
  res.status(201).json(rows[0]);
}));

router.put('/:id', wrap(async (req, res) => {
  const id = idParam(req);
  const b = parse(schema, req.body);
  const { rows } = await pool.query('UPDATE departments SET name=$1, description=$2 WHERE id=$3 RETURNING id, name, description', [b.name, b.description, id]);
  if (!rows[0]) throw new ApiError(404, 'NOT_FOUND', 'Department not found');
  res.json(rows[0]);
}));

router.delete('/:id', wrap(async (req, res) => {
  const id = idParam(req);
  const { rows } = await pool.query('SELECT (SELECT COUNT(*) FROM doctors WHERE department_id=$1) AS n, EXISTS(SELECT 1 FROM departments WHERE id=$1) AS found', [id]);
  if (!rows[0].found) throw new ApiError(404, 'NOT_FOUND', 'Department not found');
  if (rows[0].n > 0) throw new ApiError(409, 'CONFLICT', `Cannot delete: ${rows[0].n} doctor(s) belong to this department. Move or remove them first.`);
  await pool.query('DELETE FROM departments WHERE id=$1', [id]);
  res.json({ message: 'Department deleted' });
}));

module.exports = router;
