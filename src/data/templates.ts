import type { LoopCadence } from '../types/schema'

export interface TemplateLoop {
  title: string
  instruction: string
  cadence: LoopCadence
  min: number
  max: number
}

export interface SkillTemplate {
  id: string
  name: string
  shortName: string
  tagline: string
  loops: TemplateLoop[]
}

/**
 * Two light starters. They are data, not generated prose: a learner picks one,
 * edits the name, and starts in under a minute. The bundled Flutter track stays
 * the flagship and is not offered here.
 */
export const SKILL_TEMPLATES: SkillTemplate[] = [
  {
    id: 'hands-on-technical',
    name: 'Hands-on technical skill',
    shortName: 'Technical',
    tagline: 'Build small real things until the mechanics stop needing thought.',
    loops: [
      {
        title: 'Rebuild one small piece from memory',
        instruction: 'Close the notes and recreate the last thing you built, then compare.',
        cadence: 'weekdays',
        min: 10,
        max: 15,
      },
      {
        title: 'Read one error message slowly',
        instruction: 'Read the first line before changing anything, then say what it claims.',
        cadence: 'daily',
        min: 2,
        max: 5,
      },
    ],
  },
  {
    id: 'daily-fluency',
    name: 'Daily fluency and drills',
    shortName: 'Fluency',
    tagline: 'Short daily repetitions that keep a language, instrument or vocabulary alive.',
    loops: [
      {
        title: 'Five minutes of recall',
        instruction: 'Say what you remember before you look anything up.',
        cadence: 'daily',
        min: 3,
        max: 5,
      },
      {
        title: 'One new phrase, used once',
        instruction: 'Pick one phrase and use it in a real sentence the same day.',
        cadence: 'weekdays',
        min: 5,
        max: 10,
      },
    ],
  },
]
