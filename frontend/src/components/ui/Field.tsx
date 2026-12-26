import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { Icon } from './Icon';
import './Field.css';

interface BaseProps {
  label: string;
  id: string;
  error?: string;
}

interface InputProps extends BaseProps, Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  icon?: string;
  trailing?: ReactNode;
}

export function InputField({ label, id, icon, trailing, error, className = '', ...props }: InputProps) {
  const inputClasses = [
    'field-input',
    icon ? 'has-icon' : '',
    trailing ? 'has-trailing' : '',
    error ? 'is-error' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <div className="field-wrap">
        {icon && <Icon name={icon} size={18} className="field-icon" />}
        <input id={id} className={inputClasses} aria-invalid={Boolean(error)} {...props} />
        {trailing && (
          <div style={{ position: 'absolute', right: '0.6rem', display: 'flex' }}>{trailing}</div>
        )}
      </div>
      {error && <span className="field-error">{error}</span>}
    </div>
  );
}

interface TextareaProps extends BaseProps, Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> {}

export function TextareaField({ label, id, error, className = '', ...props }: TextareaProps) {
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <textarea
        id={id}
        className={`field-input ${error ? 'is-error' : ''} ${className}`.trim()}
        aria-invalid={Boolean(error)}
        {...props}
      />
      {error && <span className="field-error">{error}</span>}
    </div>
  );
}

interface SelectProps extends BaseProps, Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'> {
  children: ReactNode;
}

export function SelectField({ label, id, error, className = '', children, ...props }: SelectProps) {
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <select
        id={id}
        className={`field-input ${error ? 'is-error' : ''} ${className}`.trim()}
        {...props}
      >
        {children}
      </select>
      {error && <span className="field-error">{error}</span>}
    </div>
  );
}
