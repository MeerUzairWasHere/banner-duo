'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { createStore, useStore } from 'zustand'
import { z } from 'zod'
import { type Draft, draftSchema, initialDraft, gallery } from './catalog'
import { defaultElement } from './elements'

const key = 'bannerduo.v1'
export const savedData = z.object({
  draft: z.preprocess((value) => {
    // Existing v1 drafts store only the original arrow switch.
    if (value && typeof value === 'object' && 'arrow' in value && typeof value.arrow === 'boolean') {
      return { ...defaultElement, ...value, showElement: value.arrow }
    }
    return value
  }, draftSchema),
  favorites: z.array(z.string()),
})
type Studio = {
  draft: Draft
  past: Draft[]
  future: Draft[]
  favorites: string[]
  ready: boolean
  local: boolean
  profile: { name: string; role: string; photo: string }
  edit: (diff: Partial<Draft>, group?: string) => void
  undo: () => void
  redo: () => void
  favorite: (id: string) => void
  personalize: (profile: Studio['profile']) => void
  clear: () => void
}
export const defaultProfile = { name: 'Alex Morgan', role: 'Product Designer', photo: '' }

export function createStudio() {
  let last = '',
    time = 0
  return createStore<Studio>((set, get) => ({
    draft: initialDraft(),
    past: [],
    future: [],
    favorites: [],
    ready: false,
    local: true,
    profile: defaultProfile,
    edit(diff, group) {
      const { draft, past } = get()
      if (Object.entries(diff).every(([k, v]) => draft[k as keyof Draft] === v)) return
      const merge = group && group === last && Date.now() - time < 650
      last = group || ''
      time = Date.now()
      set({ draft: { ...draft, ...diff }, past: merge ? past : [...past.slice(-59), draft], future: [] })
    },
    undo() {
      const { past, draft, future } = get()
      last = ''
      if (past.length)
        set({ draft: past[past.length - 1], past: past.slice(0, -1), future: [draft, ...future] })
    },
    redo() {
      const { past, draft, future } = get()
      last = ''
      if (future.length) set({ draft: future[0], past: [...past, draft], future: future.slice(1) })
    },
    favorite(id) {
      const { favorites } = get()
      set({ favorites: favorites.includes(id) ? favorites.filter((f) => f !== id) : [...favorites, id] })
    },
    personalize: (profile) => set({ profile }),
    clear() {
      last = ''
      set({ draft: initialDraft(), past: [], future: [], profile: defaultProfile })
    },
  }))
}
type Store = ReturnType<typeof createStudio>
const Context = createContext<Store | null>(null)
export function StudioProvider({ children }: { children: ReactNode }) {
  const [store] = useState(createStudio)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key)
      if (raw) {
        const result = savedData.safeParse(JSON.parse(raw))
        if (result.success)
          store.setState({
            draft: result.data.draft,
            favorites: result.data.favorites.filter((id) => gallery.some((g) => g.id === id)),
          })
      }
    } catch {
      store.setState({ local: false })
    }
    store.setState({ ready: true })
    return store.subscribe(({ draft, favorites }, prev) => {
      if (prev.draft === draft && prev.favorites === favorites) return
      try {
        if (!favorites.length && JSON.stringify(draft) === JSON.stringify(initialDraft()))
          localStorage.removeItem(key)
        else localStorage.setItem(key, JSON.stringify({ draft, favorites }))
        if (!prev.local) store.setState({ local: true })
      } catch {
        if (prev.local) store.setState({ local: false })
      }
    })
  }, [store])
  return <Context.Provider value={store}>{children}</Context.Provider>
}
export function useStudio() {
  const store = useContext(Context)
  if (!store) throw Error('Studio provider missing')
  return useStore(store)
}
