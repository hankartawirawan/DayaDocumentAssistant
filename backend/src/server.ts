// backend/src/server.ts
import express from "express";
import cors from "cors";
import "dotenv/config";
import { generateFromGemini } from "./geminiClient";
import { getDb } from "./mongoClient";

const app = express();

app.use(cors());
app.use(express.json());

// ----- TYPE KONTEKS DAYA / ENBOQ -----
type EnboqContext = {
  appOverview: string;
  targetUsers: string;
  currentFeatures: string;
  techStack: string;
  businessGoals: string;
  constraints: string;
};

// ----- HELPER: BIKIN PROMPT UNTUK GEMINI -----
function buildBrdPrompt(
  ctx: EnboqContext,
  initiativeDescription: string
): string {
  return `
Anda adalah System Analyst yang sangat berpengalaman dalam membuat Business Requirement Document (BRD).

KONTEKS APLIKASI (DAYA / ENBOQ):
- App overview:
${ctx.appOverview || "-"}

- Target users:
${ctx.targetUsers || "-"}

- Current features / proses yang sudah ada:
${ctx.currentFeatures || "-"}

- Tech stack (arsitektur & teknologi):
${ctx.techStack || "-"}

- Business goals (tujuan bisnis):
${ctx.businessGoals || "-"}

- Constraints (batasan, regulasi, timeline, resource):
${ctx.constraints || "-"}

DESKRIPSI INISIATIF BARU / PERUBAHAN:
${initiativeDescription}

TOLONG BUATKAN BRD LENGKAP DALAM FORMAT MARKDOWN DENGAN STRUKTUR BERIKUT (boleh menyesuaikan seperlunya):

1. Overview
   - Latar belakang
   - Tujuan bisnis
   - Ruang lingkup (in-scope & out-of-scope)

2. Stakeholders
   - Daftar peran & tanggung jawab singkat

3. Current Process (As-Is)
   - Ringkasan proses berjalan sekarang
   - Pain points / masalah utama

4. Future Process (To-Be)
   - Gambaran solusi target yang diinginkan

5. Detailed Requirements
   5.1 Business Requirements
   5.2 Functional Requirements
   5.3 Non-Functional Requirements (performance, security, compliance, dsb)

6. Data & Integrations
   - Entity / data penting
   - Integrasi dengan sistem eksternal (jika ada)

7. Risks & Assumptions
   - Risiko utama
   - Asumsi yang digunakan

Berikan hasil dengan heading, subheading, bullet point yang rapi dan mudah dibaca dalam markdown.
`.trim();
}

// ----- HEALTHCHECK -----
app.get("/health", (_req, res) => {
  res.send("BRD backend OK");
});

// ----- ROUTE: GENERATE BRD -----
app.post("/api/brd/generate", async (req, res) => {
  try {
    const { enboqContext, initiativeDescription } = req.body as {
      enboqContext?: Partial<EnboqContext>;
      initiativeDescription?: string;
    };

    if (!initiativeDescription || !initiativeDescription.trim()) {
      return res
        .status(400)
        .json({ error: "initiativeDescription wajib diisi" });
    }

    const ctx: EnboqContext = {
      appOverview: enboqContext?.appOverview ?? "",
      targetUsers: enboqContext?.targetUsers ?? "",
      currentFeatures: enboqContext?.currentFeatures ?? "",
      techStack: enboqContext?.techStack ?? "",
      businessGoals: enboqContext?.businessGoals ?? "",
      constraints: enboqContext?.constraints ?? "",
    };

    const prompt = buildBrdPrompt(ctx, initiativeDescription);

    console.log("[/api/brd/generate] calling Gemini…");

    // Panggil LLM (Gemini)
    const brd = await generateFromGemini(prompt);

    // Simpan ke MongoDB Atlas (tidak mengganggu response ke frontend)
    try {
      const db = await getDb();
      await db.collection("brds").insertOne({
        enboqContext: ctx,
        rawEnboqContext: enboqContext ?? null,
        initiativeDescription,
        brd,
        createdAt: new Date(),
      });
      console.log("[MongoDB] BRD saved");
    } catch (dbErr) {
      console.error("[MongoDB] Failed to save BRD:", dbErr);
      // jangan throw lagi; user tetap harus dapat BRD
    }

    // Response ke frontend — kontrak tetap sama: { brd: string }
    return res.status(200).json({ brd });
  } catch (err: any) {
    console.error("[/api/brd/generate] error:", err);

    // Tetap 200 supaya frontend bisa menampilkan pesan error di area BRD
    return res.status(200).json({
      brd: `### ERROR dari backend\n\n${String(
        err?.message || err
      )}\n\nSilakan cek log backend untuk detail lebih lengkap.`,
    });
  }
});

// ----- START SERVER -----
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`BRD backend listening on port ${PORT}`);
});
