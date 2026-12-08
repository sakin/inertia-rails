import type { Application } from '@hotwired/stimulus'
import DependentFieldsController from './dependent_fields_controller'
import LiveValidationController from './live_validation_controller'
import NestedFieldsController from './nested_fields_controller'

export function registerControllers(application: Application) {
  application.register('dependent-fields', DependentFieldsController)
  application.register('live-validation', LiveValidationController)
  application.register('nested-fields', NestedFieldsController)
}
