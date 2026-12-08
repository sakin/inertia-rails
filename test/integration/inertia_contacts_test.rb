require "test_helper"

# Request-level checks of the Inertia protocol details used by the React forms.
class InertiaContactsTest < ActionDispatch::IntegrationTest
  setup { ActionController::Base.allow_forgery_protection = false }

  def inertia_headers(extra = {})
    { "X-Inertia" => "true", "X-Inertia-Version" => ViteRuby.digest, "Accept" => "text/html, application/xhtml+xml" }.merge(extra)
  end

  test "a Precognition request with bad data answers 422 with that field's errors and saves nothing" do
    assert_no_difference "Contact.count" do
      post "/inertia/contacts", params: { name: "", email: "bad" }, as: :json,
           headers: { "Precognition" => "true", "Precognition-Validate-Only" => "name" }
    end
    assert_response :unprocessable_entity
    assert_equal "true", response.headers["Precognition"]
  end

  test "a Precognition request with good data answers 204" do
    post "/inertia/contacts", params: { name: "Good Name", email: "good-#{SecureRandom.hex(3)}@example.test" }, as: :json,
         headers: { "Precognition" => "true", "Precognition-Validate-Only" => "email" }
    assert_response :no_content
    assert_equal "true", response.headers["Precognition-Success"]
  end

  test "an address error sent with an error bag header is nested under that bag" do
    contact = create_contact
    post "/inertia/contacts/#{contact.id}/add_address", params: { street: "", city: "" },
         headers: { "X-Inertia-Error-Bag" => "address" }
    assert_redirected_to "/inertia/contacts/#{contact.id}/edit"

    get "/inertia/contacts/#{contact.id}/edit", headers: inertia_headers
    props = JSON.parse(response.body)["props"]
    assert_equal "can't be blank", props["errors"]["address"]["street"]
    assert_nil props["errors"]["street"]
  end

  test "nested address errors are keyed by row index, matching the React field names" do
    post "/inertia/contacts", params: { name: "Nested Errors", email: "nested-#{SecureRandom.hex(3)}@example.test",
                                        addresses_attributes: { "0" => { street: "Fine", city: "Town" },
                                                                "1" => { street: "", city: "Town" } } }
    assert_redirected_to "/inertia/contacts/new"
    get "/inertia/contacts/new", headers: inertia_headers # the Inertia visit that follows the redirect
    errors = JSON.parse(response.body)["props"]["errors"]
    assert_equal "can't be blank", errors["addresses_attributes.1.street"]
    assert_nil errors["addresses_attributes.0.street"]
  end

  test "signing out from an Inertia request answers 409 with X-Inertia-Location" do
    delete "/sign-out", headers: { "X-Inertia" => "true", "X-Inertia-Version" => ViteRuby.digest }
    assert_response :conflict
    assert_equal "/sign-in", response.headers["X-Inertia-Location"]
  end

  test "signing out from a plain request redirects to the Hotwire sign-in page" do
    delete "/sign-out"
    assert_redirected_to "/sign-in"
  end
end
