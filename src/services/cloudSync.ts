import type { Auth, User } from 'firebase/auth'
import type { Firestore } from 'firebase/firestore'
import type { AppData, DayPlan, PracticeLoop } from '../types/schema'
import type { MigratableAppData } from './validation'
import { getStoredAppData, useAppStore } from '../store/AppStore'
import { useSyncStore } from '../store/syncStore'
import { mergeAppData } from './syncMerge'
import { appDataSchema, migrateAppData } from './validation'
import { explainSyncCode, type SyncVerdict } from './syncDiagnostics'
import {
  assembleAppData,
  hashShard,
  shardInputs,
  type ShardEntry,
  type ShardManifest,
} from './shards'
import {
  SHARD_LIMIT_BYTES,
  archiveLoopLogs,
  byteSize,
  diffShards,
  isLoopsShard,
  isSafeShardKey,
  remotePathForShard,
  type LoopShardLike,
} from './syncShards'
import { LOOPS_PREFIX } from './shards'

/**
 * Optional cloud sync. The app is fully local until the learner signs in, and
 * every remote payload is migrated and merged before it reaches the store.
 *
 * The Firebase config is public client data (`VITE_FIREBASE_*`). The AI key is never part of AppData, so it can never reach Firestore.
 */

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

/** Public project id, shown in the connection test so a mismatch is visible. */
const PROJECT_ID = String(config.projectId ?? '')

const DEVICE_KEY = 'skillmastery:device-id'
const PENDING_KEY = 'skillmastery:auth-pending'
const PUSH_DEBOUNCE_MS = 4_000

export function cloudConfigured(): boolean {
  return Boolean(config.apiKey && config.authDomain && config.projectId && config.appId)
}

function deviceId(): string {
  let id = localStorage.getItem(DEVICE_KEY)
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem(DEVICE_KEY, id)
  }
  return id
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function setStatus(patch: Parameters<ReturnType<typeof useSyncStore.getState>['set']>[0]): void {
  useSyncStore.getState().set(patch)
}

let auth: Auth | null = null
let db: Firestore | null = null
let uid: string | null = null
let started = false
let busy = false
let applyingRemote = false
let timer: ReturnType<typeof setTimeout> | null = null
let stopStore: (() => void) | null = null

async function boot(): Promise<void> {
  const { initializeApp, getApps } = await import('firebase/app')
  const authMod = await import('firebase/auth')
  const firestore = await import('firebase/firestore')

  const app = getApps()[0] ?? initializeApp(config as Record<string, string>)
  auth = authMod.getAuth(app)
  try {
    firestore.initializeFirestore(app, { ignoreUndefinedProperties: true })
  } catch {
    // Already initialised by another call.
  }
  db = firestore.getFirestore(app)

  await authMod.setPersistence(auth, authMod.browserLocalPersistence).catch(() => {})

  let returnedUser: User | null = null
  try {
    const result = await authMod.getRedirectResult(auth)
    returnedUser = result?.user ?? null
    clearPending()
  } catch (error) {
    clearPending()
    setStatus({
      phase: 'error',
      configured: true,
      error: `Google sign-in did not finish: ${message(error)}`,
    })
  }
  if (!returnedUser && hasPending()) {
    clearPending()
    setStatus({
      phase: 'error',
      configured: true,
      error:
        'Sign-in did not return to the installed app. Open the site in Chrome, sign in there, then reopen the app.',
    })
  }

  authMod.onAuthStateChanged(auth, (user) => {
    void onUser(user)
  })
}

function setPending(): void {
  try {
    sessionStorage.setItem(PENDING_KEY, '1')
  } catch {
    // Private mode still gets the redirect; it just cannot show the hint.
  }
}

function clearPending(): void {
  try {
    sessionStorage.removeItem(PENDING_KEY)
  } catch {
    // Ignore.
  }
}

function hasPending(): boolean {
  try {
    return sessionStorage.getItem(PENDING_KEY) === '1'
  } catch {
    return false
  }
}

async function onUser(user: User | null): Promise<void> {
  uid = user?.uid ?? null
  if (!user) {
    stopStore?.()
    stopStore = null
    stopRemote?.()
    stopRemote = null
    setStatus({ phase: 'signed-out', email: undefined })
    return
  }
  setStatus({ phase: 'syncing', email: user.email ?? undefined, error: undefined })
  const blocked = await probeAccess()
  if (blocked) {
    setStatus({ phase: 'error', email: user.email ?? undefined, error: blocked })
    return
  }
  await syncNow()
  watchLocalChanges()
  watchRemoteChanges()
}

