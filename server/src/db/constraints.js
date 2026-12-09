// sequelize.sync() creates tables from the models, but a model's `validate: { isIn }` only runs
// in JavaScript. These CHECK constraints make PostgreSQL itself refuse bad values, exactly as
// schema.sql does. Names match the ones PostgreSQL gives the schema.sql constraints
// (<table>_<column>_check), so a database built from either path ends up the same.
const CHECK_CONSTRAINTS = [
  {
    table: 'users',
    name: 'users_role_check',
    check: "role IN ('student', 'club_rep', 'admin')",
  },
  {
    table: 'posts',
    name: 'posts_type_check',
    check: "type IN ('event', 'announcement')",
  },
  {
    table: 'posts',
    name: 'posts_status_check',
    check: "status IN ('draft', 'pending', 'published', 'rejected')",
  },
  {
    table: 'visits',
    name: 'visits_count_check',
    check: 'count >= 0',
  },
];

/** Add each CHECK constraint if the table does not have it yet (safe to run on every start). */
export async function ensureCheckConstraints(sequelize) {
  for (const { table, name, check } of CHECK_CONSTRAINTS) {
    // PostgreSQL has no "ADD CONSTRAINT IF NOT EXISTS", so look it up in pg_constraint first
    await sequelize.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conname = '${name}' AND conrelid = '${table}'::regclass
        ) THEN
          ALTER TABLE ${table} ADD CONSTRAINT ${name} CHECK (${check});
        END IF;
      END $$;
    `);
  }
}
