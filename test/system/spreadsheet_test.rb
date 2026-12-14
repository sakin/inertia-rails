require "application_system_test_case"

# The spreadsheet page: UI SDK createGridFocus, createCellRange and createInlineEdit, saved through Inertia.
# Sample data (see Sheet::SEED): G is Status (a select), H is Priority (a select with a different list). B1 = 1200 (Rent Q1), B2 = 8400 (Salaries Q1), C1 = 1200, C2 = 8400.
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

  # ---- select cells (Excel data validation lists) ----

  test "only the active select cell shows a dropdown arrow" do
    assert_no_selector "[data-testid=select-arrow]"
    cell("A1").click
    assert_no_selector "[data-testid=select-arrow]"
    cell("G1").click
    assert_selector "[data-cell=G1] [data-testid=select-arrow]"
    press :down
    assert_no_selector "[data-cell=G1] [data-testid=select-arrow]"
    assert_selector "[data-cell=G2] [data-testid=select-arrow]"
  end

  test "Alt+Down opens the list under the cell, arrows move the highlight, Enter picks, and the grid works again" do
    cell("G3").click # In progress
    press [ :alt, :down ]
    assert_selector "[data-testid=select-list] [role=option]", count: 4
    assert_equal %w[Planned In\ progress Done Blocked], page.all("[data-testid=select-list] [role=option]").map(&:text)
    assert_selector "[role=option][data-highlighted]", text: "In progress"
    list_top = page.evaluate_script("document.querySelector('[data-testid=select-list]').getBoundingClientRect().top")
    cell_bottom = page.evaluate_script("document.querySelector('[data-cell=G3]').getBoundingClientRect().bottom")
    assert_in_delta cell_bottom, list_top, 4, "the list opens right under the cell"

    press :down, :down
    assert_selector "[role=option][data-highlighted]", text: "Blocked"
    press :enter
    assert_no_selector "[data-testid=select-list]"
    assert_selector "[data-cell=G3]", text: "Blocked"
    assert_equal "G3", focused_cell, "focus returns to the cell"
    assert_selector "[data-testid=save-status][data-state=saved]"

    press :down # normal grid keys again
    assert_equal "G4", focused_cell
    press :right
    assert_equal "H4", focused_cell
  end

  test "Enter and F2 open the list too (a typed character starts the text editor instead)" do
    cell("H1").click
    press :enter
    assert_selector "[data-testid=select-list] [role=option]", count: 3
    assert_equal %w[Low Medium High], page.all("[data-testid=select-list] [role=option]").map(&:text), "Priority has its own list"
    press :escape
    assert_no_selector "[data-testid=select-list]"
    press :f2
    assert_selector "[data-testid=select-list]"
    press :escape
    assert_no_selector "[data-testid=cell-editor]"
  end

  test "clicking the arrow opens the list and clicking an option picks it" do
    cell("G1").click
    find("[data-cell=G1] [data-testid=select-arrow]").click
    assert_selector "[data-testid=select-list]"
    find("[data-testid=select-list] [role=option]", text: "Planned").click
    assert_no_selector "[data-testid=select-list]"
    assert_selector "[data-cell=G1]", text: "Planned"
    assert_equal "G1", focused_cell
    assert_selector "[data-testid=save-status][data-state=saved]"
    assert_equal "Planned", Sheet.default.cells[0][6]
  end

  test "Escape closes the list without changing the cell, and focus is back on the cell" do
    cell("G1").click
    press [ :alt, :down ]
    press :down
    press :escape
    assert_no_selector "[data-testid=select-list]"
    assert_selector "[data-cell=G1]", text: "Done"
    assert_equal "G1", focused_cell
    assert_equal "Done", Sheet.default.cells[0][6]
    press :right
    assert_equal "H1", focused_cell
  end

  test "typing an option in any case sets it with the option's own spelling" do
    cell("G1").click
    press "i"
    assert_equal "i", editor_value
    set_editor "iN pRoGrEsS"
    press :enter
    assert_selector "[data-cell=G1]", text: "In progress"
    assert_equal "In progress", Sheet.default.cells[0][6]
    assert_equal "G2", focused_cell
  end

  test "typing something that is not in the list shows an error in the cell and keeps the old value" do
    cell("G1").click
    press "x"
    set_editor "Finished"
    press :enter
    assert_selector "[data-cell=G1] [data-testid=cell-error]", text: "Status must be one of Planned, In progress, Done, Blocked."
    assert_selector "[data-testid=cell-editor]"
    assert_equal "Done", Sheet.default.cells[0][6]
    press :tab
    assert_selector "[data-testid=cell-editor]", wait: 1
    press :escape
    assert_no_selector "[data-testid=cell-editor]"
    assert_no_selector "[data-testid=cell-error]"
    assert_selector "[data-cell=G1]", text: "Done"
  end

  test "an emptied select cell is saved as blank (there is no Delete key for cells yet)" do
    cell("H1").click
    press "x"
    set_editor ""
    press :enter
    assert_no_selector "[data-testid=cell-error]"
    assert_selector "[data-testid=save-status][data-state=saved]"
    assert_equal "", Sheet.default.cells[0][7]
  end

  test "a select value survives a reload" do
    cell("H2").click # High
    press [ :alt, :down ]
    press :up, :up
    press :enter
    assert_selector "[data-testid=save-status][data-state=saved]"
    visit "/inertia/spreadsheet"
    assert_selector "[data-cell=H2]", text: "Low"
    assert_equal "Low", Sheet.default.cells[1][7]
  end

  test "a range over select cells selects and copies the option text" do
    cell("G1").click
    press [ :shift, :down ], [ :shift, :right ]
    assert_selector "[data-testid=stat-selection]", text: "G1:H2"
    assert_equal 4, page.all("[data-cell][data-selected]").size
    assert_selector "[data-testid=stat-count]", text: "0"
    text = page.evaluate_script(<<~JS)
      (() => {
        const data = new DataTransfer();
        document.activeElement.dispatchEvent(new ClipboardEvent('copy', { clipboardData: data, bubbles: true, cancelable: true }));
        return data.getData('text/plain');
      })()
    JS
    assert_equal "Done\tLow\nDone\tHigh", text
  end

  test "when the server refuses a picked option, the cell shows the error and goes back to the old value" do
    # The page's own check passes (Planned is in its list). Only the server's check is made to disagree.
    refuse = ->(col, text) { col == 6 && text == "Planned" ? "Status must be one of the server's list." : nil }
    with_server_check(refuse) do
      cell("G1").click # Done
      press [ :alt, :down ]
      press :up, :up, :up, :enter # Planned
      assert_selector "[data-cell=G1] [data-testid=cell-error]", text: "server's list"
      assert_selector "[data-cell=G1]", text: "Done"
      assert_selector "[data-testid=save-status][data-state=error]"
    end
    assert_equal "Done", Sheet.default.cells[0][6]
  end

  test "the list does not start a range drag or a text edit from inside it" do
    cell("G1").click
    press [ :alt, :down ]
    find("[data-testid=select-list] [role=option]", text: "Blocked").double_click
    assert_no_selector "[data-testid=cell-editor]"
    assert_selector "[data-cell=G1]", text: "Blocked"
    assert_no_selector "[data-cell][data-selected]"
  end

  test "with the list open, one click on another cell closes it and selects that cell" do
    cell("G1").click
    press [ :alt, :down ]
    assert_selector "[data-testid=select-list]"
    cell("B3").click
    assert_no_selector "[data-testid=select-list]"
    assert_equal "B3", focused_cell
    assert_equal "Done", Sheet.default.cells[0][6], "nothing was picked"
    press :down
    assert_equal "B4", focused_cell
  end

  private

  # minitest/mock is not available, so swap Sheet.column_error by hand. The browser's Puma server runs in this process.
  def with_server_check(replacement)
    original = Sheet.method(:column_error)
    Sheet.define_singleton_method(:column_error) { |col, text| replacement.call(col, text) }
    yield
  ensure
    Sheet.define_singleton_method(:column_error, original)
  end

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
