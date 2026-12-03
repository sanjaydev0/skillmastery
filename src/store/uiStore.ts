import { create } from 'zustand'

export type ToastKind = 'success' | 'error' | 'info'

export interface ToastAction {
  label: string
  onClick: () => void
}

export interface ToastItem {
  id: string
  message: string
  kind: ToastKind
  duration: number
  action?: ToastAction
}

interface UiStore {
  paletteOpen: boolean
  settingsOpen: boolean
  subjectSheetOpen: boolean
  moreOpen: boolean
  trashOpen: boolean
  loopsOpen: boolean
  /** The loop to open when the practice panel appears. */
  loopsFocus: string | null
  /** The track whose actions sheet is open. */
  trackActionsFor: string | null
  toasts: ToastItem[]
  openPalette: () => void
  closePalette: () => void
  togglePalette: () => void
  openSettings: () => void
  closeSettings: () => void
  openTrash: () => void
  closeTrash: () => void
  openSubjectSheet: () => void
  closeSubjectSheet: () => void
  openMore: () => void
  closeMore: () => void
  openLoops: (focusId?: string) => void
  closeLoops: () => void
  openTrackActions: (trackId: string) => void
  closeTrackActions: () => void
  toast: (message: string, kind?: ToastKind, duration?: number, action?: ToastAction) => void
  dismissToast: (id: string) => void
}

let toastSeq = 0

export const useUiStore = create<UiStore>()((set, get) => ({
  paletteOpen: false,
  settingsOpen: false,
  subjectSheetOpen: false,
  moreOpen: false,
  trashOpen: false,
  loopsOpen: false,
  loopsFocus: null,
  trackActionsFor: null,
  toasts: [],
  openPalette: () => set({ paletteOpen: true }),
  closePalette: () => set({ paletteOpen: false }),
  togglePalette: () => set((state) => ({ paletteOpen: !state.paletteOpen })),
  openSettings: () => set({ settingsOpen: true }),
  closeSettings: () => set({ settingsOpen: false }),
  openTrash: () => set({ trashOpen: true }),
  closeTrash: () => set({ trashOpen: false }),
  openSubjectSheet: () => set({ subjectSheetOpen: true }),
  closeSubjectSheet: () => set({ subjectSheetOpen: false }),
  openMore: () => set({ moreOpen: true }),
  closeMore: () => set({ moreOpen: false }),
  openLoops: (focusId) => set({ loopsOpen: true, loopsFocus: focusId ?? null }),
  closeLoops: () => set({ loopsOpen: false, loopsFocus: null }),
  openTrackActions: (trackId) => set({ trackActionsFor: trackId }),
  closeTrackActions: () => set({ trackActionsFor: null }),
  toast: (message, kind = 'info', duration = 3800, action) => {
    const id = `toast-${++toastSeq}`
    set((state) => ({
      toasts: [...state.toasts.slice(-3), { id, message, kind, duration, action }],
    }))
    window.setTimeout(() => {
      if (get().toasts.some((entry) => entry.id === id)) {
        set((state) => ({ toasts: state.toasts.filter((entry) => entry.id !== id) }))
      }
    }, duration)
  },
  dismissToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((entry) => entry.id !== id) })),
}))
