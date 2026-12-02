"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  ShieldCheck,
  Truck,
  Star,
  Clock,
  Heart,
  Award,
  CheckCircle2,
  ChevronDown,
  ArrowRight,
  X,
  Eye,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import QuoteBuilder from "@/components/QuoteBuilder";
import AboutContactModal from "@/components/AboutContactModal";
import MobileBottomNav from "@/components/MobileBottomNav";
import type { CustomPage, PageBlock } from "@/types/pages";

interface CustomPageRendererProps {
  page: CustomPage;
  isPreview?: boolean;
}

function renderFeatureIcon(name?: string) {
  const props = { size: 22 };
  switch (name) {
    case "shield":
      return <ShieldCheck {...props} />;
    case "truck":
      return <Truck {...props} />;
    case "star":
      return <Star {...props} />;
    case "clock":
      return <Clock {...props} />;
    case "heart":
      return <Heart {...props} />;
    case "award":
      return <Award {...props} />;
    case "check":
      return <CheckCircle2 {...props} />;
    case "sparkles":
    default:
      return <Sparkles {...props} />;
  }
}

function renderFormattedBody(body: string, centered = false) {
  const sections = body
    .split(/\n\s*\n/)
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      {sections.map((section, idx) => {
        const lines = section.split("\n").map((l) => l.trim()).filter(Boolean);
        const isList = lines.length > 0 && lines.every((l) => l.startsWith("- ") || l.startsWith("• "));
        if (isList) {
          return (
            <ul
              key={idx}
              style={{
                listStyle: "none",
                padding: 0,
                margin: centered ? "0 auto" : 0,
                display: "flex",
                flexDirection: "column",
                gap: "0.65rem",
                textAlign: "left",
                maxWidth: centered ? "640px" : undefined,
              }}
            >
              {lines.map((line, li) => (
                <li
                  key={li}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "0.65rem",
                    color: "rgba(255,255,255,0.78)",
                    fontSize: "0.98rem",
                    lineHeight: 1.65,
                  }}
                >
                  <CheckCircle2
                    size={17}
                    style={{ color: "var(--accent-color)", flexShrink: 0, marginTop: "4px" }}
                  />
                  <span>{line.replace(/^[-•]\s+/, "")}</span>
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p
            key={idx}
            style={{
              color: "rgba(255,255,255,0.75)",
              fontSize: "1.02rem",
              lineHeight: 1.78,
              margin: 0,
              whiteSpace: "pre-line",
            }}
          >
            {section}
          </p>
        );
      })}
    </div>
  );
}

export default function CustomPageRenderer({ page, isPreview = false }: CustomPageRendererProps) {
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [aboutContactOpen, setAboutContactOpen] = useState(false);
  const [aboutContactTab, setAboutContactTab] = useState<"about" | "contact">("about");
  const [openFaqMap, setOpenFaqMap] = useState<Record<string, number | null>>({});
  const [lightboxImage, setLightboxImage] = useState<{ url: string; caption?: string } | null>(null);

  const handleOpenQuote = () => setQuoteOpen(true);
  const handleOpenAbout = () => {
    setAboutContactTab("about");
    setAboutContactOpen(true);
  };
  const handleOpenContact = () => {
    setAboutContactTab("contact");
    setAboutContactOpen(true);
  };

  const renderActionButton = (
    label: string,
    href: string | undefined,
    variant: "primary" | "secondary" = "primary"
  ) => {
    const target = (href || "#quote").trim();
    const isPrimary = variant === "primary";
    const baseStyle: React.CSSProperties = isPrimary
      ? {
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "0.55rem",
          padding: "0.95rem 1.85rem",
          borderRadius: "0.75rem",
          background: "linear-gradient(135deg, var(--accent-color), var(--accent-hover))",
          color: "#0A0A0B",
          fontFamily: "var(--font-heading)",
          fontWeight: 800,
          fontSize: "0.85rem",
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          textDecoration: "none",
          border: "none",
          cursor: "pointer",
          boxShadow: "0 10px 30px rgba(var(--accent-rgb), 0.3)",
          transition: "transform 0.2s ease, box-shadow 0.2s ease",
        }
      : {
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "0.55rem",
          padding: "0.95rem 1.75rem",
          borderRadius: "0.75rem",
          background: "rgba(255,255,255,0.06)",
          color: "#ffffff",
          fontFamily: "var(--font-heading)",
          fontWeight: 700,
          fontSize: "0.85rem",
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          textDecoration: "none",
          border: "1px solid rgba(255,255,255,0.16)",
          cursor: "pointer",
          transition: "all 0.2s ease",
        };

    if (target === "#quote") {
      return (
        <button type="button" onClick={handleOpenQuote} style={baseStyle}>
          {label} <ArrowRight size={15} />
        </button>
      );
    }
    if (target === "#contact") {
      return (
        <button type="button" onClick={handleOpenContact} style={baseStyle}>
          {label} <ArrowRight size={15} />
        </button>
      );
    }
    if (target === "#about") {
      return (
        <button type="button" onClick={handleOpenAbout} style={baseStyle}>
          {label} <ArrowRight size={15} />
        </button>
      );
    }
    if (target.startsWith("http://") || target.startsWith("https://")) {
      return (
        <a href={target} target="_blank" rel="noopener noreferrer" style={baseStyle}>
          {label} <ArrowRight size={15} />
        </a>
      );
    }
    return (
      <Link href={target} style={baseStyle}>
        {label} <ArrowRight size={15} />
      </Link>
    );
  };

  const hasLeadingHero = page.blocks.length > 0 && page.blocks[0].type === "hero";

  const renderBlock = (block: PageBlock, index: number) => {
    switch (block.type) {
      case "hero": {
        const centered = block.alignment !== "left";
        return (
          <section
            key={block.id}
            style={{
              position: "relative",
              padding: index === 0 ? "9.5rem 1.5rem 6rem" : "5.5rem 1.5rem",
              overflow: "hidden",
              background: block.backgroundImage
                ? `linear-gradient(180deg, rgba(10,10,12,0.72) 0%, rgba(10,10,12,0.88) 100%), url(${block.backgroundImage}) center/cover no-repeat`
                : "radial-gradient(circle at 50% 0%, rgba(var(--accent-rgb), 0.16) 0%, rgba(10,10,12,0.98) 62%)",
              borderBottom: "1px solid rgba(255,255,255,0.06)",
            }}
          >
            <div
              style={{
                maxWidth: "1120px",
                margin: "0 auto",
                textAlign: centered ? "center" : "left",
                display: "flex",
                flexDirection: "column",
                alignItems: centered ? "center" : "flex-start",
                gap: "1.35rem",
              }}
            >
              {block.badge && (
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.45rem",
                    padding: "0.4rem 1rem",
                    borderRadius: "9999px",
                    background: "rgba(var(--accent-rgb), 0.12)",
                    border: "1px solid rgba(var(--accent-rgb), 0.32)",
                    color: "var(--accent-color)",
                    fontSize: "0.72rem",
                    fontWeight: 800,
                    letterSpacing: "0.14em",
                    textTransform: "uppercase",
                  }}
                >
                  <Sparkles size={13} /> {block.badge}
                </span>
              )}
              <h1
                style={{
                  fontFamily: "var(--font-heading)",
                  fontSize: "clamp(2.2rem, 5vw, 4rem)",
                  fontWeight: 900,
                  lineHeight: 1.08,
                  letterSpacing: "-0.02em",
                  color: "#ffffff",
                  margin: 0,
                  maxWidth: "880px",
                }}
              >
                {block.headline}
              </h1>
              {block.subheading && (
                <p
                  style={{
                    fontSize: "clamp(1rem, 1.8vw, 1.2rem)",
                    lineHeight: 1.7,
                    color: "rgba(255,255,255,0.74)",
                    maxWidth: "680px",
                    margin: 0,
                  }}
                >
                  {block.subheading}
                </p>
              )}
              {(block.ctaLabel || block.secondaryCtaLabel) && (
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "0.9rem",
                    marginTop: "0.5rem",
                    justifyContent: centered ? "center" : "flex-start",
                  }}
                >
                  {block.ctaLabel && renderActionButton(block.ctaLabel, block.ctaHref, "primary")}
                  {block.secondaryCtaLabel &&
                    renderActionButton(block.secondaryCtaLabel, block.secondaryCtaHref, "secondary")}
                </div>
              )}
            </div>
          </section>
        );
      }

      case "text_image": {
        const imgFirst = block.imagePosition === "left";
        return (
          <section
            key={block.id}
            style={{
              padding: "4.5rem 1.5rem",
              borderBottom: "1px solid rgba(255,255,255,0.05)",
            }}
          >
            <div
              style={{
                maxWidth: "1160px",
                margin: "0 auto",
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))",
                gap: "3rem",
                alignItems: "center",
              }}
            >
              {imgFirst && block.image && (
                <div
                  style={{
                    borderRadius: "1.25rem",
                    overflow: "hidden",
                    border: "1px solid rgba(var(--accent-rgb), 0.22)",
                    boxShadow: "0 20px 50px rgba(0,0,0,0.45)",
                    background: "#121216",
                  }}
                >
                  <img
                    src={block.image}
                    alt={block.imageAlt || block.heading}
                    style={{ width: "100%", height: "auto", maxHeight: "460px", objectFit: "cover", display: "block" }}
                  />
                </div>
              )}

              <div style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}>
                {block.eyebrow && (
                  <span
                    style={{
                      fontSize: "0.72rem",
                      fontWeight: 800,
                      letterSpacing: "0.14em",
                      textTransform: "uppercase",
                      color: "var(--accent-color)",
                    }}
                  >
                    {block.eyebrow}
                  </span>
                )}
                <h2
                  style={{
                    fontFamily: "var(--font-heading)",
                    fontSize: "clamp(1.75rem, 3.2vw, 2.5rem)",
                    fontWeight: 900,
                    color: "#ffffff",
                    lineHeight: 1.18,
                    margin: 0,
                  }}
                >
                  {block.heading}
                </h2>
                {renderFormattedBody(block.body)}
                {block.ctaLabel && (
                  <div style={{ marginTop: "0.65rem" }}>
                    {renderActionButton(block.ctaLabel, block.ctaHref, "primary")}
                  </div>
                )}
              </div>

              {!imgFirst && block.image && (
                <div
                  style={{
                    borderRadius: "1.25rem",
                    overflow: "hidden",
                    border: "1px solid rgba(var(--accent-rgb), 0.22)",
                    boxShadow: "0 20px 50px rgba(0,0,0,0.45)",
                    background: "#121216",
                  }}
                >
                  <img
                    src={block.image}
                    alt={block.imageAlt || block.heading}
                    style={{ width: "100%", height: "auto", maxHeight: "460px", objectFit: "cover", display: "block" }}
                  />
                </div>
              )}
            </div>
          </section>
        );
      }

      case "rich_text": {
        const centered = block.alignment === "center";
        return (
          <section
            key={block.id}
            style={{
              padding: "4rem 1.5rem",
              borderBottom: "1px solid rgba(255,255,255,0.05)",
            }}
          >
            <div
              style={{
                maxWidth: "840px",
                margin: "0 auto",
                textAlign: centered ? "center" : "left",
                display: "flex",
                flexDirection: "column",
                gap: "1.25rem",
              }}
            >
              {block.heading && (
                <h2
                  style={{
                    fontFamily: "var(--font-heading)",
                    fontSize: "clamp(1.65rem, 3vw, 2.3rem)",
                    fontWeight: 900,
                    color: "#ffffff",
                    margin: 0,
                  }}
                >
                  {block.heading}
                </h2>
              )}
              {renderFormattedBody(block.body, centered)}
            </div>
          </section>
        );
      }

      case "feature_cards": {
        const cols = block.columns || 3;
        return (
          <section
            key={block.id}
            style={{
              padding: "4.5rem 1.5rem",
              borderBottom: "1px solid rgba(255,255,255,0.05)",
            }}
          >
            <div style={{ maxWidth: "1160px", margin: "0 auto" }}>
              {(block.heading || block.subheading) && (
                <div style={{ textAlign: "center", marginBottom: "2.75rem" }}>
                  {block.heading && (
                    <h2
                      style={{
                        fontFamily: "var(--font-heading)",
                        fontSize: "clamp(1.75rem, 3.2vw, 2.5rem)",
                        fontWeight: 900,
                        color: "#ffffff",
                        margin: "0 0 0.75rem",
                      }}
                    >
                      {block.heading}
                    </h2>
                  )}
                  {block.subheading && (
                    <p style={{ color: "rgba(255,255,255,0.65)", fontSize: "1.02rem", margin: 0 }}>
                      {block.subheading}
                    </p>
                  )}
                </div>
              )}

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns:
                    cols === 2
                      ? "repeat(auto-fit, minmax(min(100%, 340px), 1fr))"
                      : "repeat(auto-fit, minmax(min(100%, 280px), 1fr))",
                  gap: "1.5rem",
                }}
              >
                {block.cards.map((card, cIdx) => (
                  <div
                    key={cIdx}
                    style={{
                      background: "rgba(255,255,255,0.03)",
                      border: "1px solid rgba(255,255,255,0.08)",
                      borderRadius: "1.1rem",
                      padding: "2rem",
                      display: "flex",
                      flexDirection: "column",
                      gap: "0.9rem",
                    }}
                  >
                    <div
                      style={{
                        width: "46px",
                        height: "46px",
                        borderRadius: "0.85rem",
                        background: "rgba(var(--accent-rgb), 0.14)",
                        border: "1px solid rgba(var(--accent-rgb), 0.3)",
                        color: "var(--accent-color)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      {renderFeatureIcon(card.icon)}
                    </div>
                    <h3
                      style={{
                        fontFamily: "var(--font-heading)",
                        fontSize: "1.15rem",
                        fontWeight: 800,
                        color: "#ffffff",
                        margin: 0,
                      }}
                    >
                      {card.title}
                    </h3>
                    <p
                      style={{
                        fontSize: "0.94rem",
                        lineHeight: 1.65,
                        color: "rgba(255,255,255,0.68)",
                        margin: 0,
                      }}
                    >
                      {card.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      }

      case "gallery": {
        const cols = block.columns || 3;
        const minW = cols === 2 ? "340px" : cols === 4 ? "220px" : "280px";
        return (
          <section
            key={block.id}
            style={{
              padding: "4.5rem 1.5rem",
              borderBottom: "1px solid rgba(255,255,255,0.05)",
            }}
          >
            <div style={{ maxWidth: "1180px", margin: "0 auto" }}>
              {(block.heading || block.subheading) && (
                <div style={{ textAlign: "center", marginBottom: "2.5rem" }}>
                  {block.heading && (
                    <h2
                      style={{
                        fontFamily: "var(--font-heading)",
                        fontSize: "clamp(1.75rem, 3.2vw, 2.5rem)",
                        fontWeight: 900,
                        color: "#ffffff",
                        margin: "0 0 0.7rem",
                      }}
                    >
                      {block.heading}
                    </h2>
                  )}
                  {block.subheading && (
                    <p style={{ color: "rgba(255,255,255,0.65)", fontSize: "1rem", margin: 0 }}>
                      {block.subheading}
                    </p>
                  )}
                </div>
              )}

              {block.images.length > 0 ? (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${minW}), 1fr))`,
                    gap: "1.25rem",
                  }}
                >
                  {block.images.map((img, iIdx) => (
                    <div
                      key={iIdx}
                      onClick={() => setLightboxImage(img)}
                      style={{
                        borderRadius: "1rem",
                        overflow: "hidden",
                        border: "1px solid rgba(255,255,255,0.09)",
                        background: "#121216",
                        cursor: "pointer",
                        transition: "transform 0.2s ease, border-color 0.2s ease",
                      }}
                    >
                      <div style={{ aspectRatio: "4 / 3", overflow: "hidden" }}>
                        <img
                          src={img.url}
                          alt={img.caption || `Gallery photo ${iIdx + 1}`}
                          style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                        />
                      </div>
                      {img.caption && (
                        <p
                          style={{
                            padding: "0.75rem 1rem",
                            margin: 0,
                            fontSize: "0.84rem",
                            color: "rgba(255,255,255,0.72)",
                          }}
                        >
                          {img.caption}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ textAlign: "center", color: "rgba(255,255,255,0.45)", fontSize: "0.9rem" }}>
                  No photos added to this gallery yet.
                </p>
              )}
            </div>
          </section>
        );
      }

      case "faq": {
        const activeFaq = openFaqMap[block.id] ?? 0;
        return (
          <section
            key={block.id}
            style={{
              padding: "4.5rem 1.5rem",
              borderBottom: "1px solid rgba(255,255,255,0.05)",
            }}
          >
            <div style={{ maxWidth: "840px", margin: "0 auto" }}>
              {(block.heading || block.subheading) && (
                <div style={{ textAlign: "center", marginBottom: "2.5rem" }}>
                  {block.heading && (
                    <h2
                      style={{
                        fontFamily: "var(--font-heading)",
                        fontSize: "clamp(1.75rem, 3.2vw, 2.4rem)",
                        fontWeight: 900,
                        color: "#ffffff",
                        margin: "0 0 0.7rem",
                      }}
                    >
                      {block.heading}
                    </h2>
                  )}
                  {block.subheading && (
                    <p style={{ color: "rgba(255,255,255,0.65)", fontSize: "1rem", margin: 0 }}>
                      {block.subheading}
                    </p>
                  )}
                </div>
              )}

              <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
                {block.items.map((item, qIdx) => {
                  const isOpen = activeFaq === qIdx;
                  return (
                    <div
                      key={qIdx}
                      style={{
                        borderRadius: "0.95rem",
                        background: isOpen ? "rgba(var(--accent-rgb), 0.07)" : "rgba(255,255,255,0.03)",
                        border: isOpen
                          ? "1px solid rgba(var(--accent-rgb), 0.35)"
                          : "1px solid rgba(255,255,255,0.08)",
                        overflow: "hidden",
                        transition: "all 0.2s ease",
                      }}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setOpenFaqMap((prev) => ({
                            ...prev,
                            [block.id]: isOpen ? null : qIdx,
                          }))
                        }
                        style={{
                          width: "100%",
                          padding: "1.2rem 1.4rem",
                          background: "transparent",
                          border: "none",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: "1rem",
                          textAlign: "left",
                          color: "#ffffff",
                          fontFamily: "var(--font-heading)",
                          fontWeight: 700,
                          fontSize: "1.02rem",
                          cursor: "pointer",
                        }}
                      >
                        <span>{item.question}</span>
                        <ChevronDown
                          size={18}
                          style={{
                            color: "var(--accent-color)",
                            flexShrink: 0,
                            transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
                            transition: "transform 0.2s ease",
                          }}
                        />
                      </button>
                      {isOpen && (
                        <div
                          style={{
                            padding: "0 1.4rem 1.25rem",
                            color: "rgba(255,255,255,0.74)",
                            fontSize: "0.96rem",
                            lineHeight: 1.7,
                            whiteSpace: "pre-line",
                          }}
                        >
                          {item.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        );
      }

      case "cta": {
        return (
          <section key={block.id} style={{ padding: "4.5rem 1.5rem" }}>
            <div
              style={{
                maxWidth: "1040px",
                margin: "0 auto",
                borderRadius: "1.5rem",
                padding: "clamp(2.25rem, 5vw, 4rem)",
                background:
                  "linear-gradient(135deg, rgba(var(--accent-rgb), 0.16) 0%, rgba(18,18,22,0.95) 60%, rgba(var(--accent-rgb), 0.08) 100%)",
                border: "1px solid rgba(var(--accent-rgb), 0.35)",
                textAlign: "center",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "1.1rem",
              }}
            >
              {block.badge && (
                <span
                  style={{
                    fontSize: "0.72rem",
                    fontWeight: 800,
                    letterSpacing: "0.14em",
                    textTransform: "uppercase",
                    color: "var(--accent-color)",
                  }}
                >
                  {block.badge}
                </span>
              )}
              <h2
                style={{
                  fontFamily: "var(--font-heading)",
                  fontSize: "clamp(1.75rem, 3.5vw, 2.75rem)",
                  fontWeight: 900,
                  color: "#ffffff",
                  margin: 0,
                  maxWidth: "740px",
                }}
              >
                {block.heading}
              </h2>
              {block.subheading && (
                <p
                  style={{
                    color: "rgba(255,255,255,0.72)",
                    fontSize: "1.05rem",
                    lineHeight: 1.65,
                    maxWidth: "600px",
                    margin: 0,
                  }}
                >
                  {block.subheading}
                </p>
              )}
              <div style={{ marginTop: "0.5rem" }}>
                {renderActionButton(block.buttonLabel || "Request a Quote", block.buttonHref, "primary")}
              </div>
            </div>
          </section>
        );
      }
    }
  };

  return (
    <main style={{ minHeight: "100vh", background: "#0A0A0B", color: "#ffffff" }}>
      <Navbar
        onOpenQuote={handleOpenQuote}
        onOpenAbout={handleOpenAbout}
        onOpenContact={handleOpenContact}
      />

      {isPreview && (
        <div
          style={{
            position: "fixed",
            bottom: "1.25rem",
            right: "1.25rem",
            zIndex: 90,
            background: "#121216",
            border: "1px solid var(--accent-color)",
            borderRadius: "9999px",
            padding: "0.55rem 1.1rem",
            display: "flex",
            alignItems: "center",
            gap: "0.55rem",
            boxShadow: "0 10px 30px rgba(0,0,0,0.6)",
            fontSize: "0.78rem",
            fontWeight: 700,
            color: "var(--accent-color)",
          }}
        >
          <Eye size={15} />
          Draft Preview — Not visible to public visitors
        </div>
      )}

      {!hasLeadingHero && (
        <section
          style={{
            padding: "8.5rem 1.5rem 3rem",
            textAlign: "center",
            borderBottom: "1px solid rgba(255,255,255,0.06)",
            background:
              "radial-gradient(circle at 50% 0%, rgba(var(--accent-rgb), 0.14) 0%, rgba(10,10,12,0.98) 65%)",
          }}
        >
          <div style={{ maxWidth: "960px", margin: "0 auto" }}>
            <h1
              style={{
                fontFamily: "var(--font-heading)",
                fontSize: "clamp(2rem, 4.5vw, 3.25rem)",
                fontWeight: 900,
                color: "#ffffff",
                margin: "0 0 0.75rem",
              }}
            >
              {page.title}
            </h1>
            {page.metaDescription && (
              <p style={{ color: "rgba(255,255,255,0.68)", fontSize: "1.05rem", margin: 0 }}>
                {page.metaDescription}
              </p>
            )}
          </div>
        </section>
      )}

      {page.blocks.length === 0 ? (
        <section style={{ padding: "5rem 1.5rem", textAlign: "center" }}>
          <p style={{ color: "rgba(255,255,255,0.5)", fontSize: "1rem" }}>
            This page doesn&apos;t have any content blocks yet. Add sections from the Admin Page Builder.
          </p>
        </section>
      ) : (
        page.blocks.map((block, idx) => renderBlock(block, idx))
      )}

      <Footer
        onOpenQuote={handleOpenQuote}
        onOpenAbout={handleOpenAbout}
        onOpenContact={handleOpenContact}
      />

      <QuoteBuilder isOpen={quoteOpen} onClose={() => setQuoteOpen(false)} />

      <AboutContactModal
        isOpen={aboutContactOpen}
        onClose={() => setAboutContactOpen(false)}
        defaultTab={aboutContactTab}
      />

      <MobileBottomNav
        onOpenQuote={handleOpenQuote}
        onOpenAbout={handleOpenAbout}
        onOpenContact={handleOpenContact}
        plannerEnabled={false}
      />

      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(0,0,0,0.88)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "2rem",
            backdropFilter: "blur(8px)",
          }}
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            aria-label="Close image"
            style={{
              position: "absolute",
              top: "1.5rem",
              right: "1.5rem",
              width: "42px",
              height: "42px",
              borderRadius: "50%",
              background: "rgba(255,255,255,0.1)",
              border: "1px solid rgba(255,255,255,0.2)",
              color: "#ffffff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
          >
            <X size={20} />
          </button>
          <img
            src={lightboxImage.url}
            alt={lightboxImage.caption || "Preview"}
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: "92vw",
              maxHeight: "80vh",
              borderRadius: "0.85rem",
              objectFit: "contain",
              border: "1px solid rgba(255,255,255,0.15)",
            }}
          />
          {lightboxImage.caption && (
            <p style={{ color: "rgba(255,255,255,0.85)", marginTop: "1rem", fontSize: "0.95rem" }}>
              {lightboxImage.caption}
            </p>
          )}
        </div>
      )}
    </main>
  );
}
