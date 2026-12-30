import { supabase } from './supabaseClient';

const SESSION_KEYS = [
  'activeTicket',
  'userRole',
  'userId',
  'userEmail',
  'userName',
  'employeeId',
];

const SESSION_PREFIXES = [
  'smartq_notifications_',
  'smartq_staff_notifications_',
  'smartq_mgmt_notifications_',
  'smartq_fired_alerts_',
];

export function clearSessionStorage(): void {
  try {
    SESSION_KEYS.forEach((key) => localStorage.removeItem(key));
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (key && SESSION_PREFIXES.some((prefix) => key.startsWith(prefix))) {
        localStorage.removeItem(key);
      }
    }
  } catch (err) {
    console.error('Failed to clear stored session data:', err);
  }
}

export async function logoutAndRedirect(
  navigate: (path: string) => void,
  redirectTo: string
): Promise<void> {
  try {
    await supabase.auth.signOut();
  } catch (err) {
    console.error('Logout failed:', err);
  } finally {
    clearSessionStorage();
  }
  navigate(redirectTo);
}
