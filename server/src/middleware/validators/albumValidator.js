import { body, param } from 'express-validator';

// Turns an empty field ("" or spaces) into null
function emptyToNull(value) {
  if (value === undefined || value === null) return null;
  if (typeof value === 'string' && value.trim() === '') return null;
  return value;
}

// Rep creates an album; linking it to an event (postId) is optional
export const createAlbumRules = [
  body('clubId').isInt({ min: 1 }).withMessage('Club is required').toInt(),
  body('title')
    .isString()
    .withMessage('Album title is required')
    .trim()
    .isLength({ min: 3, max: 160 })
    .withMessage('Album title must be between 3 and 160 characters'),
  // "No event" arrives as an empty value and becomes null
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

// Rep renames an album
export const updateAlbumRules = [
  body('title')
    .isString()
    .withMessage('Album title is required')
    .trim()
    .isLength({ min: 3, max: 160 })
    .withMessage('Album title must be between 3 and 160 characters'),
];

// Rep edits a photo's caption
export const updatePhotoRules = [
  // An empty caption removes it
  body('caption')
    .customSanitizer((value) => (typeof value === 'string' ? value.trim() : ''))
    .isLength({ max: 200 })
    .withMessage('Caption must be 200 characters or fewer'),
];

// :albumId and :photoId in the URL must be positive numbers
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

