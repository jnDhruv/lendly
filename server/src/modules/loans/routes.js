import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { AppError } from '../../middleware/error.js';
import { parseId } from '../../middleware/validate.js';
import * as loansService from './service.js';

const router = Router();

router.post('/items/:id/request', requireAuth, async (req, res, next) => {
  try {
    const itemId = parseId(req.params.id);
    if (!itemId) throw new AppError(400, 'Invalid item ID');
    const loan = await loansService.requestLoan(itemId, req.user.id, req.body || {});
    res.status(201).json({ loan });
  } catch (err) {
    next(err);
  }
});

router.get('/loans/mine', requireAuth, async (req, res, next) => {
  try {
    const role = req.query.role === 'lender' ? 'lender' : 'borrower';
    const loans = await loansService.listMyLoans(req.user.id, role);
    res.json({ loans });
  } catch (err) {
    next(err);
  }
});

router.get('/loans/:id', requireAuth, async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) throw new AppError(400, 'Invalid loan ID');
    const loan = await loansService.getLoanById(id, req.user.id);
    res.json({ loan });
  } catch (err) {
    next(err);
  }
});

router.post('/loans/:id/approve', requireAuth, async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) throw new AppError(400, 'Invalid loan ID');
    const loan = await loansService.approveLoan(id, req.user.id);
    res.json({ loan });
  } catch (err) {
    next(err);
  }
});

for (const action of ['decline', 'cancel', 'handover', 'return']) {
  router.post(`/loans/:id/${action}`, requireAuth, async (req, res, next) => {
    try {
      const id = parseId(req.params.id);
      if (!id) throw new AppError(400, 'Invalid loan ID');
      const loan = await loansService.transitionLoan(id, req.user.id, action, req.body?.note);
      res.json({ loan });
    } catch (err) {
      next(err);
    }
  });
}

router.post('/loans/:id/report', requireAuth, async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) throw new AppError(400, 'Invalid loan ID');
    const loan = await loansService.reportIssue(id, req.user.id, req.body?.note);
    res.json({ loan });
  } catch (err) {
    next(err);
  }
});

export default router;
