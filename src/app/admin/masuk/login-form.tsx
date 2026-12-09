"use client";

import { signIn } from "@/app/admin/actions";
import { FormMessage, SubmitButton, TextInput, useActionForm } from "@/components/admin/form-controls";

export function LoginForm() {
  const { state, pending, onSubmit } = useActionForm((formData) => signIn(null, formData));
  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4">
      <FormMessage state={state} />
      <TextInput id="email" name="email" type="email" label="Email" autoComplete="email" required />
      <TextInput id="password" name="password" type="password" label="Password" autoComplete="current-password" required />
      <SubmitButton pending={pending} pendingText="Memeriksa…" className="w-full">
        Masuk
      </SubmitButton>
    </form>
  );
}
