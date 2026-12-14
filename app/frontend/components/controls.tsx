// Tailwind-styled form controls on top of UI SDK parts.
// UI SDK ships behavior without styles, so every look in this file is a Tailwind class.
// Plain HTML (no UI SDK equivalent): Badge, Card, Alert, Table. They are small <span>, <section>, <div> and <table> wrappers.
import type { ComponentProps, ReactNode } from 'react'
import { Button as SdkButton } from '@ui-sdk/react/button'
import { Checkbox, CheckboxIndicator } from '@ui-sdk/react/checkbox'
import { Field, FieldLabel } from '@ui-sdk/react/field'
import { Input } from '@ui-sdk/react/input'
import { Progress, ProgressIndicator, ProgressTrack } from '@ui-sdk/react/progress'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ui-sdk/react/select'
import { Textarea } from '@ui-sdk/react/textarea'
import { FieldError, type ErrorValue } from '@/components/field-error'

export const cx = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(' ')

// ---- Button (UI SDK Button) ----------------------------------------------------------
const buttonBase =
  'inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-md px-4 text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-disabled:opacity-50 data-pending:opacity-70'
const buttonVariants = {
  primary: 'bg-primary text-primary-foreground shadow-xs hover:bg-primary/90',
  secondary: 'bg-secondary text-secondary-foreground shadow-xs hover:bg-secondary/80',
  outline: 'border bg-background shadow-xs hover:bg-accent hover:text-accent-foreground',
  destructive: 'bg-destructive text-white shadow-xs hover:bg-destructive/90',
  ghost: 'hover:bg-accent hover:text-accent-foreground',
} as const

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  ...props
}: ComponentProps<typeof SdkButton> & { variant?: keyof typeof buttonVariants; size?: 'sm' | 'md' }) {
  return <SdkButton className={cx(buttonBase, buttonVariants[variant], size === 'sm' && 'h-8 px-3 text-xs', className as string)} {...props} />
}

// ---- Fields (UI SDK Field + Input / Textarea / Select / Checkbox) ----------------------
const controlBase =
  'block w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 data-invalid:border-destructive data-invalid:ring-destructive/30 disabled:opacity-50'

const labelClass = 'text-sm leading-none font-medium'

type TextFieldProps = Omit<ComponentProps<typeof Input>, 'name' | 'className'> & {
  label: ReactNode
  name?: string
  error?: ErrorValue
  errorTestId?: string
  className?: string
}

// A Field wraps label, control and a11y wiring. `invalid` comes from the Inertia error bag.
export function TextField({ label, name, error, errorTestId, className, ...inputProps }: TextFieldProps) {
  const invalid = !!(Array.isArray(error) ? error[0] : error)
  return (
    <Field name={name} invalid={invalid ? true : undefined} className="space-y-1.5">
      <FieldLabel className={labelClass}>{label}</FieldLabel>
      <Input className={cx(controlBase, 'h-9 py-1', className)} {...inputProps} />
      <FieldError message={error} testId={errorTestId} />
    </Field>
  )
}

type TextAreaFieldProps = Omit<ComponentProps<typeof Textarea>, 'name' | 'className'> & {
  label: ReactNode
  name?: string
  error?: ErrorValue
  errorTestId?: string
}

export function TextAreaField({ label, name, error, errorTestId, ...props }: TextAreaFieldProps) {
  const invalid = !!(Array.isArray(error) ? error[0] : error)
  return (
    <Field name={name} invalid={invalid ? true : undefined} className="space-y-1.5">
      <FieldLabel className={labelClass}>{label}</FieldLabel>
      <Textarea className={cx(controlBase, 'py-2')} {...props} />
      <FieldError message={error} testId={errorTestId} />
    </Field>
  )
}

type SelectFieldProps = {
  label: ReactNode
  name?: string
  items: string[]
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  error?: ErrorValue
  testId?: string
  id?: string
}

