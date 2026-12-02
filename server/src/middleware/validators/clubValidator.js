import { body, param } from 'express-validator';
import { handleValidationErrors } from './authValidator.js';
import { idParamRule } from './structureValidator.js';

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function emptyToNull(value) {
  if (value === undefined || value === null) return null;
  if (typeof value === 'string' && value.trim() === '') return null;
  return value;
}

// Reject javascript: or data: URLs; allow blank inputs as null
function optionalUrlRule(fieldName, label) {
  return body(fieldName)
    .customSanitizer(emptyToNull)
    .optional({ values: 'null' })
    .isString()
    .withMessage(`${label} must be text`)
    .trim()
    .isLength({ max: 300 })
    .withMessage(`${label} must be 300 characters or fewer`)
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage(`${label} must start with http:// or https://`);
}

export const clubRules = [
  body('name')
    .isString()
    .withMessage('Club name is required')
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Club name must be between 2 and 120 characters'),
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
  body('description')
    .customSanitizer(emptyToNull)
    .optional({ values: 'null' })
    .isString()
    .withMessage('Description must be text')
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description must be 1000 characters or fewer'),
  body('campusId')
    .isInt({ min: 1 })
    .withMessage('Campus is required')
    .toInt(),
  optionalUrlRule('instagramUrl', 'Instagram URL'),
  optionalUrlRule('whatsappUrl', 'WhatsApp URL'),
  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be true or false')
    .toBoolean(),
];

export const clubStatusRules = [
  body('isActive')
    .isBoolean()
    .withMessage('isActive must be true or false')
    .toBoolean(),
];

export const clubIdParamRule = [
  param('clubId')
    .isInt({ min: 1 })
    .withMessage('Club ID must be a positive integer')
    .toInt(),
];

export const assignRepRules = [
  body('userId')
    .isInt({ min: 1 })
    .withMessage('User ID must be a positive integer')
    .toInt(),
];

export const removeRepParamRules = [
  ...clubIdParamRule,
  param('userId')
    .isInt({ min: 1 })
    .withMessage('User ID must be a positive integer')
    .toInt(),
];

export { idParamRule, handleValidationErrors };
