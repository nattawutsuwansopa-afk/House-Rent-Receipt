// Secure server-side deletion. Never expose SUPABASE_SERVICE_ROLE_KEY in GitHub Pages.
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': 'https://nattawutsuwansopa-afk.github.io',
  'Access-Control-Allow-Headers': 'authorization, apikey, x-client-info, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (data: unknown, status=200) => new Response(JSON.stringify(data),{status,headers:{...cors,'Content-Type':'application/json'}});
Deno.serve(async req => {
  if(req.method==='OPTIONS') return new Response(null,{headers:cors});
  if(req.method!=='POST') return json({error:'Method not allowed'},405);
  try {
    const url=Deno.env.get('SUPABASE_URL')!;
    const anon=Deno.env.get('SUPABASE_ANON_KEY')!;
    const secret=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const token=req.headers.get('Authorization')?.replace(/^Bearer\s+/i,'')||'';
    if(!token) return json({error:'Unauthenticated'},401);
    const caller=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false},global:{headers:{Authorization:`Bearer ${token}`}}});
    const {data:{user},error:authError}=await caller.auth.getUser(token);
    if(authError||!user) return json({error:'Unauthenticated'},401);
    const {data:isAdmin,error:roleError}=await caller.rpc('is_app_admin');
    if(roleError||isAdmin!==true) return json({error:'Forbidden'},403);
    const payload=await req.json().catch(()=>null);
    const target=payload?.user_id;
    if(typeof target!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(target))return json({error:'Invalid user_id'},400);
    if(target===user.id) return json({error:'Cannot delete own admin account'},403);
    const admin=createClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false}});
    const {data:otherAdmin,error:adminError}=await admin.from('app_admins').select('user_id').eq('user_id',target).maybeSingle();
    if(adminError) return json({error:'Unable to check administrator permissions'},500);
    if(otherAdmin) return json({error:'Cannot delete administrator accounts from this screen'},403);
    const {error:deleteError}=await admin.auth.admin.deleteUser(target);
    if(deleteError) return json({error:deleteError.message},400);
    return json({success:true});
  }catch(_){return json({error:'Server error'},500)}
});
