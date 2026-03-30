import crypto from "crypto";

/**
 * Verify admin credentials
 */
export function verifyAdminCredentials(email: string, password: string): boolean {
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword) {
    console.error("Admin credentials not configured");
    return false;
  }

  // Simple comparison (in production, use bcrypt)
  return email === adminEmail && password === adminPassword;
}

/**
 * Generate admin session token
 */
export function generateAdminToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

/**
 * Validate admin session token
 */
export function validateAdminToken(token: string): boolean {
  // This is a placeholder - in production, you'd validate against stored sessions
  return !!(token && token.length === 64);
}
