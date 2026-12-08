require "application_system_test_case"

# Hotwire forms: form_with, 422 re-render, Turbo Streams, Stimulus controllers.
class HotwireFormsTest < ApplicationSystemTestCase
  test "a blank submit re-renders the form with errors" do
    visit "/hotwire/contacts/new"
    click_button "Save contact"

    assert_selector "[data-testid=form-errors]", text: "Please fix"
    assert_text "Name can't be blank"
    assert_equal "/hotwire/contacts/new", page.current_path # 422 re-render keeps the URL
  end

  test "live email validation answers with a Turbo Stream" do
    taken = create_contact(email: "hw-#{SecureRandom.hex(3)}@example.test")
    visit "/hotwire/contacts/new"

    fill_in "contact[email]", with: taken.email
    assert_selector "[data-testid=hw-email-live-error]", text: "has already been taken"
  end

  test "nested address rows can be added with the Stimulus template" do
    visit "/hotwire/contacts/new"
    assert_selector "[data-testid=hw-address-row]", count: 1 # the new action pre-builds one row
    click_button "Add address"
    assert_selector "[data-testid=hw-address-row]", count: 2
  end

  test "delete on the list removes the row through a Turbo Stream" do
    contact = create_contact(name: "Remove Via Stream", email: "rm-#{SecureRandom.hex(3)}@example.test")
    visit "/hotwire/contacts"
    accept_confirm do
      find("[data-testid=hw-delete-#{contact.id}]").click
    end
    assert_no_selector "[data-testid=hw-row]", text: "Remove Via Stream"
    assert_text "Deleted"
  end

  test "updating a contact replaces its summary with a Turbo Stream" do
    contact = create_contact(name: "Before Stream", email: "bs-#{SecureRandom.hex(3)}@example.test")
    visit "/hotwire/contacts/#{contact.id}/edit"
    fill_in "contact[name]", with: "After Stream"
    click_button "Save contact"

    assert_text "saved"
    assert_equal "After Stream", contact.reload.name
  end
end
