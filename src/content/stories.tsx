// Copy for /stories, the Feedback page. One tab, so no tab bar is shown.

import { FeedbackForm } from "@/components/site/feedback-form";
import type { InfoPageConfig } from "@/components/site/info-page";
import { Card } from "@/components/ui/card";

export const storiesPage: InfoPageConfig = {
  base: "/stories",
  eyebrow: "Feedback",
  metaTitle: "Feedback",
  title: "Tell us what you think",
  subtitle: "Share how you used Storyly, report a problem or suggest something new.",
  tabs: [
    {
      path: "",
      label: "Feedback",
      layout: "centered",
      content: (
        <Card className="not-prose">
          <FeedbackForm context="From the Feedback page" />
        </Card>
      ),
    },
  ],
};
