"use client";

// The frame of the sign-in, sign-up and password screens: a dark brand panel on the left, the content on the right.

import { Check } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { StorylyLogo } from "@/components/brand/logo";
import { MiniPage } from "@/components/site/landing/mini-pages";
import { RevealWords } from "@/components/ui/motion";

const EASE = [0.2, 0.7, 0.2, 1] as const;

/** The form's parts come in one after another. Give each part variants={AUTH_ITEM}. */
const STAGGER = { hidden: {}, shown: { transition: { staggerChildren: 0.07, delayChildren: 0.25 } } };
export const AUTH_ITEM = {
  hidden: { opacity: 0, y: 16 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } },
};

const HIGHLIGHTS = [
  "Professionally designed templates for every occasion",
  "Your own link and QR code for every page",
  "Edit any time. Changes go live instantly",
];

export function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative isolate hidden flex-col overflow-hidden bg-zinc-950 p-12 text-white lg:flex">
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_30%_0%,rgba(255,255,255,.14),transparent)]"
        />
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgba(255,255,255,.05)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,.05)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_top_left,black_20%,transparent_65%)] bg-[size:56px_56px]"
        />
        <Link href="/" aria-label="Storyly home">
          <StorylyLogo inverted />
        </Link>

        <div className="mt-16 max-w-md">
          <h2 className="font-display text-4xl leading-[1.08] font-semibold">
            <RevealWords text="Pages people" /> <RevealWords text="remember." delay={0.2} className="text-zinc-500" />
          </h2>
          <ul className="mt-8 space-y-4">
            {HIGHLIGHTS.map((item, i) => (
              <motion.li
                key={item}
                className="flex gap-3 text-zinc-300"
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6, delay: 0.45 + i * 0.1, ease: EASE }}
              >
                <Check size={20} className="mt-0.5 shrink-0 text-white" aria-hidden />
                {item}
              </motion.li>
            ))}
          </ul>
        </div>

        {/* A small fan of page designs rising from the bottom edge */}
        <div className="relative mt-auto -mb-28 h-64">
          {(
            [
              { design: "birthday", x: -70, r: -9 },
              { design: "couple", x: 70, r: 9 },
              { design: "wedding", x: 0, r: 0 },
            ] as const
          ).map(({ design, x, r }, i) => (
            <motion.div
              key={design}
              className="absolute bottom-0 left-1/2 w-40 origin-bottom"
              initial={{ x: "-50%", y: 80, rotate: 0, opacity: 0 }}
              animate={{ x: `${x - 50}%`, y: 0, rotate: r, opacity: 1 }}
              transition={{ duration: 1, delay: 0.3 + i * 0.1, ease: [0.2, 0.8, 0.2, 1] }}
            >
              <MiniPage design={design} className="rounded-xl shadow-2xl ring-1 shadow-black/60 ring-white/10" />
            </motion.div>
          ))}
        </div>
      </aside>

      <main id="main" className="flex items-center justify-center px-4 py-12 sm:px-8">
        <motion.div key={title} className="w-full max-w-sm" initial="hidden" animate="shown" variants={STAGGER}>
          <Link href="/" aria-label="Storyly home" className="mb-10 inline-block lg:hidden">
            <StorylyLogo />
          </Link>
          <h1 className="font-display text-3xl font-semibold text-zinc-900">
            <RevealWords text={title} step={0.06} />
          </h1>
          <motion.p variants={AUTH_ITEM} className="mt-2 text-sm break-words text-zinc-600">
            {subtitle}
          </motion.p>
          {children}
        </motion.div>
      </main>
    </div>
  );
}

/** What went wrong, with a small shake. */
export function AuthError({ message }: { message: string }) {
  return (
    <motion.p
      key={message}
      role="alert"
      initial={{ opacity: 0, x: 0 }}
      animate={{ opacity: 1, x: [0, -8, 8, -5, 5, 0] }}
      transition={{ duration: 0.45 }}
      className="mt-6 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
    >
      {message}
    </motion.p>
  );
}
