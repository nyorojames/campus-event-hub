import { body, param } from 'express-validator';

const userIdParamRule = [
  param('userId')
    .isInt({ min: 1 })
    .withMessage('Invalid user ID')
    .toInt(),
];

export const updateUserRoleRules = [
  ...userIdParamRule,
  body('role')
    .isString()
    .trim()
    .isIn(['student', 'club_rep', 'admin'])
    .withMessage('Role must be student, club_rep, or admin'),
];

