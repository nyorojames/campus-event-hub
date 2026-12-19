// Small helpers to tell which kind of database error happened (by its Sequelize name)

// Duplicate value, e.g. an email that is already registered
export function isUniqueViolation(err) {
  return err?.name === 'SequelizeUniqueConstraintError';
}

// Linked row problem: the ID does not exist, or a delete is blocked
// (e.g. deleting a club that still has posts)
export function isForeignKeyViolation(err) {
  return err?.name === 'SequelizeForeignKeyConstraintError';
}

// A model rule (e.g. len, isEmail) refused the value
export function isValidationError(err) {
  return err?.name === 'SequelizeValidationError';
}

// The first validation message, to show to the user
export function getValidationErrorMessage(err) {
  return err?.errors?.[0]?.message || 'Invalid input';
}
