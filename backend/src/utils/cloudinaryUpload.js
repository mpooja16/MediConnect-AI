const cloudinary = require('../config/cloudinary');
const AppError = require('./AppError');

/**
 * Streams a Multer in-memory buffer to Cloudinary.
 * @param {Buffer} fileBuffer
 * @param {string} folder - e.g. 'mediconnect/avatars', 'mediconnect/lab-reports'
 * @param {string} resourceType - 'image' | 'raw' (raw for PDFs)
 */
const uploadToCloudinary = (fileBuffer, folder, resourceType = 'image') => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder, resource_type: resourceType },
      (error, result) => {
        if (error) {
          return reject(new AppError('File upload failed', 500, 'UPLOAD_FAILED'));
        }
        resolve({ url: result.secure_url, publicId: result.public_id });
      }
    );
    uploadStream.end(fileBuffer);
  });
};

const deleteFromCloudinary = async (publicId, resourceType = 'image') => {
  if (!publicId) return;
  await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
};

module.exports = { uploadToCloudinary, deleteFromCloudinary };
