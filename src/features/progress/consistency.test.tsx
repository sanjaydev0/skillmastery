import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { createSeedData } from '../../data/seedData'
import { useAppStore } from '../../store/AppStore'
import { ProgressView } from './ProgressView'

beforeEach(() => {
  useAppStore.setState({ ...createSeedData(), hydrated: true })
})

describe('the record on Progress', () => {
  it('shows recorded days as a ratio, never a streak counter', () => {
    useAppStore.getState().startCourse()
    render(<ProgressView />)

    expect(screen.getByText(/\d+ of \d+ days recorded/)).toBeInTheDocument()
    expect(screen.queryByText(/\d+[-\s]day streak/i)).not.toBeInTheDocument()
  })

  it('counts a recorded day without inventing a second score', () => {
    useAppStore.getState().startCourse()
    useAppStore.getState().toggleDailyItem('canon')

    render(<ProgressView />)
    expect(screen.getByText(/^1 of 1 days recorded$/)).toBeInTheDocument()
  })
})
