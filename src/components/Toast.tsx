import { useEffect } from 'react'

export interface Notice {
  message: string
  action?: { label: string; run: () => void }
}

const SHOW_FOR_MS = 8000

export default function Toast({ notice, onDismiss }: { notice: Notice; onDismiss: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onDismiss, SHOW_FOR_MS)
    return () => clearTimeout(timer)
  }, [notice, onDismiss])

  return (
    <div className="toast" role="status">
      <p>{notice.message}</p>
      {notice.action && (
        <button
          type="button"
          onClick={() => {
            notice.action?.run()
            onDismiss()
          }}
        >
          {notice.action.label}
        </button>
      )}
      <button type="button" className="text-button" aria-label="Dismiss" onClick={onDismiss}>
        Close
      </button>
    </div>
  )
}
