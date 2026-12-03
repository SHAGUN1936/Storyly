"use client";

// Moves a template to another category, straight from the list.

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { changeCategory } from "@/app/(app)/admin/_actions/templates";
import { Dropdown } from "@/components/ui/dropdown";
import { TEMPLATE_CATEGORIES } from "@/lib/constants";

export function CategoryPicker({ id, name, category }: { id: string; name: string; category: string }) {
  const [value, setValue] = useState(category);
  const [saving, startSaving] = useTransition();
  return (
    <Dropdown
      size="sm"
      label={`Category of ${name}`}
      value={value}
      // An old template can have a category that is no longer offered
      options={[...new Set<string>([...TEMPLATE_CATEGORIES, category])].map((c) => ({ value: c, label: c }))}
      className={saving ? "opacity-60" : undefined}
      onChange={(next) => {
        const before = value;
        setValue(next);
        startSaving(async () => {
          const result = await changeCategory(id, next).catch(() => null);
          if (result?.ok) return void toast.success(result.message);
          setValue(before);
          toast.error(result?.message ?? "Could not change the category");
        });
      }}
    />
  );
}
