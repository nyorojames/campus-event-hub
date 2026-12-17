// Every query goes through Sequelize, so a database error can be recognised by its name.

/** True when a unique constraint failed (e.g. duplicate email, name, or slug). */
export function isUniqueViolation(err) {
  return err?.name === 'SequelizeUniqueConstraintError';
}

/**
 * True when a foreign key failed: the referenced row does not exist, or a delete is
 * blocked by ON DELETE RESTRICT (e.g. deleting a club that still has posts).
 */
export function isForeignKeyViolation(err) {
  return err?.name === 'SequelizeForeignKeyConstraintError';
}

/** True when a Sequelize model-level validation rule rejected input. */
export function isValidationError(err) {
  return err?.name === 'SequelizeValidationError';
}

/** Return a safe, readable message from the first Sequelize validation failure. */
export function getValidationErrorMessage(err) {
  return err?.errors?.[0]?.message || 'Invalid input';
}
