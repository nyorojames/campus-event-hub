import { body, param, query } from 'express-validator';
import { handleValidationErrors } from './authValidator.js';

function emptyToNull(value) {
  if (value === undefined || value === null) return null;
  if (typeof value === 'string' && value.trim() === '') return null;
  return value;
}

function assertPositiveInt(value, label) {
  const num = Number(value);
  if (!Number.isInteger(num) || num < 1) {
    throw new Error(`${label} must be a valid ID`);
  }
}

const postContentRules = [
  body('type')
    .isIn(['event', 'announcement'])
    .withMessage('Post type must be event or announcement'),
  body('title')
    .isString()
    .withMessage('Title is required')
    .trim()
    .isLength({ min: 3, max: 160 })
    .withMessage('Title must be between 3 and 160 characters'),
  body('body')
    .isString()
    .withMessage('Content is required')
    .trim()
    .isLength({ min: 10, max: 5000 })
    .withMessage('Content must be between 10 and 5000 characters'),
  body('campusId')
    .customSanitizer(emptyToNull)
    .custom((value, { req }) => {
      if (value === null) {
        if (req.body?.type === 'event') {
          throw new Error('Campus is required for events');
        }
        return true;
      }
      assertPositiveInt(value, 'Campus');
      return true;
    })
    .customSanitizer((value) => (value === null ? null : Number(value))),
  body('categoryId')
    .customSanitizer(emptyToNull)
    .custom((value) => {
      if (value === null) return true;
      assertPositiveInt(value, 'Category');
      return true;
    })
    .customSanitizer((value) => (value === null ? null : Number(value))),
  body('startsAt')
    .customSanitizer(emptyToNull)
    .custom((value, { req }) => {
      if (req.body?.type !== 'event') return true;
      if (value === null) {
        throw new Error('Start date and time are required for events');
      }
      if (Number.isNaN(Date.parse(String(value)))) {
        throw new Error('Please enter a valid event date and time');
      }
      return true;
    })
    .customSanitizer((value, { req }) => {
      if (req.body?.type !== 'event' || value === null) return null;
      return new Date(String(value)).toISOString();
    }),
  body('venue')
    .customSanitizer(emptyToNull)
    .custom((value, { req }) => {
      if (req.body?.type !== 'event') return true;
      if (typeof value !== 'string') {
        throw new Error('Venue is required for events');
      }
      const trimmed = value.trim();
      if (trimmed.length < 2 || trimmed.length > 200) {
        throw new Error('Venue must be between 2 and 200 characters');
      }
      return true;
    })
    .customSanitizer((value, { req }) => {
      if (req.body?.type !== 'event' || typeof value !== 'string') return null;
      return value.trim();
    }),
  body('openToNonMembers')
    .optional()
    .isBoolean()
    .withMessage('openToNonMembers must be true or false')
    .toBoolean(),
];

export const createPostRules = [
  body('clubId').isInt({ min: 1 }).withMessage('Club is required').toInt(),
  ...postContentRules,
  // Clients may only save as draft or submit as pending; never allow self-publishing
  body('status')
    .customSanitizer((value) => {
      const clean = emptyToNull(value);
      return clean === null ? 'pending' : String(clean).trim().toLowerCase();
    })
    .isIn(['pending', 'draft'])
    .withMessage('New posts can only be saved as draft or submitted as pending'),
];

export const updatePostRules = [
  ...postContentRules,
  body('status')
    .customSanitizer((value) => {
      const clean = emptyToNull(value);
      return clean === null ? null : String(clean).trim().toLowerCase();
    })
    .optional({ values: 'null' })
    .isIn(['pending', 'draft'])
    .withMessage('Posts can only be saved as draft or submitted as pending'),
];

export const postIdParamRule = [
  param('postId')
    .isInt({ min: 1 })
    .withMessage('Invalid post ID')
    .toInt(),
];

export const rejectPostRules = [
  body('reason')
    .isString()
    .withMessage('Rejection reason is required')
    .trim()
    .isLength({ min: 5, max: 500 })
    .withMessage('Rejection reason must be between 5 and 500 characters'),
];

export const adminPostListRules = [
  query('status')
    .optional()
    .isIn(['pending', 'published', 'rejected', 'draft', 'all'])
    .withMessage('Invalid status filter'),
];

export { handleValidationErrors };
