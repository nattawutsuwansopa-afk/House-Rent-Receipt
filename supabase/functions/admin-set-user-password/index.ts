// Change user passwords from an authenticated admin session only.
// Keep the service-role key server-side. No password data is written to logs.
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
 'Access-Control-Allow-Origin':'https://nattawutsuwansopa-afk.github.io',
 'Access-Control-Allow-Headers':'authorization, apikey, x-client-info, content-type',
 'Access-Control-Allow-Methods':'POST, OPTIONS',
};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,'Content-Type':'application/json','Cache-Control':'no-store'}});
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response(null,{headers:cors});
 if(req.method!=='POST')return json({error:'Method not allowed'},405);
 try{
  const url=Deno.env.get('SUPABASE_URL');
  const anon=Deno.env.get('SUPABASE_ANON_KEY');
  const service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if(!url||!anon||!service)return json({error:'Server configuration missing'},500);
  const token=req.headers.get('Authorization')?.replace(/^Bearer\s+/i,'')||'';
  if(!token)return json({error:'Unauthenticated'},401);
  const caller=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false},global:{headers:{Authorization:`Bearer ${token}`}}});
  const {data:{user},error:identityError}=await caller.auth.getUser(token);
  if(identityError||!user)return json({error:'Unauthenticated'},401);
  const {data:isAdmin,error:roleError}=await caller.rpc('is_app_admin');
  if(roleError||isAdmin!==true)return json({error:'Forbidden'},403);
  const payload=await req.json().catch(()=>null);
  const id=payload?.user_id, password=payload?.password;
  if(typeof id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))return json({error:'Invalid user ID'},400);
  if(typeof password!=='string'||password.length<12||password.length>128)return json({error:'Password must be 12-128 characters'},400);
  if(user.id===id)return json({error:'Use change-own-password screen for this account'},403);
  const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:otherAdmin,error:checkError}=await admin.from('app_admins').select('user_id').eq('user_id',id).maybeSingle();
  if(checkError)return json({error:'Failed to verify account permissions'},500);
  if(otherAdmin)return json({error:'Cannot reset another administrator from this screen'},403);
  const {error}=await admin.auth.admin.updateUserById(id,{password});
  if(error)return json({error:'Password update failed: '+error.message},400);
  return json({success:true});
 }catch(_){return json({error:'Server error'},500)}
});
