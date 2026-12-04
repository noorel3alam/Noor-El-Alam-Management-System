"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";

const localeSchema = z.enum(["en", "ar"]);
const clean = (value: unknown) => typeof value === "string" && value.trim() ? value.trim() : null;
const memberIdsFrom = (formData: FormData) => [...new Set(formData.getAll("member_ids").filter((v): v is string => typeof v === "string" && z.string().uuid().safeParse(v).success))];

export async function createTask(formData: FormData) {
  const locale = localeSchema.parse(formData.get("locale"));
  const parsed = z.object({
    title: z.string().trim().min(2).max(180),
    description: z.string().trim().max(4000).optional(),
    priority: z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]),
    due_at: z.string().optional().or(z.literal("")),
    department_id: z.string().uuid().optional().or(z.literal("")),
    team_id: z.string().uuid().optional().or(z.literal("")),
  }).safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) redirect(`/${locale}/tasks?error=validation`);
  const { supabase, user } = await requireUser(locale);
  const memberIds = memberIdsFrom(formData);
  if (memberIds.length) {
    const { data: valid, error } = await supabase.from("members").select("id").in("id", memberIds).eq("status", "ACTIVE").is("archived_at", null);
    if (error || (valid?.length ?? 0) !== memberIds.length) redirect(`/${locale}/tasks?error=members`);
  }
  if(parsed.data.department_id){const {data:department}=await supabase.from("departments").select("id").eq("id",parsed.data.department_id).eq("is_active",true).is("archived_at",null).maybeSingle();if(!department)redirect(`/${locale}/tasks?error=department`);}
  if(parsed.data.team_id){const {data:team}=await supabase.from("teams").select("id,department_id").eq("id",parsed.data.team_id).eq("is_active",true).is("archived_at",null).maybeSingle();if(!team||(parsed.data.department_id&&team.department_id!==parsed.data.department_id))redirect(`/${locale}/tasks?error=team`);}
  if(memberIds.length&&parsed.data.team_id){const {data:assigned,error:scopeError}=await supabase.from("member_teams").select("member_id").eq("team_id",parsed.data.team_id).in("member_id",memberIds);if(scopeError||(assigned?.length??0)!==memberIds.length)redirect(`/${locale}/tasks?error=scope`);}
  else if(memberIds.length&&parsed.data.department_id){const {data:assigned,error:scopeError}=await supabase.from("member_departments").select("member_id").eq("department_id",parsed.data.department_id).in("member_id",memberIds);if(scopeError||(assigned?.length??0)!==memberIds.length)redirect(`/${locale}/tasks?error=scope`);}
  const dueAt = clean(parsed.data.due_at) ? new Date(parsed.data.due_at!) : null;
  if (dueAt && Number.isNaN(dueAt.getTime())) redirect(`/${locale}/tasks?error=validation`);
  const { data: task, error } = await supabase.from("tasks").insert({
    title: parsed.data.title,
    description: clean(parsed.data.description),
    priority: parsed.data.priority,
    due_at: dueAt?.toISOString() || null,
    department_id: clean(parsed.data.department_id),
    team_id: clean(parsed.data.team_id),
    created_by: user.id,
  }).select("id").single();
  if (error || !task) {
    console.error("Task creation failed.", error);
    redirect(`/${locale}/tasks?error=create`);
  }
  if (memberIds.length) {
    const { error: assignmentError } = await supabase.from("task_assignees").insert(memberIds.map((member_id) => ({ task_id: task.id, member_id, assigned_by: user.id })));
    if (assignmentError) {
      console.error("Task was created but assignment failed.", assignmentError);
      redirect(`/${locale}/tasks?created=1&warning=assign`);
    }
  }
  revalidatePath(`/${locale}/tasks`);
  revalidatePath(`/${locale}/dashboard`);
  redirect(`/${locale}/tasks?created=1`);
}

