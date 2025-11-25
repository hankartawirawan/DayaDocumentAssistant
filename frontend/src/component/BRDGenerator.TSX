import React, { useState, useEffect } from "react";
import { FileText, Zap, Settings, History } from "lucide-react";

type EnboqContext = {
  appOverview: string;
  targetUsers: string;
  currentFeatures: string;
  techStack: string;
  businessGoals: string;
  constraints: string;
};

type SavedBRD = {
  id: string;
  title: string;
  initiativeDescription: string;
  createdAt: string;
  brd: string;
};

const LOCAL_STORAGE_KEY = "sales-brd-generator-saved";

const DEFAULT_CONTEXT: EnboqContext = {
  appOverview:
    "Sales system to manage leads, opportunities, quotations, orders, invoices, and payments in an integrated way.",
  targetUsers:
    "Sales reps, sales managers, sales admin, finance / billing, and optionally end customers via portal.",
  currentFeatures: `Typical manual / semi-digital sales flow:
- Leads tracked in spreadsheets or simple CRM
- Opportunities handled via chat/WhatsApp/email
- Quotation and invoice done via separate tools or manual templates
- Limited visibility for managers into pipeline & forecast
- Manual handoff between sales and finance`,
  techStack:
    "Web-based B2B SaaS (React frontend, Node/Express backend, relational database, possible integration to ERP / accounting systems).",
  businessGoals:
    "Increase conversion rate, shorten sales cycle, reduce manual errors, and provide real-time sales visibility & forecasting.",
  constraints:
    "Need to support multiple sales reps, possible multi-branch, permission hierarchy, integration constraints with existing tools.",
};

