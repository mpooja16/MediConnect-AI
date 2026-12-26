const multer = require('multer');
const AppError = require('../utils/AppError');

// ── In-memory storage: we stream buffer straight to Cloudinary, never touch disk ──
const storage = multer.memoryStorage();

const ALLOWED_MIME_TYPES = {
  avatar: ['image/jpeg', 'image/png', 'image/webp'],
  labReport: ['image/jpeg', 'image/png', 'application/pdf'],
  document: ['application/pdf', 'image/jpeg', 'image/png'],
};

const MAX_FILE_SIZE_MB = {
  avatar: 5,
  labReport: 15,
  document: 15,
};

const createUploader = (fieldType) => {
  return multer({
    storage,
    limits: { fileSize: MAX_FILE_SIZE_MB[fieldType] * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
      if (!ALLOWED_MIME_TYPES[fieldType].includes(file.mimetype)) {
        return cb(
          new AppError(
            `Invalid file type. Allowed: ${ALLOWED_MIME_TYPES[fieldType].join(', ')}`,
            400,
            'INVALID_FILE_TYPE'
          ),
          false
        );
      }
      cb(null, true);
    },
  });
};

module.exports = {
  uploadAvatar: createUploader('avatar').single('avatar'),
  uploadLabReport: createUploader('labReport').single('report'),
  uploadDocument: createUploader('document').array('documents', 5), // max 5 files
};
