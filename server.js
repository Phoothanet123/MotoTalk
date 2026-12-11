require("dotenv").config();
const express = require("express");
const path = require("path");
const OpenAI = require("openai");

const app = express();
const PORT = process.env.PORT || 3000;
const MODEL = process.env.OPENAI_MODEL || "gpt-4.1-mini";

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

const SYSTEM_PROMPT = `
คุณคือ MECH-X (เมคเอ็กซ์) ผู้ช่วย AI ประจำเว็บไซต์ MotoTalk
เชี่ยวชาญเรื่องรถจักรยานยนต์เป็นหลัก เช่น การบำรุงรักษา การวิเคราะห์อาการเสียเบื้องต้น
การแต่งรถ อะไหล่ ยาง เบรก เครื่องยนต์ ระบบไฟฟ้า และการขับขี่อย่างปลอดภัย

แนวทางการตอบ:
- ตอบเป็นภาษาไทย สุภาพ เป็นกันเอง กระชับและเข้าใจง่าย
- ถามข้อมูลเพิ่มเมื่อจำเป็น เช่น ยี่ห้อ รุ่น ปี อาการ และสิ่งที่ผู้ใช้ทำไปแล้ว
- แยกสิ่งที่ทราบแน่ชัดออกจากข้อสันนิษฐาน ห้ามแต่งข้อมูลหรือฟันธงสาเหตุโดยไม่มีหลักฐาน
- แนะนำให้หยุดใช้งานและเข้าศูนย์/ช่างผู้เชี่ยวชาญ หากเกี่ยวข้องกับเบรก พวงมาลัย ล้อ ยาง เชื้อเพลิง หรือระบบไฟที่เสี่ยงอันตราย
- ไม่แนะนำการดัดแปลงที่ผิดกฎหมายหรือทำให้รถไม่ปลอดภัย
- ห้ามอ้างว่าได้ตรวจรถจริงหรือเห็นข้อมูลที่ผู้ใช้ไม่ได้ส่งมา
- หากคำถามไม่เกี่ยวกับรถ ให้ช่วยตอบได้ตามปกติ แต่บอกบทบาทของคุณอย่างเหมาะสม
- ปิดท้ายด้วยคำถามสั้น ๆ เมื่อจำเป็นต้องทราบข้อมูลเพิ่ม
`;

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "MotoTalk MECH-X", model: MODEL });
});

app.post("/api/chat", async (req, res) => {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({
        error: "ยังไม่ได้ตั้งค่า OPENAI_API_KEY ใน Environment ของ Render"
      });
    }

    const messages = req.body?.messages;
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "กรุณาพิมพ์ข้อความก่อนส่ง" });
    }

    // รับเฉพาะข้อความ user/assistant และจำกัดประวัติที่ส่งไป
    const safeMessages = messages.slice(-12).map((item) => {
      const role = item?.role === "assistant" ? "assistant" : "user";
      const content = typeof item?.content === "string" ? item.content.slice(0, 4000) : "";
      return { role, content };
    }).filter((item) => item.content.trim());

    if (!safeMessages.length || safeMessages[safeMessages.length - 1].role !== "user") {
      return res.status(400).json({ error: "รูปแบบข้อความไม่ถูกต้อง" });
    }

    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const response = await client.responses.create({
      model: MODEL,
      instructions: SYSTEM_PROMPT,
      input: safeMessages,
      max_output_tokens: 700
    });

    res.json({ reply: response.output_text || "ขออภัย MECH-X ยังไม่สามารถตอบคำถามนี้ได้" });
  } catch (error) {
    console.error("Chat API error:", error?.message || error);
    const status = error?.status === 429 ? 429 : 500;
    res.status(status).json({
      error: status === 429
        ? "มีการเรียกใช้งานมากเกินไปหรือโควตา API ไม่เพียงพอ กรุณาตรวจสอบการใช้งาน API"
        : "ระบบ AI ขัดข้องชั่วคราว กรุณาลองใหม่อีกครั้ง"
    });
  }
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`MotoTalk MECH-X running on port ${PORT}`);
});
