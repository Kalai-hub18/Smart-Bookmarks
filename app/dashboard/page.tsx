'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabaseClient'
import { User } from '@supabase/supabase-js'
import { useRouter } from 'next/navigation'

interface Bookmark {
  id: string
  title: string
  url: string
}

export default function Dashboard() {
  const [user, setUser] = useState<User | null>(null)
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([])
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [adding, setAdding] = useState(false)
  const router = useRouter()

  useEffect(() => {
    const getUser = async () => {
      const { data } = await supabase.auth.getUser()
      if (!data.user) {
        router.push('/')
        return
      }
      setUser(data.user)
    }

    getUser()
    fetchBookmarks()

    const channel = supabase
      .channel('realtime-bookmarks')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'bookmarks',
        },
        () => {
          fetchBookmarks()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [router])

  const fetchBookmarks = async () => {
    const { data } = await supabase
      .from('bookmarks')
      .select('*')
      .order('created_at', { ascending: false })

    if (data) setBookmarks(data)
  }

  const addBookmark = async () => {
    if (!user || !title.trim() || !url.trim()) return

    setAdding(true)
    let formattedUrl = url
    if (!formattedUrl.startsWith('http')) {
      formattedUrl = `https://${formattedUrl}`
    }

    await supabase.from('bookmarks').insert({
      title,
      url: formattedUrl,
      user_id: user.id,
    })

    setTitle('')
    setUrl('')
    setAdding(false)
    fetchBookmarks()
  }

  const deleteBookmark = async (id: string) => {
    await supabase.from('bookmarks').delete().eq('id', id)
    fetchBookmarks()
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/')
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') addBookmark()
  }

  const getDomain = (urlStr: string) => {
    try {
      return new URL(urlStr).hostname.replace('www.', '')
    } catch {
      return urlStr
    }
  }

  return (
    <div className="min-h-screen bg-background">
      {/* ── Header ─────────────────────────────── */}
      <header className="sticky top-0 z-30 border-b border-border bg-white/80 backdrop-blur-lg">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent shadow-sm">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4.5 w-4.5 text-white"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.5}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
              </svg>
            </div>
            <span className="text-lg font-bold tracking-tight text-foreground">
              Smart Bookmarks
            </span>
          </div>

          {/* User info + Logout */}
          <div className="flex items-center gap-4">
            <span className="hidden text-sm text-text-secondary sm:inline">
              {user?.email}
            </span>
            <button
              onClick={handleLogout}
              className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-text-secondary transition-all duration-200 hover:border-danger/30 hover:bg-red-50 hover:text-danger cursor-pointer"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* ── Main Content ───────────────────────── */}
      <main className="mx-auto max-w-5xl px-6 py-10">
        {/* Add Bookmark Card */}
        <div className="glass-card mb-10 p-6 animate-fade-in">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-text-muted">
            Add a Bookmark
          </h2>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              placeholder="Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={handleKeyDown}
              className="flex-1 rounded-xl border border-border bg-white px-4 py-3 text-sm text-foreground placeholder:text-text-muted transition-all duration-200"
            />
            <input
              placeholder="https://example.com"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={handleKeyDown}
              className="flex-1 rounded-xl border border-border bg-white px-4 py-3 text-sm text-foreground placeholder:text-text-muted transition-all duration-200"
            />
            <button
              onClick={addBookmark}
              disabled={adding || !title.trim() || !url.trim()}
              className="btn-primary flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              {adding ? 'Adding...' : 'Add'}
            </button>
          </div>
        </div>

        {/* Bookmarks Header */}
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-text-muted">
            Your Bookmarks
          </h2>
          <span className="rounded-full bg-primary-light px-3 py-1 text-xs font-semibold text-primary">
            {bookmarks.length} {bookmarks.length === 1 ? 'link' : 'links'}
          </span>
        </div>

        {/* Bookmarks List */}
        {bookmarks.length === 0 ? (
          /* Empty State */
          <div className="flex flex-col items-center justify-center py-20 text-center animate-fade-in">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-light">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
              </svg>
            </div>
            <h3 className="mb-1 text-lg font-semibold text-foreground">No bookmarks yet</h3>
            <p className="text-sm text-text-secondary">
              Add your first bookmark above to get started!
            </p>
          </div>
        ) : (
          <div className="grid gap-3">
            {bookmarks.map((b, idx) => (
              <div
                key={b.id}
                className={`group flex items-center justify-between rounded-2xl border border-border bg-white p-4 shadow-sm transition-all duration-200 hover:border-primary/20 hover:shadow-md hover:-translate-y-0.5 animate-slide-up stagger-${Math.min(idx + 1, 5)}`}
              >
                {/* Bookmark Info */}
                <a
                  href={b.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-w-0 flex-1 items-center gap-4"
                >
                  {/* Favicon */}
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-light transition-colors duration-200 group-hover:bg-gradient-to-br group-hover:from-primary group-hover:to-accent">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-primary transition-colors duration-200 group-hover:text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                    </svg>
                  </div>

                  {/* Text */}
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-foreground group-hover:text-primary transition-colors duration-200">
                      {b.title}
                    </h3>
                    <p className="truncate text-xs text-text-muted mt-0.5">
                      {getDomain(b.url)}
                    </p>
                  </div>
                </a>

                {/* Actions */}
                <div className="ml-4 flex items-center gap-2">
                  {/* External link icon */}
                  <a
                    href={b.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg p-2 text-text-muted opacity-0 transition-all duration-200 hover:bg-primary-light hover:text-primary group-hover:opacity-100"
                    title="Open link"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                  </a>

                  {/* Delete button */}
                  <button
                    onClick={() => deleteBookmark(b.id)}
                    className="rounded-lg p-2 text-text-muted opacity-0 transition-all duration-200 hover:bg-red-50 hover:text-danger group-hover:opacity-100 cursor-pointer"
                    title="Delete bookmark"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