// UI SDK Select is a popup list (button + listbox), not a native <select>.
// With a `name` it submits a hidden value, so Inertia's <Form> picks it up from the FormData.
export function SelectField({ label, name, items, value, defaultValue, onValueChange, error, testId, id }: SelectFieldProps) {
  return (
    <Field name={name} className="space-y-1.5">
      <FieldLabel className={labelClass}>{label}</FieldLabel>
      <Select
        items={items}
        name={name}
        value={value}
        defaultValue={defaultValue}
        onValueChange={onValueChange ? (next) => next != null && onValueChange(next as string) : undefined}
      >
        <SelectTrigger id={id} data-testid={testId} className={cx(controlBase, 'flex h-9 items-center justify-between gap-2 py-1 text-left data-open:border-ring')}>
          <SelectValue />
          <span aria-hidden="true" className="text-muted-foreground">▾</span>
        </SelectTrigger>
        <SelectContent className="z-50 m-0 min-w-(--anchor-width) rounded-md border bg-popover p-1 text-popover-foreground shadow-md">
          {items.map((item) => (
            <SelectItem
              key={item}
              value={item}
              className="cursor-default rounded-sm px-2 py-1.5 text-sm outline-none data-highlighted:bg-accent data-selected:font-medium"
            >
              {item}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <FieldError message={error} />
    </Field>
  )
}

type CheckboxFieldProps = Omit<ComponentProps<typeof Checkbox>, 'className' | 'children'> & { label: ReactNode; className?: string }

export function CheckboxField({ label, className, ...props }: CheckboxFieldProps) {
  return (
    <label className={cx('flex items-center gap-2 text-sm font-medium', className)}>
      <Checkbox
        className="flex size-4 shrink-0 items-center justify-center rounded-[4px] border border-input bg-background shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground"
        {...props}
      >
        <CheckboxIndicator aria-hidden="true" className="text-[10px] leading-none">✓</CheckboxIndicator>
      </Checkbox>
      {label}
    </label>
  )
}

// ---- Progress (UI SDK Progress) -------------------------------------------------------
export function ProgressBar({ value, label }: { value: number; label: string }) {
  return (
    <Progress value={value} aria-label={label}>
      <ProgressTrack className="h-2 w-full overflow-hidden rounded-full bg-primary/20">
        <ProgressIndicator className="h-full bg-primary transition-all" />
      </ProgressTrack>
    </Progress>
  )
}

// ---- Plain HTML pieces (no UI SDK equivalent) ------------------------------------------
const badgeVariants = {
  default: 'bg-primary text-primary-foreground',
  secondary: 'bg-secondary text-secondary-foreground',
  outline: 'border text-foreground',
  destructive: 'bg-destructive text-white',
} as const

export function Badge({ variant = 'default', className, ...props }: ComponentProps<'span'> & { variant?: keyof typeof badgeVariants }) {
  return <span className={cx('inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap', badgeVariants[variant], className)} {...props} />
}

export function Card({ className, ...props }: ComponentProps<'section'>) {
  return <section className={cx('rounded-xl border bg-card text-card-foreground shadow-sm', className)} {...props} />
}
export function CardHeader({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cx('space-y-1.5 px-6 pt-6', className)} {...props} />
}
export function CardTitle({ className, ...props }: ComponentProps<'h2'>) {
  return <h2 className={cx('leading-none font-semibold', className)} {...props} />
}
export function CardDescription({ className, ...props }: ComponentProps<'p'>) {
  return <p className={cx('text-sm text-muted-foreground', className)} {...props} />
}
export function CardContent({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cx('px-6 py-6', className)} {...props} />
}

export function Alert({ tone = 'default', className, ...props }: ComponentProps<'div'> & { tone?: 'default' | 'success' | 'destructive' }) {
  const tones = {
    default: 'bg-card',
    success: 'border-green-300 bg-green-50 text-green-900',
    destructive: 'border-destructive/40 bg-destructive/5 text-destructive',
  }
  return <div role="alert" className={cx('rounded-lg border px-4 py-3 text-sm', tones[tone], className)} {...props} />
}

export function Table({ className, ...props }: ComponentProps<'table'>) {
  return <table className={cx('w-full caption-bottom text-sm', className)} {...props} />
}
export const Th = ({ className, ...props }: ComponentProps<'th'>) => (
  <th className={cx('h-10 px-2 text-left align-middle font-medium whitespace-nowrap', className)} {...props} />
)
export const Td = ({ className, ...props }: ComponentProps<'td'>) => <td className={cx('p-2 align-middle', className)} {...props} />
