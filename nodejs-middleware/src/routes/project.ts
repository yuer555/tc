import { Router } from 'express';
import { projectController } from '../controllers/projectController';

const router = Router();

/**
 * Project proxy routes to Java backend
 */

// Forward all project requests to Java backend
router.get('/', projectController.getAllProjects);
router.get('/:id', projectController.getProject);
router.post('/', projectController.createProject);
router.put('/:id', projectController.updateProject);
router.delete('/:id', projectController.deleteProject);

export default router;
