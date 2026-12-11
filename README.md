# MotoTalk – MECH-X AI

เว็บไซต์แชท AI สำหรับคนรักรถจักรยานยนต์ พัฒนาด้วย Node.js, Express และ OpenAI API

## โครงสร้างไฟล์

- `server.js` – Backend และ API endpoint `/api/chat`
- `public/index.html` – หน้าแชท
- `public/style.css` – รูปแบบหน้าเว็บ
- `public/script.js` – การส่งข้อความและแสดงคำตอบ
- `render.yaml` – ตั้งค่าการ Deploy บน Render

## Deploy ด้วย GitHub + Render

1. แตกไฟล์ ZIP
2. สร้าง GitHub repository แล้วอัปโหลดไฟล์และโฟลเดอร์ทั้งหมด โดยให้ `package.json` และ `server.js` อยู่ระดับบนสุด
3. เข้า https://render.com/ และสมัคร/เข้าสู่ระบบ
4. เลือก **New +** → **Web Service**
5. เชื่อมบัญชี GitHub แล้วเลือก repository นี้
6. Render จะอ่าน `render.yaml` หรือกำหนดค่าเอง:
   - Runtime: Node
   - Build Command: `npm install`
   - Start Command: `npm start`
7. ใน Environment เพิ่ม:
   - `OPENAI_API_KEY` = API key จาก OpenAI Platform
   - `OPENAI_MODEL` = `gpt-4.1-mini` (หรือโมเดลที่บัญชีคุณเปิดใช้ได้)
8. กด Deploy แล้วเปิด URL ที่ Render ให้

## ทดสอบในเครื่อง (ไม่จำเป็นถ้าจะ Deploy ตรง)

ต้องติดตั้ง Node.js 20 ขึ้นไป จากนั้นเปิด Terminal ในโฟลเดอร์โปรเจกต์:

```bash
npm install
```

สร้างไฟล์ `.env` จาก `.env.example` แล้วใส่ API key ของตัวเอง จากนั้น:

```bash
npm start
```

เปิด http://localhost:3000

## ความปลอดภัย

- ห้ามใส่ API key ใน `public/`, `script.js`, HTML หรือ GitHub
- ห้ามส่ง API key ให้ผู้อื่นหรือโพสต์ในแชท
- ตั้งค่า API key ใน Render Dashboard → Environment เท่านั้น
- OpenAI API คิดค่าบริการแยกจากแพ็กเกจ ChatGPT และต้องมีสิทธิ์ใช้งาน API

## หมายเหตุ

บริการ Render Free อาจพักการทำงานเมื่อไม่มีการใช้งาน และคำขอแรกหลังพักอาจใช้เวลาตื่นระบบ
