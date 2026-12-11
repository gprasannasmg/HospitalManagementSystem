const express = require('express');
const cors = require('cors');
const { ApiError, errorHandler } = require('./errors');
const auth = require('./auth');

const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN || true }));
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', auth.router);          // public
app.use('/api', auth.requireAuth);          // everything below needs a valid token

app.use('/api/departments', require('./routes/departments'));
app.use('/api/doctors', require('./routes/doctors'));
app.use('/api/patients', require('./routes/patients'));
app.use('/api/appointments', require('./routes/appointments'));
app.use('/api/dashboard', require('./routes/dashboard'));

app.use('/api', (req, res, next) => next(new ApiError(404, 'NOT_FOUND', 'Route not found')));
app.use(errorHandler);

module.exports = app;
