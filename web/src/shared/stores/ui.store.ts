import { create } from 'zustand'

interface UiState {
  sidebarOpen: boolean
  openSidebar: () => void
  closeSidebar: () => void
  toggleSidebar: () => void
  newReadingOpen: boolean
  openNewReading: () => void
  closeNewReading: () => void
}

export const useUiStore = create<UiState>()((set) => ({
  sidebarOpen: false,
  openSidebar: () => set({ sidebarOpen: true }),
  closeSidebar: () => set({ sidebarOpen: false }),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  newReadingOpen: false,
  openNewReading: () => set({ newReadingOpen: true }),
  closeNewReading: () => set({ newReadingOpen: false }),
}))
