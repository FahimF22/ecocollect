import type { RequestHandler } from 'express';
import { z } from 'zod';
import { sendResponse } from '../../utils/response.js';
import * as categoryService from './category.service.js';

const idOrSlugParams = z.object({ idOrSlug: z.string().trim().min(1).max(80) });

export const listActive: RequestHandler = async (_req, res) => {
  const categories = await categoryService.listActiveCategories();
  sendResponse(res, { message: 'Categories fetched', data: categories });
};

export const getActive: RequestHandler = async (req, res) => {
  const { idOrSlug } = idOrSlugParams.parse(req.params);
  const category = await categoryService.getActiveCategory(idOrSlug);
  sendResponse(res, { message: 'Category fetched', data: category });
};
