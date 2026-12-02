"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { getItemFallbackImage } from "@/lib/image-utils";
import {
  Lock, Database, Calendar, Plus, RefreshCw, Edit, Check, AlertTriangle,
  Eye, Trash2, Upload, Settings, Tag, Globe, ChevronDown, ChevronRight,
  X, Save, Star, Package, LayoutGrid, Palette, FileText, BarChart3,
  Phone, Mail, MapPin, Link2, Share2, Menu, Search, Filter,
  ArrowUp, ArrowDown, ToggleLeft, ToggleRight, Image as ImageIcon,
  CheckCircle, XCircle, Clock, Zap, Download, Copy, Camera, Truck, LayoutTemplate,
} from "lucide-react";
import DeliveryPricingEngineAdmin from "@/components/admin/DeliveryPricingEngineAdmin";
import AdminHelpGuide from "@/components/admin/AdminHelpGuide";
import PageBuilderAdmin from "@/components/admin/PageBuilderAdmin";
import { COLOR_PRESETS, generateAccentVariables, applyAccentTheme } from "@/lib/theme";

// ── Types ──────────────────────────────────────────────────────────────────
interface RentalItem {
  id: string; title: string; category: string; description: string;
  price: number; depositAmount: number; availability: boolean;
  dimensions: string; capacity: string; image: string;
  rating?: number; reviews?: number; stock?: number;
}

interface Booking {
  id: string;
  customer: { name: string; email: string; phone: string };
  event: { type: string; date: string; location: string; guestCount: number };
  delivery: {
    address: string;
    city: string;
    zipCode: string;
    method?: "delivery" | "pickup";
    fee?: number;
  };
  items: Record<string, number>;
  itemCount: number; estimatedTotal: number; paymentMethod: string;
  status?: "pending" | "confirmed" | "preparing" | "delivered" | "cancelled";
  notes?: string; submittedAt: string;
  amountPaid?: number;
  paymentStatus?: "unpaid" | "deposit_paid" | "fully_paid";
  payments?: Array<{ id: string; amount: number; method: string; timestamp: string }>;
  hasUnreadMessages?: boolean;
  discount?: number;
}

interface Category {
  id: string; name: string; icon: string; featured: boolean; order: number;
}

interface SiteContent {
  hero: { badge: string; headline: string; subheadline: string; trustPillars: Array<{ value: string; label: string }> };
  stats: Array<{ value: string; label: string; suffix?: string }>;
  footer: { phone: string; email: string; address: string; instagramUrl: string; facebookUrl: string };
  navbar: { rainCheckText: string; dispatchHours: string; serviceArea: string };
  about?: { title: string; paragraph1: string; paragraph2: string };
}

// ── Icon options for categories ────────────────────────────────────────────
const ICON_OPTIONS = [
  { key: "castle", label: "Castle" }, { key: "water", label: "Water" },
  { key: "tent", label: "Tent" }, { key: "table", label: "Table" },
  { key: "chair", label: "Chair" }, { key: "popcorn", label: "Popcorn" },
  { key: "candy", label: "Candy" }, { key: "camera", label: "Camera" },
  { key: "ice", label: "Ice" }, { key: "bolt", label: "Bolt" },
  { key: "speaker", label: "Speaker" }, { key: "heart", label: "Heart" },
  { key: "star", label: "Star" }, { key: "music", label: "Music" },
  { key: "gift", label: "Gift" }, { key: "zap", label: "Zap" },
];

// ── Shared UI components ───────────────────────────────────────────────────
const inputStyle: React.CSSProperties = {
  width: "100%", padding: "0.625rem 0.875rem", borderRadius: "0.625rem",
  background: "#1a1a1a", border: "1px solid rgba(255,255,255,0.1)",
  color: "#ffffff", fontSize: "0.875rem", outline: "none",
  transition: "border-color 0.2s",
};

const labelStyle: React.CSSProperties = {
  display: "block", fontSize: "0.68rem", fontWeight: 700,
  textTransform: "uppercase", letterSpacing: "0.1em",
  color: "var(--accent-color, #D4AF37)", marginBottom: "0.4rem",
};

const cardStyle: React.CSSProperties = {
  background: "#111111", border: "1px solid rgba(255,255,255,0.06)",
  borderRadius: "1rem", padding: "1.5rem",
};

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      style={{
        position: "relative", width: "48px", height: "26px",
        borderRadius: "13px", border: "none", cursor: "pointer",
        background: checked ? "var(--accent-color, #D4AF37)" : "rgba(255,255,255,0.12)",
        transition: "background 0.2s", flexShrink: 0,
      }}
    >
      <span style={{
        position: "absolute", top: "3px",
        left: checked ? "25px" : "3px",
        width: "20px", height: "20px", borderRadius: "50%",
        background: "#ffffff", transition: "left 0.2s",
      }} />
    </button>
  );
}

function Badge({ label, color = "gold" }: { label: string; color?: "gold" | "green" | "red" | "blue" | "purple" | "gray" }) {
  const colors: Record<string, { bg: string; text: string }> = {
    gold:   { bg: "rgba(var(--accent-rgb),0.15)",  text: "var(--accent-color)" },
    green:  { bg: "rgba(16,185,129,0.15)",  text: "#10b981" },
    red:    { bg: "rgba(239,68,68,0.15)",   text: "#ef4444" },
    blue:   { bg: "rgba(59,130,246,0.15)",  text: "#60a5fa" },
    purple: { bg: "rgba(139,92,246,0.15)",  text: "#a78bfa" },
    gray:   { bg: "rgba(255,255,255,0.08)", text: "rgba(255,255,255,0.5)" },
  };
  return (
    <span style={{
      padding: "0.2rem 0.65rem", borderRadius: "9999px",
      fontSize: "0.65rem", fontWeight: 700, letterSpacing: "0.06em",
      textTransform: "uppercase",
      background: colors[color].bg, color: colors[color].text,
    }}>
      {label}
    </span>
  );
}

// ── Main Admin Component ───────────────────────────────────────────────────
interface SpecialItem {
  id: string;
  title: string;
  description: string;
  image?: string;
  originalPrice: number;
  specialPrice: number;
  promoCode?: string;
  itemId?: string;
  endDate?: string;
  badge?: string;
  enabled: boolean;
  featured: boolean;
  order: number;
}

interface PackageAddon {
  id: string;
  label: string;
  price: number;
}

interface PhotoBoothPackage {
  id: string;
  name: string;
  tagline?: string;
  description: string;
  price: number;
  duration: string;
  extraHourPrice: number;
  color: string;
  popular: boolean;
  order: number;
  items: string[];
  addons: PackageAddon[];
}

type TabId = "overview" | "inventory" | "categories" | "packages" | "bookings" | "specials" | "pages" | "content" | "settings" | "delivery" | "help";

function compressImageFile(file: File, maxWidth = 1000, quality = 0.8): Promise<File> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          canvas.toBlob((blob) => {
            if (blob) {
              const compressedFile = new File([blob], file.name, {
                type: "image/jpeg",
                lastModified: Date.now(),
              });
              resolve(compressedFile);
            } else {
              resolve(file);
            }
          }, "image/jpeg", quality);
        } else {
          resolve(file);
        }
      };
      img.onerror = () => resolve(file);
      img.src = e.target?.result as string;
    };
    reader.onerror = () => resolve(file);
    reader.readAsDataURL(file);
  });
}

