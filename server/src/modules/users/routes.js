import { Router } from 'express';
import { AppError } from '../../middleware/error.js';
import { parseId } from '../../middleware/validate.js';
import * as usersService from './service.js';

const router = Router();

router.get('/users/:id', async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) throw new AppError(400, 'Invalid user ID');
    const profile = await usersService.getPublicProfile(id);
    res.json({ user: profile });
  } catch (err) {
    next(err);
  }
});

export default router;
