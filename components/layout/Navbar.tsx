'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'

const links = [
  { href: '/', label: 'Games' },
  { href: '/notifications', label: 'Notifications' },
  { href: '/settings', label: 'Settings' },
]

export function Navbar() {
  const path = usePathname()
  const { user, loading, signOut } = useAuth()

  return (
    <nav className="border-b border-gray-200 bg-white sticky top-0 z-10">
      <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-semibold text-gray-900">
          <span className="text-xl">🎮</span>
          <span>FreeGameAlert</span>
        </Link>
        <div className="flex items-center gap-1">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                path === link.href
                  ? 'bg-gray-100 text-gray-900'
                  : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              {link.label}
            </Link>
          ))}
          {!loading && (
            user ? (
              <button
                onClick={signOut}
                className="ml-2 px-3 py-1.5 rounded-lg text-sm text-gray-500 hover:text-gray-900 hover:bg-gray-50 transition-colors"
              >
                Sign out
              </button>
            ) : (
              <Link href="/login" className="ml-2 btn btn-primary text-sm py-1.5 px-3">
                Sign in
              </Link>
            )
          )}
        </div>
      </div>
    </nav>
  )
}
