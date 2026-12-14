require "test_helper"

class SheetTest < ActiveSupport::TestCase
  test "the default sheet is seeded once, with the right shape" do
    sheet = Sheet.default
    assert_equal Sheet::ROWS, sheet.cells.size
    assert_equal Sheet::COLUMNS.size, sheet.cells.first.size
    assert_no_difference("Sheet.count") { Sheet.default }
  end

  test "a number column takes numbers and blanks" do
    sheet = Sheet.default
    [ "42", "-3.5", ".5", "", "  7  " ].each { |v| assert_nil sheet.write_cell(0, 1, v), v.inspect }
    assert_equal "7", sheet.reload.cells[0][1]
  end

  test "a number column refuses text, and the stored value stays" do
    sheet = Sheet.default
    before = sheet.cells[0][1]
    assert_equal "Q1 must be a number.", sheet.write_cell(0, 1, "lots")
    assert_equal before, sheet.reload.cells[0][1]
  end

  test "a text column takes anything" do
    sheet = Sheet.default
    assert_nil sheet.write_cell(0, 0, "12 apples, 1e3")
    assert_equal "12 apples, 1e3", sheet.reload.cells[0][0]
  end

  test "a select column takes one of its options (exact spelling) or blank, and the options live in COLUMNS" do
    sheet = Sheet.default
    assert_equal [ "Planned", "In progress", "Done", "Blocked" ], Sheet::COLUMNS[6][:options]
    assert_equal %w[Low Medium High], Sheet::COLUMNS[7][:options]
    assert_nil sheet.write_cell(0, 6, "Blocked")
    assert_equal "Blocked", sheet.reload.cells[0][6]
    assert_nil sheet.write_cell(0, 6, "")
    assert_equal "", sheet.reload.cells[0][6]
    assert_nil sheet.write_cell(0, 7, "High")
  end

  test "a select column refuses anything else, including another list's option and a different case" do
    sheet = Sheet.default
    before = sheet.cells[0][6]
    assert_equal "Status must be one of Planned, In progress, Done, Blocked.", sheet.write_cell(0, 6, "Finished")
    assert_equal "Status must be one of Planned, In progress, Done, Blocked.", sheet.write_cell(0, 6, "High")
    assert_equal "Status must be one of Planned, In progress, Done, Blocked.", sheet.write_cell(0, 6, "done")
    assert_equal "Priority must be one of Low, Medium, High.", sheet.write_cell(0, 7, "Done")
    assert_equal before, sheet.reload.cells[0][6]
  end

  test "cells outside the grid are refused" do
    assert_match(/does not exist/, Sheet.default.write_cell(99, 0, "x"))
    assert_match(/does not exist/, Sheet.default.write_cell(0, 99, "x"))
  end

  test "two saves that both loaded the old grid do not wipe each other (the lock reloads the row)" do
    Sheet.default
    first = Sheet.first
    second = Sheet.first # loaded before the first save, so its in-memory grid is stale
    assert_nil first.write_cell(0, 1, "111")
    assert_nil second.write_cell(1, 1, "222")
    cells = Sheet.first.cells
    assert_equal "111", cells[0][1]
    assert_equal "222", cells[1][1]
  end
end

# Real concurrency needs real connections, so no wrapping transaction here.
class SheetConcurrencyTest < ActiveSupport::TestCase
  self.use_transactional_tests = false

  teardown { Sheet.delete_all }

  test "saves for different cells fired at once are all kept" do
    Sheet.delete_all
    Sheet.default
    writes = (0..7).map { |row| [ row, 1, (1000 + row).to_s ] }
    threads = writes.map do |row, col, value|
      Thread.new do
        ActiveRecord::Base.connection_pool.with_connection { Sheet.first.write_cell(row, col, value) }
      end
    end
    assert_equal [ nil ] * 8, threads.map(&:value)
    assert_equal writes.map(&:last), Sheet.first.cells.first(8).map { |r| r[1] }
  end
end