export async function updateTask(formData: FormData) {
  const locale = localeSchema.parse(formData.get("locale"));
  const taskId = z.string().uuid().parse(formData.get("task_id"));
  const parsed = z.object({
    status: z.enum(["OPEN", "IN_PROGRESS", "BLOCKED", "COMPLETED", "CANCELLED"]),
    update_text: z.string().trim().max(2000).optional(),
  }).safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) redirect(`/${locale}/tasks?error=validation`);
  const { supabase, user } = await requireUser(locale);
  const { data: current, error: readError } = await supabase.from("tasks").select("status").eq("id", taskId).is("archived_at", null).maybeSingle();
  if (readError || !current) redirect(`/${locale}/tasks?error=notfound`);
  const { error } = await supabase.from("tasks").update({ status: parsed.data.status, updated_at: new Date().toISOString() }).eq("id", taskId).is("archived_at", null);
  if (error) {
    console.error("Task status update failed.", error);
    redirect(`/${locale}/tasks?error=update`);
  }
  const updateText = clean(parsed.data.update_text) || (current.status !== parsed.data.status ? `Status changed from ${current.status} to ${parsed.data.status}` : null);
  if (updateText) {
    const { error: historyError } = await supabase.from("task_updates").insert({ task_id: taskId, update_text: updateText, status: parsed.data.status, updated_by: user.id });
    if (historyError) console.error("Task update history could not be saved.", historyError);
  }
  revalidatePath(`/${locale}/tasks`);
  revalidatePath(`/${locale}/dashboard`);
  redirect(`/${locale}/tasks?saved=1`);
}

