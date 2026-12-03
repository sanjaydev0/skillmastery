# Cloud sync setup

Sync is optional and the app works without it. This is the checklist for the four
gates that sit between a working app and a synced account, in the order they fail.

The diagnostic that names the failing gate is **Settings → Cloud sync → Test
connection**. Press it after every change; it reports the project, the account and
whether the Firestore rules allow a read.

## 1. Build configuration

Four public `VITE_FIREBASE_*` values must exist in Vercel **for the Production
environment**, and a **new deployment** must run after they change. Changing an
environment variable does not rebuild an existing deployment.

If this gate fails, the test says *Not configured* and the sync icon is absent.

## 2. Google sign-in enabled

Firebase Console → **Authentication** → **Sign-in method** → Google → Enable.

If this gate fails, the app reports that Google sign-in is disabled for this
project.

## 3. The site's domain is authorised

Firebase Console → **Authentication** → **Settings** → **Authorized domains**.

Add every hostname that serves the app:

```
skillmastery-jay.vercel.app
skillmastery-jay-174b.vercel.app
skillmastery-git-main-jay-174b.vercel.app
```

Vercel switches between these aliases, so a missing one fails intermittently,
which is the hardest version of this bug to spot. `localhost` is already there for
local development.

If this gate fails, sign-in stops with *This site is not authorised for Google
sign-in*.

## 4. Firestore exists and the rules are published

Firebase Console → **Firestore Database** → create the database in **Native mode**
if it does not exist yet.

Then publish this repository's `firestore.rules`:

```bash
npx firebase login          # once per machine
npm run rules:deploy
```

Or paste `firestore.rules` into Firestore → **Rules** → **Publish**. The file in
this repo is the only source of truth; a project's default rules deny every read
and write.

If this gate fails, sign-in succeeds and the test says *Rules blocked*.

## Checking it worked

1. **Test connection** reports *Connection good*.
2. Press the sync icon beside Settings. It should settle on *Synced as …*.
3. Open the app on a second device with the same Google account. Tick one task on
   the first device, bring the second tab forward, and the task appears.

## When it still fails

Press **Test connection**, then **Copy details**. The copied block carries the
project id, the account, the Firestore verdict, the raw Firebase code, the last
sync time, the site origin and the browser. That is everything needed to tell a
configuration problem from a code problem.

Known causes, in order of how often they happen:

| Symptom | Cause |
| --- | --- |
| Sign-in popup closes with no error | Domain not authorised, or popup blocked. The app falls back to a redirect. |
| Works in Chrome, not in the installed app | The installed PWA started a redirect sign-in. Sign in once in Chrome, then reopen the app. |
| *Rules blocked* | `firestore.rules` not published to this project. |
| *No database* | Firestore was never created in this project. |
| Syncs on one device only | The other device is signed into a different Google account, or was built before the current environment values. |