/**
 * A signed-in read of the manifest tells us whether the deployed Firestore rules
 * allow this account. Without it, a rules mismatch surfaces as a vague failure
 * on the first write.
 */
async function probeAccess(): Promise<string | null> {
  const result = await testSyncAccess()
  if (result.verdict === 'read-ok' || result.verdict === 'signed-out') return null
  return result.message
}

export interface SyncTestResult {
  projectId: string
  signedIn: boolean
  email?: string
  uid?: string
  verdict: SyncVerdict
  message: string
  code?: string
}

/** One button's worth of diagnosis: configuration, account, then the rules. */
export async function testSyncAccess(): Promise<SyncTestResult> {
  const base = {
    projectId: PROJECT_ID,
    signedIn: Boolean(uid),
    email: useSyncStore.getState().email,
    uid: uid ?? undefined,
  }
  if (!cloudConfigured()) {
    return {
      ...base,
      signedIn: false,
      verdict: 'not-configured',
      message: 'This build has no Firebase values. Add the four VITE_FIREBASE_* variables in Vercel, then redeploy.',
    }
  }
  if (!uid || !db) {
    return { ...base, verdict: 'signed-out', message: 'Sign in with Google to test the connection.' }
  }
  const database = db
  const firestore = await import('firebase/firestore')
  try {
    await firestore.getDoc(firestore.doc(database, 'users', uid, 'meta', 'manifest'))
    return {
      ...base,
      verdict: 'read-ok',
      message: 'Signed in, and allowed to read and write this account.',
    }
  } catch (error) {
    const code = (error as { code?: string }).code
    return { ...base, ...explainSyncCode(code, message(error)), code }
  }
}

function authMessage(code: string, fallback: string): string {
  if (code.includes('popup-closed-by-user') || code.includes('cancelled-popup-request')) {
    return 'Sign-in was cancelled.'
  }
  return explainSyncCode(code, fallback).message
}

function watchLocalChanges(): void {
  stopStore?.()
  stopStore = useAppStore.subscribe((state, previous) => {
    if (applyingRemote) return
    if (state.updatedAt === previous.updatedAt || !uid) return
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      timer = null
      void pushNow()
    }, PUSH_DEBOUNCE_MS)
  })
}

let stopRemote: (() => void) | null = null
let lastPullAt = 0

/**
 * A signed-in tab pulls when it becomes visible again. Without this, a desktop
 * that signed in once never sees what the phone pushed.
 */
function watchRemoteChanges(): void {
  stopRemote?.()
  const pull = () => {
    if (document.visibilityState !== 'visible') return
    const at = Date.now()
    if (at - lastPullAt < 10_000) return
    lastPullAt = at
    void syncNow()
  }
  const onVisibility = () => {
    if (document.visibilityState === 'visible') pull()
    else void pushNow()
  }
  const onOnline = () => pull()
  document.addEventListener('visibilitychange', onVisibility)
  window.addEventListener('focus', pull)
  window.addEventListener('online', onOnline)
  stopRemote = () => {
    document.removeEventListener('visibilitychange', onVisibility)
    window.removeEventListener('focus', pull)
    window.removeEventListener('online', onOnline)
  }
}

export async function startCloudSync(): Promise<void> {
  if (started) return
  started = true
  if (!cloudConfigured()) {
    setStatus({ phase: 'off', configured: false })
    return
  }
  setStatus({ phase: 'signed-out', configured: true })
  try {
    await boot()
  } catch (error) {
    setStatus({ phase: 'error', configured: true, error: message(error) })
  }
}

export async function signInWithGoogle(): Promise<void> {
  if (!auth) {
    setStatus({ phase: 'error', error: 'Cloud sync is not configured on this build.' })
    return
  }
  const authMod = await import('firebase/auth')
  const provider = new authMod.GoogleAuthProvider()
  setStatus({ error: undefined })
  try {
    await authMod.signInWithPopup(auth, provider)
  } catch (error) {
    const code = (error as { code?: string }).code ?? ''
    const fallback = ['popup-blocked', 'operation-not-supported', 'cancelled-popup-request'].some(
      (value) => code.includes(value),
    )
    if (fallback) {
      setPending()
      await authMod.signInWithRedirect(auth, provider)
      return
    }
    setStatus({ phase: 'error', error: authMessage(code, `${message(error)}${code ? ` (${code})` : ''}`) })
  }
}

