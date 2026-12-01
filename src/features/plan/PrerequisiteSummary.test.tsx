import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { createSeedData } from '../../data/seedData'
import { useAppStore } from '../../store/AppStore'
import { PrerequisiteSummary } from './PrerequisiteSummary'

beforeEach(() => {
  useAppStore.setState({ ...createSeedData(), hydrated: true })
})

describe('Before you begin', () => {
  it('shows prior outcomes and required review without a second lock', () => {
    const subject = useAppStore.getState().subjects[0]!
    const week = subject.weeks.find((entry) => entry.weekNumber === 2)!
    const first = subject.weeks.find((entry) => entry.weekNumber === 1)!
    const source = subject.concepts[0]!
    useAppStore.setState({
      subjects: [
        {
          ...subject,
          concepts: [
            {
              ...source,
              id: 'prereq-concept',
              weekId: first.id,
              weekNumber: 1,
              checks: [{ at: 100, outcome: 'cold' }],
            },
          ],
        },
      ],
    })
    render(<PrerequisiteSummary week={week} />)
    expect(screen.getByRole('heading', { name: 'What this week assumes' })).toBeInTheDocument()
    expect(screen.getByText(/Required to unlock/i)).toBeInTheDocument()
    expect(screen.getByText(/Recommended review|recommended review/i)).toBeInTheDocument()
    expect(screen.getAllByText(/Without notes/i).length).toBeGreaterThan(0)
  })

  it('renders nothing for the first week', () => {
    const subject = useAppStore.getState().subjects[0]!
    const week = subject.weeks.find((entry) => entry.weekNumber === 1)!
    const { container } = render(<PrerequisiteSummary week={week} />)
    expect(container).toBeEmptyDOMElement()
  })
})
