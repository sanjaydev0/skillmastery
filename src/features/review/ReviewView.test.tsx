import { beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { createSeedData } from '../../data/seedData'
import { useAppStore } from '../../store/AppStore'
import { ReviewView } from './ReviewView'

beforeEach(() => {
  useAppStore.setState({ ...createSeedData(), hydrated: true })
})

describe('Review', () => {
  it('offers Concepts and Practice without changing proof rules', () => {
    render(<ReviewView initial="concepts" />)
    expect(screen.getByRole('button', { name: 'Concepts' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: /Practice/ })).toBeInTheDocument()
    expect(screen.getByText(/Your proofs define their state/i)).toBeInTheDocument()
  })

  it('switches to the practice queue', () => {
    render(<ReviewView initial="concepts" />)
    fireEvent.click(screen.getByRole('button', { name: /Practice/ }))
    expect(screen.getByRole('heading', { name: 'Practice' })).toBeInTheDocument()
    expect(screen.getByText(/SRS queue/i)).toBeInTheDocument()
  })
})
