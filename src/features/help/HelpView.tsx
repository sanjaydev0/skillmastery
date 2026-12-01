import type { ReactNode } from 'react'
import {
  Bot,
  CalendarDays,
  Database,
  Gauge,
  GitBranch,
  HelpCircle,
  Keyboard,
  Layers,
  Lock,
  PenLine,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Timer,
  Trophy,
  Wand2,
} from 'lucide-react'
import { useUiStore } from '../../store/uiStore'
import { navigate } from '../../lib/router'
import { Button, Kbd } from '../../components/ui/primitives'

export function HelpView() {
  const openPalette = useUiStore((state) => state.openPalette)
  const openSettings = useUiStore((state) => state.openSettings)

  return (
    <div>
      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="h1">Help</h1>
          <p className="muted mt-2 max-w-[68ch] text-[0.875rem]">
            SkillMastery is a self-paced learning programme. It shows the next useful activity, keeps estimates honest and points you at the real work.
          </p>
          <p className="meta mt-1">Short answers, no lectures</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" icon={<Keyboard size={14} />} onClick={openPalette}>
            Search the app
          </Button>
          <Button variant="primary" size="sm" icon={<CalendarDays size={14} />} onClick={() => navigate('#/today')}>
            Go to today
          </Button>
        </div>
      </header>

      <section className="card mt-5 divide-y divide-line overflow-hidden" aria-label="First steps">
        <Step n={1} title="Open Today" body="See the current lesson and a programme that fits your time." href="#/today" />
        <Step n={2} title="Do the next Build task" body="Practise or make something, then check it when it is real." href="#/plan" />
        <Step n={3} title="Clear the checkpoint" body="Finish every Build task, then prove the work without notes." href="#/plan" />
        <Step n={4} title="Back up" body="Export a JSON copy from Settings. Data lives only on this device." onClick={openSettings} />
      </section>

      {/* items-start stops a closed <details> from stretching to the height of
          the open one beside it and painting an empty card. */}
      <div className="mt-5 grid items-start gap-2 lg:grid-cols-2">
        <Faq
          id="today"
          title="How do I know what to do today?"
          icon={<CalendarDays size={15} />}
          defaultOpen
        >
          <p>
            <strong>Today</strong> finds your first unfinished Build lesson and suggests a short programme for the time you choose. Build means practising or making something; Explore means reading, watching, reviewing and comparing.
          </p>
          <p className="mt-2">
            Lesson slots are not calendar dates. Optional Explore never blocks practical progress, and a missed day never makes you behind.
          </p>
        </Faq>

        <Faq id="estimates" title="What do the time ranges mean?" icon={<Timer size={15} />}>
          <p>
            Every task carries an estimate range, such as <span className="num">60–75 min</span>. It is a planning
            hint, not a timer. The app never counts seconds or watches you work.
          </p>
          <p className="mt-2">
            Checking a task credits the <em>whole range</em> to today, the week and the course. Unchecking removes it.
            That is why totals are ranges too.
          </p>
          <p className="mt-2">
            The composer fits whole activities by their upper bounds. If the next Build task is longer than your allowance, it stays visible with its honest range so you can start and finish later.
          </p>
        </Faq>

        <Faq id="days" title="Why is each week split into seven days?" icon={<CalendarDays size={15} />}>
          <p>
            The week has a shape: Days 1–2 orient you, Days 3–4 build and debug, Day 5 tests, Day 6 applies the idea,
            and Day 7 is buffer plus checkpoint.
          </p>
          <p className="mt-2">
            Explore prepares and Build proves. Reading and watching are useful learning, but only finished Build tasks and the four-question checkpoint master a week.
          </p>
        </Faq>

        <Faq id="capacity" title="How do I change my available time?" icon={<Gauge size={15} />}>
          <p>
            Choose 20, 45, 60 or 120 minutes directly on <strong>Today</strong>. The recommendation changes immediately and is announced politely for screen readers.
          </p>
          <p className="mt-2">
            <strong>Settings → Learning defaults</strong> changes only the usual starting suggestion on this device. Backups and optional sync never replace that choice or your reading size.
          </p>
        </Faq>

        <Faq id="offline" title="What works offline?" icon={<Gauge size={15} />}>
          <p>
            The app shell, current lessons, concepts, proofs, notes and the card queue are local and work without a
            connection. A ready Explore session also survives a reload.
          </p>
          <p className="mt-2">
            External docs, videos, books and design examples need a connection. SkillMastery links to them only when
            you press Open and never downloads or embeds them in the background. The composer hides external Explore
            choices while offline and keeps local concept review available.
          </p>
        </Faq>

        <Faq id="undo" title="How do I undo a mistake?" icon={<RotateCcw size={15} />}>
          <p>
            Press <Kbd>Ctrl</Kbd> + <Kbd>Z</Kbd> (or <Kbd>⌘</Kbd> + <Kbd>Z</Kbd>) to undo the last content change.
            Add <Kbd>Shift</Kbd> to redo. The header buttons do the same on desktop; the More sheet has them on
            mobile.
          </p>
          <p className="mt-2">
            History is session-only and keeps the last 50 changes. Reloading the page clears it. Preferences and
            theme changes are not part of undo.
          </p>
          <p className="mt-2">
            A deleted week or track is also kept in <strong>Settings → Recently deleted</strong>, even after a reload.
            Restore brings back its concepts, cards and day cards. Removing it there is permanent.
          </p>
        </Faq>

        <Faq id="locked" title="What does “locked” mean?" icon={<Lock size={15} />}>
          <p>
            A week is locked when the previous week is not mastered yet. Mastery means every Build task is checked and
            the four-question checkpoint passes, or an audited override opens the week.
          </p>
          <p className="mt-2">
            Open the week and read <strong>Before you begin</strong> for its assumed abilities, concepts and review
            links. If you deliberately want to jump ahead, the <strong>Advanced workshop</strong> can record an
            override; that override is visible and can be cleared later.
          </p>
        </Faq>

        <Faq id="checkpoints" title="How does a checkpoint pass?" icon={<Sparkles size={15} />}>
          <p>
            First finish every Build task in the week. Explore tasks are optional and never block the checkpoint.
          </p>
          <p className="mt-2">
            Then answer four honest yes/no questions: can you explain it, can you build it, does it look right on the
            phone, and can you fix it when it breaks?
          </p>
          <p className="mt-2">
            All four must be yes. A no is useful information, not a failure: it names exactly what to practise before
            you try again. Every attempt is saved with its date.
          </p>
        </Faq>

        <Faq id="proof" title="What counts as proof?" icon={<ShieldCheck size={15} />}>
          <p>
            Two things, and both are answers you give after doing the work. First, a daily proof: close the docs, do
            one thing from today&apos;s card, then answer <strong>Without notes</strong>, <strong>With notes</strong> or{' '}
            <strong>Not yet</strong>. Only a without-notes answer counts as proved and moves a concept&apos;s review
            date forward.
          </p>
          <p className="mt-2">
            Second, the weekly checkpoint: four yes/no questions — explain it, build it, finish it on the phone, fix it
            when it breaks. All four yes clears the week. A score you guess is never evidence.
          </p>
          <p className="mt-2">
            Everything else in the app is derived from those two: the record, the review queue, XP and progress marks.
            Checking a task records that you did it; a proof records that you can do it again.
          </p>
        </Faq>

        <Faq id="no-streak" title="Why is there no streak?" icon={<Timer size={15} />}>
          <p>
            A streak punishes an ordinary bad week and rewards opening the app over doing the work. The programme is
            self-paced, so a missed day does not move your lesson backwards.
          </p>
          <p className="mt-2">
            Progress may show a ratio of days with Build or Explore evidence. A missed day lowers that ratio a little;
            nothing resets to zero, and the ratio never gates the next lesson. Only Build work and the checkpoint
            advance the course.
          </p>
        </Faq>

        <Faq id="game" title="How does the game layer work?" icon={<Trophy size={15} />}>
          <p>
            The game layer is a second reading of the same evidence. A checked task is 10 XP, a calendar day with one
            Build task adds 15 XP, a without-notes day proof adds 40 XP, a cleared checkpoint adds 120 XP and a
            finished week adds 200 XP. XP never comes from opening the app, so it cannot be farmed.
          </p>
          <p className="mt-2">
            <strong>Levels</strong> start at 100 XP and rise on a fixed table. The level, quests and weekly boss live
            in the optional Progress panel; they are not part of the Today composer.
          </p>
          <p className="mt-2">
            <strong>Quests</strong> are the day and week goals on the Progress page. A quest marks XP you already
            earned; it does not pay twice. The <strong>boss</strong> is the current week: every Build task plus the
            checkpoint.
          </p>
          <p className="mt-2">
            Nothing is stored. Turn the whole layer off in <strong>Settings → Game layer</strong> and the pages stay
            the same; turn it back on and every number returns.
          </p>
        </Faq>

        <Faq id="marks" title="What are progress marks?" icon={<Trophy size={15} />}>
          <p>
            Marks are optional. Turn them on in <strong>Settings → Game layer</strong>. They appear on the Progress
            page.
          </p>
          <p className="mt-2">
            A mark records a fact about work you finished: one task checked, the first checkpoint cleared, ten concepts
            proved. It never counts days, streaks, sessions or time in the app.
          </p>
          <p className="mt-2">
            A missed day cannot take a mark away. The checklist stays the evidence; a mark is only a second way to
            read it.
          </p>
        </Faq>

        <Faq id="anki" title="How do I get cards into AnkiDroid?" icon={<Layers size={15} />}>
          <p>
            SkillMastery exports a real Anki file, not a screenshot of one. The TSV carries the separator, note type
            and deck name in its header, so the import needs almost no setup.
          </p>
          <ol className="mt-2 list-decimal space-y-1.5 pl-4">
            <li>
              Open <strong>Review → Practice → Deck</strong>. Clear the search and set both filters to <em>All weeks</em> and{' '}
              <em>All sources</em> — export uses the current filter.
            </li>
            <li>
              Press <strong>TSV</strong>. A file named <Code>skillmastery-&lt;short-name&gt;-YYYYMMDD.tsv</Code>{' '}
              downloads. Its header sets <Code>#separator:tab</Code>, <Code>#notetype:Basic</Code> and{' '}
              <Code>#deck:SkillMastery::&lt;short name&gt;</Code>.
            </li>
            <li>
              Move the file to the phone: <Code>adb push ~/Downloads/&lt;file&gt;.tsv /sdcard/Download/</Code>, or
              share it from the desktop and save it in Download.
            </li>
            <li>
              In AnkiDroid open the deck list, tap the <strong>⋮</strong> menu and choose <strong>Import</strong>{' '}
              (older versions say <strong>Import file</strong>). Pick the TSV from Download.
            </li>
            <li>
              On the import screen keep <strong>Tab</strong> as the separator and check the preview. Map column 1 to{' '}
              <strong>Front</strong>, column 2 to <strong>Back</strong> and column 3 to <strong>Tags</strong>. Map{' '}
              <strong>Source</strong> and <strong>Context</strong> to <em>Ignore</em> unless your note type has those
              fields.
            </li>
            <li>
              Confirm the import. Cards land in <Code>SkillMastery::&lt;short name&gt;</Code>; create that deck if
              AnkiDroid asks.
            </li>
          </ol>
          <p className="mt-2">
            The CSV button produces the same rows with a comma separator if a tool prefers CSV. AnkiDroid's labels
            move between versions — the preview is the source of truth.
          </p>
          <p className="mt-2">
            <strong>JSON is different.</strong> It never goes into AnkiDroid. Use{' '}
            <strong>Review → Practice → Deck → Import JSON</strong> to bring generated cards back into SkillMastery; paste an
            array of objects with <Code>front</Code> and <Code>back</Code>.
          </p>
        </Faq>

        <Faq id="ai" title="How does the AI helper work?" icon={<Bot size={15} />}>
          <p>
            The AI helper is optional and off until you add a Velona key. It runs the prompt you are looking at
            against a fixed model, {`deepseek/deepseek-v4.1-flash-1017`}, through this app's same-origin{' '}
            <Code>/api/chat</Code> function.
          </p>
          <ol className="mt-2 list-decimal space-y-1.5 pl-4">
            <li>
              Create a key at <a className="link" href="https://velona.in" target="_blank" rel="noreferrer">velona.in</a>.
              Usage is billed by Velona, not by this app.
            </li>
            <li>
              Open <strong>Settings → AI helper</strong>, paste the key and press <strong>Save key</strong>. The badge
              changes to <em>Key saved</em>.
            </li>
            <li>
              Open <strong>Review → Practice → Prompts</strong>, pick a skill, choose the week to inject and press{' '}
              <strong>Run prompt</strong>.
            </li>
            <li>
              Read the answer, then copy what is worth keeping. Answers are not saved; only the prompt skill text is.
            </li>
          </ol>
          <p className="mt-2">
            Limits for a prompt skill: a rendered prompt must stay under 24,000 characters and an answer under 1,200
            tokens (600 by default, chosen in the run bar). There is one request in flight at a time, a 280-second
            upstream timeout, and no automatic retry. <strong>Cancel</strong> aborts the request you started.
          </p>
          <p className="mt-2">
            The key lives in this browser's localStorage. Pressing <strong>Run</strong> sends it to this app's own{' '}
            <Code>/api/chat</Code> proxy, which forwards it to Velona for that one request. It is never written into
            AppData, JSON backups, Obsidian exports or logs. Use <strong>Forget key</strong> to remove it. A rejected
            key shows an error; check the key in Settings.
          </p>
          <p className="mt-2">
            AI answers can be confidently wrong. Treat them as a tutor to interrogate, not an authority — check the
            claim against the docs before it becomes a card.
          </p>
        </Faq>

        <Faq id="week-cards" title="How is a week written?" icon={<PenLine size={15} />}>
          <p>
            Week 1 is written by hand. Seven cards explain the first Dart program, the money rule and the first push.
            They are not generated, and the app does not offer to replace them.
          </p>
          <p className="mt-2">
            For a later week, open <strong>Course</strong>, then the week. Press <strong>Write the seven cards</strong>.
            The writer reads this week's blueprint, your earlier checkpoints and the failure modes you already met, so
            the week continues your course instead of starting a new one.
          </p>
          <p className="mt-2">
            A generated week is a draft. You see seven titles, the Build and Explore evidence and anything the
            checker found. Task estimate ranges come from the checklist; the writer never adds a second lesson
            duration. If a card breaks the prose standard, Save stays off until you discard the draft. Warnings about
            a timer, a forward reference or a missing artefact are advice, so read them before you save.
          </p>
          <p className="mt-2">
            The draft costs one request. Up to 120,000 characters go in, up to 8,000 tokens come back, and the upstream
            call stops at 280 seconds inside a 300-second function. Nothing is saved until you press{' '}
            <strong>Save the seven cards</strong>. <strong>Cancel</strong> or <strong>Discard</strong> writes nothing.
            Generated cards never earn credit; only a checked task does. A week with no Build task shows a guided
            warning instead of offering a draft, because cards cannot create evidence.
          </p>
        </Faq>

        <Faq id="prompts" title="Can I edit the prompt skills?" icon={<Wand2 size={15} />}>
          <p>
            Yes. Open <strong>Review → Practice → Prompts</strong>, pick a skill and press <strong>Edit skill</strong>. The
            editor changes the instructions only; week context is still injected at copy or run time.
          </p>
          <p className="mt-2">
            Keep these variables where you want live data: <Code>{'{{track}}'}</Code>, <Code>{'{{week}}'}</Code>,{' '}
            <Code>{'{{weekNumber}}'}</Code>, <Code>{'{{anchor}}'}</Code>, <Code>{'{{kps}}'}</Code> and{' '}
            <Code>{'{{mistakes}}'}</Code>. Removing one simply leaves that text out.
          </p>
          <p className="mt-2">
            Edits are stored in AppData, so they are included in JSON backups, survive a reload and are undoable with{' '}
            <Kbd>Ctrl</Kbd> + <Kbd>Z</Kbd>. When a backup is merged, this device's edited version wins;{' '}
            <strong>Reset to original</strong> restores the authored template.
          </p>
        </Faq>

        <Faq id="data" title="Where is my data, and how do I back it up?" icon={<Database size={15} />}>
          <p>
            Everything is stored in your browser's IndexedDB. There is no account, no analytics and no server copy.
            Clearing browser data or uninstalling the PWA deletes it.
          </p>
          <p className="mt-2">
            Open <strong>Settings → Backup &amp; restore</strong> and export a JSON backup regularly. To move machines, import that
            file on the new device. An older schema is migrated automatically, with a raw pre-migration copy kept
            locally.
          </p>
          <p className="mt-2">
            The backup includes your prompt-skill edits, resources, cards and progress. It explicitly excludes the
            Velona key — that belongs to the device, not the data file. Export first if a browser reset is coming.
          </p>
        </Faq>

        <Faq id="reset" title="What happens when I reset progress?" icon={<RotateCcw size={15} />}>
          <p>
            <strong>Review again</strong> opens the relevant Explore and Practice material without erasing evidence.
            Reset is separate and always warns before it acts.
          </p>
          <p className="mt-2">
            A <strong>lesson reset</strong> clears that lesson&apos;s Build and Explore checks, its daily proof and its
            Explore sessions. The week checkpoint, concept history and card scheduling stay.
          </p>
          <p className="mt-2">
            A <strong>week reset</strong> clears all Build and Explore checks, checkpoint attempts and mastery, day
            proofs, concept proof progress, card scheduling and Explore sessions for that week. Later weeks can lock
            again. Content, notes and IDs stay.
          </p>
          <p className="mt-2">
            Every reset is undoable in the current session. With optional cloud sync, reset watermarks travel so
            another device cannot bring cleared evidence back; work recorded after the reset is kept.
          </p>
          <p className="mt-2">
            The full reset in Settings keeps your theme, reading size and usual session allowance.
          </p>
        </Faq>

        <Faq id="setup" title="What does this course assume on my machine?" icon={<Smartphone size={15} />}>
          <ul className="list-disc space-y-1 pl-4">
            <li>Zed as the editor, with the Flutter and Dart extensions.</li>
            <li>Flutter and Dart from the command line — no Android Studio.</li>
            <li>A physical Android phone over USB; no emulator.</li>
            <li>Chromium for the web preview, and Linux desktop for fast iteration.</li>
            <li>Git and a free GitHub account for saving each week's work.</li>
            <li>AnkiDroid on the phone for spaced repetition, plus this app's built-in review queue.</li>
          </ul>
          <p className="mt-2">
            The 8 GB RAM target is why the course avoids Android Studio and emulators. Keep one build running at a
            time and close unused browser tabs.
          </p>
        </Faq>

        <Faq id="git" title="How do I save my work to GitHub?" icon={<GitBranch size={15} />}>
          <p>Week 1 ends with a real repository. Set it up once on your machine:</p>
          <ol className="mt-2 list-decimal space-y-1.5 pl-4">
            <li>
              Tell Git who you are:{' '}
              <Code>git config --global user.name "Your Name"</Code> and{' '}
              <Code>git config --global user.email "you@example.com"</Code>.
            </li>
            <li>Create an empty repository on GitHub and copy its HTTPS URL.</li>
            <li>
              In your project folder run <Code>git init</Code>, <Code>git add .</Code>,{' '}
              <Code>git commit -m "First Dart program"</Code>, <Code>git branch -M main</Code>,{' '}
              <Code>git remote add origin YOUR_URL</Code>, then <Code>git push -u origin main</Code>.
            </li>
          </ol>
          <p className="mt-2">
            When Git asks for a password, use a personal access token from GitHub, not your account password. Never
            paste a token into a file, a screenshot, or this app.
          </p>
          <p className="mt-2">
            Every later week ends with a commit and push. Week 2 adds a branch and a pull request; Week 24 adds a
            signed release tag.
          </p>
          <p className="mt-2">
            The <a className="link" href="#/library">Library</a> has a six-step open-source pathway: make the repo
            public when the artefact runs, write a README, choose a licence, check <Code>.gitignore</Code>, close an
            issue from a commit, then tag the release.
          </p>
        </Faq>

        <Faq id="privacy" title="What leaves this device?" icon={<ShieldCheck size={15} />}>
          <p>
            Curriculum, progress, notes, cards and prompt edits stay in this browser. There is no account requirement,
            analytics or time tracking, and this app makes no telemetry requests.
          </p>
          <p className="mt-2">
            Optional cloud sync is off until you sign in with Google in <strong>Settings → Cloud sync</strong>. It
            uploads progress and day cards to your own Firestore documents. Signing out leaves the local app untouched;
            the AI key and device-local settings never travel.
          </p>
          <p className="mt-2">
            There is one optional AI action: pressing <strong>Run prompt</strong> or <strong>Write the
            seven cards</strong> sends that prompt to Velona through this app's <Code>/api/chat</Code> function. The function forwards the
            request with your key and returns the answer; it does not write the prompt or key to app storage and does
            not log them. Vercel processes the request in transit like any HTTPS host.
          </p>
          <p className="mt-2">
            Your Velona key is held in this browser only. It is not in AppData, JSON backups, Obsidian exports, the
            service worker cache or this page's markup. Copying a prompt and importing a backup never touch the
            network.
          </p>
        </Faq>
      </div>

      <section className="card mt-4 p-3.5" aria-labelledby="shortcuts-heading">
        <div className="flex items-center gap-2">
          <Keyboard size={15} className="text-t2" aria-hidden />
          <h2 id="shortcuts-heading" className="h2">
            Keyboard
          </h2>
        </div>
        <dl className="mt-2 grid gap-x-4 gap-y-1.5 text-[0.75rem] sm:grid-cols-2">
          <Shortcut keys={['Ctrl', 'K']} label="Search everything" />
          <Shortcut keys={['Ctrl', 'Z']} label="Undo the last change" />
          <Shortcut keys={['Ctrl', 'Shift', 'Z']} label="Redo" />
          <Shortcut keys={['Esc']} label="Close a panel or the palette" />
        </dl>
        <p className="faint mt-2 text-[0.75rem]">On macOS, use ⌘ instead of Ctrl.</p>
      </section>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-s1 px-3.5 py-2.5">
        <p className="faint text-[0.75rem]">Still unsure? Start with Today, then open the week's checkpoint.</p>
        <button type="button" className="link inline-flex items-center gap-1 text-[0.75rem]" onClick={() => navigate('#/progress')}>
          See course progress
        </button>
      </div>
    </div>
  )
}

