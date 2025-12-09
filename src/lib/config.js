// Simple frontend admin configuration.
// NOTE: This is a convenience guard for the UI only. For real security,
// enforce admin permissions on the PocketBase server-side (collection rules).

// List of admin emails (or user ids) that can access the Admin panel in the UI.
export const ADMIN_EMAILS = [
  'devflow@gmail.com'
];

// optionally include user IDs
export const ADMIN_IDS = [
  // example: 'usr_abc123'
];

export function isAdminUser(user) {
  if (!user) return false;
  if (user.email && ADMIN_EMAILS.includes(user.email)) return true;
  if (user.id && ADMIN_IDS.includes(user.id)) return true;
  // if the auth model exposes an `isAdmin` flag, honor it
  if (user?.isAdmin) return true;
  return false;
}
