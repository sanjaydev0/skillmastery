import { beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { createSeedData } from '../../data/seedData'
import { useAppStore } from '../../store/AppStore'
import { SessionComposer } from './SessionComposer'

beforeEach(() => {
  useAppStore.setState({ ...createSeedData(), hydrated: true })
})

describe('the session composer', () => {
  it('starts with one Build recommendation and no course countdown', () => {
    render(<SessionComposer />)
    const group = screen.getByRole('region', { name: 'Up next' })
    expect(group).toHaveAttribute('data-programme', 'build')
    expect(screen.getByRole('radio', { name: /^Build/ })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('radio', { name: /^Explore/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Open Build lesson/i })).toBeInTheDocument()
    expect(screen.queryByText(/of 168/i)).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(/Next Build task/i)
  })

  it('recomposes honestly when the allowance is shorter than the next Build task', () => {
    const state = useAppStore.getState()
    const subject = state.subjects[0]!
    const week = subject.weeks[0]!
    const task = week.checklist.find((item) => item.context === 'build')!
    task.estimate = { min: 50, max: 70 }
    useAppStore.setState({ subjects: state.subjects.map((entry) => (entry.id === subject.id ? { ...subject, weeks: [{ ...week }] } : entry)) })
    render(<SessionComposer />)
    fireEvent.click(screen.getByRole('radio', { name: '20 minutes' }))
    expect(screen.getByText(/longer than the time you chose/i)).toBeInTheDocument()
  })

  it('begins an Explore session, survives a rerender and can finish early', () => {
    const { rerender } = render(<SessionComposer />)
    fireEvent.click(screen.getByRole('radio', { name: 'Explore' }))
    fireEvent.click(screen.getByRole('button', { name: /Start Explore/i }))
    expect(screen.getByRole('button', { name: /Finish Explore/i })).toBeInTheDocument()

    rerender(<SessionComposer />)
    expect(screen.getByRole('button', { name: /Finish Explore/i })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Finish Explore/i }))
    const sessions = useAppStore.getState().subjects[0]!.exploreSessions
    expect(sessions.some((session) => session.status === 'done')).toBe(true)
    expect(screen.getByText(/Explore recorded/i)).toBeInTheDocument()
  })

  it('keeps external material offline but leaves local Explore work', () => {
    const state = useAppStore.getState()
    const subject = state.subjects[0]!
    const week = subject.weeks[0]!
    useAppStore.setState({
      subjects: state.subjects.map((entry) =>
        entry.id === subject.id
          ? {
              ...subject,
              resources: [
                {
                  id: 'external-video',
                  title: 'External video lesson',
                  url: 'https://example.com/video',
                  kind: 'video',
                  tags: [],
                  status: 'toRead',
                  weekId: week.id,
                  estimate: { min: 5, max: 10 },
                },
                ...subject.resources,
              ],
            }
          : entry,
      ),
    })

    render(<SessionComposer online={false} />)
    fireEvent.click(screen.getByRole('radio', { name: 'Explore' }))
    expect(screen.queryByText('External video lesson')).not.toBeInTheDocument()
    expect(screen.queryByText(/Opens externally/i)).not.toBeInTheDocument()
  })
})
