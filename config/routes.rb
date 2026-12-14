Rails.application.routes.draw do
  root "lab#index"

  get "up" => "rails/health#show", as: :rails_health_check
  get "favicon.ico", to: redirect("/icon.svg")

  # Demo session (Hotwire pages)
  get "sign-in", to: "sessions#new", as: :sign_in
  post "sign-in", to: "sessions#create"
  delete "sign-out", to: "sessions#destroy", as: :sign_out

  # Inertia (React) pages
  scope "/inertia", as: :inertia do
    get "contacts/new-live", to: "inertia_contacts#new_live", as: :new_live_contact
    resources :contacts, controller: "inertia_contacts" do
      post :add_address, on: :member
    end
    get "session", to: "inertia_sessions#show", as: :session
    get "flash", to: "inertia_flash#show", as: :flash
    get "spreadsheet", to: "inertia_spreadsheet#show", as: :spreadsheet
    patch "spreadsheet", to: "inertia_spreadsheet#update"
    get "live-contacts", to: "inertia_live#show", as: :live_contacts
    post "live-contacts", to: "inertia_live#create"
    post "flash", to: "inertia_flash#create"
    post "flash/fixed", to: "inertia_flash#create_fixed", as: :flash_fixed
  end

  # Hotwire (ERB + Turbo) pages
  scope "/hotwire", as: :hotwire do
    resources :contacts, controller: "hotwire_contacts" do
      collection { get :validate }
      get :frame, on: :member
    end
  end

  # Boundary experiments
  scope "/mixed", as: :mixed, controller: "mixed" do
    get "/", action: :index, as: ""
    get "turbo-drive", action: :turbo_drive, as: :turbo_drive
    post "flash", action: :turbo_flash_post, as: :turbo_flash
    get "frames", action: :frames, as: :frames
    get "inertia-in-hotwire-layout", action: :inertia_in_hotwire, as: :inertia_in_hotwire
    get "css-broken", action: :css_broken, as: :css_broken
    get "css-fixed", action: :css_fixed, as: :css_fixed
    get "back-forward", action: :back_forward, as: :back_forward
    get "csrf", action: :csrf, as: :csrf
    get "csrf-broken", action: :csrf_broken, as: :csrf_broken
    post "echo", action: :echo, as: :echo
    get "live-updates", action: :live_updates, as: :live_updates
    post "live-updates/add", action: :live_add, as: :live_add
  end
end
