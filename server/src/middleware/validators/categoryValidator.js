import { body } from 'express-validator';

// Admin adds or renames a category. Only the name is sent: the slug is made from it.
export const categoryRules = [
  body('name')
    .isString()
    .withMessage('Name is required')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
];
