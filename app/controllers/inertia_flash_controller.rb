# Flash and navigation crossing demo, Inertia side.
class InertiaFlashController < InertiaController
  # BROKEN DEMO: an Inertia form posts here and we redirect to a Hotwire page.
  # Inertia's XHR gets a 200 HTML page back, which is not an Inertia response,
  # so Inertia shows that page in a dialog instead of navigating.
  def create
    flash[:notice] = "Flash set by an INERTIA controller, shown on a HOTWIRE page."
    redirect_to mixed_path
  end

  # FIX: same flash, but answer with inertia_location. Inertia then does a real browser visit.
  def create_fixed
    flash[:notice] = "Flash set by an INERTIA controller, shown on a HOTWIRE page."
    inertia_location mixed_path
  end

  def show
    render inertia: "flash/show"
  end
end
