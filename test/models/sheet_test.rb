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

  test "cells outside the grid are refused" do
    assert_match(/does not exist/, Sheet.default.write_cell(99, 0, "x"))
    assert_match(/does not exist/, Sheet.default.write_cell(0, 99, "x"))
  end
end
