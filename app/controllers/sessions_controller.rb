# Demo sign-in: no passwords, just "sign in as" a seeded user.
# Hotwire page (ERB). Used by the auth crossing demo.
class SessionsController < ApplicationController
  def new
    @users = User.order(:name)
  end

  def create
    user = User.find(params.expect(:user_id))
    reset_session # rotates the session id and CSRF token, like a real login would
    session[:user_id] = user.id
    redirect_to sign_in_path, notice: "Signed in as #{user.name}. The CSRF token was rotated."
  end

  # Called from Hotwire (Turbo form) and from React (Inertia). Inertia cannot follow a plain
  # redirect into a Hotwire page, so we use inertia_location: it redirects normal requests, and
  # answers Inertia requests with a 409 + X-Inertia-Location, which makes Inertia do a full visit.
  def destroy
    reset_session
    flash[:notice] = "Signed out. The session was reset."
    inertia_location sign_in_path
  end
end
