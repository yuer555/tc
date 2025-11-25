import { Router } from 'express';
import { healthController } from '../controllers/healthController';

const router = Router();

/**
 * Health check routes
 */
router.get('/', healthController.check);
router.get('/ready', healthController.readiness);
router.get('/live', healthController.liveness);

export default router;
