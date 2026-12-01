import { beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { createSeedData } from '../../data/seedData'
import { useAppStore } from '../../store/AppStore'
import { ResetLearningMenu } from './ResetLearningMenu'

beforeEach(() => {
  useAppStore.setState({ ...createSeedData(), hydrated: true })
})

describe('review and reset controls', () => {
  it('keeps Review again separate from destructive reset', () => {
    const week = useAppStore.getState().subjects[0]!.weeks[0]!
    render(<ResetLearningMenu weekId={week.id} day={1} />)
    expect(screen.getByRole('link', { name: 'Review again' })).toHaveAttribute('href', '#/practice')
    expect(screen.getByRole('button', { name: 'Reset lesson 1' })).toBeInTheDocument()
  })

  it('names exact day scope and does not mention checkpoint loss', () => {
    const week = useAppStore.getState().subjects[0]!.weeks[0]!
    render(<ResetLearningMenu weekId={week.id} day={2} />)
    fireEvent.click(screen.getByRole('button', { name: 'Reset lesson 2' }))
    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent(/lesson 2/i)
    expect(alert).toHaveTextContent(/checkpoint and concept history stay/i)
    expect(alert).not.toHaveTextContent(/Later weeks may lock/i)
  })

  it('warns that a week reset may relock later weeks', () => {
    const week = useAppStore.getState().subjects[0]!.weeks[0]!
    render(<ResetLearningMenu weekId={week.id} />)
    fireEvent.click(screen.getByRole('button', { name: 'Reset week' }))
    expect(screen.getByRole('alert')).toHaveTextContent(/Later weeks may lock again/i)
  })
})
