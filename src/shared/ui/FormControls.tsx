import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react';
import { cn } from '../lib';

interface FieldWrapProps {
  label: string;
  error?: string;
  hint?: ReactNode;
  children: (id: string, describedBy?: string) => ReactNode;
  className?: string;
}

export function FormField({ label, error, hint, children, className }: FieldWrapProps) {
  const id = useId();
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined;
  return (
    <div className={cn('form-field', error && 'form-field--error', className)}>
      <label htmlFor={id}>{label}</label>
      {children(id, describedBy)}
      {error ? (
        <span id={`${id}-err`} className="form-field__error" role="alert">
          {error}
        </span>
      ) : (
        hint && (
          <span id={`${id}-hint`} className="form-field__hint">
            {hint}
          </span>
        )
      )}
    </div>
  );
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string; hint?: ReactNode };

export const TextInput = forwardRef<HTMLInputElement, InputProps>(function TextInput({ label, error, hint, className, ...rest }, ref) {
  return (
    <FormField label={label} error={error} hint={hint} className={className}>
      {(id, describedBy) => <input ref={ref} id={id} className="input" aria-invalid={!!error} aria-describedby={describedBy} {...rest} />}
    </FormField>
  );
});

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  error?: string;
  hint?: ReactNode;
  options: ReadonlyArray<{ value: string; label: string }>;
};

export const SelectInput = forwardRef<HTMLSelectElement, SelectProps>(function SelectInput({ label, error, hint, options, className, ...rest }, ref) {
  return (
    <FormField label={label} error={error} hint={hint} className={className}>
      {(id, describedBy) => (
        <select ref={ref} id={id} className="input" aria-invalid={!!error} aria-describedby={describedBy} {...rest}>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      )}
    </FormField>
  );
});
