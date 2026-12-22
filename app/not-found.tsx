import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="text-center py-24">
      <div className="text-5xl mb-4">🕹️</div>
      <h1 className="text-2xl font-semibold text-gray-900 mb-2">Page not found</h1>
      <p className="text-gray-500 text-sm mb-6">This level doesn't exist. Head back to the lobby.</p>
      <Link href="/" className="btn btn-primary">
        Back to games
      </Link>
    </div>
  )
}
