import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';

export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export async function authenticate(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) throw new ApiError(401, 'Authentication required');
  const { id } = jwt.verify(token, process.env.JWT_SECRET);
  req.user = await User.findById(id);
  if (!req.user) throw new ApiError(401, 'User no longer exists');
  next();
}
export function adminOnly(req, res, next) {
  if (req.user.role !== 'admin') throw new ApiError(403, 'Admin access required');
  next();
}
export function errorHandler(err, req, res, next) {
  let status = err.status || 500;
  if (['ValidationError', 'CastError'].includes(err.name)) status = 400;
  if (['JsonWebTokenError', 'TokenExpiredError'].includes(err.name)) status = 401;
  if (err.code === 11000) status = 409;
  if (status === 500) console.error(err.message);
  const message = status === 500 ? 'Internal server error' : err.code === 11000 ? 'Already exists' : err.message;
  res.status(status).json({ success: false, message });
}
