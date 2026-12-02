import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MoreView } from './MoreView'
import { createSeedData } from '../../data/seedData'
import { useAppStore } from '../../store/AppStore'
import { useUiStore } from '../../store/uiStore'

function seedWithSecondTrack() {
  const seed = createSeedData()
  const first = seed.subjects[0]!
  const second = { ...first, id: 'test-second-track', name: 'Second track', shortName: 'Second' }
  useAppStore.setState({ ...seed, subjects: [first, second], hydrated: true })
  return { second }
}

describe('More screen', () => {
  it('lists the quieter destinations as grouped rows', () => {
    render(<MoreView />)
    expect(screen.getByRole('heading', { name: 'More' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Library/ })).toHaveAttribute('href', '#/library')
    expect(screen.getByRole('link', { name: /Progress/ })).toHaveAttribute('href', '#/progress')
    expect(screen.getByRole('link', { name: /Help/ })).toHaveAttribute('href', '#/help')
    expect(screen.getByRole('link', { name: /Setup/ })).toHaveAttribute('href', '#/start')
  })

  it('opens the settings and trash sheets the app already owns', () => {
    render(<MoreView />)
    fireEvent.click(screen.getByRole('button', { name: /Settings/ }))
    expect(useUiStore.getState().settingsOpen).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: /Recently deleted/ }))
    expect(useUiStore.getState().trashOpen).toBe(true)
  })

  it('switches the learning track in place', () => {
    const { second } = seedWithSecondTrack()
    render(<MoreView />)

    fireEvent.click(screen.getByRole('button', { name: new RegExp(second.name) }))
    expect(useAppStore.getState().activeSubjectId).toBe(second.id)
  })

  it('keeps sync and save status visible, and history honest', () => {
    render(<MoreView />)
    expect(screen.getByText('Saved on this device')).toBeInTheDocument()
    expect(screen.getByText('Cloud sync')).toBeInTheDocument()
    expect(screen.getByText('Off')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Redo' })).toBeDisabled()
  })
})
