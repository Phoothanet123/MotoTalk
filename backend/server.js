const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const ROOT_DIR = path.resolve(__dirname, "..");
const MODEL = process.env.OPENROUTER_MODEL || "openrouter/free";
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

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
  res.json({ ok: true, service: "MotoTalk MECH-X", provider: "OpenRouter", model: MODEL });
});

app.post("/api/chat", async (req, res) => {
  try {
    if (!process.env.OPENROUTER_API_KEY) {
      return res.status(500).json({
        error: "ยังไม่ได้ตั้งค่า OPENROUTER_API_KEY ใน Environment ของ Render"
      });
    }

    const incoming = req.body?.messages;
    if (!Array.isArray(incoming) || incoming.length === 0) {
      return res.status(400).json({ error: "กรุณาพิมพ์ข้อความก่อนส่ง" });
    }

    const conversation = incoming.slice(-12).map((item) => {
      const role = item?.role === "assistant" ? "assistant" : "user";
      const content = typeof item?.content === "string" ? item.content.slice(0, 4000) : "";
      return { role, content };
    }).filter((item) => item.content.trim());

    if (!conversation.length || conversation[conversation.length - 1].role !== "user") {
      return res.status(400).json({ error: "รูปแบบข้อความไม่ถูกต้อง" });
    }

    const response = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.APP_URL || "http://localhost:3000",
        "X-Title": "MotoTalk MECH-X"
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: "system", content: SYSTEM_INSTRUCTION },
          ...conversation
        ],
        max_tokens: 900,
        temperature: 0.7
      }),
      signal: AbortSignal.timeout(45000)
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const providerMessage = data?.error?.message || data?.message || `HTTP ${response.status}`;
      console.error(`OpenRouter API error (${response.status}):`, providerMessage);

      if (response.status === 401) {
        return res.status(502).json({ error: "OpenRouter API Key ไม่ถูกต้อง กรุณาตรวจสอบ OPENROUTER_API_KEY ใน Render" });
      }
      if (response.status === 403) {
        return res.status(502).json({ error: "OpenRouter ไม่อนุญาตให้ใช้ API Key หรือโมเดลนี้ กรุณาตรวจสอบ Key และโมเดลใน OpenRouter" });
      }
      if (response.status === 404) {
        return res.status(502).json({ error: "ไม่พบโมเดลที่ตั้งค่าไว้ กรุณาตรวจสอบ OPENROUTER_MODEL ใน Render" });
      }
      if (response.status === 429) {
        return res.status(429).json({ error: "ใช้งาน OpenRouter เกินโควตาฟรีหรือโมเดลไม่พร้อมให้บริการ กรุณารอสักครู่แล้วลองใหม่" });
      }
      return res.status(502).json({ error: "OpenRouter API ตอบกลับข้อผิดพลาด กรุณาตรวจสอบ Logs ใน Render" });
    }

    const reply = data?.choices?.[0]?.message?.content?.trim();
    if (!reply) {
      console.error("OpenRouter returned an empty response:", JSON.stringify(data).slice(0, 1200));
      return res.status(502).json({ error: "MECH-X ได้รับคำตอบว่างจาก AI กรุณาลองใหม่" });
    }

    res.json({ reply });
  } catch (error) {
    console.error("MECH-X backend error:", error?.message || error);
    if (error?.name === "TimeoutError" || error?.name === "AbortError") {
      return res.status(504).json({ error: "AI ใช้เวลาตอบนานเกินไป กรุณาลองใหม่อีกครั้ง" });
    }
    res.status(500).json({ error: "ระบบ AI ขัดข้อง กรุณาตรวจสอบ Logs ใน Render" });
  }
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(ROOT_DIR, "index.html"));
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`MotoTalk MECH-X OpenRouter running on port ${PORT} with model ${MODEL}`);
});
