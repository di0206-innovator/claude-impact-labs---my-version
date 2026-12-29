"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { ADMIN_COOKIE, adminCookieOptions, isAdminAuthed } from "@/lib/admin-auth";
import { isReportId } from "@/lib/id";
import { updateReport } from "@/lib/queries";
import { deskUrl, parseDeskParams } from "@/lib/queries/desk-page";
import { getRepository } from "@/lib/repo/context";
import { ItemTooLargeError, ReportValidationError } from "@/lib/repo/errors";
import { ISSUE_TYPES, type IssueType, type UpdateReportInput } from "@/lib/types";

const NOTE_LIMIT = 2000;
const DESCRIPTION_LIMIT = 2000;

export async function logout() {
  const jar = await cookies();
  const options = adminCookieOptions();
  jar.delete({
    name: ADMIN_COOKIE,
    path: options.path,
    secure: options.secure,
    httpOnly: options.httpOnly,
    sameSite: options.sameSite,
  });
  redirect("/admin/login");
}

function asIssueType(value: FormDataEntryValue | null): IssueType | undefined {
  if (typeof value !== "string") return undefined;
  return ISSUE_TYPES.includes(value as IssueType) ? (value as IssueType) : undefined;
}

type ParsedEdit =
  | { ok: true; input: UpdateReportInput; note: string }
  | { ok: false; message: string };

/** Checks every field before anything is written, so a bad edit saves nothing. */
function parseEdit(formData: FormData): ParsedEdit {
  const id = formData.get("id");
  if (typeof id !== "string" || !isReportId(id)) {
    return { ok: false, message: "That report is not on the desk." };
  }
  const issueType = asIssueType(formData.get("issueType"));
  if (!issueType) return { ok: false, message: "Choose an issue type." };

  const recursRaw = String(formData.get("recurs") ?? "");
  if (recursRaw !== "true" && recursRaw !== "false") {
    return { ok: false, message: "Say whether this condition recurs." };
  }

  const rawDescription = String(formData.get("description") ?? "").trim();
  if (rawDescription.length > DESCRIPTION_LIMIT) {
    return { ok: false, message: "Description is too long." };
  }
  const note = String(formData.get("note") ?? "").trim();
  if (note.length > NOTE_LIMIT) return { ok: false, message: "Note is too long." };

  const input: UpdateReportInput = {
    id,
    issueType,
    description: rawDescription.length > 0 ? rawDescription : null,
    recurs: recursRaw === "true",
  };
  const photo = String(formData.get("photo") ?? "");
  if (photo) input.photo = photo;
  return { ok: true, input, note };
}

export async function updateReportAction(formData: FormData) {
  if (!(await isAdminAuthed())) {
    redirect("/admin/login");
  }

  // The page and search the editor was used on, so the redirect lands on the same view.
  const back = parseDeskParams({
    page: String(formData.get("page") ?? ""),
    q: String(formData.get("q") ?? ""),
  });

  const parsed = parseEdit(formData);
  if (!parsed.ok) redirect(deskUrl(back.page, back.query, { error: parsed.message }));
  const { input, note } = parsed;
  const id = input.id;

  const repo = getRepository();
  const current = await repo.getReport(id);
  if (!current) redirect(deskUrl(back.page, back.query, { error: "That report is not on the desk." }));

  let updated: Awaited<ReturnType<typeof updateReport>> = null;
  let saveError: string | null = null;
  try {
    updated = await updateReport(input);
  } catch (error) {
    saveError =
      error instanceof ReportValidationError || error instanceof ItemTooLargeError
        ? error.message
        : "Could not save those changes.";
  }
  if (saveError) redirect(deskUrl(back.page, back.query, { error: saveError }));
  if (!updated) redirect(deskUrl(back.page, back.query, { error: "That report is not on the desk." }));

  let noteError: string | null = null;
  if (note.length > 0) {
    try {
      await repo.addDeskNote(id, note);
    } catch {
      noteError = "The report was saved but the note was not.";
    }
  }

  revalidatePath("/admin");
  revalidatePath(`/reports/${id}`);
  redirect(
    deskUrl(back.page, back.query, noteError ? { saved: id, error: noteError } : { saved: id }),
  );
}
