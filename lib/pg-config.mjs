/** Connection settings shared by the app and the table setup script. */
export function pgConfig(databaseUrl, password) {
  const url = new URL(databaseUrl);
  const encrypted = url.searchParams.get("sslmode") === "require";
  url.searchParams.delete("sslmode"); // pg reads "require" as "also verify", and Supabase signs its own certificate
  if (password) url.password = encodeURIComponent(password); // symbols are safe here
  return {
    connectionString: url.toString(),
    ...(encrypted ? { ssl: { rejectUnauthorized: false } } : {}),
    connectionTimeoutMillis: 10_000,
  };
}
