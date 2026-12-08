# Experiments that sit on the boundary between Hotwire (ERB/Turbo) and Inertia (React).
# Every action here renders a Hotwire page unless it says otherwise. Demos labelled BROKEN are intentional.
class MixedController < ApplicationController
  include ContactSerialization

  def index; end

  def turbo_drive; end

  # Target of the Hotwire form on turbo_drive. It sets a flash and redirects to an Inertia page.
  def turbo_flash_post
    redirect_to inertia_flash_path(turbo_demo: params[:turbo_demo].presence), notice: "Flash set by a HOTWIRE form, shown on an INERTIA page."
  end

  def frames; end

  # An Inertia page rendered inside the Hotwire layout. Both bundles load.
  # Turbo Drive and Inertia are both active here. See the experiment page for the results.
  def inertia_in_hotwire
    @inertia_bundle = true
    contacts = Contact.newest_first.includes(:addresses, avatar_attachment: :blob)
    render inertia: "contacts/index", layout: "application",
           props: { contacts: contacts.map { |c| contact_json(c) } }
  end

  # CSS collision. The broken page loads an unlayered stylesheet that restyles <button> and <a>.
  def css_broken
    @legacy_css = "legacy.css"
  end

  # Same stylesheet, but wrapped in @layer legacy. The layout loads it before Tailwind.
  def css_fixed
    @legacy_css = "legacy-layered.css"
  end

  def back_forward; end

  def csrf; end

  # Stale-token demo: the page shows forms whose hidden token is wrong, to show how Rails handles that.
  def csrf_broken; end

  def echo
    redirect_to mixed_csrf_path, notice: "POST accepted. The CSRF token was valid."
  end

  # Live experiment, Hotwire side: the Hotwire list next to an Inertia list (an iframe).
  def live_updates
    @contacts = Contact.newest_first.includes(:addresses).to_a
  end

  # Adds a row from the Hotwire side. The list updates through the broadcast, not this response.
  def live_add
    contact = Contact.create_live_demo!("Hotwire")
    respond_to do |format|
      format.turbo_stream do
        render turbo_stream: turbo_stream.update("live-flash", "Added #{contact.name} from the Hotwire side.")
      end
      format.html { redirect_to mixed_live_updates_path, notice: "Added #{contact.name}." }
    end
  end
end
