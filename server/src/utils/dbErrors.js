/** Extract a PostgreSQL error code from either raw `pg` or wrapped Sequelize errors. */
export function getDbErrorCode(err) {
  return err?.code || err?.parent?.code || err?.original?.code || null;
}

/** True when a unique constraint failed (e.g., duplicate email, name, or slug). */
export function isUniqueViolation(err) {
  return (
    err?.name === 'SequelizeUniqueConstraintError' ||
    getDbErrorCode(err) === '23505'
  );
}

/** True when a foreign-key reference does not exist or blocks deletion. */
export function isForeignKeyViolation(err) {
  return (
    err?.name === 'SequelizeForeignKeyConstraintError' ||
    getDbErrorCode(err) === '23503'
  );
}

/** True when a delete is blocked by ON DELETE RESTRICT or a referencing FK. */
export function isRestrictViolation(err) {
  return isForeignKeyViolation(err) || getDbErrorCode(err) === '23001';
}

/** True when a Sequelize model-level validation rule rejected input. */
export function isValidationError(err) {
  return err?.name === 'SequelizeValidationError';
}

/** Return a safe, readable message from the first Sequelize validation failure. */
export function getValidationErrorMessage(err) {
  return err?.errors?.[0]?.message || 'Invalid input';
}
