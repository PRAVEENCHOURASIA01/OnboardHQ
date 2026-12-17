"use client";

import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/shared/form-field";
import { profileSchema, type ProfileValues } from "@/lib/validations/auth";
import { updateProfileAction } from "@/lib/actions/profile";

export function ProfileForm({ fullName, email }: { fullName: string; email: string }) {
  const [pending, startTransition] = useTransition();
  const form = useForm<ProfileValues>({ resolver: zodResolver(profileSchema), defaultValues: { full_name: fullName } });
  const { errors, isDirty } = form.formState;

  const onSubmit = form.handleSubmit((values) =>
    startTransition(async () => {
      const result = await updateProfileAction(values);
      if (!result.ok) {
        toast.error(result.error);
        if (result.fieldErrors?.full_name) form.setError("full_name", { message: result.fieldErrors.full_name });
        return;
      }
      form.reset(values);
      toast.success(result.message);
    }),
  );

  return (
    <form onSubmit={onSubmit} noValidate className="grid max-w-md gap-4 p-4">
      <FormField id="full_name" label="Full name" required error={errors.full_name?.message}>
        <Input id="full_name" aria-invalid={!!errors.full_name || undefined} {...form.register("full_name")} />
      </FormField>
      <FormField id="email" label="Email" hint="Your sign-in email is managed by an administrator.">
        <Input id="email" value={email} disabled readOnly />
      </FormField>
      <div>
        <Button type="submit" disabled={pending || !isDirty}>
          {pending && <Loader2 className="animate-spin" />}
          Save profile
        </Button>
      </div>
    </form>
  );
}
