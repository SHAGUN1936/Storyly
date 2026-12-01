import { PrismaClient } from "@prisma/client";
import { decryptResult, encryptData, lookupConditions, refuseSearch } from "./personal-data";

// The database client. Personal data is encrypted before it is saved and decrypted when it is read,
// so the rest of the app uses it like any Prisma client. The encrypted fields are listed in personal-data.ts.
function createClient() {
  return new PrismaClient().$extends({
    name: "personal-data",
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          const next = { ...args } as Record<string, unknown>;
          for (const part of ["data", "create", "update"]) {
            if (next[part]) next[part] = encryptData(model, next[part]);
          }
          const run = async () => decryptResult(model, await query(next as typeof args));

          if (operation !== "findUnique" && operation !== "findUniqueOrThrow") {
            refuseSearch(model, next);
            return run();
          }
          const conditions = lookupConditions(model, next.where);
          if (operation === "findUniqueOrThrow" && conditions.length !== 1) {
            throw new Error("Use findUnique to find a row by an encrypted field.");
          }
          for (const where of conditions) {
            next.where = where;
            const found = await run();
            if (found) return found;
          }
          return null;
        },
      },
    },
  });
}

// One shared client. In development Next.js reloads files often,
// so we keep the client on `globalThis` to avoid opening a new connection each time.
const globalForDb = globalThis as unknown as { storylyDb?: ReturnType<typeof createClient> };

export const db = globalForDb.storylyDb ?? createClient();

if (process.env.NODE_ENV !== "production") globalForDb.storylyDb = db;
