// Encrypts the personal data of rows saved before encryption was added (see src/lib/personal-data.ts).
//
//   npm run data:encrypt               only counts what would change. Writes nothing.
//   npm run data:encrypt -- --apply    encrypts it
//   npm run data:encrypt -- --undo     turns it back into plain text (add --apply to write)
//
// Run it only after the app that can read encrypted data is live with the same DATA_ENCRYPTION_KEY.
// An older app would show encrypted text instead of names, and nobody could sign in with their email.
// It can be stopped and run again. It never prints personal data.

import "dotenv/config";
import { isDeepStrictEqual } from "node:util";
import { PrismaClient } from "@prisma/client";
import { decryptField, encryptField, isEncrypted, PERSONAL_FIELDS } from "../src/lib/personal-data";

type Row = Record<string, unknown> & { id: string; updatedAt?: Date | null };
type Table = {
  findMany(args: object): Promise<Row[]>;
  updateMany(args: object): Promise<{ count: number }>;
};

const apply = process.argv.includes("--apply");
const undo = process.argv.includes("--undo");
const db = new PrismaClient();
// Songs are not here: they have been encrypted from the start
const tables = { User: db.user, Page: db.page, Feedback: db.feedback } as unknown as Record<string, Table>;

async function convert(model: string) {
  const table = tables[model];
  const names = Object.keys(PERSONAL_FIELDS[model]);
  const hasUpdatedAt = model !== "Feedback";
  const total = { rows: 0, toChange: 0, changed: 0, skipped: 0 };

  for (let after: string | undefined; ; ) {
    const rows = await table.findMany({
      take: 50,
      orderBy: { id: "asc" },
      ...(after && { cursor: { id: after }, skip: 1 }),
    });
    if (!rows.length) break;
    after = rows[rows.length - 1].id;

    for (const row of rows) {
      total.rows++;
      try {
        const data: Record<string, unknown> = {};
        for (const name of names) {
          const value = row[name];
          if (isEncrypted(value)) {
            // Also when encrypting: a value this key can't read must be noticed now
            const plain = decryptField(model, name, value);
            if (undo) data[name] = plain;
          } else if (!undo) {
            const sealed = encryptField(model, name, value);
            if (sealed === value) continue;
            if (!isDeepStrictEqual(decryptField(model, name, sealed), value)) throw new Error("check failed");
            data[name] = sealed;
          }
        }
        if (!Object.keys(data).length) continue;
        total.toChange++;
        if (!apply) continue;

        // Skips a row someone has just changed; running this again converts it
        const unchanged = row.updatedAt
          ? { updatedAt: row.updatedAt }
          : { OR: [{ updatedAt: null }, { updatedAt: { isSet: false } }] };
        const { count } = await table.updateMany({
          where: { id: row.id, ...(hasUpdatedAt && unchanged) },
          data: { ...data, ...(hasUpdatedAt && { updatedAt: row.updatedAt ?? null }) },
        });
        if (count) total.changed++;
        else total.skipped++;
      } catch (err) {
        total.skipped++;
        // Database messages can contain the values, so only our own are shown
        const safe = err instanceof Error && /^(User|Page|Feedback)\.\w+ |^check failed$/.test(err.message);
        console.error(`${model} ${row.id}: not changed (${safe ? err.message : ((err as { code?: string }).code ?? "database error")})`);
      }
    }
  }
  console.log(`${model}:`, total);
  return total.skipped;
}

async function main() {
  if (!process.env.DATA_ENCRYPTION_KEY?.trim()) throw new Error("DATA_ENCRYPTION_KEY is missing. Nothing was changed.");
  encryptField("User", "name", "test"); // Stops here if the key is not valid
  console.log(`${undo ? "Back to plain text" : "Encrypting"}: ${apply ? "writing changes" : "only counting"}`);
  let skipped = 0;
  for (const model of Object.keys(tables)) skipped += await convert(model);
  if (skipped) console.log(`${skipped} rows were skipped. Run it again.`);
  else if (!apply) console.log("Nothing was written. Add --apply to write.");
  process.exitCode = skipped ? 1 : 0;
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message.split("\n")[0] : "Failed");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
