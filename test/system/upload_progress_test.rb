require "application_system_test_case"
require "tempfile"

# The avatar upload's progress bar, measured on a throttled connection (300 KB/s, 1.5 MB file).
# The throttle is set through the Chrome DevTools Protocol, after the page has loaded.
class UploadProgressTest < ApplicationSystemTestCase
  UPLOAD_KBPS = 300
  FILE_BYTES = 1.5 * 1024 * 1024

  test "the avatar progress bar moves through many values while a 1.5 MB file uploads at 300 KB/s" do
    visit "/inertia/contacts/new"
    find("[data-testid=field-name]").set("Upload Probe")
    find("[data-testid=field-email]").set("upload-probe-#{SecureRandom.hex(3)}@example.test")
    page.evaluate_script(<<~JS)
      window.__uploadPercents = [];
      new MutationObserver(() => {
        const el = document.querySelector('[data-testid=upload-progress] p');
        if (el) window.__uploadPercents.push(Number((el.textContent.match(/(\\d+)%/) || [])[1]));
      }).observe(document.body, { subtree: true, childList: true, characterData: true });
    JS
    throttle_uploads(UPLOAD_KBPS)

    # The file must outlive the submit: Chrome reads it when the form is sent.
    Tempfile.create(["probe", ".png"], binmode: true) do |file|
      # A PNG signature, then filler: enough for the content type check, and 1.5 MB on the wire.
      file.write("\x89PNG\r\n\x1A\n".b + ("A" * (FILE_BYTES - 8)).b)
      file.flush
      attach_file("Avatar (up to 2 MB)", file.path)
      click_button "Create contact"

      assert_current_path %r{\A/inertia/contacts/\d+\z}, wait: 30
    end

    percents = page.evaluate_script("window.__uploadPercents").compact.uniq
    assert_operator percents.size, :>=, 10, "expected many progress values, got #{percents.inspect}"
    assert_includes percents, 100
    assert_operator percents.min, :<=, 10
    assert_operator percents.max, :>=, 90
  end

  private

  def throttle_uploads(kbps)
    tab = page.driver.browser.page # the Ferrum page behind this Capybara session
    tab.command("Network.enable")
    tab.command("Network.emulateNetworkConditions", offline: false, latency: 0,
                downloadThroughput: -1, uploadThroughput: kbps * 1024)
  end
end
