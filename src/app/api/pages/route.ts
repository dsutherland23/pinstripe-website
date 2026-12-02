export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { getCustomPages, getCustomPageBySlug } from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    const slug = req.nextUrl.searchParams.get("slug");
    if (slug) {
      const page = await getCustomPageBySlug(slug);
      if (!page || page.status !== "published") {
        return NextResponse.json({ success: false, error: "Page not found" }, { status: 404 });
      }
      return NextResponse.json(
        { success: true, page },
        { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
      );
    }

    const pages = await getCustomPages(true);
    // Return lightweight list for nav/footer consumers
    const summary = pages.map((p) => ({
      id: p.id,
      slug: p.slug,
      title: p.title,
      navLabel: p.navLabel || p.title,
      showInNav: p.showInNav,
      showInFooter: p.showInFooter,
      navOrder: p.navOrder,
    }));

    return NextResponse.json(
      { success: true, pages: summary },
      { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
    );
  } catch (err) {
    console.error("Public Pages API error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