export async function archiveTask(formData: FormData) {
  const locale = localeSchema.parse(formData.get("locale"));
  const taskId = z.string().uuid().parse(formData.get("task_id"));
  const { supabase } = await requireUser(locale);
  const { error } = await supabase.from("tasks").update({ archived_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", taskId).is("archived_at", null);
  if (error) {
    console.error("Task archive failed.", error);
    redirect(`/${locale}/tasks?error=archive`);
  }
  revalidatePath(`/${locale}/tasks`);
  redirect(`/${locale}/tasks?archived=1`);
}

export async function createProduction(formData: FormData) {
  const locale = localeSchema.parse(formData.get("locale"));
  const parsed = z.object({
    title: z.string().trim().min(2).max(180),
    description: z.string().trim().max(4000).optional(),
    status: z.enum(["PLANNED", "ACTIVE", "COMPLETED", "CANCELLED"]),
    starts_on: z.string().optional(),
    ends_on: z.string().optional(),
    role_name: z.string().trim().min(1).max(120),
    character_name: z.string().trim().max(120).optional(),
    department_id: z.string().uuid().optional().or(z.literal("")),
    team_id: z.string().uuid().optional().or(z.literal("")),
  }).safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) redirect(`/${locale}/productions?error=validation`);
  const { supabase, user } = await requireUser(locale);
  const memberIds = memberIdsFrom(formData);
  if (memberIds.length) {
    const { data: valid, error } = await supabase.from("members").select("id").in("id", memberIds).eq("status", "ACTIVE").is("archived_at", null);
    if (error || (valid?.length ?? 0) !== memberIds.length) redirect(`/${locale}/productions?error=members`);
  }
  if (parsed.data.department_id) {
    const { data: department } = await supabase.from("departments").select("id").eq("id", parsed.data.department_id).eq("is_active", true).is("archived_at", null).maybeSingle();
    if (!department) redirect(`/${locale}/productions?error=department`);
  }
  if(parsed.data.team_id){const {data:team}=await supabase.from("teams").select("id,department_id").eq("id",parsed.data.team_id).eq("is_active",true).is("archived_at",null).maybeSingle();if(!team||(parsed.data.department_id&&team.department_id!==parsed.data.department_id))redirect(`/${locale}/productions?error=team`);}
  if(memberIds.length&&parsed.data.team_id){const {data:assigned,error:scopeError}=await supabase.from("member_teams").select("member_id").eq("team_id",parsed.data.team_id).in("member_id",memberIds);if(scopeError||(assigned?.length??0)!==memberIds.length)redirect(`/${locale}/productions?error=scope`);}
  else if(memberIds.length&&parsed.data.department_id){const {data:assigned,error:scopeError}=await supabase.from("member_departments").select("member_id").eq("department_id",parsed.data.department_id).in("member_id",memberIds);if(scopeError||(assigned?.length??0)!==memberIds.length)redirect(`/${locale}/productions?error=scope`);}
  if (parsed.data.starts_on && parsed.data.ends_on && parsed.data.ends_on < parsed.data.starts_on) redirect(`/${locale}/productions?error=dates`);
  const { data: production, error } = await supabase.from("productions").insert({
    title: parsed.data.title,
    description: clean(parsed.data.description),
    status: parsed.data.status,
    starts_on: clean(parsed.data.starts_on),
    ends_on: clean(parsed.data.ends_on),
    created_by: user.id,
  }).select("id").single();
  if (error || !production) {
    console.error("Production creation failed.", error);
    redirect(`/${locale}/productions?error=create`);
  }
  if (memberIds.length) {
    const { error: castError } = await supabase.from("production_members").insert(memberIds.map((member_id) => ({
      production_id: production.id,
      member_id,
      role_name: parsed.data.role_name,
      department_id: clean(parsed.data.department_id),
      team_id: clean(parsed.data.team_id),
      character_name: clean(parsed.data.character_name),
      starts_on: clean(parsed.data.starts_on),
      ends_on: clean(parsed.data.ends_on),
    })));
    if (castError) {
      console.error("Production created but cast assignment failed.", castError);
      redirect(`/${locale}/productions?created=1&warning=cast`);
    }
  }
  revalidatePath(`/${locale}/productions`);
  revalidatePath(`/${locale}/dashboard`);
  redirect(`/${locale}/productions?created=1`);
}

export async function updateProductionStatus(formData: FormData) {
  const locale = localeSchema.parse(formData.get("locale"));
  const productionId = z.string().uuid().parse(formData.get("production_id"));
  const status = z.enum(["PLANNED", "ACTIVE", "COMPLETED", "CANCELLED"]).parse(formData.get("status"));
  const { supabase } = await requireUser(locale);
  const { error } = await supabase.from("productions").update({ status, updated_at: new Date().toISOString() }).eq("id", productionId).is("archived_at", null);
  if (error) {
    console.error("Production status update failed.", error);
    redirect(`/${locale}/productions?error=update`);
  }
  revalidatePath(`/${locale}/productions`);
  revalidatePath(`/${locale}/insights`);
  redirect(`/${locale}/productions?saved=1`);
}

export async function archiveProduction(formData: FormData) {
  const locale = localeSchema.parse(formData.get("locale"));
  const productionId = z.string().uuid().parse(formData.get("production_id"));
  const { supabase } = await requireUser(locale);
  const { error } = await supabase.from("productions").update({ archived_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", productionId).is("archived_at", null);
  if (error) {
    console.error("Production archive failed.", error);
    redirect(`/${locale}/productions?error=archive`);
  }
  revalidatePath(`/${locale}/productions`);
  redirect(`/${locale}/productions?archived=1`);
}


export async function archiveActivity(formData: FormData) {
  const locale = localeSchema.parse(formData.get("locale"));
  const activityId = z.string().uuid().parse(formData.get("activity_id"));
  const { supabase } = await requireUser(locale);
  const { error } = await supabase.from("activities").update({ archived_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", activityId).is("archived_at", null);
  if (error) {
    console.error("Activity archive failed.", error);
    redirect(`/${locale}/activities?error=archive`);
  }
  revalidatePath(`/${locale}/activities`);
  revalidatePath(`/${locale}/attendance`);
  redirect(`/${locale}/activities?archived=1`);
}
