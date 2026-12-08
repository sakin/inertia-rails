require "test_helper"

class ContactTest < ActiveSupport::TestCase
  test "requires a name of at least two characters and a valid email" do
    contact = Contact.new(name: "A", email: "nope", kind: "person")
    assert_not contact.valid?
    assert contact.errors[:name].any?
    assert contact.errors[:email].any?
  end

  test "email is unique regardless of case" do
    create_contact(email: "Dup@Example.test")
    contact = Contact.new(name: "Other", email: "dup@example.test", kind: "person")
    assert_not contact.valid?
    assert_includes contact.errors[:email], "has already been taken"
  end

  test "company contacts need a company name" do
    contact = Contact.new(name: "Acme", email: "acme@example.test", kind: "company")
    assert_not contact.valid?
    assert contact.errors[:company].any?
  end

  test "blank new addresses are ignored by nested attributes" do
    contact = Contact.new(name: "Nested", email: "nested@example.test", kind: "person",
                          addresses_attributes: [{ street: "", city: "" }])
    assert contact.valid?
    assert_equal 0, contact.addresses.size
  end

  test "an address without a street is invalid and reported on the child" do
    contact = Contact.new(name: "Nested", email: "nested2@example.test", kind: "person",
                          addresses_attributes: [{ street: "", city: "Paris" }])
    assert_not contact.valid?
    assert_equal 1, contact.addresses.size
    assert contact.addresses.first.errors[:street].any?
  end
end
