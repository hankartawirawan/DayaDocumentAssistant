import React, { useState, useEffect } from "react";
import { FileText, Zap, Settings, History } from "lucide-react";

type dayaContext = {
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

const LOCAL_STORAGE_KEY = "project-brd-generator-saved";

const DEFAULT_CONTEXT: dayaContext = {
  appOverview:
    "High-level overview of the product / project. Contoh: Platform untuk mengelola onboarding karyawan, dokumen, task, dan komunikasi lintas tim.",
  targetUsers:
    "Siapa saja yang akan menggunakan sistem ini. Contoh: admin, manager, end user, partner eksternal.",
  currentFeatures: `Fitur / proses yang sudah ada saat ini, misalnya:
- Modul manajemen user dan role
- Modul task / workflow sederhana
- Beberapa integrasi (email, kalender, dll)
- Laporan dasar untuk aktivitas user`,
  techStack:
    "Gambaran teknologi yang dipakai. Contoh: React di frontend, Node/Express di backend, PostgreSQL sebagai database, integrasi ke sistem internal lainnya.",
  businessGoals:
    "Tujuan bisnis utama project ini. Contoh: meningkatkan efisiensi kerja, mengurangi proses manual, meningkatkan kualitas data, mempercepat decision-making.",
  constraints:
    "Batasan penting. Contoh: regulasi, keamanan data, waktu go-live, keterbatasan resource, kompatibilitas dengan sistem lama.",
};

const baseTextareaStyle: React.CSSProperties = {
  width: "100%",
  marginTop: 6,
  padding: "10px 12px",
  borderRadius: 12,
  border: "1px solid #d1d5db",
  fontSize: 12,
  resize: "vertical",
  backgroundColor: "#f9fafb",
  lineHeight: 1.5,
  boxSizing: "border-box",
};

const BRDGenerator: React.FC = () => {
  const [activeTab, setActiveTab] = useState<
    "setup" | "generate" | "history" | "settings"
  >("setup");
  const [context, setContext] = useState<dayaContext>(DEFAULT_CONTEXT);
  const [initiativeDescription, setInitiativeDescription] = useState("");
  const [brdResult, setBrdResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [savedBRDs, setSavedBRDs] = useState<SavedBRD[]>([]);
  const [selectedSavedId, setSelectedSavedId] = useState<string | null>(null);

  const backendBase =
    import.meta.env.VITE_BACKEND_URL || "http://localhost:4000";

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

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(savedBRDs));
    } catch (e) {
      console.error("Failed to save BRDs:", e);
    }
  }, [savedBRDs]);

  const updateContextField = (field: keyof dayaContext, value: string) => {
    setContext((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleGenerate = async () => {
    if (!initiativeDescription.trim()) {
      alert("Tolong isi deskripsi inisiatif / fitur project dulu.");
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
          dayaContext: context,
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
        const newSaved: SavedBRD = {
          id: Date.now().toString(),
          title: initiativeDescription.slice(0, 60) || "Project BRD",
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
        .replace(/[^\w\-]+/g, "_") || "project_brd";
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
        padding: "0.45rem 1rem",
        borderRadius: 999,
        border: "1px solid transparent",
        fontSize: 13,
        cursor: "pointer",
        backgroundColor: activeTab === id ? "#111827" : "#e5e7eb",
        color: activeTab === id ? "#f9fafb" : "#4b5563",
        transition:
          "background-color 0.15s ease, color 0.15s ease, transform 0.08s ease",
        transform: activeTab === id ? "translateY(-1px)" : "none",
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
        width: "100vw",
        boxSizing: "border-box",
        background:
          "radial-gradient(circle at top, #dbeafe 0, #f9fafb 45%, #e5e7eb 100%)",
        padding: "1.75rem",
        fontFamily:
          "-apple-system, BlinkMacSystemFont, system-ui, -system-ui, sans-serif",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "100%",
          margin: 0,
          backgroundColor: "white",
          borderRadius: 20,
          boxShadow:
            "0 22px 55px rgba(15,23,42,0.12), 0 0 0 1px rgba(15,23,42,0.04)",
          padding: "1.75rem 2rem 2rem",
          boxSizing: "border-box",
        }}
      >
        {/* Header */}
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 20,
            marginBottom: 18,
            paddingBottom: 14,
            alignItems: "center",
            borderBottom: "1px solid #e5e7eb",
          }}
        >
          <div>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "4px 12px",
                borderRadius: 999,
                background:
                  "linear-gradient(90deg, rgba(59,130,246,0.12), rgba(129,140,248,0.18))",
                color: "#1d4ed8",
                fontSize: 11,
                fontWeight: 500,
              }}
            >
              <Zap size={14} />
              <span>Project BRD AI Assistant</span>
            </div>
            <h1
              style={{
                marginTop: 10,
                fontSize: 24,
                fontWeight: 700,
                color: "#111827",
              }}
            >
              Project BRD Generator
            </h1>
            <p
              style={{
                marginTop: 6,
                fontSize: 13,
                color: "#4b5563",
                maxWidth: 640,
              }}
            >
              Isi konteks produk / project & inisiatif fitur, lalu sistem akan
              meng-generate Business Requirements Document (BRD) terstruktur
              menggunakan backend AI (Gemini).
            </p>
          </div>
          <div style={{ textAlign: "right", fontSize: 11, color: "#6b7280" }}>
            <div style={{ marginBottom: 4 }}>
              Backend:{" "}
              <code
                style={{
                  backgroundColor: "#f3f4f6",
                  padding: "2px 6px",
                  borderRadius: 6,
                  fontSize: 11,
                }}
              >
                {backendBase}
              </code>
            </div>
            {status && (
              <div
                style={{
                  marginTop: 4,
                  maxWidth: 260,
                  fontSize: 11,
                  color: "#374151",
                }}
              >
                {status}
              </div>
            )}
          </div>
        </header>

        {/* Tabs */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 18,
          }}
        >
          <div
            style={{
              display: "flex",
              gap: 8,
              padding: 4,
              borderRadius: 999,
              backgroundColor: "#f3f4f6",
            }}
          >
            {renderTabButton("setup", "Setup Context", FileText)}
            {renderTabButton("generate", "Generate BRD", Zap)}
            {renderTabButton("history", "History", History)}
            {renderTabButton("settings", "Settings", Settings)}
          </div>
        </div>

        {/* Setup Context */}
        {activeTab === "setup" && (
          <section
            style={{
              display: "grid",
              gridTemplateColumns: "1.1fr 0.9fr",
              gap: 20,
              alignItems: "flex-start",
            }}
          >
            <div
              style={{
                backgroundColor: "#f9fafb",
                borderRadius: 14,
                padding: "14px 14px 16px",
                border: "1px solid #e5e7eb",
              }}
            >
              <h2
                style={{
                  fontSize: 15,
                  fontWeight: 600,
                  marginBottom: 8,
                  color: "#111827",
                }}
              >
                Project / Product Context
              </h2>
              <p
                style={{
                  fontSize: 12,
                  color: "#6b7280",
                  marginBottom: 14,
                }}
              >
                Informasi di bawah ini dipakai sebagai <strong>konteks</strong>{" "}
                oleh model saat menyusun BRD, bukan bab langsung di dokumen.
              </p>

              <label style={{ display: "block", marginBottom: 14 }}>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: "#111827",
                  }}
                >
                  Project / Product Overview
                </span>
                <textarea
                  style={{
                    ...baseTextareaStyle,
                    minHeight: 80,
                  }}
                  value={context.appOverview}
                  onChange={(e) =>
                    updateContextField("appOverview", e.target.value)
                  }
                />
              </label>

              <label style={{ display: "block", marginBottom: 14 }}>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: "#111827",
                  }}
                >
                  Target Users
                </span>
                <textarea
                  style={{
                    ...baseTextareaStyle,
                    minHeight: 70,
                  }}
                  value={context.targetUsers}
                  onChange={(e) =>
                    updateContextField("targetUsers", e.target.value)
                  }
                />
              </label>

              <label style={{ display: "block", marginBottom: 0 }}>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: "#111827",
                  }}
                >
                  Current Process / Existing Features
                </span>
                <textarea
                  style={{
                    ...baseTextareaStyle,
                    minHeight: 100,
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

            <div
              style={{
                backgroundColor: "#f9fafb",
                borderRadius: 14,
                padding: "14px 14px 16px",
                border: "1px solid #e5e7eb",
              }}
            >
              <label style={{ display: "block", marginBottom: 14 }}>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: "#111827",
                  }}
                >
                  Tech Stack
                </span>
                <textarea
                  style={{
                    ...baseTextareaStyle,
                    minHeight: 70,
                  }}
                  value={context.techStack}
                  onChange={(e) =>
                    updateContextField("techStack", e.target.value)
                  }
                />
              </label>

              <label style={{ display: "block", marginBottom: 14 }}>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: "#111827",
                  }}
                >
                  Business Goals
                </span>
                <textarea
                  style={{
                    ...baseTextareaStyle,
                    minHeight: 80,
                  }}
                  value={context.businessGoals}
                  onChange={(e) =>
                    updateContextField("businessGoals", e.target.value)
                  }
                />
              </label>

              <label style={{ display: "block", marginBottom: 0 }}>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: "#111827",
                  }}
                >
                  Constraints
                </span>
                <textarea
                  style={{
                    ...baseTextareaStyle,
                    minHeight: 70,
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

        {/* Generate BRD */}
        {activeTab === "generate" && (
          <section
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 20,
              alignItems: "flex-start",
            }}
          >
            <div
              style={{
                backgroundColor: "#f9fafb",
                borderRadius: 14,
                padding: "14px 14px 16px",
                border: "1px solid #e5e7eb",
              }}
            >
              <h2
                style={{
                  fontSize: 15,
                  fontWeight: 600,
                  marginBottom: 8,
                  color: "#111827",
                }}
              >
                Deskripsi Inisiatif / Fitur
              </h2>
              <p
                style={{
                  fontSize: 12,
                  color: "#6b7280",
                  marginBottom: 10,
                }}
              >
                Jelaskan inisiatif/fitur yang ingin dibuat. Contoh:
                <br />
                <em>
                  &quot;Tambah modul approval dokumen dengan multi level&quot;
                </em>{" "}
                atau{" "}
                <em>
                  &quot;Redesign alur onboarding user baru agar lebih
                  singkat&quot;
                </em>
                .
              </p>
              <textarea
                style={{
                  ...baseTextareaStyle,
                  minHeight: 160,
                }}
                value={initiativeDescription}
                onChange={(e) => setInitiativeDescription(e.target.value)}
              />

              <button
                onClick={handleGenerate}
                disabled={loading}
                style={{
                  marginTop: 14,
                  padding: "0.6rem 1.4rem",
                  borderRadius: 999,
                  border: "none",
                  fontSize: 13,
                  fontWeight: 500,
                  cursor: loading ? "default" : "pointer",
                  backgroundImage: loading
                    ? "linear-gradient(90deg,#93c5fd,#a5b4fc)"
                    : "linear-gradient(90deg,#2563eb,#4f46e5)",
                  color: "#f9fafb",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  boxShadow: loading
                    ? "none"
                    : "0 12px 22px rgba(37,99,235,0.35)",
                  transition:
                    "transform 0.08s ease, box-shadow 0.12s ease, opacity 0.12s ease",
                  opacity: loading ? 0.9 : 1,
                }}
              >
                <Zap size={15} />
                {loading ? "Generating BRD..." : "Generate BRD"}
              </button>
            </div>

            <div
              style={{
                backgroundColor: "#f9fafb",
                borderRadius: 14,
                padding: "14px 14px 16px",
                border: "1px solid #e5e7eb",
              }}
            >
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
                      padding: "4px 11px",
                      borderRadius: 999,
                      border: "1px solid #d1d5db",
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
                      padding: "4px 11px",
                      borderRadius: 999,
                      border: "1px solid #d1d5db",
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
                  ...baseTextareaStyle,
                  minHeight: 230,
                  fontFamily:
                    "SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                }}
                value={brdResult}
                placeholder="Hasil BRD akan muncul di sini setelah kamu klik Generate."
              />
            </div>
          </section>
        )}

        {/* History */}
        {activeTab === "history" && (
          <section
            style={{
              display: "grid",
              gridTemplateColumns: "0.9fr 1.1fr",
              gap: 20,
              alignItems: "flex-start",
            }}
          >
            <div
              style={{
                backgroundColor: "#f9fafb",
                borderRadius: 14,
                padding: "14px 14px 16px",
                border: "1px solid #e5e7eb",
              }}
            >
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
                  marginBottom: 10,
                }}
              >
                BRD yang pernah kamu generate akan otomatis tersimpan di browser
                ini.
              </p>
              <div
                style={{
                  borderRadius: 12,
                  border: "1px solid #e5e7eb",
                  maxHeight: 260,
                  overflow: "auto",
                  backgroundColor: "#f3f4f6",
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
                        borderBottom: "1px solid #e5e7eb",
                        backgroundColor:
                          selectedSavedId === item.id ? "#e0edff" : "#f9fafb",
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

            <div
              style={{
                backgroundColor: "#f9fafb",
                borderRadius: 14,
                padding: "14px 14px 16px",
                border: "1px solid #e5e7eb",
              }}
            >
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
                  ...baseTextareaStyle,
                  minHeight: 260,
                  fontFamily:
                    "SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                }}
                value={brdResult}
                placeholder="Pilih salah satu BRD di sebelah kiri untuk melihat isi lengkapnya."
              />
            </div>
          </section>
        )}

        {/* Settings */}
        {activeTab === "settings" && (
          <section
            style={{
              backgroundColor: "#f9fafb",
              borderRadius: 14,
              padding: "14px 14px 16px",
              border: "1px solid #e5e7eb",
            }}
          >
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
                gap: 10,
              }}
            >
              <div>
                <strong>Backend URL</strong>
                <div>
                  <code
                    style={{
                      backgroundColor: "#f3f4f6",
                      padding: "3px 6px",
                      borderRadius: 6,
                    }}
                  >
                    {backendBase}
                  </code>
                </div>
              </div>
              <div>
                <strong>Data yang dikirim ke backend</strong>
                <div>
                  Bagian <em>Setup Context</em> berisi:
                  <ul
                    style={{
                      margin: "4px 0 0 18px",
                      padding: 0,
                      listStyle: "disc",
                    }}
                  >
                    <li>Project / Product Overview</li>
                    <li>Target Users</li>
                    <li>Current Process / Existing Features</li>
                    <li>Tech Stack</li>
                    <li>Business Goals</li>
                    <li>Constraints</li>
                    <li>Deskripsi Inisiatif / Fitur</li>
                  </ul>
                </div>
              </div>
              <div>
                <strong>Catatan</strong>
                <div>
                  Bagian <em>Setup Context</em> memberi konteks ke model tentang
                  project-mu, tapi struktur BRD tetap mengikuti template standar
                  (Executive Summary, Problem Statement, dsb). BRD yang
                  dihasilkan adalah draft awal yang bisa kamu refine sesuai
                  kebutuhan bisnis dan regulasi internal.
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
