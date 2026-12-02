"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Plus,
  Trash2,
  Eye,
  Save,
  ArrowUp,
  ArrowDown,
  Copy,
  Globe,
  FileText,
  Image as ImageIcon,
  HelpCircle,
  Sparkles,
  LayoutTemplate,
  Columns2,
  Megaphone,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Upload,
  CheckCircle2,
  Edit3,
  RefreshCw,
} from "lucide-react";
import {
  type CustomPage,
  type PageBlock,
  type PageBlockType,
  createDefaultBlock,
  slugifyPage,
} from "@/types/pages";

interface PageBuilderAdminProps {
  getCode: () => string;
  notify: (msg: string, type?: "success" | "error") => void;
  onPagesCountChange?: (count: number) => void;
}

const BLOCK_META: Record<
  PageBlockType,
  { label: string; desc: string; icon: React.ReactNode }
> = {
  hero: {
    label: "Hero Banner",
    desc: "Full-width top headline, subtitle, image & CTA buttons",
    icon: <LayoutTemplate size={16} />,
  },
  text_image: {
    label: "Text + Image Split",
    desc: "Side-by-side story section with photo left or right",
    icon: <Columns2 size={16} />,
  },
  rich_text: {
    label: "Rich Text / Article",
    desc: "Clean paragraphs and bullet points",
    icon: <FileText size={16} />,
  },
  feature_cards: {
    label: "Feature / Service Cards",
    desc: "2 or 3 column icon highlight cards",
    icon: <Sparkles size={16} />,
  },
  gallery: {
    label: "Photo Gallery",
    desc: "Responsive photo grid with lightbox preview",
    icon: <ImageIcon size={16} />,
  },
  faq: {
    label: "FAQ Accordion",
    desc: "Expandable questions and answers",
    icon: <HelpCircle size={16} />,
  },
  cta: {
    label: "Call-to-Action Banner",
    desc: "Highlighted conversion box linking to Quote Builder",
    icon: <Megaphone size={16} />,
  },
};

const CTA_PRESETS = [
  { label: "Open Quote Builder", value: "#quote" },
  { label: "Browse Rentals", value: "/inventory" },
  { label: "View Specials", value: "/specials" },
  { label: "Open Contact Modal", value: "#contact" },
  { label: "Open About Modal", value: "#about" },
];

const FEATURE_ICONS = [
  { label: "Sparkles", value: "sparkles" },
  { label: "Shield / Insured", value: "shield" },
  { label: "Delivery Truck", value: "truck" },
  { label: "Star / Quality", value: "star" },
  { label: "Clock / On-Time", value: "clock" },
  { label: "Heart / Care", value: "heart" },
  { label: "Award / Luxury", value: "award" },
  { label: "Checkmark", value: "check" },
];

const cardStyle: React.CSSProperties = {
  background: "#121216",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: "1rem",
  padding: "1.35rem",
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  background: "#18181d",
  border: "1px solid rgba(255,255,255,0.12)",
  borderRadius: "0.6rem",
  padding: "0.65rem 0.85rem",
  color: "#ffffff",
  fontSize: "0.86rem",
  outline: "none",
};

const labelStyle: React.CSSProperties = {
  display: "block",
  fontSize: "0.72rem",
  fontWeight: 700,
  textTransform: "uppercase",
  letterSpacing: "0.08em",
  color: "rgba(255,255,255,0.55)",
  marginBottom: "0.35rem",
};

