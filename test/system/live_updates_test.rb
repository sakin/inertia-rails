require "application_system_test_case"

# One model change updates the Hotwire list (Turbo Stream) and the Inertia list (live prop) side by side.
class LiveUpdatesTest < ApplicationSystemTestCase
  test "an add from the Hotwire side updates both lists, and the Inertia iframe is not reloaded" do
    visit "/mixed/live-updates"
    frame = find("[data-testid=inertia-live-frame]")

    within_frame(frame) do
      assert_selector "[data-testid=inertia-live-list]"
      page.execute_script("window.__liveMarker = 'same-iframe-document'")
    end

    click_button "Add from the Hotwire side"
    assert_selector "[data-testid=hw-live-row]", text: /Live Hotwire/
    within_frame(frame) do
      assert_selector "[data-testid=inertia-live-row]", text: /Live Hotwire/
      assert_equal "same-iframe-document", page.evaluate_script("window.__liveMarker")
    end
  end

  test "an add from the Inertia side updates both lists" do
    visit "/mixed/live-updates"
    frame = find("[data-testid=inertia-live-frame]")

    within_frame(frame) { click_button "Add from the Inertia side" }
    assert_selector "[data-testid=hw-live-row]", text: /Live Inertia/
    within_frame(frame) { assert_selector "[data-testid=inertia-live-row]", text: /Live Inertia/ }
  end

  test "an edit to a contact updates both lists" do
    contact = create_contact(name: "Grace Hopper")
    visit "/mixed/live-updates"
    assert_selector "[data-testid=hw-live-row]", text: "Grace Hopper"
    wait_for_inertia_list

    contact.update!(name: "Rear Admiral Grace Hopper")
    assert_selector "[data-testid=hw-live-row]", text: "Rear Admiral Grace Hopper"
    within_frame(find("[data-testid=inertia-live-frame]")) do
      assert_selector "[data-testid=inertia-live-row]", text: "Rear Admiral Grace Hopper"
    end
  end

  test "a change made before the channel first connects still reaches the Inertia list" do
    tab = page.driver.browser.page
    # Hold the Action Cable socket back, as if the page rendered before the subscription existed:
    # while window.__holdCable is true, the socket to /cable is pointed at a closed port, and Action Cable retries later.
    tab.command("Page.addScriptToEvaluateOnNewDocument", source: <<~JS)
      (() => {
        const Real = window.WebSocket;
        window.__holdCable = true;
        function Held(url, protocols) {
          // Point the socket at a closed port while held. It fails to open, and Action Cable tries again later.
          if (window.__holdCable && String(url).includes("/cable")) url = "ws://127.0.0.1:1/cable";
          return new Real(url, protocols);
        }
        Held.prototype = Real.prototype;
        Object.assign(Held, { CONNECTING: 0, OPEN: 1, CLOSING: 2, CLOSED: 3 });
        window.WebSocket = Held;
      })();
    JS
    visit "/inertia/live-contacts"
    assert_selector "[data-testid=inertia-live-list]"
    assert_not page.evaluate_script("window.__liveConnected === true")

    create_contact(name: "Made In The Gap")
    assert_no_selector "[data-testid=inertia-live-row]", text: "Made In The Gap", wait: 1

    page.execute_script("window.__holdCable = false")
    assert_selector "[data-testid=inertia-live-row]", text: "Made In The Gap", wait: 15
    assert page.evaluate_script("window.__liveConnected === true")
  end

  test "a delete updates both lists" do
    contact = create_contact(name: "Delete Me Live")
    visit "/mixed/live-updates"
    assert_selector "[data-testid=hw-live-row]", text: "Delete Me Live"
    wait_for_inertia_list

    contact.destroy!
    assert_no_selector "[data-testid=hw-live-row]", text: "Delete Me Live"
    within_frame(find("[data-testid=inertia-live-frame]")) do
      assert_no_selector "[data-testid=inertia-live-row]", text: "Delete Me Live"
    end
  end

  private

  # The Inertia list lives in an iframe that loads its own bundle. A change made before that page has
  # rendered and subscribed used to be missed (see the gap test). Wait for the marker the page sets
  # when its live channel first connects.
  def wait_for_inertia_list
    within_frame(find("[data-testid=inertia-live-frame]")) do
      assert_selector "[data-testid=inertia-live-list]"
      assert page.evaluate_script("window.__liveConnected === true") || wait_for_live_marker
    end
  end

  def wait_for_live_marker
    Timeout.timeout(10) { sleep 0.1 until page.evaluate_script("window.__liveConnected === true") }
    true
  end
end
