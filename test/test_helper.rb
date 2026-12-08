ENV["RAILS_ENV"] ||= "test"
require_relative "../config/environment"
require "rails/test_help"

module ActiveSupport
  class TestCase
    # SQLite plus one browser server is simplest with a single worker.
    parallelize(workers: 1)

    # No fixtures: each test creates the records it needs, so the seeded demo data is never touched.
    def create_contact(**attrs)
      Contact.create!({ name: "Test Person", email: "person#{SecureRandom.hex(4)}@example.test", kind: "person" }.merge(attrs))
    end

    def create_user(name: "Ada Lovelace", email: "ada-#{SecureRandom.hex(3)}@example.test")
      User.create!(name: name, email: email)
    end
  end
end
