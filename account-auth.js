/* Registered user authentication: no receipt data is uploaded here. */
(async function(){
 'use strict';
 const BASE='https://znqebdbowfieicjszqzy.supabase.co';
 const KEY='sb_publishable_8g_rGkEmtJlMi-AaBzeDng_eUNYEgQ2';
 const $=id=>document.getElementById(id);
 const gate=$('accountAuthGate'),message=$('accountAuthMessage');
 gate.hidden=false;
 function say(t){message.textContent=t}
 function busy(state){$('accountLoginButton').disabled=state;$('accountSignupButton').disabled=state}
 let client;
 try{
  const lib=await import('https://esm.sh/@supabase/supabase-js@2');
  client=lib.createClient(BASE,KEY,{auth:{storageKey:'rent-receipt-user-account-v1',persistSession:true,autoRefreshToken:true}});
 }catch(e){say('โหลดระบบบัญชีไม่สำเร็จ กรุณาเชื่อมต่ออินเทอร์เน็ตเพื่อเข้าสู่ระบบครั้งแรก');return}
 async function unlock(){
  const {data:{user},error}=await client.auth.getUser();
  if(error||!user||user.is_anonymous){window.receiptAccount=null;gate.hidden=false;say('เข้าสู่ระบบด้วยบัญชีของคุณก่อนใช้งาน');return}
  // Existing admin suspension record is enforced in the web UI; remote data must enforce RLS separately.
  const {data:record,error:checkError}=await client.from('app_devices').select('suspended').eq('user_id',user.id).maybeSingle();
  if(checkError){gate.hidden=false;say('ตรวจสอบสถานะบัญชีไม่สำเร็จ: '+checkError.message);return}
  if(record?.suspended){window.receiptAccount=null;gate.hidden=false;say('บัญชีนี้ถูกระงับการใช้งาน กรุณาติดต่อผู้ดูแลระบบ');return}
  window.receiptAccount={uid:user.id,email:user.email||''};
  $('accountEmailLabel').textContent=user.email||'—';gate.hidden=true;
  window.receiptRefreshProfiles?.();
  window.rentCloud?.refresh?.();
 }
 const values=()=>({email:$('accountAuthEmail').value.trim(),password:$('accountAuthPassword').value});
 $('accountAuthForm').onsubmit=async e=>{e.preventDefault();busy(true);say('กำลังเข้าสู่ระบบ…');try{const {error}=await client.auth.signInWithPassword(values());if(error)throw error;await unlock()}catch(err){say('เข้าสู่ระบบไม่สำเร็จ: '+err.message)}finally{busy(false);$('accountAuthPassword').value=''}};
 $('accountSignupButton').onclick=async()=>{const {email,password}=values(),name=$('accountAuthName').value.trim();if(!name){say('กรุณากรอกชื่อ–นามสกุลก่อนลงทะเบียน');return}if(!email||password.length<6){say('กรุณากรอกอีเมลและรหัสผ่านอย่างน้อย 6 ตัวอักษร');return}busy(true);try{const {data,error}=await client.auth.signUp({email,password,options:{data:{display_name:name},emailRedirectTo:location.origin+location.pathname}});if(error)throw error;if(data.session){say('ลงทะเบียนสำเร็จ');await unlock()}else say('ลงทะเบียนแล้ว โปรดเปิดอีเมลเพื่อยืนยันบัญชี จากนั้นกลับมาเข้าสู่ระบบ')}catch(err){say('ลงทะเบียนไม่สำเร็จ: '+err.message)}finally{busy(false);$('accountAuthPassword').value=''}};
 $('accountLogoutButton').onclick=async()=>{if(!confirm('ออกจากระบบบัญชี? ข้อมูลที่ยังไม่ได้บันทึกจะไม่ถูกเก็บ'))return;await client.auth.signOut();location.reload()};
 window.receiptAccountClient=client;
 if(navigator.onLine)await unlock();else say('กรุณาเชื่อมต่ออินเทอร์เน็ตเพื่อยืนยันบัญชี ก่อนใช้งานโปรไฟล์เดิม');
})();
