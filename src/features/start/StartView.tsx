import { BookOpen, Hammer, Play, RotateCcw, ShieldCheck } from 'lucide-react'
import type { SessionAllowance, TextScale } from '../../types/schema'
import { useActiveSubject, useAppStore } from '../../store/AppStore'
import { navigate } from '../../lib/router'
import { Button } from '../../components/ui/primitives'

const ALLOWANCES: SessionAllowance[] = [20, 45, 60, 120]
const TEXT_SCALES: { value: TextScale; label: string; percent: string }[] = [
  { value: 100, label: 'Standard', percent: '100%' },
  { value: 112, label: 'Larger', percent: '112%' },
  { value: 125, label: 'Largest', percent: '125%' },
]

export function StartView() {
  const subject = useActiveSubject()
  const planner = useAppStore((state) => state.planner)
  const prefs = useAppStore((state) => state.prefs)
  const updatePlanner = useAppStore((state) => state.updatePlanner)
  const updatePrefs = useAppStore((state) => state.updatePrefs)
  const completeOnboarding = useAppStore((state) => state.completeOnboarding)

  const enter = () => {
    completeOnboarding()
    navigate('#/today')
  }

  return (
    <div className="mx-auto max-w-[820px]">
      <header>
        <h1 className="h1">Learn by building, with room to explore</h1>
        <p className="muted mt-3 max-w-[68ch] text-[1rem] leading-relaxed">
          {subject.shortName} moves when you finish the practical work, not when a calendar day passes. Use this short setup once; everything stays on this device.
        </p>
        <p className="meta mt-2">A self-paced learning programme</p>
      </header>

      <section className="card mt-6" aria-label="The learning loop">
        <ol className="divide-y divide-line">
          <li className="flex gap-3 p-4 sm:p-5">
            <BookOpen size={20} className="mt-1 flex-none text-accent-strong" aria-hidden />
            <div>
              <h2 className="h2">Explore prepares</h2>
              <p className="muted mt-1 text-[0.875rem] leading-relaxed">Read, watch, review and compare when you only have a phone or a distracted hour.</p>
            </div>
          </li>
          <li className="flex gap-3 p-4 sm:p-5">
            <Hammer size={20} className="mt-1 flex-none text-accent-strong" aria-hidden />
            <div>
              <h2 className="h2">Build proves</h2>
              <p className="muted mt-1 text-[0.875rem] leading-relaxed">Practise or make something. Only practical Build evidence moves the week to its checkpoint.</p>
            </div>
          </li>
          <li className="flex gap-3 p-4 sm:p-5">
            <RotateCcw size={20} className="mt-1 flex-none text-accent-strong" aria-hidden />
            <div>
              <h2 className="h2">Review retains</h2>
              <p className="muted mt-1 text-[0.875rem] leading-relaxed">Recall older ideas from memory so they stay useful after the lesson is done.</p>
            </div>
          </li>
        </ol>
      </section>

      <section className="card mt-4 p-4 sm:p-5" aria-labelledby="defaults-heading">
        <h2 id="defaults-heading" className="h2">Make Today fit you</h2>
        <p className="muted mt-2 max-w-[62ch] text-[0.875rem]">
          These only shape the first suggestion. Today always lets you choose another session length.
        </p>
        <p className="meta mt-1">Two device-local defaults</p>

        <fieldset className="mt-5">
          <legend className="text-[0.875rem] font-semibold">Usual session</legend>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {ALLOWANCES.map((minutes) => (
              <label
                key={minutes}
                className={`inline-flex min-h-12 cursor-pointer items-center justify-center rounded-[10px] border px-3 text-[0.875rem] ${
                  planner.sessionMinutes === minutes ? 'border-accent bg-accent-soft font-semibold' : 'border-line bg-s1'
                }`}
              >
                <input
                  type="radio"
                  name="default-session"
                  value={minutes}
                  checked={planner.sessionMinutes === minutes}
                  onChange={() => updatePlanner({ sessionMinutes: minutes })}
                  className="sr-only"
                />
                {minutes} minutes
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-5">
          <legend className="text-[0.875rem] font-semibold">Reading size</legend>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {TEXT_SCALES.map((option) => (
              <label
                key={option.value}
                className={`inline-flex min-h-12 cursor-pointer flex-col items-center justify-center rounded-[10px] border px-2 py-2 text-center ${
                  prefs.textScale === option.value ? 'border-accent bg-accent-soft font-semibold' : 'border-line bg-s1'
                }`}
              >
                <input
                  type="radio"
                  name="default-text-scale"
                  value={option.value}
                  checked={prefs.textScale === option.value}
                  onChange={() => updatePrefs({ textScale: option.value })}
                  className="sr-only"
                  aria-label={option.label}
                />
                <span className="text-[0.875rem]">{option.label}</span>
                <span className="meta num">{option.percent}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Button variant="primary" size="lg" icon={<Play size={16} />} onClick={enter}>Open Today</Button>
          <a className="link text-[0.875rem]" href="#/help">How the course works</a>
        </div>
      </section>

      <section className="mt-4 flex items-start gap-3 rounded-xl border border-line bg-s2 p-4">
        <ShieldCheck size={17} className="mt-0.5 flex-none text-good" aria-hidden />
        <p className="faint text-[0.75rem] leading-relaxed">
          No account and no analytics. Progress lives in this browser, with a local backup you control. Optional cloud sync and the AI helper stay off unless you choose them.
        </p>
      </section>
    </div>
  )
}