export async function signOutOfCloud(): Promise<void> {
  if (!auth) return
  const authMod = await import('firebase/auth')
  await authMod.signOut(auth)
}

interface LocalShard {
  id: string
  payload: string
  hash: string
  bytes: number
}

/** Materialise every shard once, so a sync serialises each payload at most once. */
function localShards(data: AppData): Map<string, LocalShard> {
  const shards = new Map<string, LocalShard>()
  for (const [id, input] of Object.entries(shardInputs(data))) {
    if (!isSafeShardKey(id)) continue
    const payload = JSON.stringify(input.value())
    shards.set(id, { id, payload, hash: hashShard(payload), bytes: byteSize(payload) })
  }
  return shards
}

function localHashes(shards: Map<string, LocalShard>): Map<string, string> {
  return new Map([...shards.values()].map((shard) => [shard.id, shard.hash]))
}

type FirestoreModule = typeof import('firebase/firestore')

/**
 * The pre-v11 cloud layout: one core document plus one document per week. Read
 * once, merged like any other remote copy, then replaced by shards on the next
 * push. The old documents are deliberately left in place for one release.
 */
async function pullLegacy(
  firestore: FirestoreModule,
  database: Firestore,
  user: string,
): Promise<AppData | null> {
  const coreSnap = await firestore.getDoc(
    firestore.doc(database, 'users', user, 'state', 'core'),
  )
  if (!coreSnap.exists()) return null

  const plans: AppData['dayPlans'] = {}
  const plansSnap = await firestore.getDocs(
    firestore.collection(database, 'users', user, 'dayPlans'),
  )
  plansSnap.forEach((entry) => {
    const value = entry.data() as { weekId?: string; days?: unknown }
    if (value.weekId && Array.isArray(value.days)) {
      plans[value.weekId] = value.days as DayPlan[]
    }
  })

  const candidate = { ...coreSnap.data(), dayPlans: plans } as unknown as MigratableAppData
  return migrateAppData(candidate)
}

async function pullRemote(): Promise<AppData | null> {
  if (!db || !uid) return null
  const database = db
  const user = uid
  const firestore = await import('firebase/firestore')

  const manifestSnap = await firestore.getDoc(
    firestore.doc(database, 'users', user, 'meta', 'manifest'),
  )
  const manifest = (manifestSnap.exists()
    ? manifestSnap.data()
    : {}) as ShardManifest & { legacyMigratedAt?: number }

  // Nothing has ever been pushed to the sharded layout on this account.
  if (!manifestSnap.exists() || typeof manifest.legacyMigratedAt !== 'number') {
    const legacy = await pullLegacy(firestore, database, user)
    if (legacy) return legacy
  }

  const shards = localShards(getStoredAppData())
  const { pull } = diffShards(localHashes(shards), manifest)
  if (pull.length === 0) return null

  // Start from the local copy: a shard whose hash matches is identical remotely,
  // so there is no reason to fetch it.
  const values: Record<string, unknown> = {}
  for (const shard of shards.values()) {
    try {
      values[shard.id] = JSON.parse(shard.payload)
    } catch {
      return null
    }
  }

  await Promise.all(
    pull.map(async (id) => {
      const path = remotePathForShard(id)
      if (!path) return
      const snap = await firestore.getDoc(
        firestore.doc(database, 'users', user, path.collection, path.doc),
      )
      if (!snap.exists()) return
      const payload = (snap.data() as { payload?: unknown }).payload
      if (typeof payload !== 'string') return
      // A torn or foreign write is ignored, never merged.
      if (manifest[id]?.hash && manifest[id]!.hash !== hashShard(payload)) return
      try {
        values[id] = JSON.parse(payload)
      } catch {
        // Leave the local shard in place; the next push repairs the remote copy.
      }
    }),
  )

  const assembled = assembleAppData(values)
  if (!assembled) return null
  try {
    return migrateAppData(appDataSchema.parse(assembled) as AppData)
  } catch {
    return null
  }
}

