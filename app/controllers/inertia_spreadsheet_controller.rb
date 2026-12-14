# A spreadsheet page: one Sheet, edited cell by cell through Inertia.
# Each committed edit is a PATCH of one cell. The server validates number columns and answers
# with the usual Inertia redirect, and errors come back keyed "cell.<row>.<col>".
class InertiaSpreadsheetController < InertiaController
  def show
    sheet = Sheet.default
    render inertia: "spreadsheet/show", props: {
      columns: Sheet::COLUMNS,
      cells: sheet.cells,
      saved_at: sheet.updated_at.iso8601(3)
    }
  end

  def update
    sheet = Sheet.default
    row = Integer(params.require(:row), exception: false)
    col = Integer(params.require(:col), exception: false)
    error = row && col ? sheet.write_cell(row, col, params[:value]) : "Row and column must be numbers."

    if error
      redirect_to inertia_spreadsheet_path, inertia: { errors: { "cell.#{params[:row]}.#{params[:col]}" => error } }
    else
      redirect_to inertia_spreadsheet_path
    end
  end
end
