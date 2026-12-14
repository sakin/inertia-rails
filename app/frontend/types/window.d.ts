// Globals the lab's entrypoints set on window. Used by the mixed-page experiments.
import type { Application } from '@hotwired/stimulus'

export {}

declare global {
  interface Window {
    __labCounters?: Record<string, number>
    Turbo?: { renderStreamMessage(html: string): void }
    Stimulus?: Application
    __liveConnected?: boolean
  }
}
