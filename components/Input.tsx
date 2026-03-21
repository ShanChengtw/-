import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

export const Input: React.FC<InputProps> = ({ label, error, className, ...props }) => {
  return (
    <div className="w-full">
      <label className="block text-sm font-medium text-foreground mb-1">
        {label}
      </label>
      <input
        className={`w-full px-4 py-2 rounded-lg border focus:ring-2 focus:ring-ring focus:outline-none transition-colors ${
          error ? 'border-destructive bg-destructive/10' : 'border-input bg-card'
        } ${className}`}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
    </div>
  );
};

interface TextAreaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
}

export const TextArea: React.FC<TextAreaProps> = ({ label, className, ...props }) => {
  return (
    <div className="w-full">
      <label className="block text-sm font-medium text-foreground mb-1">
        {label}
      </label>
      <textarea
        className={`w-full px-4 py-2 rounded-lg border border-input focus:ring-2 focus:ring-ring focus:outline-none transition-colors bg-card ${className}`}
        {...props}
      />
    </div>
  );
};