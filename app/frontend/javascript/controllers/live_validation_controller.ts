import { Controller } from '@hotwired/stimulus'

// Calls the Hotwire validate endpoint on input (debounced). The server answers with a Turbo Stream,
// which updates the error paragraph next to the field.
export default class LiveValidationController extends Controller<HTMLInputElement> {
  static values = { url: String, field: String }

  declare urlValue: string
  declare fieldValue: string

  private timeout?: number

  check() {
    window.clearTimeout(this.timeout)
    this.timeout = window.setTimeout(() => this.validate(), 250)
  }

  async validate() {
    // Only the field being checked is sent. Sending file inputs as query strings would break.
    const params = new URLSearchParams({
      field: this.fieldValue,
      [`contact[${this.fieldValue}]`]: this.element.value,
    })
    const response = await fetch(`${this.urlValue}?${params.toString()}`, {
      headers: { Accept: 'text/vnd.turbo-stream.html', 'X-CSRF-Token': csrfToken() },
      credentials: 'same-origin',
    })
    window.Turbo?.renderStreamMessage(await response.text())
  }
}

function csrfToken(): string {
  return document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content ?? ''
}
