// Sends emails over SMTP (see SMTP_USER and SMTP_PASS in .env.example).

import "server-only";
import nodemailer from "nodemailer";
import { HttpError } from "./http";

/** For anything in an email's designed version that a person typed. */
export const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** True once the SMTP login is filled in. */
export const mailEnabled = () => !!(process.env.SMTP_USER && process.env.SMTP_PASS);

export type Mail = {
  to: string;
  subject: string;
  text: string;
  /** The designed version. Anything typed by a visitor must be escaped in it. */
  html?: string;
  attachments?: { filename: string; content: Buffer; contentType: string; cid: string }[];
};

export async function sendMail({ to, subject, text, html, attachments }: Mail) {
  if (!mailEnabled()) throw new HttpError(503, "Email is not set up yet.");
  const port = Number(process.env.SMTP_PORT) || 465;
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port,
    secure: port === 465,
    // Google shows app passwords in groups of four; the spaces are not part of the password
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS!.replace(/\s/g, "") },
    connectionTimeout: 10_000,
    socketTimeout: 15_000,
  });
  await transport.sendMail({
    from: { name: "Storyly", address: process.env.SMTP_FROM || process.env.SMTP_USER! },
    to: { name: "", address: to },
    subject,
    text,
    html,
    attachments,
  });
}
