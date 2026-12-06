export interface AdminSessionState {
  unlocked?: boolean;
  passwordVersion?: number;
}

export function hasCurrentAdminSession(
  session: AdminSessionState,
  currentPasswordVersion: number,
): boolean {
  return session.unlocked === true && session.passwordVersion === currentPasswordVersion;
}