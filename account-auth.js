/* Registered user authentication: no receipt data is uploaded here. */
(async function(){
 'use strict';
 const BASE='https://znqebdbowfieicjszqzy.supabase.co';
 const KEY='sb_publishable_8g_rGkEmtJlMi-AaBzeDng_eUNYEgQ2';
 const $=id=>document.getElementById(id);
 const gate=$('accountAuthGate'),message=$('accountAuthMessage');
 gate.hidden=false;
 function say(t){message.textContent=t}
 function busy(state){$('accountLoginButton').disabled=state;$('accountSignupButton').disabled=state;$('accountForgotPassword').disabled=state}
 function showPassword(buttonId,inputId){const button=$(buttonId),input=$(inputId);button.onclick=()=>{const visible=input.type==='text';input.type=visible?'password':'text';button.textContent=visible?'แสดงรหัสผ่าน':'ซ่อนรหัสผ่าน';button.setAttribute('aria-pressed',String(!visible));};}
 showPassword('accountShowPassword','accountAuthPassword');
 showPassword('accountShowNewPassword','accountNewPassword');
 const REMEMBER_EMAIL_KEY='rent-receipt-remembered-email-v1';
 try{const rememberedEmail=localStorage.getItem(REMEMBER_EMAIL_KEY);if(rememberedEmail){$('accountAuthEmail').value=rememberedEmail;$('accountRememberEmail').checked=true}}catch(_){}
 function saveRememberedEmail(email){try{if($('accountRememberEmail').checked)localStorage.setItem(REMEMBER_EMAIL_KEY,email);else localStorage.removeItem(REMEMBER_EMAIL_KEY)}catch(_){}}
 let recoveryMode=false;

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
  // Record an authenticated visit even before the user opens a receipt profile.
  const {data:blocked,error:visitError}=await client.rpc('report_login');
  if(visitError){gate.hidden=false;say('บันทึกการเข้าใช้งานไม่สำเร็จ: '+visitError.message+' กรุณาตรวจว่ารัน SQL ล่าสุดแล้ว');return}
  if(blocked===true){window.receiptAccount=null;gate.hidden=false;say('บัญชีนี้ถูกระงับการใช้งาน กรุณาติดต่อผู้ดูแลระบบ');return}
  window.receiptAccount={uid:user.id,email:user.email||''};
  $('accountEmailLabel').textContent=user.email||'—';gate.hidden=true;
  window.receiptRefreshProfiles?.();
  window.rentCloud?.refresh?.();
 }
 const values=()=>({email:$('accountAuthEmail').value.trim(),password:$('accountAuthPassword').value});
 $('accountAuthForm').onsubmit=async e=>{e.preventDefault();busy(true);say('กำลังเข้าสู่ระบบ…');try{const {error}=await client.auth.signInWithPassword(values());if(error)throw error;saveRememberedEmail($('accountAuthEmail').value.trim());await unlock()}catch(err){say('เข้าสู่ระบบไม่สำเร็จ: '+err.message)}finally{busy(false);$('accountAuthPassword').value=''}};
 $('accountSignupButton').onclick=async()=>{const {email,password}=values(),name=$('accountAuthName').value.trim();if(!name){say('กรุณากรอกชื่อ–นามสกุลก่อนลงทะเบียน');return}if(!email||password.length!==6){say('กรุณากรอกอีเมลและรหัสผ่าน 6 ตัวอักษร');return}busy(true);try{const {data,error}=await client.auth.signUp({email,password,options:{data:{display_name:name},emailRedirectTo:location.origin+location.pathname}});if(error)throw error;saveRememberedEmail(email);if(data.session){say('ลงทะเบียนสำเร็จ');await unlock()}else say('ลงทะเบียนแล้ว โปรดเปิดอีเมลเพื่อยืนยันบัญชี จากนั้นกลับมาเข้าสู่ระบบ')}catch(err){say('ลงทะเบียนไม่สำเร็จ: '+err.message)}finally{busy(false);$('accountAuthPassword').value=''}};
 $('accountForgotPassword').onclick=async()=>{
  const email=$('accountAuthEmail').value.trim();
  if(!email||!$('accountAuthEmail').checkValidity()){say('กรุณากรอกอีเมลของบัญชีที่ต้องการตั้งรหัสผ่านใหม่ก่อน');return;}
  busy(true);
  try {const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});if(error)throw error;
   say('หากอีเมลนี้มีบัญชีอยู่ ระบบจะส่งลิงก์ตั้งรหัสผ่านใหม่ไปให้ กรุณาตรวจกล่องจดหมายและอีเมลขยะ');
  }catch(err){say('ส่งลิงก์ตั้งรหัสผ่านไม่ได้: '+err.message)}finally{busy(false)}
 };
 client.auth.onAuthStateChange((event)=>{
  if(event==='PASSWORD_RECOVERY'){
   recoveryMode=true;gate.hidden=false;$('accountAuthForm').hidden=true;$('accountResetPanel').hidden=false;
   say('ตั้งรหัสผ่านใหม่แล้วกดบันทึก');
  }
 });
 $('accountSaveNewPassword').onclick=async()=>{
  const newPassword=$('accountNewPassword').value;
  if(newPassword.length!==6){say('รหัสผ่านใหม่ต้องมี 6 ตัวอักษร');return;}
  $('accountSaveNewPassword').disabled=true;
  try{const {error}=await client.auth.updateUser({password:newPassword});if(error)throw error;
   $('accountNewPassword').value='';say('เปลี่ยนรหัสผ่านสำเร็จ กรุณาเข้าสู่ระบบใหม่');
   await client.auth.signOut();recoveryMode=false;$('accountResetPanel').hidden=true;$('accountAuthForm').hidden=false;
  }catch(err){say('เปลี่ยนรหัสผ่านไม่สำเร็จ: '+err.message)}finally{$('accountSaveNewPassword').disabled=false}
 };
 const changeDialog=$('accountChangePasswordDialog');
 $('accountChangePasswordButton').onclick=()=>{
  if(!window.receiptAccount?.uid){say('กรุณาเข้าสู่ระบบก่อน');return;}
  $('accountChangePasswordForm').reset();$('accountChangeMessage').textContent='';changeDialog.hidden=false;
  $('accountCurrentPassword').focus();
 };
 $('accountChangeCancel').onclick=()=>{changeDialog.hidden=true;$('accountChangePasswordForm').reset();};
 $('accountChangeShowPassword').onchange=e=>{
  for(const id of ['accountCurrentPassword','accountChangeNewPassword','accountChangeConfirmPassword'])$(id).type=e.target.checked?'text':'password';
 };
 $('accountChangePasswordForm').onsubmit=async e=>{
  e.preventDefault();
  const status=$('accountChangeMessage'),current=$('accountCurrentPassword').value,pass=$('accountChangeNewPassword').value,confirmPass=$('accountChangeConfirmPassword').value;
  if(pass.length!==6){status.textContent='รหัสผ่านใหม่ต้องมี 6 ตัวอักษร';return;}
  if(pass!==confirmPass){status.textContent='รหัสผ่านใหม่ทั้งสองช่องไม่ตรงกัน';return;}
  if(current===pass){status.textContent='กรุณาเลือกรหัสผ่านใหม่ที่ต่างจากรหัสเดิม';return;}
  const submit=$('accountChangeSubmit');submit.disabled=true;status.textContent='กำลังเปลี่ยนรหัสผ่าน…';
  try{
   const {data:{user},error:userError}=await client.auth.getUser();
   if(userError||!user?.email)throw new Error('ไม่พบบัญชีที่กำลังเข้าสู่ระบบ');
   // Verify the existing password before permitting a change.
   const verify=await client.auth.signInWithPassword({email:user.email,password:current});
   if(verify.error)throw new Error('รหัสผ่านปัจจุบันไม่ถูกต้อง');
   const result=await client.auth.updateUser({password:pass});
   if(result.error)throw result.error;
   $('accountChangePasswordForm').reset();status.textContent='เปลี่ยนรหัสผ่านสำเร็จ';
   window.setTimeout(()=>{changeDialog.hidden=true;status.textContent='';},1300);
  }catch(error){status.textContent='เปลี่ยนรหัสผ่านไม่สำเร็จ: '+error.message;}
  finally{submit.disabled=false;}
 };
 $('accountLogoutButton').onclick=async()=>{if(!confirm('ออกจากระบบบัญชี? ข้อมูลที่ยังไม่ได้บันทึกจะไม่ถูกเก็บ'))return;const {error}=await client.auth.signOut();if(error){say('ออกจากระบบไม่สำเร็จ: '+error.message);return;}window.receiptAccount=null;location.replace(new URL('./',location.href).href)};
 // Heartbeat while the program is open: admin shows activity within the last 3 minutes.
 setInterval(async()=>{
  if(document.hidden||!navigator.onLine||!window.receiptAccount?.uid)return;
  try{
   const {data,error}=await client.rpc('report_login');
   if(error)throw error;
   if(data===true){window.receiptAccount=null;gate.hidden=false;say('บัญชีนี้ถูกระงับการใช้งาน กรุณาติดต่อผู้ดูแลระบบ');}
  }catch(error){console.warn('บันทึกเวลาเข้าใช้งานไม่ได้',error.message)}
 },90000);
 window.receiptAccountClient=client;
 if(navigator.onLine && !recoveryMode)await unlock();else if(!navigator.onLine)say('กรุณาเชื่อมต่ออินเทอร์เน็ตเพื่อยืนยันบัญชี ก่อนใช้งานโปรไฟล์เดิม');
})();
