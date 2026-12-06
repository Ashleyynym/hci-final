import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { L, uid } from './logic'
import { migrateDemoCoherence, migrateDemoConversationExamples, migrateDemoTradeOptions, SCHEMA_VERSION, seedState, students as seedStudents } from './seed'
import type { AppState, ID, Post, Student, TradeItem, UserData } from './types'

export { uid, nowISO, rating, isSaved, otherParty, unreadCount, ensureUserData, blockedBetween } from './logic'

const KEY = 'campus-swap:v1'

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as AppState
      if (parsed && parsed.version === SCHEMA_VERSION) return parsed
      if (parsed && (parsed.version === 11 || parsed.version === 12 || parsed.version === 13 || parsed.version === 14 || parsed.version === 15 || parsed.version === 16 || parsed.version === 17 || parsed.version === 18 || parsed.version === 19 || parsed.version === 20 || parsed.version === 21 || parsed.version === 22)) {
        const previousVersion = parsed.version
        parsed.version = SCHEMA_VERSION
        parsed.students.forEach(student => {
          const legacyStudent = student as Student & { homeArea?: string; campus?: string }
          const demoStudent = seedStudents.find(seed => seed.id === student.id)
          delete legacyStudent.homeArea
          delete legacyStudent.campus
          if (typeof student.verified !== 'boolean') student.verified = false
          student.classYear ||= demoStudent?.classYear || ''
          student.major ||= demoStudent?.major || ''
          student.bio ||= demoStudent?.bio || ''
        })
        Object.values(parsed.userData || {}).forEach(data => {
          delete (data as UserData & { wishlists?: unknown }).wishlists
        })
        parsed.posts.forEach(p => {
          delete (p as Post & { pickupArea?: string }).pickupArea
          if (p.kind === 'listing' && p.type === 'good') p.frequency = 'one-time'
        })
        migrateDemoTradeOptions(parsed.posts)
        migrateDemoConversationExamples(parsed.conversations)
        if (previousVersion === 11) {
          parsed.conversations.forEach(c => {
            if (c.trade.status === 'completed' || c.trade.proposal) return
            const outcome = [...c.messages].reverse().find(m =>
              m.senderId === 'system' &&
              (m.text.includes(' declined the trade.') || m.text.includes(' cancelled the trade offer.')))
            if (outcome?.text.includes('declined the trade.')) c.trade.archiveReason = 'declined'
            if (outcome?.text.includes('cancelled the trade offer.')) c.trade.archiveReason = 'cancelled'
          })
        }
        L.removeRequestFavorites(parsed)
        migrateDemoCoherence(parsed)
        return parsed
      }
    }
  } catch {
    /* fall through to the seed */
  }
  return seedState()
}

type Ctx = {
  state: AppState
  update: (fn: (draft: AppState) => void) => void
  reset: () => void
  me: Student
}

const StoreContext = createContext<Ctx | null>(null)

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(load)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      /* storage full - keep going with in-memory state */
    }
  }, [state])

  const update = useCallback((fn: (draft: AppState) => void) => {
    setState(prev => {
      const next: AppState = JSON.parse(JSON.stringify(prev))
      fn(next)
      return next
    })
  }, [])

  const reset = useCallback(() => {
    localStorage.removeItem(KEY)
    setState(seedState())
  }, [])

  const me = state.students.find(s => s.id === state.currentUserId) || state.students[0]
  const value = useMemo(() => ({ state, update, reset, me }), [state, update, reset, me])
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore used outside of StoreProvider')
  return ctx
}

export function useMyData(): UserData {
  const { state } = useStore()
  return state.userData[state.currentUserId] || { saved: [], groups: [] }
}

export function useStudent(id: ID | undefined): Student | undefined {
  const { state } = useStore()
  return state.students.find(s => s.id === id)
}

export function usePost(id: ID | undefined): Post | undefined {
  const { state } = useStore()
  return state.posts.find(p => p.id === id)
}

