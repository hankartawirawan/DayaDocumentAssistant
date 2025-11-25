import "dotenv/config";

const OPCODE_API_BASE =
  process.env.OPENCODE_API_BASE || "https://opencode.ai/zen";
const OPCODE_API_KEY = process.env.OPENCODE_API_KEY;
const OPCODE_MODEL_ID = process.env.OPENCODE_MODEL_ID || "gpt-5.1";

if (!OPCODE_API_KEY) {
  console.warn("[opencodeClient] OPENCODE_API_KEY belum diset di .env");
}

type GenerateOptions = {
  maxTokens?: number;
  temperature?: number;
};

export async function generateFromOpencode(
  prompt: string,
  options: GenerateOptions = {}
): Promise<string> {
  if (!OPCODE_API_KEY) {
    throw new Error("OPENCODE_API_KEY belum diset di .env backend");
  }

  const maxTokens = options.maxTokens ?? 4000;
  const temperature = options.temperature ?? 0.2;

  const url = `${OPCODE_API_BASE}/v1/chat/completions`;

  console.log("[OpenCode] calling", url, "model:", OPCODE_MODEL_ID);

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${OPCODE_API_KEY}`,
    },
    body: JSON.stringify({
      model: OPCODE_MODEL_ID,
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
      max_tokens: maxTokens,
      temperature,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    console.error("[OpenCode] HTTP error:", res.status, res.statusText, text);
    throw new Error(
      `OpenCode error: ${res.status} ${res.statusText} – ${text}`
    );
  }

  const data: any = await res.json();
  const content = data.choices?.[0]?.message?.content;

  if (!content || typeof content !== "string") {
    console.error("[OpenCode] Unexpected response shape:", data);
    throw new Error("Tidak bisa menemukan teks output dari OpenCode");
  }

  return content;
}
