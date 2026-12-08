# Base controller for every Inertia (React) page in the lab.
# Inertia pages use the "inertia" layout, which loads ONLY the Inertia entrypoint.
# The Hotwire pages use the "application" layout, which loads ONLY the Hotwire entrypoint.
class InertiaController < ApplicationController
  layout "inertia"

  # Shared data is merged into every Inertia response (see docs/guide/shared-data.md).
  inertia_share do
    { current_user: Current.user&.slice(:id, :name, :email) }
  end
end