async function pushNow(): Promise<void> {
  if (!db || !uid || busy) return
  const database = db
  const user = uid
  busy = true
  try {
    const firestore = await import('firebase/firestore')
    const shards = localShards(getStoredAppData())

    const manifestSnap = await firestore.getDoc(
      firestore.doc(database, 'users', user, 'meta', 'manifest'),
    )
    const manifest = (manifestSnap.exists()
      ? manifestSnap.data()
      : {}) as ShardManifest & { legacyMigratedAt?: number }

    const { push } = diffShards(localHashes(shards), manifest)
    if (push.length === 0) {
      setStatus({ phase: 'synced', lastSyncedAt: Date.now(), error: undefined })
      return
    }

    const batch = firestore.writeBatch(database)
    const at = Date.now()
    const device = deviceId()
    const entries: Record<string, ShardEntry> = {}
    const trims: Array<{ trackId: string; loops: PracticeLoop[] }> = []

    for (const id of push) {
      const shard = shards.get(id)
      const path = remotePathForShard(id)
      if (!shard || !path) continue
      let { payload, hash, bytes } = shard

      if (bytes > SHARD_LIMIT_BYTES) {
        if (!isLoopsShard(id)) {
          throw new Error(
            `“${id}” is over the 750 KB sync limit. Export a backup, then remove old history for that item.`,
          )
        }
        const trackId = id.slice(LOOPS_PREFIX.length)
        const split = archiveLoopLogs(JSON.parse(payload) as LoopShardLike)
        for (const [year, loops] of Object.entries(split.archive)) {
          const archivePayload = JSON.stringify({ loops })
          if (byteSize(archivePayload) > SHARD_LIMIT_BYTES) {
            throw new Error(`Practice history for ${year} is still over the sync limit.`)
          }
          batch.set(
            firestore.doc(database, 'users', user, 'loopArchive', `${trackId}-${year}`),
            {
              id: `${trackId}-${year}`,
              payload: archivePayload,
              updatedAt: at,
              deviceId: device,
            },
          )
        }
        payload = JSON.stringify(split.hot)
        hash = hashShard(payload)
        bytes = byteSize(payload)
        if (bytes > SHARD_LIMIT_BYTES) {
          throw new Error(`Practice history for ${trackId} is still over the sync limit after archiving.`)
        }
        trims.push({ trackId, loops: split.hot.loops as PracticeLoop[] })
      }

      const entry: ShardEntry = {
        version: (manifest[id]?.version ?? 0) + 1,
        updatedAt: at,
        hash,
      }
      batch.set(firestore.doc(database, 'users', user, path.collection, path.doc), {
        id,
        payload,
        hash,
        bytes,
        version: entry.version,
        updatedAt: at,
        deviceId: device,
      })
      entries[id] = entry
    }

    if (Object.keys(entries).length === 0) {
      setStatus({ phase: 'synced', lastSyncedAt: at, error: undefined })
      return
    }

    // The manifest is merged, never replaced: two devices must not erase each
    // other's entries. Shard keys contain colons, which Firestore accepts.
    batch.set(
      firestore.doc(database, 'users', user, 'meta', 'manifest'),
      {
        ...entries,
        deviceId: device,
        updatedAt: at,
        legacyMigratedAt:
          typeof manifest.legacyMigratedAt === 'number' ? manifest.legacyMigratedAt : at,
      },
      { merge: true },
    )

    await batch.commit()
    // Only after the remote write lands: the archive now holds the old logs, so
    // trimming locally cannot lose anything.
    for (const trim of trims) {
      useAppStore.getState().trimLoopLogs(trim.trackId, trim.loops)
    }
    setStatus({ phase: 'synced', lastSyncedAt: at, error: undefined })
  } catch (error) {
    setStatus({ phase: 'error', error: message(error) })
  } finally {
    busy = false
  }
}

/** Pull, merge, then push. Safe to call from Settings or on sign-in. */
export async function syncNow(): Promise<void> {
  if (!db || !uid || busy) return
  busy = true
  setStatus({ phase: 'syncing', error: undefined })
  try {
    const remote = await pullRemote()
    if (remote) {
      const merged = mergeAppData(getStoredAppData(), remote)
      applyingRemote = true
      try {
        useAppStore.getState().importData(merged, 'replace')
      } finally {
        applyingRemote = false
      }
    }
    busy = false
    await pushNow()
  } catch (error) {
    setStatus({ phase: 'error', error: message(error) })
  } finally {
    busy = false
  }
}
