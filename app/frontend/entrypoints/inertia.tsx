// Entrypoint for the INERTIA (React) pages only. Hotwire pages never load this file,
// except the BROKEN DEMO at /mixed/inertia-in-hotwire-layout.
import { createInertiaApp } from '@inertiajs/react'
import { actionCable } from '@inertiajs/core/actionCable'
import { createConsumer } from '@rails/actioncable'

// Counter used by the mixed-page experiments to show how many times this module ran.
window.__labCounters = window.__labCounters ?? {}
window.__labCounters.inertiaBoots = (window.__labCounters.inertiaBoots ?? 0) + 1
console.info('[lab] inertia entrypoint evaluated', window.__labCounters.inertiaBoots)

// @inertiajs/core 3.11 reloads live props when a channel RECONNECTS, but not when it first connects
// (`reconnected = connected && !wasConnected && hasConnected`). A change made between the page render and
// the first subscription would never reach the page until the next change. This wrapper closes that gap:
// on the first connect it tells the engine "connected, dropped, connected", which takes the engine's own
// reconnect path (reload the requested live props, throttled, skipped while hidden).
// It also sets window.__liveConnected, so tests can wait for the subscription instead of sleeping.
function reloadOnFirstConnect(options: ReturnType<typeof actionCable>): ReturnType<typeof actionCable> {
  let seen = false
  const { transport } = options
  return {
    ...options,
    transport: {
      ...transport,
      onStatusChange(callback) {
        const stop = transport.onStatusChange?.((connected) => {
          callback(connected)
          if (connected && !seen) {
            seen = true
            callback(false)
            callback(true)
            window.__liveConnected = true
          }
        })
        return stop ?? (() => {})
      },
    },
  }
}

createInertiaApp({
  pages: '../pages',

  serverHead: true,

  title: (title) => title || 'Inertia Forms Lab',

  strictMode: true,

  // Live props (inertia_rails) arrive over Action Cable, on the InertiaChannel the install generator adds.
  live: reloadOnFirstConnect(actionCable({ consumer: () => createConsumer() })),

  defaults: {
    form: {
      forceIndicesArrayFormatInFormData: false,
      withAllErrors: true,
    },
    visitOptions: () => {
      return { queryStringArrayFormat: 'brackets' }
    },
  },
}).catch((error) => {
  // The root element (#app) only exists on Inertia pages. Without it, this bundle is on the wrong page.
  if (document.getElementById('app')) {
    throw error
  } else {
    console.error(
      'Missing root element.\n\n' +
        'The Inertia entrypoint ran on a page without #app. Load inertia.tsx only in the Inertia layout.',
    )
  }
})

