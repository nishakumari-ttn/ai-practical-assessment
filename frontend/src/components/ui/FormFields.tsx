import type { ReactNode } from 'react';

interface FormFieldProps {
  id: string;
  label: string;
  error?: string;
  children: ReactNode;
}

export function FormField({ id, label, error, children }: FormFieldProps) {
  return (
    <div className={`form-field${error ? ' has-error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {error ? (
        <p className="field-error" id={`${id}-error`}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

interface SelectFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
  error?: string;
  required?: boolean;
  placeholder?: string;
}

export function SelectField({
  id,
  label,
  value,
  onChange,
  options,
  error,
  required,
  placeholder,
}: SelectFieldProps) {
  return (
    <FormField id={id} label={label} error={error}>
      <select
        id={id}
        value={value}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(event) => onChange(event.target.value)}
      >
        {placeholder ? (
          <option value="" disabled>
            {placeholder}
          </option>
        ) : null}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FormField>
  );
}

interface UserSelectProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  users: Array<{ id: string; name: string; role: string }>;
  error?: string;
  required?: boolean;
  allowEmpty?: boolean;
  emptyLabel?: string;
}

export function UserSelect({
  id,
  label,
  value,
  onChange,
  users,
  error,
  required,
  allowEmpty,
  emptyLabel = 'Unassigned',
}: UserSelectProps) {
  const options = users.map((user) => ({
    value: user.id,
    label: `${user.name} (${user.role})`,
  }));

  if (allowEmpty) {
    options.unshift({ value: '', label: emptyLabel });
  }

  return (
    <SelectField
      id={id}
      label={label}
      value={value}
      onChange={onChange}
      options={options}
      error={error}
      required={required}
      placeholder={required ? 'Select a user' : undefined}
    />
  );
}

export function FormErrorSummary({ message }: { message: string }) {
  return (
    <div className="form-error-summary" role="alert">
      {message}
    </div>
  );
}
