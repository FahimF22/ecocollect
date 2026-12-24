import type { RequestHandler } from 'express';
import { z } from 'zod';
import { sendResponse } from '../../utils/response.js';
import { idParams, statusBody } from '../../utils/validation.js';
import * as categoryService from './category.service.js';
import {
  createCategorySchema,
  listCategoriesQuery,
  priceSchema,
  updateCategorySchema,
} from './category.validation.js';

const idOrSlugParams = z.object({ idOrSlug: z.string().trim().min(1).max(80) });

// Public ---------------------------------------------------------------------

export const listActive: RequestHandler = async (_req, res) => {
  const categories = await categoryService.listActiveCategories();
  sendResponse(res, { message: 'Categories fetched', data: categories });
};

export const getActive: RequestHandler = async (req, res) => {
  const { idOrSlug } = idOrSlugParams.parse(req.params);
  const category = await categoryService.getActiveCategory(idOrSlug);
  sendResponse(res, { message: 'Category fetched', data: category });
};

// Admin ----------------------------------------------------------------------

export const list: RequestHandler = async (req, res) => {
  const query = listCategoriesQuery.parse(req.query);
  const { categories, meta } = await categoryService.listCategories(query);
  sendResponse(res, { message: 'Categories fetched', data: categories, meta });
};

export const pricing: RequestHandler = async (_req, res) => {
  const categories = await categoryService.listPricing();
  sendResponse(res, { message: 'Pricing fetched', data: categories });
};

export const getOne: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  const category = await categoryService.getCategory(id);
  sendResponse(res, { message: 'Category fetched', data: category });
};

export const create: RequestHandler = async (req, res) => {
  const input = createCategorySchema.parse(req.body ?? {});
  const category = await categoryService.createCategory(input, req.file, req.user!._id);
  sendResponse(res, { statusCode: 201, message: 'Category created', data: category });
};

export const update: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  const input = updateCategorySchema.parse(req.body ?? {});
  const category = await categoryService.updateCategory(id, input, req.file, req.user!._id);
  sendResponse(res, { message: 'Category updated', data: category });
};

export const setStatus: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  const { isActive } = statusBody.parse(req.body);
  const category = await categoryService.setCategoryStatus(id, isActive);
  sendResponse(res, {
    message: isActive ? 'Category activated' : 'Category deactivated',
    data: category,
  });
};

export const updatePrice: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  const { pricePerKg } = priceSchema.parse(req.body);
  const category = await categoryService.updateCategoryPrice(id, pricePerKg, req.user!._id);
  sendResponse(res, { message: 'Price updated', data: category });
};

export const remove: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  await categoryService.deleteCategory(id);
  sendResponse(res, { message: 'Category deleted' });
};
