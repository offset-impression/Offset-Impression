type DbError = { code?: string; message?: string } | null | undefined;

/**
 * Turns a database error into a message a customer or staff member can act on.
 * Business-rule errors raised by the database are written for people, so they are
 * passed through; anything technical becomes a generic message (and is logged).
 */
export function friendlyError(
  error: DbError,
  fallback = "Something went wrong. Please try again.",
) {
  if (!error) return fallback;
  const message = error.message ?? "";
  if (error.code === "23505") return "That already exists.";
  if (error.code === "54000")
    return "You are doing that too often. Please wait a few minutes and try again.";
  if (error.code === "23514" || error.code === "22P02" || error.code === "22023")
    return "Some details are not in the right format. Please check and try again.";
  if (error.code === "42501" || error.code === "P0001") {
    // Raised by our own guards and RPCs with readable text.
    if (message && !/permission denied|row-level security/i.test(message))
      return capitalise(message);
    return "You do not have permission to do that.";
  }
  console.error("Database error", error);
  return fallback;
}

function capitalise(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1) + (/[.!?]$/.test(s) ? "" : ".");
}
