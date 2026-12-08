# Live experiment, Inertia side. The contacts prop is a live prop: it is reloaded when the
# "contacts" stream gets a signal (see Contact#broadcast_live_updates). It is shown in an
# iframe next to the Hotwire list on /mixed/live-updates.
class InertiaLiveController < InertiaController
  include ContactSerialization

  def show
    render inertia: "contacts/live_list", props: {
      contacts: InertiaRails.live("contacts") { Contact.newest_first.includes(:addresses).map { |c| contact_json(c) } }
    }
  end

  def create
    contact = Contact.create_live_demo!("Inertia")
    redirect_to inertia_live_contacts_path, notice: "Added #{contact.name} from the Inertia side."
  end
end
