import { param, validationResult } from 'express-validator';

// Runs after a route's rules: stops an invalid request with 400 before the controller runs.
// Every route with validation rules uses it, so it lives here instead of in one validator.
export function handleValidationErrors(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: errors.array()[0].msg,
      errors: errors.array(),
    });
  }
  return next();
}

// Checks the :id in URLs like /api/admin/categories/:id and /api/admin/clubs/:id
export const idParamRule = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('ID must be a positive integer')
    .toInt(),
];
