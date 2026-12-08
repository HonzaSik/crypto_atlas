import { useSyncExternalStore } from 'react'

const el = () => document.documentElement
const subs = new Set<() => void>()
export const isDark = () => el().classList.contains('dark')

export function setTheme(dark: boolean) {
  el().classList.toggle('dark', dark)
  try { localStorage.setItem('pv079-theme', dark ? 'dark' : 'light') } catch { /* ignore */ }
  subs.forEach((s) => s())
}
export const useDark = () => useSyncExternalStore((cb) => (subs.add(cb), () => subs.delete(cb)), isDark)
