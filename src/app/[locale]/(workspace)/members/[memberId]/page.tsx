import {notFound} from "next/navigation";
import Link from "next/link";
import {isLocale} from "@/lib/i18n";
import {requireUser} from "@/lib/auth";
import {updateMemberStatus,updateMember,archiveMember,updateMemberDepartments,uploadMemberPhoto,removeMemberPhoto} from "../../actions";
import {updateMemberTeams} from "../../teams-actions";

export default async function MemberDetailPage({params,searchParams}:{params:Promise<{locale:string;memberId:string}>;searchParams:Promise<{saved?:string;error?:string;departmentsSaved?:string;teamsSaved?:string;photoSaved?:string;photoRemoved?:string}>}) {
 const {locale,memberId}=await params;
 if(!isLocale(locale))notFound();
 const ar=locale==="ar";
 const query=await searchParams;
 const {supabase,profile}=await requireUser(locale);
 const [{data:member,error},{data:phones},{data:history},{data:assignments},{data:departmentOptions},{data:teamAssignments},{data:teamOptions},{data:attendance}] = await Promise.all([
  supabase.from("members").select("id,member_number,first_name,middle_name,last_name,preferred_name,email,job_title,date_of_birth,national_id,is_student,university,college,academic_department,residence_governorate,residence_city,residence_address,member_type,status,joined_on,left_on,notes,created_at,profile_photo_path").eq("id",memberId).is("archived_at",null).maybeSingle(),
  supabase.from("member_phones").select("id,phone_number,label,is_primary").eq("member_id",memberId).order("is_primary",{ascending:false}),
  supabase.from("member_status_history").select("id,old_status,new_status,reason,changed_at").eq("member_id",memberId).order("changed_at",{ascending:false}).limit(20),
  supabase.from("member_departments").select("department_id").eq("member_id",memberId),
  supabase.from("departments").select("id,name_en,name_ar").eq("is_active",true).is("archived_at",null).order("name_en"),
  supabase.from("member_teams").select("team_id").eq("member_id",memberId),
  supabase.from("teams").select("id,department_id,name_en,name_ar").eq("is_active",true).is("archived_at",null).order("name_en"),
  supabase.from("attendance_records").select("id,status,recorded_at,note,activities(title,starts_at,activity_type)").eq("member_id",memberId).order("recorded_at",{ascending:false}).limit(50)
 ]);
 if(error||!member)notFound();
 const {data:photoData}=member.profile_photo_path?await supabase.storage.from("member-photos").createSignedUrl(member.profile_photo_path,3600):{data:null};
 const photoUrl=photoData?.signedUrl||null;
 const name=[member.preferred_name||member.first_name,member.middle_name,member.last_name].filter(Boolean).join(" ");
 const assignedDepartmentIds=new Set((assignments||[]).map(a=>a.department_id));
 const assignedTeamIds=new Set((teamAssignments||[]).map(a=>a.team_id));
 const attendanceRows=attendance||[];
 const presentCount=attendanceRows.filter(a=>a.status==="PRESENT").length;
 const lateCount=attendanceRows.filter(a=>a.status==="LATE").length;
 const absentCount=attendanceRows.filter(a=>a.status==="ABSENT").length;
 const attendanceRate=attendanceRows.length?Math.round(((presentCount+lateCount)/attendanceRows.length)*100):0;
 const statusText=(s:string)=>({ACTIVE:ar?"نشط":"Active",INACTIVE:ar?"غير نشط":"Inactive",SUSPENDED:ar?"موقوف":"Suspended",FORMER_MEMBER:ar?"عضو سابق":"Former member",PENDING:ar?"قيد المراجعة":"Pending review"}[s]||s);
 const attendanceText=(s:string)=>({PRESENT:ar?"حاضر":"Present",ABSENT:ar?"غائب":"Absent",LATE:ar?"متأخر":"Late",EXCUSED:ar?"بعذر":"Excused",LEFT_EARLY:ar?"انصرف مبكراً":"Left early"}[s]||s);
 return <>
  <div className="breadcrumb"><Link href={"/"+locale+"/members"}>{ar?"الأعضاء":"Members"}</Link> / {name}</div>
  <section className="page-heading"><div><p className="eyebrow">{ar?"ملف العضو":"MEMBER PROFILE"}</p><h1>{name}</h1><p className="page-subtitle">{member.member_number||"—"} · {member.member_type==="PERMANENT"?(ar?"عضوية دائمة":"Permanent member"):(ar?"عضوية مؤقتة":"Temporary member")}</p></div><span className={"status-chip status-"+member.status.toLowerCase()}>{statusText(member.status)}</span></section>
  {query.saved==="1"&&<p className="success-banner">{ar?"تم حفظ التعديلات بنجاح.":"Changes saved successfully."}</p>}
  {query.departmentsSaved==="1"&&<p className="success-banner">{ar?"تم تحديث الأقسام.":"Department assignments updated."}</p>}
  {query.teamsSaved==="1"&&<p className="success-banner">{ar?"تم تحديث الفرق.":"Team assignments updated."}</p>}
  {query.photoSaved==="1"&&<p className="success-banner">{ar?"تم حفظ صورة العضو.":"Member photo saved."}</p>}{query.photoRemoved==="1"&&<p className="success-banner">{ar?"تم حذف صورة العضو.":"Member photo removed."}</p>}
  {query.error?.startsWith("photo")&&<p className="form-alert" role="alert">{query.error==="photoFile"?(ar?"اختر صورة JPG أو PNG أو WEBP بحجم أقصى 5 ميجابايت.":"Choose a JPG, PNG or WEBP image up to 5 MB.") :query.error==="photoPermission"?(ar?"ليس لديك صلاحية لتغيير الصورة.":"You do not have permission to change this photo."):(ar?"تعذر رفع الصورة أو حفظها. حاول مرة أخرى.":"Could not upload or save the photo. Please try again.")}</p>}
  {query.error&&!query.error.startsWith("photo")&&<p className="form-alert" role="alert">{query.error==="duplicate"?(ar?"الرقم القومي مسجل بالفعل لعضو آخر.":"This national ID is already assigned to another member."):ar?"تعذر حفظ التغييرات. تحقق من الصلاحيات والبيانات.":"Could not save the changes. Check permissions and input data."}</p>}
  <div className="stats-grid members-stats">
   <article className="stat-card"><small>{ar?"نسبة الحضور":"Attendance rate"}</small><strong>{attendanceRate}%</strong><span className="muted">{ar?"آخر 50 سجل":"Latest 50 records"}</span></article>
   <article className="stat-card"><small>{ar?"حاضر":"Present"}</small><strong>{presentCount}</strong></article>
   <article className="stat-card"><small>{ar?"متأخر":"Late"}</small><strong>{lateCount}</strong></article>
   <article className="stat-card"><small>{ar?"غياب":"Absent"}</small><strong>{absentCount}</strong></article>
  </div>
  <section className="data-panel member-photo-panel"><div className="member-photo-preview">{photoUrl?<img src={photoUrl} alt={ar?"صورة العضو":"Member photo"}/>:<span>{ar?"لا توجد صورة":"No photo"}</span>}</div><div><h2>{ar?"صورة العضو":"Member photo"}</h2><p className="page-subtitle">{ar?"ارفع صورة شخصية واضحة للعضو. الصور محفوظة في تخزين خاص ولا تظهر إلا للمستخدمين المصرح لهم.":"Upload a clear member portrait. Photos are stored privately and visible only to authorized staff."}</p><form action={uploadMemberPhoto} className="record-form member-photo-form"><input type="hidden" name="locale" value={locale}/><input type="hidden" name="member_id" value={memberId}/><label className="form-field"><span>{ar?"اختيار صورة":"Choose photo"}</span><input className="input" type="file" name="profile_photo" accept="image/jpeg,image/png,image/webp" required/></label><small className="muted">{ar?"JPG أو PNG أو WEBP — حتى 5 ميجابايت":"JPG, PNG or WEBP — up to 5 MB"}</small><button className="button" type="submit">{ar?"حفظ الصورة":"Save photo"}</button></form>{photoUrl&&<form action={removeMemberPhoto} className="record-form"><input type="hidden" name="locale" value={locale}/><input type="hidden" name="member_id" value={memberId}/><button className="button button-secondary" type="submit">{ar?"إزالة الصورة":"Remove photo"}</button></form>}</div></section>
  <div className="detail-grid">
   <section className="data-panel"><h2>{ar?"تعديل البيانات الأساسية":"Edit personal details"}</h2><form action={updateMember} className="record-form">
    <input type="hidden" name="locale" value={locale}/><input type="hidden" name="member_id" value={memberId}/><input type="hidden" name="status" value={member.status}/>
    <div className="form-grid">
     <label className="form-field form-field-wide"><span>{ar?"الاسم بالكامل":"Full name"}</span><input className="input" name="full_name" defaultValue={[member.first_name,member.middle_name,member.last_name].filter(Boolean).join(" ")} required maxLength={100}/></label>
     <label className="form-field"><span>{ar?"الاسم المفضل":"Preferred name"}</span><input className="input" name="preferred_name" defaultValue={member.preferred_name||""} maxLength={100}/></label>
     <label className="form-field"><span>{ar?"رقم العضوية":"Member number"}</span><input className="input" value={member.member_number||"—"} readOnly aria-readonly="true"/><small className="muted">{ar?"رقم تلقائي لا يمكن تعديله.":"Automatically generated and locked."}</small></label>
     <label className="form-field"><span>{ar?"البريد الإلكتروني":"Email"}</span><input className="input" name="email" type="email" defaultValue={member.email||""} maxLength={254}/></label>
     <label className="form-field"><span>{ar?"الوظيفة":"Job title"}</span><input className="input" name="job_title" defaultValue={member.job_title||""} maxLength={120}/></label>
     <label className="form-field"><span>{ar?"الحالة الدراسية":"Student status"}</span><select className="input" name="is_student" defaultValue={member.is_student?"true":"false"}><option value="false">{ar?"غير طالب":"Not a student"}</option><option value="true">{ar?"طالب":"Student"}</option></select></label>
      <label className="form-field"><span>{ar?"الجامعة":"University"}</span><input className="input" name="university" defaultValue={member.university||""} maxLength={180}/></label>
      <label className="form-field"><span>{ar?"الكلية":"College"}</span><input className="input" name="college" defaultValue={member.college||""} maxLength={180}/></label>
      <label className="form-field"><span>{ar?"القسم الدراسي":"Academic department"}</span><input className="input" name="academic_department" defaultValue={member.academic_department||""} maxLength={180}/></label>
      <label className="form-field"><span>{ar?"المحافظة":"Governorate"}</span><input className="input" name="residence_governorate" defaultValue={member.residence_governorate||""} maxLength={180}/></label>
      <label className="form-field"><span>{ar?"المدينة / المنطقة":"City / Area"}</span><input className="input" name="residence_city" defaultValue={member.residence_city||""} maxLength={180}/></label>
      <label className="form-field form-field-wide"><span>{ar?"العنوان":"Street address"}</span><textarea className="input" name="residence_address" rows={2} defaultValue={member.residence_address||""} maxLength={500}/></label>
      <label className="form-field"><span>{ar?"رقم الهاتف الأساسي":"Primary phone"}</span><input className="input" name="phone_number" type="tel" defaultValue={(phones||[]).find(p=>p.is_primary)?.phone_number||""} maxLength={40}/></label>
     <label className="form-field"><span>{ar?"الرقم القومي":"National ID"}</span><input className="input" name="national_id" defaultValue={member.national_id||""} maxLength={40}/></label>
     <label className="form-field"><span>{ar?"نوع العضوية":"Membership type"}</span><select className="input" name="member_type" defaultValue={member.member_type}><option value="PERMANENT">{ar?"دائم":"Permanent"}</option><option value="TEMPORARY">{ar?"مؤقت":"Temporary"}</option></select></label>
     <label className="form-field"><span>{ar?"تاريخ الميلاد":"Date of birth"}</span><input className="input" name="date_of_birth" type="date" defaultValue={member.date_of_birth||""}/></label>
     <label className="form-field"><span>{ar?"تاريخ الانضمام":"Joined on"}</span><input className="input" name="joined_on" type="date" defaultValue={member.joined_on||""}/></label>
     <label className="form-field form-field-wide"><span>{ar?"ملاحظات":"Notes"}</span><textarea className="input" name="notes" rows={3} defaultValue={member.notes||""} maxLength={4000}/></label>
    </div><button className="button" type="submit">{ar?"حفظ التعديلات":"Save changes"}</button>
   </form></section>
   <section className="data-panel"><h2>{ar?"ملخص العضوية":"Membership overview"}</h2><dl className="detail-list">
    <div><dt>{ar?"الاسم":"Name"}</dt><dd>{name}</dd></div>
    <div><dt>{ar?"رقم العضوية":"Member number"}</dt><dd>{member.member_number||"—"}</dd></div>
    <div><dt>{ar?"الوظيفة":"Job title"}</dt><dd>{member.job_title||"—"}</dd></div>
    <div><dt>{ar?"طالب":"Student"}</dt><dd>{member.is_student?(ar?"نعم":"Yes"):(ar?"لا":"No")}</dd></div>
    {member.is_student&&<><div><dt>{ar?"الجامعة":"University"}</dt><dd>{member.university||"—"}</dd></div><div><dt>{ar?"الكلية":"College"}</dt><dd>{member.college||"—"}</dd></div><div><dt>{ar?"القسم الدراسي":"Academic department"}</dt><dd>{member.academic_department||"—"}</dd></div></>}
    <div><dt>{ar?"السكن":"Residence"}</dt><dd>{[member.residence_governorate,member.residence_city,member.residence_address].filter(Boolean).join(" · ")||"—"}</dd></div>
    <div><dt>{ar?"البريد الإلكتروني":"Email"}</dt><dd>{member.email||"—"}</dd></div>
    <div><dt>{ar?"تاريخ الميلاد":"Date of birth"}</dt><dd>{member.date_of_birth||"—"}</dd></div>
    <div><dt>{ar?"الرقم القومي":"National ID"}</dt><dd>{member.national_id||"—"}</dd></div>
    <div><dt>{ar?"تاريخ الانضمام":"Joined on"}</dt><dd>{member.joined_on||"—"}</dd></div>
    <div><dt>{ar?"الهاتف":"Phone numbers"}</dt><dd>{(phones||[]).map(p=>p.phone_number+(p.label?" ("+p.label+")":"")).join(" · ")||"—"}</dd></div>
    <div><dt>{ar?"ملاحظات":"Notes"}</dt><dd>{member.notes||"—"}</dd></div>
   </dl></section>
  </div>
  <section className="data-panel"><h2>{ar?"الأقسام":"Departments"}</h2><p className="page-subtitle">{ar?"يمكن للعضو الانتماء إلى أكثر من قسم.":"A member can belong to multiple departments."}</p>
   {profile.role==="ADMIN"?<form action={updateMemberDepartments} className="record-form"><input type="hidden" name="locale" value={locale}/><input type="hidden" name="member_id" value={memberId}/><div className="member-department-options">{(departmentOptions||[]).map(d=><label key={d.id} className="member-department-option"><input type="checkbox" name="department_ids" value={d.id} defaultChecked={assignedDepartmentIds.has(d.id)}/><span>{ar?d.name_ar:d.name_en}</span></label>)}</div><button className="button" type="submit">{ar?"حفظ الأقسام":"Save departments"}</button></form>:<p>{(departmentOptions||[]).filter(d=>assignedDepartmentIds.has(d.id)).map(d=>ar?d.name_ar:d.name_en).join(" · ")||"—"}</p>}
  </section>
  <section className="data-panel"><h2>{ar?"الفرق":"Teams"}</h2><p className="page-subtitle">{ar?"اربط العضو بفريق واحد أو أكثر داخل الأقسام التابعة لها.":"Assign this member to one or more teams within their parent departments."}</p>
   {profile.role==="ADMIN"||profile.role==="MODERATOR"?<form action={updateMemberTeams} className="record-form"><input type="hidden" name="locale" value={locale}/><input type="hidden" name="member_id" value={memberId}/><div className="member-department-options">{(teamOptions||[]).map(t=><label key={t.id} className="member-department-option"><input type="checkbox" name="team_ids" value={t.id} defaultChecked={assignedTeamIds.has(t.id)}/><span>{ar?t.name_ar:t.name_en}<small className="muted"> · {(departmentOptions||[]).find(d=>d.id===t.department_id)?.[ar?"name_ar":"name_en"]||"—"}</small></span></label>)}</div><button className="button" type="submit">{ar?"حفظ الفرق":"Save teams"}</button></form>:<p>{(teamOptions||[]).filter(t=>assignedTeamIds.has(t.id)).map(t=>ar?t.name_ar:t.name_en).join(" · ")||"—"}</p>}
  </section>
  <section className="data-panel"><h2>{ar?"تحديث الحالة":"Update status"}</h2><form action={updateMemberStatus} className="record-form"><input type="hidden" name="locale" value={locale}/><input type="hidden" name="member_id" value={memberId}/><label className="form-field"><span>{ar?"الحالة":"Status"}</span><select className="input" name="status" defaultValue={member.status}><option value="ACTIVE">{ar?"نشط":"Active"}</option><option value="INACTIVE">{ar?"غير نشط":"Inactive"}</option><option value="SUSPENDED">{ar?"موقوف":"Suspended"}</option><option value="FORMER_MEMBER">{ar?"عضو سابق":"Former member"}</option><option value="PENDING">{ar?"قيد المراجعة":"Pending review"}</option></select></label><label className="form-field"><span>{ar?"سبب التغيير":"Reason for change"}</span><textarea className="input" name="reason" rows={2} maxLength={1000}/></label><button className="button" type="submit">{ar?"حفظ الحالة":"Save status"}</button></form>
   <form action={archiveMember} className="record-form"><input type="hidden" name="locale" value={locale}/><input type="hidden" name="member_id" value={memberId}/><button className="button button-danger" type="submit">{ar?"أرشفة العضو":"Archive member"}</button></form>
  </section>
  <section className="data-panel"><h2>{ar?"سجل الحضور":"Attendance history"}</h2>{!attendanceRows.length?<p className="muted">{ar?"لا توجد سجلات حضور لهذا العضو بعد.":"No attendance records for this member yet."}</p>:<div className="table-wrap"><table className="data-table"><thead><tr><th>{ar?"النشاط":"Activity"}</th><th>{ar?"التاريخ":"Date"}</th><th>{ar?"الحالة":"Status"}</th><th>{ar?"ملاحظة":"Note"}</th></tr></thead><tbody>{attendanceRows.map(a=>{const activity=Array.isArray(a.activities)?a.activities[0]:a.activities;return <tr key={a.id}><td>{activity?.title||"—"}</td><td>{new Date(a.recorded_at).toLocaleDateString(ar?"ar-EG":"en-GB",{timeZone:"Africa/Cairo"})}</td><td><span className={"status-chip status-"+String(a.status).toLowerCase()}>{attendanceText(a.status)}</span></td><td>{a.note||"—"}</td></tr>})}</tbody></table></div>}</section>
  <section className="data-panel"><h2>{ar?"سجل تغييرات الحالة":"Status history"}</h2>{!history?.length?<p className="muted">{ar?"لا توجد تغييرات مسجلة بعد.":"No status changes recorded yet."}</p>:<div className="table-wrap"><table className="data-table"><thead><tr><th>{ar?"من":"From"}</th><th>{ar?"إلى":"To"}</th><th>{ar?"السبب":"Reason"}</th><th>{ar?"التاريخ":"Date"}</th></tr></thead><tbody>{history.map(h=><tr key={h.id}><td>{h.old_status?statusText(h.old_status):"—"}</td><td>{statusText(h.new_status)}</td><td>{h.reason||"—"}</td><td>{new Date(h.changed_at).toLocaleString(ar?"ar-EG":"en-GB",{timeZone:"Africa/Cairo"})}</td></tr>)}</tbody></table></div>}</section>
 </>;
}
