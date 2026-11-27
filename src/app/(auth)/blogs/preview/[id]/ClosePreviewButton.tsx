'use client'

export function ClosePreviewButton() {
  return (
    <button
      className="rounded bg-white/10 px-3 py-1 font-semibold hover:bg-white/20"
      onClick={() => {
        if (window.parent !== window) {
          window.parent.postMessage('attica:close-blog-preview', window.location.origin)
        } else {
          window.close()
        }
      }}
      type="button"
    >
      Close
    </button>
  )
}
