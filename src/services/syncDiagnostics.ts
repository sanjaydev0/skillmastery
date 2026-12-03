/**
 * Turning a Firebase failure into a sentence someone can act on.
 *
 * Sync has four gates in a row: configuration, Google sign-in, the authorised
 * domain, and the Firestore rules. Each fails with a different code and a
 * different place to fix it, so the raw code is worth keeping and translating.
 */

export type SyncVerdict =
  | 'not-configured'
  | 'signed-out'
  | 'read-ok'
  | 'rules-denied'
  | 'database-missing'
  | 'network'
  | 'unknown'

export interface SyncExplanation {
  verdict: SyncVerdict
  /** One plain sentence: what is wrong and where to fix it. */
  message: string
}

export function explainSyncCode(code: string | undefined, fallback = ''): SyncExplanation {
  const value = (code ?? '').toLowerCase()

  if (!value) {
    return { verdict: 'unknown', message: fallback || 'The last attempt did not finish. Try again.' }
  }
  if (value.includes('permission-denied')) {
    return {
      verdict: 'rules-denied',
      message:
        'Firestore is refusing this account. Publish firestore.rules in the Firebase console (Firestore, Rules), then test again.',
    }
  }
  if (value.includes('failed-precondition') || value.includes('not-found')) {
    return {
      verdict: 'database-missing',
      message:
        'Firestore is not ready for this project. Create the database in the Firebase console, then test again.',
    }
  }
  if (value.includes('unauthorized-domain')) {
    return {
      verdict: 'unknown',
      message:
        'This site is not authorised for Google sign-in. Add it in Firebase, Authentication, Settings, Authorized domains.',
    }
  }
  if (value.includes('operation-not-allowed')) {
    return {
      verdict: 'unknown',
      message:
        'Google sign-in is disabled for this project. Enable it in Firebase, Authentication, Sign-in method.',
    }
  }
  if (value.includes('unavailable') || value.includes('deadline-exceeded') || value.includes('network')) {
    return {
      verdict: 'network',
      message: 'The browser could not reach Firestore. Check the connection, then test again.',
    }
  }
  return { verdict: 'unknown', message: fallback || `Firebase reported: ${code}.` }
}

/** The paragraph a person can paste into a message when asking for help. */
export function diagnosisReport(input: {
  projectId: string
  email?: string
  uid?: string
  verdict: SyncVerdict
  message: string
  code?: string
  lastSyncedAt?: number
}): string {
  const lines = [
    `Project: ${input.projectId || 'not configured'}`,
    `Account: ${input.email ?? 'signed out'}${input.uid ? ` (${input.uid})` : ''}`,
    `Firestore: ${input.verdict}${input.code ? ` (${input.code})` : ''}`,
    `Detail: ${input.message}`,
    `Last sync: ${input.lastSyncedAt ? new Date(input.lastSyncedAt).toISOString() : 'never'}`,
    `Site: ${typeof location === 'undefined' ? 'unknown' : location.origin}`,
    `Build: ${typeof navigator === 'undefined' ? 'unknown' : navigator.userAgent}`,
  ]
  return lines.join('\n')
}