/** Thin bindings over the pure logic in logic.ts. */
export function useActions() {
  const { update, state } = useStore()

  return useMemo(() => ({
    switchUser: (id: ID) => update(d => L.switchUser(d, id)),
    saveProfile: (patch: Partial<Student>) => update(d => L.saveProfile(d, patch)),
    reportConversation: (conversationId: ID, reason: 'spam' | 'harassment' | 'inappropriate' | 'other') => update(d =>
      L.reportConversation(d, { id: uid('report'), conversationId, reporterId: d.currentUserId, reason, createdAt: new Date().toISOString() })),

    createPost(
      post: Omit<Post, 'id' | 'ownerId' | 'createdAt'>,
      autoRequests: Omit<Post, 'id' | 'ownerId' | 'createdAt'>[] = [],
      autoListings: Omit<Post, 'id' | 'ownerId' | 'createdAt'>[] = [],
    ): ID {
      const id = uid(post.kind === 'request' ? 'r' : 'p')
      const generated = autoRequests.map(request => ({ id: uid('r'), post: request }))
      const generatedListings = autoListings.map(listing => ({ id: uid('p'), post: listing }))
      update(d => L.createPost(d, post, id, generated, generatedListings))
      return id
    },
    updatePost: (
      id: ID,
      patch: Partial<Post>,
      autoRequests: Omit<Post, 'id' | 'ownerId' | 'createdAt'>[] = [],
      autoListings: Omit<Post, 'id' | 'ownerId' | 'createdAt'>[] = [],
    ) => {
      const generated = autoRequests.map(request => ({ id: uid('r'), post: request }))
      const generatedListings = autoListings.map(listing => ({ id: uid('p'), post: listing }))
      update(d => L.updatePost(d, id, patch, generated, generatedListings))
    },
    endListing: (id: ID) => update(d => L.setStatus(d, id, 'ended')),
    relist: (id: ID) => update(d => L.setStatus(d, id, 'live', true)),
    closeRequest: (id: ID) => update(d => L.setStatus(d, id, 'closed')),
    reopenRequest: (id: ID) => update(d => L.setStatus(d, id, 'open')),
    deletePost: (id: ID) => update(d => L.deletePost(d, id)),

    toggleSave: (postId: ID, groupId: ID | null = null) => update(d => L.toggleSave(d, postId, groupId)),
    moveSaved: (postId: ID, groupId: ID | null) => update(d => L.moveSaved(d, postId, groupId)),
    removeSaved: (postId: ID) => update(d => L.removeSaved(d, postId)),
    addGroup(name: string): ID {
      const id = uid('g')
      update(d => L.addGroup(d, id, name))
      return id
    },
    markNoticesSeen: () => update(d => L.markNoticesSeen(d)),
    blockUser: (id: ID) => update(d => L.blockUser(d, id)),
    unblockUser: (id: ID) => update(d => L.unblockUser(d, id)),
    renameGroup: (id: ID, name: string) => update(d => L.renameGroup(d, id, name)),
    deleteGroup: (id: ID) => update(d => L.deleteGroup(d, id)),

    /** Returns the conversation id straight away so the caller can navigate. */
    openConversation(postId: ID, withUser: ID): ID {
      const existing = state.conversations.find(
        c => c.postId === postId && c.participants.includes(state.currentUserId) && c.participants.includes(withUser))
      if (existing) return existing.id
      const newId = uid('c')
      update(d => L.openConversation(d, postId, withUser, newId))
      return newId
    },
    sendMessage: (convId: ID, text: string) => update(d => L.sendMessage(d, convId, uid('m'), text)),
    markRead: (convId: ID) => update(d => L.markRead(d, convId)),

    setTradeItems: (convId: ID, userId: ID, items: TradeItem[]) => update(d => L.setTradeItems(d, convId, userId, items)),
    sendProposal: (convId: ID) => update(d => L.sendProposal(d, convId, uid('pr'), uid('m'))),
    respondProposal: (convId: ID, accept: boolean) => update(d => L.respondProposal(d, convId, accept, uid('m'))),
    withdrawProposal: (convId: ID) => update(d => L.withdrawProposal(d, convId, uid('m'))),
    proposeMeetup: (convId: ID, location: string, date: string, time: string) =>
      update(d => L.proposeMeetup(d, convId, location, date, time, uid('m'))),
    confirmMeetup: (convId: ID) => update(d => L.confirmMeetup(d, convId, uid('m'))),
    clearMeetup: (convId: ID) => update(d => L.clearMeetup(d, convId)),
    markComplete: (convId: ID) => update(d => L.markComplete(d, convId, uid('m'), uid('m'))),
    rateTrade: (convId: ID, stars: number, text: string) => update(d => L.rateTrade(d, convId, stars, text)),
  }), [update, state])
}
