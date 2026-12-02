import { useState } from 'react'
import { beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import App from '../App'
import { AppShell } from '../components/layout/AppShell'
import { Sheet } from '../components/ui/Sheet'
import { createSeedData } from '../data/seedData'
import { useAppStore } from '../store/AppStore'
import { ReviewView } from './review/ReviewView'
import { SessionComposer } from './today/SessionComposer'

beforeEach(() => {
  document.documentElement.dataset.textScale = '100'
})

describe('Learning Programme accessibility and state', () => {
  it('applies 125% text without taking the composer action out of document flow', async () => {
    const seed = createSeedData()
    useAppStore.setState({
      ...seed,
      hydrated: true,
      prefs: { ...seed.prefs, textScale: 125 },
      journey: { ...seed.journey, onboardedAt: 1 },
    })
    render(<App />)

    await screen.findByRole('button', { name: /Open Build lesson/i })
    expect(document.documentElement.dataset.textScale).toBe('125')
    const action = screen.getByRole('button', { name: /Open Build lesson/i })
    expect(action.className).not.toMatch(/fixed|absolute|sticky/)
    expect(action.closest('section')).toHaveAttribute('data-programme', 'build')
  })

  it('keeps the phone and desktop destinations available', () => {
    render(<AppShell route={{ view: 'today' }}><div /></AppShell>)

    expect(screen.getByRole('banner')).toHaveAttribute('data-chrome', 'nav')

    const mobile = screen.getByRole('navigation', { name: 'Mobile views' })
    expect(mobile).toHaveAttribute('data-chrome', 'tabbar')
    expect(within(mobile).getAllByRole('link')).toHaveLength(4)
    expect(within(mobile).getByRole('link', { name: 'Today' })).toBeInTheDocument()
    expect(within(mobile).getByRole('link', { name: 'Course' })).toBeInTheDocument()
    expect(within(mobile).getByRole('link', { name: 'Review' })).toBeInTheDocument()
    expect(within(mobile).getByRole('link', { name: 'More' })).toHaveAttribute('href', '#/more')

    const desktop = screen.getByRole('navigation', { name: 'Views' })
    for (const label of ['Today', 'Course', 'Review', 'Library', 'Progress']) {
      expect(within(desktop).getByRole('link', { name: label })).toBeInTheDocument()
    }
    expect(within(desktop).getByRole('link', { name: 'Today' })).toHaveAttribute('aria-current', 'page')
  })

  it('supports keyboard selection in Review and announces a changed recommendation', () => {
    const { unmount } = render(<ReviewView initial="concepts" />)
    const concepts = screen.getByRole('button', { name: 'Concepts' })
    concepts.focus()
    fireEvent.keyDown(concepts, { key: 'ArrowRight' })
    expect(screen.getByRole('button', { name: /Practice/ })).toHaveFocus()
    expect(screen.getByRole('heading', { name: 'Practice' })).toBeInTheDocument()
    unmount()

    render(<SessionComposer online={false} />)
    const announcement = screen.getByRole('status')
    expect(announcement).toHaveAttribute('aria-live', 'polite')
    fireEvent.click(screen.getByRole('radio', { name: '20 minutes' }))
    expect(screen.getByText(/longer than the time you chose/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /^Explore/ }))
    expect(screen.getByText(/Offline: local lessons, concepts and reviews/)).toBeInTheDocument()
    expect(screen.queryByText(/Opens externally/)).not.toBeInTheDocument()
  })

  it('returns focus to the trigger after closing a sheet with Escape', async () => {
    function Harness() {
      const [open, setOpen] = useState(false)
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>Open test sheet</button>
          {open ? <Sheet title="Test sheet" onClose={() => setOpen(false)}>Content</Sheet> : null}
        </>
      )
    }
    render(<Harness />)
    const trigger = screen.getByRole('button', { name: 'Open test sheet' })
    trigger.focus()
    fireEvent.click(trigger)
    const dialog = await screen.findByRole('dialog', { name: 'Test sheet' })
    expect(dialog).toHaveAttribute('data-sheet', 'presentation')
    expect(dialog).toHaveAttribute('aria-modal', 'true')

    const scrim = document.querySelector('[data-scrim]')
    expect(scrim).not.toBeNull()
    expect(scrim?.getAttribute('style') ?? '').not.toMatch(/blur/i)
    expect(scrim?.className ?? '').not.toMatch(/blur/i)
    expect(document.querySelector('.sheet-grabber')).toHaveAttribute('aria-hidden')

    fireEvent.keyDown(document, { key: 'Escape' })
    await waitFor(() => expect(trigger).toHaveFocus())
  })
})
