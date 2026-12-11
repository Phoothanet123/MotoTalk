# MotoTalk – MECH-X (Cloudflare Workers AI)

เว็บแชต AI สำหรับให้คำแนะนำเรื่องรถจักรยานยนต์ ใช้ Cloudflare Workers AI ผ่าน REST API โดยเก็บ Account ID และ API Token ไว้ใน Backend เท่านั้น

## โครงสร้าง

```text
MotoTalk/
├── index.html
├── package.json
├── render.yaml
├── .env.example
├── css/style.css
├── js/script.js
└── backend/server.js
```

## ตั้งค่า Cloudflare

1. สมัคร/เข้าสู่ระบบที่ https://dash.cloudflare.com/
2. เปิด Workers AI และตรวจสอบว่าใช้ Workers Free plan อยู่
3. คัดลอก Account ID จากหน้า Cloudflare Dashboard
4. สร้าง API Token ที่ https://dash.cloudflare.com/profile/api-tokens โดยใช้สิทธิ์ Account → Workers AI → Read (สำหรับเรียกใช้งาน inference ต้องให้สิทธิ์ Workers AI:Run หากหน้าสร้าง Token แสดงสิทธิ์นี้) และจำกัด Account ให้ตรงกับบัญชีของคุณ
5. ใน Render เปิด Web Service ของ MotoTalk → Environment แล้วเพิ่มตัวแปร:
   - `CLOUDFLARE_ACCOUNT_ID` = Account ID
   - `CLOUDFLARE_API_TOKEN` = API Token
   - `CLOUDFLARE_AI_MODEL` = `@cf/zai-org/glm-4.7-flash`
6. ลบตัวแปรเก่าที่ไม่ใช้ เช่น `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `GEMINI_API_KEY`, `GROQ_API_KEY`
7. กด Save Changes และรอ Deploy จนเป็น Live
8. เปิด `https://ชื่อเว็บของคุณ/api/health` ควรเห็น `provider: Cloudflare Workers AI` และ `configured: true`

## ค่าใช้จ่ายและข้อจำกัด

Cloudflare ระบุโควตา Workers AI ฟรี 10,000 Neurons ต่อวันบน Workers Free plan โดยโควตารีเซ็ตทุกวันเวลา 00:00 UTC หากใช้เกินโควตา คำขอจะไม่ทำงานต่อบน Free plan ต้องไม่เปลี่ยนไปใช้ Paid plan หากต้องการคงการใช้งานแบบไม่เสียเงิน บางโมเดลต้องใช้แผนเสียเงิน ดังนั้นไฟล์นี้ตั้งค่าโมเดล `@cf/zai-org/glm-4.7-flash` ซึ่งเอกสารระบุว่าเข้าถึงได้บน Free plan ตามรายการโมเดลฟรีปัจจุบัน ทั้งนี้ราคา/สิทธิ์โมเดลอาจเปลี่ยนได้

ตรวจสอบราคา: https://developers.cloudflare.com/workers-ai/platform/pricing/
ตรวจสอบโมเดล: https://developers.cloudflare.com/workers-ai/models/glm-4.7-flash/
ตรวจสอบ Limits: https://developers.cloudflare.com/workers-ai/platform/limits/

## รันในเครื่อง

ต้องใช้ Node.js 20 ขึ้นไป

```bash
npm install
# ตั้ง CLOUDFLARE_ACCOUNT_ID และ CLOUDFLARE_API_TOKEN ใน environment
npm start
```

## ความปลอดภัย

- ห้ามใส่ API Token ใน `index.html`, `js/script.js` หรือ GitHub
- ตั้งค่า Account ID และ API Token ใน Render Environment เท่านั้น
- ห้ามส่งภาพหน้าจอที่เห็น Token
- หาก Token รั่ว ให้เพิกถอนและสร้าง Token ใหม่ทันที
