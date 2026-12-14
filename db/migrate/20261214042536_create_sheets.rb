class CreateSheets < ActiveRecord::Migration[8.1]
  def change
    create_table :sheets do |t|
      t.string :name, null: false
      t.json :cells, null: false, default: []
      t.timestamps
    end
  end
end
