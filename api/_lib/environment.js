function postgresUrl(name, source = process.env) {
  const value = source[name];
  if (!value) throw new Error(`${name} is not configured`);
  let url;
  try { url = new URL(value); } catch { throw new Error(`${name} is invalid`); }
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname) throw new Error(`${name} is invalid`);
  return url;
}

export function runtimeDatabaseUrl(source = process.env) {
  return postgresUrl('DATABASE_URL', source).href;
}

export function migrationDatabaseUrl(source = process.env) {
  const url = postgresUrl('DATABASE_URL_UNPOOLED', source);
  if (url.hostname.includes('-pooler')) throw new Error('DATABASE_URL_UNPOOLED must use a direct connection');
  return url.href;
}