const BRDGenerator: React.FC = () => {
  const [activeTab, setActiveTab] = useState<
    "setup" | "generate" | "history" | "settings"
  >("setup");
  const [context, setContext] = useState<EnboqContext>(DEFAULT_CONTEXT);
  const [initiativeDescription, setInitiativeDescription] = useState("");
  const [brdResult, setBrdResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [savedBRDs, setSavedBRDs] = useState<SavedBRD[]>([]);
  const [selectedSavedId, setSelectedSavedId] = useState<string | null>(null);

  const backendBase =
    import.meta.env.VITE_BACKEND_URL || "http://localhost:4000";

  // Load saved BRD from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (raw) {
        setSavedBRDs(JSON.parse(raw));
      }
    } catch (e) {
      console.error("Failed to load saved BRDs:", e);
    }
  }, []);

  // Persist saved BRD
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(savedBRDs));
    } catch (e) {
      console.error("Failed to save BRDs:", e);
    }
  }, [savedBRDs]);

  const updateContextField = (field: keyof EnboqContext, value: string) => {
    setContext((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleGenerate = async () => {
    if (!initiativeDescription.trim()) {
      alert("Tolong isi deskripsi inisiatif / fitur sales dulu.");
      return;
    }

    setLoading(true);
    setStatus("Mengirim request ke backend...");
    setBrdResult("");

    try {
      const res = await fetch(`${backendBase}/api/brd/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enboqContext: context,
          initiativeDescription,
        }),
      });

      const data = await res.json().catch(() => ({} as any));

      if (!res.ok) {
        const msg =
          (data && (data.error as string)) || `${res.status} ${res.statusText}`;
        setStatus(`Backend error: ${msg}`);
        setBrdResult(
          `### ERROR dari backend\n\n${msg}\n\nRespons lengkap:\n\`\`\`json\n${JSON.stringify(
            data,
            null,
            2
          )}\n\`\`\``
        );
        return;
      }

      if (data && typeof data.brd === "string") {
        setBrdResult(data.brd);
        setStatus("BRD berhasil di-generate ✅");
        // auto save
        const newSaved: SavedBRD = {
          id: Date.now().toString(),
          title: initiativeDescription.slice(0, 60) || "Sales BRD",
          initiativeDescription,
          createdAt: new Date().toISOString(),
          brd: data.brd,
        };
        setSavedBRDs((prev) => [newSaved, ...prev]);
        setSelectedSavedId(newSaved.id);
        setActiveTab("history");
      } else {
        setStatus("Format respons backend tidak sesuai.");
        setBrdResult(
          "Unexpected response format from backend:\n" +
            JSON.stringify(data, null, 2)
        );
      }
    } catch (err: any) {
      console.error(err);
      setStatus(err?.message || "Terjadi error saat memanggil backend");
      setBrdResult(
        "Failed to fetch from backend:\n" +
          (err?.message || String(err || "Unknown error"))
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!brdResult) return;
    navigator.clipboard
      .writeText(brdResult)
      .then(() => setStatus("BRD disalin ke clipboard 📋"))
      .catch((e) => {
        console.error(e);
        setStatus("Gagal menyalin teks");
      });
  };

  const handleDownload = () => {
    if (!brdResult) return;
    const blob = new Blob([brdResult], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const safeTitle =
      initiativeDescription
        .trim()
        .slice(0, 40)
        .replace(/[^\w\-]+/g, "_") || "sales_brd";
    a.href = url;
    a.download = `${safeTitle}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setStatus("BRD di-download sebagai .md");
  };

  const handleSelectSaved = (id: string) => {
    const found = savedBRDs.find((b) => b.id === id);
    setSelectedSavedId(id);
    if (found) {
      setInitiativeDescription(found.initiativeDescription);
      setBrdResult(found.brd);
    }
  };

  const handleDeleteSaved = (id: string) => {
    const filtered = savedBRDs.filter((b) => b.id !== id);
    setSavedBRDs(filtered);
    if (selectedSavedId === id) {
      setSelectedSavedId(null);
      setBrdResult("");
    }
  };

  const renderTabButton = (
    id: "setup" | "generate" | "history" | "settings",
    label: string,
    Icon: React.ComponentType<{ size?: number }>
  ) => (
    <button
      key={id}
      onClick={() => setActiveTab(id)}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 6,
        padding: "0.4rem 0.75rem",
        borderRadius: 999,
        border: "none",
        fontSize: 13,
        cursor: "pointer",
        backgroundColor: activeTab === id ? "#111827" : "#e5e7eb",
        color: activeTab === id ? "#f9fafb" : "#4b5563",
      }}
    >
      <Icon size={14} />
      <span>{label}</span>
    </button>
  );

  return (
    <div
      style={{
        minHeight: "100vh",
        background:
          "radial-gradient(circle at top, #eff6ff 0, #f9fafb 45%, #f3f4f6 100%)",
        padding: "1.5rem",
      }}
    >
      <div
        style={{
          maxWidth: 1100,
          margin: "0 auto",
          backgroundColor: "white",
          borderRadius: 16,
          boxShadow:
            "0 18px 45px rgba(15,23,42,0.10), 0 0 0 1px rgba(15,23,42,0.04)",
          padding: "1.5rem",
        }}
      >
        {/* Header */}
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 16,
            marginBottom: 16,
            alignItems: "center",
          }}
        >
          <div>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "3px 10px",
                borderRadius: 999,
                backgroundColor: "#eff6ff",
                color: "#1d4ed8",
                fontSize: 11,
                fontWeight: 500,
              }}
            >
              <Zap size={14} />
              <span>Sales BRD AI Assistant</span>
            </div>
            <h1
              style={{
                marginTop: 8,
                fontSize: 22,
                fontWeight: 700,
                color: "#111827",
              }}
            >
              Sales BRD Generator
            </h1>
            <p
              style={{
                marginTop: 4,
                fontSize: 13,
                color: "#4b5563",
                maxWidth: 640,
              }}
            >
              Isi konteks sistem sales & inisiatif fitur, lalu sistem akan
              meng-generate Business Requirements Document (BRD) terstruktur
              menggunakan backend AI (Gemini).
            </p>
          </div>
          <div style={{ textAlign: "right", fontSize: 11, color: "#6b7280" }}>
            <div>
              Backend: <code>{backendBase}</code>
            </div>
            {status && (
              <div style={{ marginTop: 4, maxWidth: 260 }}>{status}</div>
            )}
          </div>
        </header>

        {/* Tabs */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 16,
          }}
        >
          <div style={{ display: "flex", gap: 8 }}>
            {renderTabButton("setup", "Setup Context", FileText)}
            {renderTabButton("generate", "Generate BRD", Zap)}
            {renderTabButton("history", "History", History)}
            {renderTabButton("settings", "Settings", Settings)}
          </div>
        </div>

        {/* Content */}
        {activeTab === "setup" && (
          <section
            style={{
              display: "grid",
              gridTemplateColumns: "1.1fr 0.9fr",
              gap: 16,
              alignItems: "flex-start",
            }}
          >
            <div>
              <h2
                style={{
                  fontSize: 15,
                  fontWeight: 600,
                  marginBottom: 8,
                  color: "#111827",
                }}
              >
                Sales System Context
              </h2>
              <p
                style={{
                  fontSize: 12,
                  color: "#6b7280",
                  marginBottom: 12,
                }}
              >
                Gunakan bagian ini untuk mendeskripsikan gambaran besar sistem
                sales yang akan kamu bangun / tingkatkan. Informasi ini akan
                dipakai sebagai konteks utama saat generate BRD.
              </p>

              <label style={{ display: "block", marginBottom: 8 }}>
                <span style={{ fontSize: 12, fontWeight: 500 }}>
                  Sales System Overview
                </span>
                <textarea
                  style={{
                    width: "100%",
                    minHeight: 70,
                    marginTop: 4,
                    padding: 8,
                    borderRadius: 8,
                    border: "1px solid #e5e7eb",
                    fontSize: 12,
                    resize: "vertical",
                  }}
                  value={context.appOverview}
                  onChange={(e) =>
                    updateContextField("appOverview", e.target.value)
                  }
                />
              </label>

              <label style={{ display: "block", marginBottom: 8 }}>
                <span style={{ fontSize: 12, fontWeight: 500 }}>
                  Target Users
                </span>
                <textarea
                  style={{
                    width: "100%",
                    minHeight: 60,
                    marginTop: 4,
                    padding: 8,
                    borderRadius: 8,
                    border: "1px solid #e5e7eb",
                    fontSize: 12,
                    resize: "vertical",
                  }}
                  value={context.targetUsers}
                  onChange={(e) =>
                    updateContextField("targetUsers", e.target.value)
                  }
                />
              </label>

              <label style={{ display: "block", marginBottom: 8 }}>
                <span style={{ fontSize: 12, fontWeight: 500 }}>
                  Current Sales Process / Features
                </span>
                <textarea
                  style={{
                    width: "100%",
                    minHeight: 90,
                    marginTop: 4,
                    padding: 8,
                    borderRadius: 8,
                    border: "1px solid #e5e7eb",
                    fontSize: 12,
                    resize: "vertical",
                    fontFamily:
                      "SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                  }}
                  value={context.currentFeatures}
                  onChange={(e) =>
                    updateContextField("currentFeatures", e.target.value)
                  }
                />
              </label>
            </div>

            <div>
              <label style={{ display: "block", marginBottom: 8 }}>
                <span style={{ fontSize: 12, fontWeight: 500 }}>
                  Tech Stack
                </span>
                <textarea
                  style={{
                    width: "100%",
                    minHeight: 60,
                    marginTop: 4,
                    padding: 8,
                    borderRadius: 8,
                    border: "1px solid #e5e7eb",
                    fontSize: 12,
                    resize: "vertical",
                  }}
                  value={context.techStack}
                  onChange={(e) =>
                    updateContextField("techStack", e.target.value)
                  }
                />
              </label>

              <label style={{ display: "block", marginBottom: 8 }}>
                <span style={{ fontSize: 12, fontWeight: 500 }}>
                  Business Goals
                </span>
                <textarea
                  style={{
                    width: "100%",
                    minHeight: 70,
                    marginTop: 4,
                    padding: 8,
                    borderRadius: 8,
                    border: "1px solid #e5e7eb",
                    fontSize: 12,
                    resize: "vertical",
                  }}
                  value={context.businessGoals}
                  onChange={(e) =>
                    updateContextField("businessGoals", e.target.value)
                  }
                />
              </label>

              <label style={{ display: "block", marginBottom: 8 }}>
                <span style={{ fontSize: 12, fontWeight: 500 }}>
                  Constraints
                </span>
                <textarea
                  style={{
                    width: "100%",
                    minHeight: 60,
                    marginTop: 4,
                    padding: 8,
                    borderRadius: 8,
                    border: "1px solid #e5e7eb",
                    fontSize: 12,
                    resize: "vertical",
                  }}
                  value={context.constraints}
                  onChange={(e) =>
                    updateContextField("constraints", e.target.value)
                  }
                />
              </label>
            </div>
          </section>
        )}

        {activeTab === "generate" && (
          <section
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 16,
              alignItems: "flex-start",
            }}
          >
            <div>
              <h2
                style={{
                  fontSize: 15,
                  fontWeight: 600,
                  marginBottom: 8,
                  color: "#111827",
                }}
              >
                Deskripsi Inisiatif Sales
              </h2>
              <p
                style={{
                  fontSize: 12,
                  color: "#6b7280",
                  marginBottom: 8,
                }}
              >
                Jelaskan fitur / inisiatif yang ingin dibuat, misalnya:
                <br />
                <em>
                  &quot;Tambah modul sales pipeline dengan stage custom dan
                  forecasting&quot;
                </em>{" "}
                atau{" "}
                <em>
                  &quot;Integrasi otomatis antara quotation dan invoice untuk
                  kontrak B2B&quot;
                </em>
                .
              </p>
              <textarea
                style={{
                  width: "100%",
                  minHeight: 150,
                  padding: 8,
                  borderRadius: 8,
                  border: "1px solid #e5e7eb",
                  fontSize: 12,
                  resize: "vertical",
                }}
                value={initiativeDescription}
                onChange={(e) => setInitiativeDescription(e.target.value)}
              />

              <button
                onClick={handleGenerate}
                disabled={loading}
                style={{
                  marginTop: 12,
                  padding: "0.55rem 1.2rem",
                  borderRadius: 999,
                  border: "none",
                  fontSize: 13,
                  fontWeight: 500,
                  cursor: loading ? "default" : "pointer",
                  backgroundColor: loading ? "#93c5fd" : "#2563eb",
                  color: "#f9fafb",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Zap size={14} />
                {loading ? "Generating BRD..." : "Generate BRD"}
              </button>
            </div>

            <div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 8,
                }}
              >
                <h2
                  style={{
                    fontSize: 15,
                    fontWeight: 600,
                    color: "#111827",
                  }}
                >
                  Hasil BRD (Markdown)
                </h2>
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    onClick={handleCopy}
                    disabled={!brdResult}
                    style={{
                      padding: "3px 10px",
                      borderRadius: 999,
                      border: "1px solid #e5e7eb",
                      fontSize: 11,
                      cursor: brdResult ? "pointer" : "default",
                      backgroundColor: "#fff",
                    }}
                  >
                    Copy
                  </button>
                  <button
                    onClick={handleDownload}
                    disabled={!brdResult}
                    style={{
                      padding: "3px 10px",
                      borderRadius: 999,
                      border: "1px solid #e5e7eb",
                      fontSize: 11,
                      cursor: brdResult ? "pointer" : "default",
                      backgroundColor: "#fff",
                    }}
                  >
                    Download .md
                  </button>
                </div>
              </div>
              <textarea
                readOnly
                style={{
                  width: "100%",
                  minHeight: 220,
                  padding: 8,
                  borderRadius: 8,
                  border: "1px solid #e5e7eb",
                  fontSize: 12,
                  resize: "vertical",
                  fontFamily:
                    "SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                  backgroundColor: "#f9fafb",
                }}
                value={brdResult}
                placeholder="Hasil BRD akan muncul di sini setelah kamu klik Generate."
              />
            </div>
          </section>
        )}

        {activeTab === "history" && (
          <section
            style={{
              display: "grid",
              gridTemplateColumns: "0.9fr 1.1fr",
              gap: 16,
              alignItems: "flex-start",
            }}
          >
            <div>
              <h2
                style={{
                  fontSize: 15,
                  fontWeight: 600,
                  marginBottom: 8,
                }}
              >
                Saved BRDs
              </h2>
              <p
                style={{
                  fontSize: 12,
                  color: "#6b7280",
                  marginBottom: 8,
                }}
              >
                BRD yang pernah kamu generate akan otomatis tersimpan di browser
                ini.
              </p>
              <div
                style={{
                  borderRadius: 8,
                  border: "1px solid #e5e7eb",
                  maxHeight: 260,
                  overflow: "auto",
                }}
              >
                {savedBRDs.length === 0 ? (
                  <div
                    style={{
                      fontSize: 12,
                      color: "#9ca3af",
                      padding: 12,
                    }}
                  >
                    Belum ada BRD yang tersimpan.
                  </div>
                ) : (
                  savedBRDs.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        padding: 10,
                        borderBottom: "1px solid #f3f4f6",
                        backgroundColor:
                          selectedSavedId === item.id ? "#eff6ff" : "#fff",
                        cursor: "pointer",
                      }}
                      onClick={() => handleSelectSaved(item.id)}
                    >
                      <div
                        style={{
                          fontSize: 13,
                          fontWeight: 500,
                          color: "#111827",
                          marginBottom: 2,
                        }}
                      >
                        {item.title}
                      </div>
                      <div
                        style={{
                          fontSize: 11,
                          color: "#6b7280",
                          marginBottom: 4,
                        }}
                      >
                        {new Date(item.createdAt).toLocaleString()}
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteSaved(item.id);
                        }}
                        style={{
                          fontSize: 11,
                          padding: "2px 8px",
                          borderRadius: 999,
                          border: "1px solid #fecaca",
                          backgroundColor: "#fef2f2",
                          color: "#b91c1c",
                          cursor: "pointer",
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div>
              <h2
                style={{
                  fontSize: 15,
                  fontWeight: 600,
                  marginBottom: 8,
                }}
              >
                Preview BRD Terpilih
              </h2>
              <textarea
                readOnly
                style={{
                  width: "100%",
                  minHeight: 260,
                  padding: 8,
                  borderRadius: 8,
                  border: "1px solid #e5e7eb",
                  fontSize: 12,
                  resize: "vertical",
                  fontFamily:
                    "SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                  backgroundColor: "#f9fafb",
                }}
                value={brdResult}
                placeholder="Pilih salah satu BRD di sebelah kiri untuk melihat isi lengkapnya."
              />
            </div>
          </section>
        )}

        {activeTab === "settings" && (
          <section>
            <h2
              style={{
                fontSize: 15,
                fontWeight: 600,
                marginBottom: 8,
              }}
            >
              Settings
            </h2>
            <div
              style={{
                fontSize: 12,
                color: "#4b5563",
                display: "grid",
                gap: 8,
              }}
            >
              <div>
                <strong>Backend URL</strong>
                <div>
                  <code>{backendBase}</code>
                </div>
              </div>
              <div>
                <strong>Kontrak Data</strong>
                <div>
                  Konteks yang dikirim ke backend berisi:
                  <ul
                    style={{
                      margin: "4px 0 0 18px",
                      padding: 0,
                      listStyle: "disc",
                    }}
                  >
                    <li>Sales System Overview</li>
                    <li>Target Users</li>
                    <li>Current Sales Process / Features</li>
                    <li>Tech Stack</li>
                    <li>Business Goals</li>
                    <li>Constraints</li>
                    <li>Deskripsi Inisiatif Sales</li>
                  </ul>
                </div>
              </div>
              <div>
                <strong>Catatan</strong>
                <div>
                  BRD yang dihasilkan adalah draft awal. Kamu tetap bisa
                  menyempurnakan wording dan detailnya sesuai kebutuhan bisnis
                  dan regulasi internal.
                </div>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default BRDGenerator;
