// The inputs for each kind of website content. Used by both the "Add" form and every edit form,
// so the two always match. Pass the saved item to pre-fill an edit form.

import { Field, Input, Textarea } from "@/components/ui/form-controls";

type Faq = { question: string; answer: string; order: number; published: boolean };

function OrderField({ value }: { value?: number }) {
  return (
    <Field label="Order" hint="Lower shows first">
      <Input name="order" type="number" min={0} max={999} defaultValue={value ?? 0} className="w-24" />
    </Field>
  );
}

function PublishedField({ value }: { value?: boolean }) {
  return (
    <label className="flex items-center gap-2 pt-7 text-sm text-zinc-700">
      <input type="checkbox" name="published" defaultChecked={value ?? true} className="size-4 accent-zinc-900" />
      Show on website
    </label>
  );
}

export function FaqFields({ item }: { item?: Faq }) {
  return (
    <div className="grid gap-4">
      <Field label="Question">
        <Input name="question" defaultValue={item?.question} required maxLength={200} />
      </Field>
      <Field label="Answer">
        <Textarea name="answer" defaultValue={item?.answer} required maxLength={1000} rows={3} />
      </Field>
      <div className="flex flex-wrap gap-6">
        <OrderField value={item?.order} />
        <PublishedField value={item?.published} />
      </div>
    </div>
  );
}
