// Entrypoint for the HOTWIRE pages only: Turbo Drive + Stimulus controllers.
// The Inertia pages never load this file (see app/views/layouts/inertia.html.erb).
import '@hotwired/turbo-rails'
import { Application } from '@hotwired/stimulus'
import { registerControllers } from '../javascript/controllers'

window.__labCounters = window.__labCounters ?? {}
window.__labCounters.hotwireBoots = (window.__labCounters.hotwireBoots ?? 0) + 1
console.info('[lab] hotwire entrypoint evaluated', window.__labCounters.hotwireBoots)

const application = window.Stimulus ?? Application.start()
window.Stimulus = application
registerControllers(application)
