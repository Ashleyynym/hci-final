import { useEffect, useState } from 'react'
import { Icon } from '../icons'
import { navigate, withReturnTo } from '../router'
import { useStore } from '../store'
import { Empty } from '../ui'

export default function PublishSuccess({ postId, returnTo }: { postId: string; returnTo?: string }) {
  const { state } = useStore()
  const [seconds, setSeconds] = useState(3)
  const post = state.posts.find(p => p.id === postId)
  const browseDestination = post?.kind === 'request' ? '/requests' : '/listings'
  const offerDestination = returnTo && returnTo.includes('/pick/')
    ? `${returnTo}${returnTo.includes('?') ? '&' : '?'}select=${encodeURIComponent(postId)}`
    : returnTo
  const destination = offerDestination || browseDestination

  useEffect(() => {
    const interval = window.setInterval(() => {
      setSeconds(value => Math.max(0, value - 1))
    }, 1000)
    const timeout = window.setTimeout(() => navigate(destination, { replace: true }), 3000)

    return () => {
      window.clearInterval(interval)
      window.clearTimeout(timeout)
    }
  }, [destination])

  if (!post) {
    return <Empty icon="alert" title="Post not found" note="It may have been removed." />
  }

  const noun = post.kind === 'request' ? 'Request' : 'Listing'
  const destinationLabel = offerDestination ? 'your offer' : post.kind === 'request' ? 'requests' : 'listings'

  return (
    <div className="publish-success center-screen">
      <div className="check-hero" aria-hidden><Icon name="check" /></div>
      <h1>{noun} published</h1>
      <p className="muted">Your post is live and ready for campus swaps.</p>
      <div className="stack publish-actions">
        {offerDestination ? (
          <>
            <button className="btn primary block" onClick={() => navigate(destination, { replace: true })}>
              Continue offer
            </button>
            <button className="btn block" onClick={() => navigate(withReturnTo(`/p/${post.id}`, destination), { replace: true })}>
              View post
            </button>
          </>
        ) : (
          <>
            <button className="btn primary block" onClick={() => navigate(withReturnTo(`/p/${post.id}`, browseDestination), { replace: true })}>
              View post
            </button>
            <button className="btn block" onClick={() => navigate(destination, { replace: true })}>
              Back to {destinationLabel}
            </button>
          </>
        )}
      </div>
      <div className="tiny muted publish-countdown" aria-live="polite">
        Returning to {destinationLabel} in {seconds}s
      </div>
    </div>
  )
}
