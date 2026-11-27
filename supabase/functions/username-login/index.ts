import { createClient } from "npm:@supabase/supabase-js@2.96.0";
const headers = { "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Content-Type": "application/json", "Cache-Control": "no-store" };
Deno.serve(async req => {
 const origin=req.headers.get("origin") ?? "";
 const allowedOrigins=(Deno.env.get("APP_ORIGINS") ?? "http://localhost:3000,http://127.0.0.1:3000,https://best-move-fitness.vercel.app").split(",");
 if(origin && !allowedOrigins.includes(origin)) return new Response("Forbidden",{status:403});
 const responseHeaders={...headers,"Access-Control-Allow-Origin":origin,"Vary":"Origin"};
 const reply=(body: unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:responseHeaders});
 if(req.method==="OPTIONS") return new Response("ok",{headers:responseHeaders});
 if(req.method!=="POST") return reply({error:"Method not allowed"},405);
 try {
 const {username,password}=await req.json();
 if(typeof username!=="string"||! /^[a-z0-9_]{3,24}$/i.test(username)||typeof password!=="string"||password.length>1024) return reply({error:"Invalid username or password"},400);
 const url=Deno.env.get("SUPABASE_URL")!;
 const admin=createClient(url,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false,autoRefreshToken:false}});
 const normalized=username.toLowerCase();
 const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(normalized));
 const bucket=Array.from(new Uint8Array(digest)).map(v=>v.toString(16).padStart(2,"0")).join("");
 const {data:allowed,error:limitError}=await admin.rpc("allow_username_login",{bucket_key:bucket});
 if(limitError||!allowed) return reply({error:"Too many attempts. Try again in 10 minutes."},429);
 const {data:profile}=await admin.from("user_profiles").select("user_id").eq("username",normalized).maybeSingle();
 const found=profile ? await admin.auth.admin.getUserById(profile.user_id) : null;
 const email=found?.data?.user?.email ?? "unknown-user@invalid.example";
 const auth=createClient(url,Deno.env.get("SUPABASE_ANON_KEY")!,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data,error}=await auth.auth.signInWithPassword({email,password});
 if(error||!profile||!data.session) return reply({error:"Invalid username or password"},401);
 return reply({access_token:data.session.access_token,refresh_token:data.session.refresh_token});
 } catch { return reply({error:"Unable to sign in. Please try again."},400); }
});
