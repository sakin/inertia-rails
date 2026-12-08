# Base controller for every Inertia (React) page in the lab.
# Inertia pages use the "inertia" layout, which loads ONLY the Inertia entrypoint.
# The Hotwire pages use the "application" layout, which loads ONLY the Hotwire entrypoint.
class InertiaController < ApplicationController
  layout "inertia"

  before_action :set_turbo_demo

  # Shared data is merged into every Inertia response (see docs/guide/shared-data.md).
  inertia_share do
    { current_user: Current.user&.slice(:id, :name, :email) }
  end

  private

  # Demo switch for the Turbo experiments. ?turbo_demo=broken leaves out the
  # turbo-visit-control meta tag in layouts/inertia.html.erb, so Turbo renders the Inertia page
  # as it did before the fix. Only the BROKEN links on the /mixed pages use it.
  def set_turbo_demo
    @turbo_demo_broken = params[:turbo_demo] == "broken"
  end
end
