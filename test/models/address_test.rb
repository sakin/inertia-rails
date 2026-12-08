require "test_helper"

class AddressTest < ActiveSupport::TestCase
  test "label must be home, work or other when given" do
    contact = create_contact
    assert_not contact.addresses.build(street: "1 Road", city: "Town", label: "boat").valid?
    assert contact.addresses.build(street: "1 Road", city: "Town", label: "home").valid?
  end
end
