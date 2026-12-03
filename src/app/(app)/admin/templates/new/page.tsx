import type { Metadata } from "next";
import { AdminHeader } from "@/components/admin/admin-ui";
import { NewStoryForm } from "@/components/admin/new-story-form";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = { title: "Create a template" };

export default function CreateTemplatePage() {
  return (
    <>
      <AdminHeader
        title="Create a template"
        description="Nothing to upload. Pick how the wish should feel and which pages it has, then design it in the editor."
        actions={
          <ButtonLink href="/admin/templates/import" variant="secondary">
            I have a design to import
          </ButtonLink>
        }
      />
      <NewStoryForm />
    </>
  );
}
