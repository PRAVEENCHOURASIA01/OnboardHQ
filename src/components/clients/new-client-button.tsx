"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ClientFormDialog } from "./client-form-dialog";
import type { Manager } from "@/types/domain";

/** "Add client" button; also opens when the URL carries ?new=1 (from empty states). */
export function NewClientButton({ managers, currentUserId }: { managers: Manager[]; currentUserId: string }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(searchParams.get("new") === "1");

  const onOpenChange = (o: boolean) => {
    setOpen(o);
    if (!o && searchParams.get("new")) {
      const next = new URLSearchParams(searchParams.toString());
      next.delete("new");
      router.replace(next.size ? `${pathname}?${next}` : pathname, { scroll: false });
    }
  };

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus /> Add client
      </Button>
      <ClientFormDialog open={open} onOpenChange={onOpenChange} managers={managers} defaultManagerId={currentUserId} />
    </>
  );
}
