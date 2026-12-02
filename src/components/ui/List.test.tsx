import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { ListGroup, ListRow } from './List'

describe('ListGroup and ListRow', () => {
  it('draws a divider between rows and never after the last row', () => {
    const { container } = render(
      <ListGroup>
        <ListRow title="One" onClick={() => {}} />
        <ListRow title="Two" onClick={() => {}} />
        <ListRow title="Three" onClick={() => {}} />
      </ListGroup>,
    )

    expect(container.querySelectorAll('[data-divider]')).toHaveLength(2)
    const rows = container.querySelectorAll('.list-row')
    expect(rows).toHaveLength(3)
    expect(rows[2]?.querySelector('[data-divider]')).toBeNull()
  })

  it('gives a row with a detail line the taller row contract', () => {
    const { container } = render(
      <ListGroup>
        <ListRow title="Week 1" detail="9.9–12.3 h" />
        <ListRow title="Week 2" />
      </ListGroup>,
    )

    const rows = container.querySelectorAll('.list-row')
    expect(rows[0]).toHaveAttribute('data-row-size', 'two-line')
    expect(rows[1]).toHaveAttribute('data-row-size', 'one-line')
  })

  it('marks the selected row with aria-current and a right-aligned value', () => {
    render(
      <ListGroup label="Course weeks">
        <ListRow title="Week 1" value="Mastered" selected onClick={() => {}} />
        <ListRow title="Week 2" value="Locked" onClick={() => {}} />
      </ListGroup>,
    )

    const selected = screen.getByRole('button', { name: /Week 1/ })
    expect(selected).toHaveAttribute('aria-current', 'page')
    expect(screen.getByText('Mastered')).toHaveClass('list-row-value', 'num')
    expect(screen.getByRole('button', { name: /Week 2/ })).not.toHaveAttribute('aria-current')
  })

  it('keeps the header and footer outside the grouped container', () => {
    render(
      <ListGroup header="Stage 1" footer="Four weeks">
        <ListRow title="Week 1" onClick={() => {}} />
      </ListGroup>,
    )

    expect(screen.getByText('Stage 1').closest('.list-group')).toBeNull()
    expect(screen.getByText('Four weeks').closest('.list-group')).toBeNull()
    expect(screen.getByText('Stage 1')).toHaveClass('list-group-header')
  })

  it('renders a link row when given an href and calls onClick otherwise', () => {
    const calls: string[] = []
    render(
      <ListGroup>
        <ListRow title="Library" href="#/library" chevron />
        <ListRow title="Settings" onClick={() => calls.push('settings')} chevron />
      </ListGroup>,
    )

    expect(screen.getByRole('link', { name: /Library/ })).toHaveAttribute('href', '#/library')
    fireEvent.click(screen.getByRole('button', { name: /Settings/ }))
    expect(calls).toEqual(['settings'])
  })
})
