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
    expect(screen.getByRole('radio', { name: 'Concepts' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('radio', { name: /Practice/ })).toBeInTheDocument()
    expect(screen.getByText(/Your proofs define their state/i)).toBeInTheDocument()
  })

  it('switches to the practice queue', () => {
    render(<ReviewView initial="concepts" />)
    fireEvent.click(screen.getByRole('radio', { name: /Practice/ }))
    expect(screen.getByRole('heading', { name: 'Practice' })).toBeInTheDocument()
    expect(screen.getByText(/SRS queue/i)).toBeInTheDocument()
  })

  it('keeps the practice sub-switch on Queue, Deck and Prompts', () => {
    render(<ReviewView initial="practice" />)
    expect(screen.getByRole('radio', { name: 'Queue' })).toHaveAttribute('aria-checked', 'true')

    fireEvent.click(screen.getByRole('radio', { name: 'Deck' }))
    expect(screen.getByRole('radio', { name: 'Deck' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByLabelText('Search cards')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('radio', { name: 'Prompts' }))
    expect(screen.getByRole('radio', { name: 'Prompts' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('heading', { name: 'Prompt library' })).toBeInTheDocument()
  })
})
