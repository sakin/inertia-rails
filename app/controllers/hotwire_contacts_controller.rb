# Hotwire (ERB + Turbo) side of the same Contact resource.
# Turbo expects failed submissions to come back as 422 HTML, and it can answer with
# Turbo Stream responses for in-place updates. See the Hotwire section of FINDINGS.md.
class HotwireContactsController < ApplicationController
  before_action :set_contact, only: %i[show edit update destroy frame]

  def index
    @contacts = Contact.newest_first.includes(:addresses, avatar_attachment: :blob)
  end

  def show; end

  # Turbo Frame fragment. The caller picks the frame id with ?frame_id=, and it must match the frame on its page.
  def frame
    frame_id = params[:frame_id].presence || "contact_preview"
    render partial: "hotwire_contacts/frame", locals: { contact: @contact, frame_id: frame_id }, layout: false
  end

  def new
    @contact = Contact.new(kind: "person")
    @contact.addresses.build
  end

  def create
    @contact = Contact.new(contact_params)

    if @contact.save
      redirect_to hotwire_contact_path(@contact), notice: "Contact “#{@contact.name}” created."
    else
      render :new, status: :unprocessable_entity
    end
  end

  def edit
    @contact.addresses.build if @contact.addresses.empty?
  end

  def update
    if @contact.update(contact_params)
      respond_to do |format|
        format.turbo_stream do
          flash.now[:notice] = "Contact “#{@contact.name}” saved."
          render turbo_stream: [
            turbo_stream.replace("contact_summary", partial: "hotwire_contacts/summary", locals: { contact: @contact }),
            turbo_stream.update("flash", partial: "shared/flash")
          ]
        end
        format.html { redirect_to hotwire_contact_path(@contact), notice: "Contact “#{@contact.name}” saved." }
      end
    else
      render :edit, status: :unprocessable_entity
    end
  end

  def destroy
    name = @contact.name
    @contact.destroy!

    respond_to do |format|
      format.turbo_stream do
        flash.now[:notice] = "Deleted “#{name}”."
        render turbo_stream: [
          turbo_stream.remove(helpers.dom_id(@contact)),
          turbo_stream.update("flash", partial: "shared/flash")
        ]
      end
      format.html { redirect_to hotwire_contacts_path, notice: "Deleted “#{name}”." }
    end
  end

  # Live validation endpoint. The Stimulus controller calls it on input and gets back a Turbo Stream.
  def validate
    field = params[:field].to_s
    contact = Contact.new(contact_params.except(:avatar))
    contact.valid?
    message = contact.errors[field].first.to_s
    render turbo_stream: turbo_stream.update("#{field}-error", message), content_type: "text/vnd.turbo-stream.html"
  end

  private

  def set_contact
    @contact = Contact.includes(:addresses, avatar_attachment: :blob).find(params[:id])
  end

  def contact_params
    params.fetch(:contact, {}).permit(
      :name, :email, :phone, :kind, :company, :vip, :notes, :avatar,
      addresses_attributes: %i[id label street city postcode _destroy]
    )
  end
end
