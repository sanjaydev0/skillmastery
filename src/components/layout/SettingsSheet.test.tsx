import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { SettingsSheet } from './SettingsSheet'

describe('settings storage and learning defaults', () => {
  it('reports the real browser quota and offers no storage guard control', async () => {
    render(<SettingsSheet onClose={vi.fn()} />)
    expect(await screen.findByText(/browser reports how much of its own quota these use/)).toBeInTheDocument()
    expect(screen.queryByLabelText('Storage guard in megabytes')).not.toBeInTheDocument()
  })

  it('offers a default session and reading size without weekly capacity', async () => {
    render(<SettingsSheet onClose={vi.fn()} />)
    const session = await screen.findByRole('radio', { name: '45 min' })
    expect(session).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Larger' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Active hours per week')).not.toBeInTheDocument()
    expect(screen.queryByText(/Passive/)).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('radio', { name: '60 min' }))
    expect(screen.getByRole('radio', { name: '60 min' })).toBeChecked()
  })

  it('groups the reading size as a named radiogroup with unchanged labels', async () => {
    render(<SettingsSheet onClose={vi.fn()} />)
    const group = await screen.findByRole('radiogroup', { name: 'Reading size' })
    for (const label of ['Standard', 'Larger', 'Largest']) {
      expect(within(group).getByRole('radio', { name: label })).toBeInTheDocument()
    }
  })
})
