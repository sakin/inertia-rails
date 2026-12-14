require "test_helper"

# The spreadsheet's Inertia protocol: one PATCH per cell, errors keyed "cell.<row>.<col>".
class InertiaSpreadsheetTest < ActionDispatch::IntegrationTest
  setup { ActionController::Base.allow_forgery_protection = false }

  def inertia_headers
    { "X-Inertia" => "true", "X-Inertia-Version" => ViteRuby.digest, "Accept" => "text/html, application/xhtml+xml" }
  end

  test "the page props carry the columns and the grid" do
    get "/inertia/spreadsheet", headers: inertia_headers
    props = JSON.parse(response.body)["props"]
    assert_equal "spreadsheet/show", JSON.parse(response.body)["component"]
    assert_equal %w[Category Q1 Q2 Q3 Q4 Notes Status Priority], props["columns"].map { |c| c["label"] }
    assert_equal "Rent", props["cells"][0][0]
  end

  test "a valid edit is saved and redirects back" do
    patch "/inertia/spreadsheet", params: { row: 0, col: 1, value: "1300" }, headers: inertia_headers
    assert_redirected_to "/inertia/spreadsheet"
    assert_equal "1300", Sheet.default.cells[0][1]
  end

  test "text in a number column is refused with an error keyed by cell, and nothing is saved" do
    patch "/inertia/spreadsheet", params: { row: 0, col: 1, value: "lots" }, headers: inertia_headers
    assert_redirected_to "/inertia/spreadsheet"
    get "/inertia/spreadsheet", headers: inertia_headers
    assert_equal "Q1 must be a number.", JSON.parse(response.body)["props"]["errors"]["cell.0.1"]
    assert_equal "1200", Sheet.default.cells[0][1]
  end

  test "the props carry the select columns with their options" do
    get "/inertia/spreadsheet", headers: inertia_headers
    columns = JSON.parse(response.body)["props"]["columns"]
    assert_equal [ "Status", "select", [ "Planned", "In progress", "Done", "Blocked" ] ], columns[6].values_at("label", "type", "options")
    assert_equal [ "Priority", "select", %w[Low Medium High] ], columns[7].values_at("label", "type", "options")
  end

  test "a select value that is not in the column's list is refused with an error keyed by cell" do
    patch "/inertia/spreadsheet", params: { row: 0, col: 6, value: "Finished" }, headers: inertia_headers
    get "/inertia/spreadsheet", headers: inertia_headers
    assert_equal "Status must be one of Planned, In progress, Done, Blocked.", JSON.parse(response.body)["props"]["errors"]["cell.0.6"]
    assert_equal "Done", Sheet.default.cells[0][6]
  end

  test "a valid select value is saved" do
    patch "/inertia/spreadsheet", params: { row: 0, col: 7, value: "High" }, headers: inertia_headers
    assert_equal "High", Sheet.default.cells[0][7]
  end

  test "a partial reload returns only the requested props" do
    get "/inertia/spreadsheet", headers: inertia_headers.merge(
      "X-Inertia-Partial-Component" => "spreadsheet/show", "X-Inertia-Partial-Data" => "saved_at"
    )
    props = JSON.parse(response.body)["props"]
    assert props.key?("saved_at")
    assert_not props.key?("cells")
  end
end
