const express = require("express");
const path = require("path");
const { GoogleGenAI } = require("@google/genai");

const app = express();
const PORT = process.env.PORT || 3000;
const ROOT_DIR = path.resolve(__dirname, "..");
const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

app.use(express.json({ limit: "1mb" }));
app.use(express.static(ROOT_DIR));

const SYSTEM_INSTRUCTION = `
คุณคือ MECH-X (เมคเอ็กซ์) ผู้ช่วย AI ประจำเว็บไซต์ MotoTalk
เชี่ยวชาญเรื่องรถจักรยานยนต์เป็นหลัก เช่น การบำรุงรักษา การวิเคราะห์อาการเสียเบื้องต้น
การแต่งรถ อะไหล่ ยาง เบรก เครื่องยนต์ ระบบไฟฟ้า และการขับขี่อย่างปลอดภัย

แนวทางการตอบ:
- ตอบเป็นภาษาไทย สุภาพ เป็นกันเอง กระชับและเข้าใจง่าย
- ถามข้อมูลเพิ่มเมื่อจำเป็น เช่น ยี่ห้อ รุ่น ปี อาการ และสิ่งที่ผู้ใช้ทำไปแล้ว
- แยกสิ่งที่ทราบแน่ชัดออกจากข้อสันนิษฐาน ห้ามแต่งข้อมูลหรือฟันธงสาเหตุโดยไม่มีหลักฐาน
- หากเกี่ยวข้องกับเบรก ล้อ ยาง ระบบบังคับเลี้ยว เชื้อเพลิง หรือระบบไฟที่เสี่ยงอันตราย
  ให้แนะนำหยุดใช้งานและให้ช่างผู้เชี่ยวชาญตรวจสอบ
- ไม่แนะนำการดัดแปลงที่ผิดกฎหมายหรือทำให้รถไม่ปลอดภัย
- ห้ามอ้างว่าได้ตรวจรถจริงหรือเห็นข้อมูลที่ผู้ใช้ไม่ได้ส่งมา
- หากคำถามไม่เกี่ยวกับรถ ให้ช่วยตอบได้ตามปกติ
`;

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "MotoTalk MECH-X", provider: "Google Gemini", model: MODEL });
});

app.post("/api/chat", async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        error: "ยังไม่ได้ตั้งค่า GEMINI_API_KEY ใน Environment ของ Render"
      });
    }

    const messages = req.body?.messages;
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "กรุณาพิมพ์ข้อความก่อนส่ง" });
    }

    const contents = messages.slice(-12).map((item) => {
      const role = item?.role === "assistant" ? "model" : "user";
      const text = typeof item?.content === "string" ? item.content.slice(0, 4000) : "";
      return { role, parts: [{ text }] };
    }).filter((item) => item.parts[0].text.trim());

    if (!contents.length || contents[contents.length - 1].role !== "user") {
      return res.status(400).json({ error: "รูปแบบข้อความไม่ถูกต้อง" });
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const chat = ai.chats.create({
      model: MODEL,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        maxOutputTokens: 800,
        temperature: 0.7
      },
      history: contents.slice(0, -1)
    });

    const lastMessage = contents[contents.length - 1].parts[0].text;
    const result = await chat.sendMessage({ message: lastMessage });
    const reply = result.text || "ขออภัย MECH-X ยังไม่สามารถตอบคำถามนี้ได้";
    res.json({ reply });
  } catch (error) {
    console.error("Gemini API error:", error?.message || error);
    const status = error?.status === 429 ? 429 : 500;
    res.status(status).json({
      error: status === 429
        ? "เรียกใช้งาน Gemini มากเกินไปหรือเกินโควตา กรุณาลองใหม่ภายหลัง"
        : "ระบบ AI ขัดข้อง กรุณาตรวจสอบ GEMINI_API_KEY และ Logs ใน Render"
    });
  }
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(ROOT_DIR, "index.html"));
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`MotoTalk MECH-X Gemini running on port ${PORT}`);
});
