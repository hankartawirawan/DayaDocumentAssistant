import React, { useState } from "react";

type EnboqContext = {
  appOverview: string;
  targetUsers: string;
  currentFeatures: string;
  techStack: string;
  businessGoals: string;
  constraints: string;
};

const DEFAULT_CONTEXT: EnboqContext = {
  appOverview:
    "Enboq is a gamified onboarding platform to design engaging journeys for new hires.",
  targetUsers:
    "Admin/HR creating onboarding journeys, new employees going through the program, buddies/managers supporting them.",
  currentFeatures: `Onboarding Journey Activities:
1. Upload File - New hire uploads PDF/Image files (e.g., bank details)
2. Meeting - Scheduled meetings (tools intro, buddy check-in, etc.)
3. Communication - Send emails to participants
4. Goal Setting - 30/60/90 day goals with approval workflow
5. Questions - Scale, multiple choice, free text questions
6. Action - To-do lists with email notifications
7. Puzzle - Quiz, Crossword, Who Is It
8. Story - Interactive story/escape-room style tasks
9. Daily Mission - Daily tasks via codes or QR scanning`,
  techStack:
    "Typical B2B SaaS web stack (React frontend, backend REST APIs, database, integrations with HRIS/SSO/email).",
  businessGoals:
    "Reduce time-to-productivity, increase onboarding completion, improve employee experience and retention.",
  constraints:
    "HR compliance requirements, security & privacy, limited HR team bandwidth, need for reusable onboarding templates.",
};

const App: React.FC = () => {
  const [initiativeDescription, setInitiativeDescription] = useState("");
  const [brdResult, setBrdResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");

  const backendBase =
    import.meta.env.VITE_BACKEND_URL || "http://localhost:4000";

  const handleGenerate = async () => {
    if (!initiativeDescription.trim()) {
      alert("Tolong isi deskripsi inisiatif / fitur dulu");
      return;
    }

    setLoading(true);
    setStatus("Mengirim request ke backend...");

    try {
      const res = await fetch(`${backendBase}/api/brd/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enboqContext: DEFAULT_CONTEXT,
          initiativeDescription,
        }),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(
          `Gagal generate BRD: ${res.status} ${res.statusText} – ${text}`
        );
      }

      const data = await res.json();
      setBrdResult(data.brd as string);
      setStatus("BRD berhasil di-generate ✅");
    } catch (err: any) {
      console.error(err);
      setStatus(err.message || "Terjadi error saat generate BRD");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        maxWidth: "960px",
        margin: "0 auto",
        padding: "1.5rem",
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      <header style={{ marginBottom: "1.5rem" }}>
        <h1 style={{ fontSize: "1.8rem", fontWeight: 700, marginBottom: 8 }}>
          Enboq BRD Generator
        </h1>
        <p style={{ fontSize: "0.9rem", color: "#555" }}>
          Isi deskripsi inisiatif bisnis, lalu sistem akan meminta backend untuk
          meng-generate Business Requirements Document (BRD) menggunakan
          OpenCode.
        </p>
        <p
          style={{
            fontSize: "0.75rem",
            color: "#888",
            marginTop: "0.25rem",
          }}
        >
          Backend: <code>{backendBase}</code>
        </p>
      </header>

      <section
        style={{
          display: "grid",
          gap: "1rem",
          gridTemplateColumns: "1fr 1fr",
          alignItems: "flex-start",
        }}
      >
        {/* Left: input */}
        <div>
          <h2
            style={{
              fontSize: "1rem",
              fontWeight: 600,
              marginBottom: "0.5rem",
            }}
          >
            Deskripsi Inisiatif / Fitur
          </h2>
          <textarea
            style={{
              width: "100%",
              minHeight: "180px",
              fontSize: "0.9rem",
              padding: "0.5rem",
              borderRadius: "4px",
              border: "1px solid #ccc",
              boxSizing: "border-box",
              resize: "vertical",
            }}
            placeholder="Contoh: Tambahkan journey onboarding khusus untuk karyawan kontrak dengan proses approval berbeda..."
            value={initiativeDescription}
            onChange={(e) => setInitiativeDescription(e.target.value)}
          />
          <button
            onClick={handleGenerate}
            disabled={loading}
            style={{
              marginTop: "0.75rem",
              padding: "0.5rem 1rem",
              fontSize: "0.9rem",
              borderRadius: "4px",
              border: "none",
              cursor: "pointer",
              backgroundColor: loading ? "#9bbcf5" : "#2563eb",
              color: "#fff",
            }}
          >
            {loading ? "Generating BRD..." : "Generate BRD"}
          </button>
          {status && (
            <p
              style={{
                marginTop: "0.5rem",
                fontSize: "0.8rem",
                color: "#555",
              }}
            >
              {status}
            </p>
          )}
        </div>

        {/* Right: result */}
        <div>
          <h2
            style={{
              fontSize: "1rem",
              fontWeight: 600,
              marginBottom: "0.5rem",
            }}
          >
            Hasil BRD (Markdown)
          </h2>
          <textarea
            readOnly
            style={{
              width: "100%",
              minHeight: "260px",
              fontSize: "0.8rem",
              fontFamily: "SFMono-Regular, Menlo, Monaco, Consolas, monospace",
              padding: "0.5rem",
              borderRadius: "4px",
              border: "1px solid #ccc",
              boxSizing: "border-box",
              resize: "vertical",
              backgroundColor: "#f9fafb",
            }}
            value={brdResult}
            placeholder="Hasil BRD akan muncul di sini setelah kamu klik Generate."
          />
        </div>
      </section>
    </div>
  );
};

export default App;
