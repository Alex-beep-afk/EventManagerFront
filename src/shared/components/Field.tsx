import { useId, type ComponentProps, type ReactNode } from 'react'

interface ControlProps {
  id: string
  'aria-invalid': boolean
  'aria-describedby': string | undefined
}

interface ShellProps {
  label: string
  errors?: string[]
  /** Aide affichée sous le champ. */
  hint?: ReactNode
  /** Occupe toute la largeur d'une grille de formulaire. */
  fullWidth?: boolean
}

/** Label + contrôle + aide + erreurs, reliés pour l'accessibilité (`htmlFor`, `aria-describedby`). */
function FieldShell({
  label,
  errors = [],
  hint,
  fullWidth = false,
  children,
}: ShellProps & { children: (control: ControlProps) => ReactNode }) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-errors`
  const hasErrors = errors.length > 0
  const describedBy = [hint !== undefined ? hintId : null, hasErrors ? errorId : null].filter(Boolean).join(' ')

  return (
    <div className={`flex min-w-0 flex-col gap-1 text-sm text-muted ${fullWidth ? 'col-span-full' : ''}`}>
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      {children({ id, 'aria-invalid': hasErrors, 'aria-describedby': describedBy || undefined })}
      {hint !== undefined && (
        <small id={hintId} className="text-xs">
          {hint}
        </small>
      )}
      {hasErrors && (
        <ul id={errorId} className="text-xs text-danger">
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

type InputFieldProps = ShellProps & Omit<ComponentProps<'input'>, 'id' | 'className'>

export function Field({ label, errors, hint, fullWidth, ...props }: InputFieldProps) {
  return (
    <FieldShell label={label} errors={errors} hint={hint} fullWidth={fullWidth}>
      {(control) => <input {...control} {...props} />}
    </FieldShell>
  )
}

type SelectFieldProps = ShellProps & Omit<ComponentProps<'select'>, 'id' | 'className'>

export function SelectField({ label, errors, hint, fullWidth, children, ...props }: SelectFieldProps) {
  return (
    <FieldShell label={label} errors={errors} hint={hint} fullWidth={fullWidth}>
      {(control) => (
        <select {...control} {...props}>
          {children}
        </select>
      )}
    </FieldShell>
  )
}

type TextareaFieldProps = ShellProps & Omit<ComponentProps<'textarea'>, 'id' | 'className'>

export function TextareaField({ label, errors, hint, fullWidth, ...props }: TextareaFieldProps) {
  return (
    <FieldShell label={label} errors={errors} hint={hint} fullWidth={fullWidth}>
      {(control) => <textarea {...control} {...props} />}
    </FieldShell>
  )
}
