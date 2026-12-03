import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import App from './App'
import { useAppStore } from './store/AppStore'

describe('application smoke tests', () => {
  it('walks the three-step setup, then shows the self-paced Today', async () => {
    render(<App />)
    expect(await screen.findByRole('heading', { name: 'Your first week is ready' })).toBeInTheDocument()
    expect(screen.queryByText(/168 days/i)).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(screen.getByRole('heading', { name: 'How long is one sitting?' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('radio', { name: '45 minutes' }))
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(screen.getByRole('heading', { name: /let the AI helper write weeks/i })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Open Today' }))

    expect(await screen.findByRole('heading', { name: /Week 1:/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Open Build lesson/i })).toBeInTheDocument()
    expect(screen.getAllByRole('region', { name: 'Up next' })).toHaveLength(1)
    expect(screen.getAllByRole('link', { name: 'Today' }).length).toBeGreaterThan(0)
    expect(screen.queryByText(/of 168/i)).not.toBeInTheDocument()
  })

  it('keeps setup skippable so it never blocks Today', async () => {
    render(<App />)
    expect(await screen.findByRole('heading', { name: 'Your first week is ready' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Skip for now' }))
    expect(await screen.findByRole('button', { name: /Open Build lesson/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /Week 1:/ })).toBeInTheDocument()
  })

  it('opens settings, switches theme, and closes accessibly', async () => {
    render(<App />)
    const buttons = screen.getAllByRole('button', { name: 'Open settings' })
    fireEvent.click(buttons[0]!)
    const dialog = await screen.findByRole('dialog', { name: 'Settings' })
    expect(within(dialog).getByText('Appearance')).toBeInTheDocument()
    expect(within(dialog).getByRole('heading', { name: 'Install app' })).toBeInTheDocument()
    expect(within(dialog).getByText(/Android Chrome/)).toBeInTheDocument()

    fireEvent.click(within(dialog).getByRole('button', { name: /Light/ }))
    expect(localStorage.getItem('skillmastery:theme')).toBe('light')
    expect(within(dialog).getByRole('button', { name: /Light/ })).toHaveAttribute('aria-pressed', 'true')

    const marks = within(dialog).getByRole('switch', { name: 'Show the game layer' })
    expect(marks).toHaveAttribute('aria-checked', 'false')
    fireEvent.click(marks)
    expect(useAppStore.getState().journey.gameLayer).toBe(true)

    fireEvent.click(within(dialog).getByRole('button', { name: /Open recently deleted/ }))
    const trash = await screen.findByRole('dialog', { name: 'Recently deleted' })
    expect(within(trash).getByText('Nothing in the trash')).toBeInTheDocument()

    fireEvent.click(within(dialog).getByRole('button', { name: 'Close panel' }))
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Settings' })).not.toBeInTheDocument())
  })

  it('opens the command palette, searches, and closes with Escape', async () => {
    render(<App />)
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
    const palette = await screen.findByRole('dialog', { name: 'Command palette' })
    expect(palette.className).not.toMatch(/blur/)
    expect(palette.getAttribute('style') ?? '').not.toMatch(/blur/i)
    const input = within(palette).getByLabelText('Search everything')
    fireEvent.change(input, { target: { value: 'null safety' } })
    await waitFor(() => expect(within(palette).getAllByRole('option').length).toBeGreaterThan(2))
    expect(within(palette).getAllByText(/null safety/i).length).toBeGreaterThan(0)

    fireEvent.keyDown(window, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Command palette' })).not.toBeInTheDocument())
  })

  it('finds the library when searching for an open-source pathway', async () => {
    render(<App />)
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
    const palette = await screen.findByRole('dialog', { name: 'Command palette' })
    fireEvent.change(within(palette).getByLabelText('Search everything'), { target: { value: 'open source' } })
    await waitFor(() =>
      expect(within(palette).getByRole('option', { name: /Library/ })).toBeInTheDocument(),
    )
  })

  it('navigates with the hash router', async () => {
    render(<App />)
    window.location.hash = '#/practice'
    fireEvent(window, new HashChangeEvent('hashchange'))
    expect(await screen.findByRole('heading', { name: 'Practice' })).toBeInTheDocument()
    expect(screen.getByText(/SRS queue/i)).toBeInTheDocument()
  })

  it('renders a week as seven day cards', async () => {
    render(<App />)
    window.location.hash = '#/plan/fl-w1'
    fireEvent(window, new HashChangeEvent('hashchange'))
    expect(await screen.findByRole('heading', { name: /money, types and null/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Seven lessons' })).toBeInTheDocument()
    expect(screen.getAllByText(/Lesson 1, Monday/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/Estimated range, no timer/i).length).toBe(7)
  })

  it('credits a completed task to week totals and undoes it from the keyboard', async () => {
    render(<App />)
    window.location.hash = '#/plan/fl-w1'
    fireEvent(window, new HashChangeEvent('hashchange'))
    await screen.findByRole('heading', { name: 'Seven lessons' })

    const totals = screen.getByRole('region', { name: 'Week totals' })
    expect(within(totals).getByText('0 min')).toBeInTheDocument()

    const firstTask = screen.getAllByRole('checkbox')[0]!
    expect(firstTask).toHaveAttribute('aria-checked', 'false')
    fireEvent.click(firstTask)
    expect(firstTask).toHaveAttribute('aria-checked', 'true')
    expect(within(totals).getByText('30–40 min')).toBeInTheDocument()

    fireEvent.keyDown(window, { key: 'z', ctrlKey: true })
    await waitFor(() =>
      expect(screen.getAllByRole('checkbox')[0]).toHaveAttribute('aria-checked', 'false'),
    )
    expect(within(totals).getByText('0 min')).toBeInTheDocument()
    expect(await screen.findByText(/Undid: Toggle task/)).toBeInTheDocument()
  })

  it('reaches Help from the overflow screen', async () => {
    render(<App />)
    fireEvent.click(screen.getAllByRole('button', { name: 'More options' })[0]!)
    expect(await screen.findByRole('heading', { name: 'More' })).toBeInTheDocument()

    const main = screen.getByRole('main')
    fireEvent.click(within(main).getByRole('link', { name: /Help/ }))
    expect(await screen.findByRole('heading', { name: 'Help' })).toBeInTheDocument()
    expect(screen.getByText('How do I know what to do today?')).toBeInTheDocument()
  })

  it('keeps every legacy hash on its redesigned screen', async () => {
    const state = useAppStore.getState()
    useAppStore.setState({ journey: { ...state.journey, onboardedAt: 1 } })
    render(<App />)

    const cases: [string, RegExp][] = [
      ['#/overview', /^Today$/],
      ['#/curriculum', /^Tracks$/],
      ['#/nodes', /^Review$/],
      ['#/recall', /^Review$/],
      ['#/vault', /^Library$/],
    ]
    for (const [hash, heading] of cases) {
      window.location.hash = hash
      fireEvent(window, new HashChangeEvent('hashchange'))
      expect(await screen.findByRole('heading', { name: heading })).toBeInTheDocument()
    }
  })
})
