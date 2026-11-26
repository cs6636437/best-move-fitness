"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { CircleUserRound } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export default function ProfileIdentity({ userId }: { userId: string }) {
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [avatar, setAvatar] = useState("");
  const [path, setPath] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    let alive = true;
    const client = getSupabaseBrowserClient()!;
    void client.from("user_profiles").select("display_name,username,avatar_path").eq("user_id",userId).maybeSingle().then(async ({data,error}) => {
      if (!alive) return;
      if(error) { setMessage("Could not load profile."); return; }
      setName(data?.display_name ?? ""); setUsername(data?.username ?? ""); setPath(data?.avatar_path ?? null);
      if(data?.avatar_path) { const {data: image}=await client.storage.from("avatars").createSignedUrl(data.avatar_path,3600); if(alive) setAvatar(image?.signedUrl ?? ""); }
    });
    return () => { alive=false; };
  },[userId]);
  async function upload(file?: File) {
    if(!file) return;
    if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>5*1024*1024) { setMessage("Choose a JPG, PNG or WebP image under 5 MB."); return; }
    setBusy(true);setMessage("");
    const client=getSupabaseBrowserClient()!;
    const newPath=userId+"/"+crypto.randomUUID()+"."+({ "image/jpeg":"jpg","image/png":"png","image/webp":"webp" }[file.type]);
    try {
      const {error}=await client.storage.from("avatars").upload(newPath,file); if(error) throw error;
      const {error: saveError}=await client.from("user_profiles").upsert({user_id:userId,avatar_path:newPath});
      if(saveError) { await client.storage.from("avatars").remove([newPath]); throw saveError; }
      const {data}=await client.storage.from("avatars").createSignedUrl(newPath,3600);
      setAvatar(data?.signedUrl ?? "");setPath(newPath);
      if(path) await client.storage.from("avatars").remove([path]);
      setMessage("Photo saved.");
    } catch { setMessage("Could not save photo. Please try again."); } finally {setBusy(false);}
  }
  async function save() {
    setBusy(true);setMessage("");
    try {
      const {error}=await getSupabaseBrowserClient()!.from("user_profiles").upsert({user_id:userId,display_name:name.trim(),username:username.trim().toLowerCase()});
      if(error) {setMessage(error.code==="23505" ? "This username is taken. Choose another." : "Could not save profile.");return;}
      setEditing(false);setMessage("Profile saved.");
    } catch {setMessage("Could not save profile.");} finally {setBusy(false);}
  }
  return <div className="identity-editor">
    <div className="identity-photo">{avatar ? <Image unoptimized src={avatar} alt="Your profile" width={84} height={84}/> : <CircleUserRound size={64}/>}</div>
    <label className="identity-photo-action">{busy ? "Saving…" : "Change photo"}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e=>{void upload(e.target.files?.[0]);e.target.value="";}}/></label>
    <h2>{name || "Your profile"}</h2><p className="identity-username">{username ? "@"+username : "Choose your username"}</p>
    {editing ? <form className="modal-form" onSubmit={e=>{e.preventDefault();void save();}}>
      <label className="field-label">Name<input required maxLength={80} value={name} onChange={e=>setName(e.target.value)}/></label>
      <label className="field-label">Username<input required pattern="[A-Za-z0-9_]{3,24}" minLength={3} maxLength={24} title="3–24 letters, numbers or underscores" value={username} onChange={e=>setUsername(e.target.value)}/></label>
      <button className="primary-submit" disabled={busy}>Save profile</button>
    </form> : <button className="identity-edit" disabled={busy} onClick={()=>setEditing(true)}>Edit profile</button>}
    {message && <p role="status">{message}</p>}
  </div>;
}
