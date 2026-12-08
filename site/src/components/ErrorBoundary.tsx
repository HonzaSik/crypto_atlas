import { Component } from 'react'
import type { ReactNode } from 'react'

export class ErrorBoundary extends Component<{ children: ReactNode; label?: string; onError?: (e: Error) => void }, { err: Error | null }> {
  state = { err: null as Error | null }
  static getDerivedStateFromError(err: Error) { return { err } }
  componentDidCatch(err: Error) { this.props.onError?.(err) }
  render() {
    if (this.state.err) {
      return (
        <div role="alert" className="rounded-xl border border-bad/50 bg-bad/10 p-4 text-sm">
          <p className="font-semibold text-bad">{this.props.label ?? 'Something went wrong'}</p>
          <pre className="mt-2 overflow-x-auto text-xs">{this.state.err.message}</pre>
        </div>
      )
    }
    return this.props.children
  }
}
