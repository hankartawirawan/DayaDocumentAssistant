import "dotenv/config";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL_ID = process.env.GEMINI_MODEL_ID || "gemini-2.0-flash";
const GEMINI_API_BASE =
  process.env.GEMINI_API_BASE || "https://generativelanguage.googleapis.com";

if (!GEMINI_API_KEY) {
  throw new Error("GEMINI_API_KEY tidak ditemukan di .env");
}

export async function generateFromGemini(prompt: string): Promise<string> {
  const url = `${GEMINI_API_BASE}/v1beta/models/${GEMINI_MODEL_ID}:generateContent?key=${GEMINI_API_KEY}`;
  console.log("[Gemini] URL:", url);

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          parts: [{ text: prompt }],
        },
      ],
    }),
  });

  const data = await res.json();

  if (!res.ok) {
    console.error("[Gemini] error response:", data);
    throw new Error(JSON.stringify(data));
  }

  const output = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!output) {
    console.error("[Gemini] unexpected data:", data);
    throw new Error("Gemini tidak mengembalikan teks");
  }

  return output;
}
