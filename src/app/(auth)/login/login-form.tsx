"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Loader2, PlayCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/shared/form-field";
import { loginSchema } from "@/lib/validations/auth";
import { signIn } from "@/lib/actions/auth";

type LoginInput = { email: string; password: string };

interface LoginFormProps {
  next?: string;
  /** Public demo credentials (demo deployments only). */
  demo?: LoginInput;
}

export function LoginForm({ next, demo }: LoginFormProps) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const form = useForm<LoginInput>({ resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "" } });
  const { errors } = form.formState;

  const submit = (values: LoginInput) => {
    setError(null);
    startTransition(async () => {
      // On success the action redirects; it only returns on failure.
      const result = await signIn(values, next);
      if (result && !result.ok) setError(result.error);
    });
  };
  const onSubmit = form.handleSubmit(submit);

  const signInAsDemo = () => {
    if (!demo) return;
    form.reset(demo);
    submit(demo);
  };

  return (
    <form onSubmit={onSubmit} noValidate className="mt-6 grid gap-4">
      {demo && (
        <div className="bg-primary/5 border-primary/20 rounded-lg border p-3">
          <p className="text-sm font-medium">Exploring the public demo?</p>
          <p className="text-muted-foreground mt-0.5 text-xs">
            Sign in as <span className="text-foreground font-medium">{demo.email}</span>. Fictional data, shared with every visitor and
            reset nightly.
          </p>
          <Button type="button" variant="outline" className="mt-3 w-full" onClick={signInAsDemo} disabled={pending}>
            <PlayCircle />
            Sign in as demo user
          </Button>
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="border-destructive/30 bg-destructive/5 text-destructive flex items-start gap-2 rounded-lg border px-3 py-2 text-sm"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          {error}
        </div>
      )}
      <FormField id="email" label="Email" error={errors.email?.message}>
        <Input id="email" type="email" autoComplete="email" autoFocus aria-invalid={!!errors.email} {...form.register("email")} />
      </FormField>
      <FormField id="password" label="Password" error={errors.password?.message}>
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          aria-invalid={!!errors.password}
          {...form.register("password")}
        />
      </FormField>
      <Button type="submit" size="lg" className="mt-1 w-full" disabled={pending}>
        {pending && <Loader2 className="animate-spin" />}
        Sign in
      </Button>
    </form>
  );
}
