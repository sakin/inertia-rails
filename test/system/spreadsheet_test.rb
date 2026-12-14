require "application_system_test_case"

# The spreadsheet page: UI SDK createGridFocus, createCellRange and createInlineEdit, saved through Inertia.
# Sample data (see Sheet::SEED): B1 = 1200 (Rent Q1), B2 = 8400 (Salaries Q1), C1 = 1200, C2 = 8400.
class SpreadsheetTest < ApplicationSystemTestCase
  setup { visit "/inertia/spreadsheet" }

  test "the page shows column letters, row numbers and the seeded data" do
    assert_selector "[data-testid=col-A]", text: "A"
    assert_selector "[data-testid=col-F]", text: "F"
    assert_selector "[data-testid=row-1]", text: "1"
    assert_selector "[data-testid=row-12]", text: "12"
    assert_selector "[data-cell=A1]", text: "Rent"
    assert_selector "[data-cell=E4]", text: "2200"
  end

  test "the whole grid is one tab stop and arrow keys move the focus" do
    assert_equal 1, page.all("[data-cell][tabindex='0']").size
    cell("B2").click
    assert_equal "B2", focused_cell
    press :down
    assert_equal "B3", focused_cell
    press :right, :right
    assert_equal "D3", focused_cell
    press :up
    assert_equal "D2", focused_cell
    press :home
    assert_equal "A2", focused_cell
    press :left # already at the edge
    assert_equal "A2", focused_cell
  end

  test "Shift+arrows select a range and the sum and average follow it" do
    cell("B1").click
    assert_selector "[data-testid=stat-selection]", text: "B1"
    assert_selector "[data-testid=stat-sum]", text: "1,200"

    press [ :shift, :down ], [ :shift, :right ]
    assert_selector "[data-testid=stat-selection]", text: "B1:C2"
    assert_equal 4, page.all("[data-cell][data-selected]").size
    assert_selector "[data-testid=stat-count]", text: "4"
    assert_selector "[data-testid=stat-sum]", text: "19,200"     # 1200 + 1200 + 8400 + 8400
    assert_selector "[data-testid=stat-average]", text: "4,800"
    assert_equal "B1", focused_cell, "focus stays on the active cell while the range grows"
  end

  test "dragging selects a range and text cells are left out of the numbers" do
    cell("A1").drag_to(cell("C2"))
    assert_selector "[data-testid=stat-selection]", text: "A1:C2"
    assert_selector "[data-testid=stat-count]", text: "4" # A1 and A2 are text
    assert_selector "[data-testid=stat-sum]", text: "19,200"
  end

  test "a column letter selects the whole column" do
    find("[data-testid=col-B]").click
    assert_selector "[data-testid=stat-selection]", text: "B1:B12"
    assert_selector "[data-testid=stat-count]", text: "8"
  end

  test "Ctrl+C copies the range as tab-separated text" do
    cell("A1").click
    press [ :shift, :down ], [ :shift, :right ]
    text = page.evaluate_script(<<~JS)
      (() => {
        const data = new DataTransfer();
        document.activeElement.dispatchEvent(new ClipboardEvent('copy', { clipboardData: data, bubbles: true, cancelable: true }));
        return data.getData('text/plain');
      })()
    JS
    assert_equal "Rent\t1200\nSalaries\t8400", text
  end

  test "Enter edits, Enter saves and moves down" do
    cell("B1").click
    press :enter
    assert_selector "[data-testid=cell-editor]"
    assert_equal "1200", editor_value
    set_editor "1300"
    press :enter
    assert_no_selector "[data-testid=cell-editor]"
    assert_selector "[data-cell=B1]", text: "1300"
    assert_equal "B2", focused_cell
  end

  test "F2 edits and Tab saves and moves right" do
    cell("B1").click
    press :f2
    set_editor "1111"
    press :tab
    assert_selector "[data-cell=B1]", text: "1111"
    assert_equal "C1", focused_cell
  end

  test "typing a character starts over with that character" do
    cell("B1").click
    press "7"
    assert_equal "7", editor_value
    press "5", :enter
    assert_selector "[data-cell=B1]", text: "75"
  end

  test "Escape restores the old value and keeps the cell focused" do
    cell("B1").click
    press :enter
    set_editor "9999"
    press :escape
    assert_no_selector "[data-testid=cell-editor]"
    assert_selector "[data-cell=B1]", text: "1200"
    assert_equal "B1", focused_cell
    assert_equal "1200", Sheet.default.cells[0][1], "nothing was saved"
  end

  test "a number column refuses text, shows the error in the cell and keeps the editor open" do
    cell("B1").click
    press :enter
    set_editor "lots"
    press :enter
    assert_selector "[data-cell=B1] [data-testid=cell-error]", text: "Q1 must be a number."
    assert_selector "[data-testid=cell-editor]"
    assert_equal "1200", Sheet.default.cells[0][1]

    set_editor "12x"
    press :tab
    assert_selector "[data-testid=cell-editor]", wait: 1
    assert_selector "[data-cell=B1] [data-testid=cell-error]"

    set_editor "1250.5"
    assert_no_selector "[data-testid=cell-error]"
    press :enter
    assert_selector "[data-cell=B1]", text: "1250.5"
    assert_selector "[data-testid=save-status][data-state=saved]"
  end

  test "leaving the editor with bad text discards it instead of saving" do
    cell("B1").click
    press :enter
    set_editor "nope"
    cell("D5").click
    assert_no_selector "[data-testid=cell-editor]"
    assert_selector "[data-cell=B1]", text: "1200"
    assert_equal "D5", focused_cell
    assert_equal "1200", Sheet.default.cells[0][1]
  end

  test "text columns accept anything" do
    cell("F1").click
    press :enter
    set_editor "Raised to 1,300 from Q4"
    press :enter
    assert_selector "[data-cell=F1]", text: "Raised to 1,300 from Q4"
  end

  test "edits survive a reload" do
    cell("C3").click
    press :enter
    set_editor "555"
    press :tab
    cell("A5").click
    press :enter
    set_editor "Flights"
    press :enter
    assert_selector "[data-testid=save-status][data-state=saved]"

    visit "/inertia/spreadsheet"
    assert_selector "[data-cell=C3]", text: "555"
    assert_selector "[data-cell=A5]", text: "Flights"
    assert_equal "555", Sheet.default.cells[2][2]
    assert_equal "Flights", Sheet.default.cells[4][0]
  end

  test "the sum follows an edit" do
    cell("B1").click
    press [ :shift, :down ]
    assert_selector "[data-testid=stat-sum]", text: "9,600"
    press :enter
    set_editor "2000"
    press :enter
    assert_selector "[data-testid=stat-sum]", text: "10,400" # B1 now 2000, B2 8400
  end

  private

  def cell(name) = find("[data-cell=#{name}]")

  def press(*keys) = page.driver.browser.keyboard.type(*keys)

  def focused_cell = page.evaluate_script("document.activeElement.dataset.cell")

  def editor_value = find("[data-testid=cell-editor]").value

  def set_editor(text)
    page.execute_script(<<~JS, text)
      (() => {
        const input = document.querySelector('[data-testid=cell-editor]');
        input.focus();
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
        setter.call(input, arguments[0]);
        input.dispatchEvent(new Event('input', { bubbles: true }));
      })()
    JS
  end
end
