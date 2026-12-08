// Inertia errors are string[] by default (see types/globals.d.ts). Show the first message.
export type ErrorValue = string | string[] | null | undefined

export function firstError(value: ErrorValue): string | undefined {
  return Array.isArray(value) ? value[0] : value ?? undefined
}

export function FieldError({ message, testId }: { message?: ErrorValue; testId?: string }) {
  const text = firstError(message)
  if (!text) return null
  return (
    <p role="alert" data-testid={testId} className="text-sm font-medium text-destructive">
      {text}
    </p>
  )
}
