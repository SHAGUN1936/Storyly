// Copy for /about and its tabs.

import type { InfoPageConfig } from "@/components/site/info-page";

export const aboutPage: InfoPageConfig = {
  base: "/about",
  eyebrow: "About Storyly",
  metaTitle: "About",
  title: "About Storyly",
  subtitle: "Storyly lets anyone, designer or not, make cute, animated wishes for the people they love.",
  tabs: [
    {
      path: "",
      label: "Our story",
      content: (
        <>
          <h2>Where we started</h2>
          <p>
            Storyly started from a simple observation: most wishes looked the same. A forwarded image or a copied line,
            with little that reflected the person sending it or the person receiving it.
          </p>
          <p>
            We saw an opportunity: the feelings that matter most deserve something made just for one person.
          </p>
          <h2>What we built</h2>
          <p>
            Storyly turns your photos and words into a single page, a flip book, a scrapbook, a little website, a video
            or a story, without needing Figma, code or a designer. Edit in place, choose a song and send a link.
          </p>
          <h2>What we believe</h2>
          <ul>
            <li>
              <strong>Feelings deserve motion.</strong> A still image cannot say all of it; a wish that moves can.
            </li>
            <li>
              <strong>Good design should be easy.</strong> The editor should feel as simple as posting a story, not like
              professional design software.
            </li>
            <li>
              <strong>Creators should be paid.</strong> If you design templates people use, you should earn from them.
            </li>
          </ul>
        </>
      ),
    },
    {
      path: "mission",
      label: "Mission",
      content: (
        <>
          <h2>Our mission</h2>
          <p>
            To put high-quality visual storytelling in the hands of one billion people who were told design was for
            somebody else.
          </p>
          <h2>How we measure progress</h2>
          <ul>
            <li>Pages created per month</li>
            <li>Time to first share (our target is under 60 seconds)</li>
            <li>Creator earnings paid out</li>
            <li>Satisfaction of the people who view shared pages</li>
          </ul>
          <h2>What comes next</h2>
          <p>
            More styles of wishes, and creator earnings that meaningfully support independent designers.
          </p>
        </>
      ),
    },
  ],
};
