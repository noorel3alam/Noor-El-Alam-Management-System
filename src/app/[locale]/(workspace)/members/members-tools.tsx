"use client";
import {useMemo,useState} from "react";
import {importMembers} from "../actions";

type MemberRow={member_number:string|null;first_name:string;middle_name:string|null;last_name:string;preferred_name:string|null;email:string|null;job_title:string|null;national_id:string|null;member_type:"PERMANENT"|"TEMPORARY";status:"ACTIVE"|"INACTIVE"|"SUSPENDED"|"FORMER_MEMBER"|"PENDING";joined_on:string|null;date_of_birth:string|null;notes:string|null;phone_number:string|null};
type Props={locale:"en"|"ar";members:MemberRow[]};
type XlsxModule=typeof import("xlsx");
type ImportRow={first_name:string;middle_name?:string;last_name:string;preferred_name?:string;email?:string;job_title?:string;national_id?:string;member_type:"PERMANENT"|"TEMPORARY";status:"ACTIVE"|"INACTIVE"|"SUSPENDED"|"FORMER_MEMBER";joined_on?:string;date_of_birth?:string;notes?:string;phone_number?:string};
const aliases:Record<string,string>={
"firstname":"first_name","first name":"first_name","الاسم الاول":"first_name","الاسم الأول":"first_name","الاسم":"full_name","full name":"full_name","رقم":"serial",
"middlename":"middle_name","middle name":"middle_name","الاسم الاوسط":"middle_name","الاسم الأوسط":"middle_name",
"lastname":"last_name","last name":"last_name","family name":"last_name","اسم العائلة":"last_name",
"preferredname":"preferred_name","preferred name":"preferred_name","الاسم المفضل":"preferred_name",
"email":"email","email address":"email","البريد الإلكتروني":"email","job title":"job_title","jobtitle":"job_title","الوظيفة":"job_title",
"nationalid":"national_id","national id":"national_id","رقم قومي":"national_id","رقم القومي":"national_id","الرقم القومي":"national_id",
"membertype":"member_type","member type":"member_type","membership type":"member_type","نوع العضوية":"member_type",
"status":"status","الحالة":"status","joinedon":"joined_on","join date":"joined_on","joined on":"joined_on","تاريخ الانضمام":"joined_on",
"dateofbirth":"date_of_birth","date of birth":"date_of_birth","dob":"date_of_birth","تاريخ الميلاد":"date_of_birth",
"notes":"notes","ملاحظات":"notes","العنوان":"notes","phone":"phone_number","phone number":"phone_number","رقم الهاتف":"phone_number","رقم الموبايل":"phone_number"
};
const clean=(v:unknown)=>String(v??"").trim();
const normalizeHeader=(v:unknown)=>clean(v).toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g,"").replace(/[أإآ]/g,"ا").replace(/\s+/g," ");
function dateValue(v:unknown,XLSX:XlsxModule){if(v instanceof Date&&!Number.isNaN(v.getTime()))return v.toISOString().slice(0,10);if(typeof v==="number"&&v>10000){const d=XLSX.SSF.parse_date_code(v);return d?String(d.y).padStart(4,"0")+"-"+String(d.m).padStart(2,"0")+"-"+String(d.d).padStart(2,"0"):"";}const s=clean(v);if(!s)return "";const iso=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);if(iso)return iso[1]+"-"+iso[2].padStart(2,"0")+"-"+iso[3].padStart(2,"0");const dmy=s.match(/^(\d{1,2})[\/. -](\d{1,2})[\/. -](\d{4})$/);if(dmy)return dmy[3]+"-"+dmy[2].padStart(2,"0")+"-"+dmy[1].padStart(2,"0");return "";}
function parseRows(rows:Record<string,unknown>[],XLSX:XlsxModule):{valid:ImportRow[];errors:string[]}{
 const valid:ImportRow[]=[],errors:string[]=[];
 rows.forEach((raw,i)=>{
  const row:Record<string,string>={};
  for(const [k,v] of Object.entries(raw)){const normalized=normalizeHeader(k);const key=aliases[normalized]||aliases[clean(k)]||normalized.replace(/[^a-z0-9]+/g,"_");row[key]=clean(v);}
  // Ignore completely empty spreadsheet rows (including rows that only contain a serial number).
  const meaningful=Object.entries(row).filter(([key,value])=>key!=="serial"&&key!=="_1"&&value.trim());
  if(!meaningful.length)return;
  let first=row.first_name||"",middle=row.middle_name||"",last=row.last_name||"";
  if(row.full_name&&!first&&!last){const parts=row.full_name.split(/\s+/).filter(Boolean);if(parts.length>=2){first=parts[0];last=parts[parts.length-1];middle=parts.slice(1,-1).join(" ");}}
  if(!first||!last){errors.push("Row "+(i+2)+": first name and last name are required.");return;}
  const typeRaw=(row.member_type||"PERMANENT").toUpperCase(),statusRaw=(row.status||"ACTIVE").toUpperCase();
  const member_type=typeRaw==="TEMPORARY"||typeRaw==="مؤقت"?"TEMPORARY":"PERMANENT";
  const statusMap:Record<string,ImportRow["status"]>={ACTIVE:"ACTIVE",INACTIVE:"INACTIVE",SUSPENDED:"SUSPENDED",FORMER_MEMBER:"FORMER_MEMBER","نشط":"ACTIVE","غير نشط":"INACTIVE","موقوف":"SUSPENDED","عضو سابق":"FORMER_MEMBER"};
  const status=statusMap[statusRaw]||"ACTIVE";
  valid.push({first_name:first,middle_name:middle||undefined,last_name:last,preferred_name:row.preferred_name||undefined,email:row.email||undefined,job_title:row.job_title||undefined,national_id:row.national_id||undefined,member_type,status,joined_on:dateValue(row.joined_on,XLSX)||undefined,date_of_birth:dateValue(row.date_of_birth,XLSX)||undefined,notes:row.notes||undefined,phone_number:row.phone_number||undefined});
 });
 return {valid,errors};
}
export function MembersTools({locale,members}:Props){
 const ar=locale==="ar",[rows,setRows]=useState<ImportRow[]>([]),[errors,setErrors]=useState<string[]>([]),[fileName,setFileName]=useState(""),[busy,setBusy]=useState(false);
 const rowsJson=useMemo(()=>JSON.stringify(rows),[rows]);
 const text=ar?{importTitle:"استيراد من Excel",importDesc:"ارفع ملف Excel أو CSV. راجع الصفوف قبل إضافتها؛ لن يتم استبدال الأعضاء الموجودين.",choose:"اختيار ملف Excel",template:"تنزيل نموذج Excel",export:"تصدير Excel",pdf:"تصدير PDF / طباعة",ready:"صف جاهز للاستيراد",invalid:"صف غير صالح",submit:"إضافة الأعضاء",empty:"اختر ملفاً لعرض معاينة البيانات.",first:"الاسم الأول",last:"اسم العائلة",phone:"الهاتف",number:"رقم العضوية",noFile:"لم يتم اختيار ملف"}:{importTitle:"Excel import",importDesc:"Upload an Excel or CSV file. Review the rows before importing; existing members will never be overwritten.",choose:"Choose Excel file",template:"Download Excel template",export:"Export Excel",pdf:"Export PDF / Print",ready:"rows ready to import",invalid:"invalid rows",submit:"Add members",empty:"Choose a file to preview its data.",first:"First name",last:"Last name",phone:"Phone",number:"Member number",noFile:"No file selected"};
 async function handleFile(file?:File){if(!file)return;setBusy(true);setFileName(file.name);setRows([]);setErrors([]);try{const XLSX=await import("xlsx");if(file.size>10*1024*1024)throw new Error(ar?"حجم الملف أكبر من 10 ميجابايت.":"File exceeds 10 MB.");const data=await file.arrayBuffer();const book=XLSX.read(data,{type:"array",cellDates:true});const sheet=book.Sheets[book.SheetNames[0]];if(!sheet)throw new Error(ar?"الملف لا يحتوي على ورقة بيانات.":"The workbook has no worksheet.");const source=XLSX.utils.sheet_to_json<Record<string,unknown>>(sheet,{defval:"",raw:true});const result=parseRows(source,XLSX);setRows(result.valid.slice(0,200));setErrors([...result.errors,...(result.valid.length>200?["Only the first 200 valid rows can be imported at once."]:[])]);}catch(e){setErrors([e instanceof Error?e.message:"Could not read this file."]);}finally{setBusy(false);}}
 async function workbook(data:Record<string,string>[],name:string){const XLSX=await import("xlsx");const sheet=XLSX.utils.json_to_sheet(data);const book=XLSX.utils.book_new();XLSX.utils.book_append_sheet(book,sheet,"Members");XLSX.writeFile(book,name);}
 async function exportMembers(){const data=members.map(m=>({[ar?"رقم العضوية":"Member number"]:m.member_number||"",[ar?"الاسم بالكامل":"Full name"]:[m.preferred_name||m.first_name,m.middle_name,m.last_name].filter(Boolean).join(" "),[ar?"الاسم المفضل":"Preferred name"]:m.preferred_name||"",[ar?"البريد الإلكتروني":"Email"]:m.email||"",[ar?"الوظيفة":"Job title"]:m.job_title||"",[ar?"الرقم القومي":"National ID"]:m.national_id||"",[ar?"رقم الهاتف":"Phone number"]:m.phone_number||"",[ar?"نوع العضوية":"Membership type"]:m.member_type,[ar?"الحالة":"Status"]:m.status,[ar?"تاريخ الميلاد":"Date of birth"]:m.date_of_birth||"",[ar?"تاريخ الانضمام":"Join date"]:m.joined_on||""}));workbook(data,"noor-el-alam-members.xlsx");}
 async function downloadTemplate(){const data=[{full_name:"",preferred_name:"",email:"",job_title:"",national_id:"",phone_number:"",member_type:"PERMANENT",status:"ACTIVE",date_of_birth:"",joined_on:"",notes:""}];workbook(data,"noor-el-alam-members-template.xlsx");}
 return <section className="data-panel members-tools" id="member-import-export"><div className="section-heading"><div><p className="eyebrow">{ar?"إدارة البيانات":"DATA MANAGEMENT"}</p><h2>{text.importTitle} &amp; {ar?"التصدير":"Export"}</h2><p className="page-subtitle">{text.importDesc}</p></div></div>
 <div className="member-tool-actions"><button className="button" type="button" onClick={exportMembers}>{text.export} ↓</button><button className="button button-secondary" type="button" onClick={()=>window.print()}>{text.pdf} ↓</button><button className="text-link" type="button" onClick={downloadTemplate}>{text.template} ↓</button></div>
 <form action={importMembers} className="import-form"><input type="hidden" name="locale" value={locale}/><input type="hidden" name="rows" value={rowsJson}/><label className="file-drop"><input type="file" accept=".xlsx,.xls,.csv" onChange={e=>handleFile(e.target.files?.[0])}/><strong>{text.choose}</strong><span>{fileName||text.noFile}</span><small>.xlsx, .xls, .csv · Max 10 MB · 200 rows per import</small></label>
 {busy&&<p className="muted">{ar?"جارٍ قراءة الملف…":"Reading workbook…"}</p>}
 {rows.length>0&&<><p className="import-summary"><strong>{rows.length}</strong> {text.ready}</p><div className="table-wrap"><table className="data-table"><thead><tr><th>{ar?"الاسم بالكامل":"Full name"}</th><th>{text.phone}</th></tr></thead><tbody>{rows.slice(0,5).map((r,i)=><tr key={i}><td>{[r.first_name,r.middle_name,r.last_name].filter(Boolean).join(" ")}</td><td>{r.phone_number||"—"}</td></tr>)}</tbody></table></div><button className="button" type="submit" disabled={busy}>{text.submit} ({rows.length}) ↗</button></>}
 {rows.length===0&&<p className="muted">{text.empty}</p>}
 {errors.length>0&&<div className="import-errors" role="status"><strong>{errors.length} {text.invalid}</strong><ul>{errors.slice(0,8).map((e,i)=><li key={i}>{e}</li>)}</ul></div>}
 </form></section>;
}
