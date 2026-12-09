"use client";

import { useFormStatus } from "react-dom";
import { useState, useTransition } from "react";
import type { FormEvent, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const fieldClasses = (invalid?: boolean) =>
  cn(
    "block w-full rounded-xl border bg-white px-4 text-sm text-night focus:border-night focus:outline-none focus:ring-2 focus:ring-brand/40",
    invalid ? "border-red-600" : "border-paper-line",
  );

function FieldShell({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-sm font-medium text-red-700">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1 text-xs text-mute">{hint}</p>
      ) : null}
    </div>
  );
}

export function TextInput({ label, hint, error, id, ...props }: InputHTMLAttributes<HTMLInputElement> & { id: string; label: string; hint?: string; error?: string }) {
  return (
    <FieldShell id={id} label={label} hint={hint} error={error}>
      <input id={id} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined} className={cn(fieldClasses(Boolean(error)), "h-11")} {...props} />
    </FieldShell>
  );
}

export function SelectInput({
  label,
  hint,
  error,
  id,
  options,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { id: string; label: string; hint?: string; error?: string; options: Array<{ value: string; label: string }> }) {
  return (
    <FieldShell id={id} label={label} hint={hint} error={error}>
      <select id={id} aria-invalid={error ? true : undefined} className={cn(fieldClasses(Boolean(error)), "h-11")} {...props}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}

export function TextArea({ label, hint, error, id, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & { id: string; label: string; hint?: string; error?: string }) {
  return (
    <FieldShell id={id} label={label} hint={hint} error={error}>
      <textarea id={id} aria-invalid={error ? true : undefined} className={cn(fieldClasses(Boolean(error)), "py-3")} {...props} />
    </FieldShell>
  );
}

export function SubmitButton({
  children,
  pendingText = "Menyimpan…",
  variant = "primary",
  className,
  pending: pendingProp,
}: {
  children: ReactNode;
  pendingText?: string;
  variant?: "primary" | "dark" | "outline-dark";
  className?: string;
  pending?: boolean;
}) {
  const { pending: formPending } = useFormStatus();
  const pending = pendingProp ?? formPending;
  return (
    <button type="submit" disabled={pending} className={cn(buttonClasses(variant), className)}>
      {pending ? pendingText : children}
    </button>
  );
}

/**
 * Sends a form to a Server Action WITHOUT React's automatic reset,
 * so the admin's typed values aren't lost when there's an error.
 */
export function useActionForm<State>(action: (formData: FormData) => Promise<State>) {
  const [state, setState] = useState<State | null>(null);
  const [pending, startTransition] = useTransition();
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      setState(await action(formData));
    });
  };
  return { state, pending, onSubmit };
}

export function FormMessage({ state }: { state: { ok: boolean; message: string } | null }) {
  if (!state) return null;
  return (
    <p
      role={state.ok ? "status" : "alert"}
      className={cn(
        "rounded-xl border px-4 py-3 text-sm font-medium",
        state.ok ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-800",
      )}
    >
      {state.message}
    </p>
  );
}
