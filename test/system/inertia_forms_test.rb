require "application_system_test_case"

# Inertia (React) forms: <Form>, useForm, Precognition, error bags, delete.
class InertiaFormsTest < ApplicationSystemTestCase
  test "create form shows server errors, then saves with a flash" do
    visit "/inertia/contacts/new"
    click_button "Create contact"

    assert_text "can't be blank"
    assert_no_selector "[data-testid=company-field]"

    select_kind("company")
    assert_selector "[data-testid=company-field]"

    fill_in "name", with: "Z"
    fill_in "email", with: "zed-#{SecureRandom.hex(3)}@example.test"
    fill_in "company", with: "Zed Ltd"
    click_button "Create contact"

    assert_text "is too short"
    fill_in "name", with: "Zed Example"
    click_button "Create contact"

    assert_text "created."
    assert_match %r{/inertia/contacts/\d+\z}, page.current_path
  end

  test "edit form keeps errorBag errors inside the address form" do
    contact = create_contact(name: "Edit Me", email: "edit-#{SecureRandom.hex(3)}@example.test")
    visit "/inertia/contacts/#{contact.id}/edit"

    fill_in "edit-name", with: "X"
    click_button "Save changes"
    assert_selector "[data-testid=edit-name-error]", text: "too short"

    within("[data-testid=address-bag-form]") { click_button "Add address" }
    assert_selector "[data-testid=bag-street-error]", text: "can't be blank"
    assert_selector "[data-testid=edit-name-error]", text: "too short"
  end

  test "delete from the index removes the row after confirmation" do
    contact = create_contact(name: "Delete Me Please", email: "gone-#{SecureRandom.hex(3)}@example.test")
    visit "/inertia/contacts"
    assert_text "Delete Me Please"

    accept_confirm do
      find("[data-testid=delete-#{contact.id}]").click
    end

    assert_no_selector "[data-testid=contact-row]", text: "Delete Me Please"
    assert_text "Deleted"
  end

  test "live validation with Precognition flags a duplicate email on blur and saves nothing" do
    taken = create_contact(email: "taken-#{SecureRandom.hex(3)}@example.test")
    visit "/inertia/contacts/new-live"

    fill_in "live-email", with: taken.email
    find("[data-testid=live-email]").send_keys(:tab)
    assert_selector "[data-testid=live-email-error]", text: "has already been taken"
    assert_equal 0, Contact.where(name: "").count
  end

  private

  def select_kind(value)
    find("[data-testid=field-kind]").click
    find("[role=option]", text: value).click
  end
end
