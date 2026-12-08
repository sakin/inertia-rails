import { Controller } from '@hotwired/stimulus'

// Adds and removes nested address rows from an HTML <template>.
// Existing rows are marked _destroy instead of being removed from the DOM.
export default class NestedFieldsController extends Controller<HTMLElement> {
  static targets = ['container', 'template']

  declare readonly containerTarget: HTMLElement
  declare readonly templateTarget: HTMLTemplateElement

  add(event: Event) {
    event.preventDefault()
    const index = `${Date.now()}${Math.floor(Math.random() * 1000)}`
    const html = this.templateTarget.innerHTML.replace(/NEW_RECORD/g, index)
    this.containerTarget.insertAdjacentHTML('beforeend', html)
  }

  remove(event: Event) {
    event.preventDefault()
    const row = (event.target as HTMLElement).closest<HTMLElement>('[data-nested-fields-target="item"]')
    if (!row) return
    const destroy = row.querySelector<HTMLInputElement>('[data-nested-fields-target="destroy"]')
    if (destroy) {
      destroy.checked = true
      row.hidden = true
    } else {
      row.remove()
    }
  }
}
