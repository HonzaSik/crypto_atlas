import { useSyncExternalStore } from 'react'

export interface Toast { id: number; msg: string }
let toasts: Toast[] = []
let seq = 0
const subs = new Set<() => void>()
const emit = () => subs.forEach((s) => s())

/** Show a short, non-blocking confirmation. Disappears after `ms`. */
export function toast(msg: string, ms = 2600) {
  const id = ++seq
  toasts = [...toasts.slice(-2), { id, msg }]
  emit()
  setTimeout(() => { toasts = toasts.filter((t) => t.id !== id); emit() }, ms)
}
export const useToasts = () => useSyncExternalStore((cb) => (subs.add(cb), () => subs.delete(cb)), () => toasts)
