import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { AppError } from '../../middleware/error.js';
import { parseId } from '../../middleware/validate.js';
import * as reviewsService from './service.js';

const router = Router();

router.post('/loans/:id/review', requireAuth, async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) throw new AppError(400, 'Invalid loan ID');
    const review = await reviewsService.createReview(id, req.user.id, req.body || {});
    res.status(201).json({ review });
  } catch (err) {
    next(err);
  }
});

export default router;
