import { Request, Response, NextFunction } from 'express';
import axios from 'axios';
import config from '../config';
import logger from '../utils/logger';
import { AppError } from '../types';

/**
 * Project controller - proxies requests to Java backend
 */
class ProjectController {
  private backendUrl = `${config.backendApi.baseUrl}/projects`;

  /**
   * Get all projects
   */
  async getAllProjects(_req: Request, res: Response, next: NextFunction) {
    try {
      logger.info('Fetching all projects from backend');
      const response = await axios.get(this.backendUrl, {
        timeout: config.backendApi.timeout,
      });

      res.json(response.data);
    } catch (error) {
      logger.error('Error fetching projects:', error);
      next(new AppError(500, 'Failed to fetch projects'));
    }
  }

  /**
   * Get project by ID
   */
  async getProject(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      logger.info(`Fetching project ${id} from backend`);

      const response = await axios.get(`${this.backendUrl}/${id}`, {
        timeout: config.backendApi.timeout,
      });

      res.json(response.data);
    } catch (error) {
      logger.error('Error fetching project:', error);
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        next(new AppError(404, 'Project not found'));
      } else {
        next(new AppError(500, 'Failed to fetch project'));
      }
    }
  }

  /**
   * Create project
   */
  async createProject(req: Request, res: Response, next: NextFunction) {
    try {
      logger.info('Creating project:', req.body);

      const response = await axios.post(this.backendUrl, req.body, {
        timeout: config.backendApi.timeout,
      });

      res.status(201).json(response.data);
    } catch (error) {
      logger.error('Error creating project:', error);
      next(new AppError(500, 'Failed to create project'));
    }
  }

  /**
   * Update project
   */
  async updateProject(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      logger.info(`Updating project ${id}:`, req.body);

      const response = await axios.put(`${this.backendUrl}/${id}`, req.body, {
        timeout: config.backendApi.timeout,
      });

      res.json(response.data);
    } catch (error) {
      logger.error('Error updating project:', error);
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        next(new AppError(404, 'Project not found'));
      } else {
        next(new AppError(500, 'Failed to update project'));
      }
    }
  }

  /**
   * Delete project
   */
  async deleteProject(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      logger.info(`Deleting project ${id}`);

      const response = await axios.delete(`${this.backendUrl}/${id}`, {
        timeout: config.backendApi.timeout,
      });

      res.json(response.data);
    } catch (error) {
      logger.error('Error deleting project:', error);
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        next(new AppError(404, 'Project not found'));
      } else {
        next(new AppError(500, 'Failed to delete project'));
      }
    }
  }
}

export const projectController = new ProjectController();
