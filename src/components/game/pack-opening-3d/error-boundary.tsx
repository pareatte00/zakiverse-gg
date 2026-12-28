import { Component, type ReactNode } from "react"

interface OpeningErrorBoundaryProps {
  children: ReactNode
  onError:  (error: unknown) => void
}

/** The 3D opening needs WebGL and a good phone. Where it breaks, the pack is still opened. */
export class OpeningErrorBoundary extends Component<OpeningErrorBoundaryProps, { hasFailed: boolean }> {
  state = { hasFailed: false }

  static getDerivedStateFromError() {
    return { hasFailed: true }
  }

  componentDidCatch(error: unknown) {
    this.props.onError(error)
  }

  render() {
    return this.state.hasFailed ? null : this.props.children
  }
}