export default function AdminDashboard() {
  const [passcode, setPasscode]   = useState("");
  const [isAuth, setIsAuth]       = useState(false);
  const [authError, setAuthError] = useState("");
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (mobile) setSidebarOpen(false);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Data
  const [inventory, setInventory]   = useState<RentalItem[]>([]);
  const [bookings, setBookings]     = useState<Booking[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [siteContent, setSiteContent] = useState<SiteContent | null>(null);
  const [settings, setSettings]     = useState({ 
    tentPlannerEnabled: true, 
    maintenanceMode: false, 
    analyticsId: "", 
    payInPersonEnabled: true, 
    galleryEnabled: true, 
    categoriesEnabled: true, 
    featuredRentalsEnabled: true, 
    depositEnabled: true, 
    depositPercentage: 50,
    specialsEnabled: true,
    accentColor: "#D4AF37",
    promoCodes: [] as Array<{ code: string; type: "percent" | "flat"; value: number }>
  });

  // Specials state
  const [specials, setSpecials] = useState<SpecialItem[]>([]);
  const [editingSpecial, setEditingSpecial] = useState<SpecialItem | null>(null);
  const [isCreatingSpecial, setIsCreatingSpecial] = useState(false);
  const [specialDeleteConfirmId, setSpecialDeleteConfirmId] = useState<string | null>(null);
  const [specialForm, setSpecialForm] = useState({
    title: "",
    description: "",
    image: "",
    originalPrice: "0",
    specialPrice: "0",
    promoCode: "",
    itemId: "",
    endDate: "",
    badge: "",
    enabled: true,
    featured: false,
    order: "0",
  });

  // Delivery Override State
  const [overrideDeliveryBooking, setOverrideDeliveryBooking] = useState<Booking | null>(null);
  const [overrideDeliveryFeeVal, setOverrideDeliveryFeeVal] = useState("");
  const [overrideDeliveryReasonVal, setOverrideDeliveryReasonVal] = useState("");
  const [savingDeliveryOverride, setSavingDeliveryOverride] = useState(false);

  async function handleSaveDeliveryOverride(e: React.FormEvent) {
    e.preventDefault();
    if (!overrideDeliveryBooking) return;
    setSavingDeliveryOverride(true);
    try {
      const res = await fetch("/api/admin/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update-delivery-override",
          id: overrideDeliveryBooking.id,
          deliveryFee: parseFloat(overrideDeliveryFeeVal) || 0,
          reason: overrideDeliveryReasonVal || "Manual staff override"
        }),
      });
      const data = await res.json();
      if (data.success) {
        setOverrideDeliveryBooking(null);
        loadAll();
      } else {
        alert(data.error || "Failed to update delivery fee.");
      }
    } catch (err: any) {
      alert(err.message || "Network error updating delivery fee.");
    } finally {
      setSavingDeliveryOverride(false);
    }
  }

  // Packages state
  const [packages, setPackages]           = useState<PhotoBoothPackage[]>([]);
  const [editingPkg, setEditingPkg]       = useState<PhotoBoothPackage | null>(null);
  const [isCreatingPkg, setIsCreatingPkg] = useState(false);
  const [pkgDeleteConfirmId, setPkgDeleteConfirmId] = useState<string | null>(null);
  const [pkgForm, setPkgForm] = useState({
    name: "",
    tagline: "",
    description: "",
    price: "250",
    duration: "4 hrs",
    extraHourPrice: "65",
    color: "var(--accent-color)",
    popular: false,
    order: "1",
    items: [] as string[],
    addons: [] as { id: string; label: string; price: number }[],
  });
  const [newItemText, setNewItemText]     = useState("");
  const [newAddonLabel, setNewAddonLabel] = useState("");
  const [newAddonPrice, setNewAddonPrice] = useState("100");

  // UI state
  const [loading, setLoading]       = useState(false);
  const [errorMsg, setErrorMsg]     = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCat, setFilterCat]   = useState("All");
  const [filterLowStock, setFilterLowStock] = useState(false);

  // Inventory editor
  const [editingItem, setEditingItem]     = useState<RentalItem | null>(null);
  const [isCreating, setIsCreating]       = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [itemForm, setItemForm] = useState({
    title: "", category: "Bounce Houses", price: "0", depositAmount: "0", deliveryFee: "0",
    stock: "5", description: "", dimensions: "", capacity: "",
    availability: true, image: "", rating: "4.8", reviews: "0",
  });

  // Category editor
  const [editingCat, setEditingCat]   = useState<Category | null>(null);
  const [isCreatingCat, setIsCreatingCat] = useState(false);
  const [catDeleteConfirm, setCatDeleteConfirm] = useState<string | null>(null);
  const [catForm, setCatForm] = useState({ name: "", icon: "castle", featured: false });

  // Booking
  const [bookingDeleteConfirm, setBookingDeleteConfirm] = useState<string | null>(null);
  const [isCreatingBooking, setIsCreatingBooking] = useState(false);
  const [bookingForm, setBookingForm] = useState({
    itemId: "",
    quantity: "1",
    date: "",
    customerName: "Offline Block",
    customerEmail: "admin@pinstripe.com",
    customerPhone: "(757) 200-2600",
    eventType: "Offline Block",
    eventLocation: "Warehouse / Storage",
    notes: "Manual offline block/booking created from admin panel.",
    discount: "0",
  });

  // Payment modal state
  const [paymentRecordingBookingId, setPaymentRecordingBookingId] = useState<string | null>(null);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [paymentReferenceId, setPaymentReferenceId] = useState("");

  useEffect(() => {
    if (paymentRecordingBookingId) {
      const b = bookings.find(x => x.id === paymentRecordingBookingId);
      if (b) {
        const remaining = Math.max(0, b.estimatedTotal - (b.amountPaid || 0));
        setPaymentAmount(remaining.toFixed(2));
      }
    } else {
      setPaymentAmount("");
      setPaymentReferenceId("");
    }
  }, [paymentRecordingBookingId, bookings]);

  // Chat state
  const [activeChatBookingId, setActiveChatBookingId] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatMediaUrl, setChatMediaUrl] = useState("");
  const [uploadingMedia, setUploadingMedia] = useState(false);

  useEffect(() => {
    if (!activeChatBookingId) return;
    
    const fetchChat = async () => {
      try {
        const res = await fetch(`/api/chat?bookingId=${activeChatBookingId}&passcode=${encodeURIComponent(getCode())}`);
        const data = await res.json();
        if (res.ok && data.success) {
          setChatMessages(data.messages || []);
        }
      } catch (err) {
        console.error("Error fetching chat:", err);
      }
    };

    fetchChat(); // Instant load
    const interval = setInterval(fetchChat, 3000);
    return () => clearInterval(interval);
  }, [activeChatBookingId]);

  // Instantly mark a booking as read locally when chat is opened
  useEffect(() => {
    if (activeChatBookingId) {
      setBookings(prev => prev.map(b => b.id === activeChatBookingId ? { ...b, hasUnreadMessages: false } : b));
    }
  }, [activeChatBookingId]);

  // Settings
  const [savingSettings, setSavingSettings] = useState(false);
  const [savingAccentColor, setSavingAccentColor] = useState(false);
  const [pagesCount, setPagesCount] = useState(0);

  // Content
  const [savingSection, setSavingSection] = useState<string | null>(null);
  const [contentForm, setContentForm] = useState<SiteContent | null>(null);

  // ── Auth ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    const saved = sessionStorage.getItem("admin_passcode");
    if (saved) verifyPasscode(saved, true);
  }, []);

  const verifyPasscode = async (code: string, auto = false) => {
    setLoading(true); setAuthError("");
    try {
      const res = await fetch(`/api/admin/inventory?t=${Date.now()}`, {
        headers: { "x-admin-passcode": code },
      });
      if (res.ok) {
        setIsAuth(true);
        sessionStorage.setItem("admin_passcode", code);
        loadAll(code);
      } else if (!auto) {
        setAuthError("Invalid admin passcode. Please try again.");
      }
    } catch { if (!auto) setAuthError("Network error."); }
    finally { setLoading(false); }
  };

  const handleLogout = () => {
    sessionStorage.removeItem("admin_passcode");
    setIsAuth(false); setPasscode("");
  };

  const getCode = () => passcode || sessionStorage.getItem("admin_passcode") || "";

  // ── Data loading ──────────────────────────────────────────────────────────
  const loadAll = async (code?: string) => {
    const c = code || getCode();
    setLoading(true); setErrorMsg("");
    try {
      const [invRes, bkRes, catRes, pkgRes, contentRes, settingsRes, specialsRes] = await Promise.all([
        fetch(`/api/admin/inventory?t=${Date.now()}`, { headers: { "x-admin-passcode": c } }),
        fetch(`/api/admin/bookings?t=${Date.now()}`,  { headers: { "x-admin-passcode": c } }),
        fetch(`/api/admin/categories?t=${Date.now()}`,{ headers: { "x-admin-passcode": c } }),
        fetch(`/api/admin/packages?t=${Date.now()}`,  { headers: { "x-admin-passcode": c } }),
        fetch(`/api/admin/content?t=${Date.now()}`,   { headers: { "x-admin-passcode": c } }),
        fetch(`/api/admin/settings?t=${Date.now()}`,  { headers: { "x-admin-passcode": c } }),
        fetch(`/api/admin/specials?t=${Date.now()}`,  { headers: { "x-admin-passcode": c } }),
      ]);
      if (invRes.ok)  { const d = await invRes.json();     setInventory(d.items || []); }
      if (bkRes.ok)   { const d = await bkRes.json();      setBookings(d.bookings || []); }
      if (catRes.ok)  { const d = await catRes.json();     setCategories(d.categories || []); }
      if (pkgRes.ok)  { const d = await pkgRes.json();      setPackages(d.packages || []); }
      if (contentRes.ok) { const d = await contentRes.json(); setSiteContent(d.content); setContentForm(d.content); }
      if (settingsRes.ok){ const d = await settingsRes.json(); setSettings({ tentPlannerEnabled: d.tentPlannerEnabled, maintenanceMode: d.maintenanceMode ?? false, analyticsId: d.analyticsId ?? "", payInPersonEnabled: d.payInPersonEnabled ?? true, galleryEnabled: d.galleryEnabled ?? true, categoriesEnabled: d.categoriesEnabled ?? true, featuredRentalsEnabled: d.featuredRentalsEnabled ?? true, depositEnabled: d.depositEnabled ?? true, depositPercentage: d.depositPercentage ?? 50, promoCodes: d.promoCodes ?? [], specialsEnabled: d.specialsEnabled ?? true, accentColor: d.accentColor || "#D4AF37" }); }
      if (specialsRes.ok) { const d = await specialsRes.json(); setSpecials(d.items || []); }
    } catch { setErrorMsg("Network error loading data."); }
    finally { setLoading(false); }
  };

  const notify = (msg: string, type: "success" | "error" = "success") => {
    if (type === "success") { setSuccessMsg(msg); setTimeout(() => setSuccessMsg(""), 4000); }
    else { setErrorMsg(msg); setTimeout(() => setErrorMsg(""), 6000); }
  };

  // ── Inventory CRUD ────────────────────────────────────────────────────────
  const startEdit = (item: RentalItem) => {
    setEditingItem(item); setIsCreating(false);
    setItemForm({
      title: item.title, category: item.category,
      price: String(item.price), depositAmount: String(item.depositAmount),
      deliveryFee: String((item as any).deliveryFee ?? 0),
      stock: String(item.stock ?? 5), description: item.description,
      dimensions: item.dimensions, capacity: item.capacity,
      availability: item.availability, image: item.image || "",
      rating: String(item.rating ?? 4.8), reviews: String(item.reviews ?? 0),
    });
  };

  const startCreate = () => {
    setEditingItem(null); setIsCreating(true);
    setItemForm({ title: "", category: categories[0]?.name || "Bounce Houses", price: "100", depositAmount: "30", deliveryFee: "20", stock: "5", description: "", dimensions: "10ft × 10ft", capacity: "Standard", availability: true, image: "", rating: "4.8", reviews: "0" });
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true);
    try {
      const res = await fetch("/api/admin/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-passcode": getCode() },
        body: JSON.stringify({
          action: isCreating ? "create" : "update",
          item: { id: editingItem?.id, ...itemForm, price: parseFloat(itemForm.price), depositAmount: parseFloat(itemForm.depositAmount), deliveryFee: parseFloat(itemForm.deliveryFee), stock: parseInt(itemForm.stock), rating: parseFloat(itemForm.rating), reviews: parseInt(itemForm.reviews) },
        }),
      });
      const d = await res.json();
      if (d.success) {
        notify(isCreating ? "Rental item created!" : "Rental item updated!");
        setEditingItem(null); setIsCreating(false);
        loadAll();
      } else notify(d.error || "Failed to save.", "error");
    } catch { notify("Network error.", "error"); }
    finally { setLoading(false); }
  };

  const handleDeleteItem = async (id: string) => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-passcode": getCode() },
        body: JSON.stringify({ action: "delete", item: { id } }),
      });
      const d = await res.json();
      if (d.success) { notify("Item deleted."); loadAll(); }
      else notify(d.error || "Failed to delete.", "error");
    } catch { notify("Network error.", "error"); }
    finally { setLoading(false); setDeleteConfirmId(null); }
  };

  // ── Specials CRUD ─────────────────────────────────────────────────────────
  const startEditSpecial = (spec: SpecialItem) => {
    setEditingSpecial(spec); setIsCreatingSpecial(false);
    setSpecialForm({
      title: spec.title,
      description: spec.description,
      image: spec.image || "",
      originalPrice: String(spec.originalPrice),
      specialPrice: String(spec.specialPrice),
      promoCode: spec.promoCode || "",
      itemId: spec.itemId || "",
      endDate: spec.endDate || "",
      badge: spec.badge || "",
      enabled: spec.enabled,
      featured: spec.featured,
      order: String(spec.order),
    });
  };

  const startCreateSpecial = () => {
    setEditingSpecial(null); setIsCreatingSpecial(true);
    setSpecialForm({
      title: "",
      description: "",
      image: "",
      originalPrice: "100",
      specialPrice: "80",
      promoCode: "",
      itemId: "",
      endDate: "",
      badge: "",
      enabled: true,
      featured: false,
      order: String(specials.length + 1),
    });
  };

  const handleSaveSpecial = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true);
    try {
      const res = await fetch("/api/admin/specials", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-passcode": getCode() },
        body: JSON.stringify({
          action: isCreatingSpecial ? "create" : "update",
          item: {
            id: editingSpecial?.id,
            ...specialForm,
            originalPrice: parseFloat(specialForm.originalPrice) || 0,
            specialPrice: parseFloat(specialForm.specialPrice) || 0,
            order: parseInt(specialForm.order, 10) || 0,
          },
        }),
      });
      const d = await res.json();
      if (d.success) {
        notify(isCreatingSpecial ? "Special deal created!" : "Special deal updated!");
        setEditingSpecial(null); setIsCreatingSpecial(false);
        loadAll();
      } else notify(d.error || "Failed to save special.", "error");
    } catch { notify("Network error.", "error"); }
    finally { setLoading(false); }
  };

  const handleDuplicateSpecial = async (id: string) => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/specials", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-passcode": getCode() },
        body: JSON.stringify({ action: "duplicate", item: { id } }),
      });
      const d = await res.json();
      if (d.success) { notify("Special deal duplicated!"); loadAll(); }
      else notify(d.error || "Failed to duplicate.", "error");
    } catch { notify("Network error.", "error"); }
    finally { setLoading(false); }
  };

  const handleDeleteSpecial = async (id: string) => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/specials", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-passcode": getCode() },
        body: JSON.stringify({ action: "delete", item: { id } }),
      });
      const d = await res.json();
      if (d.success) { notify("Special deal deleted."); loadAll(); }
      else notify(d.error || "Failed to delete.", "error");
    } catch { notify("Network error.", "error"); }
    finally { setLoading(false); setSpecialDeleteConfirmId(null); }
  };

  const handleToggleSpecialEnabled = async (spec: SpecialItem) => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/specials", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-passcode": getCode() },
        body: JSON.stringify({
          action: "update",
          item: { ...spec, enabled: !spec.enabled },
        }),
      });
      const d = await res.json();
      if (d.success) { notify(spec.enabled ? "Special disabled." : "Special enabled."); loadAll(); }
      else notify(d.error || "Failed to toggle status.", "error");
    } catch { notify("Network error.", "error"); }
    finally { setLoading(false); }
  };

  const handleToggleSpecialFeatured = async (spec: SpecialItem) => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/specials", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-passcode": getCode() },
        body: JSON.stringify({
          action: "update",
          item: { ...spec, featured: !spec.featured },
        }),
      });
      const d = await res.json();
      if (d.success) { notify(spec.featured ? "Special unfeatured." : "Special featured."); loadAll(); }
      else notify(d.error || "Failed to toggle featured.", "error");
    } catch { notify("Network error.", "error"); }
    finally { setLoading(false); }
  };

  const handleUploadSpecialImage = async (specId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFile = e.target.files?.[0]; if (!rawFile) return;
    setLoading(true);
    try {
      const file = await compressImageFile(rawFile, 1000, 0.8);
      const formData = new FormData();
      formData.append("file", file);
      formData.append("itemId", specId || "special");
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        headers: { "x-admin-passcode": getCode() },
        body: formData,
      });
      const d = await res.json();
      if (d.success) {
        notify("Image uploaded!");
        const finalImage = d.dataUrl || d.url || d.imagePath;
        setSpecialForm(f => ({ ...f, image: finalImage }));
        if (editingSpecial) {
          setEditingSpecial({ ...editingSpecial, image: finalImage });
        } else {
          const spec = specials.find(s => s.id === specId);
          if (spec) {
            await fetch("/api/admin/specials", {
              method: "POST",
              headers: { "Content-Type": "application/json", "x-admin-passcode": getCode() },
              body: JSON.stringify({ action: "update", item: { ...spec, image: finalImage } }),
            });
          }
        }
        loadAll();
      } else notify(d.error || "Failed to upload image.", "error");
    } catch { notify("Network error.", "error"); }
    finally { setLoading(false); }
  };

  // ── Packages & Add-ons CRUD ────────────────────────────────────────────────
  const startCreatePackage = () => {
    setEditingPkg(null); setIsCreatingPkg(true);
    setPkgForm({
      name: "",
      tagline: "",
      description: "",
      price: "250",
      duration: "4 hrs",
      extraHourPrice: "65",
      color: "var(--accent-color)",
      popular: false,
      order: String(packages.length + 1),
      items: [
        "Open-air booth experience",
        "Studio lighting setup",
        "Custom photo template overlay",
        "Instant digital text & email sharing",
      ],
      addons: [
        { id: "prints", label: "Unlimited Physical Prints (2×6 or 4×6)", price: 250 },
        { id: "glam", label: "Glam Filter (Magazine-style finish)", price: 100 },
        { id: "guestbook", label: "Memory Photo Guest Book", price: 100 },
      ],
    });
    setNewItemText(""); setNewAddonLabel(""); setNewAddonPrice("100");
  };

  const startEditPackage = (pkg: PhotoBoothPackage) => {
    setEditingPkg(pkg); setIsCreatingPkg(false);
    setPkgForm({
      name: pkg.name,
      tagline: pkg.tagline || "",
      description: pkg.description || "",
      price: String(pkg.price),
      duration: pkg.duration || "4 hrs",
      extraHourPrice: String(pkg.extraHourPrice || 65),
      color: pkg.color || "var(--accent-color)",
      popular: pkg.popular,
      order: String(pkg.order),
      items: [...(pkg.items || [])],
      addons: [...(pkg.addons || [])],
    });
    setNewItemText(""); setNewAddonLabel(""); setNewAddonPrice("100");
  };

  const handleSavePackage = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true);
    try {
      const res = await fetch("/api/admin/packages", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-passcode": getCode() },
        body: JSON.stringify({
          action: isCreatingPkg ? "create" : "update",
          item: {
            id: editingPkg?.id,
            name: pkgForm.name,
            tagline: pkgForm.tagline,
            description: pkgForm.description,
            price: parseFloat(pkgForm.price) || 0,
            duration: pkgForm.duration,
            extraHourPrice: parseFloat(pkgForm.extraHourPrice) || 65,
            color: pkgForm.color,
            popular: pkgForm.popular,
            order: parseInt(pkgForm.order, 10) || 1,
            items: pkgForm.items,
            addons: pkgForm.addons,
          },
        }),
      });
      const d = await res.json();
      if (d.success) {
        notify(isCreatingPkg ? "Photo booth package created!" : "Photo booth package updated!");
        setEditingPkg(null); setIsCreatingPkg(false);
        loadAll();
      } else notify(d.error || "Failed to save package.", "error");
    } catch { notify("Network error.", "error"); }
    finally { setLoading(false); }
  };

  const handleDeletePackage = async (id: string) => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/packages", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-passcode": getCode() },
        body: JSON.stringify({ action: "delete", id }),
      });
      const d = await res.json();
      if (d.success) { notify("Package deleted."); loadAll(); }
      else notify(d.error || "Failed to delete package.", "error");
    } catch { notify("Network error.", "error"); }
    finally { setLoading(false); setPkgDeleteConfirmId(null); }
  };

  const handleTogglePkgPopular = async (pkg: PhotoBoothPackage) => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/packages", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-passcode": getCode() },
        body: JSON.stringify({
          action: "update",
          item: { ...pkg, popular: !pkg.popular },
        }),
      });
      const d = await res.json();
      if (d.success) { notify(pkg.popular ? "Popular badge removed." : "Popular badge enabled."); loadAll(); }
      else notify(d.error || "Failed to toggle badge.", "error");
    } catch { notify("Network error.", "error"); }
    finally { setLoading(false); }
  };

  const handleUploadImage = async (itemId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFile = e.target.files?.[0]; if (!rawFile) return;
    setLoading(true);
    try {
      const file = await compressImageFile(rawFile, 1000, 0.8);
      const fd = new FormData(); fd.append("file", file); fd.append("itemId", itemId || "new");
      const res = await fetch("/api/admin/upload", {
        method: "POST", headers: { "x-admin-passcode": getCode() }, body: fd,
      });
      const d = await res.json();
      if (d.success) {
        notify("Image uploaded!");
        const finalImage = d.dataUrl || d.imagePath || d.url;
        setItemForm(f => ({ ...f, image: finalImage }));
        if (editingItem && editingItem.id === itemId) {
          setEditingItem({ ...editingItem, image: finalImage });
        }
        loadAll();
      } else notify(d.error || "Upload failed.", "error");
    } catch { notify("Network error.", "error"); }
    finally { setLoading(false); }
  };

  // ── Category CRUD ─────────────────────────────────────────────────────────
  const startEditCat = (cat: Category) => {
    setEditingCat(cat); setIsCreatingCat(false);
    setCatForm({ name: cat.name, icon: cat.icon, featured: cat.featured });
  };

  const startCreateCat = () => {
    setEditingCat(null); setIsCreatingCat(true);
    setCatForm({ name: "", icon: "castle", featured: false });
  };

  const handleSaveCat = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true);
    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-passcode": getCode() },
        body: JSON.stringify({
          action: isCreatingCat ? "create" : "update",
          category: isCreatingCat ? catForm : { id: editingCat?.id, ...catForm },
        }),
      });
      const d = await res.json();
      if (d.success) {
        notify(isCreatingCat ? "Category created!" : "Category updated!");
        setEditingCat(null); setIsCreatingCat(false);
        loadAll();
      } else notify(d.error || "Failed to save.", "error");
    } catch { notify("Network error.", "error"); }
    finally { setLoading(false); }
  };

  const handleDeleteCat = async (id: string) => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-passcode": getCode() },
        body: JSON.stringify({ action: "delete", category: { id } }),
      });
      const d = await res.json();
      if (d.success) { notify("Category deleted."); loadAll(); }
      else notify(d.error || "Failed.", "error");
    } catch { notify("Network error.", "error"); }
    finally { setLoading(false); setCatDeleteConfirm(null); }
  };

  const moveCat = async (catId: string, dir: "up" | "down") => {
    const idx = categories.findIndex(c => c.id === catId);
    if ((dir === "up" && idx === 0) || (dir === "down" && idx === categories.length - 1)) return;
    const next = [...categories];
    const swapIdx = dir === "up" ? idx - 1 : idx + 1;
    [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];
    const reordered = next.map((c, i) => ({ ...c, order: i + 1 }));
    setCategories(reordered);
    await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-admin-passcode": getCode() },
      body: JSON.stringify({ action: "reorder", categories: reordered }),
    });
    notify("Order saved.");
  };

  // ── Bookings ──────────────────────────────────────────────────────────────
  const handleDeleteBooking = async (id: string) => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-passcode": getCode() },
        body: JSON.stringify({ action: "delete", id }),
      });
      const d = await res.json();
      if (d.success) { notify("Booking deleted."); loadAll(); }
      else notify(d.error || "Failed.", "error");
    } catch { notify("Network error.", "error"); }
    finally { setLoading(false); setBookingDeleteConfirm(null); }
  };

  const handleUpdateBookingStatus = async (id: string, status: string) => {
    try {
      const res = await fetch("/api/admin/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-passcode": getCode() },
        body: JSON.stringify({ action: "update-status", id, status }),
      });
      const d = await res.json();
      if (d.success) { notify("Status updated!"); loadAll(); }
    } catch { notify("Network error.", "error"); }
  };

  const handleCreateBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { itemId, quantity, date, customerName, customerEmail, customerPhone, eventType, eventLocation, notes, discount } = bookingForm;
      const parsedQty = parseInt(quantity) || 1;

      const payload = {
        action: "create",
        booking: {
          customer: {
            name: customerName,
            email: customerEmail,
            phone: customerPhone,
          },
          event: {
            type: eventType,
            date,
            location: eventLocation,
            guestCount: 0,
          },
          items: {
            [itemId]: parsedQty,
          },
          paymentMethod: "Offline Block",
          status: "confirmed",
          notes,
          discount: parseFloat(discount) || 0,
        }
      };

      const res = await fetch("/api/admin/bookings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-passcode": getCode(),
        },
        body: JSON.stringify(payload),
      });

      const d = await res.json();
      if (d.success) {
        notify("Booking/Block created successfully!");
        setIsCreatingBooking(false);
        setBookingForm({
          itemId: inventory[0]?.id || "",
          quantity: "1",
          date: "",
          customerName: "Offline Block",
          customerEmail: "admin@pinstripe.com",
          customerPhone: "(757) 200-2600",
          eventType: "Offline Block",
          eventLocation: "Warehouse / Storage",
          notes: "Manual offline block/booking created from admin panel.",
          discount: "0",
        });
        loadAll();
      } else {
        notify(d.error || "Failed to create booking.", "error");
      }
    } catch (err) {
      notify("Network error. Please try again.", "error");
    } finally {
      setLoading(false);
    }
  };

  // ── Site Content ─────────────────────────────────────────────────────────
  const handleSaveContent = async (section: string) => {
    if (!contentForm) return;
    setSavingSection(section);
    try {
      if (section === "all") {
        for (const s of ["hero", "stats", "footer", "navbar", "about"]) {
          await fetch("/api/admin/content", {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-admin-passcode": getCode() },
            body: JSON.stringify({ section: s, data: (contentForm as any)[s] }),
          });
        }
        notify("All site content sections saved!");
      } else {
        const res = await fetch("/api/admin/content", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-admin-passcode": getCode() },
          body: JSON.stringify({ section, data: (contentForm as any)[section] }),
        });
        const d = await res.json();
        if (d.success) notify(`${section.charAt(0).toUpperCase() + section.slice(1)} content saved!`);
        else notify(d.error || "Failed to save content.", "error");
      }
      loadAll();
    } catch { notify("Network error.", "error"); }
    finally { setSavingSection(null); }
  };

  // ── System Settings ───────────────────────────────────────────────────────
  const updateAccentColor = (newColor: string) => {
    setSettings(s => ({ ...s, accentColor: newColor }));
    applyAccentTheme(newColor);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("site-accent-color-change", { detail: { color: newColor } }));
    }
  };

  const handleSaveAccentColor = async (colorToSave?: string) => {
    const color = colorToSave || settings.accentColor || "#D4AF37";
    setSavingAccentColor(true);
    applyAccentTheme(color);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-passcode": getCode() },
        body: JSON.stringify({ accentColor: color }),
      });
      const d = await res.json();
      if (d.success) {
        notify("Accent color saved and published to site!");
      } else {
        notify(d.error || "Failed to save accent color.", "error");
      }
    } catch {
      notify("Network error saving accent color.", "error");
    } finally {
      setSavingAccentColor(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault(); setSavingSettings(true);
    if (settings.accentColor) {
      applyAccentTheme(settings.accentColor);
    }
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-passcode": getCode() },
        body: JSON.stringify(settings),
      });
      const d = await res.json();
      if (d.success) notify("Settings saved!"); else notify(d.error || "Failed.", "error");
    } catch { notify("Network error.", "error"); }
    finally { setSavingSettings(false); }
  };

  // ── Helpers ───────────────────────────────────────────────────────────────
  const fmt = (p: number) => `$${p.toFixed(2)}`;
  const lowStockItems = inventory.filter(i => (i.stock ?? 5) <= 3);
  const lowStock = lowStockItems.length;

  const filteredInventory = inventory.filter(i => {
    const matchCat = filterCat === "All" || i.category === filterCat;
    const matchQ = !searchQuery || i.title.toLowerCase().includes(searchQuery.toLowerCase()) || i.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchLow = !filterLowStock || (i.stock ?? 5) <= 3;
    return matchCat && matchQ && matchLow;
  });

  const totalRevenue = bookings.reduce((s, b) => s + b.estimatedTotal, 0);
  const pendingBookings = bookings.filter(b => !b.status || b.status === "pending").length;

  // ── LOGIN SCREEN ──────────────────────────────────────────────────────────
  if (!isAuth) {
    return (
      <div style={{ minHeight: "100vh", background: "linear-gradient(135deg, #0a0a0a 0%, #111111 100%)", display: "flex", alignItems: "center", justifyContent: "center", padding: "1.5rem", fontFamily: "var(--font-body, system-ui, sans-serif)" }}>
        <div style={{ maxWidth: "420px", width: "100%" }}>
          {/* Logo */}
          <div style={{ textAlign: "center", marginBottom: "2rem" }}>
            <div style={{ display: "inline-flex", justifyContent: "center", marginBottom: "1rem" }}>
              <img
                src="/images/pinstripes-logo-new.png?v=20261022"
                alt="Pinstripes Party & Event Rentals"
                style={{ height: "80px", width: "auto", objectFit: "contain", filter: "drop-shadow(0 4px 14px rgba(0,0,0,0.6))" }}
              />
            </div>
            <h1 style={{ fontFamily: "var(--font-heading, serif)", color: "#ffffff", fontSize: "1.85rem", fontWeight: 900, margin: 0, letterSpacing: "-0.02em" }}>
              Admin Portal
            </h1>
            <p style={{ color: "rgba(255,255,255,0.4)", fontSize: "0.85rem", marginTop: "0.5rem" }}>
              Pinstripes Party & Event Rentals
            </p>
          </div>

          <div style={{ background: "#111111", border: "1px solid rgba(var(--accent-rgb),0.2)", borderRadius: "1.25rem", padding: "2rem", boxShadow: "0 24px 60px rgba(0,0,0,0.5)" }}>
            <form onSubmit={(e) => { e.preventDefault(); verifyPasscode(passcode); }} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              <div>
                <label style={labelStyle}>Admin Passcode</label>
                <input
                  required type="password" placeholder="Enter passcode…"
                  value={passcode} onChange={e => setPasscode(e.target.value)}
                  style={{ ...inputStyle, fontSize: "1rem" }}
                  onFocus={e => { e.target.style.borderColor = "var(--accent-color)"; }}
                  onBlur={e => { e.target.style.borderColor = "rgba(255,255,255,0.1)"; }}
                />
              </div>
              {authError && <p style={{ color: "#ef4444", fontSize: "0.82rem", textAlign: "center", margin: 0 }}>{authError}</p>}
              <button type="submit" disabled={loading} style={{ width: "100%", padding: "0.9rem", borderRadius: "0.75rem", background: "linear-gradient(135deg, var(--accent-color) 0%, var(--accent-light) 50%, var(--accent-color) 100%)", border: "none", color: "#000000", fontWeight: 800, fontSize: "0.9rem", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem" }}>
                {loading ? <RefreshCw size={16} className="animate-spin" /> : "Access Dashboard"}
              </button>
            </form>
            <div style={{ textAlign: "center", marginTop: "1.5rem" }}>
              <Link href="/" style={{ color: "rgba(255,255,255,0.35)", textDecoration: "none", fontSize: "0.8rem" }}>← Return to Website</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── SIDEBAR NAV ───────────────────────────────────────────────────────────
  const navItems: Array<{ id: TabId; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: "overview",   label: "Overview",     icon: <BarChart3 size={18} /> },
    { id: "inventory",  label: "Rentals & Equipment", icon: <Package size={18} />, badge: inventory.length },
    { id: "categories", label: "Categories",   icon: <Tag size={18} />,      badge: categories.length },
    { id: "packages",   label: "Packages & Add-ons", icon: <Camera size={18} />, badge: packages.length },
    { id: "specials",   label: "Specials",     icon: <Zap size={18} />,      badge: specials.length },
    { id: "bookings",   label: "Bookings",     icon: <Calendar size={18} />, badge: pendingBookings > 0 ? pendingBookings : undefined },
    { id: "delivery",   label: "Delivery Pricing", icon: <Truck size={18} /> },
    { id: "pages",      label: "Custom Pages", icon: <LayoutTemplate size={18} />, badge: pagesCount > 0 ? pagesCount : undefined },
    { id: "content",    label: "Site Content", icon: <Globe size={18} /> },
    { id: "settings",   label: "Settings",     icon: <Settings size={18} /> },
    { id: "help",       label: "Help & Guide",  icon: <FileText size={18} /> },
  ];

  // ── MAIN DASHBOARD ────────────────────────────────────────────────────────
  return (
    <div style={{ minHeight: "100vh", background: "#0a0a0a", color: "#e5e5e5", fontFamily: "var(--font-body, system-ui, sans-serif)", display: "flex" }}>

      {/* Backdrop overlay for mobile when sidebar is open */}
      {isMobile && sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          style={{
            position: "fixed",
            top: 0, left: 0, right: 0, bottom: 0,
            background: "rgba(0,0,0,0.6)",
            backdropFilter: "blur(4px)",
            zIndex: 90,
          }}
        />
      )}

      {/* ── SIDEBAR ──────────────────────────────────────────────────────── */}
      <aside style={{
        width: isMobile ? (sidebarOpen ? "240px" : "0px") : (sidebarOpen ? "240px" : "64px"),
        minHeight: "100vh", background: "#111111",
        borderRight: "1px solid rgba(255,255,255,0.06)",
        display: "flex", flexDirection: "column",
        transition: "width 0.3s cubic-bezier(0.16, 1, 0.3, 1), transform 0.3s cubic-bezier(0.16, 1, 0.3, 1)",
        flexShrink: 0,
        position: isMobile ? "fixed" : "sticky",
        top: 0,
        left: 0,
        height: "100vh",
        zIndex: isMobile ? 100 : 1,
        overflowY: "auto", overflowX: "hidden",
        transform: isMobile && !sidebarOpen ? "translateX(-100%)" : "translateX(0)",
      }}>
        {/* Sidebar Header */}
        <div style={{ padding: "1.25rem", borderBottom: "1px solid rgba(255,255,255,0.06)", display: "flex", alignItems: "center", gap: "0.75rem", justifyContent: (isMobile || sidebarOpen) ? "space-between" : "center" }}>
          {(isMobile || sidebarOpen) ? (
            <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
              <img
                src="/images/pinstripes-logo-new.png?v=20261022"
                alt="Pinstripes Logo"
                style={{ height: "32px", width: "auto", objectFit: "contain" }}
              />
              <div>
                <div style={{ fontSize: "0.85rem", fontWeight: 900, color: "var(--accent-color)", letterSpacing: "0.05em", textTransform: "uppercase" }}>Pinstripes</div>
                <div style={{ fontSize: "0.6rem", color: "rgba(255,255,255,0.4)", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase" }}>Admin CMS</div>
              </div>
            </div>
          ) : (
            <img
              src="/images/pinstripes-logo-new.png?v=20261022"
              alt="Pinstripes Logo"
              style={{ height: "26px", width: "auto", objectFit: "contain" }}
            />
          )}
          <button onClick={() => setSidebarOpen(v => !v)} style={{ background: "transparent", border: "none", color: "rgba(255,255,255,0.4)", cursor: "pointer", padding: "0.25rem", display: "flex" }}>
            {isMobile ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>

        {/* Nav Links */}
        <nav style={{ flex: 1, padding: "0.75rem 0.5rem" }}>
          {navItems.map(item => {
            const isTabActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  if (isMobile) setSidebarOpen(false);
                }}
                style={{
                  display: "flex", alignItems: "center", gap: "0.75rem",
                  width: "100%", padding: "0.75rem",
                  borderRadius: "0.75rem", border: "none",
                  background: isTabActive ? "rgba(var(--accent-rgb),0.12)" : "transparent",
                  color: isTabActive ? "var(--accent-color)" : "rgba(255,255,255,0.55)",
                  fontWeight: isTabActive ? 700 : 500,
                  fontSize: "0.85rem", cursor: "pointer",
                  marginBottom: "0.25rem",
                  transition: "all 0.15s ease",
                  justifyContent: (isMobile || sidebarOpen) ? "flex-start" : "center",
                  position: "relative",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                }}
                title={(!isMobile && !sidebarOpen) ? item.label : undefined}
              >
                <span style={{ flexShrink: 0 }}>{item.icon}</span>
                {(isMobile || sidebarOpen) && <span>{item.label}</span>}
                {(isMobile || sidebarOpen) && item.badge !== undefined && (
                  <span style={{ marginLeft: "auto", background: isTabActive ? "rgba(var(--accent-rgb),0.3)" : "rgba(255,255,255,0.1)", borderRadius: "9999px", padding: "0.1rem 0.5rem", fontSize: "0.62rem", fontWeight: 700 }}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div style={{ padding: "0.75rem 0.5rem", borderTop: "1px solid rgba(255,255,255,0.06)" }}>
          {(isMobile || sidebarOpen) && (
            <Link href="/" target="_blank" style={{ display: "flex", alignItems: "center", gap: "0.65rem", padding: "0.65rem 0.75rem", borderRadius: "0.625rem", color: "rgba(255,255,255,0.45)", fontSize: "0.8rem", textDecoration: "none", marginBottom: "0.5rem" }}>
              <Eye size={15} />View Site
            </Link>
          )}
          <button
            onClick={handleLogout}
            style={{ display: "flex", alignItems: "center", justifyContent: (isMobile || sidebarOpen) ? "flex-start" : "center", gap: "0.65rem", width: "100%", padding: "0.65rem 0.75rem", borderRadius: "0.625rem", background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.15)", color: "#ef4444", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer" }}
          >
            <Lock size={15} />
            {(isMobile || sidebarOpen) && "Logout"}
          </button>
        </div>
      </aside>

      {/* ── MAIN CONTENT ─────────────────────────────────────────────────── */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>

        {/* Top bar */}
        <header style={{ background: "#111111", borderBottom: "1px solid rgba(255,255,255,0.06)", padding: isMobile ? "1rem" : "1rem 2rem", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem", position: "sticky", top: 0, zIndex: 50 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            {(isMobile || !sidebarOpen) && (
              <button
                onClick={() => setSidebarOpen(v => !v)}
                style={{
                  background: "rgba(255,255,255,0.06)",
                  border: "1px solid rgba(255,255,255,0.08)",
                  borderRadius: "0.5rem",
                  color: "rgba(255,255,255,0.7)",
                  padding: "0.5rem",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center"
                }}
              >
                <Menu size={18} />
              </button>
            )}
            <div>
              <h1 style={{ fontSize: isMobile ? "1rem" : "1.1rem", fontWeight: 800, color: "#ffffff", margin: 0 }}>
                {navItems.find(n => n.id === activeTab)?.label}
              </h1>
              {!isMobile && (
                <p style={{ fontSize: "0.72rem", color: "rgba(255,255,255,0.4)", margin: 0 }}>
                  {new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
                </p>
              )}
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <button onClick={() => loadAll()} style={{ display: "flex", alignItems: "center", gap: "0.4rem", background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "0.5rem", color: "rgba(255,255,255,0.7)", fontSize: "0.78rem", padding: "0.45rem 0.875rem", cursor: "pointer" }}>
              <RefreshCw size={13} /> {!isMobile && "Refresh"}
            </button>
            <div style={{ display: "flex", alignItems: "center", gap: "0.35rem", background: "rgba(16,185,129,0.1)", border: "1px solid rgba(16,185,129,0.25)", borderRadius: "9999px", padding: "0.3rem 0.75rem" }}>
              <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: "#10b981", display: "inline-block" }} />
              <span style={{ fontSize: "0.68rem", fontWeight: 700, color: "#10b981" }}>LIVE</span>
            </div>
          </div>
        </header>

        {/* Notifications */}
        {(errorMsg || successMsg) && (
          <div style={{ padding: "0 2rem", paddingTop: "1rem" }}>
            {errorMsg && <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "#ef4444", padding: "0.875rem 1.25rem", borderRadius: "0.75rem", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "0.5rem" }}><XCircle size={16} />{errorMsg}</div>}
            {successMsg && <div style={{ background: "rgba(16,185,129,0.1)", border: "1px solid rgba(16,185,129,0.3)", color: "#10b981", padding: "0.875rem 1.25rem", borderRadius: "0.75rem", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "0.5rem" }}><CheckCircle size={16} />{successMsg}</div>}
          </div>
        )}

        <main style={{ flex: 1, padding: "2rem", overflowY: "auto" }}>

          {/* ── OVERVIEW TAB ─────────────────────────────────────────────── */}
          {activeTab === "overview" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
              {/* Stat Cards */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem" }}>
                {[
                  { label: "Total Revenue", value: fmt(totalRevenue), sub: `${bookings.length} quote requests`, color: "var(--accent-color)", icon: <BarChart3 size={20} /> },
                  { label: "Rental Items", value: String(inventory.length), sub: `${inventory.filter(i => i.availability).length} active`, color: "#60a5fa", icon: <Package size={20} /> },
                  { label: "Pending Bookings", value: String(pendingBookings), sub: "Awaiting confirmation", color: "#f59e0b", icon: <Clock size={20} /> },
                  { 
                    label: "Low Stock Alerts", 
                    value: String(lowStock), 
                    sub: lowStock > 0 ? "Click to view low stock items" : "All items in stock", 
                    color: lowStock > 0 ? "#ef4444" : "#10b981", 
                    icon: <AlertTriangle size={20} />,
                    onClick: () => {
                      setFilterLowStock(true);
                      setActiveTab("inventory");
                    }
                  },
                ].map(stat => (
                  <div 
                    key={stat.label} 
                    onClick={stat.onClick}
                    style={{ 
                      ...cardStyle, 
                      display: "flex", 
                      flexDirection: "column", 
                      gap: "0.75rem",
                      cursor: stat.onClick ? "pointer" : "default",
                      transition: "all 0.2s ease",
                      border: stat.color === "#ef4444" && lowStock > 0 ? "1px solid rgba(239,68,68,0.4)" : cardStyle.border
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <p style={{ fontSize: "0.68rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "rgba(255,255,255,0.4)", margin: 0 }}>{stat.label}</p>
                      <span style={{ color: stat.color, opacity: 0.7 }}>{stat.icon}</span>
                    </div>
                    <p style={{ fontSize: "2rem", fontWeight: 900, color: "#ffffff", margin: 0, lineHeight: 1 }}>{stat.value}</p>
                    <p style={{ fontSize: "0.75rem", color: stat.color === "#ef4444" && lowStock > 0 ? "#ef4444" : "rgba(255,255,255,0.45)", margin: 0 }}>{stat.sub}</p>
                  </div>
                ))}
              </div>

              {/* Low Stock Items Alert Banner & Quick Restock */}
              {lowStock > 0 && (
                <div style={{ ...cardStyle, border: "1px solid rgba(239,68,68,0.35)", background: "rgba(239,68,68,0.04)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem", flexWrap: "wrap", gap: "0.5rem" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <AlertTriangle size={18} style={{ color: "#ef4444" }} />
                      <h3 style={{ fontSize: "0.95rem", fontWeight: 800, color: "#ffffff", margin: 0 }}>
                        Low Stock Alert ({lowStockItems.length} {lowStockItems.length === 1 ? "item" : "items"} require restocking)
                      </h3>
                    </div>
                    <button
                      onClick={() => {
                        setFilterLowStock(true);
                        setActiveTab("inventory");
                      }}
                      style={{
                        padding: "0.4rem 0.8rem",
                        borderRadius: "0.375rem",
                        background: "rgba(239,68,68,0.15)",
                        border: "1px solid rgba(239,68,68,0.3)",
                        color: "#ef4444",
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      View All in Inventory →
                    </button>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "0.75rem" }}>
                    {lowStockItems.map(item => (
                      <div
                        key={item.id}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          padding: "0.75rem",
                          borderRadius: "0.5rem",
                          background: "rgba(0,0,0,0.3)",
                          border: "1px solid rgba(255,255,255,0.06)",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", minWidth: 0 }}>
                          <img
                            src={item.image}
                            alt=""
                            style={{ width: "42px", height: "42px", objectFit: "cover", borderRadius: "0.375rem", flexShrink: 0 }}
                            onError={(e) => { (e.target as HTMLImageElement).src = getItemFallbackImage(item.category); }}
                          />
                          <div style={{ minWidth: 0 }}>
                            <p style={{ fontWeight: 700, color: "#ffffff", fontSize: "0.82rem", margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.title}</p>
                            <p style={{ color: "rgba(255,255,255,0.45)", fontSize: "0.7rem", margin: 0 }}>{item.category}</p>
                          </div>
                        </div>
                        <div style={{ textAlign: "right", display: "flex", alignItems: "center", gap: "0.5rem", flexShrink: 0 }}>
                          <Badge
                            label={`${item.stock ?? 0} left`}
                            color={(item.stock ?? 0) <= 1 ? "red" : "gold"}
                          />
                          <button
                            onClick={() => {
                              setActiveTab("inventory");
                              startEdit(item);
                            }}
                            style={{
                              background: "rgba(var(--accent-rgb),0.15)",
                              border: "1px solid rgba(var(--accent-rgb),0.3)",
                              color: "var(--accent-color)",
                              borderRadius: "0.375rem",
                              padding: "0.35rem 0.6rem",
                              fontSize: "0.72rem",
                              fontWeight: 700,
                              cursor: "pointer",
                            }}
                          >
                            Edit
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Quick actions */}
              <div style={cardStyle}>
                <h3 style={{ fontSize: "0.9rem", fontWeight: 700, color: "#ffffff", marginBottom: "1rem" }}>Quick Actions</h3>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
                  {[
                    { label: "Add Rental Item", tab: "inventory" as TabId, color: "var(--accent-color)", action: startCreate },
                    { label: "Add Category",    tab: "categories" as TabId, color: "#60a5fa", action: startCreateCat },
                    { label: "Edit Hero Text",  tab: "content" as TabId },
                    { label: "Manage Settings", tab: "settings" as TabId },
                  ].map(qa => (
                    <button key={qa.label} onClick={() => { setActiveTab(qa.tab); qa.action?.(); }} style={{ padding: "0.6rem 1.25rem", borderRadius: "0.625rem", background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.85)", fontSize: "0.82rem", fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                      <Plus size={14} />{qa.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Recent bookings */}
              <div style={cardStyle}>
                <h3 style={{ fontSize: "0.9rem", fontWeight: 700, color: "#ffffff", marginBottom: "1rem" }}>Recent Bookings</h3>
                {bookings.length === 0 ? (
                  <p style={{ color: "rgba(255,255,255,0.35)", fontSize: "0.85rem" }}>No bookings yet.</p>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                    {bookings.slice(0, 5).map(b => (
                      <div key={b.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0.75rem", borderRadius: "0.625rem", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.04)" }}>
                        <div>
                          <p style={{ fontWeight: 700, color: "#ffffff", fontSize: "0.85rem", margin: 0 }}>{b.customer.name}</p>
                          <p style={{ color: "rgba(255,255,255,0.45)", fontSize: "0.72rem", margin: 0 }}>{b.event.type} · {b.event.date}</p>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <p style={{ color: "var(--accent-color)", fontWeight: 800, fontSize: "0.9rem", margin: 0 }}>{fmt(b.estimatedTotal)}</p>
                          <Badge 
                             label={b.status || "pending"} 
                             color={
                               b.status === "confirmed" ? "green" : 
                               b.status === "preparing" ? "blue" : 
                               b.status === "delivered" ? "purple" : 
                               b.status === "cancelled" ? "red" : "gold"
                             } 
                           />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── INVENTORY TAB ────────────────────────────────────────────── */}
          {activeTab === "inventory" && (
            <div style={{ display: "grid", gridTemplateColumns: (editingItem || isCreating) && !isMobile ? "1fr 400px" : "1fr", gap: "1.5rem", alignItems: "flex-start" }}>
              {/* Table / Card List */}
              <div style={cardStyle}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem", flexWrap: "wrap", gap: "0.75rem" }}>
                  <h3 style={{ fontSize: "1rem", fontWeight: 700, color: "#ffffff", margin: 0 }}>Rental Equipment ({filteredInventory.length})</h3>
                  <button onClick={startCreate} style={{ padding: "0.55rem 1.1rem", borderRadius: "0.5rem", background: "var(--accent-color)", border: "none", color: "#000", fontWeight: 700, fontSize: "0.8rem", cursor: "pointer", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                    <Plus size={14} />Add New Item
                  </button>
                </div>

                {/* Search + Filter */}
                <div style={{ display: "flex", gap: "0.75rem", marginBottom: "1rem", flexWrap: "wrap" }}>
                  <div style={{ flex: 1, position: "relative", minWidth: "180px" }}>
                    <Search size={14} style={{ position: "absolute", left: "0.75rem", top: "50%", transform: "translateY(-50%)", color: "rgba(255,255,255,0.35)" }} />
                    <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search items…" style={{ ...inputStyle, paddingLeft: "2.25rem" }} />
                  </div>
                  <select value={filterCat} onChange={e => setFilterCat(e.target.value)} style={{ ...inputStyle, width: "auto", minWidth: "120px" }}>
                    <option value="All">All Categories</option>
                    {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                  </select>
                  <button
                    type="button"
                    onClick={() => setFilterLowStock(!filterLowStock)}
                    style={{
                      padding: "0.625rem 0.875rem",
                      borderRadius: "0.625rem",
                      background: filterLowStock ? "rgba(239,68,68,0.2)" : "rgba(255,255,255,0.06)",
                      border: filterLowStock ? "1px solid rgba(239,68,68,0.5)" : "1px solid rgba(255,255,255,0.1)",
                      color: filterLowStock ? "#ef4444" : "rgba(255,255,255,0.7)",
                      fontSize: "0.82rem",
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "0.4rem",
                      whiteSpace: "nowrap",
                    }}
                  >
                    <AlertTriangle size={14} />
                    {filterLowStock ? `Low Stock Only (${lowStock})` : `Low Stock (${lowStock})`}
                  </button>
                </div>

                {isMobile ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                    {filteredInventory.map(item => (
                      <div key={item.id} style={{ ...cardStyle, background: "rgba(255,255,255,0.02)", display: "flex", gap: "0.75rem", padding: "1rem" }}>
                        <img src={item.image} alt="" style={{ width: "60px", height: "60px", objectFit: "cover", borderRadius: "0.5rem", background: "#1a1a1a", flexShrink: 0 }} onError={e => { (e.target as HTMLImageElement).src = getItemFallbackImage(item.category); }} />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <p style={{ fontWeight: 700, color: "#ffffff", fontSize: "0.85rem", margin: "0 0 0.25rem 0", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.title}</p>
                          <div style={{ display: "flex", gap: "0.4rem", alignItems: "center", marginBottom: "0.4rem", flexWrap: "wrap" }}>
                            <Badge label={item.category} color="gray" />
                            <Badge label={item.availability ? "Active" : "Off"} color={item.availability ? "green" : "red"} />
                          </div>
                          <p style={{ color: "var(--accent-color)", fontWeight: 800, fontSize: "0.85rem", margin: 0 }}>{fmt(item.price)} <span style={{ color: "rgba(255,255,255,0.4)", fontSize: "0.72rem", fontWeight: 400 }}>/ day · Stock: {item.stock ?? "–"}</span></p>
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem", justifyContent: "center" }}>
                          <div style={{ display: "flex", gap: "0.35rem" }}>
                            <button onClick={() => startEdit(item)} style={{ background: "rgba(var(--accent-rgb),0.1)", border: "1px solid rgba(var(--accent-rgb),0.2)", color: "var(--accent-color)", borderRadius: "0.375rem", padding: "0.45rem", cursor: "pointer", display: "flex" }} title="Edit">
                              <Edit size={14} />
                            </button>
                            <label style={{ background: "rgba(96,165,250,0.1)", border: "1px solid rgba(96,165,250,0.2)", color: "#60a5fa", borderRadius: "0.375rem", padding: "0.45rem", cursor: "pointer", display: "flex" }} title="Upload image">
                              <Upload size={14} />
                              <input type="file" accept="image/*" onChange={e => handleUploadImage(item.id, e)} style={{ display: "none" }} />
                            </label>
                          </div>
                          {deleteConfirmId === item.id ? (
                            <div style={{ display: "flex", gap: "0.25rem" }}>
                              <button onClick={() => handleDeleteItem(item.id)} style={{ background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.3)", color: "#ef4444", borderRadius: "0.375rem", padding: "0.25rem 0.5rem", cursor: "pointer", fontSize: "0.68rem", fontWeight: 700 }}>Confirm</button>
                              <button onClick={() => setDeleteConfirmId(null)} style={{ background: "transparent", border: "1px solid rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.5)", borderRadius: "0.375rem", padding: "0.25rem", cursor: "pointer", display: "flex" }}><X size={12} /></button>
                            </div>
                          ) : (
                            <button onClick={() => setDeleteConfirmId(item.id)} style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.15)", color: "#ef4444", borderRadius: "0.375rem", padding: "0.45rem", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title="Delete">
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                    {filteredInventory.length === 0 && (
                      <div style={{ padding: "2rem", textAlign: "center", color: "rgba(255,255,255,0.3)", fontSize: "0.85rem" }}>No items found</div>
                    )}
                  </div>
                ) : (
                  <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                      <thead>
                        <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                          {["Image", "Title", "Category", "Price", "Stock", "Status", "Actions"].map(h => (
                            <th key={h} style={{ padding: "8px 10px", fontSize: "0.65rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "rgba(255,255,255,0.35)", fontWeight: 700 }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {filteredInventory.map(item => (
                          <tr key={item.id} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                            <td style={{ padding: "10px" }}>
                              <img src={item.image} alt="" style={{ width: "36px", height: "36px", objectFit: "cover", borderRadius: "0.375rem", background: "#1a1a1a" }} onError={e => { (e.target as HTMLImageElement).src = getItemFallbackImage(item.category); }} />
                            </td>
                            <td style={{ padding: "10px", fontWeight: 600, color: "#ffffff", fontSize: "0.85rem", maxWidth: "200px" }}>
                              <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.title}</div>
                            </td>
                            <td style={{ padding: "10px" }}><Badge label={item.category} color="gray" /></td>
                            <td style={{ padding: "10px", fontWeight: 700, color: "var(--accent-color)", fontSize: "0.88rem" }}>{fmt(item.price)}</td>
                            <td style={{ padding: "10px", color: (item.stock ?? 5) <= 3 ? "#ef4444" : "rgba(255,255,255,0.7)", fontSize: "0.85rem", fontWeight: 600 }}>{item.stock ?? "–"}</td>
                            <td style={{ padding: "10px" }}>
                              <Badge label={item.availability ? "Active" : "Off"} color={item.availability ? "green" : "red"} />
                            </td>
                            <td style={{ padding: "10px" }}>
                              <div style={{ display: "flex", gap: "0.35rem", alignItems: "center" }}>
                                <button onClick={() => startEdit(item)} style={{ background: "rgba(var(--accent-rgb),0.1)", border: "1px solid rgba(var(--accent-rgb),0.2)", color: "var(--accent-color)", borderRadius: "0.375rem", padding: "0.35rem", cursor: "pointer", display: "flex" }} title="Edit">
                                  <Edit size={14} />
                                </button>
                                <label style={{ background: "rgba(96,165,250,0.1)", border: "1px solid rgba(96,165,250,0.2)", color: "#60a5fa", borderRadius: "0.375rem", padding: "0.35rem", cursor: "pointer", display: "flex" }} title="Upload image">
                                  <Upload size={14} />
                                  <input type="file" accept="image/*" onChange={e => handleUploadImage(item.id, e)} style={{ display: "none" }} />
                                </label>
                                {deleteConfirmId === item.id ? (
                                  <>
                                    <button onClick={() => handleDeleteItem(item.id)} style={{ background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.3)", color: "#ef4444", borderRadius: "0.375rem", padding: "0.35rem 0.6rem", cursor: "pointer", fontSize: "0.7rem", fontWeight: 700 }}>Confirm</button>
                                    <button onClick={() => setDeleteConfirmId(null)} style={{ background: "transparent", border: "1px solid rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.5)", borderRadius: "0.375rem", padding: "0.35rem", cursor: "pointer", display: "flex" }}><X size={14} /></button>
                                  </>
                                ) : (
                                  <button onClick={() => setDeleteConfirmId(item.id)} style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.15)", color: "#ef4444", borderRadius: "0.375rem", padding: "0.35rem", cursor: "pointer", display: "flex" }} title="Delete">
                                    <Trash2 size={14} />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                        {filteredInventory.length === 0 && (
                          <tr><td colSpan={7} style={{ padding: "2rem", textAlign: "center", color: "rgba(255,255,255,0.3)", fontSize: "0.85rem" }}>No items found</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Editor Panel */}
              {(editingItem || isCreating) && (
                <div style={{
                  ...cardStyle,
                  border: "1px solid rgba(var(--accent-rgb),0.25)",
                  position: isMobile ? "static" : "sticky",
                  top: isMobile ? undefined : "80px",
                  maxHeight: isMobile ? undefined : "calc(100vh - 100px)",
                  overflowY: isMobile ? undefined : "auto"
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
                    <h3 style={{ fontSize: "0.95rem", fontWeight: 700, color: "var(--accent-color)", margin: 0 }}>
                      {isCreating ? "Create New Item" : `Edit #${editingItem?.id}`}
                    </h3>
                    <button onClick={() => { setEditingItem(null); setIsCreating(false); }} style={{ background: "transparent", border: "none", color: "rgba(255,255,255,0.4)", cursor: "pointer", display: "flex" }}><X size={18} /></button>
                  </div>

                  <form onSubmit={handleSaveItem} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                    <div>
                      <label style={labelStyle}>Title</label>
                      <input required type="text" value={itemForm.title} onChange={e => setItemForm(f => ({ ...f, title: e.target.value }))} style={inputStyle} />
                    </div>

                    {/* Image preview + upload */}
                    {(editingItem || isCreating) && (
                      <div>
                        <label style={labelStyle}>Image</label>
                        <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", background: "#1a1a1a", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "0.625rem", padding: "0.75rem" }}>
                          <img src={itemForm.image || editingItem?.image} alt="" style={{ width: "48px", height: "48px", objectFit: "cover", borderRadius: "0.375rem" }} onError={e => { (e.target as HTMLImageElement).src = getItemFallbackImage(editingItem?.category || itemForm.category); }} />
                          <div style={{ flex: 1 }}>
                            <input type="text" value={itemForm.image} onChange={e => setItemForm(f => ({ ...f, image: e.target.value }))} placeholder="Image URL or Data URL…" style={{ ...inputStyle, marginBottom: "0.5rem" }} />
                            <label style={{ padding: "0.4rem 0.75rem", borderRadius: "0.375rem", border: "1px solid rgba(var(--accent-rgb),0.3)", background: "rgba(var(--accent-rgb),0.08)", color: "var(--accent-color)", fontSize: "0.7rem", fontWeight: 700, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                              <Upload size={12} />Upload File
                              <input type="file" accept="image/*" onChange={e => handleUploadImage(editingItem?.id || "new", e)} style={{ display: "none" }} />
                            </label>
                          </div>
                        </div>
                      </div>
                    )}

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                      <div>
                        <label style={labelStyle}>Category</label>
                        <select value={itemForm.category} onChange={e => setItemForm(f => ({ ...f, category: e.target.value }))} style={inputStyle}>
                          {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                        </select>
                      </div>
                      <div>
                        <label style={labelStyle}>Stock Qty</label>
                        <input required type="number" value={itemForm.stock} onChange={e => setItemForm(f => ({ ...f, stock: e.target.value }))} style={inputStyle} />
                      </div>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.75rem" }}>
                      <div>
                        <label style={labelStyle}>Daily Price ($)</label>
                        <input required type="number" step="0.01" value={itemForm.price} onChange={e => setItemForm(f => ({ ...f, price: e.target.value }))} style={inputStyle} />
                      </div>
                      <div>
                        <label style={labelStyle}>Deposit ($)</label>
                        <input type="number" step="0.01" value={itemForm.depositAmount} onChange={e => setItemForm(f => ({ ...f, depositAmount: e.target.value }))} style={inputStyle} />
                      </div>
                      <div>
                        <label style={labelStyle}>Delivery Fee ($)</label>
                        <input type="number" step="0.01" value={itemForm.deliveryFee} onChange={e => setItemForm(f => ({ ...f, deliveryFee: e.target.value }))} style={inputStyle} />
                      </div>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                      <div>
                        <label style={labelStyle}>Rating</label>
                        <input type="number" step="0.1" min="1" max="5" value={itemForm.rating} onChange={e => setItemForm(f => ({ ...f, rating: e.target.value }))} style={inputStyle} />
                      </div>
                      <div>
                        <label style={labelStyle}># Reviews</label>
                        <input type="number" value={itemForm.reviews} onChange={e => setItemForm(f => ({ ...f, reviews: e.target.value }))} style={inputStyle} />
                      </div>
                    </div>

                    <div>
                      <label style={labelStyle}>Description</label>
                      <textarea rows={3} value={itemForm.description} onChange={e => setItemForm(f => ({ ...f, description: e.target.value }))} style={{ ...inputStyle, resize: "none" }} />
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                      <div>
                        <label style={labelStyle}>Dimensions</label>
                        <input type="text" value={itemForm.dimensions} onChange={e => setItemForm(f => ({ ...f, dimensions: e.target.value }))} style={inputStyle} />
                      </div>
                      <div>
                        <label style={labelStyle}>Capacity</label>
                        <input type="text" value={itemForm.capacity} onChange={e => setItemForm(f => ({ ...f, capacity: e.target.value }))} style={inputStyle} />
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "#1a1a1a", borderRadius: "0.625rem", padding: "0.75rem 1rem", border: "1px solid rgba(255,255,255,0.08)" }}>
                      <div>
                        <p style={{ color: "#ffffff", fontWeight: 600, fontSize: "0.85rem", margin: 0 }}>Available for rent</p>
                        <p style={{ color: "rgba(255,255,255,0.4)", fontSize: "0.7rem", margin: 0 }}>Show on public website</p>
                      </div>
                      <Toggle checked={itemForm.availability} onChange={v => setItemForm(f => ({ ...f, availability: v }))} />
                    </div>

                    <button type="submit" disabled={loading} style={{ width: "100%", padding: "0.8rem", borderRadius: "0.625rem", background: "linear-gradient(135deg, var(--accent-color), var(--accent-light))", border: "none", color: "#000", fontWeight: 800, fontSize: "0.85rem", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem" }}>
                      <Save size={15} />{loading ? "Saving…" : (isCreating ? "Create Item" : "Save Changes")}
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}

          {/* ── CATEGORIES TAB ───────────────────────────────────────────── */}
          {activeTab === "categories" && (
            <div style={{ display: "grid", gridTemplateColumns: (editingCat || isCreatingCat) && !isMobile ? "1fr 360px" : "1fr", gap: "1.5rem", alignItems: "flex-start" }}>
              <div style={cardStyle}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
                  <div>
                    <h3 style={{ fontSize: "1rem", fontWeight: 700, color: "#ffffff", margin: 0 }}>Categories ({categories.length})</h3>
                    <p style={{ color: "rgba(255,255,255,0.4)", fontSize: "0.75rem", marginTop: "0.25rem" }}>
                      Drag or use arrows to reorder. Changes reflect on public site.
                    </p>
                  </div>
                  <button onClick={startCreateCat} style={{ padding: "0.55rem 1.1rem", borderRadius: "0.5rem", background: "var(--accent-color)", border: "none", color: "#000", fontWeight: 700, fontSize: "0.8rem", cursor: "pointer", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                    <Plus size={14} />Add Category
                  </button>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                  {categories.map((cat, idx) => {
                    const itemCount = inventory.filter(i => i.category === cat.name).length;
                    return (
                      <div key={cat.id} style={{ display: "flex", alignItems: "center", gap: "1rem", padding: "1rem 1.25rem", borderRadius: "0.875rem", background: editingCat?.id === cat.id ? "rgba(var(--accent-rgb),0.08)" : "rgba(255,255,255,0.02)", border: `1px solid ${editingCat?.id === cat.id ? "rgba(var(--accent-rgb),0.3)" : "rgba(255,255,255,0.05)"}`, transition: "all 0.15s" }}>
                        {/* Order controls */}
                        <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                          <button onClick={() => moveCat(cat.id, "up")} disabled={idx === 0} style={{ background: "transparent", border: "none", color: idx === 0 ? "rgba(255,255,255,0.15)" : "rgba(255,255,255,0.5)", cursor: idx === 0 ? "default" : "pointer", padding: "2px", display: "flex" }}><ArrowUp size={12} /></button>
                          <button onClick={() => moveCat(cat.id, "down")} disabled={idx === categories.length - 1} style={{ background: "transparent", border: "none", color: idx === categories.length - 1 ? "rgba(255,255,255,0.15)" : "rgba(255,255,255,0.5)", cursor: idx === categories.length - 1 ? "default" : "pointer", padding: "2px", display: "flex" }}><ArrowDown size={12} /></button>
                        </div>

                        {/* Icon badge */}
                        <div style={{ width: "40px", height: "40px", borderRadius: "0.75rem", background: "rgba(var(--accent-rgb),0.1)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--accent-color)", flexShrink: 0 }}>
                          <Tag size={18} />
                        </div>

                        {/* Info */}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                            <p style={{ fontWeight: 700, color: "#ffffff", fontSize: "0.9rem", margin: 0 }}>{cat.name}</p>
                            {cat.featured && <Badge label="Featured" color="gold" />}
                          </div>
                          <p style={{ color: "rgba(255,255,255,0.4)", fontSize: "0.72rem", margin: 0 }}>icon: {cat.icon} · {itemCount} item{itemCount !== 1 ? "s" : ""}</p>
                        </div>

                        {/* Actions */}
                        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                          <button onClick={() => startEditCat(cat)} style={{ background: "rgba(var(--accent-rgb),0.1)", border: "1px solid rgba(var(--accent-rgb),0.2)", color: "var(--accent-color)", borderRadius: "0.375rem", padding: "0.4rem", cursor: "pointer", display: "flex" }} title="Edit">
                            <Edit size={14} />
                          </button>
                          {catDeleteConfirm === cat.id ? (
                            <>
                              <button onClick={() => handleDeleteCat(cat.id)} style={{ background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.3)", color: "#ef4444", borderRadius: "0.375rem", padding: "0.4rem 0.65rem", cursor: "pointer", fontSize: "0.7rem", fontWeight: 700 }}>Delete</button>
                              <button onClick={() => setCatDeleteConfirm(null)} style={{ background: "transparent", border: "1px solid rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.4)", borderRadius: "0.375rem", padding: "0.4rem", cursor: "pointer", display: "flex" }}><X size={14} /></button>
                            </>
                          ) : (
                            <button onClick={() => setCatDeleteConfirm(cat.id)} style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.15)", color: "#ef4444", borderRadius: "0.375rem", padding: "0.4rem", cursor: "pointer", display: "flex" }} title="Delete">
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Category Editor */}
              {(editingCat || isCreatingCat) && (
                <div style={{
                  ...cardStyle,
                  border: "1px solid rgba(var(--accent-rgb),0.25)",
                  position: isMobile ? "static" : "sticky",
                  top: isMobile ? undefined : "80px"
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
                    <h3 style={{ fontSize: "0.95rem", fontWeight: 700, color: "var(--accent-color)", margin: 0 }}>
                      {isCreatingCat ? "New Category" : `Edit "${editingCat?.name}"`}
                    </h3>
                    <button onClick={() => { setEditingCat(null); setIsCreatingCat(false); }} style={{ background: "transparent", border: "none", color: "rgba(255,255,255,0.4)", cursor: "pointer", display: "flex" }}><X size={18} /></button>
                  </div>

                  <form onSubmit={handleSaveCat} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                    <div>
                      <label style={labelStyle}>Category Name</label>
                      <input required type="text" value={catForm.name} onChange={e => setCatForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Water Slides" style={inputStyle} />
                    </div>

                    <div>
                      <label style={labelStyle}>Icon Key</label>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.5rem", marginBottom: "0.5rem" }}>
                        {ICON_OPTIONS.map(ico => (
                          <button
                            key={ico.key} type="button"
                            onClick={() => setCatForm(f => ({ ...f, icon: ico.key }))}
                            style={{ padding: "0.5rem 0.25rem", borderRadius: "0.5rem", border: `1px solid ${catForm.icon === ico.key ? "var(--accent-color)" : "rgba(255,255,255,0.08)"}`, background: catForm.icon === ico.key ? "rgba(var(--accent-rgb),0.15)" : "rgba(255,255,255,0.02)", color: catForm.icon === ico.key ? "var(--accent-color)" : "rgba(255,255,255,0.55)", fontSize: "0.62rem", fontWeight: 600, cursor: "pointer", textAlign: "center" }}
                          >
                            <Tag size={14} style={{ display: "block", margin: "0 auto 0.25rem" }} />
                            {ico.label}
                          </button>
                        ))}
                      </div>
                      <p style={{ color: "rgba(255,255,255,0.35)", fontSize: "0.68rem" }}>Selected: <strong style={{ color: "var(--accent-color)" }}>{catForm.icon}</strong></p>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "#1a1a1a", borderRadius: "0.625rem", padding: "0.75rem 1rem", border: "1px solid rgba(255,255,255,0.08)" }}>
                      <div>
                        <p style={{ color: "#ffffff", fontWeight: 600, fontSize: "0.85rem", margin: 0 }}>Featured Category</p>
                        <p style={{ color: "rgba(255,255,255,0.4)", fontSize: "0.7rem", margin: 0 }}>Show prominently on homepage</p>
                      </div>
                      <Toggle checked={catForm.featured} onChange={v => setCatForm(f => ({ ...f, featured: v }))} />
                    </div>

                    <button type="submit" disabled={loading} style={{ width: "100%", padding: "0.8rem", borderRadius: "0.625rem", background: "linear-gradient(135deg, var(--accent-color), var(--accent-light))", border: "none", color: "#000", fontWeight: 800, fontSize: "0.85rem", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem" }}>
                      <Save size={15} />{loading ? "Saving…" : (isCreatingCat ? "Create Category" : "Save Changes")}
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}

          {/* ── BOOKINGS TAB ─────────────────────────────────────────────── */}
          {activeTab === "bookings" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
              {/* Controls */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
                <h3 style={{ fontSize: "1.25rem", fontWeight: 800, color: "#ffffff", margin: 0 }}>
                  Customer Bookings & Quotes ({bookings.length})
                </h3>
                <button
                  onClick={() => {
                    setIsCreatingBooking(!isCreatingBooking);
                    if (!bookingForm.itemId && inventory.length > 0) {
                      setBookingForm(f => ({ ...f, itemId: inventory[0].id }));
                    }
                  }}
                  style={{
                    padding: "0.5rem 1rem",
                    borderRadius: "0.5rem",
                    background: "rgba(var(--accent-rgb),0.1)",
                    border: "1px solid rgba(var(--accent-rgb),0.25)",
                    color: "var(--accent-color)",
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    cursor: "pointer",
                    transition: "all 0.2s"
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.background = "var(--accent-color)";
                    e.currentTarget.style.color = "#000";
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.background = "rgba(var(--accent-rgb),0.1)";
                    e.currentTarget.style.color = "var(--accent-color)";
                  }}
                >
                  {isCreatingBooking ? "Close Form" : "Block Dates / Offline Booking"}
                </button>
              </div>

              {/* Offline Booking Form */}
              {isCreatingBooking && (
                <div style={{ ...cardStyle, border: "1px solid rgba(var(--accent-rgb),0.25)" }}>
                  <h4 style={{ fontSize: "0.95rem", fontWeight: 800, color: "var(--accent-color)", marginBottom: "1.25rem" }}>
                    Create Offline Booking or Block Equipment
                  </h4>
                  <form onSubmit={handleCreateBooking} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1rem" }}>
                      <div>
                        <label style={{ fontSize: "0.72rem", color: "rgba(255,255,255,0.5)", fontWeight: 700, textTransform: "uppercase", display: "block", marginBottom: "0.35rem" }}>Rental Item</label>
                        <select
                          value={bookingForm.itemId}
                          onChange={e => setBookingForm({ ...bookingForm, itemId: e.target.value })}
                          style={inputStyle}
                          required
                        >
                          <option value="" disabled>Select an Item</option>
                          {inventory.map(item => (
                            <option key={item.id} value={item.id}>
                              {item.title} ({item.category})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label style={{ fontSize: "0.72rem", color: "rgba(255,255,255,0.5)", fontWeight: 700, textTransform: "uppercase", display: "block", marginBottom: "0.35rem" }}>Quantity to Block/Book</label>
                        <input
                          type="number"
                          min="1"
                          value={bookingForm.quantity}
                          onChange={e => setBookingForm({ ...bookingForm, quantity: e.target.value })}
                          style={inputStyle}
                          required
                        />
                      </div>

                      <div>
                        <label style={{ fontSize: "0.72rem", color: "rgba(255,255,255,0.5)", fontWeight: 700, textTransform: "uppercase", display: "block", marginBottom: "0.35rem" }}>Event / Block Date</label>
                        <input
                          type="date"
                          value={bookingForm.date}
                          onChange={e => setBookingForm({ ...bookingForm, date: e.target.value })}
                          style={inputStyle}
                          required
                        />
                      </div>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1rem" }}>
                      <div>
                        <label style={{ fontSize: "0.72rem", color: "rgba(255,255,255,0.5)", fontWeight: 700, textTransform: "uppercase", display: "block", marginBottom: "0.35rem" }}>Customer Name</label>
                        <input
                          type="text"
                          value={bookingForm.customerName}
                          onChange={e => setBookingForm({ ...bookingForm, customerName: e.target.value })}
                          style={inputStyle}
                          required
                        />
                      </div>

                      <div>
                        <label style={{ fontSize: "0.72rem", color: "rgba(255,255,255,0.5)", fontWeight: 700, textTransform: "uppercase", display: "block", marginBottom: "0.35rem" }}>Customer Email</label>
                        <input
                          type="email"
                          value={bookingForm.customerEmail}
                          onChange={e => setBookingForm({ ...bookingForm, customerEmail: e.target.value })}
                          style={inputStyle}
                          required
                        />
                      </div>

                      <div>
                        <label style={{ fontSize: "0.72rem", color: "rgba(255,255,255,0.5)", fontWeight: 700, textTransform: "uppercase", display: "block", marginBottom: "0.35rem" }}>Customer Phone</label>
                        <input
                          type="text"
                          value={bookingForm.customerPhone}
                          onChange={e => setBookingForm({ ...bookingForm, customerPhone: e.target.value })}
                          style={inputStyle}
                          required
                        />
                      </div>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1rem" }}>
                      <div>
                        <label style={{ fontSize: "0.72rem", color: "rgba(255,255,255,0.5)", fontWeight: 700, textTransform: "uppercase", display: "block", marginBottom: "0.35rem" }}>Booking Type</label>
                        <select
                          value={bookingForm.eventType}
                          onChange={e => setBookingForm({ ...bookingForm, eventType: e.target.value })}
                          style={inputStyle}
                          required
                        >
                          <option value="Offline Block">Offline Block / Maintenance</option>
                          <option value="Offline Booking">Manual Offline Booking</option>
                          <option value="Wedding">Wedding</option>
                          <option value="Graduation">Graduation</option>
                          <option value="Birthday Party">Birthday Party</option>
                          <option value="Corporate Event">Corporate Event</option>
                          <option value="Other">Other Event</option>
                        </select>
                      </div>

                      <div>
                        <label style={{ fontSize: "0.72rem", color: "rgba(255,255,255,0.5)", fontWeight: 700, textTransform: "uppercase", display: "block", marginBottom: "0.35rem" }}>Event Location</label>
                        <input
                          type="text"
                          value={bookingForm.eventLocation}
                          onChange={e => setBookingForm({ ...bookingForm, eventLocation: e.target.value })}
                          style={inputStyle}
                        />
                      </div>

                      <div>
                        <label style={{ fontSize: "0.72rem", color: "rgba(255,255,255,0.5)", fontWeight: 700, textTransform: "uppercase", display: "block", marginBottom: "0.35rem" }}>Discount ($)</label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder="0.00"
                          value={bookingForm.discount}
                          onChange={e => setBookingForm({ ...bookingForm, discount: e.target.value })}
                          style={inputStyle}
                        />
                      </div>
                    </div>

                    <div>
                      <label style={{ fontSize: "0.72rem", color: "rgba(255,255,255,0.5)", fontWeight: 700, textTransform: "uppercase", display: "block", marginBottom: "0.35rem" }}>Notes / Internal Memo</label>
                      <textarea
                        value={bookingForm.notes}
                        onChange={e => setBookingForm({ ...bookingForm, notes: e.target.value })}
                        style={{ ...inputStyle, minHeight: "80px", resize: "vertical" }}
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      style={{
                        padding: "0.8rem",
                        borderRadius: "0.625rem",
                        background: "linear-gradient(135deg, var(--accent-color), var(--accent-light))",
                        border: "none",
                        color: "#000",
                        fontWeight: 800,
                        fontSize: "0.85rem",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "0.5rem",
                        marginTop: "0.5rem"
                      }}
                    >
                      {loading ? "Creating..." : "Save Offline Booking / Block"}
                    </button>
                  </form>
                </div>
              )}

              {/* Bookings List Card */}
              <div style={cardStyle}>
                {bookings.length === 0 ? (
                  <p style={{ color: "rgba(255,255,255,0.35)", fontSize: "0.9rem", textAlign: "center", padding: "3rem" }}>No bookings in the database.</p>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                    {bookings.map(booking => (
                    <div key={booking.id} style={{ border: "1px solid rgba(255,255,255,0.06)", borderRadius: "0.875rem", background: "#161616", padding: "1.25rem" }}>
                      {/* Header */}
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", marginBottom: "1rem", paddingBottom: "0.75rem", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                          <span style={{ fontSize: "0.78rem", color: "var(--accent-color)", fontWeight: 800 }}>{booking.id}</span>
                          {/* Status selector */}
                          <select
                            value={booking.status || "pending"}
                            onChange={e => handleUpdateBookingStatus(booking.id, e.target.value)}
                            style={{ ...inputStyle, width: "auto", padding: "0.2rem 0.5rem", fontSize: "0.72rem", background: "transparent", borderColor: "rgba(255,255,255,0.1)" }}
                          >
                            <option value="pending">Pending</option>
                            <option value="confirmed">Confirmed</option>
                            <option value="preparing">Preparing</option>
                            <option value="delivered">Delivered &amp; Setup</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                          <Badge 
                            label={booking.status || "pending"} 
                            color={
                              booking.status === "confirmed" ? "green" : 
                              booking.status === "preparing" ? "blue" : 
                              booking.status === "delivered" ? "purple" : 
                              booking.status === "cancelled" ? "red" : "gold"
                            } 
                          />
                          <Badge 
                            label={
                              booking.paymentStatus === "fully_paid" ? "Paid" :
                              booking.paymentStatus === "deposit_paid" ? "Deposit Paid" : "Unpaid"
                            } 
                            color={
                              booking.paymentStatus === "fully_paid" ? "green" :
                              booking.paymentStatus === "deposit_paid" ? "blue" : "red"
                            } 
                          />
                        </div>
                        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                          <span style={{ fontSize: "0.72rem", color: "rgba(255,255,255,0.35)" }}>{new Date(booking.submittedAt).toLocaleDateString()}</span>
                          <Link href={`/portal/invoice?id=${booking.id}&passcode=${encodeURIComponent(getCode())}`} target="_blank" style={{ display: "flex", alignItems: "center", gap: "0.3rem", padding: "0.35rem 0.75rem", border: "1px solid rgba(var(--accent-rgb),0.25)", borderRadius: "0.375rem", color: "var(--accent-color)", fontSize: "0.72rem", textDecoration: "none", fontWeight: 600 }}>
                            <Eye size={12} />Invoice
                          </Link>
                          <button
                            onClick={() => setActiveChatBookingId(booking.id)}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "0.3rem",
                              padding: "0.35rem 0.75rem",
                              border: booking.hasUnreadMessages 
                                ? "1px solid rgba(16,185,129,0.7)" 
                                : "1px solid rgba(16,185,129,0.25)",
                              borderRadius: "0.375rem",
                              color: "#10b981",
                              background: booking.hasUnreadMessages 
                                ? "rgba(16,185,129,0.15)" 
                                : "rgba(16,185,129,0.05)",
                              fontSize: "0.72rem",
                              fontWeight: 600,
                              cursor: "pointer",
                              position: "relative",
                              boxShadow: booking.hasUnreadMessages 
                                ? "0 0 8px rgba(16,185,129,0.4)" 
                                : "none",
                              animation: booking.hasUnreadMessages 
                                ? "chatPulse 2s infinite ease-in-out" 
                                : "none"
                            }}
                          >
                            {booking.hasUnreadMessages && (
                              <style>{`
                                @keyframes chatPulse {
                                  0% { box-shadow: 0 0 4px rgba(16,185,129,0.2); }
                                  50% { box-shadow: 0 0 12px rgba(16,185,129,0.6); border-color: rgba(16,185,129,0.9); }
                                  100% { box-shadow: 0 0 4px rgba(16,185,129,0.2); }
                                }
                              `}</style>
                            )}
                            <Mail size={12} />
                            <span>Chat</span>
                            {booking.hasUnreadMessages && (
                              <span style={{
                                width: "6px",
                                height: "6px",
                                borderRadius: "50%",
                                background: "#10b981",
                                position: "absolute",
                                top: "-2px",
                                right: "-2px",
                                boxShadow: "0 0 6px #10b981"
                              }} />
                            )}
                          </button>
                          {bookingDeleteConfirm === booking.id ? (
                            <>
                              <button onClick={() => handleDeleteBooking(booking.id)} style={{ padding: "0.35rem 0.6rem", borderRadius: "0.375rem", background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.3)", color: "#ef4444", fontSize: "0.7rem", fontWeight: 700, cursor: "pointer" }}>Delete</button>
                              <button onClick={() => setBookingDeleteConfirm(null)} style={{ background: "transparent", border: "1px solid rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.4)", borderRadius: "0.375rem", padding: "0.35rem", cursor: "pointer", display: "flex" }}><X size={14} /></button>
                            </>
                          ) : (
                            <button onClick={() => setBookingDeleteConfirm(booking.id)} style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.15)", color: "#ef4444", borderRadius: "0.375rem", padding: "0.375rem", cursor: "pointer", display: "flex" }} title="Delete booking">
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Details grid */}
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "1rem" }}>
                        <div>
                          <p style={{ fontSize: "0.68rem", color: "var(--accent-color)", fontWeight: 700, textTransform: "uppercase", marginBottom: "0.35rem" }}>Customer</p>
                          <p style={{ fontWeight: 700, color: "#ffffff", fontSize: "0.88rem", margin: 0 }}>{booking.customer.name}</p>
                          <a href={`mailto:${booking.customer.email}`} style={{ color: "rgba(255,255,255,0.6)", fontSize: "0.8rem", display: "block", textDecoration: "none" }}>{booking.customer.email}</a>
                          <a href={`tel:${booking.customer.phone}`} style={{ color: "rgba(255,255,255,0.6)", fontSize: "0.8rem", textDecoration: "none" }}>{booking.customer.phone}</a>
                        </div>
                        <div>
                          <p style={{ fontSize: "0.68rem", color: "var(--accent-color)", fontWeight: 700, textTransform: "uppercase", marginBottom: "0.35rem" }}>Event</p>
                          <p style={{ fontWeight: 700, color: "#ffffff", fontSize: "0.88rem", margin: 0 }}>{booking.event.type}</p>
                          <p style={{ color: "rgba(255,255,255,0.6)", fontSize: "0.8rem", margin: 0 }}>{booking.event.date} · {booking.event.guestCount} guests</p>
                          <p style={{ color: "rgba(255,255,255,0.6)", fontSize: "0.8rem", margin: 0 }}>{booking.event.location}</p>
                        </div>
                        <div>
                          <p style={{ fontSize: "0.68rem", color: "var(--accent-color)", fontWeight: 700, textTransform: "uppercase", marginBottom: "0.35rem" }}>
                            {booking.delivery.method === "pickup" ? "Fulfillment" : "Delivery"}
                          </p>
                          <p style={{ color: "rgba(255,255,255,0.8)", fontSize: "0.82rem", margin: 0, lineHeight: 1.5 }}>
                            {booking.delivery.method === "pickup" ? (
                              <span>Customer Pick Up</span>
                            ) : (
                              <>
                                {booking.delivery.address}<br />{booking.delivery.city}, VA {booking.delivery.zipCode}
                              </>
                            )}
                          </p>
                          <button
                            onClick={() => {
                              setOverrideDeliveryBooking(booking);
                              setOverrideDeliveryFeeVal(String(booking.delivery?.fee || 0));
                              setOverrideDeliveryReasonVal("");
                            }}
                            style={{
                              marginTop: "0.4rem",
                              fontSize: "0.72rem",
                              background: "rgba(var(--accent-rgb),0.12)",
                              border: "1px solid rgba(var(--accent-rgb),0.4)",
                              color: "var(--accent-color)",
                              borderRadius: "6px",
                              padding: "0.25rem 0.6rem",
                              cursor: "pointer",
                              fontWeight: 600,
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "0.3rem"
                            }}
                          >
                            <Edit size={11} /> Override Delivery Fee
                          </button>
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", alignItems: isMobile ? "flex-start" : "flex-end", justifyContent: "center", gap: "0.25rem" }}>
                          <p style={{ fontSize: "0.68rem", color: "rgba(255,255,255,0.4)", margin: 0, textAlign: "right" }}>
                            Subtotal: {fmt(booking.estimatedTotal + (booking.discount || 0) - (booking.delivery.fee || 0))}
                            {booking.delivery.method === "pickup" ? " (Pickup)" : ` (Delivery: +${fmt(booking.delivery.fee || 0)})`}
                            {booking.discount && booking.discount > 0 ? ` (Discount: -${fmt(booking.discount)})` : ""}
                          </p>
                          <p style={{ fontSize: "1.5rem", color: "var(--accent-color)", fontWeight: 900, margin: 0 }}>{fmt(booking.estimatedTotal)}</p>
                          <div style={{ margin: "0.1rem 0" }}>
                            <Badge
                              label={
                                booking.paymentStatus === "fully_paid" ? "Fully Paid" :
                                booking.paymentStatus === "deposit_paid" ? "Deposit Paid" : "Unpaid"
                              }
                              color={
                                booking.paymentStatus === "fully_paid" ? "green" :
                                booking.paymentStatus === "deposit_paid" ? "blue" : "red"
                              }
                            />
                          </div>
                          <p style={{ fontSize: "0.72rem", color: "rgba(255,255,255,0.4)", margin: 0 }}>{booking.paymentMethod}</p>
                        </div>
                      </div>

                      {/* Transaction Ledger & Record Payment */}
                      <div style={{ marginTop: "1.25rem", paddingTop: "1.25rem", borderTop: "1px solid rgba(255,255,255,0.06)" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
                          <h4 style={{ fontSize: "0.8rem", color: "var(--accent-color)", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em", margin: 0 }}>
                            💳 Transaction Ledger
                          </h4>
                          <button
                            onClick={() => setPaymentRecordingBookingId(booking.id)}
                            style={{
                              padding: "0.35rem 0.75rem",
                              borderRadius: "0.375rem",
                              background: "rgba(16,185,129,0.1)",
                              border: "1px solid rgba(16,185,129,0.25)",
                              color: "#10b981",
                              fontSize: "0.72rem",
                              fontWeight: 700,
                              cursor: "pointer",
                              transition: "all 0.15s ease",
                            }}
                            onMouseEnter={e => {
                              e.currentTarget.style.background = "#10b981";
                              e.currentTarget.style.color = "#000";
                            }}
                            onMouseLeave={e => {
                              e.currentTarget.style.background = "rgba(16,185,129,0.1)";
                              e.currentTarget.style.color = "#10b981";
                            }}
                          >
                            Record Payment
                          </button>
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: "1.5rem" }}>
                          {/* Ledger Table / List */}
                          <div style={{ background: "#111111", border: "1px solid rgba(255,255,255,0.04)", borderRadius: "0.5rem", padding: "0.75rem" }}>
                            {(!booking.payments || booking.payments.length === 0) ? (
                              <p style={{ color: "rgba(255,255,255,0.3)", fontSize: "0.78rem", margin: 0 }}>No payments recorded for this booking.</p>
                            ) : (
                              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.75rem" }}>
                                <thead>
                                  <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.4)", textAlign: "left" }}>
                                    <th style={{ padding: "0.3rem 0" }}>Date</th>
                                    <th style={{ padding: "0.3rem 0" }}>Method</th>
                                    <th style={{ padding: "0.3rem 0" }}>ID</th>
                                    <th style={{ padding: "0.3rem 0", textAlign: "right" }}>Amount</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {booking.payments.map((p, index) => (
                                    <tr key={p.id || index} style={{ borderBottom: index < (booking.payments?.length || 0) - 1 ? "1px solid rgba(255,255,255,0.03)" : "none" }}>
                                      <td style={{ padding: "0.4rem 0", color: "rgba(255,255,255,0.5)" }}>
                                        {new Date(p.timestamp).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                                      </td>
                                      <td style={{ padding: "0.4rem 0", color: "#ffffff", fontWeight: 600 }}>{p.method}</td>
                                      <td style={{ padding: "0.4rem 0", fontFamily: "monospace", color: "rgba(255,255,255,0.3)", fontSize: "0.68rem" }}>
                                        {p.id.length > 10 ? p.id.substring(0, 8) + "..." : p.id}
                                      </td>
                                      <td style={{ padding: "0.4rem 0", textAlign: "right", color: "#10b981", fontWeight: 700 }}>
                                        {fmt(p.amount)}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            )}
                          </div>

                          {/* Balance Summary */}
                          <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem", justifyContent: "center" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem" }}>
                              <span style={{ color: "rgba(255,255,255,0.4)" }}>Estimated Total:</span>
                              <span style={{ color: "#ffffff", fontWeight: 600 }}>{fmt(booking.estimatedTotal)}</span>
                            </div>
                            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem" }}>
                              <span style={{ color: "rgba(255,255,255,0.4)" }}>Amount Paid:</span>
                              <span style={{ color: "#10b981", fontWeight: 700 }}>{fmt(booking.amountPaid || 0)}</span>
                            </div>
                            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem", borderTop: "1px dashed rgba(255,255,255,0.1)", paddingTop: "0.4rem", marginTop: "0.2rem" }}>
                              <span style={{ color: "var(--accent-color)", fontWeight: 700 }}>Outstanding Balance:</span>
                              <span style={{ color: (booking.estimatedTotal - (booking.amountPaid || 0)) <= 0 ? "#10b981" : "#ef4444", fontWeight: 800 }}>
                                {fmt(Math.max(0, booking.estimatedTotal - (booking.amountPaid || 0)))}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {booking.notes && (
                        <div style={{ marginTop: "0.75rem", padding: "0.625rem 0.875rem", borderLeft: "3px solid var(--accent-color)", background: "rgba(var(--accent-rgb),0.05)", borderRadius: "0 0.375rem 0.375rem 0" }}>
                          <p style={{ fontSize: "0.8rem", color: "rgba(255,255,255,0.6)", margin: 0 }}><strong style={{ color: "rgba(255,255,255,0.8)" }}>Notes:</strong> {booking.notes}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {overrideDeliveryBooking && (
          <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: "1rem" }}>
            <div style={{ background: "#18181c", border: "1px solid var(--accent-color)", borderRadius: "14px", padding: "1.5rem", width: "100%", maxWidth: "450px" }}>
              <h4 style={{ margin: "0 0 0.5rem 0", color: "var(--accent-color)", fontSize: "1.1rem" }}>Override Delivery Fee</h4>
              <p style={{ fontSize: "0.85rem", color: "rgba(255,255,255,0.6)", marginBottom: "1rem" }}>
                Booking: <strong style={{ color: "#fff" }}>{overrideDeliveryBooking.id}</strong> ({overrideDeliveryBooking.customer.name})
              </p>

              <form onSubmit={handleSaveDeliveryOverride} style={{ display: "flex", flexDirection: "column", gap: "1rem", fontSize: "0.85rem" }}>
                <label>Delivery Fee ($):
                  <input
                    type="number"
                    step="0.01"
                    value={overrideDeliveryFeeVal}
                    onChange={e => setOverrideDeliveryFeeVal(e.target.value)}
                    style={{ width: "100%", padding: "0.6rem", borderRadius: "6px", background: "rgba(0,0,0,0.5)", border: "1px solid rgba(255,255,255,0.2)", color: "#fff", marginTop: "0.2rem" }}
                  />
                </label>
                <label>Override Reason (Recorded in Audit & Notes):
                  <input
                    type="text"
                    placeholder="e.g. Special customer discount or manual mileage adjustment"
                    value={overrideDeliveryReasonVal}
                    onChange={e => setOverrideDeliveryReasonVal(e.target.value)}
                    style={{ width: "100%", padding: "0.6rem", borderRadius: "6px", background: "rgba(0,0,0,0.5)", border: "1px solid rgba(255,255,255,0.2)", color: "#fff", marginTop: "0.2rem" }}
                  />
                </label>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem", marginTop: "0.5rem" }}>
                  <button type="button" onClick={() => setOverrideDeliveryBooking(null)} style={{ background: "rgba(255,255,255,0.1)", border: "none", color: "#fff", borderRadius: "6px", padding: "0.5rem 1rem", cursor: "pointer" }}>Cancel</button>
                  <button type="submit" disabled={savingDeliveryOverride} style={{ background: "var(--accent-color)", color: "#000", border: "none", borderRadius: "6px", padding: "0.5rem 1rem", fontWeight: "700", cursor: "pointer" }}>Save Delivery Fee</button>
                </div>
              </form>
            </div>
          </div>
        )}

          {/* ── SITE CONTENT TAB ─────────────────────────────────────────── */}
          {activeTab === "content" && contentForm && (
            <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem", maxWidth: "800px" }}>
              {/* Header & Save All Action */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
                <div>
                  <h2 style={{ fontSize: "1.1rem", fontWeight: 800, color: "#ffffff", margin: 0 }}>Site Content & Copy Editor</h2>
                  <p style={{ color: "rgba(255,255,255,0.45)", fontSize: "0.78rem", margin: 0 }}>Edit text, headlines, and details across the website sections below.</p>
                </div>
                <button
                  onClick={() => handleSaveContent("all")}
                  disabled={savingSection !== null}
                  style={{
                    padding: "0.6rem 1.25rem",
                    borderRadius: "0.5rem",
                    background: "linear-gradient(135deg, var(--accent-color) 0%, #AA7C11 100%)",
                    border: "none",
                    color: "#000",
                    fontWeight: 800,
                    fontSize: "0.82rem",
                    cursor: savingSection !== null ? "not-allowed" : "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "0.5rem",
                    opacity: savingSection !== null ? 0.7 : 1,
                  }}
                >
                  <Save size={15} />
                  {savingSection === "all" ? "Saving All Sections…" : "Save All Sections"}
                </button>
              </div>

              {/* Hero */}
              <div style={cardStyle}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
                  <h3 style={{ fontSize: "0.95rem", fontWeight: 700, color: "var(--accent-color)", margin: 0 }}>🦸 Hero Section</h3>
                  <button onClick={() => handleSaveContent("hero")} disabled={savingSection !== null} style={{ padding: "0.5rem 1.1rem", borderRadius: "0.5rem", background: "var(--accent-color)", border: "none", color: "#000", fontWeight: 700, fontSize: "0.78rem", cursor: savingSection !== null ? "not-allowed" : "pointer", display: "flex", alignItems: "center", gap: "0.4rem", opacity: savingSection !== null && savingSection !== "hero" ? 0.6 : 1 }}>
                    <Save size={13} />{savingSection === "hero" ? "Saving Hero…" : "Save Hero"}
                  </button>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                  <div><label style={labelStyle}>Badge Text</label><input type="text" value={contentForm.hero.badge} onChange={e => setContentForm(f => f ? { ...f, hero: { ...f.hero, badge: e.target.value } } : f)} style={inputStyle} /></div>
                  <div><label style={labelStyle}>Headline</label><input type="text" value={contentForm.hero.headline} onChange={e => setContentForm(f => f ? { ...f, hero: { ...f.hero, headline: e.target.value } } : f)} style={inputStyle} /></div>
                  <div><label style={labelStyle}>Subheadline</label><textarea rows={3} value={contentForm.hero.subheadline} onChange={e => setContentForm(f => f ? { ...f, hero: { ...f.hero, subheadline: e.target.value } } : f)} style={{ ...inputStyle, resize: "none" }} /></div>
                  <div>
                    <label style={labelStyle}>Trust Pillars</label>
                    {(() => {
                      const pillars: Array<{ value: string; label: string }> = Array.isArray(contentForm.hero.trustPillars)
                        ? contentForm.hero.trustPillars
                        : Object.values(contentForm.hero.trustPillars || {});
                      return pillars.map((pillar, i) => (
                        <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: "0.5rem", marginBottom: "0.5rem" }}>
                          <input type="text" placeholder="Value (e.g. 100%)" value={pillar.value} onChange={e => { const p = [...pillars]; p[i] = { ...p[i], value: e.target.value }; setContentForm(f => f ? { ...f, hero: { ...f.hero, trustPillars: p } } : f); }} style={{ ...inputStyle, fontSize: "0.82rem" }} />
                          <input type="text" placeholder="Label (e.g. Sanitised Equipment)" value={pillar.label} onChange={e => { const p = [...pillars]; p[i] = { ...p[i], label: e.target.value }; setContentForm(f => f ? { ...f, hero: { ...f.hero, trustPillars: p } } : f); }} style={{ ...inputStyle, fontSize: "0.82rem" }} />
                        </div>
                      ));
                    })()}
                  </div>
                </div>
              </div>

              {/* Stats */}
              <div style={cardStyle}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
                  <h3 style={{ fontSize: "0.95rem", fontWeight: 700, color: "var(--accent-color)", margin: 0 }}>📊 Stats Bar</h3>
                  <button onClick={() => handleSaveContent("stats")} disabled={savingSection !== null} style={{ padding: "0.5rem 1.1rem", borderRadius: "0.5rem", background: "var(--accent-color)", border: "none", color: "#000", fontWeight: 700, fontSize: "0.78rem", cursor: savingSection !== null ? "not-allowed" : "pointer", display: "flex", alignItems: "center", gap: "0.4rem", opacity: savingSection !== null && savingSection !== "stats" ? 0.6 : 1 }}>
                    <Save size={13} />{savingSection === "stats" ? "Saving Stats…" : "Save Stats"}
                  </button>
                </div>
                {(() => {
                  const statsItems: Array<{ value: string; label: string; suffix?: string }> = Array.isArray(contentForm.stats)
                    ? contentForm.stats
                    : Object.values(contentForm.stats || {});
                  return statsItems.map((stat, i) => (
                    <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 2fr 1fr", gap: "0.5rem", marginBottom: "0.5rem" }}>
                      <input type="text" placeholder="Value" value={stat.value} onChange={e => { const s = [...statsItems]; s[i] = { ...s[i], value: e.target.value }; setContentForm(f => f ? { ...f, stats: s } : f); }} style={{ ...inputStyle, fontSize: "0.82rem" }} />
                      <input type="text" placeholder="Label" value={stat.label} onChange={e => { const s = [...statsItems]; s[i] = { ...s[i], label: e.target.value }; setContentForm(f => f ? { ...f, stats: s } : f); }} style={{ ...inputStyle, fontSize: "0.82rem" }} />
                      <input type="text" placeholder="Suffix" value={stat.suffix || ""} onChange={e => { const s = [...statsItems]; s[i] = { ...s[i], suffix: e.target.value }; setContentForm(f => f ? { ...f, stats: s } : f); }} style={{ ...inputStyle, fontSize: "0.82rem" }} />
                    </div>
                  ));
                })()}
              </div>

              {/* Footer */}
              <div style={cardStyle}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
                  <h3 style={{ fontSize: "0.95rem", fontWeight: 700, color: "var(--accent-color)", margin: 0 }}>🦶 Footer Info</h3>
                  <button onClick={() => handleSaveContent("footer")} disabled={savingSection !== null} style={{ padding: "0.5rem 1.1rem", borderRadius: "0.5rem", background: "var(--accent-color)", border: "none", color: "#000", fontWeight: 700, fontSize: "0.78rem", cursor: savingSection !== null ? "not-allowed" : "pointer", display: "flex", alignItems: "center", gap: "0.4rem", opacity: savingSection !== null && savingSection !== "footer" ? 0.6 : 1 }}>
                    <Save size={13} />{savingSection === "footer" ? "Saving Footer…" : "Save Footer"}
                  </button>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                  {[
                    { label: "Phone", key: "phone", icon: "📞" },
                    { label: "Email", key: "email", icon: "✉️" },
                    { label: "Address", key: "address", icon: "📍" },
                    { label: "Instagram URL", key: "instagramUrl", icon: "📸" },
                    { label: "Facebook URL", key: "facebookUrl", icon: "👥" },
                  ].map(field => (
                    <div key={field.key}>
                      <label style={labelStyle}>{field.icon} {field.label}</label>
                      <input type="text" value={(contentForm.footer as any)[field.key]} onChange={e => setContentForm(f => f ? { ...f, footer: { ...f.footer, [field.key]: e.target.value } } : f)} style={inputStyle} />
                    </div>
                  ))}
                </div>
              </div>

              {/* Navbar */}
              <div style={cardStyle}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
                  <h3 style={{ fontSize: "0.95rem", fontWeight: 700, color: "var(--accent-color)", margin: 0 }}>🧭 Navbar Text</h3>
                  <button onClick={() => handleSaveContent("navbar")} disabled={savingSection !== null} style={{ padding: "0.5rem 1.1rem", borderRadius: "0.5rem", background: "var(--accent-color)", border: "none", color: "#000", fontWeight: 700, fontSize: "0.78rem", cursor: savingSection !== null ? "not-allowed" : "pointer", display: "flex", alignItems: "center", gap: "0.4rem", opacity: savingSection !== null && savingSection !== "navbar" ? 0.6 : 1 }}>
                    <Save size={13} />{savingSection === "navbar" ? "Saving Navbar…" : "Save Navbar"}
                  </button>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                  <div><label style={labelStyle}>Rain-Check Text</label><textarea rows={2} value={contentForm.navbar.rainCheckText} onChange={e => setContentForm(f => f ? { ...f, navbar: { ...f.navbar, rainCheckText: e.target.value } } : f)} style={{ ...inputStyle, resize: "none" }} /></div>
                  <div><label style={labelStyle}>Dispatch Hours</label><input type="text" value={contentForm.navbar.dispatchHours} onChange={e => setContentForm(f => f ? { ...f, navbar: { ...f.navbar, dispatchHours: e.target.value } } : f)} style={inputStyle} /></div>
                </div>
              </div>

              {/* About Us / Discover Our Vision */}
              <div style={cardStyle}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
                  <h3 style={{ fontSize: "0.95rem", fontWeight: 700, color: "var(--accent-color)", margin: 0 }}>📖 About Us / Discover Our Vision</h3>
                  <button onClick={() => handleSaveContent("about")} disabled={savingSection !== null} style={{ padding: "0.5rem 1.1rem", borderRadius: "0.5rem", background: "var(--accent-color)", border: "none", color: "#000", fontWeight: 700, fontSize: "0.78rem", cursor: savingSection !== null ? "not-allowed" : "pointer", display: "flex", alignItems: "center", gap: "0.4rem", opacity: savingSection !== null && savingSection !== "about" ? 0.6 : 1 }}>
                    <Save size={13} />{savingSection === "about" ? "Saving About…" : "Save About"}
                  </button>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                  <div>
                    <label style={labelStyle}>Headline / Modal Title</label>
                    <input type="text" value={contentForm.about?.title || "Discover Our Vision"} onChange={e => setContentForm(f => f ? { ...f, about: { ...(f.about || { title: "Discover Our Vision", paragraph1: "", paragraph2: "" }), title: e.target.value } } : f)} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Main Overview & Story (Paragraph 1)</label>
                    <textarea rows={4} value={contentForm.about?.paragraph1 || ""} onChange={e => setContentForm(f => f ? { ...f, about: { ...(f.about || { title: "Discover Our Vision", paragraph1: "", paragraph2: "" }), paragraph1: e.target.value } } : f)} style={{ ...inputStyle, resize: "vertical" }} />
                  </div>
                  <div>
                    <label style={labelStyle}>Company Mission & Service Commitment (Paragraph 2)</label>
                    <textarea rows={4} value={contentForm.about?.paragraph2 || ""} onChange={e => setContentForm(f => f ? { ...f, about: { ...(f.about || { title: "Discover Our Vision", paragraph1: "", paragraph2: "" }), paragraph2: e.target.value } } : f)} style={{ ...inputStyle, resize: "vertical" }} />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── CUSTOM PAGES (MODULAR PAGE BUILDER) TAB ──────────────────── */}
          {activeTab === "pages" && (
            <PageBuilderAdmin
              getCode={getCode}
              notify={notify}
              onPagesCountChange={setPagesCount}
            />
          )}

          {/* ── SETTINGS TAB ─────────────────────────────────────────────── */}
          {activeTab === "settings" && (
            <div style={{ maxWidth: "600px" }}>
              <form onSubmit={handleSaveSettings} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                {/* Site Accent & Brand Color */}
                <div style={cardStyle}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.35rem" }}>
                    <Palette size={18} style={{ color: settings.accentColor || "#D4AF37" }} />
                    <h3 style={{ fontSize: "0.95rem", fontWeight: 700, color: settings.accentColor || "#D4AF37", margin: 0 }}>
                      Site Accent & Brand Color
                    </h3>
                  </div>
                  <p style={{ color: "rgba(255,255,255,0.45)", fontSize: "0.75rem", marginBottom: "1.25rem", lineHeight: 1.5 }}>
                    Customize the primary accent color across the entire site — including buttons, badges, price highlights, category pills, focus states, and decorative glows.
                  </p>

                  {/* Color Presets */}
                  <label style={labelStyle}>Quick Presets</label>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))", gap: "0.5rem", marginBottom: "1.25rem" }}>
                    {COLOR_PRESETS.map((preset) => {
                      const isSelected = (settings.accentColor || "#D4AF37").toLowerCase() === preset.hex.toLowerCase();
                      return (
                        <button
                          key={preset.hex}
                          type="button"
                          onClick={() => updateAccentColor(preset.hex)}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "0.5rem",
                            padding: "0.5rem 0.75rem",
                            background: isSelected ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.02)",
                            border: isSelected ? `2px solid ${preset.hex}` : "1px solid rgba(255,255,255,0.08)",
                            borderRadius: "0.5rem",
                            cursor: "pointer",
                            textAlign: "left",
                            transition: "all 0.15s ease",
                          }}
                        >
                          <span
                            style={{
                              width: "14px",
                              height: "14px",
                              borderRadius: "50%",
                              backgroundColor: preset.hex,
                              boxShadow: `0 0 8px ${preset.hex}40`,
                              flexShrink: 0,
                            }}
                          />
                          <span style={{ fontSize: "0.72rem", fontWeight: isSelected ? 800 : 500, color: isSelected ? "#fff" : "rgba(255,255,255,0.7)" }}>
                            {preset.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Custom Color Picker & Hex Input */}
                  <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap", padding: "1rem", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: "0.75rem", marginBottom: "1.25rem" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                      <input
                        type="color"
                        value={settings.accentColor || "#D4AF37"}
                        onChange={(e) => updateAccentColor(e.target.value)}
                        style={{
                          width: "44px",
                          height: "44px",
                          borderRadius: "0.5rem",
                          border: "2px solid rgba(255,255,255,0.2)",
                          cursor: "pointer",
                          background: "transparent",
                          padding: 0,
                        }}
                        title="Choose custom color"
                      />
                      <div>
                        <label style={{ ...labelStyle, marginBottom: "0.2rem" }}>Custom Hex Code</label>
                        <input
                          type="text"
                          value={settings.accentColor || "#D4AF37"}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val.startsWith("#") || val.length <= 7) {
                              updateAccentColor(val);
                            }
                          }}
                          placeholder="#D4AF37"
                          style={{
                            ...inputStyle,
                            width: "120px",
                            fontFamily: "monospace",
                            fontWeight: 700,
                            textTransform: "uppercase",
                            padding: "0.45rem 0.65rem",
                            fontSize: "0.85rem",
                          }}
                        />
                      </div>
                    </div>

                    <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <button
                        type="button"
                        onClick={() => {
                          updateAccentColor("#D4AF37");
                        }}
                        style={{
                          padding: "0.55rem 0.85rem",
                          borderRadius: "0.5rem",
                          background: "transparent",
                          border: "1px solid rgba(255,255,255,0.15)",
                          color: "rgba(255,255,255,0.7)",
                          fontSize: "0.72rem",
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        Reset to Gold
                      </button>

                      <button
                        type="button"
                        disabled={savingAccentColor}
                        onClick={() => handleSaveAccentColor()}
                        style={{
                          padding: "0.55rem 1.15rem",
                          borderRadius: "0.5rem",
                          background: "var(--accent-color, #D4AF37)",
                          border: "none",
                          color: "#0f0f0f",
                          fontSize: "0.75rem",
                          fontWeight: 800,
                          cursor: savingAccentColor ? "not-allowed" : "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "0.35rem",
                          boxShadow: "0 4px 14px rgba(0,0,0,0.4)",
                          transition: "all 0.15s ease",
                        }}
                      >
                        <Save size={13} />
                        {savingAccentColor ? "Saving..." : "Save Accent Color"}
                      </button>
                    </div>
                  </div>

                  {/* Live Interactive Preview */}
                  <div>
                    <label style={labelStyle}>Live Site Elements Preview</label>
                    <div
                      style={{
                        padding: "1.25rem",
                        background: "#0c0c0e",
                        border: `1px solid ${settings.accentColor || "#D4AF37"}33`,
                        borderRadius: "0.75rem",
                        display: "flex",
                        flexDirection: "column",
                        gap: "1rem",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem" }}>
                        <button
                          type="button"
                          style={{
                            background: settings.accentColor || "#D4AF37",
                            color: "#0f0f0f",
                            padding: "0.55rem 1.25rem",
                            borderRadius: "9999px",
                            fontWeight: 800,
                            fontSize: "0.7rem",
                            border: "none",
                            letterSpacing: "0.1em",
                            textTransform: "uppercase",
                            boxShadow: `0 4px 14px ${settings.accentColor || "#D4AF37"}40`,
                            cursor: "default",
                          }}
                        >
                          Book Now Button
                        </button>

                        <span
                          style={{
                            background: `${settings.accentColor || "#D4AF37"}15`,
                            border: `1px solid ${settings.accentColor || "#D4AF37"}40`,
                            color: settings.accentColor || "#D4AF37",
                            padding: "0.3rem 0.75rem",
                            borderRadius: "9999px",
                            fontWeight: 800,
                            fontSize: "0.62rem",
                            letterSpacing: "0.1em",
                            textTransform: "uppercase",
                          }}
                        >
                          ★ Top Rated Rental
                        </span>

                        <span
                          style={{
                            fontFamily: "var(--font-heading)",
                            fontWeight: 900,
                            fontSize: "1.05rem",
                            color: settings.accentColor || "#D4AF37",
                          }}
                        >
                          $249.00 / day
                        </span>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <input
                          type="checkbox"
                          checked={true}
                          readOnly
                          style={{ accentColor: settings.accentColor || "#D4AF37", width: "16px", height: "16px" }}
                        />
                        <span style={{ fontSize: "0.75rem", color: "rgba(255,255,255,0.75)" }}>
                          Active Selection & Form Accents
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Feature Toggles */}
                <div style={cardStyle}>
                  <h3 style={{ fontSize: "0.95rem", fontWeight: 700, color: "var(--accent-color)", marginBottom: "1.25rem" }}>Feature Toggles</h3>
                  {[
                    { key: "categoriesEnabled",  label: "Browse by Category Section", desc: "Show the 'Browse by Category' filter list on the homepage." },
                    { key: "featuredRentalsEnabled", label: "Top Rental Equipment Section", desc: "Show the 'Top Rental Equipment' cards section on the homepage." },
                    { key: "tentPlannerEnabled", label: "Tent Layout Simulator", desc: "Show the interactive tent planner widget on the homepage." },
                    { key: "galleryEnabled",     label: "Gallery / Instagram",  desc: "Show the Gallery / Instagram section on the homepage." },
                    { key: "specialsEnabled",    label: "Specials / Offers Page", desc: "Enable the public Specials page showing active deals and seasonal discounts." },
                    { key: "maintenanceMode",    label: "Maintenance Mode",     desc: "Put the public site into maintenance — admins still have access." },
                    { key: "payInPersonEnabled", label: "Pay in Person Option", desc: "Allow users to choose Pay in Person (Cash / Check / Zelle) during booking." },
                    { key: "depositEnabled",     label: "Collect Reservation Deposit", desc: "Require a deposit amount to confirm bookings online." },
                  ].map(toggle => (
                    <div key={toggle.key} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "1rem 0", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                      <div>
                        <p style={{ fontWeight: 700, color: "#ffffff", fontSize: "0.88rem", margin: 0 }}>{toggle.label}</p>
                        <p style={{ color: "rgba(255,255,255,0.4)", fontSize: "0.75rem", margin: 0 }}>{toggle.desc}</p>
                      </div>
                      <Toggle
                        checked={(settings as any)[toggle.key]}
                        onChange={v => setSettings(s => ({ ...s, [toggle.key]: v }))}
                      />
                    </div>
                  ))}
                </div>

                {/* Deposit Configuration */}
                <div style={cardStyle}>
                  <h3 style={{ fontSize: "0.95rem", fontWeight: 700, color: "var(--accent-color)", marginBottom: "1.25rem" }}>Deposit Configuration</h3>
                  <div>
                    <label style={labelStyle}>Deposit Percentage (%)</label>
                    <input 
                      type="number" 
                      min="1" 
                      max="100" 
                      disabled={!settings.depositEnabled}
                      value={settings.depositPercentage} 
                      onChange={e => {
                        const val = Math.min(100, Math.max(1, parseInt(e.target.value) || 1));
                        setSettings(s => ({ ...s, depositPercentage: val }));
                      }} 
                      style={{
                        ...inputStyle,
                        opacity: settings.depositEnabled ? 1 : 0.5,
                        cursor: settings.depositEnabled ? "text" : "not-allowed"
                      }} 
                    />
                    <p style={{ color: "rgba(255,255,255,0.4)", fontSize: "0.72rem", marginTop: "0.35rem" }}>
                      Configure the percentage of the estimated total required to confirm a booking (e.g. 50%). Only active when "Collect Reservation Deposit" is toggled on.
                    </p>
                  </div>
                </div>

                {/* Analytics */}
                <div style={cardStyle}>
                  <h3 style={{ fontSize: "0.95rem", fontWeight: 700, color: "var(--accent-color)", marginBottom: "1rem" }}>Analytics</h3>
                  <div>
                    <label style={labelStyle}>Google Analytics ID (G-XXXXXXXXXX)</label>
                    <input type="text" value={settings.analyticsId} onChange={e => setSettings(s => ({ ...s, analyticsId: e.target.value }))} placeholder="G-XXXXXXXXXX" style={inputStyle} />
                  </div>
                </div>

                {/* Promo Codes Configuration */}
                <div style={cardStyle}>
                  <h3 style={{ fontSize: "0.95rem", fontWeight: 700, color: "var(--accent-color)", marginBottom: "1.25rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span>Active Promo Codes</span>
                    <button
                      type="button"
                      onClick={() => {
                        const code = prompt("Enter promo code name (e.g. SUMMER15):");
                        if (!code) return;
                        const formattedCode = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
                        if (!formattedCode) return;
                        if (settings.promoCodes.some(c => c.code === formattedCode)) {
                          alert("Promo code already exists!");
                          return;
                        }
                        const valStr = prompt("Enter discount value (e.g. 15 for 15% off, or 25 for $25.00 off):");
                        if (!valStr) return;
                        const value = parseFloat(valStr);
                        if (isNaN(value) || value <= 0) {
                          alert("Invalid discount value.");
                          return;
                        }
                        const type = confirm("Is this a percentage discount? (Click Cancel for flat dollar discount)") ? "percent" : "flat";
                        setSettings(s => ({
                          ...s,
                          promoCodes: [...s.promoCodes, { code: formattedCode, type, value }]
                        }));
                      }}
                      style={{ background: "transparent", border: "1px solid rgba(var(--accent-rgb),0.4)", borderRadius: "0.25rem", padding: "0.2rem 0.5rem", color: "var(--accent-color)", fontSize: "0.7rem", fontWeight: 700, cursor: "pointer" }}
                    >
                      + Add Promo Code
                    </button>
                  </h3>
                  {settings.promoCodes.length === 0 ? (
                    <p style={{ color: "rgba(255,255,255,0.35)", fontSize: "0.78rem" }}>No active promo codes defined.</p>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                      {settings.promoCodes.map((pc, idx) => (
                        <div key={pc.code} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0.5rem 0.75rem", borderRadius: "0.375rem", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.04)" }}>
                          <div>
                            <span style={{ fontFamily: "monospace", fontWeight: 800, color: "#ffffff", fontSize: "0.85rem", marginRight: "0.5rem" }}>{pc.code}</span>
                            <span style={{ fontSize: "0.72rem", color: "rgba(255,255,255,0.4)" }}>
                              ({pc.type === "percent" ? `${pc.value}% off` : `$${pc.value} off`})
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSettings(s => ({
                                ...s,
                                promoCodes: s.promoCodes.filter((_, i) => i !== idx)
                              }));
                            }}
                            style={{ background: "transparent", border: "none", color: "#ef4444", fontSize: "0.72rem", fontWeight: 600, cursor: "pointer", padding: 0 }}
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="submit" disabled={savingSettings}
                  style={{ alignSelf: "flex-start", padding: "0.8rem 2rem", borderRadius: "0.625rem", background: "linear-gradient(135deg, var(--accent-color), var(--accent-light))", border: "none", color: "#000", fontWeight: 800, fontSize: "0.88rem", cursor: "pointer", display: "flex", alignItems: "center", gap: "0.5rem", boxShadow: "0 4px 16px rgba(var(--accent-rgb),0.25)" }}
                >
                  <Save size={15} />{savingSettings ? "Saving…" : "Save All Settings"}
                </button>
              </form>
            </div>
          )}

          {/* ── DELIVERY PRICING TAB ─────────────────────────────────────── */}
          {activeTab === "delivery" && (
            <DeliveryPricingEngineAdmin inventoryItems={inventory} />
          )}

          {/* ── HELP & GUIDE TAB ─────────────────────────────────────────── */}
          {activeTab === "help" && (
            <AdminHelpGuide />
          )}

          {/* ── SPECIALS TAB ─────────────────────────────────────────────── */}
          {activeTab === "specials" && (
            <div style={{ display: "grid", gridTemplateColumns: (editingSpecial || isCreatingSpecial) && !isMobile ? "1fr 400px" : "1fr", gap: "1.5rem", alignItems: "flex-start" }}>
              {/* Table / Card List */}
              <div style={cardStyle}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem", flexWrap: "wrap", gap: "0.75rem" }}>
                  <h3 style={{ fontSize: "1rem", fontWeight: 700, color: "#ffffff", margin: 0 }}>Special Deals ({specials.length})</h3>
                  <button onClick={startCreateSpecial} style={{ padding: "0.55rem 1.1rem", borderRadius: "0.5rem", background: "var(--accent-color)", border: "none", color: "#000", fontWeight: 700, fontSize: "0.8rem", cursor: "pointer", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                    <Plus size={14} />Add Special Deal
                  </button>
                </div>

                {/* Table / Card List wrapper */}
                {isMobile ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                    {specials.map((spec) => (
                      <div key={spec.id} style={{ ...cardStyle, background: "rgba(255,255,255,0.02)", display: "flex", gap: "0.75rem", padding: "1rem" }}>
                        <img src={spec.image || "/images/placeholder.png"} alt="" style={{ width: "60px", height: "60px", objectFit: "cover", borderRadius: "0.5rem", background: "#1a1a1a", flexShrink: 0 }} onError={e => { (e.target as HTMLImageElement).src = "/images/placeholder.png"; }} />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <p style={{ fontWeight: 700, color: "#ffffff", fontSize: "0.85rem", margin: "0 0 0.25rem 0", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{spec.title}</p>
                          <div style={{ display: "flex", gap: "0.4rem", alignItems: "center", marginBottom: "0.4rem", flexWrap: "wrap" }}>
                            {spec.badge && <Badge label={spec.badge} color="gold" />}
                            <Badge label={spec.enabled ? "Active" : "Off"} color={spec.enabled ? "green" : "red"} />
                            {spec.featured && <Badge label="★ Featured" color="purple" />}
                          </div>
                          <p style={{ color: "var(--accent-color)", fontWeight: 800, fontSize: "0.85rem", margin: 0 }}>
                            ${spec.specialPrice} <span style={{ textDecoration: "line-through", color: "rgba(255,255,255,0.4)", fontSize: "0.72rem", fontWeight: 400 }}>${spec.originalPrice}</span>
                            {spec.promoCode && <span style={{ color: "rgba(255,255,255,0.5)", fontSize: "0.72rem", fontWeight: 400 }}> · Code: {spec.promoCode}</span>}
                          </p>
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem", justifyContent: "center" }}>
                          <div style={{ display: "flex", gap: "0.35rem" }}>
                            <button onClick={() => startEditSpecial(spec)} style={{ background: "rgba(255,255,255,0.05)", border: "none", color: "#fff", padding: "0.45rem", borderRadius: "0.375rem", cursor: "pointer", display: "flex" }} title="Edit">
                              <Edit size={14} />
                            </button>
                            <button onClick={() => handleDuplicateSpecial(spec.id)} style={{ background: "rgba(255,255,255,0.05)", border: "none", color: "var(--accent-color)", padding: "0.45rem", borderRadius: "0.375rem", cursor: "pointer", display: "flex" }} title="Duplicate">
                              <Copy size={14} />
                            </button>
                          </div>
                          <button
                            onClick={() => setSpecialDeleteConfirmId(spec.id)}
                            style={{
                              background: specialDeleteConfirmId === spec.id ? "#ef4444" : "rgba(239,68,68,0.08)",
                              border: "none",
                              color: specialDeleteConfirmId === spec.id ? "#fff" : "#ef4444",
                              padding: "0.45rem",
                              borderRadius: "0.375rem",
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center"
                            }}
                            title="Delete"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                    {specials.length === 0 && (
                      <div style={{ padding: "2rem", textAlign: "center", color: "rgba(255,255,255,0.3)", fontSize: "0.85rem" }}>No special deals configured</div>
                    )}
                  </div>
                ) : (
                  <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                      <thead>
                        <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                          {["Image", "Title & Badge", "Promo Code", "Old Price", "Special Price", "Status", "Actions"].map(h => (
                            <th key={h} style={{ padding: "8px 10px", fontSize: "0.65rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "rgba(255,255,255,0.35)", fontWeight: 700, textAlign: h === "Old Price" || h === "Special Price" || h === "Actions" ? "right" : "left" }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {specials.map((spec) => (
                          <tr key={spec.id} style={{ borderBottom: "1px solid rgba(255,255,255,0.03)" }}>
                            <td style={{ padding: "0.75rem 0" }}>
                              <div style={{ width: "50px", height: "35px", borderRadius: "0.25rem", overflow: "hidden", background: "rgba(255,255,255,0.05)" }}>
                                <img src={spec.image || "/images/placeholder.png"} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} onError={e => { (e.target as HTMLImageElement).src = "/images/placeholder.png"; }} />
                              </div>
                            </td>
                            <td>
                              <div style={{ fontWeight: 700, color: "#ffffff", fontSize: "0.85rem" }}>{spec.title}</div>
                              {spec.badge && (
                                <span style={{ display: "inline-block", background: "rgba(var(--accent-rgb),0.15)", color: "var(--accent-color)", fontSize: "0.6rem", fontWeight: 700, padding: "0.1rem 0.4rem", borderRadius: "0.25rem", marginTop: "0.2rem" }}>
                                  {spec.badge}
                                </span>
                              )}
                            </td>
                            <td>
                              {spec.promoCode ? (
                                <code style={{ background: "rgba(255,255,255,0.05)", padding: "0.2rem 0.4rem", borderRadius: "0.25rem", fontSize: "0.75rem", color: "var(--accent-color)" }}>
                                  {spec.promoCode}
                                </code>
                              ) : (
                                <span style={{ color: "rgba(255,255,255,0.2)", fontSize: "0.75rem" }}>None</span>
                              )}
                            </td>
                            <td style={{ textAlign: "right", textDecoration: "line-through", color: "rgba(255,255,255,0.3)", fontSize: "0.8rem" }}>
                              ${spec.originalPrice}
                            </td>
                            <td style={{ textAlign: "right", fontWeight: 700, color: "var(--accent-color)", fontSize: "0.85rem" }}>
                              ${spec.specialPrice}
                            </td>
                            <td>
                              <div style={{ display: "flex", gap: "0.5rem" }}>
                                <button
                                  onClick={() => handleToggleSpecialEnabled(spec)}
                                  style={{
                                    background: spec.enabled ? "rgba(34,197,94,0.15)" : "rgba(239,68,68,0.15)",
                                    color: spec.enabled ? "#22c55e" : "#ef4444",
                                    border: "none",
                                    padding: "0.25rem 0.5rem",
                                    borderRadius: "0.25rem",
                                    fontSize: "0.7rem",
                                    fontWeight: 700,
                                    cursor: "pointer",
                                  }}
                                >
                                  {spec.enabled ? "Active" : "Disabled"}
                                </button>
                                <button
                                  onClick={() => handleToggleSpecialFeatured(spec)}
                                  style={{
                                    background: spec.featured ? "rgba(var(--accent-rgb),0.15)" : "rgba(255,255,255,0.05)",
                                    color: spec.featured ? "var(--accent-color)" : "rgba(255,255,255,0.4)",
                                    border: "none",
                                    padding: "0.25rem 0.5rem",
                                    borderRadius: "0.25rem",
                                    fontSize: "0.7rem",
                                    fontWeight: 700,
                                    cursor: "pointer",
                                  }}
                                >
                                  {spec.featured ? "★ Featured" : "★ Standard"}
                                </button>
                              </div>
                            </td>
                            <td style={{ textAlign: "right" }}>
                              <div style={{ display: "flex", gap: "0.35rem", justifyContent: "flex-end" }}>
                                <button onClick={() => startEditSpecial(spec)} style={{ background: "rgba(255,255,255,0.05)", border: "none", color: "#fff", padding: "0.35rem", borderRadius: "0.25rem", cursor: "pointer" }} title="Edit"><Edit size={14} /></button>
                                <button onClick={() => handleDuplicateSpecial(spec.id)} style={{ background: "rgba(255,255,255,0.05)", border: "none", color: "var(--accent-color)", padding: "0.35rem", borderRadius: "0.25rem", cursor: "pointer" }} title="Duplicate"><Copy size={14} /></button>
                                <button
                                  onClick={() => setSpecialDeleteConfirmId(spec.id)}
                                  style={{
                                    background: specialDeleteConfirmId === spec.id ? "#ef4444" : "rgba(239,68,68,0.15)",
                                    border: "none",
                                    color: specialDeleteConfirmId === spec.id ? "#fff" : "#ef4444",
                                    padding: "0.35rem",
                                    borderRadius: "0.25rem",
                                    cursor: "pointer",
                                  }}
                                  title="Delete"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                        {specials.length === 0 && (
                          <tr><td colSpan={7} style={{ padding: "2rem", textAlign: "center", color: "rgba(255,255,255,0.3)", fontSize: "0.85rem" }}>No special deals configured</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Editor Panel */}
              {(editingSpecial || isCreatingSpecial) && (
                <div style={{
                  ...cardStyle,
                  border: "1px solid rgba(var(--accent-rgb),0.25)",
                  position: isMobile ? "static" : "sticky",
                  top: isMobile ? undefined : "80px",
                  maxHeight: isMobile ? undefined : "calc(100vh - 100px)",
                  overflowY: isMobile ? undefined : "auto"
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
                    <h3 style={{ fontSize: "0.95rem", fontWeight: 700, color: "var(--accent-color)", margin: 0 }}>
                      {isCreatingSpecial ? "Create Special" : `Edit #${editingSpecial?.id}`}
                    </h3>
                    <button onClick={() => { setEditingSpecial(null); setIsCreatingSpecial(false); }} style={{ background: "transparent", border: "none", color: "rgba(255,255,255,0.4)", cursor: "pointer", display: "flex" }}><X size={18} /></button>
                  </div>

                  <form onSubmit={handleSaveSpecial} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                    <div>
                      <label style={labelStyle}>Title</label>
                      <input required type="text" value={specialForm.title} onChange={e => setSpecialForm(f => ({ ...f, title: e.target.value }))} style={inputStyle} />
                    </div>

                    <div>
                      <label style={labelStyle}>Description</label>
                      <textarea required rows={3} value={specialForm.description} onChange={e => setSpecialForm(f => ({ ...f, description: e.target.value }))} style={{ ...inputStyle, resize: "vertical" }} />
                    </div>

                    {/* Image preview + upload */}
                    <div>
                      <label style={labelStyle}>Image Preview</label>
                      <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", marginBottom: "0.5rem" }}>
                        <div style={{ width: "60px", height: "45px", borderRadius: "0.25rem", overflow: "hidden", background: "rgba(255,255,255,0.05)" }}>
                          <img src={specialForm.image || "/images/placeholder.png"} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} onError={e => { (e.target as HTMLImageElement).src = "/images/placeholder.png"; }} />
                        </div>
                        {editingSpecial && (
                          <div style={{ flex: 1 }}>
                            <input type="file" accept="image/*" onChange={(e) => handleUploadSpecialImage(editingSpecial.id, e)} style={{ display: "none" }} id="special-image-upload" />
                            <label htmlFor="special-image-upload" style={{ display: "inline-block", background: "rgba(255,255,255,0.05)", color: "#fff", padding: "0.35rem 0.75rem", borderRadius: "0.375rem", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer", border: "1px solid rgba(255,255,255,0.1)" }}>
                              Upload Image
                            </label>
                          </div>
                        )}
                      </div>
                    </div>

                    <div>
                      <label style={labelStyle}>Image URL</label>
                      <input type="text" placeholder="https://..." value={specialForm.image} onChange={e => setSpecialForm(f => ({ ...f, image: e.target.value }))} style={inputStyle} />
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                      <div>
                        <label style={labelStyle}>Original Price ($)</label>
                        <input required type="number" step="0.01" value={specialForm.originalPrice} onChange={e => setSpecialForm(f => ({ ...f, originalPrice: e.target.value }))} style={inputStyle} />
                      </div>
                      <div>
                        <label style={labelStyle}>Special Price ($)</label>
                        <input required type="number" step="0.01" value={specialForm.specialPrice} onChange={e => setSpecialForm(f => ({ ...f, specialPrice: e.target.value }))} style={inputStyle} />
                      </div>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                      <div>
                        <label style={labelStyle}>Promo Code</label>
                        <input type="text" placeholder="e.g. SPECIAL20" value={specialForm.promoCode} onChange={e => setSpecialForm(f => ({ ...f, promoCode: e.target.value }))} style={inputStyle} />
                      </div>
                      <div>
                        <label style={labelStyle}>Linked Item ID</label>
                        <select value={specialForm.itemId} onChange={e => setSpecialForm(f => ({ ...f, itemId: e.target.value }))} style={inputStyle}>
                          <option value="">-- None --</option>
                          {inventory.map(item => (
                            <option key={item.id} value={item.id}>{item.title} (${item.price})</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                      <div>
                        <label style={labelStyle}>Ends On Date</label>
                        <input type="datetime-local" value={specialForm.endDate ? specialForm.endDate.slice(0, 16) : ""} onChange={e => setSpecialForm(f => ({ ...f, endDate: e.target.value ? new Date(e.target.value).toISOString() : "" }))} style={inputStyle} />
                      </div>
                      <div>
                        <label style={labelStyle}>Badge Tag</label>
                        <input type="text" placeholder="e.g. Best Seller" value={specialForm.badge} onChange={e => setSpecialForm(f => ({ ...f, badge: e.target.value }))} style={inputStyle} />
                      </div>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                      <div>
                        <label style={labelStyle}>Display Order</label>
                        <input required type="number" value={specialForm.order} onChange={e => setSpecialForm(f => ({ ...f, order: e.target.value }))} style={inputStyle} />
                      </div>
                      <div style={{ display: "flex", gap: "1rem", alignItems: "flex-end", paddingBottom: "0.5rem" }}>
                        <label style={{ display: "flex", alignItems: "center", gap: "0.4rem", cursor: "pointer", fontSize: "0.78rem", fontWeight: 600 }}>
                          <input type="checkbox" checked={specialForm.enabled} onChange={e => setSpecialForm(f => ({ ...f, enabled: e.target.checked }))} />
                          Enabled
                        </label>
                        <label style={{ display: "flex", alignItems: "center", gap: "0.4rem", cursor: "pointer", fontSize: "0.78rem", fontWeight: 600 }}>
                          <input type="checkbox" checked={specialForm.featured} onChange={e => setSpecialForm(f => ({ ...f, featured: e.target.checked }))} />
                          Featured
                        </label>
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.5rem" }}>
                      <button type="submit" style={{ flex: 1, padding: "0.6rem", borderRadius: "0.375rem", background: "var(--accent-color)", border: "none", color: "#000", fontWeight: 700, cursor: "pointer", fontSize: "0.8rem" }}>
                        Save Special
                      </button>
                      <button type="button" onClick={() => { setEditingSpecial(null); setIsCreatingSpecial(false); }} style={{ flex: 1, padding: "0.6rem", borderRadius: "0.375rem", background: "transparent", border: "1px solid rgba(255,255,255,0.15)", color: "#fff", fontWeight: 700, cursor: "pointer", fontSize: "0.8rem" }}>
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          )}

          {/* Delete Confirm Modal Dialog */}
          {specialDeleteConfirmId && (
            <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.8)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: "1rem" }}>
              <div style={{ ...cardStyle, maxWidth: "400px", border: "1px solid rgba(239,68,68,0.2)" }}>
                <h4 style={{ fontSize: "1rem", fontWeight: 700, color: "#ef4444", marginTop: 0, marginBottom: "0.5rem" }}>Delete Special Deal?</h4>
                <p style={{ fontSize: "0.82rem", color: "rgba(255,255,255,0.6)", lineHeight: 1.5, marginBottom: "1.25rem" }}>
                  Are you sure you want to permanently delete this special deal? This action cannot be undone.
                </p>
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <button onClick={() => handleDeleteSpecial(specialDeleteConfirmId)} style={{ flex: 1, padding: "0.55rem", borderRadius: "0.375rem", background: "#ef4444", border: "none", color: "#fff", fontWeight: 700, cursor: "pointer", fontSize: "0.8rem" }}>
                    Yes, Delete
                  </button>
                  <button onClick={() => setSpecialDeleteConfirmId(null)} style={{ flex: 1, padding: "0.55rem", borderRadius: "0.375rem", background: "transparent", border: "1px solid rgba(255,255,255,0.15)", color: "#fff", fontWeight: 700, cursor: "pointer", fontSize: "0.8rem" }}>
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ── PACKAGES & ADD-ONS TAB ────────────────────────────────────────── */}
          {activeTab === "packages" && (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem", flexWrap: "wrap", gap: "1rem" }}>
                <div>
                  <h2 style={{ fontSize: "1.25rem", fontWeight: 800, color: "#ffffff", margin: 0 }}>Photo Booth Packages & Add-ons</h2>
                  <p style={{ color: "rgba(255,255,255,0.4)", fontSize: "0.82rem", margin: "0.2rem 0 0" }}>Manage package tiers, pricing, included features, and custom add-on option checklists.</p>
                </div>
                <button
                  onClick={startCreatePackage}
                  style={{
                    background: "linear-gradient(135deg, var(--accent-color) 0%, var(--accent-light) 50%, var(--accent-color) 100%)",
                    border: "none", color: "#000", fontWeight: 800, padding: "0.6rem 1.1rem",
                    borderRadius: "0.5rem", fontSize: "0.82rem", cursor: "pointer", display: "flex",
                    alignItems: "center", gap: "0.4rem", boxShadow: "0 4px 15px rgba(var(--accent-rgb),0.2)"
                  }}
                >
                  <Plus size={16} /> Create New Package
                </button>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: (editingPkg || isCreatingPkg) ? (isMobile ? "1fr" : "1fr 400px") : "1fr", gap: "1.5rem" }}>
                {/* Packages Grid */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 300px), 1fr))", gap: "1.25rem", alignItems: "start" }}>
                  {packages.map((pkg) => (
                    <div
                      key={pkg.id}
                      style={{
                        ...cardStyle,
                        border: `1px solid ${pkg.color || "var(--accent-color)"}33`,
                        position: "relative",
                        display: "flex",
                        flexDirection: "column",
                        gap: "1rem",
                      }}
                    >
                      {/* Color bar top indicator */}
                      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: "4px", background: pkg.color || "var(--accent-color)", borderRadius: "1rem 1rem 0 0" }} />

                      {/* Header */}
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", paddingTop: "0.5rem" }}>
                        <div>
                          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                            <h3 style={{ fontSize: "1.15rem", fontWeight: 800, color: "#ffffff", margin: 0 }}>{pkg.name}</h3>
                            {pkg.popular && (
                              <span style={{ background: "rgba(var(--accent-rgb),0.2)", border: "1px solid rgba(var(--accent-rgb),0.4)", color: "var(--accent-color)", fontSize: "0.6rem", fontWeight: 800, padding: "0.15rem 0.5rem", borderRadius: "9999px", textTransform: "uppercase" }}>
                                Popular
                              </span>
                            )}
                          </div>
                          {pkg.tagline && <p style={{ color: pkg.color || "var(--accent-color)", fontSize: "0.75rem", fontWeight: 700, margin: "0.2rem 0 0" }}>{pkg.tagline}</p>}
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <div style={{ fontSize: "1.25rem", fontWeight: 900, color: "#ffffff" }}>${pkg.price}</div>
                          <div style={{ fontSize: "0.68rem", color: "rgba(255,255,255,0.4)" }}>{pkg.duration}</div>
                        </div>
                      </div>

                      <p style={{ fontSize: "0.8rem", color: "rgba(255,255,255,0.6)", lineHeight: 1.5, margin: 0 }}>{pkg.description}</p>

                      {/* Included Items */}
                      <div>
                        <div style={{ fontSize: "0.65rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--accent-color)", marginBottom: "0.4rem" }}>
                          Included Features ({pkg.items?.length || 0})
                        </div>
                        <ul style={{ margin: 0, paddingLeft: "1rem", fontSize: "0.78rem", color: "rgba(255,255,255,0.75)", display: "flex", flexDirection: "column", gap: "0.25rem" }}>
                          {(pkg.items || []).map((item, i) => (
                            <li key={i}>{item}</li>
                          ))}
                        </ul>
                      </div>

                      {/* Addons List */}
                      {pkg.addons && pkg.addons.length > 0 && (
                        <div style={{ borderTop: "1px dashed rgba(255,255,255,0.1)", paddingTop: "0.75rem" }}>
                          <div style={{ fontSize: "0.65rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.08em", color: "rgba(255,255,255,0.4)", marginBottom: "0.4rem" }}>
                            Package Add-Ons ({pkg.addons.length})
                          </div>
                          <div style={{ display: "flex", flexDirection: "column", gap: "0.3rem" }}>
                            {pkg.addons.map((ad, i) => (
                              <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "rgba(255,255,255,0.03)", padding: "0.35rem 0.6rem", borderRadius: "0.375rem", fontSize: "0.75rem" }}>
                                <span style={{ color: "rgba(255,255,255,0.8)" }}>{ad.label}</span>
                                <span style={{ color: "var(--accent-color)", fontWeight: 700 }}>+${ad.price}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Actions */}
                      <div style={{ display: "flex", gap: "0.5rem", marginTop: "auto", paddingTop: "0.5rem", borderTop: "1px solid rgba(255,255,255,0.06)" }}>
                        <button
                          onClick={() => startEditPackage(pkg)}
                          style={{ flex: 1, padding: "0.45rem", borderRadius: "0.375rem", background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#fff", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.3rem" }}
                        >
                          <Edit size={14} /> Edit Package
                        </button>
                        <button
                          onClick={() => handleTogglePkgPopular(pkg)}
                          style={{ padding: "0.45rem 0.6rem", borderRadius: "0.375rem", background: pkg.popular ? "rgba(var(--accent-rgb),0.15)" : "rgba(255,255,255,0.04)", border: pkg.popular ? "1px solid rgba(var(--accent-rgb),0.3)" : "1px solid rgba(255,255,255,0.08)", color: pkg.popular ? "var(--accent-color)" : "rgba(255,255,255,0.4)", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer" }}
                          title="Toggle Popular Badge"
                        >
                          <Star size={14} fill={pkg.popular ? "var(--accent-color)" : "none"} />
                        </button>
                        <button
                          onClick={() => setPkgDeleteConfirmId(pkg.id)}
                          style={{ padding: "0.45rem 0.6rem", borderRadius: "0.375rem", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)", color: "#ef4444", fontSize: "0.75rem", cursor: "pointer" }}
                          title="Delete Package"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Editor Panel Drawer */}
                {(editingPkg || isCreatingPkg) && (
                  <div style={{
                    ...cardStyle,
                    border: "1px solid rgba(var(--accent-rgb),0.25)",
                    position: isMobile ? "static" : "sticky",
                    top: isMobile ? undefined : "80px",
                    maxHeight: isMobile ? undefined : "calc(100vh - 100px)",
                    overflowY: isMobile ? undefined : "auto"
                  }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
                      <h3 style={{ fontSize: "0.95rem", fontWeight: 700, color: "var(--accent-color)", margin: 0 }}>
                        {isCreatingPkg ? "Create Package" : `Edit #${editingPkg?.id}`}
                      </h3>
                      <button onClick={() => { setEditingPkg(null); setIsCreatingPkg(false); }} style={{ background: "transparent", border: "none", color: "rgba(255,255,255,0.4)", cursor: "pointer", display: "flex" }}><X size={18} /></button>
                    </div>

                    <form onSubmit={handleSavePackage} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                      <div>
                        <label style={labelStyle}>Package Name</label>
                        <input required type="text" placeholder="e.g. Party Package" value={pkgForm.name} onChange={e => setPkgForm(f => ({ ...f, name: e.target.value }))} style={inputStyle} />
                      </div>

                      <div>
                        <label style={labelStyle}>Sub-heading / Tagline</label>
                        <input type="text" placeholder="e.g. Full-service, staffed booth experience" value={pkgForm.tagline} onChange={e => setPkgForm(f => ({ ...f, tagline: e.target.value }))} style={inputStyle} />
                      </div>

                      <div>
                        <label style={labelStyle}>Description</label>
                        <textarea required rows={3} value={pkgForm.description} onChange={e => setPkgForm(f => ({ ...f, description: e.target.value }))} style={{ ...inputStyle, resize: "vertical" }} />
                      </div>

                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                        <div>
                          <label style={labelStyle}>Price ($)</label>
                          <input required type="number" step="1" value={pkgForm.price} onChange={e => setPkgForm(f => ({ ...f, price: e.target.value }))} style={inputStyle} />
                        </div>
                        <div>
                          <label style={labelStyle}>Included Duration</label>
                          <input required type="text" placeholder="e.g. 4 hrs" value={pkgForm.duration} onChange={e => setPkgForm(f => ({ ...f, duration: e.target.value }))} style={inputStyle} />
                        </div>
                      </div>

                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                        <div>
                          <label style={labelStyle}>Extra Hour Price ($)</label>
                          <input type="number" step="1" value={pkgForm.extraHourPrice} onChange={e => setPkgForm(f => ({ ...f, extraHourPrice: e.target.value }))} style={inputStyle} />
                        </div>
                        <div>
                          <label style={labelStyle}>Accent Color Hex</label>
                          <input type="text" value={pkgForm.color} onChange={e => setPkgForm(f => ({ ...f, color: e.target.value }))} style={inputStyle} />
                        </div>
                      </div>

                      {/* Included Features Editor */}
                      <div style={{ borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: "0.75rem" }}>
                        <label style={labelStyle}>Included Features Bullet Points</label>
                        <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem", marginBottom: "0.5rem" }}>
                          {pkgForm.items.map((itemStr, idx) => (
                            <div key={idx} style={{ display: "flex", gap: "0.4rem", alignItems: "center" }}>
                              <input
                                type="text"
                                value={itemStr}
                                onChange={(e) => {
                                  const updated = [...pkgForm.items];
                                  updated[idx] = e.target.value;
                                  setPkgForm(f => ({ ...f, items: updated }));
                                }}
                                style={{ ...inputStyle, padding: "0.4rem 0.6rem", fontSize: "0.78rem" }}
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const updated = pkgForm.items.filter((_, i) => i !== idx);
                                  setPkgForm(f => ({ ...f, items: updated }));
                                }}
                                style={{ background: "rgba(239,68,68,0.15)", border: "none", color: "#ef4444", padding: "0.4rem", borderRadius: "0.375rem", cursor: "pointer" }}
                              >
                                <X size={14} />
                              </button>
                            </div>
                          ))}
                        </div>
                        <div style={{ display: "flex", gap: "0.4rem" }}>
                          <input
                            type="text"
                            placeholder="Add new feature bullet..."
                            value={newItemText}
                            onChange={(e) => setNewItemText(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                if (newItemText.trim()) {
                                  setPkgForm(f => ({ ...f, items: [...f.items, newItemText.trim()] }));
                                  setNewItemText("");
                                }
                              }
                            }}
                            style={{ ...inputStyle, padding: "0.4rem 0.6rem", fontSize: "0.78rem" }}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (newItemText.trim()) {
                                setPkgForm(f => ({ ...f, items: [...f.items, newItemText.trim()] }));
                                setNewItemText("");
                              }
                            }}
                            style={{ background: "var(--accent-color)", border: "none", color: "#000", fontWeight: 700, padding: "0.4rem 0.75rem", borderRadius: "0.375rem", fontSize: "0.75rem", cursor: "pointer", whiteSpace: "nowrap" }}
                          >
                            + Add
                          </button>
                        </div>
                      </div>

                      {/* Package Add-ons Editor */}
                      <div style={{ borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: "0.75rem" }}>
                        <label style={labelStyle}>Available Package Add-Ons</label>
                        <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem", marginBottom: "0.5rem" }}>
                          {pkgForm.addons.map((ad, idx) => (
                            <div key={idx} style={{ display: "flex", gap: "0.4rem", alignItems: "center" }}>
                              <input
                                type="text"
                                value={ad.label}
                                onChange={(e) => {
                                  const updated = [...pkgForm.addons];
                                  updated[idx] = { ...updated[idx], label: e.target.value };
                                  setPkgForm(f => ({ ...f, addons: updated }));
                                }}
                                style={{ ...inputStyle, flex: 2, padding: "0.4rem 0.6rem", fontSize: "0.78rem" }}
                              />
                              <div style={{ display: "flex", alignItems: "center", background: "#1a1a1a", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "0.375rem", padding: "0 0.4rem" }}>
                                <span style={{ color: "var(--accent-color)", fontSize: "0.75rem", fontWeight: 700 }}>+$</span>
                                <input
                                  type="number"
                                  value={ad.price}
                                  onChange={(e) => {
                                    const updated = [...pkgForm.addons];
                                    updated[idx] = { ...updated[idx], price: parseFloat(e.target.value) || 0 };
                                    setPkgForm(f => ({ ...f, addons: updated }));
                                  }}
                                  style={{ background: "transparent", border: "none", color: "#fff", width: "50px", padding: "0.4rem 0.2rem", fontSize: "0.78rem", outline: "none" }}
                                />
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  const updated = pkgForm.addons.filter((_, i) => i !== idx);
                                  setPkgForm(f => ({ ...f, addons: updated }));
                                }}
                                style={{ background: "rgba(239,68,68,0.15)", border: "none", color: "#ef4444", padding: "0.4rem", borderRadius: "0.375rem", cursor: "pointer" }}
                              >
                                <X size={14} />
                              </button>
                            </div>
                          ))}
                        </div>
                        <div style={{ display: "flex", gap: "0.4rem" }}>
                          <input
                            type="text"
                            placeholder="Addon label (e.g. Memory Guest Book)"
                            value={newAddonLabel}
                            onChange={(e) => setNewAddonLabel(e.target.value)}
                            style={{ ...inputStyle, flex: 2, padding: "0.4rem 0.6rem", fontSize: "0.78rem" }}
                          />
                          <input
                            type="number"
                            placeholder="Price"
                            value={newAddonPrice}
                            onChange={(e) => setNewAddonPrice(e.target.value)}
                            style={{ ...inputStyle, width: "70px", padding: "0.4rem 0.4rem", fontSize: "0.78rem" }}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (newAddonLabel.trim()) {
                                const id = newAddonLabel.toLowerCase().replace(/[^a-z0-9]+/g, "-");
                                setPkgForm(f => ({ ...f, addons: [...f.addons, { id, label: newAddonLabel.trim(), price: parseFloat(newAddonPrice) || 0 }] }));
                                setNewAddonLabel("");
                                setNewAddonPrice("100");
                              }
                            }}
                            style={{ background: "var(--accent-color)", border: "none", color: "#000", fontWeight: 700, padding: "0.4rem 0.75rem", borderRadius: "0.375rem", fontSize: "0.75rem", cursor: "pointer", whiteSpace: "nowrap" }}
                          >
                            + Addon
                          </button>
                        </div>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "rgba(255,255,255,0.03)", padding: "0.75rem", borderRadius: "0.5rem" }}>
                        <span style={{ fontSize: "0.8rem", color: "#ffffff", fontWeight: 600 }}>Mark as Popular Package?</span>
                        <Toggle checked={pkgForm.popular} onChange={(v) => setPkgForm(f => ({ ...f, popular: v }))} />
                      </div>

                      <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.5rem" }}>
                        <button type="submit" style={{ flex: 1, padding: "0.6rem", borderRadius: "0.375rem", background: "var(--accent-color)", border: "none", color: "#000", fontWeight: 700, cursor: "pointer", fontSize: "0.8rem" }}>
                          Save Package
                        </button>
                        <button type="button" onClick={() => { setEditingPkg(null); setIsCreatingPkg(false); }} style={{ flex: 1, padding: "0.6rem", borderRadius: "0.375rem", background: "transparent", border: "1px solid rgba(255,255,255,0.15)", color: "#fff", fontWeight: 700, cursor: "pointer", fontSize: "0.8rem" }}>
                          Cancel
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </div>

              {/* Package Delete Confirmation */}
              {pkgDeleteConfirmId && (
                <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.8)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: "1rem" }}>
                  <div style={{ ...cardStyle, maxWidth: "400px", border: "1px solid rgba(239,68,68,0.2)" }}>
                    <h4 style={{ fontSize: "1rem", fontWeight: 700, color: "#ef4444", marginTop: 0, marginBottom: "0.5rem" }}>Delete Package?</h4>
                    <p style={{ fontSize: "0.82rem", color: "rgba(255,255,255,0.6)", lineHeight: 1.5, marginBottom: "1.25rem" }}>
                      Are you sure you want to delete this photo booth package?
                    </p>
                    <div style={{ display: "flex", gap: "0.5rem" }}>
                      <button onClick={() => handleDeletePackage(pkgDeleteConfirmId)} style={{ flex: 1, padding: "0.55rem", borderRadius: "0.375rem", background: "#ef4444", border: "none", color: "#fff", fontWeight: 700, cursor: "pointer", fontSize: "0.8rem" }}>
                        Yes, Delete
                      </button>
                      <button onClick={() => setPkgDeleteConfirmId(null)} style={{ flex: 1, padding: "0.55rem", borderRadius: "0.375rem", background: "transparent", border: "1px solid rgba(255,255,255,0.15)", color: "#fff", fontWeight: 700, cursor: "pointer", fontSize: "0.8rem" }}>
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

      {/* ── RECORD PAYMENT MODAL ────────────────────────────────────────── */}
      {paymentRecordingBookingId && (() => {
        const currentBooking = bookings.find(b => b.id === paymentRecordingBookingId);
        if (!currentBooking) return null;
        
        const outstanding = Math.max(0, currentBooking.estimatedTotal - (currentBooking.amountPaid || 0));
        
        const handleRecordPaymentSubmit = async (e: React.FormEvent) => {
          e.preventDefault();
          setLoading(true);
          try {
            const res = await fetch("/api/admin/bookings", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "x-admin-passcode": getCode(),
              },
              body: JSON.stringify({
                action: "record-payment",
                id: paymentRecordingBookingId,
                amount: parseFloat(paymentAmount),
                method: paymentMethod,
                paymentId: paymentReferenceId || undefined,
              }),
            });
            
            const data = await res.json();
            if (data.success) {
              notify("Offline payment recorded successfully!");
              setPaymentRecordingBookingId(null);
              loadAll();
            } else {
              notify(data.error || "Failed to record payment.", "error");
            }
          } catch (err) {
            notify("Network error. Please try again.", "error");
          } finally {
            setLoading(false);
          }
        };

        return (
          <div style={{
            position: "fixed",
            top: 0, left: 0, right: 0, bottom: 0,
            background: "rgba(0,0,0,0.75)",
            backdropFilter: "blur(8px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 200,
            padding: "1.5rem",
          }}>
            <div style={{
              background: "#111111",
              border: "1px solid rgba(var(--accent-rgb),0.3)",
              borderRadius: "1.25rem",
              width: "100%",
              maxWidth: "460px",
              boxShadow: "0 24px 60px rgba(0,0,0,0.6)",
              overflow: "hidden",
            }}>
              <div style={{
                background: "linear-gradient(135deg, #161616 0%, #111111 100%)",
                borderBottom: "1px solid rgba(255,255,255,0.06)",
                padding: "1.25rem 1.5rem",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center"
              }}>
                <div>
                  <h3 style={{ fontSize: "1rem", fontWeight: 800, color: "#ffffff", margin: 0 }}>Record Offline Payment</h3>
                  <p style={{ fontSize: "0.7rem", color: "rgba(255,255,255,0.45)", margin: "0.2rem 0 0 0" }}>
                    Booking Ref: <strong style={{ color: "var(--accent-color)" }}>{paymentRecordingBookingId}</strong>
                  </p>
                </div>
                <button
                  onClick={() => setPaymentRecordingBookingId(null)}
                  style={{ background: "transparent", border: "none", color: "rgba(255,255,255,0.4)", cursor: "pointer", display: "flex", padding: "0.25rem" }}
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleRecordPaymentSubmit} style={{ padding: "1.5rem", display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                <div>
                  <label style={labelStyle}>Customer Info</label>
                  <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)", borderRadius: "0.625rem", padding: "0.75rem" }}>
                    <p style={{ fontSize: "0.85rem", fontWeight: 700, color: "#ffffff", margin: 0 }}>{currentBooking.customer.name}</p>
                    <p style={{ fontSize: "0.75rem", color: "rgba(255,255,255,0.5)", margin: "0.15rem 0 0 0" }}>{currentBooking.customer.email} · {currentBooking.customer.phone}</p>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                  <div>
                    <label style={labelStyle}>Estimated Total</label>
                    <div style={{ fontSize: "1.1rem", fontWeight: 700, color: "#ffffff" }}>{fmt(currentBooking.estimatedTotal)}</div>
                  </div>
                  <div>
                    <label style={labelStyle}>Outstanding Balance</label>
                    <div style={{ fontSize: "1.1rem", fontWeight: 800, color: outstanding > 0 ? "#ef4444" : "#10b981" }}>{fmt(outstanding)}</div>
                  </div>
                </div>

                <div>
                  <label style={labelStyle}>Payment Amount ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={paymentAmount}
                    onChange={e => setPaymentAmount(e.currentTarget.value)}
                    style={{ ...inputStyle, fontSize: "1rem", fontWeight: 600 }}
                    onFocus={e => { e.currentTarget.style.borderColor = "var(--accent-color)"; }}
                    onBlur={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.1)"; }}
                  />
                </div>

                <div>
                  <label style={labelStyle}>Payment Method</label>
                  <select
                    value={paymentMethod}
                    onChange={e => setPaymentMethod(e.currentTarget.value)}
                    style={inputStyle}
                    required
                  >
                    <option value="Cash">Cash</option>
                    <option value="Check">Check</option>
                    <option value="Card (Offline Terminal)">Card (Offline Terminal)</option>
                    <option value="Zelle">Zelle</option>
                    <option value="Stripe (Manual Ledger)">Stripe (Manual Ledger)</option>
                    <option value="Refund / Adjustment">Refund / Adjustment</option>
                  </select>
                </div>

                <div>
                  <label style={labelStyle}>Transaction / Check / Ref # (Optional)</label>
                  <input
                    type="text"
                    value={paymentReferenceId}
                    onChange={e => setPaymentReferenceId(e.currentTarget.value)}
                    placeholder="e.g. Check #1042, TXN-8273"
                    style={inputStyle}
                    onFocus={e => { e.currentTarget.style.borderColor = "var(--accent-color)"; }}
                    onBlur={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.1)"; }}
                  />
                </div>

                <div style={{ display: "flex", gap: "0.75rem", marginTop: "0.5rem" }}>
                  <button
                    type="button"
                    onClick={() => setPaymentRecordingBookingId(null)}
                    style={{
                      flex: 1,
                      padding: "0.8rem",
                      borderRadius: "0.625rem",
                      background: "rgba(255,255,255,0.06)",
                      border: "1px solid rgba(255,255,255,0.1)",
                      color: "#ffffff",
                      fontWeight: 700,
                      fontSize: "0.85rem",
                      cursor: "pointer",
                      textAlign: "center"
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    style={{
                      flex: 2,
                      padding: "0.8rem",
                      borderRadius: "0.625rem",
                      background: "linear-gradient(135deg, #10b981, #34d399)",
                      border: "none",
                      color: "#000000",
                      fontWeight: 800,
                      fontSize: "0.85rem",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "0.5rem"
                    }}
                  >
                    {loading ? "Recording..." : "Record Payment"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* ── CHAT DRAWER ─────────────────────────────────────────────────── */}
      {activeChatBookingId && (() => {
        const currentBooking = bookings.find(b => b.id === activeChatBookingId);
        if (!currentBooking) return null;

        const handleSendMessage = async (e: React.FormEvent) => {
          e.preventDefault();
          if (!chatInput.trim() && !chatMediaUrl) return;

          const textToSend = chatInput;
          const mediaToSend = chatMediaUrl;
          setChatInput("");
          setChatMediaUrl("");

          try {
            const res = await fetch("/api/chat", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                bookingId: activeChatBookingId,
                text: textToSend,
                mediaUrl: mediaToSend,
                passcode: getCode(),
              }),
            });
            const data = await res.json();
            if (res.ok && data.success && data.message) {
              setChatMessages(prev => [...prev, data.message]);
              // Scroll to bottom
              setTimeout(() => {
                const feed = document.getElementById("admin-chat-feed");
                if (feed) feed.scrollTop = feed.scrollHeight;
              }, 100);
            }
          } catch (err) {
            console.error("Error sending message:", err);
          }
        };

        const handleAttachImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
          const file = e.currentTarget.files?.[0];
          if (!file) return;
          setUploadingMedia(true);
          const fd = new FormData();
          fd.append("file", file);
          fd.append("bookingId", activeChatBookingId);
          fd.append("adminPasscode", getCode());

          try {
            const res = await fetch("/api/chat/upload", {
              method: "POST",
              body: fd,
            });
            const data = await res.json();
            if (res.ok && data.success && data.mediaUrl) {
              setChatMediaUrl(data.mediaUrl);
            }
          } catch (err) {
            console.error("Error uploading chat file:", err);
          } finally {
            setUploadingMedia(false);
          }
        };

        return (
          <div style={{
            position: "fixed",
            top: 0, right: 0, bottom: 0,
            width: "100%", maxWidth: "420px",
            background: "#111111",
            borderLeft: "1px solid rgba(var(--accent-rgb),0.3)",
            boxShadow: "-10px 0 40px rgba(0,0,0,0.5)",
            zIndex: 150,
            display: "flex",
            flexDirection: "column",
          }}
          className="animate-slide-in-chat"
        >
            
            {/* Header */}
            <div style={{
              background: "linear-gradient(135deg, #161616 0%, #111111 100%)",
              borderBottom: "1px solid rgba(255,255,255,0.06)",
              padding: "1.25rem 1.5rem",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#10b981" }} />
                  <h3 style={{ fontSize: "1rem", fontWeight: 800, color: "#ffffff", margin: 0 }}>
                    {currentBooking.customer.name}
                  </h3>
                </div>
                <p style={{ fontSize: "0.7rem", color: "rgba(255,255,255,0.45)", margin: "0.15rem 0 0" }}>
                  Booking Ref: <strong style={{ color: "var(--accent-color)" }}>{activeChatBookingId}</strong>
                </p>
              </div>
              <button
                onClick={() => setActiveChatBookingId(null)}
                style={{ background: "transparent", border: "none", color: "rgba(255,255,255,0.4)", cursor: "pointer", display: "flex", padding: "0.25rem" }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Quick Context Bar */}
            <div style={{
              background: "rgba(var(--accent-rgb),0.05)",
              borderBottom: "1px solid rgba(var(--accent-rgb),0.1)",
              padding: "0.625rem 1.25rem",
              fontSize: "0.75rem",
              color: "rgba(255,255,255,0.6)",
              display: "flex",
              justifyContent: "space-between",
            }}>
              <span>📅 {currentBooking.event.date}</span>
              <span style={{ color: "var(--accent-color)", fontWeight: 700 }}>💵 {fmt(currentBooking.estimatedTotal)}</span>
            </div>

            {/* Messages Feed */}
            <div
              id="admin-chat-feed"
              style={{
                flex: 1,
                padding: "1.5rem",
                overflowY: "auto",
                display: "flex",
                flexDirection: "column",
                gap: "1rem",
                background: "#0a0a0a",
              }}
            >
              {chatMessages.length === 0 ? (
                <div style={{ margin: "auto", textAlign: "center", padding: "2rem", color: "rgba(255,255,255,0.3)" }}>
                  <p style={{ fontSize: "0.85rem", margin: 0 }}>No messages yet.</p>
                  <p style={{ fontSize: "0.72rem", margin: "0.25rem 0 0" }}>Send a greeting to start communicating with the customer!</p>
                </div>
              ) : (
                chatMessages.map((msg) => {
                  const isAdminMsg = msg.senderRole === "admin";
                  return (
                    <div
                      key={msg.id}
                      style={{
                        alignSelf: isAdminMsg ? "flex-end" : "flex-start",
                        maxWidth: "80%",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: isAdminMsg ? "flex-end" : "flex-start",
                      }}
                    >
                      <div style={{
                        background: isAdminMsg ? "rgba(var(--accent-rgb),0.15)" : "#161616",
                        border: `1px solid ${isAdminMsg ? "rgba(var(--accent-rgb),0.25)" : "rgba(255,255,255,0.05)"}`,
                        borderRadius: isAdminMsg ? "1rem 1rem 0 1rem" : "1rem 1rem 1rem 0",
                        padding: "0.75rem 1rem",
                        color: "#ffffff",
                        fontSize: "0.85rem",
                        lineHeight: 1.4,
                        boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
                      }}>
                        {msg.mediaUrl && (
                          <div style={{ marginBottom: "0.5rem", borderRadius: "0.5rem", overflow: "hidden", border: "1px solid rgba(255,255,255,0.1)", position: "relative" }}>
                            <img src={msg.mediaUrl} alt="Chat attachment" style={{ maxWidth: "100%", maxHeight: "180px", display: "block" }} />
                            <a 
                              href={msg.mediaUrl} 
                              download={msg.mediaUrl.split('/').pop() || "download"} 
                              style={{ 
                                position: "absolute", bottom: "6px", right: "6px", 
                                background: "rgba(10,10,10,0.75)", backdropFilter: "blur(4px)", 
                                WebkitBackdropFilter: "blur(4px)", color: "#ffffff", 
                                padding: "4px 8px", borderRadius: "4px", fontSize: "0.68rem", 
                                textDecoration: "none", display: "flex", alignItems: "center", gap: "4px", 
                                fontWeight: 700, border: "1px solid rgba(255,255,255,0.15)",
                                transition: "background 0.2s"
                              }}
                              onMouseEnter={e => { e.currentTarget.style.background = "rgba(10,10,10,0.95)"; }}
                              onMouseLeave={e => { e.currentTarget.style.background = "rgba(10,10,10,0.75)"; }}
                            >
                              <Download size={11} strokeWidth={2.5} />
                              <span>Download</span>
                            </a>
                          </div>
                        )}
                        <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{msg.text}</p>
                      </div>
                      
                      <div style={{ display: "flex", alignItems: "center", gap: "0.35rem", marginTop: "0.25rem" }}>
                        <span style={{ fontSize: "0.62rem", color: "rgba(255,255,255,0.3)" }}>
                          {new Date(msg.timestamp).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
                        </span>
                        {isAdminMsg && (
                          <span style={{ fontSize: "0.62rem", color: msg.status === "read" ? "#10b981" : "rgba(255,255,255,0.3)" }} title={msg.status}>
                            {msg.status === "read" ? "✓✓" : "✓"}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Input Footer */}
            <div style={{
              background: "#111111",
              borderTop: "1px solid rgba(255,255,255,0.06)",
              padding: "1rem 1.25rem",
            }}>
              {chatMediaUrl && (
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: "0.5rem", padding: "0.5rem", marginBottom: "0.75rem" }}>
                  <img src={chatMediaUrl} alt="Preview" style={{ width: "36px", height: "36px", objectFit: "cover", borderRadius: "0.25rem" }} />
                  <span style={{ fontSize: "0.7rem", color: "rgba(255,255,255,0.4)", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Image Attached</span>
                  <button onClick={() => setChatMediaUrl("")} style={{ background: "transparent", border: "none", color: "#ef4444", fontSize: "0.75rem", cursor: "pointer" }}><X size={14} /></button>
                </div>
              )}

              <form onSubmit={handleSendMessage} style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
                <label style={{ display: "flex", padding: "0.5rem", borderRadius: "0.5rem", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)", cursor: "pointer", color: "rgba(255,255,255,0.5)" }}>
                  <ImageIcon size={16} />
                  <input type="file" accept="image/*" onChange={handleAttachImage} style={{ display: "none" }} />
                </label>

                <input
                  type="text"
                  placeholder={uploadingMedia ? "Uploading image..." : "Type a message..."}
                  disabled={uploadingMedia}
                  value={chatInput}
                  onChange={e => setChatInput(e.currentTarget.value)}
                  style={{ ...inputStyle, flex: 1 }}
                  onFocus={e => { e.currentTarget.style.borderColor = "var(--accent-color)"; }}
                  onBlur={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.1)"; }}
                />

                <button
                  type="submit"
                  disabled={(!chatInput.trim() && !chatMediaUrl) || uploadingMedia}
                  style={{
                    padding: "0.55rem 1rem",
                    borderRadius: "0.5rem",
                    background: (!chatInput.trim() && !chatMediaUrl) ? "rgba(255,255,255,0.06)" : "var(--accent-color)",
                    color: (!chatInput.trim() && !chatMediaUrl) ? "rgba(255,255,255,0.2)" : "#000000",
                    border: "none",
                    fontWeight: 700,
                    fontSize: "0.8rem",
                    cursor: "pointer",
                  }}
                >
                  Send
                </button>
              </form>
            </div>
          </div>
        );
      })()}

        </main>
      </div>
    </div>
  );
}
