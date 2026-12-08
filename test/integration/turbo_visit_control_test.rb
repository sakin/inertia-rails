require "test_helper"

# The Inertia layout tells Turbo to reload instead of rendering an Inertia page. The BROKEN demos
# switch the tag off for one page with ?turbo_demo=broken.
class TurboVisitControlTest < ActionDispatch::IntegrationTest
  test "Inertia pages send the turbo-visit-control reload tag" do
    get "/inertia/contacts"
    assert_response :success
    assert_select "meta[name=turbo-visit-control][content=reload]", count: 1
  end

  test "the broken demo leaves the tag out for that one page" do
    get "/inertia/contacts", params: { turbo_demo: "broken" }
    assert_response :success
    assert_select "meta[name=turbo-visit-control]", count: 0
  end

  test "the Turbo form demo carries the demo switch through its redirect" do
    post "/mixed/flash", params: { turbo_demo: "broken" }
    assert_redirected_to "/inertia/flash?turbo_demo=broken"
  end

  test "a plain form redirect keeps the default, with the tag on" do
    post "/mixed/flash"
    assert_redirected_to "/inertia/flash"
  end
end
