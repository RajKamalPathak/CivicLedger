import cloudinary, { isCloudinaryConfigured } from '../config/cloudinary.js';

/**
 * Upload an in-memory Multer file buffer to Cloudinary (folder: civic-ledger/<stage>)
 * or fall back to a Data URI in non-production environments if Cloudinary is unconfigured.
 */
export async function uploadIssuePhoto(file, stage = 'before') {
  if (!file || !file.buffer) {
    throw new Error('No image file buffer provided for upload.');
  }

  if (!isCloudinaryConfigured()) {
    if (process.env.NODE_ENV === 'production') {
      const err = new Error(
        'Cloudinary is not configured in production. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.'
      );
      err.statusCode = 500;
      throw err;
    }

    console.warn(
      `[ImageUpload] Cloudinary unconfigured — encoding ${stage} photo (${file.mimetype}, ${file.size} bytes) as Data URI for local development.`
    );
    const base64 = file.buffer.toString('base64');
    return {
      url: `data:${file.mimetype};base64,${base64}`,
      publicId: '',
      uploadedAt: new Date(),
    };
  }

  const folder = `civic-ledger/${stage}`;

  const result = await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [{ quality: 'auto', fetch_format: 'auto', width: 1600, crop: 'limit' }],
      },
      (error, uploadResult) => {
        if (error) return reject(error);
        return resolve(uploadResult);
      }
    );
    stream.end(file.buffer);
  });

  return {
    url: result.secure_url,
    publicId: result.public_id,
    uploadedAt: new Date(),
  };
}

export async function deleteCloudinaryAsset(publicId) {
  if (!publicId || !isCloudinaryConfigured()) return;
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
  } catch (err) {
    console.warn(`[ImageUpload] Failed to delete Cloudinary asset ${publicId}:`, err.message);
  }
}
