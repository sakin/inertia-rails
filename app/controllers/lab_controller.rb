# The Hotwire landing page: an index of every experiment.
class LabController < ApplicationController
  def index
    @contacts_count = Contact.count
  end
end
