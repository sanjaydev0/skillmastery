import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { Segmented } from './Segmented'

const OPTIONS = [
  { value: '20', label: '20 minutes' },
  { value: '45', label: '45 minutes' },
  { value: '60', label: '60 minutes' },
]

function Harness({ disabled }: { disabled?: boolean }) {
  const [value, setValue] = useState('45')
  return (
    <Segmented
      label="Session length"
      value={value}
      options={OPTIONS}
      onChange={setValue}
      disabled={disabled}
    />
  )
}

describe('Segmented', () => {
  it('exposes a named radiogroup whose checked radio follows the value', () => {
    render(<Harness />)

    const group = screen.getByRole('radiogroup', { name: 'Session length' })
    expect(group).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: '45 minutes' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('radio', { name: '20 minutes' })).toHaveAttribute('aria-checked', 'false')
  })

  it('moves the selection with the arrow keys', () => {
    const onChange = vi.fn()
    render(
      <Segmented label="Session length" value="45" options={OPTIONS} onChange={onChange} />,
    )

    const current = screen.getByRole('radio', { name: '45 minutes' })
    current.focus()
    fireEvent.keyDown(current, { key: 'ArrowLeft' })
    expect(onChange).toHaveBeenCalledWith('20')
    expect(screen.getByRole('radio', { name: '20 minutes' })).toHaveFocus()

    fireEvent.keyDown(screen.getByRole('radio', { name: '20 minutes' }), { key: 'ArrowRight' })
    expect(onChange).toHaveBeenLastCalledWith('45')
  })

  it('marks a disabled segment and skips it with the arrow keys', () => {
    const onChange = vi.fn()
    render(
      <Segmented
        label="Session length"
        value="45"
        options={[
          { value: '20', label: '20 minutes' },
          { value: '45', label: '45 minutes' },
          { value: '60', label: '60 minutes', disabled: true },
        ]}
        onChange={onChange}
      />,
    )

    expect(screen.getByRole('radio', { name: '60 minutes' })).toHaveAttribute('aria-disabled', 'true')
    fireEvent.keyDown(screen.getByRole('radio', { name: '45 minutes' }), { key: 'ArrowRight' })
    expect(onChange).toHaveBeenCalledWith('20')
  })
})
