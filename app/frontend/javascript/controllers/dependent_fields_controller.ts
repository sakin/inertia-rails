import { Controller } from '@hotwired/stimulus'

// Shows the company field only when kind = "company".
export default class DependentFieldsController extends Controller<HTMLElement> {
  static targets = ['kind', 'company']

  declare readonly kindTarget: HTMLSelectElement
  declare readonly companyTarget: HTMLElement

  connect() {
    this.toggle()
  }

  toggle() {
    this.companyTarget.hidden = this.kindTarget.value !== 'company'
  }
}
