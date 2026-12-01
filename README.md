# Rent Receipt — บันทึกการเข้าใช้งานอัตโนมัติ

อัปโหลด `index.html`, `usage-config.js`, `manifest.webmanifest`, `sw.js` ไปยัง GitHub Pages ในโฟลเดอร์เดียวกัน (แทนไฟล์เดิม) และ Commit changes. เปิดเว็บออนไลน์หนึ่งครั้งและรีโหลดเพื่อให้ Service Worker อัปเดตแคช.

หน้าเลือกโปรไฟล์แสดงประกาศให้ผู้ใช้ทราบว่า เมื่อเข้าใช้งานจะส่งชื่อโปรไฟล์ เวลา และรหัสอุปกรณ์แบบสุ่มไปยัง Google Sheets ของเจ้าของระบบโดยอัตโนมัติ ไม่มีช่องติ๊ก; ไม่ส่งข้อมูลใบเสร็จ. เมื่อออฟไลน์จะเก็บคิวในเบราว์เซอร์เพื่อส่งภายหลัง. ระบบเป็น best-effort: คำขอ `no-cors` ไม่ยืนยันว่าฝั่ง Apps Script บันทึกสำเร็จ.

Google Sheets จะมีแท็บ `Usage Log` หลัง Apps Script ได้รับข้อมูลสำเร็จ. ตรวจ Deploy Web app (Execute as Me, Who has access Anyone), URL ใน `usage-config.js`, และหน้า Executions หากยังไม่มีรายการ. `Code.gs` สำหรับติดตั้งบน Google Apps Script ไม่ต้องอัปโหลดขึ้น GitHub. ใช้ Google Sheets แชร์แบบ Restricted. ชื่อโปรไฟล์ไม่ใช่หลักฐานยืนยันตัวตน.

ข้อมูลใบเสร็จยังคงอยู่ใน LocalStorage ของแต่ละอุปกรณ์ ขนาด 17.5 × 8.8 ซม. และระบบออฟไลน์ยังคงเดิม.
