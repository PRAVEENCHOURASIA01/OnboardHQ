"use client";

import { useState, useTransition, type TransitionStartFunction } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/shared/form-field";
import { AppSelect } from "@/components/shared/app-select";
import { clientFormSchema, type ClientFormInput, type ClientFormValues } from "@/lib/validations/client";
import { createClientAction, updateClientAction } from "@/lib/actions/clients";
import { todayISO } from "@/lib/dates";
import type { ClientRow, Manager } from "@/types/domain";

const BUSINESS_TYPES = [
  "Fashion & Apparel",
  "Beauty & Personal Care",
  "Food & Beverage",
  "Home & Living",
  "Consumer Electronics",
  "Health & Fitness",
  "Jewellery & Accessories",
  "Kids & Baby",
  "Pet Supplies",
  "Outdoor & Sports",
  "Grocery & Organic",
  "Furniture",
  "Other",
];

function defaults(client?: ClientRow, defaultManagerId?: string): ClientFormInput {
  return {
    brand_name: client?.brand_name ?? "",
    contact_person: client?.contact_person ?? "",
    email: client?.email ?? "",
    phone: client?.phone ?? "",
    website: client?.website ?? "",
    business_type: client?.business_type ?? "",
    assigned_manager_id: client ? (client.assigned_manager_id ?? "") : (defaultManagerId ?? ""),
    start_date: client?.start_date ?? todayISO(),
    target_completion_date: client?.target_completion_date ?? "",
    notes: client?.notes ?? "",
  };
}

function ClientFormDialogBody({
  pending,
  startTransition,
  onOpenChange,
  managers,
  client,
  defaultManagerId,
}: {
  pending: boolean;
  startTransition: TransitionStartFunction;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  managers: Manager[];
  client?: ClientRow;
  defaultManagerId?: string;
}) {
  const router = useRouter();
  const isEdit = Boolean(client);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<ClientFormInput, unknown, ClientFormValues>({
    resolver: zodResolver(clientFormSchema),
    defaultValues: defaults(client, defaultManagerId),
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    startTransition(async () => {
      const result = isEdit ? await updateClientAction(client!.id, values) : await createClientAction(values);
      if (!result.ok) {
        setFormError(result.error);
        Object.entries(result.fieldErrors ?? {}).forEach(([k, message]) => form.setError(k as keyof ClientFormInput, { message }));
        return;
      }
      onOpenChange(false);
      if (!isEdit && result.data && typeof result.data === "object" && "id" in result.data) {
        const id = (result.data as { id: string }).id;
        toast.success(result.message, { action: { label: "Open", onClick: () => router.push(`/clients/${id}`) } });
      } else {
        toast.success(result.message);
      }
    });
  });

  const field = (name: keyof ClientFormInput) => ({
    id: `client-${name}`,
    "aria-invalid": !!errors[name] || undefined,
    ...form.register(name),
  });

  return (
    <>
      <DialogHeader>
        <DialogTitle>{isEdit ? "Edit client" : "Add client"}</DialogTitle>
        <DialogDescription>
          {isEdit
            ? "Update the brand's details. Status is changed from the client page."
            : "A default 8-stage onboarding checklist is created automatically."}
        </DialogDescription>
      </DialogHeader>

      <form id="client-form" onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
        {formError && (
          <p
            role="alert"
            className="border-destructive/30 bg-destructive/5 text-destructive rounded-lg border px-3 py-2 text-sm sm:col-span-2"
          >
            {formError}
          </p>
        )}
        <FormField id="client-brand_name" label="Brand name" required error={errors.brand_name?.message}>
          <Input placeholder="e.g. Northwind Apparel" autoFocus {...field("brand_name")} />
        </FormField>
        <FormField id="client-contact_person" label="Contact person" required error={errors.contact_person?.message}>
          <Input placeholder="Full name" {...field("contact_person")} />
        </FormField>
        <FormField id="client-email" label="Email" required error={errors.email?.message}>
          <Input type="email" placeholder="name@brand.com" {...field("email")} />
        </FormField>
        <FormField id="client-phone" label="Phone number" error={errors.phone?.message}>
          <Input type="tel" placeholder="+91 98200 11201" {...field("phone")} />
        </FormField>
        <FormField id="client-website" label="Website" error={errors.website?.message}>
          <Input placeholder="brand.com" {...field("website")} />
        </FormField>
        <FormField id="client-business_type" label="Business type" error={errors.business_type?.message}>
          <Controller
            control={form.control}
            name="business_type"
            render={({ field: f }) => (
              <AppSelect
                id="client-business_type"
                value={f.value ?? ""}
                onValueChange={f.onChange}
                emptyLabel="Not specified"
                options={BUSINESS_TYPES.map((t) => ({ value: t, label: t }))}
              />
            )}
          />
        </FormField>
        <FormField id="client-assigned_manager_id" label="Assigned manager" error={errors.assigned_manager_id?.message}>
          <Controller
            control={form.control}
            name="assigned_manager_id"
            render={({ field: f }) => (
              <AppSelect
                id="client-assigned_manager_id"
                value={f.value ?? ""}
                onValueChange={f.onChange}
                emptyLabel="Unassigned"
                options={managers.map((m) => ({ value: m.id, label: m.full_name }))}
              />
            )}
          />
        </FormField>
        <div className="grid grid-cols-2 gap-3">
          <FormField id="client-start_date" label="Start date" required error={errors.start_date?.message}>
            <Input type="date" {...field("start_date")} />
          </FormField>
          <FormField id="client-target_completion_date" label="Target date" error={errors.target_completion_date?.message}>
            <Input type="date" {...field("target_completion_date")} />
          </FormField>
        </div>
        <FormField id="client-notes" label="Notes" error={errors.notes?.message} className="sm:col-span-2">
          <Textarea rows={3} placeholder="Context for the onboarding team…" {...field("notes")} />
        </FormField>
      </form>

      <DialogFooter>
        <Button variant="outline" type="button" onClick={() => onOpenChange(false)} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" form="client-form" disabled={pending}>
          {pending && <Loader2 className="animate-spin" />}
          {isEdit ? "Save changes" : "Add client"}
        </Button>
      </DialogFooter>
    </>
  );
}

/** The form mounts only while open, so every opening starts from fresh values. */
export function ClientFormDialog(props: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  managers: Manager[];
  client?: ClientRow;
  defaultManagerId?: string;
}) {
  const [pending, startTransition] = useTransition();
  return (
    <Dialog open={props.open} onOpenChange={(o) => !pending && props.onOpenChange(o)}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        {props.open && <ClientFormDialogBody {...props} pending={pending} startTransition={startTransition} />}
      </DialogContent>
    </Dialog>
  );
}
