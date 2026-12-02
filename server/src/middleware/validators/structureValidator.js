import { body, param } from 'express-validator';
import { handleValidationErrors } from './authValidator.js';

// Lowercase letters, numbers, and single hyphens between segments (no spaces or special chars)
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const idParamRule = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('ID must be a positive integer')
    .toInt(),
];

export const campusOrCategoryRules = [
  body('name')
    .isString()
    .withMessage('Name is required')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('slug')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Slug must be text')
    .trim()
    .toLowerCase()
    .isLength({ min: 2, max: 80 })
    .withMessage('Slug must be between 2 and 80 characters')
    .matches(SLUG_REGEX)
    .withMessage('Slug may only contain lowercase letters, numbers, and hyphens'),
];

export { handleValidationErrors };
