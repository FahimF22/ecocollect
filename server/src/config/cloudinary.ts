import { v2 as cloudinary, type UploadApiOptions, type UploadApiResponse } from 'cloudinary';
import { env } from './env.js';
import { ApiError } from '../utils/ApiError.js';

export const isCloudinaryConfigured = Boolean(
  env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET,
);

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

/** All uploads live under one folder in the Cloudinary account. */
export const CLOUDINARY_ROOT = 'ecocollect';

export interface UploadedImage {
  url: string;
  publicId: string;
  width: number;
  height: number;
}

const toUploadedImage = (result: UploadApiResponse): UploadedImage => ({
  url: result.secure_url,
  publicId: result.public_id,
  width: result.width,
  height: result.height,
});

const assertConfigured = () => {
  if (!isCloudinaryConfigured) {
    throw new ApiError(503, 'Image uploads are not configured on the server');
  }
};

/** Upload an image from memory (multer buffer). */
export function uploadImageBuffer(buffer: Buffer, folder: string, options: UploadApiOptions = {}) {
  assertConfigured();
  return new Promise<UploadedImage>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `${CLOUDINARY_ROOT}/${folder}`,
        resource_type: 'image',
        transformation: [{ width: 1600, height: 1600, crop: 'limit', quality: 'auto' }],
        ...options,
      },
      (error, result) => {
        if (error || !result) return reject(error ?? new Error('Upload failed'));
        resolve(toUploadedImage(result));
      },
    );
    stream.end(buffer);
  });
}

/** Upload an image Cloudinary downloads itself from a public URL (used by the seed script). */
export async function uploadImageFromUrl(url: string, folder: string, publicId: string) {
  assertConfigured();
  const result = await cloudinary.uploader.upload(url, {
    folder: `${CLOUDINARY_ROOT}/${folder}`,
    public_id: publicId,
    overwrite: true,
    resource_type: 'image',
    transformation: [{ width: 1600, height: 1600, crop: 'limit', quality: 'auto' }],
  });
  return toUploadedImage(result);
}

/**
 * True only for images stored in this app's Cloudinary account under the given
 * folder, so clients can't attach arbitrary external URLs to records.
 */
export function isOwnImageUrl(url: string, folder: string) {
  if (!env.CLOUDINARY_CLOUD_NAME) return false;
  const prefix = `https://res.cloudinary.com/${env.CLOUDINARY_CLOUD_NAME}/image/upload/`;
  return url.startsWith(prefix) && url.includes(`/${CLOUDINARY_ROOT}/${folder}/`);
}

/** Best-effort delete; a failure here must never break the main operation. */
export async function deleteImage(publicId?: string | null) {
  if (!publicId || !isCloudinaryConfigured) return;
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
  } catch (error) {
    console.error('Cloudinary delete failed:', error);
  }
}
