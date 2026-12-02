// Encrypts personal data before it reaches the database, and decrypts it when it is read.
//
// lib/db.ts does this for every query, so the rest of the app only ever sees normal values.
// Each value is sealed with AES-256-GCM under DATA_ENCRYPTION_KEY. A stolen database is unreadable without that key,
// and a value that was changed, or moved to another field, is refused.
// Rows saved before encryption was added can still be read. scripts/encrypt-personal-data.ts converts them.

import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";

/**
 * How each field is protected:
 *   random  the same text looks different every time. Can't be searched.
 *   lookup  the same text always looks the same, so one row can be found by it, and it can stay unique.
 *   json    like random, for JSON values
 *   bytes   like random, for files
 */
type Protection = "random" | "lookup" | "json" | "bytes";

export const PERSONAL_FIELDS: Record<string, Record<string, Protection>> = {
  User: { email: "lookup", name: "random", avatar: "random", googleId: "random" },
  Page: {
    recipientName: "random",
    eventDate: "random",
    wishEmail: "random",
    // Contains the recipient's name
    shareSlug: "lookup",
    videoUrl: "random",
    thumbnailUrl: "random",
    // Everything written on the page
    customizations: "json",
    // The saved QR card: a chosen picture and the recipient's name in its text
    qr: "json",
  },
  // An old share link: contains the recipient's name, like Page.shareSlug
  SlugRedirect: { slug: "lookup" },
  Song: { data: "bytes" },
  Feedback: { name: "random", email: "random", title: "random", message: "random", context: "random" },
};

/** Other records a query can load together with one of a model, and what kind they are. */
const RELATIONS: Record<string, Record<string, string>> = {
  User: { pages: "Page", templates: "Template", builderTemplates: "BuilderTemplate" },
  Page: { user: "User" },
  Template: { createdBy: "User" },
  BuilderTemplate: { builder: "User" },
};

/** The key shown in .env.example. Everyone can see it, so it must never protect anything. */
const EXAMPLE_KEY = "0123456789abcdef".repeat(4);

const PREFIX = "enc:v1:";
const IV_BYTES = 12;
const TAG_BYTES = 16;

export const isEncrypted = (value: unknown): value is string => typeof value === "string" && value.startsWith(PREFIX);

type Keys = { data: Buffer; lookup: Buffer };

/** The keys, or null when DATA_ENCRYPTION_KEY is not set. A wrong value always stops the app from using it. */
function readKeys(): Keys | null {
  const text = process.env.DATA_ENCRYPTION_KEY?.trim();
  if (!text) return null;
  if (!/^[0-9a-f]{64}$/i.test(text)) {
    throw new Error("DATA_ENCRYPTION_KEY must be 64 characters, only 0-9 and a-f. See .env.example.");
  }
  if (text.toLowerCase() === EXAMPLE_KEY) {
    throw new Error("DATA_ENCRYPTION_KEY is the example from .env.example. Make your own key.");
  }
  // Separate keys for separate jobs
  const derive = (job: string) => createHmac("sha256", Buffer.from(text, "hex")).update(job).digest();
  return { data: derive("storyly data v1"), lookup: derive("storyly lookup v1") };
}

let warned = false;

/**
 * Whether encrypted rows can be looked for. Without a usable key they can't, but rows saved before encryption still
 * can: signing in and opening shared pages must not stop working. Saving is different, and is refused without a key.
 */
function canFindEncrypted() {
  let problem = "DATA_ENCRYPTION_KEY is missing.";
  try {
    if (readKeys()) return true;
  } catch (err) {
    problem = (err as Error).message;
  }
  if (!warned && process.env.NODE_ENV === "production") {
    warned = true;
    console.error(`[personal-data] ${problem} Nothing personal can be saved, and encrypted rows can't be found.`);
  }
  return false;
}

/** Encrypts bytes. `field` is "Model.field"; they can only be decrypted as that field. */
function sealBytes(plain: Uint8Array, field: string, keys: Keys, iv = randomBytes(IV_BYTES)) {
  const cipher = createCipheriv("aes-256-gcm", keys.data, iv, { authTagLength: TAG_BYTES }).setAAD(Buffer.from(field));
  const body = Buffer.concat([cipher.update(plain), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]);
}

/** The same for text, as text. */
function seal(plain: string, field: string, protection: Protection, keys: Keys) {
  const iv =
    protection === "lookup"
      ? createHmac("sha256", keys.lookup).update(`${field}\0${plain}`).digest().subarray(0, IV_BYTES)
      : undefined;
  return PREFIX + sealBytes(Buffer.from(plain, "utf8"), field, keys, iv).toString("base64url");
}

function unsealBytes(bytes: Uint8Array, field: string) {
  const keys = readKeys();
  if (!keys) throw new Error(`DATA_ENCRYPTION_KEY is missing, so ${field} can't be read.`);
  try {
    const decipher = createDecipheriv("aes-256-gcm", keys.data, bytes.subarray(0, IV_BYTES), {
      authTagLength: TAG_BYTES,
    })
      .setAAD(Buffer.from(field))
      .setAuthTag(bytes.subarray(IV_BYTES, IV_BYTES + TAG_BYTES));
    return Buffer.concat([decipher.update(bytes.subarray(IV_BYTES + TAG_BYTES)), decipher.final()]);
  } catch {
    // The value itself must never end up in an error message or a log
    throw new Error(`${field} can't be decrypted: the key is different, or the value was changed.`);
  }
}

