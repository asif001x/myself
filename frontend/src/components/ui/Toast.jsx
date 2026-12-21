import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { CheckCircle2, TriangleAlert } from 'lucide-react'
const Context = createContext(null)
export const useToast = () => useContext(Context)

export function ToastProvider({ children }) {
  const [info, setInfo] = useState(null)
  const toast = useCallback((text, type) => setInfo({ text, type }), [])
  useEffect(() => {
    if (!info) return
    const timer = setTimeout(() => setInfo(null), 4000)
    return () => clearTimeout(timer)
  }, [info])
  const Icon = info?.type === 'error' ? TriangleAlert : CheckCircle2
  return (
    <Context.Provider value={toast}>
      {children}
      <div role="status" aria-live="polite" className="toast-region">
        {info && (
          <div className="toast">
            <Icon size={18} />
            {info.text}
          </div>
        )}
      </div>
    </Context.Provider>
  )
}
