import { Router } from 'express';
import { aiController } from '../controllers/aiController';

const router = Router();

/**
 * AI routes
 */

// Generate PRD from idea
router.post('/prd/generate', aiController.generatePRD);

// Generate tech design from PRD
router.post('/tech-design/generate', aiController.generateTechDesign);

// Generate tasks from tech design
router.post('/tasks/generate', aiController.generateTasks);

// Generate test cases from task
router.post('/test-cases/generate', aiController.generateTestCases);

// Generate code from task
router.post('/code/generate', aiController.generateCode);

// Generic AI completion
router.post('/complete', aiController.complete);

export default router;
