import { body, param } from 'express-validator';
import { handleValidationErrors } from './authValidator.js';

function emptyToNull(value) {
  if (value === undefined || value === null) return null;
  if (typeof value === 'string' && value.trim() === '') return null;
  return value;
}

export const createAlbumRules = [
  body('clubId').isInt({ min: 1 }).withMessage('Club is required').toInt(),
  body('title')
    .isString()
    .withMessage('Album title is required')
    .trim()
    .isLength({ min: 3, max: 160 })
    .withMessage('Album title must be between 3 and 160 characters'),
  body('postId')
    .customSanitizer(emptyToNull)
    .custom((value) => {
      if (value === null) return true;
      const num = Number(value);
      if (!Number.isInteger(num) || num < 1) {
        throw new Error('Selected event must be a valid post ID');
      }
      return true;
    })
    .customSanitizer((value) => (value === null ? null : Number(value))),
];

export const updateAlbumRules = [
  body('title')
    .isString()
    .withMessage('Album title is required')
    .trim()
    .isLength({ min: 3, max: 160 })
    .withMessage('Album title must be between 3 and 160 characters'),
];

export const updatePhotoRules = [
  // An empty caption removes it
  body('caption')
    .customSanitizer((value) => (typeof value === 'string' ? value.trim() : ''))
    .isLength({ max: 200 })
    .withMessage('Caption must be 200 characters or fewer'),
];

export const albumIdParamRule = [
  param('albumId')
    .isInt({ min: 1 })
    .withMessage('Album ID must be a positive integer')
    .toInt(),
];

export const photoIdParamRule = [
  param('photoId')
    .isInt({ min: 1 })
    .withMessage('Photo ID must be a positive integer')
    .toInt(),
];

export { handleValidationErrors };
