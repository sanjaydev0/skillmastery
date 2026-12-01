import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { SettingsSheet } from './SettingsSheet'

describe('settings storage and learning defaults', () => {
  it('states the fixed 4 MB budget and offers no storage guard control', async () => {
    render(<SettingsSheet onClose={vi.fn()} />)
    expect(await screen.findByText(/keeps a 4 MB budget on this device/)).toBeInTheDocument()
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
})
