require "test_helper"
require "capybara/cuprite"

# Headless Chromium through Cuprite (Chrome DevTools Protocol, so no chromedriver is needed).
# Set BROWSER_PATH if Chrome or Chromium is not on PATH.
Capybara.register_driver(:cuprite_lab) do |app|
  Capybara::Cuprite::Driver.new(
    app,
    window_size: [1200, 900],
    browser_path: ENV.fetch("BROWSER_PATH", nil),
    headless: true,
    process_timeout: 30,
    timeout: 20,
    browser_options: { "no-sandbox" => nil }
  )
end

class ApplicationSystemTestCase < ActionDispatch::SystemTestCase
  driven_by :cuprite_lab

  # config/environments/test.rb turns CSRF checks off. Turn them on here, so the stale-token demos behave as they do in development.
  setup { ActionController::Base.allow_forgery_protection = true }
  teardown { ActionController::Base.allow_forgery_protection = false }
end
