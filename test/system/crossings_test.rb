require "application_system_test_case"

# Hotwire and Inertia crossings. Broken demos are asserted as they behave today, and each has its fix.
class CrossingsTest < ApplicationSystemTestCase
  test "the Inertia layout reloads for a default Turbo link, so React mounts from a fresh document" do
    visit "/mixed/turbo-drive"
    page.execute_script("window.__labMarker = 'same-document'")
    click_link "Inertia contacts (Turbo link, default: full load)"

    assert_selector "[data-testid=new-contact-link]"
    assert_nil page.evaluate_script("window.__labMarker"), "a Turbo visit would have kept the marker"
  end

  test "BROKEN DEMO: without the meta tag, Turbo renders the Inertia page" do
    visit "/mixed/turbo-drive"
    page.execute_script("window.__labMarker = 'same-document'")
    click_link "BROKEN: Turbo renders the Inertia page"

    assert_selector "[data-testid=new-contact-link]"
    assert_equal "same-document", page.evaluate_script("window.__labMarker")
  end

  test "BROKEN DEMO: Back after a Turbo-rendered Inertia page shows the Hotwire body under the Inertia URL" do
    create_contact
    visit "/mixed/back-forward"
    find("[data-testid=bf-to-inertia]").click
    assert_selector "[data-testid=new-contact-link]"
    click_link "Contacts (Hotwire)"
    assert_text "Contacts (Hotwire)"
    page.go_back

    assert_equal "/inertia/contacts", page.current_path
    assert_no_selector "#app"
    assert_selector "[data-hotwire-layout]", visible: :all
  end

  test "FIX: the meta tag makes Back work after a Turbo link into the Inertia page" do
    create_contact
    visit "/mixed/back-forward"
    find("[data-testid=bf-to-inertia-fixed]").click
    assert_selector "[data-testid=new-contact-link]"
    click_link "Contacts (Hotwire)"
    assert_text "Contacts (Hotwire)"
    page.go_back

    assert_equal "/inertia/contacts", page.current_path
    assert_selector "[data-testid=new-contact-link]"
  end

  test "FIX: data-turbo=false also keeps Back working for the Inertia page" do
    create_contact
    visit "/mixed/back-forward"
    find("[data-testid=bf-to-inertia-optout]").click
    assert_selector "[data-testid=new-contact-link]"
    click_link "Contacts (Hotwire)"
    assert_text "Contacts (Hotwire)"
    page.go_back

    assert_selector "[data-testid=new-contact-link]"
  end

  test "BROKEN DEMO: a Turbo form redirecting to an Inertia page breaks on Back after a Hotwire visit" do
    visit "/mixed/turbo-drive"
    find("[data-testid=turbo-form-broken]").click
    assert_button "Send flash, go to Hotwire (fixed)"
    click_link "Contacts (Hotwire)"
    assert_text "Contacts (Hotwire)"
    page.go_back

    assert_equal "/inertia/flash", page.current_path
    assert_no_selector "#app"
  end

  test "the default Turbo form into an Inertia page does a full load, but the one-shot flash is lost" do
    visit "/mixed/turbo-drive"
    find("[data-testid=turbo-form-default]").click
    assert_button "Send flash, go to Hotwire (fixed)"
    assert_no_text "Flash set by a HOTWIRE form"
    click_link "Contacts (Hotwire)"
    assert_text "Contacts (Hotwire)"
    page.go_back

    assert_equal "/inertia/flash", page.current_path
    assert_button "Send flash, go to Hotwire (fixed)"
  end

  test "data-turbo=false form into an Inertia page keeps the flash" do
    visit "/mixed/turbo-drive"
    find("[data-testid=turbo-form-fixed]").click
    assert_text "Flash set by a HOTWIRE form, shown on an INERTIA page."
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

  test "BROKEN DEMO: unlayered legacy CSS overrides the Tailwind-styled button" do
    visit "/mixed/css-broken"
    assert_equal "rgb(255, 79, 163)", button_background
  end

  test "FIX: the same rules in @layer legacy lose to Tailwind" do
    visit "/mixed/css-fixed"
    assert_equal "oklch(0.205 0 0)", button_background
  end

  test "a Turbo form with a stale hidden token is accepted, because Turbo sends the meta token" do
    visit "/mixed/csrf-broken"
    within("[data-testid=csrf-turbo-stale-form]") { click_button "Submit (Turbo on)" }
    assert_text "POST accepted"
  end

  test "a plain form with a stale token is rejected with InvalidAuthenticityToken" do
    visit "/mixed/csrf-broken"
    within("[data-testid=csrf-broken-form]") { click_button "Submit (Turbo off, stale token)" }
    assert_text "InvalidAuthenticityToken"
  end

  test "a plain form with the fresh token is accepted" do
    visit "/mixed/csrf-broken"
    within("[data-testid=csrf-fixed-form]") { click_button "Submit (Turbo off, fresh token)" }
    assert_text "POST accepted"
  end

  test "a Turbo form submitted after sign-in and Back, from the CSRF page, is accepted" do
    user = create_user
    visit "/mixed/csrf"
    token_before = csrf_meta_token
    click_link "Sign-in"
    find("[data-testid=sign-in-#{user.id}]").click
    assert_text "The CSRF token was rotated"
    3.times do
      break if page.current_path == "/mixed/csrf"

      page.go_back
    end
    assert_equal "/mixed/csrf", page.current_path

    click_button "POST to /mixed/echo"
    assert_text "POST accepted"
    refute_equal token_before, csrf_meta_token, "sign-in rotated the token, and the page now renders the new one"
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

  def csrf_meta_token
    page.evaluate_script("document.querySelector('meta[name=csrf-token]').content")
  end
end
