import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { User } from '../models/index.js';
import { ApiError } from '../middleware/index.js';

const router = Router();
router.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 30 }));
const session = (user) => ({
  success: true,
  data: {
    token: jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '8h' }),
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
  },
});
function credentials({ email, password } = {}) {
  if (typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email)) throw new ApiError(400, 'Valid email required');
  if (typeof password !== 'string' || password.length < 8) throw new ApiError(400, 'Password needs 8+ characters');
  return { email: email.toLowerCase(), password };
}
router.post('/register', async (req, res) => {
  const { email, password } = credentials(req.body);
  const user = await User.create({ name: req.body.name, email, password: await bcrypt.hash(password, 12) });
  res.status(201).json(session(user));
});
router.post('/login', async (req, res) => {
  const { email, password } = credentials(req.body);
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await bcrypt.compare(password, user.password))) throw new ApiError(401, 'Invalid credentials');
  res.json(session(user));
});
export default router;
