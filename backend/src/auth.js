const jwt = require('jsonwebtoken');
const router = require('express').Router();
const { ApiError } = require('./errors');

const secret = () => process.env.JWT_SECRET || 'dev-secret-change-me';

router.post('/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Validation failed', {
      ...(!username && { username: 'Username is required' }),
      ...(!password && { password: 'Password is required' }),
    });
  }
  const okUser = username === (process.env.ADMIN_USERNAME || 'admin');
  const okPass = password === (process.env.ADMIN_PASSWORD || 'admin123');
  if (!okUser || !okPass) throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid username or password');
  res.json({ token: jwt.sign({ sub: username }, secret(), { expiresIn: '8h' }), user: { username } });
});

function requireAuth(req, res, next) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) return next(new ApiError(401, 'UNAUTHORIZED', 'Login required'));
  try {
    req.user = jwt.verify(token, secret());
    next();
  } catch {
    next(new ApiError(401, 'UNAUTHORIZED', 'Session expired. Please log in again.'));
  }
}

module.exports = { router, requireAuth };
