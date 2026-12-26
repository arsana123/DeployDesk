const EXAMPLE_JWT_SECRET = 'replace-with-a-long-random-string';
const EXAMPLE_ADMIN_EMAIL = 'admin@example.com';
const EXAMPLE_ADMIN_PASSWORD = 'change-me-please';

export function validateEnvironment(env = process.env) {
  if (env.NODE_ENV !== 'production') return;

  const invalid = [];
  if (!env.JWT_SECRET?.trim() || env.JWT_SECRET === EXAMPLE_JWT_SECRET) {
    invalid.push('JWT_SECRET must be set to a non-example secret');
  }
  if (!env.ADMIN_EMAIL?.trim() || env.ADMIN_EMAIL.trim().toLowerCase() === EXAMPLE_ADMIN_EMAIL) {
    invalid.push('ADMIN_EMAIL must be set to a non-example address');
  }
  if (!env.ADMIN_PASSWORD?.trim() || env.ADMIN_PASSWORD === EXAMPLE_ADMIN_PASSWORD) {
    invalid.push('ADMIN_PASSWORD must be set to a non-example password');
  }
  if (invalid.length) throw new Error(`Invalid production configuration: ${invalid.join('; ')}`);
}
