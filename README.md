# MotoTalk – MECH-X (Google Gemini)

โครงสร้างแยกไฟล์ตามต้องการ โดยวาง `index.html` ไว้หน้าโฟลเดอร์หลัก และแยก CSS, JavaScript, Backend ออกเป็นโฟลเดอร์

## โครงสร้าง
- `index.html` – หน้าเว็บหลัก (อยู่หน้าโฟลเดอร์)
- `css/style.css` – รูปแบบและธีม
- `js/script.js` – ระบบแชทฝั่งหน้าเว็บ
- `backend/server.js` – Backend เชื่อม Google Gemini API
- `package.json` – คำสั่งเริ่มระบบและ Dependencies
- `render.yaml` – ค่าตั้งต้นสำหรับ Render

## อัปเดต Render เดิม
1. แตกไฟล์ ZIP
2. อัปโหลดไฟล์และโฟลเดอร์ทั้งหมดไปยัง GitHub repository เดิม โดยให้ `index.html`, `package.json`, `render.yaml` อยู่ระดับบนสุด
3. ตรวจว่า `backend/server.js`, `css/style.css`, `js/script.js` อยู่ในโฟลเดอร์ที่ถูกต้อง
4. ใน Render → Environment ตั้ง `GEMINI_API_KEY` เป็น API key จาก Google AI Studio
5. ตั้ง `GEMINI_MODEL` เป็น `gemini-2.5-flash`
6. Render จะ Deploy เมื่อมี commit ใหม่ หรือเลือก Manual Deploy → Deploy latest commit

## คำสั่ง Render
- Build Command: `npm install`
- Start Command: `npm start`
- Health Check Path: `/api/health`

## ความปลอดภัย
ห้ามใส่ Gemini API key ใน HTML, CSS, JavaScript หรือ GitHub ให้เก็บใน Environment Variables ของ Render เท่านั้น
