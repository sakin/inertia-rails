# Turns Contact records into the JSON props the React pages expect,
# and turns validation errors into Inertia's error shape.
module ContactSerialization
  extend ActiveSupport::Concern

  private

  def contact_json(contact)
    {
      id: contact.id,
      name: contact.name,
      email: contact.email,
      phone: contact.phone,
      kind: contact.kind,
      company: contact.company,
      vip: contact.vip,
      notes: contact.notes,
      avatar_url: contact.avatar.attached? ? Rails.application.routes.url_helpers.rails_blob_path(contact.avatar, only_path: true) : nil,
      addresses: contact.addresses.map { |a| address_json(a) },
      created_at: contact.created_at.strftime("%-d %b %Y")
    }
  end

  def address_json(address)
    { id: address.id, label: address.label, street: address.street, city: address.city, postcode: address.postcode }
  end

  # Rails nested-attribute errors come back as "addresses.street" without an index.
  # Inertia needs "addresses_attributes.0.street" (the name the React form posts), so we rebuild
  # them from each child record.
  def contact_errors_for_inertia(contact)
    errors = {}
    contact.errors.each do |error|
      next if error.attribute.to_s.start_with?("addresses")

      errors[error.attribute.to_s] ||= error.message
    end
    contact.addresses.each_with_index do |address, index|
      address.errors.each do |error|
        errors["addresses_attributes.#{index}.#{error.attribute}"] ||= error.message
      end
    end
    errors
  end

  # Inertia error bags: when the request carries X-Inertia-Error-Bag, the errors
  # must be nested under that bag name, e.g. { address: { street: "can't be blank" } }.
  def wrap_in_error_bag(errors)
    bag = request.headers["X-Inertia-Error-Bag"].presence
    bag ? { bag => errors } : errors
  end
end
