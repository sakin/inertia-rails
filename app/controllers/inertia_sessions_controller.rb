# Inertia page that shows the signed-in user from shared props.
class InertiaSessionsController < InertiaController
  def show
    render inertia: "session/show", props: { users: User.order(:name).map { |u| u.slice(:id, :name, :email) } }
  end
end
