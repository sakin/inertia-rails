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
  # rendered and subscribed is missed, because a live prop is a signal, not a replay. So wait for it first,
  # then give the Action Cable subscription a moment (there is no DOM signal for "subscribed").
  def wait_for_inertia_list
    within_frame(find("[data-testid=inertia-live-frame]")) { assert_selector "[data-testid=inertia-live-list]" }
    sleep 0.5
  end
end
