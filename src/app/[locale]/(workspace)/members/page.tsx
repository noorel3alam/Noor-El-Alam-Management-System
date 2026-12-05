import Link from "next/link";
import {isLocale} from "@/lib/i18n";
import {requireUser} from "@/lib/auth";
import {createMember} from "../actions";
import {MembersTools} from "./members-tools";

type Member={id:string;member_number:string|null;first_name:string;middle_name:string|null;last_name:string;preferred_name:string|null;email:string|null;job_title:string|null;is_student:boolean;university:string|null;college:string|null;academic_department:string|null;residence_governorate:string|null;residence_city:string|null;residence_address:string|null;member_type:"PERMANENT"|"TEMPORARY";status:"ACTIVE"|"INACTIVE"|"SUSPENDED"|"FORMER_MEMBER"|"PENDING";joined_on:string|null;date_of_birth:string|null;national_id:string|null;notes:string|null;profile_photo_path:string|null;member_phones:{phone_number:string;is_primary:boolean}[]|null};
type Department={id:string;name_en:string;name_ar:string};

export default async function MembersPage({params,searchParams}:{params:Promise<{locale:string}>;searchParams:Promise<{q?:string;status?:string;type?:string;department?:string;team?:string;sort?:string;error?:string;created?:string;warning?:string;imported?:string;skipped?:string;importError?:string;archived?:string}>}) {
 const {locale}=await params;if(!isLocale(locale))return null;const query=await searchParams;const {supabase}=await requireUser(locale);const ar=locale==="ar";
 const selectMembers=()=>supabase.from("members").select("id,member_number,first_name,middle_name,last_name,preferred_name,email,job_title,is_student,university,college,academic_department,residence_governorate,residence_city,residence_address,member_type,status,joined_on,date_of_birth,national_id,notes,profile_photo_path,member_phones(phone_number,is_primary)").is("archived_at",null).order("created_at",{ascending:false});
 const [firstPage,departmentResult,assignmentResult,teamResult,teamAssignmentResult]=await Promise.all([
  selectMembers().range(0,999),
  supabase.from("departments").select("id,name_en,name_ar").eq("is_active",true).is("archived_at",null).order("name_en"),
  supabase.from("member_departments").select("member_id,department_id"),
   supabase.from("teams").select("id,department_id,name_en,name_ar").eq("is_active",true).is("archived_at",null).order("name_en"),
   supabase.from("member_teams").select("member_id,team_id")
 ]);
 const allRows=[...(firstPage.data||[])];let error=firstPage.error;
 if(!error&&allRows.length===1000){for(let start=1000;start<5000;start+=1000){const nextPage=await selectMembers().range(start,start+999);if(nextPage.error){error=nextPage.error;break;}allRows.push(...(nextPage.data||[]));if((nextPage.data||[]).length<1000)break;}}
 const members=allRows as Member[],departments=(departmentResult.data||[]) as Department[];
 const departmentById=new Map(departments.map(d=>[d.id,d]));
 const teams=teamResult.data||[];
 const teamById=new Map(teams.map(t=>[t.id,t]));
 const teamsByMember=new Map<string,string[]>();
 for(const row of teamAssignmentResult.data||[]){teamsByMember.set(row.member_id,[...(teamsByMember.get(row.member_id)||[]),row.team_id]);}
 const departmentByMember=new Map<string,string[]>();
 for(const row of assignmentResult.data||[]){departmentByMember.set(row.member_id,[...(departmentByMember.get(row.member_id)||[]),row.department_id]);}
 const displayName=(m:Member)=>[m.preferred_name||m.first_name,m.middle_name,m.last_name].filter(Boolean).join(" ");
 // Keep one canonical directory row per name. The database is left untouched.
 // Prefer the oldest assigned member number so links remain stable between visits.
 const canonicalByName=new Map<string,Member>();
 for(const m of [...members].sort((a,b)=>(a.member_number||"").localeCompare(b.member_number||"",undefined,{numeric:true}))){
  const key=displayName(m).normalize("NFC").replace(/\\s+/g," ").trim().toLocaleLowerCase("ar");
  if(key&&!canonicalByName.has(key))canonicalByName.set(key,m);
 }
 const directoryMembers=[...canonicalByName.values()];
 const term=(query.q||"").trim().toLocaleLowerCase();
 const validStatuses=["ACTIVE","INACTIVE","SUSPENDED","FORMER_MEMBER","PENDING"];
 const statusFilter=validStatuses.includes(query.status||"")?query.status:"";
 const typeFilter=["PERMANENT","TEMPORARY"].includes(query.type||"")?query.type:"";
 const departmentFilter=departments.some(d=>d.id===query.department)?query.department:"";
 const teamFilter=teams.some(t=>t.id===query.team)?query.team:"";
 const filteredRows=directoryMembers.filter(m=>{
  const matchesTerm=!term||[m.member_number,m.first_name,m.middle_name,m.last_name,m.preferred_name,m.email,m.job_title,m.university,m.college,m.academic_department,m.residence_governorate,m.residence_city,m.residence_address,m.national_id,...(m.member_phones||[]).map(p=>p.phone_number)].some(v=>v?.toLocaleLowerCase().includes(term));
  const matchesStatus=!statusFilter||m.status===statusFilter;
  const matchesType=!typeFilter||m.member_type===typeFilter;
  const matchesDepartment=!departmentFilter||(departmentByMember.get(m.id)||[]).includes(departmentFilter);
  return matchesTerm&&matchesStatus&&matchesType&&matchesDepartment;
 });
 const sortFilter=["name_asc","name_desc"].includes(query.sort||"")?query.sort:"";
 const collator=new Intl.Collator(ar?"ar":"en",{numeric:true,sensitivity:"base"});
 const filtered=[...filteredRows];
 if(sortFilter)filtered.sort((a,b)=>collator.compare(displayName(a),displayName(b))*(sortFilter==="name_desc"?-1:1));
 const active=directoryMembers.filter(m=>m.status==="ACTIVE").length;
 const inactive=directoryMembers.filter(m=>m.status!=="ACTIVE").length;
 const temporary=directoryMembers.filter(m=>m.member_type==="TEMPORARY").length;
 const monthStart=new Date();monthStart.setDate(1);monthStart.setHours(0,0,0,0);
 const newThisMonth=directoryMembers.filter(m=>m.joined_on&&new Date(m.joined_on+"T00:00:00")>=monthStart).length;
 const statusLabel=(s:Member["status"])=>({ACTIVE:ar?"نشط":"Active",INACTIVE:ar?"غير نشط":"Inactive",SUSPENDED:ar?"موقوف":"Suspended",FORMER_MEMBER:ar?"عضو سابق":"Former",PENDING:ar?"قيد المراجعة":"Pending"}[s]);
 const photoPaths=[...new Set(filtered.map(m=>m.profile_photo_path).filter((path):path is string=>Boolean(path)))];
 const {data:photoData}=photoPaths.length?await supabase.storage.from("member-photos").createSignedUrls(photoPaths,3600):{data:[]};
 const photoByPath=new Map((photoData||[]).map(item=>[item.path,item.signedUrl]));
 return <>
 <section className="page-heading"><div><p className="eyebrow">{ar?"إدارة الأفراد":"PEOPLE MANAGEMENT"}</p><h1>{ar?"الأعضاء":"Members"}</h1><p className="page-subtitle">{ar?"مساحة متكاملة لإدارة ملفات الأعضاء والعضويات والفرق وسجل المشاركة.":"A complete workspace for member records, memberships, departments and participation."}</p></div><div className="member-tool-actions"><Link className="button" href={"/"+locale+"/members/review"}>{ar?"مراجعة الطلبات":"Review applications"}</Link><Link className="button button-secondary" href={"/"+locale+"/join-us"} target="_blank" rel="noreferrer">{ar?"فتح استمارة البيانات":"Open public form"} ↗</Link><span className="role-pill">{directoryMembers.length} {ar?"عضو":"members"}</span></div></section>
 <div className="stats-grid members-stats">
  <article className="stat-card"><small>{ar?"إجمالي الأعضاء":"Total members"}</small><strong>{directoryMembers.length}</strong><span className="muted">{ar?"كل السجلات النشطة":"All non-archived records"}</span></article>
  <article className="stat-card"><small>{ar?"الأعضاء النشطون":"Active members"}</small><strong>{active}</strong><span className="muted">{ar?"حالة العضوية الحالية":"Current active status"}</span></article>
  <article className="stat-card"><small>{ar?"أعضاء غير نشطين":"Not currently active"}</small><strong>{inactive}</strong><span className="muted">{ar?"غير نشط أو موقوف أو سابق":"Inactive, suspended or former"}</span></article>
  <article className="stat-card"><small>{ar?"انضموا هذا الشهر":"Joined this month"}</small><strong>{newThisMonth}</strong><span className="muted">{ar?"حسب تاريخ الانضمام":"Based on join date"}</span></article>
 </div>
 {query.imported!==undefined&&<p className="success-banner" role="status">{ar?"تم استيراد":"Imported"} {query.imported} {ar?"عضو":"members"}. {query.skipped&&Number(query.skipped)>0?(ar?"تم تخطي":"Skipped")+" "+query.skipped+" "+(ar?"صفاً مكرراً":"duplicate rows"):""}</p>}
 {query.created==="1"&&<p className="success-banner">{ar?"تم إنشاء العضو بنجاح.":"Member created successfully."}{query.warning==="phone"?(ar?" تعذر حفظ رقم الهاتف.":" Phone number could not be saved."):query.warning==="photo"?(ar?" تعذر حفظ الصورة، يمكنك رفعها لاحقاً من ملف العضو.":" Photo upload failed; you can upload it later from the member profile."):null}</p>}
 {query.archived==="1"&&<p className="success-banner">{ar?"تمت أرشفة العضو.":"Member archived."}</p>}
 {query.importError&&<p className="form-alert" role="alert">{ar?"تعذر استيراد الملف. تحقق من الأعمدة والبيانات وحاول مرة أخرى.":"Excel import failed. Check the template columns and data, then try again."}</p>}
 {query.error&&<p className="form-alert" role="alert">{query.error==="duplicate"?(ar?"الرقم القومي مسجل بالفعل لعضو آخر.":"This national ID is already assigned to another member."):ar?"تعذر حفظ بيانات العضو. تحقق من الحقول وحاول مجدداً.":"Could not save the member. Check the fields and try again."}</p>}
 <MembersTools locale={locale} members={filtered.map(m=>({...m,phone_number:m.member_phones?.find(p=>p.is_primary)?.phone_number||m.member_phones?.[0]?.phone_number||null}))}/>
 <section className="data-panel">
  <div className="section-heading"><div><p className="eyebrow">{ar?"دليل الفريق":"MEMBER DIRECTORY"}</p><h2>{ar?"قائمة الأعضاء":"Member directory"}</h2><p className="page-subtitle">{ar?"ابحث وفلتر النتائج ثم افتح ملف العضو لإدارة التفاصيل.":"Search, filter and open a member record to manage their details."}</p></div></div>
  <form className="member-filter-form" action={"/"+locale+"/members"}>
   <label className="form-field member-search-field"><span>{ar?"بحث":"Search"}</span><input className="input" name="q" defaultValue={query.q||""} placeholder={ar?"الاسم أو رقم العضوية أو الهاتف أو الرقم القومي":"Name, member number, phone or national ID"}/></label>
   <label className="form-field"><span>{ar?"الحالة":"Status"}</span><select className="input" name="status" defaultValue={statusFilter}><option value="">{ar?"كل الحالات":"All statuses"}</option><option value="ACTIVE">{ar?"نشط":"Active"}</option><option value="INACTIVE">{ar?"غير نشط":"Inactive"}</option><option value="SUSPENDED">{ar?"موقوف":"Suspended"}</option><option value="FORMER_MEMBER">{ar?"عضو سابق":"Former member"}</option></select></label>
   <label className="form-field"><span>{ar?"نوع العضوية":"Membership type"}</span><select className="input" name="type" defaultValue={typeFilter}><option value="">{ar?"كل الأنواع":"All types"}</option><option value="PERMANENT">{ar?"دائم":"Permanent"}</option><option value="TEMPORARY">{ar?"مؤقت":"Temporary"}</option></select></label>
   <label className="form-field"><span>{ar?"القسم":"Department"}</span><select className="input" name="department" defaultValue={departmentFilter}><option value="">{ar?"كل الأقسام":"All departments"}</option>{departments.map(d=><option key={d.id} value={d.id}>{ar?d.name_ar:d.name_en}</option>)}</select></label>
   <label className="form-field"><span>{ar?"الفريق":"Team"}</span><select className="input" name="team" defaultValue={teamFilter}><option value="">{ar?"كل الفرق":"All teams"}</option>{teams.map(t=><option key={t.id} value={t.id}>{ar?t.name_ar:t.name_en}</option>)}</select></label>
   <label className="form-field"><span>{ar?"الترتيب الأبجدي":"Alphabetical order"}</span><select className="input" name="sort" defaultValue={sortFilter}><option value="">{ar?"الترتيب الافتراضي":"Default order"}</option><option value="name_asc">{ar?"الاسم: أ إلى ي":"Name: A to Z"}</option><option value="name_desc">{ar?"الاسم: ي إلى أ":"Name: Z to A"}</option></select></label>
   <div className="member-filter-actions"><button className="button" type="submit">{ar?"تطبيق الفلاتر":"Apply filters"}</button><Link className="button button-secondary" href={"/"+locale+"/members"}>{ar?"مسح":"Clear"}</Link></div>
  </form>
  <div className="directory-result-line"><span>{ar?"النتائج":"Results"}: <strong>{filtered.length}</strong> / {directoryMembers.length}</span><span>{ar?"التصدير يتبع النتائج المفلترة":"Exports follow the filtered results"}</span></div>
  {error?<p className="form-alert">{ar?"تعذر تحميل الأعضاء.":"Could not load members."}</p>:filtered.length===0?<div className="empty-state"><strong>{ar?"لا توجد نتائج":"No members found"}</strong><p>{ar?"غيّر الفلاتر أو أضف عضواً جديداً.":"Adjust the filters or add a new member."}</p></div>:<div className="table-wrap"><table dir="rtl" className="data-table"><thead><tr><th>{ar?"العضو":"Member"}</th><th>{ar?"الوظيفة":"Job title"}</th><th>{ar?"رقم العضوية":"Member no."}</th><th>{ar?"القسم":"Department"}</th><th>{ar?"الفريق":"Team"}</th><th>{ar?"النوع":"Type"}</th><th>{ar?"الحالة":"Status"}</th><th>{ar?"تاريخ الانضمام":"Joined"}</th><th/></tr></thead><tbody>{filtered.map(m=>{const name=[m.preferred_name||m.first_name,m.middle_name,m.last_name].filter(Boolean).join(" ");const assigned=(departmentByMember.get(m.id)||[]).map(id=>departmentById.get(id)).filter(Boolean) as Department[];const assignedTeams=(teamsByMember.get(m.id)||[]).map(id=>teamById.get(id)).filter(Boolean) as {id:string;name_en:string;name_ar:string}[];return <tr key={m.id}><td><div style={{display:"flex",alignItems:"center",gap:"12px"}}>{m.profile_photo_path&&photoByPath.get(m.profile_photo_path)?<img src={photoByPath.get(m.profile_photo_path)!} alt={name} style={{width:42,height:42,objectFit:"cover",borderRadius:"50%"}}/>:<span aria-hidden="true" style={{width:42,height:42,display:"inline-flex",alignItems:"center",justifyContent:"center",borderRadius:"50%",background:"var(--surface-muted)",fontWeight:600}}>{name.trim().slice(0,1).toLocaleUpperCase(locale)}</span>}<div><Link dir="auto" className="member-name member-name-auto" href={"/"+locale+"/members/"+m.id}>{name}</Link><small dir="ltr" className="member-row-secondary member-data-ltr">{m.member_phones?.find(p=>p.is_primary)?.phone_number||m.member_phones?.[0]?.phone_number||"—"}</small></div></div></td><td>{m.job_title||"—"}</td><td dir="ltr" className="member-data-ltr">{m.member_number||"—"}</td><td dir={ar?"rtl":"ltr"} className={ar?"member-data-rtl":"member-data-ltr"}>{assigned.length?assigned.map(d=>ar?d.name_ar:d.name_en).join(", "):"—"}</td><td>{assignedTeams.length?assignedTeams.map(t=>ar?t.name_ar:t.name_en).join(", "):"—"}</td><td>{m.member_type==="PERMANENT"?(ar?"دائم":"Permanent"):(ar?"مؤقت":"Temporary")}</td><td><span className={"status-chip status-"+m.status.toLowerCase()}>{statusLabel(m.status)}</span></td><td dir="ltr" className="member-data-ltr">{m.joined_on||"—"}</td><td><Link href={"/"+locale+"/members/"+m.id} className="text-link">{ar?"فتح الملف":"Open profile"} ↗</Link></td></tr>})}</tbody></table></div>}
 </section>
 <section className="data-panel">
  <div className="section-heading"><div><p className="eyebrow">{ar?"ملف جديد":"NEW RECORD"}</p><h2>{ar?"إضافة عضو":"Add a member"}</h2><p className="page-subtitle">{ar?"رقم العضوية يُنشأ تلقائياً. يمكن إسناد العضو إلى أكثر من قسم.":"Member numbers are generated automatically. A member can belong to multiple departments."}</p></div></div>
  <form action={createMember} className="record-form"><input type="hidden" name="locale" value={locale}/><div className="form-grid">
   <label className="form-field form-field-wide"><span>{ar?"الاسم بالكامل *":"Full name *"}</span><input className="input" name="full_name" required maxLength={250} placeholder={ar?"اكتب الاسم بالكامل هنا":"Enter the member's full name"}/></label>
   <label className="form-field form-field-wide"><span>{ar?"صورة العضو":"Member photo"}</span><input className="input" type="file" name="profile_photo" accept="image/jpeg,image/png,image/webp"/><small className="muted">{ar?"اختياري — JPG أو PNG أو WEBP حتى 5 ميجابايت":"Optional — JPG, PNG or WEBP up to 5 MB"}</small></label>
   <label className="form-field"><span>{ar?"الاسم المفضل":"Preferred name"}</span><input className="input" name="preferred_name" maxLength={100}/></label>
   <label className="form-field"><span>{ar?"رقم العضوية":"Member number"}</span><input className="input" value={ar?"يُنشأ تلقائياً عند الحفظ":"Assigned automatically when saved"} readOnly aria-readonly="true"/><small className="muted">{ar?"لا يمكن تغييره يدوياً.":"This number cannot be edited manually."}</small></label>
   <label className="form-field"><span>{ar?"رقم الهاتف":"Phone number"}</span><input className="input" name="phone_number" type="tel" maxLength={40}/></label>
   <label className="form-field"><span>{ar?"البريد الإلكتروني":"Email"}</span><input className="input" name="email" type="email" maxLength={254}/></label>
   <label className="form-field"><span>{ar?"الوظيفة":"Job title"}</span><input className="input" name="job_title" maxLength={120}/></label>
   <label className="form-field"><span>{ar?"الرقم القومي":"National ID"}</span><input className="input" name="national_id" maxLength={40}/></label>
   <label className="form-field"><span>{ar?"نوع العضوية":"Membership type"}</span><select className="input" name="member_type"><option value="PERMANENT">{ar?"دائم":"Permanent"}</option><option value="TEMPORARY">{ar?"مؤقت":"Temporary"}</option></select></label>
   <label className="form-field"><span>{ar?"الحالة":"Status"}</span><select className="input" name="status"><option value="ACTIVE">{ar?"نشط":"Active"}</option><option value="INACTIVE">{ar?"غير نشط":"Inactive"}</option><option value="SUSPENDED">{ar?"موقوف":"Suspended"}</option><option value="FORMER_MEMBER">{ar?"عضو سابق":"Former member"}</option></select></label>
   <label className="form-field"><span>{ar?"تاريخ الميلاد":"Date of birth"}</span><input className="input" name="date_of_birth" type="date"/></label>
   <label className="form-field"><span>{ar?"تاريخ الانضمام":"Join date"}</span><input className="input" name="joined_on" type="date"/></label>
   <div className="form-field form-field-wide"><span>{ar?"الأقسام":"Departments"}</span>{departments.length?<div className="member-department-options">{departments.map(d=><label key={d.id} className="member-department-option"><input type="checkbox" name="department_ids" value={d.id}/><span>{ar?d.name_ar:d.name_en}</span></label>)}</div>:<small className="muted">{ar?"لا توجد أقسام نشطة بعد.":"No active departments yet."}</small>}</div>
   <label className="form-field form-field-wide"><span>{ar?"ملاحظات":"Notes"}</span><textarea className="input" name="notes" rows={3} maxLength={4000}/></label>
  </div><button className="button" type="submit">{ar?"حفظ العضو":"Save member"} ↗</button></form>
 </section>
 </>;
}
