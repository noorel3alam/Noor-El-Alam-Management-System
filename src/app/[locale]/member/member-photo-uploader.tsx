"use client";

import Image from "next/image";
import {useState,type FormEvent} from "react";
import {useRouter} from "next/navigation";
import {createClient} from "@/lib/supabase/client";

export function MemberPhotoUploader({locale,currentPhotoUrl}:{locale:"en"|"ar";currentPhotoUrl:string|null}) {
  const ar=locale==="ar",router=useRouter();
  const [busy,setBusy]=useState(false),[message,setMessage]=useState(""),[error,setError]=useState("");
  async function upload(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();setBusy(true);setMessage("");setError("");
    const form=new FormData(event.currentTarget),file=form.get("photo");
    const extensions:Record<string,string>={"image/jpeg":"jpg","image/png":"png","image/webp":"webp"};
    if(!(file instanceof File)||!file.size||!extensions[file.type]||file.size>5*1024*1024) {
      setError(ar?"اختر صورة JPG أو PNG أو WebP بحجم لا يتجاوز 5 ميجابايت.":"Choose a JPG, PNG, or WebP image no larger than 5 MB.");setBusy(false);return;
    }
    const supabase=createClient();
    const {data:{user},error:userError}=await supabase.auth.getUser();
    if(userError||!user){setError(ar?"انتهت الجلسة. سجّل الدخول مرة أخرى.":"Your session expired. Please sign in again.");setBusy(false);return;}
    const {data:old}=await supabase.from("members").select("profile_photo_path").eq("auth_user_id",user.id).maybeSingle();
    const path=user.id+"/"+crypto.randomUUID()+"."+extensions[file.type];
    const {error:uploadError}=await supabase.storage.from("member-photos").upload(path,file,{upsert:false,contentType:file.type,cacheControl:"3600"});
    if(uploadError){setError(ar?"تعذر رفع الصورة. حاول مرة أخرى.":"The photo could not be uploaded. Please try again.");setBusy(false);return;}
    const {error:saveError}=await supabase.rpc("update_own_member_photo_path",{new_path:path});
    if(saveError){
      await supabase.storage.from("member-photos").remove([path]);
      setError(ar?"تم رفع الصورة لكن تعذر ربطها بملفك. حاول مرة أخرى.":"The upload succeeded but could not be attached to your profile. Please try again.");
      setBusy(false);return;
    }
    if(old?.profile_photo_path?.startsWith(user.id+"/"))await supabase.storage.from("member-photos").remove([old.profile_photo_path]);
    setMessage(ar?"تم تحديث صورتك الشخصية.":"Your profile photo has been updated.");
    setBusy(false);router.refresh();
  }
  return <section className="member-photo-uploader">
    <div className="member-photo-preview">{currentPhotoUrl?<Image src={currentPhotoUrl} alt={ar?"صورتك الشخصية":"Your profile photo"} width={88} height={88} unoptimized/>:<span aria-hidden="true">ن</span>}</div>
    <div className="member-photo-copy"><strong>{ar?"الصورة الشخصية":"Profile photo"}</strong><p className="muted">{ar?"صورة JPG أو PNG أو WebP، بحد أقصى 5 ميجابايت.":"JPG, PNG, or WebP. Maximum size 5 MB."}</p>
      <form onSubmit={upload} className="member-photo-form"><input type="file" name="photo" accept="image/jpeg,image/png,image/webp" required/><button className="button button-secondary" type="submit" disabled={busy}>{busy?(ar?"جارٍ الرفع…":"Uploading…"):(ar?"رفع الصورة":"Upload photo")}</button></form>
      {error&&<p className="form-alert" role="alert">{error}</p>}{message&&<p className="success-banner" role="status">{message}</p>}
    </div>
  </section>;
}
