"use client";

import { useMemo, useState } from "react";
import { saveAttendanceRoster } from "./attendance-actions";

type Member = { id: string; first_name: string; last_name: string; member_number: string | null; departmentIds:string[]; teamIds:string[] };
type Activity = {
  id: string;
  title: string;
  startsAt: string;
  departmentId: string | null;
  teamId: string | null;
  records: { member_id: string; status: string }[];
};
type Status = "PRESENT" | "ABSENT" | "LATE" | "EXCUSED" | "LEFT_EARLY" | "UNMARKED";

const statuses: Status[] = ["PRESENT", "ABSENT", "LATE", "EXCUSED", "LEFT_EARLY", "UNMARKED"];
const initialStatuses = (activity?: Activity) => {
  const next: Record<string, Status> = {};
  for (const record of activity?.records || []) {
    if (statuses.includes(record.status as Status)) next[record.member_id] = record.status as Status;
  }
  return next;
};

export default function AttendanceRoster({
  locale,
  members,
  activities,
}: {
  locale: string;
  members: Member[];
  activities: Activity[];
}) {
  const ar = locale === "ar";
  const [activityId, setActivityId] = useState(activities[0]?.id || "");
  const [filter, setFilter] = useState("");
  const [values, setValues] = useState<Record<string, Status>>(() => initialStatuses(activities[0]));
  const [notes, setNotes] = useState<Record<string, string>>({});

  const scopedMembers = useMemo(() => {
    const activity = activities.find((item) => item.id === activityId);
    if (activity?.teamId) return members.filter((member) => member.teamIds.includes(activity.teamId!));
    if (activity?.departmentId) return members.filter((member) => member.departmentIds.includes(activity.departmentId!));
    return members;
  }, [activityId, activities, members]);

  const visibleMembers = useMemo(() => {
    const query = filter.trim().toLocaleLowerCase();
    if (!query) return scopedMembers;
    return scopedMembers.filter((member) =>
      [member.first_name, member.last_name, member.member_number || ""]
        .join(" ")
        .toLocaleLowerCase()
        .includes(query),
    );
  }, [filter, scopedMembers]);

  const counts = useMemo(() => {
    const result = { PRESENT: 0, ABSENT: 0, LATE: 0, EXCUSED: 0, LEFT_EARLY: 0, UNMARKED: 0 };
    for (const member of scopedMembers) result[values[member.id] || "UNMARKED"] += 1;
    return result;
  }, [scopedMembers, values]);

  const entries = scopedMembers
    .filter((member) => (values[member.id] || "UNMARKED") !== "UNMARKED")
    .map((member) => ({
      member_id: member.id,
      status: values[member.id],
      note: notes[member.id] || "",
    }));

  if (!activities.length || !members.length) {
    return <section className="data-panel"><p className="eyebrow">{ar ? "كشف الحضور" : "ATTENDANCE ROSTER"}</p><div className="empty-state"><p>{ar ? "أضف نشاطاً وأعضاء نشطين لبدء تسجيل الحضور." : "Create an activity and add active members to start taking attendance."}</p></div></section>;
  }

  return (
    <section className="data-panel attendance-roster">
      <div className="section-heading">
        <div><p className="eyebrow">{ar ? "كشف الحضور" : "ATTENDANCE ROSTER"}</p><h2>{ar ? "تسجيل حضور المجموعة" : "Take group attendance"}</h2><p className="muted">{ar ? "حدّد النشاط ثم سجّل أو عدّل حالة كل عضو واحفظ الكشف مرة واحدة." : "Choose a session, mark or update each member, then save the whole register once."}</p></div>
        <span className="role-pill">{entries.length} / {scopedMembers.length} {ar ? "تم تحديدهم" : "marked"}</span>
      </div>
      <form action={saveAttendanceRoster} className="record-form">
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="activity_id" value={activityId} />
        <input type="hidden" name="entries" value={JSON.stringify(entries)} />
        <div className="roster-toolbar">
          <label className="form-field roster-activity"><span>{ar ? "النشاط" : "Activity"}</span><select className="input" value={activityId} onChange={(event) => { const nextId = event.target.value; setActivityId(nextId); setValues(initialStatuses(activities.find((activity) => activity.id === nextId))); setNotes({}); }}>{activities.map((activity) => <option key={activity.id} value={activity.id}>{activity.title} · {new Date(activity.startsAt).toLocaleDateString(ar ? "ar-EG" : "en-GB", { timeZone: "Africa/Cairo" })}</option>)}</select></label>
          <label className="form-field roster-search"><span>{ar ? "بحث عن عضو" : "Find a member"}</span><input className="input" value={filter} onChange={(event) => setFilter(event.target.value)} placeholder={ar ? "الاسم أو رقم العضوية" : "Name or member number"} /></label>
        </div>
        {(activities.find((activity)=>activity.id===activityId)?.teamId||activities.find((activity)=>activity.id===activityId)?.departmentId)&&<p className="muted">{ar?"يعرض الكشف أعضاء القسم أو الفريق المرتبط بالنشاط فقط.":"This roster is limited to members assigned to the activity’s department or team."}</p>}
        <div className="roster-counts">
          <span>{ar ? "حاضر" : "Present"} <strong>{counts.PRESENT}</strong></span>
          <span>{ar ? "غائب" : "Absent"} <strong>{counts.ABSENT}</strong></span>
          <span>{ar ? "متأخر" : "Late"} <strong>{counts.LATE}</strong></span>
          <span>{ar ? "بعذر" : "Excused"} <strong>{counts.EXCUSED}</strong></span>
          <span>{ar ? "غير محدد" : "Unmarked"} <strong>{counts.UNMARKED}</strong></span>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>{ar ? "العضو" : "Member"}</th><th>{ar ? "رقم العضوية" : "Member number"}</th><th>{ar ? "الحالة" : "Status"}</th><th>{ar ? "ملاحظة" : "Note"}</th></tr></thead>
            <tbody>{visibleMembers.map((member) => (
              <tr key={member.id}>
                <td><strong>{member.first_name} {member.last_name}</strong></td>
                <td>{member.member_number || "—"}</td>
                <td><select className="input roster-status" aria-label={ar ? "حالة الحضور" : "Attendance status"} value={values[member.id] || "UNMARKED"} onChange={(event) => setValues((current) => ({ ...current, [member.id]: event.target.value as Status }))}>
                  <option value="UNMARKED">{ar ? "لم يحدد" : "Not marked"}</option>
                  <option value="PRESENT">{ar ? "حاضر" : "Present"}</option>
                  <option value="ABSENT">{ar ? "غائب" : "Absent"}</option>
                  <option value="LATE">{ar ? "متأخر" : "Late"}</option>
                  <option value="EXCUSED">{ar ? "بعذر" : "Excused"}</option>
                  <option value="LEFT_EARLY">{ar ? "انصرف مبكراً" : "Left early"}</option>
                </select></td>
                <td><input className="input roster-note" value={notes[member.id] || ""} maxLength={1000} onChange={(event) => setNotes((current) => ({ ...current, [member.id]: event.target.value }))} placeholder={ar ? "اختياري" : "Optional"} /></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
        <div className="roster-footer"><span className="muted">{ar ? "لن تتغير الحالات غير المحددة." : "Unmarked members are left unchanged."}</span><button className="button" type="submit" disabled={!entries.length}>{ar ? "حفظ كشف الحضور" : "Save attendance register"}</button></div>
      </form>
    </section>
  );
}
