export type PageBlockType =
  | "hero"
  | "text_image"
  | "rich_text"
  | "gallery"
  | "faq"
  | "feature_cards"
  | "cta";

export interface HeroBlock {
  id: string;
  type: "hero";
  badge?: string;
  headline: string;
  subheading?: string;
  backgroundImage?: string;
  ctaLabel?: string;
  ctaHref?: string; // supports URL or "#quote" to open Quote Builder
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  alignment?: "center" | "left";
}

export interface TextImageBlock {
  id: string;
  type: "text_image";
  eyebrow?: string;
  heading: string;
  body: string;
  image?: string;
  imageAlt?: string;
  imagePosition: "left" | "right";
  ctaLabel?: string;
  ctaHref?: string;
}

export interface RichTextBlock {
  id: string;
  type: "rich_text";
  heading?: string;
  body: string; // Supports paragraphs separated by blank lines and "- " bullet lines
  alignment?: "left" | "center";
}

export interface GalleryBlockItem {
  url: string;
  caption?: string;
}

export interface GalleryBlock {
  id: string;
  type: "gallery";
  heading?: string;
  subheading?: string;
  columns?: 2 | 3 | 4;
  images: GalleryBlockItem[];
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface FaqBlock {
  id: string;
  type: "faq";
  heading?: string;
  subheading?: string;
  items: FaqItem[];
}

export interface FeatureCardItem {
  icon?: string; // "sparkles" | "shield" | "truck" | "star" | "clock" | "heart" | "award" | "check"
  title: string;
  description: string;
}

export interface FeatureCardsBlock {
  id: string;
  type: "feature_cards";
  heading?: string;
  subheading?: string;
  columns?: 2 | 3;
  cards: FeatureCardItem[];
}

export interface CtaBlock {
  id: string;
  type: "cta";
  badge?: string;
  heading: string;
  subheading?: string;
  buttonLabel: string;
  buttonHref: string; // e.g., "#quote", "/inventory", "/specials", or any URL
}

export type PageBlock =
  | HeroBlock
  | TextImageBlock
  | RichTextBlock
  | GalleryBlock
  | FaqBlock
  | FeatureCardsBlock
  | CtaBlock;

export interface CustomPage {
  id: string;
  slug: string;
  title: string;
  metaDescription?: string;
  status: "draft" | "published";
  showInNav: boolean;
  showInFooter: boolean;
  navLabel?: string;
  navOrder: number;
  blocks: PageBlock[];
  createdAt: string;
  updatedAt: string;
}

export const RESERVED_SLUGS = new Set([
  "",
  "admin",
  "api",
  "inventory",
  "locations",
  "portal",
  "specials",
  "demo",
  "privacy-policy",
  "terms-and-conditions",
  "rental-agreement",
  "sitemap.xml",
  "robots.txt",
  "favicon.ico",
  "icon.png",
  "apple-icon.png",
  "_next",
  "images",
  "uploads",
]);

export function slugifyPage(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function createDefaultBlock(type: PageBlockType): PageBlock {
  const id = `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  switch (type) {
    case "hero":
      return {
        id,
        type: "hero",
        badge: "Pinstripes Events",
        headline: "Elevate Your Next Celebration",
        subheading:
          "Luxury event rentals, white-glove delivery, and seamless setup across Hampton Roads.",
        backgroundImage: "",
        ctaLabel: "Request a Quote",
        ctaHref: "#quote",
        secondaryCtaLabel: "Browse Rentals",
        secondaryCtaHref: "/inventory",
        alignment: "center",
      };
    case "text_image":
      return {
        id,
        type: "text_image",
        eyebrow: "Our Difference",
        heading: "Crafted for Unforgettable Moments",
        body: "Share details about your event services, venues, packages, or story here.\n\nYou can add multiple paragraphs separated by a blank line to keep your page clean and easy to read.",
        image: "",
        imageAlt: "",
        imagePosition: "right",
        ctaLabel: "",
        ctaHref: "",
      };
    case "rich_text":
      return {
        id,
        type: "rich_text",
        heading: "Section Title",
        body: "Write your detailed content here.\n\n- Highlight key details with bullet points\n- Easy to read on desktop and mobile\n- Styled automatically to match your brand",
        alignment: "left",
      };
    case "gallery":
      return {
        id,
        type: "gallery",
        heading: "Event Showcase",
        subheading: "A look at recent setups and celebrations.",
        columns: 3,
        images: [],
      };
    case "faq":
      return {
        id,
        type: "faq",
        heading: "Frequently Asked Questions",
        subheading: "Everything you need to know before booking.",
        items: [
          {
            question: "How far in advance should we reserve?",
            answer:
              "We recommend reserving at least 2–4 weeks in advance, especially for peak spring and summer weekends.",
          },
          {
            question: "Do you handle delivery and setup?",
            answer:
              "Yes! Our team handles on-time delivery, full setup, and breakdown across Hampton Roads.",
          },
        ],
      };
    case "feature_cards":
      return {
        id,
        type: "feature_cards",
        heading: "Why Choose Pinstripes",
        subheading: "White-glove service from start to finish.",
        columns: 3,
        cards: [
          {
            icon: "sparkles",
            title: "Commercial-Grade Quality",
            description: "Meticulously sanitized, event-ready equipment for every occasion.",
          },
          {
            icon: "truck",
            title: "Reliable Delivery",
            description: "Punctual arrival, full setup, and hassle-free pickup.",
          },
          {
            icon: "shield",
            title: "Licensed & Insured",
            description: "Peace of mind for private homes, venues, and corporate events.",
          },
        ],
      };
    case "cta":
      return {
        id,
        type: "cta",
        badge: "Ready to Plan?",
        heading: "Let’s Make Your Event Effortless",
        subheading: "Tell us your date and guest count for a tailored quote.",
        buttonLabel: "Start Your Quote",
        buttonHref: "#quote",
      };
  }
}
