require "test_helper"

class HotwireContactsTest < ActionDispatch::IntegrationTest
  test "a failed create re-renders with 422, which is what Turbo expects" do
    post "/hotwire/contacts", params: { contact: { name: "", email: "" } }
    assert_response :unprocessable_entity
  end

  test "the frame fragment answers with the frame id asked for" do
    contact = create_contact
    get "/hotwire/contacts/#{contact.id}/frame", params: { frame_id: "my_frame" }
    assert_response :success
    assert_includes response.body, 'id="my_frame"'
  end

  test "live validation answers with a turbo stream for the field" do
    create_contact(email: "taken-live@example.test")
    get "/hotwire/contacts/validate", params: { field: "email", contact: { email: "taken-live@example.test" } },
        headers: { "Accept" => "text/vnd.turbo-stream.html" }
    assert_response :success
    assert_includes response.body, "has already been taken"
  end
end
