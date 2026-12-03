import { describe, expect, it } from 'vitest'
import { diagnosisReport, explainSyncCode } from './syncDiagnostics'

/**
 * Sync fails at four different gates, and each one needs a different console
 * screen. These tests pin the translation, because a wrong sentence sends the
 * learner to the wrong place.
 */
describe('sync diagnosis', () => {
  it('sends a permission failure to the rules screen', () => {
    const result = explainSyncCode('permission-denied')
    expect(result.verdict).toBe('rules-denied')
    expect(result.message).toMatch(/firestore\.rules/i)
    expect(result.message).toMatch(/Firestore, Rules/i)
  })

  it('separates a missing database from missing rules', () => {
    expect(explainSyncCode('failed-precondition').verdict).toBe('database-missing')
    expect(explainSyncCode('not-found').verdict).toBe('database-missing')
  })

  it('names the authorised domain and the sign-in method', () => {
    expect(explainSyncCode('auth/unauthorized-domain').message).toMatch(/Authorized domains/i)
    expect(explainSyncCode('auth/operation-not-allowed').message).toMatch(/Sign-in method/i)
  })

  it('treats a transport failure as a network problem', () => {
    expect(explainSyncCode('unavailable').verdict).toBe('network')
    expect(explainSyncCode('firestore/deadline-exceeded').verdict).toBe('network')
  })

  it('keeps the raw code when it has nothing better to say', () => {
    const result = explainSyncCode('internal-error', 'Something went wrong.')
    expect(result.verdict).toBe('unknown')
    expect(result.message).toBe('Something went wrong.')
    expect(explainSyncCode('internal-error').message).toMatch(/internal-error/)
  })

  it('falls back plainly when there is no code at all', () => {
    expect(explainSyncCode(undefined).verdict).toBe('unknown')
    expect(explainSyncCode(undefined, '').message).toMatch(/Try again/)
  })
})

describe('copyable report', () => {
  it('carries the project, the account and the verdict, and never a key', () => {
    const report = diagnosisReport({
      projectId: 'skillmastery-b0637',
      email: 'learner@example.com',
      uid: 'uid-1',
      verdict: 'rules-denied',
      message: 'Publish firestore.rules.',
      code: 'permission-denied',
      lastSyncedAt: 1_700_000_000_000,
    })

    expect(report).toContain('Project: skillmastery-b0637')
    expect(report).toContain('learner@example.com')
    expect(report).toContain('rules-denied (permission-denied)')
    expect(report).toContain('2023-11-14')
    expect(report.toLowerCase()).not.toContain('apikey')
    expect(report.toLowerCase()).not.toContain('aiza')
  })

  it('says so when nothing is configured or signed in', () => {
    const report = diagnosisReport({
      projectId: '',
      verdict: 'signed-out',
      message: 'Sign in with Google to test the connection.',
    })
    expect(report).toContain('Project: not configured')
    expect(report).toContain('Account: signed out')
    expect(report).toContain('Last sync: never')
  })
})
