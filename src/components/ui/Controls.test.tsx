import { useState } from 'react'
import type { UIEvent } from 'react'
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ActionBar, Disclosure, FilterPills, SearchField, Switch } from './Controls'
import { PageHeader } from './PageHeader'
import { useCollapsingTitle } from '../../hooks/useCollapsingTitle'

function SearchHarness() {
  const [value, setValue] = useState('')
  return <SearchField label="Search concepts" value={value} onChange={setValue} placeholder="Concepts" />
}

describe('SearchField', () => {
  it('is a labelled search box that clears its value', () => {
    render(<SearchHarness />)

    const input = screen.getByRole('searchbox', { name: 'Search concepts' })
    fireEvent.change(input, { target: { value: 'null safety' } })
    expect(input).toHaveValue('null safety')

    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }))
    expect(input).toHaveValue('')
    expect(screen.queryByRole('button', { name: 'Clear search' })).not.toBeInTheDocument()
  })
})

describe('FilterPills', () => {
  it('exposes the selected pill through aria-selected', () => {
    function Harness() {
      const [value, setValue] = useState('all')
      return (
        <FilterPills
          label="Concept status"
          value={value}
          onChange={setValue}
          options={[
            { value: 'all', label: 'All' },
            { value: 'due', label: 'Due' },
            { value: 'not-proved', label: 'Not proved' },
          ]}
        />
      )
    }
    render(<Harness />)

    expect(screen.getByRole('tablist', { name: 'Concept status' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'All' })).toHaveAttribute('aria-selected', 'true')
    fireEvent.click(screen.getByRole('tab', { name: 'Not proved' }))
    expect(screen.getByRole('tab', { name: 'Not proved' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: 'All' })).toHaveAttribute('aria-selected', 'false')
  })
})

describe('Disclosure', () => {
  it('toggles aria-expanded and labels its content region', () => {
    render(
      <Disclosure title="How Today decides">
        <p>The next unfinished Build task comes first.</p>
      </Disclosure>,
    )

    const trigger = screen.getByRole('button', { name: 'How Today decides' })
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(trigger)
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('region', { name: 'How Today decides' })).toBeInTheDocument()
  })

  it('can start open', () => {
    render(
      <Disclosure title="Details" defaultOpen>
        <p>Open by default.</p>
      </Disclosure>,
    )
    expect(screen.getByRole('button', { name: 'Details' })).toHaveAttribute('aria-expanded', 'true')
  })
})

describe('Switch', () => {
  it('reports its state and toggles', () => {
    function Harness() {
      const [checked, setChecked] = useState(false)
      return <Switch label="Show the game layer" checked={checked} onChange={setChecked} />
    }
    render(<Harness />)

    const toggle = screen.getByRole('switch', { name: 'Show the game layer' })
    expect(toggle).toHaveAttribute('aria-checked', 'false')
    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-checked', 'true')
  })
})

describe('ActionBar', () => {
  it('sticks inside the scroll container instead of floating over content', () => {
    const { container } = render(
      <ActionBar>
        <button type="button">Open the checkpoint</button>
      </ActionBar>,
    )

    const bar = container.querySelector('[data-action-bar]')
    expect(bar).not.toBeNull()
    expect(bar?.className).not.toMatch(/fixed|absolute/)
    expect(screen.getByRole('button', { name: 'Open the checkpoint' })).toBeInTheDocument()
  })
})

describe('PageHeader', () => {
  it('swaps the large title for the bar title when condensed', () => {
    const { rerender } = render(<PageHeader title="Course" meta="24 weeks" />)

    const large = screen.getByRole('heading', { name: 'Course' })
    expect(large).toHaveClass('h1')
    expect(large.closest('[data-page-header]')).toHaveAttribute('data-condensed', 'false')

    rerender(<PageHeader title="Course" meta="24 weeks" condensed />)
    const bar = screen.getByRole('heading', { name: 'Course' })
    expect(bar).toHaveClass('h1-bar')
    expect(bar.closest('[data-page-header]')).toHaveAttribute('data-condensed', 'true')
  })
})

describe('useCollapsingTitle', () => {
  it('condenses only after the scroll threshold', () => {
    const { result } = renderHook(() => useCollapsingTitle(16))
    expect(result.current.condensed).toBe(false)

    act(() => {
      result.current.onScroll({ currentTarget: { scrollTop: 12 } } as unknown as UIEvent<HTMLElement>)
    })
    expect(result.current.condensed).toBe(false)

    act(() => {
      result.current.onScroll({ currentTarget: { scrollTop: 24 } } as unknown as UIEvent<HTMLElement>)
    })
    expect(result.current.condensed).toBe(true)
  })
})
