import jwt from 'jsonwebtoken';
import User from '../models/User.js';

// Requires a valid "Authorization: Bearer <token>" header
export async function protect(req, res, next) {
  const [type, token] = (req.headers.authorization || '').split(' ');
  if (type !== 'Bearer' || !token) return res.status(401).json({ message: 'Please log in' });

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return res.status(401).json({ message: 'Session expired, please log in again' });
  }

  try {
    // Read the user on every request so disabled accounts lose access immediately
    const user = await User.findById(payload.id);
    if (!user || !user.isActive) return res.status(401).json({ message: 'Account is not active' });
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

// Use after protect, e.g. allow('admin')
export const allow = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ message: 'Not allowed' });