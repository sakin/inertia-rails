class CreateContacts < ActiveRecord::Migration[8.1]
  def change
    create_table :contacts do |t|
      t.string :name, null: false
      t.string :email, null: false
      t.string :phone
      t.string :kind, null: false, default: "person"
      t.string :company
      t.boolean :vip, null: false, default: false
      t.text :notes

      t.timestamps
    end
    add_index :contacts, "lower(email)", unique: true, name: "index_contacts_on_lower_email"
  end
end
