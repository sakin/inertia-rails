require "application_system_test_case"

# Hotwire and Inertia crossings. Broken demos are asserted as they behave today, and each has its fix.
class CrossingsTest < ApplicationSystemTestCase
  test "a Turbo link into an Inertia page mounts React without a full reload" do
    visit "/mixed/turbo-drive"
    page.execute_script("window.__labMarker = 'same-document'")
    click_link "Inertia contacts (Turbo Drive, default)"

    assert_selector "[data-testid=new-contact-link]"
    assert_equal "same-document", page.evaluate_script("window.__labMarker")
  end

  test "BROKEN DEMO: Back after Turbo visits to an Inertia page shows the wrong content" do
    create_contact
    visit "/mixed/back-forward"
    click_link "Inertia contacts (Turbo, default link)"
    assert_selector "[data-testid=new-contact-link]"
    click_link "Contacts (Hotwire)"
    assert_text "Contacts (Hotwire)"
    page.go_back

    # Observed: the Hotwire body is restored under the Inertia URL, and React is gone.
    assert_no_selector "[data-testid=contact-row]", wait: 3
    assert_no_selector "[data-testid=new-contact-link]"
  end

  test "FIX: data-turbo=false keeps Back working for the Inertia page" do
    create_contact
    visit "/mixed/back-forward"
    click_link "Inertia contacts (data-turbo=false)"
    assert_selector "[data-testid=new-contact-link]"
    click_link "Contacts (Hotwire)"
    assert_text "Contacts (Hotwire)"
    page.go_back

    assert_selector "[data-testid=new-contact-link]"
  end

  test "BROKEN DEMO: a Turbo Frame that loads an Inertia page shows Content missing" do
    create_contact
    visit "/mixed/frames"
    find("[data-testid=frame-broken]").click
    assert_selector "#broken_frame", text: "Content missing"
  end

  test "FIX: a Turbo Frame that loads a Hotwire fragment shows the contact" do
    create_contact
    visit "/mixed/frames"
    find("[data-testid=frame-fixed]").click
    assert_selector "#fixed_frame [data-testid=hw-frame-preview]"
  end

  test "BROKEN DEMO: unlayered legacy CSS overrides the shadcn-style button" do
    visit "/mixed/css-broken"
    assert_equal "rgb(255, 79, 163)", button_background
  end

  test "FIX: the same rules in @layer legacy lose to Tailwind" do
    visit "/mixed/css-fixed"
    assert_equal "oklch(0.205 0 0)", button_background
  end

  test "a Turbo form with a stale hidden token is accepted because Turbo sends the meta token" do
    visit "/mixed/csrf-broken"
    within("[data-testid=csrf-turbo-stale-form]") { click_button "Submit (Turbo on)" }
    assert_text "POST accepted"
  end

  test "BROKEN DEMO: a plain form with a stale token is rejected" do
    visit "/mixed/csrf-broken"
    within("[data-testid=csrf-broken-form]") { click_button "Submit (Turbo off, stale token)" }
    assert_text "InvalidAuthenticityToken"
  end

  test "FIX: a plain form with the fresh token is accepted" do
    visit "/mixed/csrf-broken"
    within("[data-testid=csrf-fixed-form]") { click_button "Submit (Turbo off, fresh token)" }
    assert_text "POST accepted"
  end

  test "BROKEN DEMO: an Inertia form redirecting to a Hotwire page opens a dialog instead of navigating" do
    visit "/inertia/flash"
    click_button "Send flash, redirect to Hotwire (broken)"
    assert_selector "#inertia-error-dialog", visible: :all
    assert_equal "/inertia/flash", page.current_path
  end

  test "FIX: inertia_location sends the flash and does a full visit to the Hotwire page" do
    visit "/inertia/flash"
    click_button "Send flash, go to Hotwire (fixed)"
    assert_text "Flash set by an INERTIA controller"
    assert_equal "/mixed", page.current_path
  end

  test "signing out from React lands on the Hotwire sign-in page" do
    user = create_user
    visit "/sign-in"
    click_button "Sign in as #{user.name}" if page.has_button?("Sign in as #{user.name}")
    visit "/inertia/session"
    click_button "Sign out from React"
    assert_equal "/sign-in", page.current_path
    assert_text "Signed out"
  end

  private

  def button_background
    page.evaluate_script("getComputedStyle(document.querySelector('[data-testid=css-sample-button]')).backgroundColor")
  end
end
