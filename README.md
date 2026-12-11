# MotoTalk – MECH-X (OpenRouter Free)

เว็บไซต์แชท AI สำหรับให้คำแนะนำเรื่องรถจักรยานยนต์ ใช้ OpenRouter API โดยส่งรายการโมเดลสำรองผ่าน `models` ให้ OpenRouter จัดการ failover และเก็บ API Key ไว้บน Backend เท่านั้น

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

## ตั้งค่า OpenRouter โดยไม่เติมเงิน/ไม่ผูกบัตร

1. สมัครหรือเข้าสู่ระบบที่ https://openrouter.ai/
2. สร้าง API Key ที่ https://openrouter.ai/settings/keys
3. ใน Render เปิด Web Service ของ MotoTalk → **Environment**
4. เพิ่มตัวแปร:
   - `OPENROUTER_API_KEY` = API Key ของคุณ
   - `OPENROUTER_MODEL` = `google/gemma-4-31b-it:free` (ต้องลงท้ายด้วย `:free`)
   - `APP_URL` = URL เว็บไซต์ Render ของคุณ (ไม่บังคับ แต่แนะนำ)
5. ลบตัวแปรเก่าที่ไม่ใช้ เช่น `GEMINI_API_KEY`, `GEMINI_MODEL`, `GROQ_API_KEY`, `GROQ_MODEL`
6. กด **Save Changes** และรอ Deploy จนเป็น Live
7. เปิด `https://ชื่อเว็บของคุณ/api/health` ควรเห็น `ok: true` และ `provider: OpenRouter`

## ข้อจำกัดแผนฟรี

- Backend ส่งโมเดลฟรีหลายตัวให้ OpenRouter ลองตามลำดับเมื่อโมเดลหรือผู้ให้บริการก่อนหน้าไม่พร้อม
- รายการ fallback ถูกจำกัดให้ใช้เฉพาะโมเดลที่ลงท้ายด้วย `:free` เท่านั้น
- หน้า Pricing ของ OpenRouter ระบุโควตาแผน Free ที่ 50 requests/day (เงื่อนไขอาจเปลี่ยนได้)
- โมเดลฟรีอาจไม่พร้อมใช้งานชั่วคราวหรือมี rate limit; เมื่อเกินโควตาอาจได้รับ HTTP 429
- ไม่ต้องเติมเครดิตเพื่อเรียกใช้โมเดลที่เป็น Free แต่ห้ามเปลี่ยนไปใช้โมเดลแบบเสียเงินหากต้องการคงค่าใช้จ่ายเป็นศูนย์

ตรวจสอบโมเดลฟรี: https://openrouter.ai/models?q=free
ตรวจสอบราคา/ข้อจำกัด: https://openrouter.ai/pricing และ https://openrouter.ai/docs/api-reference/limits

## รันในเครื่อง

ต้องใช้ Node.js 20 ขึ้นไป

```bash
npm install
# ตั้งค่า OPENROUTER_API_KEY และ OPENROUTER_MODEL ใน environment
npm start
```

## ความปลอดภัย

- ห้ามใส่ API Key ใน `index.html`, `js/script.js` หรือ GitHub
- ตั้งค่า API Key ใน Render Environment เท่านั้น
- ห้ามส่งภาพหน้าจอที่เห็น API Key
- หาก Key รั่ว ให้เพิกถอนและสร้าง Key ใหม่ทันที


## ระบบสำรองโมเดล
Backend ใช้ OpenRouter model fallback ภายในคำขอเดียว โดยส่งรายการโมเดลฟรีเท่านั้น ได้แก่ `google/gemma-4-31b-it:free`, `meta/muse-ember-1.1:free`, `nvidia/nemotron-3.5-lightning:free` และ `google/gemma-4-26b-a4b-it:free` ทั้งนี้การมีชื่อโมเดลในรายการไม่ได้รับประกันว่า provider จะพร้อมให้บริการตลอดเวลา
