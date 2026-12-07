/* Online administrative controls. Ordinary users do NOT need to register manually.
   Controls require the accompanying Supabase SQL migration and enabled Anonymous sign-ins.
   Local receipts remain local; the remote user record is an anonymous browser identity. */
(function(){
 'use strict';
 const URL='https://znqebdbowfieicjszqzy.supabase.co';
 const KEY='sb_publishable_8g_rGkEmtJlMi-AaBzeDng_eUNYEgQ2';
 let db=null, currentName='', blocked=false, fetching=false, remoteMaintenance=null;
 const $=id=>document.getElementById(id);
 async function loadClient(){
   if(db)return db;
   const m=await import('https://esm.sh/@supabase/supabase-js@2');
   db=m.createClient(URL,KEY,{auth:{storageKey:'rent-receipt-anonymous-auth-v1',persistSession:true,autoRefreshToken:true}});
   return db;
 }
 function overlay(){
   const local=window.RENT_RECEIPT_SYSTEM_STATUS||{};
   const stop=blocked||remoteMaintenance?.maintenance===true||local.maintenance===true;
   const e=$('maintenanceScreen');if(!e)return;
   e.hidden=!stop;
   $('maintenanceMessage').textContent=blocked?'อุปกรณ์นี้ถูกระงับการเข้าใช้งานจากผู้ดูแลระบบ โปรดติดต่อผู้ดูแลระบบ':
     remoteMaintenance?.maintenance===true?String(remoteMaintenance.message||'ระบบกำลังปรับปรุง กรุณากลับมาใช้งานภายหลัง'):
     String(local.message||'ระบบกำลังปรับปรุง กรุณากลับมาใช้งานภายหลัง');
 }
 async function refresh(){
   if(fetching||!navigator.onLine)return;fetching=true;
   try{
     const r=await fetch(URL+'/rest/v1/app_settings?id=eq.1&select=maintenance,message',{headers:{apikey:KEY},cache:'no-store'});
     if(!r.ok)throw Error('app_settings ไม่พร้อม: HTTP '+r.status);
     const rows=await r.json();remoteMaintenance=rows[0]||null;
     if(currentName){
       const c=await loadClient();const {data:{session}}=await c.auth.getSession();
       if(session){const {data,error}=await c.rpc('report_device',{p_name:currentName});if(error)throw error;blocked=data===true;}
     }
     overlay();
   }catch(e){console.warn('ยังตรวจสถานะออนไลน์ไม่ได้ ใช้การตั้งค่าในเครื่องระหว่างนี้:',e.message)}
   finally{fetching=false}
 }
 async function openProfile(name){
   currentName=String(name||'').slice(0,70);
   if(!navigator.onLine)return;
   try{
     const c=await loadClient();
     let {data:{session}}=await c.auth.getSession();
     if(!session){const {data,error}=await c.auth.signInAnonymously();if(error)throw error;session=data.session;}
     const {data,error}=await c.rpc('report_device',{p_name:currentName});if(error)throw error;
     blocked=data===true;overlay();
   }catch(e){console.warn('ลงทะเบียนอุปกรณ์ออนไลน์ไม่สำเร็จ:',e.message)}
   refresh();
 }
 window.rentCloud={refresh,openProfile};
 window.addEventListener('online',refresh);
 window.addEventListener('focus',refresh);
 document.addEventListener('DOMContentLoaded',()=>{refresh();setInterval(refresh,60000)});
})();
