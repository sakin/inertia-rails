require "test_helper"

class UserTest < ActiveSupport::TestCase
  test "email must be unique" do
    create_user(email: "same@example.test")
    assert_not User.new(name: "Other", email: "same@example.test").valid?
  end
end
