import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { clearAuthCookie, requireAuth, setAuthCookie, signToken } from '../../middleware/auth.js';
import * as authService from './service.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts. Please try again shortly.' },
});

router.post('/auth/signup', authLimiter, async (req, res, next) => {
  try {
    const user = await authService.signup(req.body || {});
    setAuthCookie(res, signToken(user));
    res.status(201).json({ user });
  } catch (err) {
    next(err);
  }
});

router.post('/auth/login', authLimiter, async (req, res, next) => {
  try {
    const user = await authService.login(req.body || {});
    setAuthCookie(res, signToken(user));
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

router.post('/auth/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await authService.getMe(req.user.id);
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

export default router;
