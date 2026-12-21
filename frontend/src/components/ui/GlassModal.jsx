import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

export default function GlassModal({ title, onClose, className = '', headerAction, children }) {
  const ref = useRef(null)
  const label = useId()
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return createPortal(
    <dialog
      ref={ref}
      className={'glass-modal ' + className}
      aria-labelledby={label}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target !== ref.current) return
        const box = ref.current.getBoundingClientRect()
        if (
          e.clientY < box.top ||
          e.clientY > box.bottom ||
          e.clientX < box.left ||
          e.clientX > box.right
        )
          onClose()
      }}
    >
      <div className="modal-head">
        <h2 id={label}>{title}</h2>
        <div className="modal-tools">
          {headerAction}
          <button type="button" aria-label="Close dialog" className="square-btn" onClick={onClose}>
            <X size={19} />
          </button>
        </div>
      </div>
      <div className="modal-content">{children}</div>
    </dialog>,
    document.body,
  )
}
