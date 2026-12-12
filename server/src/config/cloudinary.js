import { v2 as cloudinary } from 'cloudinary';

export function isCloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  );
}

export function configureCloudinary() {
  if (!isCloudinaryConfigured()) {
    if (process.env.NODE_ENV === 'production') {
      console.warn(
        '[Cloudinary] WARNING: CLOUDINARY_* env vars are missing in production. Image uploads will fail until configured.'
      );
    } else {
      console.warn(
        '[Cloudinary] Not configured in development — falling back to base64 Data URI encoding for uploaded images.'
      );
    }
    return false;
  }

  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });

  console.log(`[Cloudinary] Configured cloud: ${process.env.CLOUDINARY_CLOUD_NAME}`);
  return true;
}

export default cloudinary;
