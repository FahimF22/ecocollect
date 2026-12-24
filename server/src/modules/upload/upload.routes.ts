import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { uploadImageBuffer } from '../../config/cloudinary.js';
import type { Role } from '../../constants/index.js';
import { authenticate } from '../../middlewares/auth.js';
import { imageUpload } from '../../middlewares/upload.js';
import { ApiError } from '../../utils/ApiError.js';
import { sendResponse } from '../../utils/response.js';

/** What an upload is for decides its Cloudinary folder and who may upload it. */
export const UPLOAD_PURPOSES = {
  'request-item': { folder: 'requests', roles: ['customer'] },
  'collection-proof': { folder: 'collections', roles: ['operator'] },
  avatar: { folder: 'avatars', roles: ['admin', 'operator', 'customer'] },
} as const satisfies Record<string, { folder: string; roles: readonly Role[] }>;

export type UploadPurpose = keyof typeof UPLOAD_PURPOSES;

const uploadBody = z.object({
  purpose: z.enum(Object.keys(UPLOAD_PURPOSES) as [UploadPurpose, ...UploadPurpose[]], {
    error: 'Choose a valid upload purpose',
  }),
});

const uploadImage: RequestHandler = async (req, res) => {
  const { purpose } = uploadBody.parse(req.body);
  const { folder, roles } = UPLOAD_PURPOSES[purpose];

  if (!(roles as readonly Role[]).includes(req.user!.role)) {
    throw ApiError.forbidden('You cannot upload this kind of image');
  }
  if (!req.file) throw ApiError.badRequest('Please choose an image to upload');

  const image = await uploadImageBuffer(req.file.buffer, folder);
  sendResponse(res, { statusCode: 201, message: 'Image uploaded', data: image });
};

const router = Router();

router.post('/image', authenticate, imageUpload('image'), uploadImage);

export default router;
