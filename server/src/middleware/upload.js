import multer from 'multer';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const storage = multer.memoryStorage();

function fileFilter(_req, file, cb) {
  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    const err = new Error('Invalid file type. Only JPEG, PNG, and WebP images are permitted.');
    err.statusCode = 400;
    return cb(err, false);
  }
  return cb(null, true);
}

export const uploadSinglePhoto = (fieldName) =>
  multer({
    storage,
    limits: { fileSize: MAX_FILE_SIZE_BYTES },
    fileFilter,
  }).single(fieldName);
