import { Router } from 'express';
import { optionalAuth, requireAuth } from '../../middleware/auth.js';
import { AppError } from '../../middleware/error.js';
import { parseId } from '../../middleware/validate.js';
import * as itemsService from './service.js';

const router = Router();

router.get('/items', optionalAuth, async (req, res, next) => {
  try {
    const items = await itemsService.listItems({
      q: req.query.q,
      category: req.query.category,
      scope: req.query.scope || (req.user ? 'community' : 'all'),
      page: req.query.page,
      userCommunity: req.user?.community,
    });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.get('/items/mine', requireAuth, async (req, res, next) => {
  try {
    const items = await itemsService.listMyItems(req.user.id);
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.get('/items/:id', async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) throw new AppError(400, 'Invalid item ID');
    const item = await itemsService.getItemById(id);
    res.json({ item });
  } catch (err) {
    next(err);
  }
});

router.post('/items', requireAuth, async (req, res, next) => {
  try {
    const item = await itemsService.createItem(req.user.id, req.body || {});
    res.status(201).json({ item });
  } catch (err) {
    next(err);
  }
});

router.patch('/items/:id', requireAuth, async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) throw new AppError(400, 'Invalid item ID');
    const item = await itemsService.updateItem(id, req.user.id, req.body || {});
    res.json({ item });
  } catch (err) {
    next(err);
  }
});

export default router;
