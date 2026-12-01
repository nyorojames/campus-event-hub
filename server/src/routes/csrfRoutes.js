import { Router } from 'express';
import { getCsrfToken } from '../controllers/csrfController.js';

const router = Router();

router.get('/csrf-token', getCsrfToken);

export default router;
