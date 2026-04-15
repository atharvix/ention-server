const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const config = require('../../config');
const { BadRequestError } = require('../errors');

// Ensure upload directory exists
const ensureDir = (dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
};

/**
 * Disk storage factory
 */
const createDiskStorage = (subDir = '') => {
  return multer.diskStorage({
    destination: (req, file, cb) => {
      const uploadPath = path.join(config.upload.dir, subDir);
      ensureDir(uploadPath);
      cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const filename = `${uuidv4()}${ext}`;
      cb(null, filename);
    },
  });
};

/**
 * File filter factory
 */
const createFileFilter = (allowedTypes) => {
  return (req, file, cb) => {
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new BadRequestError(`File type ${file.mimetype} is not allowed`), false);
    }
  };
};

/**
 * Image upload middleware
 */
const uploadImages = (fieldName = 'images', maxCount = 5, subDir = 'images') => {
  return multer({
    storage: createDiskStorage(subDir),
    fileFilter: createFileFilter(config.upload.allowedImageTypes),
    limits: { fileSize: config.upload.maxFileSize },
  }).array(fieldName, maxCount);
};

/**
 * Single image upload middleware
 */
const uploadSingleImage = (fieldName = 'image', subDir = 'images') => {
  return multer({
    storage: createDiskStorage(subDir),
    fileFilter: createFileFilter(config.upload.allowedImageTypes),
    limits: { fileSize: config.upload.maxFileSize },
  }).single(fieldName);
};

/**
 * File upload middleware (documents/attachments)
 */
const uploadFiles = (fieldName = 'files', maxCount = 5, subDir = 'documents') => {
  return multer({
    storage: createDiskStorage(subDir),
    limits: { fileSize: config.upload.maxFileSize },
  }).array(fieldName, maxCount);
};

/**
 * Mixed upload middleware (multiple fields)
 */
const uploadMixed = (fields, subDir = 'uploads') => {
  return multer({
    storage: createDiskStorage(subDir),
    limits: { fileSize: config.upload.maxFileSize },
  }).fields(fields);
};

/**
 * Get the public URL of an uploaded file
 */
const getFileUrl = (filePath) => {
  if (!filePath) return null;
  const normalized = filePath.replace(/\\/g, '/');
  return `${config.app.url}/${normalized}`;
};

module.exports = {
  uploadImages,
  uploadSingleImage,
  uploadFiles,
  uploadMixed,
  getFileUrl,
};
