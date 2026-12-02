import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { HelpView } from './HelpView'

describe('help topics', () => {
  it('filters topics by search and opens one in a sheet', () => {
    render(<HelpView />)
    expect(screen.getByText('How do I know what to do today?')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Search help'), { target: { value: 'ankidroid' } })
    expect(screen.getByText('How do I get cards into AnkiDroid?')).toBeInTheDocument()
    expect(screen.queryByText('How do I know what to do today?')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /How do I get cards into AnkiDroid/ }))
    const dialog = screen.getByRole('dialog', { name: 'How do I get cards into AnkiDroid?' })
    expect(dialog).toHaveTextContent(/JSON is different/)
    expect(dialog).toHaveTextContent(/never goes into AnkiDroid/)
  })

  it('keeps the reset scope answer searchable', () => {
    render(<HelpView />)
    fireEvent.change(screen.getByLabelText('Search help'), { target: { value: 'week reset' } })
    expect(screen.getByText('What happens when I reset progress?')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Search help'), { target: { value: 'zzz-no-such-topic' } })
    expect(screen.getByText('No help topics match')).toBeInTheDocument()
  })
})
