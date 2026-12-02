import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getCustomPageBySlug } from "@/lib/db";
import CustomPageRenderer from "@/components/CustomPageRenderer";

export const dynamic = "force-dynamic";
export const revalidate = 0;

interface CustomPageRouteProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ preview?: string }>;
}

export async function generateMetadata({ params }: CustomPageRouteProps): Promise<Metadata> {
  const { slug } = await params;
  const page = await getCustomPageBySlug(slug);
  if (!page || page.status !== "published") {
    return {};
  }

  return {
    title: `${page.title} | Pinstripes Party & Event Rentals`,
    description:
      page.metaDescription ||
      `${page.title} — Pinstripes Party & Event Rentals in Hampton Roads, Virginia.`,
    alternates: {
      canonical: `/${page.slug}`,
    },
  };
}

export default async function CustomDynamicPage({ params, searchParams }: CustomPageRouteProps) {
  const { slug } = await params;
  const resolvedSearch = await searchParams;
  const page = await getCustomPageBySlug(slug);

  if (!page) {
    notFound();
  }

  const isPreview = resolvedSearch?.preview === "1";
  if (page.status !== "published" && !isPreview) {
    notFound();
  }

  return <CustomPageRenderer page={page} isPreview={page.status !== "published" && isPreview} />;
}
