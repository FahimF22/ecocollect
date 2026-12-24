import type { RequestHandler } from 'express';
import multer from 'multer';
import { ApiError } from '../utils/ApiError.js';

/** 4 MB keeps a multipart request under Vercel's 4.5 MB serverless body limit. */
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES, files: 1, fields: 30 },
  fileFilter: (_req, file, callback) => {
    if ((ALLOWED_TYPES as readonly string[]).includes(file.mimetype)) return callback(null, true);
    callback(ApiError.badRequest('Only JPG, PNG or WebP images are allowed'));
  },
});

/**
 * The browser-provided MIME type can be faked, so also check the file's first
 * bytes (its "magic number") for a real JPEG, PNG or WebP signature.
 */
export function isRealImage(buffer: Buffer) {
  if (buffer.length < 12) return false;
  const jpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const png = buffer
    .subarray(0, 8)
    .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const webp =
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  return jpeg || png || webp;
}

/**
 * Parse a multipart form with at most one image in `field` (kept in memory as
 * `req.file`) and validate its type and size. The image itself is optional
 * here; controllers decide whether it is required.
 */
export const imageUpload =
  (field = 'image'): RequestHandler =>
  (req, res, next) => {
    upload.single(field)(req, res, (error: unknown) => {
      if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
          return next(ApiError.badRequest('Image must be 4 MB or smaller'));
        }
        if (error.code === 'LIMIT_UNEXPECTED_FILE') {
          return next(ApiError.badRequest(`Send the image in the "${field}" field`));
        }
        return next(ApiError.badRequest(error.message));
      }
      if (error) return next(error);

      if (req.file && !isRealImage(req.file.buffer)) {
        return next(ApiError.badRequest('The uploaded file is not a valid image'));
      }
      next();
    });
  };
