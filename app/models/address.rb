class Address < ApplicationRecord
  belongs_to :contact, inverse_of: :addresses

  validates :street, presence: true, length: { maximum: 120 }
  validates :city, presence: true, length: { maximum: 80 }
  validates :label, inclusion: { in: %w[home work other], allow_blank: true }
end
