import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const respond = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const clean = (value: FormDataEntryValue | null) => typeof value === "string" ? value.trim() : "";
const normalizeDigits = (value: string) => value
  .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
  .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)));
const normalizePhone = (value: string) => {
  const compact = normalizeDigits(value).replace(/[\s().-]/g, "");
  return compact.startsWith("00") ? "+" + compact.slice(2) : compact;
};
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phonePattern = /^\+?[0-9]{8,15}$/;
const recentSubmissions = new Map<string, number[]>();

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return respond({ ok: false, code: "method" }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SECRET_KEY") || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return respond({ ok: false, code: "server_config" }, 500);
  const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });

  const contentType = req.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    let body: Record<string, unknown>;
    try { body = await req.json(); } catch { return respond({ ok: false, code: "invalid" }, 400); }
    if (body.action !== "options") return respond({ ok: false, code: "invalid" }, 400);
    const { data: departments, error: departmentError } = await admin.from("departments").select("id,name_en,name_ar").eq("is_active", true).is("archived_at", null).order("name_en");
    if (departmentError) return respond({ ok: false, code: "options_failed" }, 500);
    return respond({ ok: true, departments: departments || [] });
  }

  if (!contentType.includes("multipart/form-data")) return respond({ ok: false, code: "invalid_content_type" }, 415);
  let form: FormData;
  try { form = await req.formData(); } catch { return respond({ ok: false, code: "invalid" }, 400); }
  if (clean(form.get("website"))) return respond({ ok: true });
  const fullName = clean(form.get("full_name"));
  const preferredName = clean(form.get("preferred_name"));
  const phone = normalizePhone(clean(form.get("phone_number")));
  const email = clean(form.get("email")).toLowerCase();
  const jobTitle = clean(form.get("job_title"));
  const dateOfBirth = clean(form.get("date_of_birth"));
  const legacyClient = !dateOfBirth && Boolean(clean(form.get("department_id")));
  const nationalId = clean(form.get("national_id"));
  const isStudent = clean(form.get("is_student")) === "true";
  const university = clean(form.get("university"));
  const college = clean(form.get("college"));
  const academicDepartment = clean(form.get("academic_department"));
  const residenceGovernorate = clean(form.get("residence_governorate"));
  const residenceCity = clean(form.get("residence_city"));
  const residenceAddress = clean(form.get("residence_address"));
  const submittedDepartmentIds = form.getAll("department_ids").filter((value): value is string => typeof value === "string" && value.length > 0);
  const legacyDepartmentId = clean(form.get("department_id"));
  const departmentIds = [...new Set(submittedDepartmentIds.length ? submittedDepartmentIds : legacyDepartmentId ? [legacyDepartmentId] : [])];
  const invalidFields: string[] = [];
  if (fullName.length < 2 || fullName.length > 250) invalidFields.push("full_name");
  if (!phonePattern.test(phone)) invalidFields.push("phone_number");
  if ((!isStudent && jobTitle.length < 2) || jobTitle.length > 120) invalidFields.push("job_title");
  if ((!legacyClient && !dateOfBirth) || (dateOfBirth && (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth) || Number.isNaN(Date.parse(dateOfBirth)) || dateOfBirth > new Date().toISOString().slice(0, 10)))) invalidFields.push("date_of_birth");
  if ((!legacyClient && !residenceAddress) || residenceAddress.length > 500) invalidFields.push("residence_address");
  if (!departmentIds.length || departmentIds.length > 20) invalidFields.push("department_ids");
  if (email && (email.length > 254 || !emailPattern.test(email))) invalidFields.push("email");
  if (nationalId && (nationalId.length < 5 || nationalId.length > 40)) invalidFields.push("national_id");
  if (isStudent && (!college || college.length > 180)) invalidFields.push("college");
  if (isStudent && (!academicDepartment || academicDepartment.length > 180)) invalidFields.push("academic_department");
  if (university.length > 180) invalidFields.push("university");
  if (residenceGovernorate.length > 180) invalidFields.push("residence_governorate");
  if (residenceCity.length > 180) invalidFields.push("residence_city");

  if (invalidFields.length) return respond({ ok: false, code: "validation", fields: invalidFields }, 400);

  const { data: validDepartments, error: departmentLookupError } = await admin.from("departments").select("id").in("id", departmentIds).eq("is_active", true).is("archived_at", null);
  if (departmentLookupError || (validDepartments || []).length !== departmentIds.length) return respond({ ok: false, code: "department_invalid" }, 400);

  if (nationalId) {
    const [{ data: existingMemberId }, { data: pendingNationalId }] = await Promise.all([
      admin.from("members").select("id").eq("national_id", nationalId).is("archived_at", null).limit(1).maybeSingle(),
      admin.from("member_applications").select("id").eq("national_id", nationalId).eq("status", "PENDING").limit(1).maybeSingle(),
    ]);
    if (existingMemberId || pendingNationalId) return respond({ ok: false, code: "national_id_duplicate" }, 409);
  }
  const forwardedFor = req.headers.get("x-forwarded-for") || req.headers.get("cf-connecting-ip") || "unknown";
  const ipKey = forwardedFor.split(",")[0].trim().slice(0, 80);
  const now = Date.now();
  const recent = (recentSubmissions.get(ipKey) || []).filter(timestamp => now - timestamp < 10 * 60 * 1000);
  if (recent.length >= 5) return respond({ ok: false, code: "rate_limited" }, 429);
  recent.push(now);
  recentSubmissions.set(ipKey, recent);

  const { data: duplicatePhone } = await admin.from("member_applications").select("id").eq("phone_number", phone).eq("status", "PENDING").limit(1).maybeSingle();
  if (duplicatePhone) return respond({ ok: false, code: "duplicate" }, 409);
  const { data: existingPhone } = await admin.from("member_phones").select("id").eq("phone_number", phone).limit(1).maybeSingle();
  if (existingPhone) return respond({ ok: false, code: "already_member" }, 409);
  if (email) {
    const { data: existingEmail } = await admin.from("members").select("id").ilike("email", email).is("archived_at", null).limit(1).maybeSingle();
    if (existingEmail) return respond({ ok: false, code: "already_member" }, 409);
    const { data: duplicateEmail } = await admin.from("member_applications").select("id").ilike("email", email).eq("status", "PENDING").limit(1).maybeSingle();
    if (duplicateEmail) return respond({ ok: false, code: "duplicate" }, 409);
  }

  let photoPath: string | null = null;
  const photo = form.get("profile_photo");
  if (photo instanceof File && photo.size > 0) {
    const extensions: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
    const extension = extensions[photo.type];
    if (!extension || photo.size > 5 * 1024 * 1024) return respond({ ok: false, code: "photo_invalid" }, 400);
    photoPath = "applications/" + crypto.randomUUID() + "." + extension;
    const { error: uploadError } = await admin.storage.from("member-photos").upload(photoPath, photo, {
      upsert: false, contentType: photo.type, cacheControl: "3600",
    });
    if (uploadError) {
      console.error("Application photo upload failed", uploadError);
      return respond({ ok: false, code: "photo_upload" }, 500);
    }
  }

  const { data: application, error } = await admin.from("member_applications").insert({
    full_name: fullName,
    preferred_name: preferredName || null,
    phone_number: phone,
    email: email || null,
    job_title: jobTitle || null, date_of_birth: dateOfBirth || null, national_id: nationalId || null, is_student: isStudent,
    university: isStudent ? university || null : null, college: isStudent ? college || null : null,
    academic_department: isStudent ? academicDepartment || null : null,
    residence_governorate: residenceGovernorate || null, residence_city: residenceCity || null, residence_address: residenceAddress || null,
    department_id: departmentIds[0] || null,
    profile_photo_path: photoPath,
  }).select("id").single();
  if (error || !application) {
    if (photoPath) await admin.storage.from("member-photos").remove([photoPath]);
    console.error("Public member application insert failed", error);
    return respond({ ok: false, code: "save_failed" }, 500);
  }
  const { error: assignmentError } = await admin.from("member_application_departments").insert(departmentIds.map((department_id) => ({ application_id: application.id, department_id })));
  if (assignmentError) {
    await admin.from("member_applications").delete().eq("id", application.id);
    if (photoPath) await admin.storage.from("member-photos").remove([photoPath]);
    console.error("Application department assignments failed", assignmentError);
    return respond({ ok: false, code: "save_failed" }, 500);
  }
  return respond({ ok: true, application_id: application.id });
});
