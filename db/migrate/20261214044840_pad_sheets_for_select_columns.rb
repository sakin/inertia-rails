# The sheet gained two select columns (Status, Priority). Pad stored rows to the new width.
# The seeded rows get the seed's Status and Priority, the rest stay blank.
class PadSheetsForSelectColumns < ActiveRecord::Migration[8.1]
  class MigrationSheet < ActiveRecord::Base
    self.table_name = "sheets"
  end

  WIDTH = 8
  NEW_SEED = [
    %w[Done Low], [ "Done", "High" ], [ "In progress", "Medium" ], %w[Planned High],
    %w[Blocked Low], %w[Done Medium], [ "In progress", "Medium" ], %w[Planned Low]
  ].freeze

  def up
    MigrationSheet.find_each do |sheet|
      grid = sheet.cells.each_with_index.map do |row, i|
        next row if row.size >= WIDTH

        row + (NEW_SEED[i] || []).first(WIDTH - row.size) + Array.new([ WIDTH - row.size - (NEW_SEED[i]&.size || 0), 0 ].max, "")
      end
      sheet.update!(cells: grid)
    end
  end

  def down
    MigrationSheet.find_each { |sheet| sheet.update!(cells: sheet.cells.map { |row| row.first(6) }) }
  end
end
