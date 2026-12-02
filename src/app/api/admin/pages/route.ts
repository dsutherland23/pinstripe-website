export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import {
  getCustomPages,
  getCustomPageBySlug,
  getCustomPageById,
  createCustomPage,
  updateCustomPage,
  deleteCustomPage,
} from "@/lib/db";
import { RESERVED_SLUGS, slugifyPage, type CustomPage } from "@/types/pages";
import { isAdminAuthorized } from "@/lib/auth-security";

export async function GET(req: NextRequest) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const pages = await getCustomPages(false);
    return NextResponse.json(
      { success: true, pages },
      { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
    );
  } catch (err) {
    console.error("Admin Pages GET error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { action, page } = body;

    if (action === "create" && page) {
      const title = String(page.title || "").trim();
      if (!title) {
        return NextResponse.json({ error: "Page title is required." }, { status: 400 });
      }

      const slug = slugifyPage(page.slug || title);
      if (!slug) {
        return NextResponse.json({ error: "A valid URL slug is required." }, { status: 400 });
      }
      if (RESERVED_SLUGS.has(slug)) {
        return NextResponse.json(
          { error: `The URL "/${slug}" is reserved by the system. Please choose a different slug.` },
          { status: 400 }
        );
      }

      const existing = await getCustomPageBySlug(slug);
      if (existing) {
        return NextResponse.json(
          { error: `A page with URL "/${slug}" already exists.` },
          { status: 409 }
        );
      }

      const allPages = await getCustomPages(false);
      const nextOrder = allPages.reduce((max, p) => Math.max(max, p.navOrder || 0), 0) + 1;
      const now = new Date().toISOString();

      const newPage: CustomPage = {
        id: `page-${Date.now()}`,
        slug,
        title,
        metaDescription: String(page.metaDescription || "").trim(),
        status: page.status === "published" ? "published" : "draft",
        showInNav: Boolean(page.showInNav),
        showInFooter: Boolean(page.showInFooter),
        navLabel: String(page.navLabel || "").trim(),
        navOrder: typeof page.navOrder === "number" ? page.navOrder : nextOrder,
        blocks: Array.isArray(page.blocks) ? page.blocks : [],
        createdAt: now,
        updatedAt: now,
      };

      await createCustomPage(newPage);
      return NextResponse.json({ success: true, page: newPage });
    }

    if (action === "update" && page?.id) {
      const current = await getCustomPageById(page.id);
      if (!current) {
        return NextResponse.json({ error: "Page not found." }, { status: 404 });
      }

      const updates: Partial<CustomPage> = {};

      if (page.title !== undefined) {
        const t = String(page.title).trim();
        if (!t) return NextResponse.json({ error: "Page title cannot be empty." }, { status: 400 });
        updates.title = t;
      }

      if (page.slug !== undefined) {
        const slug = slugifyPage(page.slug);
        if (!slug) {
          return NextResponse.json({ error: "A valid URL slug is required." }, { status: 400 });
        }
        if (RESERVED_SLUGS.has(slug)) {
          return NextResponse.json(
            { error: `The URL "/${slug}" is reserved by the system.` },
            { status: 400 }
          );
        }
        if (slug !== current.slug) {
          const conflict = await getCustomPageBySlug(slug);
          if (conflict && conflict.id !== current.id) {
            return NextResponse.json(
              { error: `A page with URL "/${slug}" already exists.` },
              { status: 409 }
            );
          }
        }
        updates.slug = slug;
      }

      if (page.metaDescription !== undefined) updates.metaDescription = String(page.metaDescription).trim();
      if (page.status !== undefined) updates.status = page.status === "published" ? "published" : "draft";
      if (page.showInNav !== undefined) updates.showInNav = Boolean(page.showInNav);
      if (page.showInFooter !== undefined) updates.showInFooter = Boolean(page.showInFooter);
      if (page.navLabel !== undefined) updates.navLabel = String(page.navLabel).trim();
      if (page.navOrder !== undefined) updates.navOrder = Number(page.navOrder) || 0;
      if (Array.isArray(page.blocks)) updates.blocks = page.blocks;

      const updated = await updateCustomPage(page.id, updates);
      if (!updated) {
        return NextResponse.json({ error: "Failed to update page." }, { status: 500 });
      }
      return NextResponse.json({ success: true, page: updated });
    }

    if (action === "duplicate" && page?.id) {
      const source = await getCustomPageById(page.id);
      if (!source) {
        return NextResponse.json({ error: "Source page not found." }, { status: 404 });
      }
      const allPages = await getCustomPages(false);
      let candidateSlug = `${source.slug}-copy`;
      let counter = 2;
      while (allPages.some((p) => p.slug === candidateSlug) || RESERVED_SLUGS.has(candidateSlug)) {
        candidateSlug = `${source.slug}-copy-${counter++}`;
      }
      const now = new Date().toISOString();
      const copy: CustomPage = {
        ...source,
        id: `page-${Date.now()}`,
        slug: candidateSlug,
        title: `${source.title} (Copy)`,
        status: "draft",
        showInNav: false,
        showInFooter: false,
        navOrder: allPages.reduce((max, p) => Math.max(max, p.navOrder || 0), 0) + 1,
        createdAt: now,
        updatedAt: now,
      };
      await createCustomPage(copy);
      return NextResponse.json({ success: true, page: copy });
    }

    if (action === "delete" && page?.id) {
      const deleted = await deleteCustomPage(page.id);
      if (!deleted) {
        return NextResponse.json({ error: "Page not found." }, { status: 404 });
      }
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  } catch (err) {
    console.error("Admin Pages API error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
