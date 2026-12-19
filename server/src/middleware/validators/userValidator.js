import { body, param } from 'express-validator';

// :userId in the URL must be a positive number
const userIdParamRule = [
  param('userId')
    .isInt({ min: 1 })
    .withMessage('Invalid user ID')
    .toInt(),
];

// Admin changes a user's role: only these three roles exist
export const updateUserRoleRules = [
  ...userIdParamRule,
  body('role')
    .isString()
    .trim()
    .isIn(['student', 'club_rep', 'admin'])
    .withMessage('Role must be student, club_rep, or admin'),
];

