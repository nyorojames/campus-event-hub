import { body } from 'express-validator';

export const registerRules = [
  body('name')
    .isString()
    .withMessage('Name is required')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('email')
    .isString()
    .withMessage('Please enter a valid email address')
    .trim()
    .isEmail()
    .withMessage('Please enter a valid email address')
    .toLowerCase(),
  body('password')
    .isString()
    .withMessage('Password is required')
    .isLength({ min: 8, max: 72 })
    .withMessage('Password must be between 8 and 72 characters'),
];

export const loginRules = [
  body('email')
    .isString()
    .withMessage('Please enter a valid email address')
    .trim()
    .isEmail()
    .withMessage('Please enter a valid email address')
    .toLowerCase(),
  body('password')
    .isString()
    .notEmpty()
    .withMessage('Password is required'),
  body('rememberMe')
    .optional()
    .isBoolean()
    .withMessage('Remember me must be true or false')
    .toBoolean(),
];
