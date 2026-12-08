# Inertia (React) side of the Contact resource.
# Forms are submitted through Inertia (<Form> / useForm). Validation failures are
# NOT returned as 422 JSON: we redirect back with `inertia: { errors: ... }`, and
# Inertia shows them as page props. See docs/guide/validation.md.
class InertiaContactsController < InertiaController
  include ContactSerialization

  before_action :set_contact, only: %i[show edit update destroy add_address]

  def index
    contacts = Contact.newest_first.includes(:addresses, avatar_attachment: :blob)
    render inertia: "contacts/index", props: { contacts: contacts.map { |c| contact_json(c) } }
  end

  def show
    render inertia: "contacts/show", props: { contact: contact_json(@contact) }
  end

  def new
    render inertia: "contacts/new", props: { kinds: Contact::KINDS }
  end

  def new_live
    render inertia: "contacts/live", props: { kinds: Contact::KINDS }
  end

  def create
    @contact = Contact.new(contact_params)
    precognition!(@contact) # validate-only requests stop here; a normal submit continues

    if @contact.save
      redirect_to inertia_contact_path(@contact), notice: "Contact “#{@contact.name}” created."
    else
      redirect_to new_inertia_contact_path, inertia: { errors: contact_errors_for_inertia(@contact) }
    end
  end

  def edit
    render inertia: "contacts/edit", props: { contact: contact_json(@contact), kinds: Contact::KINDS }
  end

  def update
    if @contact.update(contact_params)
      redirect_to inertia_contact_path(@contact), notice: "Contact “#{@contact.name}” saved."
    else
      redirect_to edit_inertia_contact_path(@contact), inertia: { errors: contact_errors_for_inertia(@contact) }
    end
  end

  def destroy
    name = @contact.name
    @contact.destroy!
    redirect_to inertia_contacts_path, notice: "Deleted “#{name}”."
  end

  # Secondary form on the edit page. It sends X-Inertia-Error-Bag: address
  # (because the React form uses errorBag="address"), so errors are nested under that bag.
  def add_address
    address = @contact.addresses.build(address_params)

    if address.save
      redirect_to edit_inertia_contact_path(@contact), notice: "Address added."
    else
      errors = address.errors.to_hash.transform_values(&:first)
      redirect_to edit_inertia_contact_path(@contact), inertia: { errors: wrap_in_error_bag(errors) }
    end
  end

  private

  def set_contact
    @contact = Contact.includes(:addresses, avatar_attachment: :blob).find(params[:id])
  end

  # Inertia forms post FLAT keys (name, email, addresses_attributes[0][street]).
  # Flat keys make Inertia's error keys match the input names, so no "contact." prefix is needed.
  def contact_params
    params.permit(
      :name, :email, :phone, :kind, :company, :vip, :notes, :avatar,
      addresses_attributes: %i[id label street city postcode _destroy]
    )
  end

  def address_params
    params.permit(:label, :street, :city, :postcode)
  end
end
