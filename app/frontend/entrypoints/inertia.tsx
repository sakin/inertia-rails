// Entrypoint for the INERTIA (React) pages only. Hotwire pages never load this file,
// except the BROKEN DEMO at /mixed/inertia-in-hotwire-layout.
import { createInertiaApp } from '@inertiajs/react'
import { actionCable } from '@inertiajs/core/actionCable'
import { createConsumer } from '@rails/actioncable'

// Counter used by the mixed-page experiments to show how many times this module ran.
window.__labCounters = window.__labCounters ?? {}
window.__labCounters.inertiaBoots = (window.__labCounters.inertiaBoots ?? 0) + 1
console.info('[lab] inertia entrypoint evaluated', window.__labCounters.inertiaBoots)

createInertiaApp({
  pages: '../pages',

  serverHead: true,

  title: (title) => title || 'Inertia Forms Lab',

  strictMode: true,

  // Live props (inertia_rails) arrive over Action Cable, on the InertiaChannel the install generator adds.
  live: actionCable({ consumer: () => createConsumer() }),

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

