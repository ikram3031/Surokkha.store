import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

// Manages transient dashboard UI state, mobile navigation drawers, and session-scoped drafts
export const useDashboardStore = create(
  persist(
    (set) => ({
      isSidebarOpen: true,
      toggleSidebar: () => set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),
      setSidebarOpen: (isOpen) => set({ isSidebarOpen: isOpen }),
      isSecondarySidebarOpen: true,
      toggleSecondarySidebar: () => set((state) => ({ isSecondarySidebarOpen: !state.isSecondarySidebarOpen })),
      setSecondarySidebarOpen: (isOpen) => set({ isSecondarySidebarOpen: isOpen }),
      isAddSiteModalOpen: false,
      setAddSiteModalOpen: (isOpen) => set({ isAddSiteModalOpen: isOpen }),
      isPaletteOpen: false,
      setPaletteOpen: (val) =>
        set((state) => ({
          isPaletteOpen: typeof val === 'function' ? val(state.isPaletteOpen) : val,
        })),
      isRightDrawerOpen: false,
      setRightDrawerOpen: (val) =>
        set((state) => ({
          isRightDrawerOpen: typeof val === 'function' ? val(state.isRightDrawerOpen) : val,
        })),
      mobileActionBarCount: 0,
      incrementMobileActionBar: () =>
        set((state) => ({ mobileActionBarCount: state.mobileActionBarCount + 1 })),
      decrementMobileActionBar: () =>
        set((state) => ({ mobileActionBarCount: Math.max(0, state.mobileActionBarCount - 1) })),
      searchQuery: '',
      setSearchQuery: (query) => set({ searchQuery: query }),
      duplicateDraft: null,
      setDuplicateDraft: (data) => set({ duplicateDraft: data }),
      clearDuplicateDraft: () => set({ duplicateDraft: null }),
    }),
    {
      name: 'dashboard-session-store',
      storage: createJSONStorage(() => sessionStorage),
      partialize: (state) => ({ duplicateDraft: state.duplicateDraft }),
    }
  )
);