function Step({
  n,
  title,
  body,
  href,
  onClick,
}: {
  n: number
  title: string
  body: string
  href?: string
  onClick?: () => void
}) {
  const className = 'flex min-h-12 items-start gap-3 p-4 text-left transition-colors hover:bg-s2'
  const content = (
    <>
      <span className="grid h-7 w-7 flex-none place-items-center rounded-full bg-accent-soft text-[0.75rem] font-bold text-accent-strong">
        {n}
      </span>
      <span>
        <span className="block text-[0.875rem] font-semibold">{title}</span>
        <span className="faint mt-0.5 block text-[0.75rem] leading-snug">{body}</span>
      </span>
    </>
  )
  return href ? (
    <a href={href} className={className}>{content}</a>
  ) : (
    <button type="button" onClick={onClick} className={`${className} w-full`}>
      {content}
    </button>
  )
}

function Faq({
  id,
  title,
  icon,
  children,
  defaultOpen = false,
}: {
  id: string
  title: string
  icon: ReactNode
  children: ReactNode
  defaultOpen?: boolean
}) {
  return (
    <details id={id} className="card overflow-hidden" open={defaultOpen}>
      <summary className="flex cursor-pointer list-none items-center gap-2.5 p-3.5 [&::-webkit-details-marker]:hidden">
        <span className="grid h-7 w-7 flex-none place-items-center rounded-lg bg-s2 text-t2" aria-hidden>
          {icon}
        </span>
        <span className="min-w-0 flex-1 text-[0.875rem] font-semibold">{title}</span>
        <HelpCircle size={14} className="flex-none text-t3" aria-hidden />
      </summary>
      <div className="border-t border-line px-3.5 py-3 text-[0.875rem] leading-relaxed text-t2">{children}</div>
    </details>
  )
}

function Shortcut({ keys, label }: { keys: string[]; label: string }) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-line/70 pb-1.5 last:border-0">
      <dt className="faint">{label}</dt>
      <dd className="flex flex-none items-center gap-1">
        {keys.map((key) => (
          <Kbd key={key}>{key}</Kbd>
        ))}
      </dd>
    </div>
  )
}

function Code({ children }: { children: ReactNode }) {
  return (
    <code className="rounded bg-s2 px-1 py-0.5 font-mono text-[0.75rem] break-words text-t1">{children}</code>
  )
}
