"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";

const rosterEntrySchema = z.object({
  member_id: z.string().uuid(),
  status: z.enum(["PRESENT", "ABSENT", "LATE", "EXCUSED", "LEFT_EARLY", "UNMARKED"]),
  note: z.string().trim().max(1000).optional(),
});

export async function saveAttendanceRoster(formData: FormData) {
  const locale = z.enum(["en", "ar"]).parse(formData.get("locale"));
  const activityId = z.string().uuid().safeParse(formData.get("activity_id"));
  const raw = formData.get("entries");
  if (!activityId.success || typeof raw !== "string" || raw.length > 500_000) {
    redirect(`/${locale}/attendance?error=validation`);
  }

  let decoded: unknown;
  try {
    decoded = JSON.parse(raw);
  } catch {
    redirect(`/${locale}/attendance?error=validation`);
  }
  const parsed = z.array(rosterEntrySchema).max(500).safeParse(decoded);
  if (!parsed.success) redirect(`/${locale}/attendance?error=validation`);

  const entries = parsed.data.filter((entry) => entry.status !== "UNMARKED");
  const uniqueIds = new Set(entries.map((entry) => entry.member_id));
  if (uniqueIds.size !== entries.length) redirect(`/${locale}/attendance?error=validation`);
  if (!entries.length) redirect(`/${locale}/attendance?nothing=1`);

  const { supabase, user } = await requireUser(locale);
  const { data: activity, error: activityError } = await supabase
    .from("activities")
    .select("id,department_id,team_id")
    .eq("id", activityId.data)
    .is("archived_at", null)
    .maybeSingle();
  if (activityError || !activity) redirect(`/${locale}/attendance?error=activity`);

  const memberIds = entries.map((entry) => entry.member_id);
  const { data: validMembers, error: membersError } = await supabase
    .from("members")
    .select("id")
    .in("id", memberIds)
    .eq("status", "ACTIVE")
    .is("archived_at", null);
  if (membersError || (validMembers?.length ?? 0) !== memberIds.length) {
    redirect(`/${locale}/attendance?error=members`);
  }
  if(activity.team_id){
    const {data:assigned,error}=await supabase.from("member_teams").select("member_id").eq("team_id",activity.team_id).in("member_id",memberIds);
    if(error||(assigned?.length??0)!==memberIds.length)redirect(`/${locale}/attendance?error=scope`);
  }else if(activity.department_id){
    const {data:assigned,error}=await supabase.from("member_departments").select("member_id").eq("department_id",activity.department_id).in("member_id",memberIds);
    if(error||(assigned?.length??0)!==memberIds.length)redirect(`/${locale}/attendance?error=scope`);
  }

  const { data: previous, error: previousError } = await supabase
    .from("attendance_records")
    .select("id,member_id,status")
    .eq("activity_id", activityId.data)
    .in("member_id", memberIds);
  if (previousError) {
    console.error("Unable to read previous attendance statuses.", previousError);
    redirect(`/${locale}/attendance?error=read`);
  }

  const previousByMember = new Map((previous || []).map((row) => [row.member_id, row]));
  const now = new Date().toISOString();
  const payload = entries.map((entry) => ({
    activity_id: activityId.data,
    member_id: entry.member_id,
    status: entry.status,
    recorded_by: user.id,
    recorded_at: now,
    note: entry.note?.trim() || null,
  }));

  const { data: saved, error: saveError } = await supabase
    .from("attendance_records")
    .upsert(payload, { onConflict: "activity_id,member_id" })
    .select("id,member_id,status");
  if (saveError || !saved) {
    console.error("Attendance roster save failed.", saveError);
    redirect(`/${locale}/attendance?error=save`);
  }

  const history = saved.flatMap((record) => {
    const old = previousByMember.get(record.member_id);
    if (!old || old.status === record.status) return [];
    const note = entries.find((entry) => entry.member_id === record.member_id)?.note?.trim();
    return [{
      attendance_record_id: record.id,
      old_status: old.status,
      new_status: record.status,
      changed_by: user.id,
      reason: note || "Updated from the attendance roster",
    }];
  });

  if (history.length) {
    const { error: historyError } = await supabase.from("attendance_history").insert(history);
    if (historyError) console.error("Attendance history insert failed.", historyError);
  }

  revalidatePath(`/${locale}/attendance`);
  revalidatePath(`/${locale}/insights`);
  redirect(`/${locale}/attendance?savedCount=${saved.length}`);
}
