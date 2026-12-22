'use client'

export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="text-center py-24">
      <div className="text-5xl mb-4">⚠️</div>
      <h1 className="text-xl font-semibold text-gray-900 mb-2">Something went wrong</h1>
      <p className="text-gray-400 text-sm mb-6">{error.message}</p>
      <button onClick={reset} className="btn btn-primary">Try again</button>
    </div>
  )
}