const unseal = (sealed: string, field: string) =>
  unsealBytes(Buffer.from(sealed.slice(PREFIX.length), "base64url"), field).toString("utf8");

/** Encrypted files start with the same mark as encrypted text. */
const MARK = Buffer.from(PREFIX);
const isEncryptedFile = (value: unknown): value is Uint8Array =>
  value instanceof Uint8Array && MARK.equals(value.subarray(0, MARK.length));

/** The encrypted form of a field, ready to save. Empty values stay empty. */
export function encryptField(model: string, name: string, value: unknown): unknown {
  const protection = PERSONAL_FIELDS[model]?.[name];
  if (!protection || value === undefined || value === null || value === "") return value;
  const keys = readKeys();
  if (!keys) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("DATA_ENCRYPTION_KEY is missing, so personal data was not saved.");
    }
    return value; // Local development without a key
  }
  const field = `${model}.${name}`;
  if (protection === "json") {
    if (typeof value !== "object") throw new Error(`${field} must be a JSON object.`);
    return seal(JSON.stringify(value), field, protection, keys);
  }
  if (protection === "bytes") {
    if (!(value instanceof Uint8Array)) throw new Error(`${field} must be a file.`);
    return new Uint8Array(Buffer.concat([MARK, sealBytes(value, field, keys)]));
  }
  if (typeof value !== "string") throw new Error(`${field} can only be saved as plain text.`);
  return seal(value, field, protection, keys);
}

export function decryptField(model: string, name: string, value: unknown): unknown {
  const protection = PERSONAL_FIELDS[model]?.[name];
  if (protection === "bytes" && isEncryptedFile(value)) {
    return new Uint8Array(unsealBytes(value.subarray(MARK.length), `${model}.${name}`));
  }
  if (!protection || !isEncrypted(value)) return value;
  const plain = unseal(value, `${model}.${name}`);
  return protection === "json" ? JSON.parse(plain) : plain;
}

type Row = Record<string, unknown>;
const isRow = (value: unknown): value is Row =>
  !!value && typeof value === "object" && !Array.isArray(value) && !(value instanceof Date);

/** The data of a create or update (one row or several), with its personal fields encrypted. */
export function encryptData(model: string, data: unknown): unknown {
  if (Array.isArray(data)) return data.map((row) => encryptData(model, row));
  if (!isRow(data)) return data;
  for (const relation of Object.keys(RELATIONS[model] ?? {})) {
    // Their fields would not be encrypted
    if (isRow(data[relation]) && Object.keys(data[relation]).some((action) => !/^(dis)?connect$/.test(action))) {
      throw new Error(`Save ${model}.${relation} with its own query, so its personal data is encrypted.`);
    }
  }
  return Object.fromEntries(Object.entries(data).map(([name, value]) => [name, encryptField(model, name, value)]));
}

/** What a query returned, with personal fields decrypted, including those of records loaded with it. */
export function decryptResult<T>(model: string, result: T): T {
  if (Array.isArray(result)) return result.map((row) => decryptResult(model, row)) as T;
  if (!isRow(result)) return result;
  const row: Row = { ...result };
  for (const name of Object.keys(row)) {
    const related = RELATIONS[model]?.[name];
    row[name] = related ? decryptResult(related, row[name]) : decryptField(model, name, row[name]);
  }
  return row as T;
}

/**
 * The conditions to try, in order, to find one row: first by the encrypted value, then by the plain one
 * (a row saved before encryption). Encrypted text is never accepted as a value to look for. Otherwise someone
 * holding a copy of the database could use it as a page link.
 */
export function lookupConditions(model: string, where: unknown): unknown[] {
  if (!isRow(where)) return [where];
  const fields = PERSONAL_FIELDS[model] ?? {};
  const name = Object.keys(where).find((key) => fields[key] === "lookup" && where[key] !== undefined);
  if (!name) return [where];
  const value = where[name];
  if (typeof value !== "string") throw new Error(`Find ${model} by the exact ${name}.`);
  const sealed = canFindEncrypted() ? encryptField(model, name, value) : value;
  if (isEncrypted(value)) return sealed === value ? [] : [{ ...where, [name]: sealed }];
  return sealed === value ? [where] : [{ ...where, [name]: sealed }, where];
}

/** Stops searches and sorting that could only give wrong results, because the database can't read these fields. */
export function refuseSearch(model: string, args: Row) {
  const fields = PERSONAL_FIELDS[model] ?? {};
  const check = (value: unknown): void => {
    if (Array.isArray(value)) return value.forEach(check);
    if (!isRow(value)) return;
    for (const [key, inner] of Object.entries(value)) {
      if (key in fields) throw new Error(`${model}.${key} is encrypted, so the database can't search or sort by it.`);
      if (["AND", "OR", "NOT"].includes(key)) check(inner);
    }
  };
  check(args.where);
  check(args.orderBy);
}
