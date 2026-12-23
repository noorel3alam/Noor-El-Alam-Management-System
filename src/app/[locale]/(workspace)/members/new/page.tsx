import Link from "next/link";
import {notFound} from "next/navigation";
import {isLocale} from "@/lib/i18n";
import {requireUser} from "@/lib/auth";
import {createMember} from "../../actions";
type D={id:string;name_en:string;name_ar:string};
export default async function NewMemberPage({params}:{params:Promise<{locale:string}>}){const {locale}=await params;if(!isLocale(locale))notFound();const ar=locale==="ar",{supabase}=await requireUser(locale);const {data}=await supabase.from("departments").select("id,name_en,name_ar").eq("is_active",true).is("archived_at",null).order("name_en");const departments=(data||[]) as D[];return <>
<section className="page-heading"><div><p className="eyebrow">{ar?"سجل جديد":"NEW RECORD"}</p><h1>{ar?"إضافة عضو":"Add a member"}</h1><p className="page-subtitle">{ar?"رقم العضوية يُنشأ تلقائياً ويمكن اختيار أكثر من قسم.":"The member number is generated automatically. Multiple departments can be selected."}</p></div><Link className="button button-secondary" href={"/"+locale+"/members"}>{ar?"العودة للأعضاء":"Back to members"}</Link></section>
<section className="data-panel"><form action={createMember} className="record-form"><input type="hidden" name="locale" value={locale}/><div className="form-grid">
<label className="form-field form-field-wide"><span>{ar?"الاسم بالكامل *":"Full name *"}</span><input className="input" name="full_name" required maxLength={250}/></label>
<label className="form-field form-field-wide"><span>{ar?"صورة العضو":"Member photo"}</span><input className="input" type="file" name="profile_photo" accept="image/jpeg,image/png,image/webp"/><small className="muted">{ar?"اختياري — حتى 5 ميجابايت":"Optional — up to 5 MB"}</small></label>
<label className="form-field"><span>{ar?"الاسم المفضل":"Preferred name"}</span><input className="input" name="preferred_name" maxLength={100}/></label>
<label className="form-field"><span>{ar?"رقم العضوية":"Member number"}</span><input className="input" readOnly value={ar?"يُنشأ تلقائياً عند الحفظ":"Generated automatically on save"}/></label>
<label className="form-field"><span>{ar?"رقم الهاتف":"Phone number"}</span><input className="input" name="phone_number" type="tel" maxLength={40}/></label>
<label className="form-field"><span>{ar?"البريد الإلكتروني":"Email"}</span><input className="input" name="email" type="email" maxLength={254}/></label>
<label className="form-field"><span>{ar?"العمل / الوظيفة":"Work / occupation"}</span><input className="input" name="job_title" maxLength={120}/></label>
<label className="form-field"><span>{ar?"الحالة الدراسية":"Student status"}</span><select className="input" name="is_student" defaultValue="false"><option value="false">{ar?"غير طالب":"Not a student"}</option><option value="true">{ar?"طالب":"Student"}</option></select></label>
<label className="form-field"><span>{ar?"الجامعة":"University"}</span><input className="input" name="university" maxLength={180}/></label>
<label className="form-field"><span>{ar?"الكلية":"College"}</span><input className="input" name="college" maxLength={180}/></label>
<label className="form-field"><span>{ar?"القسم الدراسي":"Academic department"}</span><input className="input" name="academic_department" maxLength={180}/></label>
<label className="form-field form-field-wide"><span>{ar?"العنوان":"Address"}</span><textarea className="input" name="residence_address" rows={2} maxLength={500}/></label>
<label className="form-field"><span>{ar?"الرقم القومي":"National ID"}</span><input className="input" name="national_id" maxLength={40}/></label>
<label className="form-field"><span>{ar?"نوع العضوية":"Membership type"}</span><select className="input" name="member_type"><option value="PERMANENT">{ar?"دائم":"Permanent"}</option><option value="TEMPORARY">{ar?"مؤقت":"Temporary"}</option></select></label>
<label className="form-field"><span>{ar?"الحالة":"Status"}</span><select className="input" name="status"><option value="ACTIVE">{ar?"نشط":"Active"}</option><option value="INACTIVE">{ar?"غير نشط":"Inactive"}</option><option value="SUSPENDED">{ar?"موقوف":"Suspended"}</option><option value="FORMER_MEMBER">{ar?"عضو سابق":"Former member"}</option></select></label>
<label className="form-field"><span>{ar?"تاريخ الميلاد":"Date of birth"}</span><input className="input" name="date_of_birth" type="date"/></label>
<label className="form-field"><span>{ar?"تاريخ الانضمام":"Join date"}</span><input className="input" name="joined_on" type="date"/></label>
<div className="form-field form-field-wide"><span>{ar?"الأقسام":"Departments"}</span>{departments.length?<div className="member-department-options">{departments.map(d=><label key={d.id} className="member-department-option"><input type="checkbox" name="department_ids" value={d.id}/><span>{ar?d.name_ar:d.name_en}</span></label>)}</div>:<small className="muted">{ar?"لا توجد أقسام نشطة بعد.":"No active departments yet."}</small>}</div>
<label className="form-field form-field-wide"><span>{ar?"ملاحظات":"Notes"}</span><textarea className="input" name="notes" rows={3} maxLength={4000}/></label>
</div><div className="member-tool-actions"><button className="button" type="submit">{ar?"حفظ العضو":"Save member"} ↗</button><Link className="button button-secondary" href={"/"+locale+"/members"}>{ar?"إلغاء":"Cancel"}</Link></div></form></section></>;}