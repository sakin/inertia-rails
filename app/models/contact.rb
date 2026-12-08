class Contact < ApplicationRecord
  KINDS = %w[person company].freeze
  AVATAR_TYPES = %w[image/png image/jpeg image/gif image/webp].freeze
  AVATAR_MAX_BYTES = 2.megabytes

  has_many :addresses, -> { order(:id) }, dependent: :destroy, inverse_of: :contact
  accepts_nested_attributes_for :addresses,
                                allow_destroy: true,
                                reject_if: :blank_new_address?

  has_one_attached :avatar

  validates :name, presence: true, length: { minimum: 2, maximum: 80 }
  validates :email, presence: true,
                    format: { with: URI::MailTo::EMAIL_REGEXP, message: "is not a valid email address" },
                    uniqueness: { case_sensitive: false }
  validates :kind, inclusion: { in: KINDS, message: "must be person or company" }
  validates :company, presence: { message: "is required for company contacts" }, if: -> { kind == "company" }
  validates :notes, length: { maximum: 500 }
  validate :avatar_is_small_image

  scope :newest_first, -> { order(created_at: :desc, id: :desc) }

  # Live experiment: a create, update or destroy from either side updates both lists.
  # The Inertia list gets a signal on the "contacts" stream, and reloads its live prop.
  # The Hotwire list gets a Turbo Stream that replaces its container.
  after_commit :broadcast_live_updates

  # Demo row for the live experiment. `source` says which side asked for it.
  def self.create_live_demo!(source)
    create!(name: "Live #{source} #{SecureRandom.hex(2)}", email: "live-#{SecureRandom.hex(4)}@example.test", kind: "person")
  end

  def self.kinds_for_select
    KINDS.map { |k| [k.capitalize, k] }
  end

  private

  def broadcast_live_updates
    InertiaRails.broadcast("contacts")
    broadcast_replace_to "live_contacts", target: "hw-live-list", partial: "mixed/live_list",
                         locals: { contacts: Contact.newest_first.includes(:addresses).to_a }
  end

  def blank_new_address?(attributes)
    attributes["id"].blank? && attributes.except("id", "_destroy").values.all?(&:blank?)
  end

  def avatar_is_small_image
    return unless avatar.attached? && avatar.blob.present?

    errors.add(:avatar, "must be a PNG, JPEG, GIF or WebP image") unless AVATAR_TYPES.include?(avatar.blob.content_type)
    errors.add(:avatar, "must be 2 MB or smaller") if avatar.blob.byte_size > AVATAR_MAX_BYTES
  end
end
