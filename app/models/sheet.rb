# A small spreadsheet: a grid of strings in one JSON column (an array of rows, each an array of cells).
# Column types are fixed here, and the page gets this same list as props, so client and server cannot drift.
# Number columns take only numbers (or blank). Select columns take one of their options (or blank), like an
# Excel data validation list. The server enforces both.
class Sheet < ApplicationRecord
  COLUMNS = [
    { label: "Category", type: "text" },
    { label: "Q1", type: "number" },
    { label: "Q2", type: "number" },
    { label: "Q3", type: "number" },
    { label: "Q4", type: "number" },
    { label: "Notes", type: "text" },
    { label: "Status", type: "select", options: [ "Planned", "In progress", "Done", "Blocked" ] },
    { label: "Priority", type: "select", options: %w[Low Medium High] }
  ].freeze
  ROWS = 12
  NUMBER = /\A-?(\d+(\.\d+)?|\.\d+)\z/

  SEED = [
    [ "Rent", "1200", "1200", "1200", "1250", "Raised in Q4", "Done", "Low" ],
    [ "Salaries", "8400", "8400", "8900", "8900", "", "Done", "High" ],
    [ "Software", "320", "340", "340", "410", "Includes the new CI plan", "In progress", "Medium" ],
    [ "Marketing", "900", "1500", "700", "2200", "Launch in Q2 and Q4", "Planned", "High" ],
    [ "Travel", "450", "0", "1100", "300", "", "Blocked", "Low" ],
    [ "Equipment", "2000", "150", "0", "980", "Laptops in Q1", "Done", "Medium" ],
    [ "Support", "610", "620", "640", "660", "", "In progress", "Medium" ],
    [ "Legal", "0", "400", "0", "250", "", "Planned", "Low" ]
  ].freeze

  validates :name, presence: true
  validate :cells_have_the_right_shape_and_types

  # The one demo sheet. Created on first use.
  def self.default
    find_or_create_by!(name: "Budget") { |sheet| sheet.cells = blank_grid.each_with_index.map { |row, i| SEED[i] || row } }
  end

  def self.blank_grid
    Array.new(ROWS) { Array.new(COLUMNS.size, "") }
  end

  # The error text for a value in a column, or nil when it is fine. Blank is always allowed.
  # Select values must match an option exactly. The page sends the option's own spelling.
  def self.column_error(col, text)
    column = COLUMNS[col]
    return if text.blank?

    case column[:type]
    when "number" then "#{column[:label]} must be a number." unless NUMBER.match?(text)
    when "select" then "#{column[:label]} must be one of #{column[:options].join(', ')}." unless column[:options].include?(text)
    end
  end

  # Writes one cell on a copy, so a rejected value never touches the stored grid. Returns the error text or nil.
  def write_cell(row, col, value)
    return "That cell does not exist." unless row.between?(0, ROWS - 1) && col.between?(0, COLUMNS.size - 1)

    text = value.to_s.strip
    error = self.class.column_error(col, text)
    return error if error

    # Read, change and save inside one lock: with_lock reloads the row first, so two saves for different
    # cells that arrive together cannot both start from the old grid and wipe each other's cell.
    with_lock do
      next_cells = cells.map(&:dup)
      next_cells[row][col] = text
      self.cells = next_cells
      save ? nil : errors.full_messages.first
    end
  end

  private

  def cells_have_the_right_shape_and_types
    unless cells.is_a?(Array) && cells.size == ROWS && cells.all? { |r| r.is_a?(Array) && r.size == COLUMNS.size }
      errors.add(:cells, "must be #{ROWS} rows of #{COLUMNS.size} cells")
      return
    end
    cells.each_with_index do |row, r|
      row.each_with_index do |value, c|
        error = self.class.column_error(c, value.to_s)
        errors.add(:cells, "row #{r + 1}: #{error}") if error
      end
    end
  end
end
