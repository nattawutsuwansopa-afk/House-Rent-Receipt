# เพิ่มลบบัญชี / แสดงรหัสผ่านที่พิมพ์ / ลืมรหัสผ่าน

## ติดตั้งเว็บ
1. สำรองไฟล์ JSON ของแต่ละโปรไฟล์ **ก่อนอัปเดต** และห้ามล้างข้อมูลเว็บไซต์
2. อัปโหลด `index.html`, `account-auth.js`, `admin-online.html`, `cloud-control.js`, `sw.js` ไปยัง GitHub Repository เดิม แล้ว Commit changes
3. ไม่ต้องเขียนทับ `admin-notice.js`, `system-status.js`, `usage-config.js`
4. ที่ Supabase > Authentication > URL Configuration: เพิ่ม Redirect URLs ทั้งสองรายการ
   - `https://nattawutsuwansopa-afk.github.io/House-Rent-Receipt/`
   - `https://nattawutsuwansopa-afk.github.io/House-Rent-Receipt/admin-online.html`
5. เปิด Email provider / Confirm email และตั้งค่าระบบส่งอีเมลตามต้องการ ตรวจสอบข้อจำกัดของอีเมลในแพ็กเกจที่ใช้

## การเปิดใช้ปุ่มลบบัญชีจริง (จำเป็น)
6. ใน Supabase Dashboard > Edge Functions ให้สร้างฟังก์ชันชื่อ `admin-delete-user` แล้ววางโค้ดจากไฟล์ `supabase/functions/admin-delete-user/index.ts` และ Deploy
7. ต้องให้ฟังก์ชันเข้าถึง environment variables `SUPABASE_URL`, `SUPABASE_ANON_KEY` และ `SUPABASE_SERVICE_ROLE_KEY` จาก Supabase ฝั่งเซิร์ฟเวอร์เท่านั้น (โครงการ Supabase โดยทั่วไปมีค่าเหล่านี้เตรียมไว้ให้ฟังก์ชัน) ห้ามนำ Secret/Service Role key ใส่หน้าเว็บหรือ GitHub
8. ต้องติดตั้ง SQL `supabase-setup.sql` และ `supabase-registration.sql` จากชุดก่อนหน้าไว้แล้ว และผู้ดูแลได้รับสิทธิ์ใน `app_admins`
9. ลองเปิดหน้าผู้ดูแลออนไลน์และทดสอบกับบัญชีทดลองก่อนลบบัญชีจริง

## ข้อควรระวัง
- ปุ่มแสดง/ซ่อนรหัสผ่าน แสดงได้เฉพาะรหัสที่ผู้ใช้กำลังพิมพ์ **ไม่สามารถอ่านรหัสผ่านเดิมที่เก็บใน Supabase**
- ปุ่มลืมรหัสผ่านส่งลิงก์ไปที่อีเมลที่สมัครไว้ ไม่เปลี่ยนรหัสผ่านโดยผู้ดูแล
- การลบบัญชีเป็นการลบบัญชี Authentication บน Supabase และข้อมูลใน `app_devices` ที่ผูก foreign key cascade แต่ **ไม่ลบ** ใบเสร็จใน Local Storage ของแต่ละเครื่อง
- ผู้ใช้ยังอาจเปิดข้อมูลเก่าในเครื่องออฟไลน์ได้ ไม่ควรใช้เป็นวิธีลบข้อมูลส่วนบุคคลจากเครื่องอื่น
- ฟังก์ชันลบบัญชีตรวจสอบสิทธิ์ผู้ดูแลฝั่งเซิร์ฟเวอร์ ป้องกันการลบบัญชีตัวเองหรือบัญชีผู้ดูแลอื่นจากปุ่มนี้
- **ยังไม่ได้ติดตั้ง Edge Function บน Supabase** ต้อง Deploy ตามขั้นตอนก่อนใช้ปุ่มลบได้จริง
