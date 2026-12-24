import type { RequestHandler } from 'express';
import { sendResponse } from '../../utils/response.js';
import * as aiService from './ai.service.js';
import { chatSchema } from './ai.validation.js';

export const chat: RequestHandler = async (req, res) => {
  const { messages } = chatSchema.parse(req.body);
  const user = req.user ? { name: req.user.name, role: req.user.role } : undefined;
  const data = await aiService.chat(messages, user);
  sendResponse(res, { message: 'Assistant replied', data });
};