export default function PageBuilderAdmin({
  getCode,
  notify,
  onPagesCountChange,
}: PageBuilderAdminProps) {
  const [pages, setPages] = useState<CustomPage[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);

  // Editor state: null = list view, object = editing existing or new page
  const [editingPage, setEditingPage] = useState<CustomPage | null>(null);
  const [isNewPage, setIsNewPage] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);
  const [collapsedBlocks, setCollapsedBlocks] = useState<Record<string, boolean>>({});

  const loadPages = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/pages?t=${Date.now()}`, {
        headers: { "x-admin-passcode": getCode() },
        cache: "no-store",
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.pages)) {
        setPages(data.pages);
        onPagesCountChange?.(data.pages.length);
      }
    } catch {
      notify("Failed to load custom pages.", "error");
    } finally {
      setLoading(false);
    }
  }, [getCode, notify, onPagesCountChange]);

  useEffect(() => {
    loadPages();
  }, [loadPages]);

  const startNewPage = (template: "blank" | "service" | "faq" | "gallery" = "blank") => {
    const now = new Date().toISOString();
    let blocks: PageBlock[] = [];
    let defaultTitle = "";

    if (template === "service") {
      defaultTitle = "Weddings & Galas";
      blocks = [
        createDefaultBlock("hero"),
        createDefaultBlock("text_image"),
        createDefaultBlock("feature_cards"),
        createDefaultBlock("cta"),
      ];
    } else if (template === "faq") {
      defaultTitle = "Frequently Asked Questions";
      blocks = [
        createDefaultBlock("hero"),
        createDefaultBlock("faq"),
        createDefaultBlock("cta"),
      ];
    } else if (template === "gallery") {
      defaultTitle = "Event Gallery";
      blocks = [
        createDefaultBlock("hero"),
        createDefaultBlock("gallery"),
        createDefaultBlock("cta"),
      ];
    } else {
      blocks = [createDefaultBlock("hero")];
    }

    setEditingPage({
      id: "",
      slug: defaultTitle ? slugifyPage(defaultTitle) : "",
      title: defaultTitle,
      metaDescription: "",
      status: "draft",
      showInNav: true,
      showInFooter: true,
      navLabel: "",
      navOrder: pages.length + 1,
      blocks,
      createdAt: now,
      updatedAt: now,
    });
    setIsNewPage(true);
    setSlugTouched(false);
    setCollapsedBlocks({});
  };

  const openEditor = (page: CustomPage) => {
    setEditingPage(JSON.parse(JSON.stringify(page)));
    setIsNewPage(false);
    setSlugTouched(true);
    setCollapsedBlocks({});
  };

  const handleSave = async (overrideStatus?: "draft" | "published") => {
    if (!editingPage) return;
    if (!editingPage.title.trim()) {
      notify("Please enter a page title.", "error");
      return;
    }
    const cleanSlug = slugifyPage(editingPage.slug || editingPage.title);
    if (!cleanSlug) {
      notify("Please enter a valid URL slug.", "error");
      return;
    }

    const payload: CustomPage = {
      ...editingPage,
      slug: cleanSlug,
      status: overrideStatus ?? editingPage.status,
    };

    setSaving(true);
    try {
      const res = await fetch("/api/admin/pages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-passcode": getCode(),
        },
        body: JSON.stringify({
          action: isNewPage ? "create" : "update",
          page: payload,
        }),
      });
      const data = await res.json();
      if (data.success && data.page) {
        setEditingPage(data.page);
        setIsNewPage(false);
        setSlugTouched(true);
        notify(
          payload.status === "published"
            ? `Page "/${data.page.slug}" saved & published!`
            : `Draft "/${data.page.slug}" saved!`
        );
        await loadPages();
      } else {
        notify(data.error || "Failed to save page.", "error");
      }
    } catch {
      notify("Network error saving page.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleQuickToggleStatus = async (page: CustomPage) => {
    const nextStatus = page.status === "published" ? "draft" : "published";
    try {
      const res = await fetch("/api/admin/pages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-passcode": getCode(),
        },
        body: JSON.stringify({
          action: "update",
          page: { id: page.id, status: nextStatus },
        }),
      });
      const data = await res.json();
      if (data.success) {
        notify(
          nextStatus === "published"
            ? `"${page.title}" is now live at /${page.slug}`
            : `"${page.title}" moved to drafts.`
        );
        await loadPages();
      } else {
        notify(data.error || "Failed to update status.", "error");
      }
    } catch {
      notify("Network error updating status.", "error");
    }
  };

  const handleDuplicate = async (page: CustomPage) => {
    try {
      const res = await fetch("/api/admin/pages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-passcode": getCode(),
        },
        body: JSON.stringify({ action: "duplicate", page: { id: page.id } }),
      });
      const data = await res.json();
      if (data.success) {
        notify(`Duplicated "${page.title}" as a draft.`);
        await loadPages();
      } else {
        notify(data.error || "Failed to duplicate page.", "error");
      }
    } catch {
      notify("Network error duplicating page.", "error");
    }
  };

  const handleDelete = async (page: CustomPage) => {
    if (!confirm(`Delete page "${page.title}" (/${page.slug})? This cannot be undone.`)) {
      return;
    }
    try {
      const res = await fetch("/api/admin/pages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-passcode": getCode(),
        },
        body: JSON.stringify({ action: "delete", page: { id: page.id } }),
      });
      const data = await res.json();
      if (data.success) {
        notify(`Deleted "${page.title}".`);
        if (editingPage?.id === page.id) {
          setEditingPage(null);
        }
        await loadPages();
      } else {
        notify(data.error || "Failed to delete page.", "error");
      }
    } catch {
      notify("Network error deleting page.", "error");
    }
  };

  const uploadImage = async (file: File, key: string, onUrl: (url: string) => void) => {
    setUploadingKey(key);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("itemId", "page-asset");
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        headers: { "x-admin-passcode": getCode() },
        body: formData,
      });
      const data = await res.json();
      if (data.success && (data.dataUrl || data.url)) {
        onUrl(data.dataUrl || data.url);
        notify("Image uploaded!");
      } else {
        notify(data.error || "Image upload failed.", "error");
      }
    } catch {
      notify("Network error uploading image.", "error");
    } finally {
      setUploadingKey(null);
    }
  };

  // Block manipulation helpers
  const updateBlock = (blockId: string, updater: (b: PageBlock) => PageBlock) => {
    setEditingPage((prev) =>
      prev
        ? { ...prev, blocks: prev.blocks.map((b) => (b.id === blockId ? updater(b) : b)) }
        : prev
    );
  };

  const addBlock = (type: PageBlockType) => {
    const newBlk = createDefaultBlock(type);
    setEditingPage((prev) =>
      prev ? { ...prev, blocks: [...prev.blocks, newBlk] } : prev
    );
  };

  const moveBlock = (index: number, direction: -1 | 1) => {
    setEditingPage((prev) => {
      if (!prev) return prev;
      const target = index + direction;
      if (target < 0 || target >= prev.blocks.length) return prev;
      const copy = [...prev.blocks];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return { ...prev, blocks: copy };
    });
  };

  const duplicateBlock = (index: number) => {
    setEditingPage((prev) => {
      if (!prev) return prev;
      const copy = [...prev.blocks];
      const cloned: PageBlock = {
        ...JSON.parse(JSON.stringify(copy[index])),
        id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      };
      copy.splice(index + 1, 0, cloned);
      return { ...prev, blocks: copy };
    });
  };

  const removeBlock = (blockId: string) => {
    setEditingPage((prev) =>
      prev ? { ...prev, blocks: prev.blocks.filter((b) => b.id !== blockId) } : prev
    );
  };

  // ── RENDER: PAGE LIST VIEW ─────────────────────────────────────────────────
  if (!editingPage) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
        {/* Header & Quick-Start Templates */}
        <div
          style={{
            ...cardStyle,
            display: "flex",
            flexDirection: "column",
            gap: "1.25rem",
            background:
              "linear-gradient(135deg, rgba(var(--accent-rgb), 0.1) 0%, #121216 55%)",
            border: "1px solid rgba(var(--accent-rgb), 0.28)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "1rem",
            }}
          >
            <div>
              <h2 style={{ fontSize: "1.25rem", fontWeight: 900, color: "#ffffff", margin: "0 0 0.35rem" }}>
                Modular Page Builder
              </h2>
              <p style={{ fontSize: "0.84rem", color: "rgba(255,255,255,0.62)", margin: 0 }}>
                Create custom landing pages (e.g., Weddings, Corporate Events, FAQ, Galleries) and publish them directly to your Navbar and Footer.
              </p>
            </div>
            <button
              type="button"
              onClick={() => startNewPage("blank")}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.5rem",
                padding: "0.75rem 1.35rem",
                borderRadius: "0.75rem",
                background: "var(--accent-color)",
                color: "#0A0A0B",
                border: "none",
                fontWeight: 800,
                fontSize: "0.84rem",
                cursor: "pointer",
              }}
            >
              <Plus size={16} /> Create New Page
            </button>
          </div>

          {/* Starter Templates */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem", alignItems: "center" }}>
            <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "rgba(255,255,255,0.45)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
              Quick Templates:
            </span>
            {[
              { id: "service" as const, label: "Event / Service Landing Page" },
              { id: "faq" as const, label: "FAQ Page" },
              { id: "gallery" as const, label: "Photo Showcase Page" },
            ].map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => startNewPage(tpl.id)}
                style={{
                  padding: "0.42rem 0.85rem",
                  borderRadius: "9999px",
                  background: "rgba(255,255,255,0.05)",
                  border: "1px solid rgba(255,255,255,0.12)",
                  color: "rgba(255,255,255,0.82)",
                  fontSize: "0.76rem",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                + {tpl.label}
              </button>
            ))}
          </div>
        </div>

        {/* Pages List */}
        {loading ? (
          <div style={{ ...cardStyle, textAlign: "center", padding: "3rem", color: "rgba(255,255,255,0.5)" }}>
            <RefreshCw size={20} className="animate-spin" style={{ display: "inline-block", marginBottom: "0.5rem" }} />
            <p style={{ margin: 0, fontSize: "0.85rem" }}>Loading pages...</p>
          </div>
        ) : pages.length === 0 ? (
          <div style={{ ...cardStyle, textAlign: "center", padding: "3.5rem 1.5rem" }}>
            <Globe size={34} style={{ color: "var(--accent-color)", opacity: 0.7, marginBottom: "0.75rem" }} />
            <h3 style={{ margin: "0 0 0.5rem", fontSize: "1.05rem", color: "#ffffff", fontWeight: 800 }}>
              No Custom Pages Yet
            </h3>
            <p style={{ margin: "0 auto 1.35rem", maxWidth: "420px", fontSize: "0.85rem", color: "rgba(255,255,255,0.55)" }}>
              Click &ldquo;Create New Page&rdquo; or pick a Quick Template above whenever you&apos;re ready to launch a new page on your site.
            </p>
            <button
              type="button"
              onClick={() => startNewPage("service")}
              style={{
                padding: "0.65rem 1.25rem",
                borderRadius: "0.65rem",
                background: "rgba(var(--accent-rgb), 0.15)",
                border: "1px solid rgba(var(--accent-rgb), 0.4)",
                color: "var(--accent-color)",
                fontWeight: 700,
                fontSize: "0.82rem",
                cursor: "pointer",
              }}
            >
              Start with Event / Service Template
            </button>
          </div>
        ) : (
          <div style={{ display: "grid", gap: "0.9rem" }}>
            {pages.map((page) => {
              const isPublished = page.status === "published";
              const viewUrl = isPublished ? `/${page.slug}` : `/${page.slug}?preview=1`;
              return (
                <div
                  key={page.id}
                  style={{
                    ...cardStyle,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "1rem",
                  }}
                >
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem", minWidth: "240px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
                      <span style={{ fontSize: "1rem", fontWeight: 800, color: "#ffffff" }}>
                        {page.title}
                      </span>
                      <span
                        style={{
                          padding: "0.18rem 0.6rem",
                          borderRadius: "9999px",
                          fontSize: "0.68rem",
                          fontWeight: 800,
                          textTransform: "uppercase",
                          background: isPublished ? "rgba(16,185,129,0.14)" : "rgba(245,158,11,0.14)",
                          color: isPublished ? "#10b981" : "#f59e0b",
                          border: `1px solid ${isPublished ? "rgba(16,185,129,0.3)" : "rgba(245,158,11,0.3)"}`,
                        }}
                      >
                        {isPublished ? "Published" : "Draft"}
                      </span>
                      {page.showInNav && (
                        <span style={{ fontSize: "0.68rem", padding: "0.15rem 0.5rem", borderRadius: "9999px", background: "rgba(255,255,255,0.07)", color: "rgba(255,255,255,0.75)" }}>
                          Navbar
                        </span>
                      )}
                      {page.showInFooter && (
                        <span style={{ fontSize: "0.68rem", padding: "0.15rem 0.5rem", borderRadius: "9999px", background: "rgba(255,255,255,0.07)", color: "rgba(255,255,255,0.75)" }}>
                          Footer
                        </span>
                      )}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.85rem", fontSize: "0.78rem", color: "rgba(255,255,255,0.5)" }}>
                      <code style={{ color: "var(--accent-color)" }}>/{page.slug}</code>
                      <span>{page.blocks.length} {page.blocks.length === 1 ? "section" : "sections"}</span>
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      onClick={() => openEditor(page)}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "0.4rem",
                        padding: "0.5rem 0.9rem",
                        borderRadius: "0.55rem",
                        background: "var(--accent-color)",
                        color: "#0A0A0B",
                        border: "none",
                        fontWeight: 800,
                        fontSize: "0.78rem",
                        cursor: "pointer",
                      }}
                    >
                      <Edit3 size={14} /> Edit Page
                    </button>
                    <a
                      href={viewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "0.35rem",
                        padding: "0.5rem 0.8rem",
                        borderRadius: "0.55rem",
                        background: "rgba(255,255,255,0.06)",
                        border: "1px solid rgba(255,255,255,0.12)",
                        color: "#ffffff",
                        textDecoration: "none",
                        fontSize: "0.78rem",
                        fontWeight: 600,
                      }}
                    >
                      <ExternalLink size={13} /> {isPublished ? "View Live" : "Preview"}
                    </a>
                    <button
                      type="button"
                      onClick={() => handleQuickToggleStatus(page)}
                      style={{
                        padding: "0.5rem 0.8rem",
                        borderRadius: "0.55rem",
                        background: "transparent",
                        border: "1px solid rgba(255,255,255,0.14)",
                        color: "rgba(255,255,255,0.78)",
                        fontSize: "0.76rem",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      {isPublished ? "Unpublish" : "Publish"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicate(page)}
                      title="Duplicate Page"
                      style={{
                        padding: "0.5rem",
                        borderRadius: "0.55rem",
                        background: "rgba(255,255,255,0.05)",
                        border: "1px solid rgba(255,255,255,0.1)",
                        color: "rgba(255,255,255,0.7)",
                        cursor: "pointer",
                        display: "flex",
                      }}
                    >
                      <Copy size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(page)}
                      title="Delete Page"
                      style={{
                        padding: "0.5rem",
                        borderRadius: "0.55rem",
                        background: "rgba(239,68,68,0.1)",
                        border: "1px solid rgba(239,68,68,0.25)",
                        color: "#ef4444",
                        cursor: "pointer",
                        display: "flex",
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // ── RENDER: PAGE EDITOR VIEW ───────────────────────────────────────────────
  const previewHref =
    editingPage.slug && !isNewPage
      ? editingPage.status === "published"
        ? `/${editingPage.slug}`
        : `/${editingPage.slug}?preview=1`
      : null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      {/* Top Action Bar */}
      <div
        style={{
          ...cardStyle,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "0.85rem",
          position: "sticky",
          top: "0.5rem",
          zIndex: 20,
          backdropFilter: "blur(10px)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <button
            type="button"
            onClick={() => setEditingPage(null)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.35rem",
              padding: "0.45rem 0.8rem",
              borderRadius: "0.55rem",
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.1)",
              color: "#ffffff",
              fontSize: "0.8rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <ChevronLeft size={15} /> All Pages
          </button>
          <div>
            <div style={{ fontSize: "0.95rem", fontWeight: 800, color: "#ffffff" }}>
              {isNewPage ? "Create New Page" : editingPage.title || "Untitled Page"}
            </div>
            <div style={{ fontSize: "0.72rem", color: "rgba(255,255,255,0.45)" }}>
              URL: <code style={{ color: "var(--accent-color)" }}>/{editingPage.slug || "your-page-slug"}</code>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", flexWrap: "wrap" }}>
          {previewHref && (
            <a
              href={previewHref}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.4rem",
                padding: "0.55rem 0.95rem",
                borderRadius: "0.6rem",
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.12)",
                color: "#ffffff",
                textDecoration: "none",
                fontSize: "0.78rem",
                fontWeight: 700,
              }}
            >
              <Eye size={14} /> {editingPage.status === "published" ? "View Live" : "Preview Draft"}
            </a>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave("draft")}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.4rem",
              padding: "0.55rem 1rem",
              borderRadius: "0.6rem",
              background: "rgba(255,255,255,0.08)",
              border: "1px solid rgba(255,255,255,0.16)",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: "0.8rem",
              cursor: "pointer",
            }}
          >
            <Save size={14} /> {saving ? "Saving..." : "Save Draft"}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave("published")}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.4rem",
              padding: "0.55rem 1.15rem",
              borderRadius: "0.6rem",
              background: "var(--accent-color)",
              border: "none",
              color: "#0A0A0B",
              fontWeight: 800,
              fontSize: "0.8rem",
              cursor: "pointer",
            }}
          >
            <CheckCircle2 size={14} /> {saving ? "Publishing..." : "Save & Publish"}
          </button>
        </div>
      </div>

      {/* Page Settings & Navigation Placement */}
      <div style={cardStyle}>
        <h3 style={{ margin: "0 0 1rem", fontSize: "0.95rem", fontWeight: 800, color: "#ffffff" }}>
          Page Details &amp; Navigation
        </h3>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "1rem",
          }}
        >
          <div>
            <label style={labelStyle}>Page Title *</label>
            <input
              type="text"
              value={editingPage.title}
              onChange={(e) => {
                const title = e.target.value;
                setEditingPage((prev) =>
                  prev
                    ? {
                        ...prev,
                        title,
                        slug: !slugTouched ? slugifyPage(title) : prev.slug,
                      }
                    : prev
                );
              }}
              placeholder="e.g., Weddings & Galas"
              style={inputStyle}
            />
          </div>

          <div>
            <label style={labelStyle}>URL Slug *</label>
            <div style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
              <span style={{ color: "rgba(255,255,255,0.45)", fontSize: "0.85rem" }}>/</span>
              <input
                type="text"
                value={editingPage.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setEditingPage((prev) =>
                    prev ? { ...prev, slug: slugifyPage(e.target.value) } : prev
                  );
                }}
                placeholder="weddings-and-galas"
                style={inputStyle}
              />
            </div>
          </div>

          <div>
            <label style={labelStyle}>Nav Link Label (Optional)</label>
            <input
              type="text"
              value={editingPage.navLabel || ""}
              onChange={(e) =>
                setEditingPage((prev) => (prev ? { ...prev, navLabel: e.target.value } : prev))
              }
              placeholder="Short label, e.g., Weddings"
              style={inputStyle}
            />
          </div>

          <div>
            <label style={labelStyle}>Nav Order</label>
            <input
              type="number"
              value={editingPage.navOrder}
              onChange={(e) =>
                setEditingPage((prev) =>
                  prev ? { ...prev, navOrder: parseInt(e.target.value, 10) || 0 } : prev
                )
              }
              style={inputStyle}
            />
          </div>
        </div>

        <div style={{ marginTop: "1rem" }}>
          <label style={labelStyle}>SEO Meta Description</label>
          <input
            type="text"
            value={editingPage.metaDescription || ""}
            onChange={(e) =>
              setEditingPage((prev) =>
                prev ? { ...prev, metaDescription: e.target.value } : prev
              )
            }
            placeholder="Brief description shown in Google search results..."
            style={inputStyle}
          />
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "1.5rem", marginTop: "1.1rem" }}>
          <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.84rem", cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={editingPage.showInNav}
              onChange={(e) =>
                setEditingPage((prev) => (prev ? { ...prev, showInNav: e.target.checked } : prev))
              }
            />
            Show link in Top Navbar
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.84rem", cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={editingPage.showInFooter}
              onChange={(e) =>
                setEditingPage((prev) => (prev ? { ...prev, showInFooter: e.target.checked } : prev))
              }
            />
            Show link in Site Footer
          </label>
        </div>
      </div>

      {/* Content Blocks List */}
      <div style={{ display: "flex", flexDirection: "column", gap: "0.95rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 800, color: "#ffffff" }}>
            Page Sections ({editingPage.blocks.length})
          </h3>
          <span style={{ fontSize: "0.74rem", color: "rgba(255,255,255,0.45)" }}>
            Sections render top-to-bottom on the live page
          </span>
        </div>

        {editingPage.blocks.map((block, index) => {
          const meta = BLOCK_META[block.type];
          const collapsed = Boolean(collapsedBlocks[block.id]);

          return (
            <div key={block.id} style={cardStyle}>
              {/* Block Header */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "0.75rem",
                  marginBottom: collapsed ? 0 : "1.1rem",
                  paddingBottom: collapsed ? 0 : "0.75rem",
                  borderBottom: collapsed ? "none" : "1px solid rgba(255,255,255,0.07)",
                }}
              >
                <button
                  type="button"
                  onClick={() =>
                    setCollapsedBlocks((prev) => ({ ...prev, [block.id]: !prev[block.id] }))
                  }
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.6rem",
                    background: "transparent",
                    border: "none",
                    color: "#ffffff",
                    cursor: "pointer",
                    padding: 0,
                    textAlign: "left",
                  }}
                >
                  <span style={{ color: "var(--accent-color)", display: "flex" }}>{meta.icon}</span>
                  <span style={{ fontWeight: 800, fontSize: "0.9rem" }}>
                    {index + 1}. {meta.label}
                  </span>
                  {collapsed ? <ChevronDown size={15} /> : <ChevronUp size={15} />}
                </button>

                <div style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => moveBlock(index, -1)}
                    title="Move Up"
                    style={{
                      padding: "0.35rem",
                      borderRadius: "0.45rem",
                      background: "rgba(255,255,255,0.06)",
                      border: "none",
                      color: index === 0 ? "rgba(255,255,255,0.2)" : "#ffffff",
                      cursor: index === 0 ? "not-allowed" : "pointer",
                      display: "flex",
                    }}
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    type="button"
                    disabled={index === editingPage.blocks.length - 1}
                    onClick={() => moveBlock(index, 1)}
                    title="Move Down"
                    style={{
                      padding: "0.35rem",
                      borderRadius: "0.45rem",
                      background: "rgba(255,255,255,0.06)",
                      border: "none",
                      color:
                        index === editingPage.blocks.length - 1
                          ? "rgba(255,255,255,0.2)"
                          : "#ffffff",
                      cursor:
                        index === editingPage.blocks.length - 1 ? "not-allowed" : "pointer",
                      display: "flex",
                    }}
                  >
                    <ArrowDown size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => duplicateBlock(index)}
                    title="Duplicate Section"
                    style={{
                      padding: "0.35rem",
                      borderRadius: "0.45rem",
                      background: "rgba(255,255,255,0.06)",
                      border: "none",
                      color: "rgba(255,255,255,0.75)",
                      cursor: "pointer",
                      display: "flex",
                    }}
                  >
                    <Copy size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeBlock(block.id)}
                    title="Remove Section"
                    style={{
                      padding: "0.35rem",
                      borderRadius: "0.45rem",
                      background: "rgba(239,68,68,0.12)",
                      border: "none",
                      color: "#ef4444",
                      cursor: "pointer",
                      display: "flex",
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              {/* Block Body Fields */}
              {!collapsed && (
                <div style={{ display: "flex", flexDirection: "column", gap: "0.9rem" }}>
                  {block.type === "hero" && (
                    <>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "0.85rem" }}>
                        <div>
                          <label style={labelStyle}>Top Badge</label>
                          <input
                            type="text"
                            value={block.badge || ""}
                            onChange={(e) =>
                              updateBlock(block.id, (b) =>
                                b.type === "hero" ? { ...b, badge: e.target.value } : b
                              )
                            }
                            style={inputStyle}
                          />
                        </div>
                        <div>
                          <label style={labelStyle}>Alignment</label>
                          <select
                            value={block.alignment || "center"}
                            onChange={(e) =>
                              updateBlock(block.id, (b) =>
                                b.type === "hero"
                                  ? { ...b, alignment: e.target.value as "center" | "left" }
                                  : b
                              )
                            }
                            style={inputStyle}
                          >
                            <option value="center">Centered</option>
                            <option value="left">Left Aligned</option>
                          </select>
                        </div>
                      </div>
                      <div>
                        <label style={labelStyle}>Headline</label>
                        <input
                          type="text"
                          value={block.headline}
                          onChange={(e) =>
                            updateBlock(block.id, (b) =>
                              b.type === "hero" ? { ...b, headline: e.target.value } : b
                            )
                          }
                          style={inputStyle}
                        />
                      </div>
                      <div>
                        <label style={labelStyle}>Subheading</label>
                        <textarea
                          rows={2}
                          value={block.subheading || ""}
                          onChange={(e) =>
                            updateBlock(block.id, (b) =>
                              b.type === "hero" ? { ...b, subheading: e.target.value } : b
                            )
                          }
                          style={inputStyle}
                        />
                      </div>
                      <div>
                        <label style={labelStyle}>Background Image (Optional)</label>
                        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                          <input
                            type="text"
                            value={block.backgroundImage || ""}
                            onChange={(e) =>
                              updateBlock(block.id, (b) =>
                                b.type === "hero" ? { ...b, backgroundImage: e.target.value } : b
                              )
                            }
                            placeholder="Paste image URL or upload →"
                            style={{ ...inputStyle, flex: 1, minWidth: "200px" }}
                          />
                          <label
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "0.4rem",
                              padding: "0.6rem 0.9rem",
                              borderRadius: "0.6rem",
                              background: "rgba(var(--accent-rgb), 0.14)",
                              border: "1px solid rgba(var(--accent-rgb), 0.35)",
                              color: "var(--accent-color)",
                              fontSize: "0.78rem",
                              fontWeight: 700,
                              cursor: "pointer",
                            }}
                          >
                            <Upload size={14} />
                            {uploadingKey === `${block.id}-bg` ? "Uploading..." : "Upload"}
                            <input
                              type="file"
                              accept="image/*"
                              style={{ display: "none" }}
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) {
                                  uploadImage(f, `${block.id}-bg`, (url) =>
                                    updateBlock(block.id, (b) =>
                                      b.type === "hero" ? { ...b, backgroundImage: url } : b
                                    )
                                  );
                                }
                              }}
                            />
                          </label>
                        </div>
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "0.85rem" }}>
                        <div>
                          <label style={labelStyle}>Primary Button Label</label>
                          <input
                            type="text"
                            value={block.ctaLabel || ""}
                            onChange={(e) =>
                              updateBlock(block.id, (b) =>
                                b.type === "hero" ? { ...b, ctaLabel: e.target.value } : b
                              )
                            }
                            style={inputStyle}
                          />
                        </div>
                        <div>
                          <label style={labelStyle}>Primary Button Link</label>
                          <input
                            type="text"
                            value={block.ctaHref || ""}
                            onChange={(e) =>
                              updateBlock(block.id, (b) =>
                                b.type === "hero" ? { ...b, ctaHref: e.target.value } : b
                              )
                            }
                            placeholder="#quote or /inventory"
                            style={inputStyle}
                          />
                        </div>
                        <div>
                          <label style={labelStyle}>Secondary Button Label</label>
                          <input
                            type="text"
                            value={block.secondaryCtaLabel || ""}
                            onChange={(e) =>
                              updateBlock(block.id, (b) =>
                                b.type === "hero" ? { ...b, secondaryCtaLabel: e.target.value } : b
                              )
                            }
                            style={inputStyle}
                          />
                        </div>
                        <div>
                          <label style={labelStyle}>Secondary Button Link</label>
                          <input
                            type="text"
                            value={block.secondaryCtaHref || ""}
                            onChange={(e) =>
                              updateBlock(block.id, (b) =>
                                b.type === "hero" ? { ...b, secondaryCtaHref: e.target.value } : b
                              )
                            }
                            placeholder="/inventory"
                            style={inputStyle}
                          />
                        </div>
                      </div>
                    </>
                  )}

                  {block.type === "text_image" && (
                    <>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "0.85rem" }}>
                        <div>
                          <label style={labelStyle}>Eyebrow Label</label>
                          <input
                            type="text"
                            value={block.eyebrow || ""}
                            onChange={(e) =>
                              updateBlock(block.id, (b) =>
                                b.type === "text_image" ? { ...b, eyebrow: e.target.value } : b
                              )
                            }
                            style={inputStyle}
                          />
                        </div>
                        <div>
                          <label style={labelStyle}>Image Position</label>
                          <select
                            value={block.imagePosition}
                            onChange={(e) =>
                              updateBlock(block.id, (b) =>
                                b.type === "text_image"
                                  ? { ...b, imagePosition: e.target.value as "left" | "right" }
                                  : b
                              )
                            }
                            style={inputStyle}
                          >
                            <option value="right">Image on Right</option>
                            <option value="left">Image on Left</option>
                          </select>
                        </div>
                      </div>
                      <div>
                        <label style={labelStyle}>Heading</label>
                        <input
                          type="text"
                          value={block.heading}
                          onChange={(e) =>
                            updateBlock(block.id, (b) =>
                              b.type === "text_image" ? { ...b, heading: e.target.value } : b
                            )
                          }
                          style={inputStyle}
                        />
                      </div>
                      <div>
                        <label style={labelStyle}>Body Text (Use blank lines for paragraphs, &ldquo;- &rdquo; for bullets)</label>
                        <textarea
                          rows={4}
                          value={block.body}
                          onChange={(e) =>
                            updateBlock(block.id, (b) =>
                              b.type === "text_image" ? { ...b, body: e.target.value } : b
                            )
                          }
                          style={inputStyle}
                        />
                      </div>
                      <div>
                        <label style={labelStyle}>Section Image</label>
                        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
                          <input
                            type="text"
                            value={block.image || ""}
                            onChange={(e) =>
                              updateBlock(block.id, (b) =>
                                b.type === "text_image" ? { ...b, image: e.target.value } : b
                              )
                            }
                            placeholder="Paste image URL or upload →"
                            style={{ ...inputStyle, flex: 1, minWidth: "200px" }}
                          />
                          <label
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "0.4rem",
                              padding: "0.6rem 0.9rem",
                              borderRadius: "0.6rem",
                              background: "rgba(var(--accent-rgb), 0.14)",
                              border: "1px solid rgba(var(--accent-rgb), 0.35)",
                              color: "var(--accent-color)",
                              fontSize: "0.78rem",
                              fontWeight: 700,
                              cursor: "pointer",
                            }}
                          >
                            <Upload size={14} />
                            {uploadingKey === `${block.id}-img` ? "Uploading..." : "Upload"}
                            <input
                              type="file"
                              accept="image/*"
                              style={{ display: "none" }}
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) {
                                  uploadImage(f, `${block.id}-img`, (url) =>
                                    updateBlock(block.id, (b) =>
                                      b.type === "text_image" ? { ...b, image: url } : b
                                    )
                                  );
                                }
                              }}
                            />
                          </label>
                        </div>
                        {block.image && (
                          <img
                            src={block.image}
                            alt="Preview"
                            style={{ marginTop: "0.6rem", height: "80px", borderRadius: "0.5rem", objectFit: "cover" }}
                          />
                        )}
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "0.85rem" }}>
                        <div>
                          <label style={labelStyle}>Optional Button Label</label>
                          <input
                            type="text"
                            value={block.ctaLabel || ""}
                            onChange={(e) =>
                              updateBlock(block.id, (b) =>
                                b.type === "text_image" ? { ...b, ctaLabel: e.target.value } : b
                              )
                            }
                            placeholder="Leave blank to hide button"
                            style={inputStyle}
                          />
                        </div>
                        <div>
                          <label style={labelStyle}>Optional Button Link</label>
                          <input
                            type="text"
                            value={block.ctaHref || ""}
                            onChange={(e) =>
                              updateBlock(block.id, (b) =>
                                b.type === "text_image" ? { ...b, ctaHref: e.target.value } : b
                              )
                            }
                            placeholder="#quote or /inventory"
                            style={inputStyle}
                          />
                        </div>
                      </div>
                    </>
                  )}

                  {block.type === "rich_text" && (
                    <>
                      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "0.85rem" }}>
                        <div>
                          <label style={labelStyle}>Heading</label>
                          <input
                            type="text"
                            value={block.heading || ""}
                            onChange={(e) =>
                              updateBlock(block.id, (b) =>
                                b.type === "rich_text" ? { ...b, heading: e.target.value } : b
                              )
                            }
                            style={inputStyle}
                          />
                        </div>
                        <div>
                          <label style={labelStyle}>Alignment</label>
                          <select
                            value={block.alignment || "left"}
                            onChange={(e) =>
                              updateBlock(block.id, (b) =>
                                b.type === "rich_text"
                                  ? { ...b, alignment: e.target.value as "left" | "center" }
                                  : b
                              )
                            }
                            style={inputStyle}
                          >
                            <option value="left">Left</option>
                            <option value="center">Centered</option>
                          </select>
                        </div>
                      </div>
                      <div>
                        <label style={labelStyle}>Content (Blank lines = new paragraph, &ldquo;- &rdquo; = bullet item)</label>
                        <textarea
                          rows={5}
                          value={block.body}
                          onChange={(e) =>
                            updateBlock(block.id, (b) =>
                              b.type === "rich_text" ? { ...b, body: e.target.value } : b
                            )
                          }
                          style={inputStyle}
                        />
                      </div>
                    </>
                  )}

                  {block.type === "feature_cards" && (
                    <>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "0.85rem" }}>
                        <div>
                          <label style={labelStyle}>Section Heading</label>
                          <input
                            type="text"
                            value={block.heading || ""}
                            onChange={(e) =>
                              updateBlock(block.id, (b) =>
                                b.type === "feature_cards" ? { ...b, heading: e.target.value } : b
                              )
                            }
                            style={inputStyle}
                          />
                        </div>
                        <div>
                          <label style={labelStyle}>Columns</label>
                          <select
                            value={block.columns || 3}
                            onChange={(e) =>
                              updateBlock(block.id, (b) =>
                                b.type === "feature_cards"
                                  ? { ...b, columns: Number(e.target.value) as 2 | 3 }
                                  : b
                              )
                            }
                            style={inputStyle}
                          >
                            <option value={2}>2 Columns</option>
                            <option value={3}>3 Columns</option>
                          </select>
                        </div>
                      </div>
                      <div>
                        <label style={labelStyle}>Subheading</label>
                        <input
                          type="text"
                          value={block.subheading || ""}
                          onChange={(e) =>
                            updateBlock(block.id, (b) =>
                              b.type === "feature_cards" ? { ...b, subheading: e.target.value } : b
                            )
                          }
                          style={inputStyle}
                        />
                      </div>

                      <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                        {block.cards.map((card, cIdx) => (
                          <div
                            key={cIdx}
                            style={{
                              padding: "0.85rem",
                              borderRadius: "0.75rem",
                              background: "rgba(255,255,255,0.03)",
                              border: "1px solid rgba(255,255,255,0.07)",
                              display: "grid",
                              gap: "0.65rem",
                            }}
                          >
                            <div style={{ display: "grid", gridTemplateColumns: "160px 1fr auto", gap: "0.6rem", alignItems: "center" }}>
                              <select
                                value={card.icon || "sparkles"}
                                onChange={(e) =>
                                  updateBlock(block.id, (b) => {
                                    if (b.type !== "feature_cards") return b;
                                    const cards = [...b.cards];
                                    cards[cIdx] = { ...cards[cIdx], icon: e.target.value };
                                    return { ...b, cards };
                                  })
                                }
                                style={inputStyle}
                              >
                                {FEATURE_ICONS.map((ic) => (
                                  <option key={ic.value} value={ic.value}>
                                    {ic.label}
                                  </option>
                                ))}
                              </select>
                              <input
                                type="text"
                                value={card.title}
                                placeholder="Card title"
                                onChange={(e) =>
                                  updateBlock(block.id, (b) => {
                                    if (b.type !== "feature_cards") return b;
                                    const cards = [...b.cards];
                                    cards[cIdx] = { ...cards[cIdx], title: e.target.value };
                                    return { ...b, cards };
                                  })
                                }
                                style={inputStyle}
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  updateBlock(block.id, (b) =>
                                    b.type === "feature_cards"
                                      ? { ...b, cards: b.cards.filter((_, i) => i !== cIdx) }
                                      : b
                                  )
                                }
                                style={{
                                  padding: "0.45rem",
                                  borderRadius: "0.45rem",
                                  background: "rgba(239,68,68,0.12)",
                                  border: "none",
                                  color: "#ef4444",
                                  cursor: "pointer",
                                }}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                            <textarea
                              rows={2}
                              value={card.description}
                              placeholder="Card description"
                              onChange={(e) =>
                                updateBlock(block.id, (b) => {
                                  if (b.type !== "feature_cards") return b;
                                  const cards = [...b.cards];
                                  cards[cIdx] = { ...cards[cIdx], description: e.target.value };
                                  return { ...b, cards };
                                })
                              }
                              style={inputStyle}
                            />
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            updateBlock(block.id, (b) =>
                              b.type === "feature_cards"
                                ? {
                                    ...b,
                                    cards: [
                                      ...b.cards,
                                      { icon: "sparkles", title: "New Feature", description: "" },
                                    ],
                                  }
                                : b
                            )
                          }
                          style={{
                            alignSelf: "flex-start",
                            padding: "0.45rem 0.85rem",
                            borderRadius: "0.55rem",
                            background: "rgba(var(--accent-rgb), 0.12)",
                            border: "1px solid rgba(var(--accent-rgb), 0.3)",
                            color: "var(--accent-color)",
                            fontSize: "0.78rem",
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          + Add Feature Card
                        </button>
                      </div>
                    </>
                  )}

                  {block.type === "gallery" && (
                    <>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "0.85rem" }}>
                        <div>
                          <label style={labelStyle}>Gallery Heading</label>
                          <input
                            type="text"
                            value={block.heading || ""}
                            onChange={(e) =>
                              updateBlock(block.id, (b) =>
                                b.type === "gallery" ? { ...b, heading: e.target.value } : b
                              )
                            }
                            style={inputStyle}
                          />
                        </div>
                        <div>
                          <label style={labelStyle}>Columns</label>
                          <select
                            value={block.columns || 3}
                            onChange={(e) =>
                              updateBlock(block.id, (b) =>
                                b.type === "gallery"
                                  ? { ...b, columns: Number(e.target.value) as 2 | 3 | 4 }
                                  : b
                              )
                            }
                            style={inputStyle}
                          >
                            <option value={2}>2 Columns</option>
                            <option value={3}>3 Columns</option>
                            <option value={4}>4 Columns</option>
                          </select>
                        </div>
                      </div>
                      <div>
                        <label style={labelStyle}>Subheading</label>
                        <input
                          type="text"
                          value={block.subheading || ""}
                          onChange={(e) =>
                            updateBlock(block.id, (b) =>
                              b.type === "gallery" ? { ...b, subheading: e.target.value } : b
                            )
                          }
                          style={inputStyle}
                        />
                      </div>

                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: "0.75rem" }}>
                        {block.images.map((img, iIdx) => (
                          <div
                            key={iIdx}
                            style={{
                              borderRadius: "0.75rem",
                              overflow: "hidden",
                              border: "1px solid rgba(255,255,255,0.1)",
                              background: "#18181d",
                              padding: "0.5rem",
                              display: "flex",
                              flexDirection: "column",
                              gap: "0.45rem",
                            }}
                          >
                            <img
                              src={img.url}
                              alt={img.caption || "Photo"}
                              style={{ width: "100%", height: "110px", objectFit: "cover", borderRadius: "0.45rem" }}
                            />
                            <input
                              type="text"
                              value={img.caption || ""}
                              placeholder="Caption (optional)"
                              onChange={(e) =>
                                updateBlock(block.id, (b) => {
                                  if (b.type !== "gallery") return b;
                                  const images = [...b.images];
                                  images[iIdx] = { ...images[iIdx], caption: e.target.value };
                                  return { ...b, images };
                                })
                              }
                              style={{ ...inputStyle, padding: "0.4rem 0.55rem", fontSize: "0.76rem" }}
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updateBlock(block.id, (b) =>
                                  b.type === "gallery"
                                    ? { ...b, images: b.images.filter((_, i) => i !== iIdx) }
                                    : b
                                )
                              }
                              style={{
                                padding: "0.35rem",
                                borderRadius: "0.45rem",
                                background: "rgba(239,68,68,0.12)",
                                border: "none",
                                color: "#ef4444",
                                fontSize: "0.72rem",
                                fontWeight: 700,
                                cursor: "pointer",
                              }}
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                      </div>

                      <div>
                        <label
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "0.45rem",
                            padding: "0.55rem 1rem",
                            borderRadius: "0.6rem",
                            background: "rgba(var(--accent-rgb), 0.14)",
                            border: "1px solid rgba(var(--accent-rgb), 0.35)",
                            color: "var(--accent-color)",
                            fontSize: "0.8rem",
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          <Upload size={14} />
                          {uploadingKey === `${block.id}-gal` ? "Uploading Photo..." : "+ Upload Gallery Photo"}
                          <input
                            type="file"
                            accept="image/*"
                            style={{ display: "none" }}
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) {
                                uploadImage(f, `${block.id}-gal`, (url) =>
                                  updateBlock(block.id, (b) =>
                                    b.type === "gallery"
                                      ? { ...b, images: [...b.images, { url, caption: "" }] }
                                      : b
                                  )
                                );
                              }
                            }}
                          />
                        </label>
                      </div>
                    </>
                  )}

                  {block.type === "faq" && (
                    <>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "0.85rem" }}>
                        <div>
                          <label style={labelStyle}>FAQ Heading</label>
                          <input
                            type="text"
                            value={block.heading || ""}
                            onChange={(e) =>
                              updateBlock(block.id, (b) =>
                                b.type === "faq" ? { ...b, heading: e.target.value } : b
                              )
                            }
                            style={inputStyle}
                          />
                        </div>
                        <div>
                          <label style={labelStyle}>Subheading</label>
                          <input
                            type="text"
                            value={block.subheading || ""}
                            onChange={(e) =>
                              updateBlock(block.id, (b) =>
                                b.type === "faq" ? { ...b, subheading: e.target.value } : b
                              )
                            }
                            style={inputStyle}
                          />
                        </div>
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                        {block.items.map((qa, qIdx) => (
                          <div
                            key={qIdx}
                            style={{
                              padding: "0.85rem",
                              borderRadius: "0.75rem",
                              background: "rgba(255,255,255,0.03)",
                              border: "1px solid rgba(255,255,255,0.07)",
                              display: "flex",
                              flexDirection: "column",
                              gap: "0.55rem",
                            }}
                          >
                            <div style={{ display: "flex", gap: "0.5rem" }}>
                              <input
                                type="text"
                                value={qa.question}
                                placeholder="Question"
                                onChange={(e) =>
                                  updateBlock(block.id, (b) => {
                                    if (b.type !== "faq") return b;
                                    const items = [...b.items];
                                    items[qIdx] = { ...items[qIdx], question: e.target.value };
                                    return { ...b, items };
                                  })
                                }
                                style={inputStyle}
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  updateBlock(block.id, (b) =>
                                    b.type === "faq"
                                      ? { ...b, items: b.items.filter((_, i) => i !== qIdx) }
                                      : b
                                  )
                                }
                                style={{
                                  padding: "0.45rem",
                                  borderRadius: "0.45rem",
                                  background: "rgba(239,68,68,0.12)",
                                  border: "none",
                                  color: "#ef4444",
                                  cursor: "pointer",
                                }}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                            <textarea
                              rows={2}
                              value={qa.answer}
                              placeholder="Answer"
                              onChange={(e) =>
                                updateBlock(block.id, (b) => {
                                  if (b.type !== "faq") return b;
                                  const items = [...b.items];
                                  items[qIdx] = { ...items[qIdx], answer: e.target.value };
                                  return { ...b, items };
                                })
                              }
                              style={inputStyle}
                            />
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            updateBlock(block.id, (b) =>
                              b.type === "faq"
                                ? { ...b, items: [...b.items, { question: "", answer: "" }] }
                                : b
                            )
                          }
                          style={{
                            alignSelf: "flex-start",
                            padding: "0.45rem 0.85rem",
                            borderRadius: "0.55rem",
                            background: "rgba(var(--accent-rgb), 0.12)",
                            border: "1px solid rgba(var(--accent-rgb), 0.3)",
                            color: "var(--accent-color)",
                            fontSize: "0.78rem",
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          + Add Question
                        </button>
                      </div>
                    </>
                  )}

                  {block.type === "cta" && (
                    <>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "0.85rem" }}>
                        <div>
                          <label style={labelStyle}>Badge</label>
                          <input
                            type="text"
                            value={block.badge || ""}
                            onChange={(e) =>
                              updateBlock(block.id, (b) =>
                                b.type === "cta" ? { ...b, badge: e.target.value } : b
                              )
                            }
                            style={inputStyle}
                          />
                        </div>
                        <div>
                          <label style={labelStyle}>Heading</label>
                          <input
                            type="text"
                            value={block.heading}
                            onChange={(e) =>
                              updateBlock(block.id, (b) =>
                                b.type === "cta" ? { ...b, heading: e.target.value } : b
                              )
                            }
                            style={inputStyle}
                          />
                        </div>
                      </div>
                      <div>
                        <label style={labelStyle}>Subheading</label>
                        <input
                          type="text"
                          value={block.subheading || ""}
                          onChange={(e) =>
                            updateBlock(block.id, (b) =>
                              b.type === "cta" ? { ...b, subheading: e.target.value } : b
                            )
                          }
                          style={inputStyle}
                        />
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "0.85rem" }}>
                        <div>
                          <label style={labelStyle}>Button Label</label>
                          <input
                            type="text"
                            value={block.buttonLabel}
                            onChange={(e) =>
                              updateBlock(block.id, (b) =>
                                b.type === "cta" ? { ...b, buttonLabel: e.target.value } : b
                              )
                            }
                            style={inputStyle}
                          />
                        </div>
                        <div>
                          <label style={labelStyle}>Button Action / URL</label>
                          <input
                            type="text"
                            value={block.buttonHref}
                            onChange={(e) =>
                              updateBlock(block.id, (b) =>
                                b.type === "cta" ? { ...b, buttonHref: e.target.value } : b
                              )
                            }
                            style={inputStyle}
                          />
                          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", marginTop: "0.4rem" }}>
                            {CTA_PRESETS.map((p) => (
                              <button
                                key={p.value}
                                type="button"
                                onClick={() =>
                                  updateBlock(block.id, (b) =>
                                    b.type === "cta" ? { ...b, buttonHref: p.value } : b
                                  )
                                }
                                style={{
                                  padding: "0.2rem 0.5rem",
                                  borderRadius: "0.35rem",
                                  background: "rgba(255,255,255,0.06)",
                                  border: "1px solid rgba(255,255,255,0.1)",
                                  color: "rgba(255,255,255,0.7)",
                                  fontSize: "0.68rem",
                                  cursor: "pointer",
                                }}
                              >
                                {p.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {/* Add Block Palette */}
        <div
          style={{
            ...cardStyle,
            borderStyle: "dashed",
            borderColor: "rgba(var(--accent-rgb), 0.35)",
            background: "rgba(var(--accent-rgb), 0.03)",
          }}
        >
          <p
            style={{
              margin: "0 0 0.85rem",
              fontSize: "0.78rem",
              fontWeight: 800,
              textTransform: "uppercase",
              letterSpacing: "0.1em",
              color: "var(--accent-color)",
            }}
          >
            + Add Content Section
          </p>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
              gap: "0.65rem",
            }}
          >
            {(Object.keys(BLOCK_META) as PageBlockType[]).map((type) => {
              const info = BLOCK_META[type];
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => addBlock(type)}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "flex-start",
                    gap: "0.3rem",
                    padding: "0.75rem 0.9rem",
                    borderRadius: "0.7rem",
                    background: "#16161b",
                    border: "1px solid rgba(255,255,255,0.09)",
                    color: "#ffffff",
                    textAlign: "left",
                    cursor: "pointer",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontWeight: 700, fontSize: "0.82rem" }}>
                    <span style={{ color: "var(--accent-color)", display: "flex" }}>{info.icon}</span>
                    {info.label}
                  </div>
                  <span style={{ fontSize: "0.72rem", color: "rgba(255,255,255,0.5)", lineHeight: 1.35 }}>
                    {info.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
