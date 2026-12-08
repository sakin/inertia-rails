class CreateAddresses < ActiveRecord::Migration[8.1]
  def change
    create_table :addresses do |t|
      t.references :contact, null: false, foreign_key: true
      t.string :label
      t.string :street, null: false
      t.string :city, null: false
      t.string :postcode

      t.timestamps
    end
  end
end
