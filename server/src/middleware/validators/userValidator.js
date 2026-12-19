import { body, param } from 'express-validator';

// :userId in the URL must be a positive number
const userIdParamRule = [
  param('userId')
    .isInt({ min: 1 })
    .withMessage('Invalid user ID')
    .toInt(),
];

// Admin changes a user's role to student or admin.
// club_rep is not set here: a user becomes a rep when assigned to a club.
export const updateUserRoleRules = [
  ...userIdParamRule,
  body('role')
    .isString()
    .trim()
    .isIn(['student', 'admin'])
    .withMessage('Role must be student or admin'),
];

