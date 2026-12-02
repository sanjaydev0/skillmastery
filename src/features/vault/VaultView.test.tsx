import { beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { createSeedData } from '../../data/seedData'
import { useAppStore } from '../../store/AppStore'
import { VaultView } from './VaultView'

beforeEach(() => {
  useAppStore.setState({ ...createSeedData(), hydrated: true })
})

describe('the library', () => {
  it('switches between resources and books', () => {
    render(<VaultView />)
    expect(screen.getByRole('radio', { name: /^Resources/ })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('group', { name: 'Resources' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('radio', { name: /^Books/ }))
    expect(screen.getByRole('radio', { name: /^Books/ })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('group', { name: 'The 30-minute canon' })).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Resources' })).not.toBeInTheDocument()
  })

  it('shows reading status as a word on a resource row', () => {
    render(<VaultView />)
    expect(screen.getAllByText('To read', { selector: '.badge' }).length).toBeGreaterThan(0)
  })

  it('keeps the canon progress bar on the books list', () => {
    render(<VaultView />)
    fireEvent.click(screen.getByRole('radio', { name: /^Books/ }))
    const progress = screen.getAllByRole('progressbar', { name: /reading progress/i })
    expect(progress.length).toBeGreaterThan(0)
  })
})
