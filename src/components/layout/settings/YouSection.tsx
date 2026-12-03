import { Laptop, Moon, Sun } from 'lucide-react'
import type { Theme } from '../../../types/schema'
import { useAppStore } from '../../../store/AppStore'
import { Badge, SectionHead } from '../../ui/primitives'

const THEMES: { id: Theme; label: string; icon: typeof Sun; detail: string }[] = [
  { id: 'light', label: 'Light', icon: Sun, detail: 'Paper daylight' },
  { id: 'dark', label: 'Dark', icon: Moon, detail: 'Focus at night' },
  { id: 'system', label: 'System', icon: Laptop, detail: 'Follow the OS' },
]

const ALLOWANCES = [20, 45, 60, 120] as const
const TEXT_SCALES = [
  { value: 100, label: 'Standard', percent: '100%' },
  { value: 112, label: 'Larger', percent: '112%' },
  { value: 125, label: 'Largest', percent: '125%' },
] as const

/** Appearance and the device-local defaults that shape the first suggestion. */
export function YouSection() {
  const prefs = useAppStore((state) => state.prefs)
  const setTheme = useAppStore((state) => state.setTheme)
  const updatePrefs = useAppStore((state) => state.updatePrefs)
  const planner = useAppStore((state) => state.planner)
  const updatePlanner = useAppStore((state) => state.updatePlanner)
  const gameLayer = useAppStore((state) => state.journey.gameLayer)
  const setGameLayer = useAppStore((state) => state.setGameLayer)

  return (
    <>
      <section>
        <SectionHead title="Appearance" meta="Theme" />
        <div className="grid grid-cols-3 gap-1.5">
          {THEMES.map((theme) => {
            const Icon = theme.icon
            const active = prefs.theme === theme.id
            return (
              <button
                key={theme.id}
                type="button"
                aria-pressed={active}
                onClick={() => setTheme(theme.id)}
                className={`rounded-xl border p-2.5 text-left transition ${
                  active
                    ? 'border-accent/40 bg-accent-soft'
                    : 'border-line bg-s1 hover:border-line-strong hover:bg-s2'
                }`}
              >
                <Icon size={15} className={active ? 'text-accent' : 'text-t3'} aria-hidden />
                <p className="mt-1.5 text-[0.75rem] font-semibold">{theme.label}</p>
                <p className="faint text-[0.75rem]">{theme.detail}</p>
              </button>
            )
          })}
        </div>
        <p className="faint mt-1.5 text-[0.75rem]">
          One blue accent marks the current action. Reduced motion is respected automatically.
        </p>
      </section>

      <section>
        <SectionHead title="Learning defaults" meta="Device-local" />
        <div className="rounded-[var(--radius-item)] bg-s2 p-3">
          <fieldset>
            <legend className="text-[0.875rem] font-medium">Usual session</legend>
            <div className="mt-1.5 flex flex-wrap gap-1.5" role="radiogroup" aria-label="Usual session">
              {ALLOWANCES.map((minutes) => (
                <label
                  key={minutes}
                  className={`inline-flex min-h-12 cursor-pointer items-center rounded-lg border px-3 text-[0.75rem] ${
                    planner.sessionMinutes === minutes
                      ? 'border-accent bg-accent-soft font-semibold'
                      : 'border-line bg-s1'
                  }`}
                >
                  <input
                    type="radio"
                    name="settings-session"
                    checked={planner.sessionMinutes === minutes}
                    onChange={() => updatePlanner({ sessionMinutes: minutes })}
                    className="sr-only"
                  />
                  {minutes} min
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="mt-3">
            <legend className="text-[0.875rem] font-medium">Reading size</legend>
            <div className="mt-1.5 flex flex-wrap gap-1.5" role="radiogroup" aria-label="Reading size">
              {TEXT_SCALES.map((option) => (
                <label
                  key={option.value}
                  className={`inline-flex min-h-12 cursor-pointer items-center rounded-lg border px-3 text-[0.75rem] ${
                    prefs.textScale === option.value
                      ? 'border-accent bg-accent-soft font-semibold'
                      : 'border-line bg-s1'
                  }`}
                >
                  <input
                    type="radio"
                    name="settings-text-scale"
                    checked={prefs.textScale === option.value}
                    onChange={() => updatePrefs({ textScale: option.value })}
                    className="sr-only"
                    aria-label={option.label}
                  />
                  <span>{option.label}</span>
                  <span className="meta num ml-1">{option.percent}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        <p className="faint mt-1.5 text-[0.75rem]">
          These only set the first suggestion. They are never imported or synced over another device.
        </p>
      </section>

      <section>
        <SectionHead
          title="Game layer"
          meta="Optional, level, quests and marks"
          action={<Badge tone={gameLayer ? 'good' : 'neutral'}>{gameLayer ? 'On' : 'Off'}</Badge>}
        />
        <div className="rounded-[var(--radius-item)] bg-s2 p-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[0.75rem] font-medium">Show level, XP, quests, the boss and marks</p>
              <p className="faint mt-0.5 text-[0.75rem] leading-relaxed">
                Everything here is counted from checked tasks, cleared checkpoints and finished weeks. Turning it off
                only hides the surface. Nothing is lost, and a pause never takes a mark or XP away.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={gameLayer}
              aria-label="Show the game layer"
              onClick={() => setGameLayer(!gameLayer)}
              className={`relative h-6 w-11 flex-none rounded-full border transition ${
                gameLayer ? 'border-accent/50 bg-accent' : 'border-line bg-s3'
              }`}
            >
              <span
                className={`absolute top-0.5 h-4.5 w-4.5 rounded-full bg-s1 transition ${
                  gameLayer ? 'left-[22px]' : 'left-0.5'
                }`}
                aria-hidden
              />
            </button>
          </div>
        </div>
      </section>
    </>
  )
}
