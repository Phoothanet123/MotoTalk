
const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const ROOT_DIR = path.resolve(__dirname, "..");
const CLOUDFLARE_MODEL = process.env.CLOUDFLARE_AI_MODEL || "@cf/zai-org/glm-4.7-flash";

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
  res.json({
    ok: true,
    service: "MotoTalk MECH-X",
    provider: "Cloudflare Workers AI",
    model: CLOUDFLARE_MODEL,
    configured: Boolean(
      process.env.CLOUDFLARE_ACCOUNT_ID &&
      process.env.CLOUDFLARE_API_TOKEN
    )
  });
});

app.post("/api/chat", async (req, res) => {
  try {
    const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
    const apiToken = process.env.CLOUDFLARE_API_TOKEN;

    if (!accountId || !apiToken) {
      return res.status(500).json({
        error: "ยังไม่ได้ตั้งค่า CLOUDFLARE_ACCOUNT_ID และ CLOUDFLARE_API_TOKEN ใน Environment ของ Render"
      });
    }

    const incoming = req.body?.messages;

    if (!Array.isArray(incoming) || incoming.length === 0) {
      return res.status(400).json({
        error: "กรุณาพิมพ์ข้อความก่อนส่ง"
      });
    }

    const conversation = incoming.slice(-12).map((item) => {
      const role = item?.role === "assistant" ? "assistant" : "user";
      const content = typeof item?.content === "string"
        ? item.content.slice(0, 4000)
        : "";

      return { role, content };
    }).filter((item) => item.content.trim());

    if (
      !conversation.length ||
      conversation[conversation.length - 1].role !== "user"
    ) {
      return res.status(400).json({
        error: "รูปแบบข้อความไม่ถูกต้อง"
      });
    }

    const endpoint =
      `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/run/${CLOUDFLARE_MODEL}`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        messages: [
          { role: "system", content: SYSTEM_INSTRUCTION },
          ...conversation
        ],
        max_tokens: 1200,
        temperature: 0.6,
        chat_template_kwargs: {
          enable_thinking: false,
          clear_thinking: true
        }
      }),
      signal: AbortSignal.timeout(90000)
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || data?.success === false) {
      const detail = Array.isArray(data?.errors)
        ? data.errors.map((e) => e.message || e.code).join("; ")
        : data?.error || `HTTP ${response.status}`;

      console.error(
        `Cloudflare Workers AI error (${response.status}):`,
        detail
      );

      if (response.status === 401 || response.status === 403) {
        return res.status(502).json({
          error: "Cloudflare API Token ไม่มีสิทธิ์เรียก Workers AI หรือไม่ถูกต้อง กรุณาตรวจสอบ Token และสิทธิ์ Account AI:Run"
        });
      }

      if (response.status === 429) {
        return res.status(503).json({
          error: "โควตาหรือขีดจำกัดการใช้งาน Cloudflare Workers AI ถึงขีดจำกัดชั่วคราว กรุณารอแล้วลองใหม่"
        });
      }

      return res.status(502).json({
        error: "Cloudflare Workers AI ตอบกลับข้อผิดพลาด กรุณาตรวจสอบ Logs ใน Render"
      });
    }

    const result = data?.result || {};
    const messageContent = result?.choices?.[0]?.message?.content;

    const candidate = typeof result.response === "string"
      ? result.response.trim()
      : typeof messageContent === "string"
        ? messageContent.trim()
        : Array.isArray(messageContent)
          ? messageContent
              .filter((part) => part && (part.type === "text" || typeof part.text === "string"))
              .map((part) => typeof part === "string" ? part : part.text || "")
              .join("\n")
              .trim()
          : "";

    if (!candidate) {
      console.error(
        "Cloudflare Workers AI returned an empty response:",
        JSON.stringify(data).slice(0, 1200)
      );

      return res.status(502).json({
        error: "Cloudflare Workers AI ส่งคำตอบว่าง กรุณาลองใหม่อีกครั้ง"
      });
    }

    res.json({ reply: candidate });

  } catch (error) {
    console.error(
      "MECH-X backend error:",
      error?.message || error
    );

    if (
      error?.name === "TimeoutError" ||
      error?.name === "AbortError"
    ) {
      return res.status(504).json({
        error: "AI ใช้เวลาตอบนานเกินไป กรุณาลองใหม่อีกครั้ง"
      });
    }

    res.status(500).json({
      error: "ระบบ AI ขัดข้อง กรุณาตรวจสอบ Logs ใน Render"
    });
  }
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(ROOT_DIR, "index.html"));
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(
    `MotoTalk MECH-X Cloudflare Workers AI running on port ${PORT} with model ${CLOUDFLARE_MODEL}`
  );
});
