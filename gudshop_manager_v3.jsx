import { useState, useEffect, useReducer, useCallback, useMemo } from "react";

// ============================================
// GUDSHOP MANAGER v3.0 — Application React
// PRODUCTION-READY avec Auth Supabase
// Premier utilisateur = Admin
// Admin invite les collaborateurs
// ============================================

// --- Configuration Supabase ---
// Remplacer par tes clés Supabase (Settings > API dans le dashboard)
const SUPABASE_URL = "VOTRE_URL_SUPABASE";
const SUPABASE_ANON_KEY = "VOTRE_CLE_ANON";

// --- Mode de l'app ---
// "demo" = données locales pour tester sans Supabase
// "production" = connecté à Supabase (changer quand tes clés sont en place)
const APP_MODE = SUPABASE_URL.startsWith("https://") && !SUPABASE_URL.includes("VOTRE") ? "production" : "demo";

// --- Données de démo ---
const DEMO_SETTINGS = {
  commission_default_pct: 17,
  customs_buffer_pct: 8,
  domex_rate_per_kg: 5.5,
  usd_htg_rate: 132.5,
  usd_dop_rate: 58.5,
  unpaid_alert_threshold_htg: 5000,
  business_name: "GudShop",
  business_whatsapp: "+1809XXXXXXX",
};

const DEMO_ZONES = [
  { id: "z1", name: "Port-au-Prince", coefficient: 1.0, extra_days: 0, cities: "PAP, Pétion-Ville, Delmas, Carrefour, Tabarre", is_active: true },
  { id: "z2", name: "Nord", coefficient: 1.3, extra_days: 2, cities: "Cap-Haïtien, Fort-Liberté, Ouanaminthe", is_active: true },
  { id: "z3", name: "Sud", coefficient: 1.4, extra_days: 3, cities: "Les Cayes, Jérémie, Jacmel", is_active: true },
  { id: "z4", name: "Centre / Province", coefficient: 1.5, extra_days: 4, cities: "Hinche, Gonaïves, Mirebalais, Saint-Marc", is_active: true },
];

const DEMO_CLIENTS = [
  { id: "c1", full_name: "Marie Joseph", whatsapp: "+50937001234", city: "Port-au-Prince", country: "HT", client_type: "b2b", delivery_zone_id: "z1", commission_override: 12, notes: "Marchande régulière", created_at: "2026-01-15" },
  { id: "c2", full_name: "Jean Pierre", whatsapp: "+50938005678", city: "Cap-Haïtien", country: "HT", client_type: "b2c", delivery_zone_id: "z2", commission_override: null, notes: "", created_at: "2026-02-20" },
  { id: "c3", full_name: "Rosa Delma", whatsapp: "+50936009012", city: "Les Cayes", country: "HT", client_type: "b2c", delivery_zone_id: "z3", commission_override: null, notes: "Première commande", created_at: "2026-03-10" },
  { id: "c4", full_name: "Paul André", whatsapp: "+50934003456", city: "Delmas", country: "HT", client_type: "b2b", delivery_zone_id: "z1", commission_override: 14, notes: "Gros volume électronique", created_at: "2026-03-01" },
];

const DEMO_ORDERS = [
  { id: "o1", order_ref: "GS-20260320-001", client_id: "c1", delivery_zone_id: "z1", platform: "amazon", status: "delivered_ht", notes: "", created_at: "2026-03-20",
    items: [{ product_name: "iPhone 15 Case", quantity: 10, unit_price_usd: 8.99, weight_kg: 0.1, subtotal_usd: 89.9 }, { product_name: "AirPods Pro Cover", quantity: 5, unit_price_usd: 5.50, weight_kg: 0.05, subtotal_usd: 27.5 }],
    costs: { subtotal: 117.4, shipping_intl: 18.0, shipping_rd_ht: 8.25, commission: 19.96, customs_buffer: 9.39, payment_fees: 2.0, total_usd: 175.0, total_htg: 23187.5, exchange_rate: 132.5 },
    actual_costs: { shipping_intl: 15.50, shipping_rd_ht: 7.00, customs: 6.20, actual_weight_kg: 1.4, total_cost: 146.1, profit_usd: 28.9, profit_htg: 3829.25 }
  },
  { id: "o2", order_ref: "GS-20260322-001", client_id: "c2", delivery_zone_id: "z2", platform: "shein", status: "in_transit", notes: "Taille M", created_at: "2026-03-22",
    items: [{ product_name: "Robe été fleurie", quantity: 2, unit_price_usd: 15.99, weight_kg: 0.3, subtotal_usd: 31.98 }, { product_name: "Sandales dorées", quantity: 1, unit_price_usd: 12.50, weight_kg: 0.4, subtotal_usd: 12.50 }],
    costs: { subtotal: 44.48, shipping_intl: 8.0, shipping_rd_ht: 7.15, commission: 7.56, customs_buffer: 3.56, payment_fees: 1.5, total_usd: 72.25, total_htg: 9573.13, exchange_rate: 132.5 }
  },
  { id: "o3", order_ref: "GS-20260324-001", client_id: "c4", delivery_zone_id: "z1", platform: "alibaba", status: "paid", notes: "Commande en gros", created_at: "2026-03-24",
    items: [{ product_name: "Câbles USB-C (lot 50)", quantity: 1, unit_price_usd: 45.00, weight_kg: 2.0, subtotal_usd: 45.0 }, { product_name: "Coques silicone (lot 30)", quantity: 1, unit_price_usd: 30.00, weight_kg: 1.5, subtotal_usd: 30.0 }],
    costs: { subtotal: 75.0, shipping_intl: 15.0, shipping_rd_ht: 19.25, commission: 10.5, customs_buffer: 6.0, payment_fees: 2.0, total_usd: 127.75, total_htg: 16926.88, exchange_rate: 132.5 }
  },
  { id: "o4", order_ref: "GS-20260325-001", client_id: "c3", delivery_zone_id: "z3", platform: "amazon", status: "received", notes: "", created_at: "2026-03-25",
    items: [{ product_name: "Crème hydratante CeraVe", quantity: 3, unit_price_usd: 14.99, weight_kg: 0.5, subtotal_usd: 44.97 }],
    costs: { subtotal: 44.97, shipping_intl: 6.5, shipping_rd_ht: 11.55, commission: 7.64, customs_buffer: 3.60, payment_fees: 1.5, total_usd: 75.76, total_htg: 10038.2, exchange_rate: 132.5 }
  },
];

const DEMO_PAYMENTS = [
  { id: "p1", order_id: "o1", client_id: "c1", amount_htg: 23187.5, method: "moncash", status: "confirmed", reference: "MC-9283746", received_at: "2026-03-20" },
  { id: "p2", order_id: "o2", client_id: "c2", amount_htg: 5000, method: "multiconnect", status: "confirmed", reference: "MTC-1827364", received_at: "2026-03-22" },
  { id: "p3", order_id: "o3", client_id: "c4", amount_htg: 10000, method: "moncash", status: "confirmed", reference: "MC-5647382", received_at: "2026-03-24" },
];

const DEMO_PRODUCTS = [
  { id: "pr1", name: "iPhone 15 Case Silicone", category: "electronics", description: "Coque silicone premium iPhone 15", purchase_price_usd: 3.50, selling_price_usd: 8.99, weight_kg: 0.1, image_url: "https://picsum.photos/seed/iphone-case/200/200", platform: "amazon", external_url: "https://amazon.com/dp/B0XXXXX", supplier_id: "s1", stock_quantity: 45, min_stock_alert: 10, is_active: true, created_at: "2026-01-10" },
  { id: "pr2", name: "AirPods Pro Cover", category: "electronics", description: "Étui protection AirPods Pro 2", purchase_price_usd: 2.20, selling_price_usd: 5.50, weight_kg: 0.05, image_url: "https://picsum.photos/seed/airpods-cover/200/200", platform: "amazon", external_url: "", supplier_id: "s1", stock_quantity: 30, min_stock_alert: 10, is_active: true, created_at: "2026-01-10" },
  { id: "pr3", name: "Robe été fleurie", category: "clothing", description: "Robe légère imprimée fleurs, tailles S-XL", purchase_price_usd: 8.50, selling_price_usd: 15.99, weight_kg: 0.3, image_url: "https://picsum.photos/seed/robe-fleurie/200/200", platform: "shein", external_url: "", supplier_id: "s2", stock_quantity: 12, min_stock_alert: 5, is_active: true, created_at: "2026-02-05" },
  { id: "pr4", name: "Sandales dorées", category: "clothing", description: "Sandales plates dorées femme", purchase_price_usd: 6.00, selling_price_usd: 12.50, weight_kg: 0.4, image_url: "https://picsum.photos/seed/sandales-gold/200/200", platform: "shein", external_url: "", supplier_id: "s2", stock_quantity: 8, min_stock_alert: 5, is_active: true, created_at: "2026-02-05" },
  { id: "pr5", name: "Câbles USB-C (lot 50)", category: "electronics", description: "Câbles USB-C 1m charge rapide, lot de 50", purchase_price_usd: 22.00, selling_price_usd: 45.00, weight_kg: 2.0, image_url: "https://picsum.photos/seed/usbc-cables/200/200", platform: "alibaba", external_url: "", supplier_id: "s3", stock_quantity: 3, min_stock_alert: 2, is_active: true, created_at: "2026-02-20" },
  { id: "pr6", name: "Coques silicone (lot 30)", category: "electronics", description: "Coques universelles silicone, lot de 30", purchase_price_usd: 15.00, selling_price_usd: 30.00, weight_kg: 1.5, image_url: "https://picsum.photos/seed/silicone-cases/200/200", platform: "alibaba", external_url: "", supplier_id: "s3", stock_quantity: 5, min_stock_alert: 2, is_active: true, created_at: "2026-02-20" },
  { id: "pr7", name: "Crème hydratante CeraVe", category: "beauty", description: "CeraVe Moisturizing Cream 453g", purchase_price_usd: 9.50, selling_price_usd: 14.99, weight_kg: 0.5, image_url: "https://picsum.photos/seed/cerave-cream/200/200", platform: "amazon", external_url: "", supplier_id: "s1", stock_quantity: 20, min_stock_alert: 5, is_active: true, created_at: "2026-03-01" },
  { id: "pr8", name: "Huile de coco vierge 500ml", category: "beauty", description: "Huile de coco bio extra vierge", purchase_price_usd: 4.00, selling_price_usd: 8.50, weight_kg: 0.6, image_url: "https://picsum.photos/seed/coconut-oil/200/200", platform: "local_rd", external_url: "", supplier_id: "s4", stock_quantity: 25, min_stock_alert: 10, is_active: true, created_at: "2026-03-05" },
  { id: "pr9", name: "Filtre à huile Toyota", category: "auto_parts", description: "Filtre à huile compatible Toyota Corolla/Hilux", purchase_price_usd: 3.80, selling_price_usd: 9.00, weight_kg: 0.3, image_url: "https://picsum.photos/seed/oil-filter/200/200", platform: "local_rd", external_url: "", supplier_id: "s5", stock_quantity: 15, min_stock_alert: 5, is_active: true, created_at: "2026-03-10" },
  { id: "pr10", name: "Épices créoles mix 200g", category: "food", description: "Mélange épices pour cuisine créole", purchase_price_usd: 2.50, selling_price_usd: 6.00, weight_kg: 0.25, image_url: "https://picsum.photos/seed/creole-spices/200/200", platform: "local_rd", external_url: "", supplier_id: "s4", stock_quantity: 40, min_stock_alert: 15, is_active: true, created_at: "2026-03-08" },
];

const DEMO_SUPPLIERS = [
  { id: "s1", name: "Amazon US", type: "online", platform: "amazon", contact: "amazon.com", reliability_score: 5, avg_delivery_days: 7, notes: "Fiable, shipping rapide vers Miami", created_at: "2026-01-01" },
  { id: "s2", name: "Shein Global", type: "online", platform: "shein", contact: "shein.com", reliability_score: 4, avg_delivery_days: 14, notes: "Bon prix, délai plus long", created_at: "2026-01-01" },
  { id: "s3", name: "Alibaba Direct", type: "online", platform: "alibaba", contact: "alibaba.com", reliability_score: 4, avg_delivery_days: 21, notes: "Gros volumes, MOQ variable", created_at: "2026-01-01" },
  { id: "s4", name: "Mercado Local RD", type: "local_rd", platform: "local_rd", contact: "+1809XXXXXXX", reliability_score: 4, avg_delivery_days: 1, notes: "Fournisseur local Santo Domingo, produits naturels et alimentaires", created_at: "2026-02-01" },
  { id: "s5", name: "AutoParts RD", type: "local_rd", platform: "local_rd", contact: "+1809XXXXXXX", reliability_score: 3, avg_delivery_days: 2, notes: "Pièces auto détachées, stock variable", created_at: "2026-03-01" },
];

const DEMO_SHIPMENT_GROUPS = [
  { id: "sg1", group_ref: "LOT-20260318-01", platform: "amazon", total_shipping_usd: 35.00, total_weight_kg: 3.5, tracking_number: "1Z999AA10123456784", status: "distributed", shipped_at: "2026-03-18", received_at: "2026-03-20", notes: "Lot Amazon mars", order_ids: ["o1"], created_at: "2026-03-17" },
  { id: "sg2", group_ref: "LOT-20260321-01", platform: "shein", total_shipping_usd: 22.00, total_weight_kg: 1.6, tracking_number: "SHEIN20260321HK", status: "shipped", shipped_at: "2026-03-21", received_at: null, notes: "Lot Shein vêtements", order_ids: ["o2"], created_at: "2026-03-21" },
  { id: "sg3", group_ref: "LOT-20260324-01", platform: "alibaba", total_shipping_usd: 0, total_weight_kg: 3.5, tracking_number: "", status: "preparing", shipped_at: null, received_at: null, notes: "En attente paiement fournisseur", order_ids: ["o3"], created_at: "2026-03-24" },
];

const DEMO_STOCK_MOVEMENTS = [
  { id: "sm1", product_id: "pr1", quantity: 50, movement_type: "in", weight_kg: 5.0, reason: "Réception commande Amazon", order_id: null, created_at: "2026-01-15" },
  { id: "sm2", product_id: "pr1", quantity: -5, movement_type: "out", weight_kg: 0.5, reason: "Vente commande GS-20260320-001", order_id: "o1", created_at: "2026-03-20" },
  { id: "sm3", product_id: "pr7", quantity: 25, movement_type: "in", weight_kg: 12.5, reason: "Réception lot Amazon beauté", order_id: null, created_at: "2026-03-01" },
  { id: "sm4", product_id: "pr7", quantity: -3, movement_type: "out", weight_kg: 1.5, reason: "Vente commande GS-20260325-001", order_id: "o4", created_at: "2026-03-25" },
  { id: "sm5", product_id: "pr5", quantity: 5, movement_type: "in", weight_kg: 10.0, reason: "Réception Alibaba", order_id: null, created_at: "2026-02-25" },
  { id: "sm6", product_id: "pr5", quantity: -1, movement_type: "out", weight_kg: 2.0, reason: "Vente commande GS-20260324-001", order_id: "o3", created_at: "2026-03-24" },
  { id: "sm7", product_id: "pr10", quantity: -2, movement_type: "adjustment", weight_kg: 0.5, reason: "Ajustement inventaire — produit périmé", order_id: null, created_at: "2026-03-20" },
];

const DEMO_COMPETITOR_PRICES = [
  { id: "cp1", product_id: "pr1", competitor_name: "TiMachann PAP", price_htg: 1400, source: "WhatsApp", noted_at: "2026-03-20" },
  { id: "cp2", product_id: "pr1", competitor_name: "BonPrix HT", price_htg: 1250, source: "Instagram", noted_at: "2026-03-22" },
  { id: "cp3", product_id: "pr1", competitor_name: "TiMachann PAP", price_htg: 1350, source: "WhatsApp", noted_at: "2026-03-10" },
  { id: "cp4", product_id: "pr7", competitor_name: "Pharma Plus", price_htg: 2200, source: "Visite magasin", noted_at: "2026-03-18" },
  { id: "cp5", product_id: "pr7", competitor_name: "BonPrix HT", price_htg: 2050, source: "Instagram", noted_at: "2026-03-22" },
  { id: "cp6", product_id: "pr3", competitor_name: "Mode Ayiti", price_htg: 2500, source: "Instagram", noted_at: "2026-03-15" },
  { id: "cp7", product_id: "pr3", competitor_name: "TiMachann PAP", price_htg: 2300, source: "WhatsApp", noted_at: "2026-03-21" },
  { id: "cp8", product_id: "pr9", competitor_name: "AutoPièces Cap", price_htg: 1500, source: "Téléphone", noted_at: "2026-03-19" },
  { id: "cp9", product_id: "pr5", competitor_name: "TechDeals HT", price_htg: 6500, source: "Facebook", noted_at: "2026-03-23" },
  { id: "cp10", product_id: "pr10", competitor_name: "Marché Salomon", price_htg: 900, source: "Visite marché", noted_at: "2026-03-24" },
];

const DEMO_EXCHANGE_HISTORY = [
  { id: "ex1", currency_pair: "USD_HTG", rate: 130.00, changed_at: "2026-01-15" },
  { id: "ex2", currency_pair: "USD_HTG", rate: 131.25, changed_at: "2026-02-01" },
  { id: "ex3", currency_pair: "USD_HTG", rate: 131.80, changed_at: "2026-02-15" },
  { id: "ex4", currency_pair: "USD_HTG", rate: 132.00, changed_at: "2026-03-01" },
  { id: "ex5", currency_pair: "USD_HTG", rate: 132.50, changed_at: "2026-03-15" },
  { id: "ex6", currency_pair: "USD_DOP", rate: 57.80, changed_at: "2026-01-15" },
  { id: "ex7", currency_pair: "USD_DOP", rate: 58.00, changed_at: "2026-02-01" },
  { id: "ex8", currency_pair: "USD_DOP", rate: 58.25, changed_at: "2026-03-01" },
  { id: "ex9", currency_pair: "USD_DOP", rate: 58.50, changed_at: "2026-03-15" },
];

const SHIPMENT_STATUS_CONFIG = {
  preparing: { label: "En préparation", color: "bg-amber-100 text-amber-800", icon: "📋" },
  shipped: { label: "Expédié", color: "bg-blue-100 text-blue-800", icon: "✈️" },
  received_rd: { label: "Reçu RD", color: "bg-cyan-100 text-cyan-800", icon: "📦" },
  distributed: { label: "Distribué", color: "bg-emerald-100 text-emerald-800", icon: "✅" },
};

const CATEGORY_CONFIG = {
  electronics: { label: "Électronique", icon: "📱", color: "bg-blue-100 text-blue-700" },
  clothing: { label: "Vêtements", icon: "👗", color: "bg-pink-100 text-pink-700" },
  food: { label: "Alimentaire", icon: "🍽️", color: "bg-amber-100 text-amber-700" },
  beauty: { label: "Beauté", icon: "💄", color: "bg-rose-100 text-rose-700" },
  auto_parts: { label: "Pièces auto", icon: "🔧", color: "bg-slate-100 text-slate-700" },
};

const WHATSAPP_TEMPLATES = {
  received: "Bonjou {nom}! Nou resevwa kòmand ou a ({ref}). Total la se {total} HTG. Voye peman an sou MonCash/Multiconnect.",
  paid: "Mesi {nom}! Peman {montant} HTG resevwa. Nap kòmande pwodui a pou ou.",
  ordered: "{nom}, pwodui ou a kòmande sou {plateforme}. Nap fè ou konnen lè li sou wout.",
  in_transit: "{nom}, kòmand ou a ({ref}) sou wout pou vin Dominikani. Tracking: {tracking}",
  arrived_rd: "Bon nouvèl {nom}! Kòmand ou a rive nan RD. Nap voye l bay ou bientô an Ayiti.",
  delivered_ht: "{nom}, kòmand ou a ({ref}) livre! Mesi pou konfyans ou. À bientô!",
  returned: "{nom}, nou remake gen yon pwoblem ak kòmand {ref}. Nap kontakte ou pou rezoud sa.",
};

const STATUS_CONFIG = {
  received: { label: "Reçue", color: "bg-amber-100 text-amber-800", icon: "📥", step: 1 },
  paid: { label: "Payée", color: "bg-blue-100 text-blue-800", icon: "💳", step: 2 },
  ordered: { label: "Commandée", color: "bg-indigo-100 text-indigo-800", icon: "🛒", step: 3 },
  in_transit: { label: "En transit", color: "bg-purple-100 text-purple-800", icon: "✈️", step: 4 },
  arrived_rd: { label: "Arrivée RD", color: "bg-cyan-100 text-cyan-800", icon: "📦", step: 5 },
  delivered_ht: { label: "Livrée HT", color: "bg-emerald-100 text-emerald-800", icon: "✅", step: 6 },
  returned: { label: "Retour", color: "bg-red-100 text-red-800", icon: "↩️", step: 7 },
  refunded: { label: "Remboursée", color: "bg-gray-100 text-gray-600", icon: "💸", step: 8 },
};

const PLATFORM_CONFIG = {
  amazon: { label: "Amazon", color: "bg-orange-100 text-orange-700", icon: "📦" },
  shein: { label: "Shein", color: "bg-pink-100 text-pink-700", icon: "👗" },
  alibaba: { label: "Alibaba", color: "bg-red-100 text-red-700", icon: "🏭" },
  aliexpress: { label: "AliExpress", color: "bg-rose-100 text-rose-700", icon: "🛍️" },
  local_rd: { label: "Fournisseur RD", color: "bg-green-100 text-green-700", icon: "🏪" },
  other: { label: "Autre", color: "bg-gray-100 text-gray-700", icon: "📋" },
};

const ROLE_CONFIG = {
  admin: { label: "Administrateur", icon: "👑", color: "bg-amber-100 text-amber-800", desc: "Accès complet à tout le système" },
  operations: { label: "Opérations", icon: "⚙️", color: "bg-blue-100 text-blue-800", desc: "Commandes, clients, catalogue, stock, groupage" },
  support: { label: "Support", icon: "🎧", color: "bg-green-100 text-green-800", desc: "Consultation commandes/clients, WhatsApp, factures" },
  accounting: { label: "Comptabilité", icon: "📊", color: "bg-violet-100 text-violet-800", desc: "Paiements, comptabilité, taux de change, export" },
};

// Matrice de permissions — quels modules chaque rôle peut voir
const PERMISSIONS = {
  admin: ["dashboard", "orders", "new-order", "order-detail", "clients", "new-client", "client-detail", "payments", "calculator", "accounting", "actual-costs", "catalogue", "new-product", "product-detail", "suppliers", "new-supplier", "supplier-detail", "groupage", "new-groupage", "groupage-detail", "stock", "new-stock-movement", "veille", "veille-detail", "exchange-history", "invoice", "order-templates", "new-template", "whatsapp-settings", "returns", "export", "settings", "team"],
  operations: ["dashboard", "orders", "new-order", "order-detail", "clients", "new-client", "client-detail", "payments", "calculator", "catalogue", "new-product", "product-detail", "suppliers", "supplier-detail", "groupage", "new-groupage", "groupage-detail", "stock", "new-stock-movement", "veille", "veille-detail", "invoice", "whatsapp-settings", "returns"],
  support: ["dashboard", "orders", "order-detail", "clients", "client-detail", "invoice", "whatsapp-settings"],
  accounting: ["dashboard", "orders", "order-detail", "payments", "calculator", "accounting", "actual-costs", "exchange-history", "invoice", "export"],
};

// --- Reducer principal ---
const initialState = {
  settings: DEMO_SETTINGS,
  zones: DEMO_ZONES,
  clients: DEMO_CLIENTS,
  orders: DEMO_ORDERS,
  payments: DEMO_PAYMENTS,
  products: DEMO_PRODUCTS,
  suppliers: DEMO_SUPPLIERS,
  shipment_groups: DEMO_SHIPMENT_GROUPS,
  stock_movements: DEMO_STOCK_MOVEMENTS,
  competitor_prices: DEMO_COMPETITOR_PRICES,
  exchange_history: DEMO_EXCHANGE_HISTORY,
  order_templates: [
    { id: "ot1", name: "Commande mensuelle Marie — Coques", client_id: "c1", platform: "amazon", items_json: [{ product_name: "iPhone 15 Case Silicone", quantity: 10, unit_price_usd: 8.99, weight_kg: 0.1 }], notes: "Commande régulière", last_used_at: "2026-03-20", use_count: 3, created_at: "2026-02-01" },
    { id: "ot2", name: "Paul — Câbles + Coques en gros", client_id: "c4", platform: "alibaba", items_json: [{ product_name: "Câbles USB-C (lot 50)", quantity: 1, unit_price_usd: 45.00, weight_kg: 2.0 }, { product_name: "Coques silicone (lot 30)", quantity: 1, unit_price_usd: 30.00, weight_kg: 1.5 }], notes: "Commande trimestrielle", last_used_at: "2026-03-24", use_count: 2, created_at: "2026-01-15" },
  ],
  returns: [],
  team: [
    { id: "u1", full_name: "Hesemy", role: "admin", phone: "+1809XXXXXXX", is_active: true, created_at: "2026-01-01" },
    { id: "u2", full_name: "Stéphanie", role: "operations", phone: "+50937112233", is_active: true, created_at: "2026-02-01" },
    { id: "u3", full_name: "Ricardo", role: "support", phone: "+50938445566", is_active: true, created_at: "2026-02-15" },
    { id: "u4", full_name: "Carla", role: "accounting", phone: "+1809778899", is_active: true, created_at: "2026-03-01" },
  ],
  currentUser: { id: "u1", full_name: "Hesemy", role: "admin" },
};

function appReducer(state, action) {
  switch (action.type) {
    case "ADD_CLIENT":
      return { ...state, clients: [...state.clients, { ...action.payload, id: "c" + Date.now(), created_at: new Date().toISOString().split("T")[0] }] };
    case "UPDATE_CLIENT":
      return { ...state, clients: state.clients.map((c) => (c.id === action.payload.id ? { ...c, ...action.payload } : c)) };
    case "ADD_ORDER":
      const newOrder = {
        ...action.payload,
        id: "o" + Date.now(),
        order_ref: `GS-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${String(state.orders.length + 1).padStart(3, "0")}`,
        created_at: new Date().toISOString().split("T")[0],
      };
      return { ...state, orders: [...state.orders, newOrder] };
    case "UPDATE_ORDER_STATUS":
      return { ...state, orders: state.orders.map((o) => (o.id === action.payload.id ? { ...o, status: action.payload.status } : o)) };
    case "ADD_PAYMENT":
      return { ...state, payments: [...state.payments, { ...action.payload, id: "p" + Date.now() }] };
    case "UPDATE_SETTINGS":
      return { ...state, settings: { ...state.settings, ...action.payload } };
    case "ADD_ZONE":
      return { ...state, zones: [...state.zones, { ...action.payload, id: "z" + Date.now() }] };
    case "UPDATE_ZONE":
      return { ...state, zones: state.zones.map((z) => (z.id === action.payload.id ? { ...z, ...action.payload } : z)) };
    case "ADD_PRODUCT":
      return { ...state, products: [...state.products, { ...action.payload, id: "pr" + Date.now(), created_at: new Date().toISOString().split("T")[0] }] };
    case "UPDATE_PRODUCT":
      return { ...state, products: state.products.map((p) => (p.id === action.payload.id ? { ...p, ...action.payload } : p)) };
    case "DELETE_PRODUCT":
      return { ...state, products: state.products.map((p) => (p.id === action.payload ? { ...p, is_active: false } : p)) };
    case "ADD_SUPPLIER":
      return { ...state, suppliers: [...state.suppliers, { ...action.payload, id: "s" + Date.now(), created_at: new Date().toISOString().split("T")[0] }] };
    case "UPDATE_SUPPLIER":
      return { ...state, suppliers: state.suppliers.map((s) => (s.id === action.payload.id ? { ...s, ...action.payload } : s)) };
    case "ADD_SHIPMENT_GROUP":
      return { ...state, shipment_groups: [...state.shipment_groups, { ...action.payload, id: "sg" + Date.now(), created_at: new Date().toISOString().split("T")[0] }] };
    case "UPDATE_SHIPMENT_GROUP":
      return { ...state, shipment_groups: state.shipment_groups.map((sg) => (sg.id === action.payload.id ? { ...sg, ...action.payload } : sg)) };
    case "ADD_STOCK_MOVEMENT": {
      const mv = { ...action.payload, id: "sm" + Date.now(), created_at: new Date().toISOString().split("T")[0] };
      const updatedProducts = state.products.map((p) => {
        if (p.id === mv.product_id) {
          return { ...p, stock_quantity: p.stock_quantity + mv.quantity };
        }
        return p;
      });
      return { ...state, stock_movements: [...state.stock_movements, mv], products: updatedProducts };
    }
    case "ADD_COMPETITOR_PRICE":
      return { ...state, competitor_prices: [...state.competitor_prices, { ...action.payload, id: "cp" + Date.now(), noted_at: new Date().toISOString().split("T")[0] }] };
    case "ADD_EXCHANGE_RATE":
      return { ...state, exchange_history: [...state.exchange_history, { ...action.payload, id: "ex" + Date.now(), changed_at: new Date().toISOString().split("T")[0] }] };
    case "UPDATE_ORDER_ACTUAL_COSTS":
      return { ...state, orders: state.orders.map((o) => (o.id === action.payload.id ? { ...o, actual_costs: action.payload.actual_costs } : o)) };
    case "ADD_ORDER_TEMPLATE":
      return { ...state, order_templates: [...(state.order_templates || []), { ...action.payload, id: "ot" + Date.now(), created_at: new Date().toISOString().split("T")[0], use_count: 0 }] };
    case "UPDATE_WHATSAPP_TEMPLATE":
      return { ...state, whatsapp_templates: (state.whatsapp_templates || []).map((t) => (t.status === action.payload.status ? { ...t, text: action.payload.text } : t)) };
    case "ADD_RETURN":
      return { ...state, returns: [...(state.returns || []), action.payload] };
    case "RESOLVE_RETURN":
      return { ...state, returns: (state.returns || []).map((r) => (r.id === action.payload ? { ...r, status: "resolved", resolved_at: new Date().toISOString().split("T")[0] } : r)) };
    case "ADD_TEAM_MEMBER":
      return { ...state, team: [...state.team, { ...action.payload, id: "u" + Date.now(), is_active: true, created_at: new Date().toISOString().split("T")[0] }] };
    case "UPDATE_TEAM_MEMBER":
      return { ...state, team: state.team.map((m) => (m.id === action.payload.id ? { ...m, ...action.payload } : m)) };
    case "TOGGLE_TEAM_MEMBER":
      return { ...state, team: state.team.map((m) => (m.id === action.payload ? { ...m, is_active: !m.is_active } : m)) };
    case "SWITCH_USER":
      return { ...state, currentUser: state.team.find((m) => m.id === action.payload) || state.currentUser };
    default:
      return state;
  }
}

// --- Composants utilitaires ---
const Badge = ({ children, className = "" }) => (
  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${className}`}>{children}</span>
);

const Card = ({ children, className = "", onClick }) => (
  <div onClick={onClick} className={`bg-white rounded-2xl border border-gray-100 shadow-sm ${onClick ? "active:bg-gray-50 transition-colors cursor-pointer" : ""} ${className}`}>
    {children}
  </div>
);

const KPICard = ({ icon, label, value, sub, accent = "text-gray-900" }) => (
  <Card className="p-3.5">
    <div className="flex items-start justify-between">
      <div className="min-w-0 flex-1">
        <p className="text-xs text-gray-500 font-medium truncate">{label}</p>
        <p className={`text-xl font-bold mt-0.5 ${accent}`}>{value}</p>
        {sub && <p className="text-[10px] text-gray-400 mt-0.5">{sub}</p>}
      </div>
      <span className="text-2xl ml-2">{icon}</span>
    </div>
  </Card>
);

const EmptyState = ({ icon, message, action, onAction }) => (
  <div className="flex flex-col items-center justify-center py-16 text-center">
    <div className="text-5xl mb-4">{icon}</div>
    <p className="text-gray-500 mb-4 text-sm">{message}</p>
    {action && (
      <button onClick={onAction} className="px-6 py-2.5 bg-gray-900 text-white rounded-full text-sm font-medium active:scale-95 transition-transform">
        {action}
      </button>
    )}
  </div>
);

const Toast = ({ message, type = "success", onClose }) => {
  useEffect(() => { const t = setTimeout(onClose, 3000); return () => clearTimeout(t); }, [onClose]);
  return (
    <div className={`fixed top-4 left-4 right-4 z-[60] max-w-md mx-auto p-3.5 rounded-2xl shadow-lg text-sm font-medium flex items-center gap-2 animate-slide-down ${type === "success" ? "bg-emerald-600 text-white" : "bg-red-600 text-white"}`}>
      <span>{type === "success" ? "✅" : "❌"}</span>
      <span className="flex-1">{message}</span>
      <button onClick={onClose} className="text-white/70 text-lg">×</button>
    </div>
  );
};

const BottomSheet = ({ open, title, children, onClose }) => {
  if (!open) return null;
  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-50" onClick={onClose} />
      <div className="fixed bottom-0 left-0 right-0 z-50 bg-white rounded-t-3xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white rounded-t-3xl px-5 pt-4 pb-2 border-b border-gray-100">
          <div className="w-10 h-1 bg-gray-300 rounded-full mx-auto mb-3" />
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-gray-900">{title}</h3>
            <button onClick={onClose} className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 active:scale-90 transition-transform">×</button>
          </div>
        </div>
        <div className="px-5 py-4 pb-8">{children}</div>
      </div>
    </>
  );
};

const Input = ({ label, ...props }) => (
  <div>
    <label className="block text-sm font-medium text-gray-700 mb-1.5">{label}</label>
    <input {...props} className={`w-full px-4 py-3 text-base rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent bg-white ${props.className || ""}`} />
  </div>
);

const Select = ({ label, options, ...props }) => (
  <div>
    <label className="block text-sm font-medium text-gray-700 mb-1.5">{label}</label>
    <select {...props} className="w-full px-4 py-3 text-base rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent bg-white appearance-none">
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  </div>
);

const formatHTG = (n) => n ? `${Number(n).toLocaleString("fr-FR", { minimumFractionDigits: 0, maximumFractionDigits: 0 })} G` : "0 G";
const formatUSD = (n) => n ? `$${Number(n).toFixed(2)}` : "$0.00";

const ProductImage = ({ src, name, size = "w-12 h-12", className = "" }) => {
  const [err, setErr] = useState(false);
  const cat = CATEGORY_CONFIG;
  const fallbackIcon = "📦";
  if (!src || err) {
    return (
      <div className={`${size} rounded-xl bg-gray-100 flex items-center justify-center text-lg shrink-0 ${className}`}>
        {fallbackIcon}
      </div>
    );
  }
  return (
    <img src={src} alt={name || "Produit"} loading="lazy" onError={() => setErr(true)}
      className={`${size} rounded-xl object-cover shrink-0 ${className}`} />
  );
};

// ============================================
// PAGE : DASHBOARD
// ============================================
function DashboardPage({ state, setPage, setDetail }) {
  const { orders, clients, payments, settings } = state;
  const today = new Date().toISOString().split("T")[0];

  const ordersToday = orders.filter((o) => o.created_at === today).length;
  const ordersPending = orders.filter((o) => ["received", "paid"].includes(o.status)).length;
  const ordersInTransit = orders.filter((o) => ["ordered", "in_transit", "arrived_rd"].includes(o.status)).length;
  const ordersDelivered = orders.filter((o) => o.status === "delivered_ht").length;

  const revenueMonth = orders.filter((o) => o.status === "delivered_ht").reduce((s, o) => s + (o.costs?.total_htg || 0), 0);
  const realProfit = orders.filter((o) => o.actual_costs).reduce((s, o) => s + (o.actual_costs.profit_usd || 0), 0);

  const totalPaid = payments.filter((p) => p.status === "confirmed").reduce((s, p) => s + p.amount_htg, 0);
  const totalDue = orders.filter((o) => !["returned", "refunded"].includes(o.status)).reduce((s, o) => s + (o.costs?.total_htg || 0), 0);
  const unpaidBalance = totalDue - totalPaid;

  const clientsB2B = clients.filter((c) => c.client_type === "b2b").length;
  const clientsB2C = clients.filter((c) => c.client_type === "b2c").length;

  const returnsCount = orders.filter((o) => ["returned", "refunded"].includes(o.status)).length;
  const groupagePending = (state.shipment_groups || []).filter((sg) => sg.status === "preparing").length;

  const recentOrders = [...orders].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 6);

  // Mini bar chart data — commandes par statut
  const statusCounts = Object.entries(STATUS_CONFIG).map(([key, cfg]) => ({
    key, label: cfg.label, icon: cfg.icon,
    count: orders.filter((o) => o.status === key).length,
  })).filter((s) => s.count > 0);
  const maxCount = Math.max(...statusCounts.map((s) => s.count), 1);

  // Répartition plateforme
  const platCounts = {};
  orders.forEach((o) => { platCounts[o.platform] = (platCounts[o.platform] || 0) + 1; });
  const totalOrders = orders.length || 1;

  // Alertes
  const alerts = [];
  if (ordersPending > 0) alerts.push({ icon: "⏳", text: `${ordersPending} commande(s) en attente`, type: "warning" });
  if (unpaidBalance > settings.unpaid_alert_threshold_htg) alerts.push({ icon: "💰", text: `Soldes impayés: ${formatHTG(unpaidBalance)}`, type: "danger" });
  orders.filter((o) => o.status === "received" && daysDiff(o.created_at) > 2).forEach((o) => {
    alerts.push({ icon: "🔴", text: `${o.order_ref} en attente +48h`, type: "danger" });
  });
  const lowStockProducts = (state.products || []).filter((p) => p.is_active && p.stock_quantity <= p.min_stock_alert);
  if (lowStockProducts.length > 0) alerts.push({ icon: "📦", text: `${lowStockProducts.length} produit(s) en stock faible`, type: "warning" });
  const beatenProducts = (state.products || []).filter((p) => {
    const myPrice = p.selling_price_usd * settings.usd_htg_rate;
    const competitorPrices = (state.competitor_prices || []).filter((cp) => cp.product_id === p.id);
    return competitorPrices.some((cp) => cp.price_htg < myPrice);
  });
  if (beatenProducts.length > 0) alerts.push({ icon: "👁️", text: `${beatenProducts.length} produit(s) battu(s) par un concurrent`, type: "warning" });
  if (groupagePending > 0) alerts.push({ icon: "🚢", text: `${groupagePending} lot(s) en préparation`, type: "warning" });
  if (returnsCount > 0) alerts.push({ icon: "↩️", text: `${returnsCount} retour(s) / remboursement(s)`, type: "warning" });

  return (
    <div className="space-y-5">
      {/* En-tête */}
      <div>
        <p className="text-sm text-gray-500">Bonjou 👋</p>
        <h2 className="text-2xl font-black text-gray-900">{settings.business_name}</h2>
        <p className="text-xs text-gray-400 mt-0.5">{today} • Taux: {settings.usd_htg_rate} HTG/USD</p>
      </div>

      {/* KPIs — 8 cartes */}
      <div className="grid grid-cols-2 gap-3">
        <KPICard icon="📥" label="Commandes aujourd'hui" value={ordersToday} sub={`${orders.length} total`} />
        <KPICard icon="⏳" label="En attente" value={ordersPending} accent={ordersPending > 0 ? "text-amber-600" : "text-gray-900"} sub={`${ordersInTransit} en transit`} />
        <KPICard icon="💰" label="Revenu mois" value={formatHTG(revenueMonth)} accent="text-emerald-600" sub={`${formatUSD(revenueMonth / settings.usd_htg_rate)}`} />
        <KPICard icon="📈" label="Profit réel" value={realProfit > 0 ? formatUSD(realProfit) : "—"} accent="text-violet-600" sub={`${ordersDelivered} livrée(s)`} />
        <KPICard icon="👥" label="Clients" value={clients.length} sub={`${clientsB2B} B2B • ${clientsB2C} B2C`} />
        <KPICard icon="📦" label="Stock faible" value={lowStockProducts.length} accent={lowStockProducts.length > 0 ? "text-red-600" : "text-emerald-600"} sub={`${(state.products || []).filter((p) => p.is_active).length} produits`} />
        <KPICard icon="💵" label="Soldes impayés" value={unpaidBalance > 0 ? formatHTG(unpaidBalance) : "0 G"} accent={unpaidBalance > 0 ? "text-red-600" : "text-emerald-600"} />
        <KPICard icon="🚢" label="Lots en cours" value={groupagePending} sub={`${(state.shipment_groups || []).length} total`} />
      </div>

      {/* Mini graphique — commandes par statut */}
      <Card className="p-4">
        <h3 className="text-sm font-bold text-gray-700 mb-3">Commandes par statut</h3>
        <div className="space-y-2">
          {statusCounts.map((s) => (
            <div key={s.key} className="flex items-center gap-2">
              <span className="text-sm w-6">{s.icon}</span>
              <span className="text-xs text-gray-500 w-20 truncate">{s.label}</span>
              <div className="flex-1 h-5 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full bg-gray-900 rounded-full transition-all" style={{ width: `${(s.count / maxCount) * 100}%` }} />
              </div>
              <span className="text-xs font-bold w-6 text-right">{s.count}</span>
            </div>
          ))}
        </div>
      </Card>

      {/* Répartition plateformes */}
      <Card className="p-4">
        <h3 className="text-sm font-bold text-gray-700 mb-3">Répartition par plateforme</h3>
        <div className="flex gap-1 h-4 rounded-full overflow-hidden mb-2">
          {Object.entries(platCounts).map(([plat, count]) => {
            const colors = { amazon: "bg-orange-500", shein: "bg-pink-500", alibaba: "bg-red-500", aliexpress: "bg-rose-500", local_rd: "bg-green-500", other: "bg-gray-500" };
            return <div key={plat} className={`${colors[plat] || "bg-gray-400"} transition-all`} style={{ width: `${(count / totalOrders) * 100}%` }} />;
          })}
        </div>
        <div className="flex flex-wrap gap-2">
          {Object.entries(platCounts).map(([plat, count]) => {
            const pc = PLATFORM_CONFIG[plat];
            return (
              <span key={plat} className="text-[10px] text-gray-500">{pc?.icon} {pc?.label}: {count} ({((count / totalOrders) * 100).toFixed(0)}%)</span>
            );
          })}
        </div>
      </Card>

      {/* Alertes */}
      {alerts.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-bold text-gray-700">Alertes ({alerts.length})</h3>
          {alerts.map((a, i) => (
            <div key={i} className={`flex items-center gap-2.5 p-3 rounded-xl text-sm ${a.type === "danger" ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700"}`}>
              <span>{a.icon}</span>
              <span className="font-medium">{a.text}</span>
            </div>
          ))}
        </div>
      )}

      {/* Actions rapides */}
      <div className="grid grid-cols-2 gap-3">
        {[
          { icon: "➕", label: "Nouvelle commande", action: () => setPage("new-order") },
          { icon: "👤", label: "Nouveau client", action: () => setPage("new-client") },
          { icon: "📦", label: "Catalogue", action: () => setPage("catalogue") },
          { icon: "🧮", label: "Calculateur", action: () => setPage("calculator") },
        ].map((a, i) => (
          <button key={i} onClick={a.action} className="flex items-center gap-2.5 p-3.5 bg-gray-50 rounded-2xl active:bg-gray-100 transition-colors">
            <span className="text-xl">{a.icon}</span>
            <span className="text-sm font-semibold text-gray-700">{a.label}</span>
          </button>
        ))}
      </div>

      {/* Commandes récentes */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-gray-700">Commandes récentes</h3>
          <button onClick={() => setPage("orders")} className="text-xs font-semibold text-gray-500">Voir tout →</button>
        </div>
        <div className="space-y-2">
          {recentOrders.map((o) => {
            const client = clients.find((c) => c.id === o.client_id);
            const sc = STATUS_CONFIG[o.status];
            return (
              <Card key={o.id} onClick={() => { setDetail({ type: "order", data: o }); setPage("order-detail"); }} className="p-3.5">
                <div className="flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-gray-900">{o.order_ref}</span>
                      <Badge className={sc.color}>{sc.icon} {sc.label}</Badge>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">{client?.full_name} • {PLATFORM_CONFIG[o.platform]?.label}</p>
                  </div>
                  <div className="text-right ml-3">
                    <p className="text-sm font-bold text-gray-900">{formatHTG(o.costs?.total_htg)}</p>
                    <p className="text-[10px] text-gray-400">{o.items?.length} article(s)</p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ============================================
// PAGE : CLIENTS
// ============================================
function ClientsPage({ state, dispatch, setPage, setDetail, setToast }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const filtered = state.clients.filter((c) => {
    const matchSearch = c.full_name.toLowerCase().includes(search.toLowerCase()) || c.whatsapp.includes(search);
    const matchFilter = filter === "all" || c.client_type === filter;
    return matchSearch && matchFilter;
  });

  const getClientBalance = (clientId) => {
    const due = state.orders.filter((o) => o.client_id === clientId && !["returned", "refunded"].includes(o.status)).reduce((s, o) => s + (o.costs?.total_htg || 0), 0);
    const paid = state.payments.filter((p) => p.client_id === clientId && p.status === "confirmed").reduce((s, p) => s + p.amount_htg, 0);
    return due - paid;
  };

  return (
    <div className="space-y-4">
      {/* Barre de recherche */}
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">🔍</span>
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher un client..." className="w-full pl-10 pr-4 py-3 text-base rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-900 bg-white" />
      </div>

      {/* Filtres */}
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4">
        {[{ id: "all", label: "Tous" }, { id: "b2b", label: "B2B" }, { id: "b2c", label: "B2C" }].map((f) => (
          <button key={f.id} onClick={() => setFilter(f.id)} className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${filter === f.id ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600"}`}>
            {f.label} ({f.id === "all" ? state.clients.length : state.clients.filter((c) => c.client_type === f.id).length})
          </button>
        ))}
      </div>

      {/* Liste */}
      {filtered.length === 0 ? (
        <EmptyState icon="👤" message="Aucun client trouvé" action="Ajouter un client" onAction={() => setPage("new-client")} />
      ) : (
        <div className="space-y-2">
          {filtered.map((c) => {
            const balance = getClientBalance(c.id);
            const zone = state.zones.find((z) => z.id === c.delivery_zone_id);
            const orderCount = state.orders.filter((o) => o.client_id === c.id).length;
            return (
              <Card key={c.id} onClick={() => { setDetail({ type: "client", data: c }); setPage("client-detail"); }} className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold text-white ${c.client_type === "b2b" ? "bg-violet-500" : "bg-sky-500"}`}>
                      {c.full_name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-gray-900 truncate">{c.full_name}</p>
                        <Badge className={c.client_type === "b2b" ? "bg-violet-100 text-violet-700" : "bg-sky-100 text-sky-700"}>{c.client_type.toUpperCase()}</Badge>
                      </div>
                      <p className="text-xs text-gray-500">{c.city} • {zone?.name || "—"} • {orderCount} cmd</p>
                    </div>
                  </div>
                  <div className="text-right ml-3">
                    {balance > 0 ? (
                      <p className="text-sm font-bold text-red-600">{formatHTG(balance)}</p>
                    ) : (
                      <p className="text-xs text-emerald-600 font-semibold">Soldé ✓</p>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ============================================
// PAGE : NOUVEAU CLIENT
// ============================================
function NewClientPage({ state, dispatch, setPage, setToast }) {
  const [form, setForm] = useState({ full_name: "", whatsapp: "", city: "", country: "HT", client_type: "b2c", delivery_zone_id: state.zones[0]?.id || "", commission_override: "", notes: "" });

  const handleSubmit = () => {
    if (!form.full_name || !form.whatsapp) { setToast({ message: "Nom et WhatsApp requis", type: "error" }); return; }
    dispatch({ type: "ADD_CLIENT", payload: { ...form, commission_override: form.commission_override ? Number(form.commission_override) : null } });
    setToast({ message: `Client ${form.full_name} ajouté!`, type: "success" });
    setPage("clients");
  };

  return (
    <div className="space-y-4">
      <Input label="Nom complet *" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} placeholder="Ex: Marie Joseph" />
      <Input label="WhatsApp *" type="tel" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} placeholder="+509..." />
      <Input label="Ville" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Ex: Port-au-Prince" />
      <Select label="Pays" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} options={[{ value: "HT", label: "🇭🇹 Haïti" }, { value: "DO", label: "🇩🇴 Rép. Dominicaine" }]} />
      <Select label="Type de client" value={form.client_type} onChange={(e) => setForm({ ...form, client_type: e.target.value })} options={[{ value: "b2c", label: "B2C — Particulier" }, { value: "b2b", label: "B2B — Marchande" }]} />
      <Select label="Zone de livraison" value={form.delivery_zone_id} onChange={(e) => setForm({ ...form, delivery_zone_id: e.target.value })} options={state.zones.filter((z) => z.is_active).map((z) => ({ value: z.id, label: `${z.name} (×${z.coefficient})` }))} />
      {form.client_type === "b2b" && (
        <Input label="Commission custom (%)" type="number" inputMode="decimal" value={form.commission_override} onChange={(e) => setForm({ ...form, commission_override: e.target.value })} placeholder={`Défaut: ${state.settings.commission_default_pct}%`} />
      )}
      <Input label="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Notes libres..." />
      <button onClick={handleSubmit} className="w-full py-3.5 bg-gray-900 text-white rounded-2xl text-base font-semibold active:scale-[0.97] transition-transform mt-4">
        Enregistrer le client
      </button>
    </div>
  );
}

// ============================================
// PAGE : DÉTAIL CLIENT
// ============================================
function ClientDetailPage({ state, detail, setPage, setDetail }) {
  const client = detail?.data;
  if (!client) return null;

  const zone = state.zones.find((z) => z.id === client.delivery_zone_id);
  const clientOrders = state.orders.filter((o) => o.client_id === client.id);
  const clientPayments = state.payments.filter((p) => p.client_id === client.id && p.status === "confirmed");
  const totalDue = clientOrders.filter((o) => !["returned", "refunded"].includes(o.status)).reduce((s, o) => s + (o.costs?.total_htg || 0), 0);
  const totalPaid = clientPayments.reduce((s, p) => s + p.amount_htg, 0);
  const balance = totalDue - totalPaid;

  return (
    <div className="space-y-5">
      {/* Profil */}
      <div className="text-center">
        <div className={`w-16 h-16 rounded-full mx-auto flex items-center justify-center text-xl font-bold text-white ${client.client_type === "b2b" ? "bg-violet-500" : "bg-sky-500"}`}>
          {client.full_name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
        </div>
        <h2 className="text-xl font-black text-gray-900 mt-2">{client.full_name}</h2>
        <div className="flex items-center justify-center gap-2 mt-1">
          <Badge className={client.client_type === "b2b" ? "bg-violet-100 text-violet-700" : "bg-sky-100 text-sky-700"}>{client.client_type.toUpperCase()}</Badge>
          <span className="text-sm text-gray-500">{client.city} • {zone?.name || "—"}</span>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="p-3 text-center">
          <p className="text-lg font-bold text-gray-900">{clientOrders.length}</p>
          <p className="text-[10px] text-gray-500">Commandes</p>
        </Card>
        <Card className="p-3 text-center">
          <p className="text-lg font-bold text-emerald-600">{formatHTG(totalPaid)}</p>
          <p className="text-[10px] text-gray-500">Total payé</p>
        </Card>
        <Card className="p-3 text-center">
          <p className={`text-lg font-bold ${balance > 0 ? "text-red-600" : "text-emerald-600"}`}>{balance > 0 ? formatHTG(balance) : "0 G"}</p>
          <p className="text-[10px] text-gray-500">Solde dû</p>
        </Card>
      </div>

      {/* Actions WhatsApp */}
      <a href={`https://wa.me/${client.whatsapp.replace(/[^0-9]/g, "")}`} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 w-full py-3 bg-emerald-600 text-white rounded-2xl font-semibold active:scale-[0.97] transition-transform">
        <span>📱</span> Contacter sur WhatsApp
      </a>

      {/* Commandes du client */}
      <div>
        <h3 className="text-sm font-bold text-gray-700 mb-2">Historique commandes</h3>
        {clientOrders.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-4">Aucune commande</p>
        ) : (
          <div className="space-y-2">
            {clientOrders.map((o) => {
              const sc = STATUS_CONFIG[o.status];
              return (
                <Card key={o.id} onClick={() => { setDetail({ type: "order", data: o }); setPage("order-detail"); }} className="p-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-sm font-bold">{o.order_ref}</span>
                      <Badge className={`ml-2 ${sc.color}`}>{sc.label}</Badge>
                    </div>
                    <span className="text-sm font-bold">{formatHTG(o.costs?.total_htg)}</span>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Info supplémentaire */}
      <Card className="p-4 space-y-2">
        <div className="flex justify-between text-sm"><span className="text-gray-500">Commission</span><span className="font-semibold">{client.commission_override || state.settings.commission_default_pct}%</span></div>
        <div className="flex justify-between text-sm"><span className="text-gray-500">Zone</span><span className="font-semibold">{zone?.name} (×{zone?.coefficient})</span></div>
        <div className="flex justify-between text-sm"><span className="text-gray-500">Pays</span><span className="font-semibold">{client.country === "HT" ? "🇭🇹 Haïti" : "🇩🇴 RD"}</span></div>
        {client.notes && <div className="flex justify-between text-sm"><span className="text-gray-500">Notes</span><span className="font-semibold">{client.notes}</span></div>}
      </Card>
    </div>
  );
}

// ============================================
// PAGE : COMMANDES
// ============================================
function OrdersPage({ state, setPage, setDetail }) {
  const [filter, setFilter] = useState("all");
  const statuses = Object.entries(STATUS_CONFIG);

  const filtered = filter === "all" ? state.orders : state.orders.filter((o) => o.status === filter);
  const sorted = [...filtered].sort((a, b) => b.created_at.localeCompare(a.created_at));

  return (
    <div className="space-y-4">
      {/* Filtres horizontaux */}
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4">
        <button onClick={() => setFilter("all")} className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${filter === "all" ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600"}`}>
          Tout ({state.orders.length})
        </button>
        {statuses.map(([key, cfg]) => {
          const count = state.orders.filter((o) => o.status === key).length;
          if (count === 0) return null;
          return (
            <button key={key} onClick={() => setFilter(key)} className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${filter === key ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600"}`}>
              {cfg.icon} {cfg.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Liste */}
      {sorted.length === 0 ? (
        <EmptyState icon="📋" message="Aucune commande" action="Nouvelle commande" onAction={() => setPage("new-order")} />
      ) : (
        <div className="space-y-2">
          {sorted.map((o) => {
            const client = state.clients.find((c) => c.id === o.client_id);
            const sc = STATUS_CONFIG[o.status];
            const pc = PLATFORM_CONFIG[o.platform];
            return (
              <Card key={o.id} onClick={() => { setDetail({ type: "order", data: o }); setPage("order-detail"); }} className="p-4">
                <div className="flex items-start justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-gray-900">{o.order_ref}</span>
                      <Badge className={sc.color}>{sc.icon} {sc.label}</Badge>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">{client?.full_name}</p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <Badge className={pc?.color || "bg-gray-100 text-gray-600"}>{pc?.icon} {pc?.label}</Badge>
                      <span className="text-[10px] text-gray-400">{o.items?.length} article(s) • {o.created_at}</span>
                    </div>
                  </div>
                  <div className="text-right ml-3">
                    <p className="text-base font-bold text-gray-900">{formatHTG(o.costs?.total_htg)}</p>
                    <p className="text-[10px] text-gray-400">{formatUSD(o.costs?.total_usd)}</p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ============================================
// PAGE : DÉTAIL COMMANDE
// ============================================
function OrderDetailPage({ state, dispatch, detail, setPage, setToast }) {
  const order = detail?.data;
  if (!order) return null;

  const client = state.clients.find((c) => c.id === order.client_id);
  const zone = state.zones.find((z) => z.id === order.delivery_zone_id);
  const sc = STATUS_CONFIG[order.status];
  const pc = PLATFORM_CONFIG[order.platform];
  const orderPayments = state.payments.filter((p) => p.order_id === order.id && p.status === "confirmed");
  const totalPaid = orderPayments.reduce((s, p) => s + p.amount_htg, 0);
  const remaining = (order.costs?.total_htg || 0) - totalPaid;
  const [showWhatsApp, setShowWhatsApp] = useState(false);

  const nextStatus = {
    received: "paid", paid: "ordered", ordered: "in_transit",
    in_transit: "arrived_rd", arrived_rd: "delivered_ht",
  };

  const handleAdvanceStatus = () => {
    const next = nextStatus[order.status];
    if (next) {
      dispatch({ type: "UPDATE_ORDER_STATUS", payload: { id: order.id, status: next } });
      order.status = next;
      setToast({ message: `Statut → ${STATUS_CONFIG[next].label}`, type: "success" });
    }
  };

  const whatsappMsg = WHATSAPP_TEMPLATES[order.status]
    ?.replace("{nom}", client?.full_name || "")
    .replace("{ref}", order.order_ref)
    .replace("{total}", formatHTG(order.costs?.total_htg))
    .replace("{montant}", formatHTG(totalPaid))
    .replace("{plateforme}", pc?.label || "")
    .replace("{tracking}", "—");

  return (
    <div className="space-y-5">
      {/* En-tête */}
      <div className="text-center">
        <p className="text-2xl">{sc.icon}</p>
        <h2 className="text-xl font-black text-gray-900">{order.order_ref}</h2>
        <Badge className={`mt-1 ${sc.color}`}>{sc.label}</Badge>
      </div>

      {/* Timeline de statut */}
      <div className="flex items-center justify-between px-2">
        {Object.entries(STATUS_CONFIG).slice(0, 6).map(([key, cfg], i) => {
          const isActive = cfg.step <= sc.step;
          const isCurrent = key === order.status;
          return (
            <div key={key} className="flex flex-col items-center flex-1">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs ${isCurrent ? "bg-gray-900 text-white ring-2 ring-gray-400" : isActive ? "bg-emerald-500 text-white" : "bg-gray-200 text-gray-400"}`}>
                {isActive && !isCurrent ? "✓" : cfg.step}
              </div>
              <p className="text-[8px] text-gray-400 mt-1 text-center leading-tight">{cfg.label}</p>
            </div>
          );
        })}
      </div>

      {/* Client */}
      <Card className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold text-white ${client?.client_type === "b2b" ? "bg-violet-500" : "bg-sky-500"}`}>
              {client?.full_name?.split(" ").map((n) => n[0]).join("").slice(0, 2)}
            </div>
            <div>
              <p className="text-sm font-bold">{client?.full_name}</p>
              <p className="text-xs text-gray-500">{client?.city} • {zone?.name}</p>
            </div>
          </div>
          <Badge className={pc?.color}>{pc?.icon} {pc?.label}</Badge>
        </div>
      </Card>

      {/* Articles */}
      <div>
        <h3 className="text-sm font-bold text-gray-700 mb-2">Articles ({order.items?.length})</h3>
        <Card className="divide-y divide-gray-50">
          {order.items?.map((item, i) => {
            const matchedProduct = (state.products || []).find((p) => p.name.toLowerCase() === item.product_name.toLowerCase() || p.name.toLowerCase().includes(item.product_name.toLowerCase().split(" ")[0]));
            return (
              <div key={i} className="p-3 flex items-center gap-3">
                <ProductImage src={matchedProduct?.image_url} name={item.product_name} size="w-11 h-11" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-gray-900 truncate">{item.product_name}</p>
                  <p className="text-xs text-gray-500">{item.quantity}× {formatUSD(item.unit_price_usd)} • {item.weight_kg}kg</p>
                </div>
                <p className="text-sm font-bold text-gray-900 ml-2 shrink-0">{formatUSD(item.subtotal_usd)}</p>
              </div>
            );
          })}
        </Card>
      </div>

      {/* Décomposition des coûts */}
      <div>
        <h3 className="text-sm font-bold text-gray-700 mb-2">Détail des coûts</h3>
        <Card className="p-4 space-y-2">
          {[
            ["Sous-total produits", formatUSD(order.costs?.subtotal)],
            ["Shipping international", formatUSD(order.costs?.shipping_intl)],
            ["Shipping RD→HT", formatUSD(order.costs?.shipping_rd_ht)],
            [`Commission (${client?.commission_override || state.settings.commission_default_pct}%)`, formatUSD(order.costs?.commission)],
            [`Buffer douane (${state.settings.customs_buffer_pct}%)`, formatUSD(order.costs?.customs_buffer)],
            ["Frais paiement", formatUSD(order.costs?.payment_fees)],
          ].map(([label, val], i) => (
            <div key={i} className="flex justify-between text-sm">
              <span className="text-gray-500">{label}</span>
              <span className="font-medium">{val}</span>
            </div>
          ))}
          <div className="border-t border-gray-100 pt-2 mt-2">
            <div className="flex justify-between text-base font-bold">
              <span>Total USD</span><span>{formatUSD(order.costs?.total_usd)}</span>
            </div>
            <div className="flex justify-between text-lg font-black text-emerald-600">
              <span>Total HTG</span><span>{formatHTG(order.costs?.total_htg)}</span>
            </div>
            <p className="text-[10px] text-gray-400 text-right">Taux: {order.costs?.exchange_rate} HTG/USD</p>
          </div>
        </Card>
      </div>

      {/* Paiements */}
      <div>
        <h3 className="text-sm font-bold text-gray-700 mb-2">Paiements</h3>
        <Card className="p-4">
          {orderPayments.length === 0 ? (
            <p className="text-sm text-gray-400 text-center">Aucun paiement enregistré</p>
          ) : (
            <div className="space-y-2">
              {orderPayments.map((p) => (
                <div key={p.id} className="flex items-center justify-between text-sm">
                  <div>
                    <span className="font-medium">{p.method.toUpperCase()}</span>
                    <span className="text-gray-400 ml-2 text-xs">{p.reference}</span>
                  </div>
                  <span className="font-bold text-emerald-600">{formatHTG(p.amount_htg)}</span>
                </div>
              ))}
            </div>
          )}
          <div className={`mt-3 pt-3 border-t border-gray-100 flex justify-between text-sm font-bold ${remaining > 0 ? "text-red-600" : "text-emerald-600"}`}>
            <span>Reste à payer</span>
            <span>{remaining > 0 ? formatHTG(remaining) : "Soldé ✓"}</span>
          </div>
        </Card>
      </div>

      {/* Actions */}
      <div className="space-y-2">
        {nextStatus[order.status] && (
          <button onClick={handleAdvanceStatus} className="w-full py-3.5 bg-gray-900 text-white rounded-2xl text-base font-semibold active:scale-[0.97] transition-transform">
            Passer → {STATUS_CONFIG[nextStatus[order.status]]?.label}
          </button>
        )}
        <button onClick={() => setShowWhatsApp(true)} className="w-full py-3.5 bg-emerald-600 text-white rounded-2xl text-base font-semibold active:scale-[0.97] transition-transform">
          📱 Envoyer WhatsApp
        </button>
        <button onClick={() => { setDetail({ type: "invoice", data: order }); setPage("invoice"); }} className="w-full py-3.5 bg-blue-600 text-white rounded-2xl text-base font-semibold active:scale-[0.97] transition-transform">
          🧾 Générer le reçu
        </button>
      </div>

      {/* Bottom Sheet WhatsApp */}
      <BottomSheet open={showWhatsApp} title="Message WhatsApp" onClose={() => setShowWhatsApp(false)}>
        <div className="space-y-4">
          <div className="bg-emerald-50 rounded-xl p-4">
            <p className="text-sm text-emerald-900 leading-relaxed">{whatsappMsg}</p>
          </div>
          <a href={`https://wa.me/${client?.whatsapp?.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(whatsappMsg || "")}`} target="_blank" rel="noreferrer"
            className="block w-full py-3.5 bg-emerald-600 text-white rounded-2xl text-base font-semibold text-center active:scale-[0.97] transition-transform">
            Ouvrir WhatsApp →
          </a>
        </div>
      </BottomSheet>
    </div>
  );
}

// ============================================
// PAGE : NOUVELLE COMMANDE
// ============================================
function NewOrderPage({ state, dispatch, setPage, setToast }) {
  const [form, setForm] = useState({
    client_id: state.clients[0]?.id || "",
    platform: "amazon",
    delivery_zone_id: "",
    shipping_intl: "",
    payment_fees: "",
    notes: "",
  });

  const [items, setItems] = useState([{ product_name: "", quantity: 1, unit_price_usd: "", weight_kg: "", notes: "" }]);

  const selectedClient = state.clients.find((c) => c.id === form.client_id);

  useEffect(() => {
    if (selectedClient?.delivery_zone_id) {
      setForm((f) => ({ ...f, delivery_zone_id: selectedClient.delivery_zone_id }));
    }
  }, [selectedClient]);

  const addItem = () => setItems([...items, { product_name: "", quantity: 1, unit_price_usd: "", weight_kg: "", notes: "" }]);
  const removeItem = (i) => setItems(items.filter((_, idx) => idx !== i));
  const updateItem = (i, field, val) => setItems(items.map((it, idx) => idx === i ? { ...it, [field]: val } : it));

  // Calculs
  const zone = state.zones.find((z) => z.id === form.delivery_zone_id);
  const commissionPct = selectedClient?.commission_override || state.settings.commission_default_pct;

  const subtotal = items.reduce((s, it) => s + (Number(it.quantity) * Number(it.unit_price_usd || 0)), 0);
  const totalWeight = items.reduce((s, it) => s + (Number(it.quantity) * Number(it.weight_kg || 0)), 0);
  const shippingIntl = Number(form.shipping_intl) || 0;
  const shippingRdHt = totalWeight * state.settings.domex_rate_per_kg * (zone?.coefficient || 1);
  const commission = subtotal * (commissionPct / 100);
  const customsBuffer = subtotal * (state.settings.customs_buffer_pct / 100);
  const paymentFees = Number(form.payment_fees) || 0;
  const totalUsd = subtotal + shippingIntl + shippingRdHt + commission + customsBuffer + paymentFees;
  const totalHtg = totalUsd * state.settings.usd_htg_rate;

  const handleSubmit = () => {
    if (!form.client_id || items.every((it) => !it.product_name)) {
      setToast({ message: "Client et au moins 1 article requis", type: "error" });
      return;
    }
    const orderItems = items.filter((it) => it.product_name).map((it) => ({
      ...it,
      quantity: Number(it.quantity),
      unit_price_usd: Number(it.unit_price_usd),
      weight_kg: Number(it.weight_kg) || 0,
      subtotal_usd: Number(it.quantity) * Number(it.unit_price_usd),
    }));
    dispatch({
      type: "ADD_ORDER",
      payload: {
        client_id: form.client_id,
        delivery_zone_id: form.delivery_zone_id,
        platform: form.platform,
        status: "received",
        notes: form.notes,
        items: orderItems,
        costs: {
          subtotal, shipping_intl: shippingIntl, shipping_rd_ht: shippingRdHt,
          commission, customs_buffer: customsBuffer, payment_fees: paymentFees,
          total_usd: totalUsd, total_htg: totalHtg, exchange_rate: state.settings.usd_htg_rate,
        },
      },
    });
    setToast({ message: "Commande créée!", type: "success" });
    setPage("orders");
  };

  return (
    <div className="space-y-5">
      {/* Client & Plateforme */}
      <Select label="Client *" value={form.client_id} onChange={(e) => setForm({ ...form, client_id: e.target.value })}
        options={state.clients.map((c) => ({ value: c.id, label: `${c.full_name} (${c.client_type.toUpperCase()})` }))} />
      <Select label="Plateforme" value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value })}
        options={Object.entries(PLATFORM_CONFIG).map(([k, v]) => ({ value: k, label: `${v.icon} ${v.label}` }))} />
      <Select label="Zone de livraison" value={form.delivery_zone_id} onChange={(e) => setForm({ ...form, delivery_zone_id: e.target.value })}
        options={state.zones.filter((z) => z.is_active).map((z) => ({ value: z.id, label: `${z.name} (×${z.coefficient})` }))} />

      {/* Articles */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-bold text-gray-700">Articles du panier</h3>
          <button onClick={addItem} className="text-xs font-semibold text-gray-900 bg-gray-100 px-3 py-1.5 rounded-full active:scale-95 transition-transform">+ Ajouter</button>
        </div>
        <div className="space-y-3">
          {items.map((item, i) => (
            <Card key={i} className="p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-gray-400">Article {i + 1}</span>
                {items.length > 1 && (
                  <button onClick={() => removeItem(i)} className="text-xs text-red-500 font-semibold">Supprimer</button>
                )}
              </div>
              <div className="space-y-3">
                {/* Sélection depuis le catalogue ou saisie libre */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Produit</label>
                  <select value={item.product_id || ""} onChange={(e) => {
                    const productId = e.target.value;
                    if (productId) {
                      const prod = state.products.find((p) => p.id === productId);
                      if (prod) {
                        updateItem(i, "product_name", prod.name);
                        updateItem(i, "unit_price_usd", String(prod.selling_price_usd));
                        updateItem(i, "weight_kg", String(prod.weight_kg || ""));
                        updateItem(i, "product_id", productId);
                      }
                    } else {
                      updateItem(i, "product_id", "");
                    }
                  }} className="w-full px-4 py-3 text-base rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-900 bg-white appearance-none">
                    <option value="">— Saisie libre —</option>
                    {(state.products || []).filter((p) => p.is_active).map((p) => {
                      const cat = CATEGORY_CONFIG[p.category];
                      return <option key={p.id} value={p.id}>{cat?.icon} {p.name} — {formatUSD(p.selling_price_usd)}</option>;
                    })}
                  </select>
                </div>
                {/* Photo preview si produit sélectionné */}
                {item.product_id && (() => {
                  const selProd = (state.products || []).find((pp) => pp.id === item.product_id);
                  return selProd?.image_url ? (
                    <div className="flex items-center gap-3 bg-gray-50 rounded-xl p-2">
                      <ProductImage src={selProd.image_url} name={selProd.name} size="w-12 h-12" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-gray-900 truncate">{selProd.name}</p>
                        <p className="text-[10px] text-gray-500">{CATEGORY_CONFIG[selProd.category]?.label} • Stock: {selProd.stock_quantity}</p>
                      </div>
                    </div>
                  ) : null;
                })()}
                <Input label="Nom du produit" value={item.product_name} onChange={(e) => updateItem(i, "product_name", e.target.value)} placeholder="Ex: iPhone 15 Case" />
                <div className="grid grid-cols-3 gap-3">
                  <Input label="Qté" type="number" inputMode="numeric" value={item.quantity} onChange={(e) => updateItem(i, "quantity", e.target.value)} />
                  <Input label="Prix USD" type="number" inputMode="decimal" value={item.unit_price_usd} onChange={(e) => updateItem(i, "unit_price_usd", e.target.value)} />
                  <Input label="Poids kg" type="number" inputMode="decimal" value={item.weight_kg} onChange={(e) => updateItem(i, "weight_kg", e.target.value)} />
                </div>
                {item.unit_price_usd && item.quantity && (
                  <p className="text-xs text-gray-500 text-right">Sous-total: <span className="font-bold">{formatUSD(Number(item.quantity) * Number(item.unit_price_usd))}</span></p>
                )}
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Frais supplémentaires */}
      <div className="grid grid-cols-2 gap-3">
        <Input label="Shipping intl (USD)" type="number" inputMode="decimal" value={form.shipping_intl} onChange={(e) => setForm({ ...form, shipping_intl: e.target.value })} />
        <Input label="Frais paiement (USD)" type="number" inputMode="decimal" value={form.payment_fees} onChange={(e) => setForm({ ...form, payment_fees: e.target.value })} />
      </div>
      <Input label="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Instructions..." />

      {/* Récapitulatif */}
      <Card className="p-4 bg-gray-50">
        <h3 className="text-sm font-bold text-gray-700 mb-3">Récapitulatif</h3>
        <div className="space-y-1.5">
          {[
            ["Sous-total produits", formatUSD(subtotal)],
            ["Poids total", `${totalWeight.toFixed(2)} kg`],
            ["Shipping intl", formatUSD(shippingIntl)],
            [`Shipping RD→HT (×${zone?.coefficient || 1})`, formatUSD(shippingRdHt)],
            [`Commission (${commissionPct}%)`, formatUSD(commission)],
            [`Buffer douane (${state.settings.customs_buffer_pct}%)`, formatUSD(customsBuffer)],
            ["Frais paiement", formatUSD(paymentFees)],
          ].map(([l, v], i) => (
            <div key={i} className="flex justify-between text-sm"><span className="text-gray-500">{l}</span><span className="font-medium">{v}</span></div>
          ))}
          <div className="border-t border-gray-200 pt-2 mt-2">
            <div className="flex justify-between text-base font-bold"><span>Total USD</span><span>{formatUSD(totalUsd)}</span></div>
            <div className="flex justify-between text-xl font-black text-emerald-600"><span>Total HTG</span><span>{formatHTG(totalHtg)}</span></div>
          </div>
        </div>
      </Card>

      <button onClick={handleSubmit} className="w-full py-3.5 bg-gray-900 text-white rounded-2xl text-base font-semibold active:scale-[0.97] transition-transform">
        Créer la commande
      </button>
    </div>
  );
}

// ============================================
// PAGE : PAIEMENTS
// ============================================
function PaymentsPage({ state, dispatch, setPage, setToast }) {
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({ order_id: "", client_id: "", amount_htg: "", method: "moncash", reference: "", notes: "" });

  const pendingOrders = state.orders.filter((o) => {
    const totalPaid = state.payments.filter((p) => p.order_id === o.id && p.status === "confirmed").reduce((s, p) => s + p.amount_htg, 0);
    return (o.costs?.total_htg || 0) - totalPaid > 0;
  });

  const handleOrderSelect = (orderId) => {
    const order = state.orders.find((o) => o.id === orderId);
    setForm({ ...form, order_id: orderId, client_id: order?.client_id || "" });
  };

  const handleSubmit = () => {
    if (!form.order_id || !form.amount_htg) { setToast({ message: "Commande et montant requis", type: "error" }); return; }
    dispatch({
      type: "ADD_PAYMENT",
      payload: { ...form, amount_htg: Number(form.amount_htg), status: "confirmed", received_at: new Date().toISOString().split("T")[0] },
    });
    setToast({ message: `Paiement de ${formatHTG(form.amount_htg)} enregistré!`, type: "success" });
    setShowNew(false);
    setForm({ order_id: "", client_id: "", amount_htg: "", method: "moncash", reference: "", notes: "" });
  };

  const sorted = [...state.payments].sort((a, b) => b.received_at.localeCompare(a.received_at));

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-2 gap-3">
        <KPICard icon="💰" label="Total reçu" value={formatHTG(state.payments.filter((p) => p.status === "confirmed").reduce((s, p) => s + p.amount_htg, 0))} accent="text-emerald-600" />
        <KPICard icon="⏳" label="Commandes impayées" value={pendingOrders.length} accent={pendingOrders.length > 0 ? "text-amber-600" : "text-gray-900"} />
      </div>

      {/* Liste paiements */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-gray-700">Historique</h3>
        <button onClick={() => setShowNew(true)} className="text-xs font-semibold bg-gray-900 text-white px-4 py-2 rounded-full active:scale-95 transition-transform">+ Paiement</button>
      </div>

      {sorted.length === 0 ? (
        <EmptyState icon="💳" message="Aucun paiement enregistré" />
      ) : (
        <div className="space-y-2">
          {sorted.map((p) => {
            const client = state.clients.find((c) => c.id === p.client_id);
            const order = state.orders.find((o) => o.id === p.order_id);
            return (
              <Card key={p.id} className="p-4">
                <div className="flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-gray-900">{client?.full_name}</p>
                    <p className="text-xs text-gray-500">{order?.order_ref} • {p.method.toUpperCase()}</p>
                    <p className="text-[10px] text-gray-400">{p.reference} • {p.received_at}</p>
                  </div>
                  <p className="text-base font-bold text-emerald-600 ml-3">{formatHTG(p.amount_htg)}</p>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Bottom Sheet nouveau paiement */}
      <BottomSheet open={showNew} title="Nouveau paiement" onClose={() => setShowNew(false)}>
        <div className="space-y-4">
          <Select label="Commande *" value={form.order_id} onChange={(e) => handleOrderSelect(e.target.value)}
            options={[{ value: "", label: "Sélectionner..." }, ...pendingOrders.map((o) => {
              const cl = state.clients.find((c) => c.id === o.client_id);
              const paid = state.payments.filter((p) => p.order_id === o.id && p.status === "confirmed").reduce((s, p) => s + p.amount_htg, 0);
              return { value: o.id, label: `${o.order_ref} — ${cl?.full_name} (reste: ${formatHTG((o.costs?.total_htg || 0) - paid)})` };
            })]} />
          <Input label="Montant reçu (HTG) *" type="number" inputMode="decimal" value={form.amount_htg} onChange={(e) => setForm({ ...form, amount_htg: e.target.value })} placeholder="0" />
          <Select label="Méthode" value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}
            options={[{ value: "moncash", label: "MonCash" }, { value: "multiconnect", label: "Multiconnect" }, { value: "cash", label: "Espèces" }, { value: "transfer", label: "Virement" }]} />
          <Input label="Référence" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} placeholder="Numéro de transaction" />
          <Input label="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Détails..." />
          <button onClick={handleSubmit} className="w-full py-3.5 bg-gray-900 text-white rounded-2xl text-base font-semibold active:scale-[0.97] transition-transform">Enregistrer</button>
        </div>
      </BottomSheet>
    </div>
  );
}

// ============================================
// PAGE : CALCULATEUR
// ============================================
function CalculatorPage({ state }) {
  const [items, setItems] = useState([{ name: "", qty: 1, price: "", weight: "" }]);
  const [shippingIntl, setShippingIntl] = useState("");
  const [zoneId, setZoneId] = useState(state.zones[0]?.id || "");
  const [clientType, setClientType] = useState("b2c");
  const [customCommission, setCustomCommission] = useState("");
  const [paymentFees, setPaymentFees] = useState("");

  const zone = state.zones.find((z) => z.id === zoneId);
  const commPct = customCommission ? Number(customCommission) : state.settings.commission_default_pct;

  const subtotal = items.reduce((s, it) => s + Number(it.qty || 0) * Number(it.price || 0), 0);
  const totalWeight = items.reduce((s, it) => s + Number(it.qty || 0) * Number(it.weight || 0), 0);
  const shIntl = Number(shippingIntl) || 0;
  const shRdHt = totalWeight * state.settings.domex_rate_per_kg * (zone?.coefficient || 1);
  const comm = subtotal * (commPct / 100);
  const customs = subtotal * (state.settings.customs_buffer_pct / 100);
  const fees = Number(paymentFees) || 0;
  const totalUsd = subtotal + shIntl + shRdHt + comm + customs + fees;
  const totalHtg = totalUsd * state.settings.usd_htg_rate;

  const addItem = () => setItems([...items, { name: "", qty: 1, price: "", weight: "" }]);

  return (
    <div className="space-y-5">
      <div className="flex gap-2">
        {["b2c", "b2b"].map((t) => (
          <button key={t} onClick={() => setClientType(t)} className={`flex-1 py-2 rounded-xl text-sm font-semibold ${clientType === t ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600"}`}>
            {t.toUpperCase()}
          </button>
        ))}
      </div>

      <Select label="Zone de livraison" value={zoneId} onChange={(e) => setZoneId(e.target.value)}
        options={state.zones.filter((z) => z.is_active).map((z) => ({ value: z.id, label: `${z.name} (×${z.coefficient})` }))} />

      {clientType === "b2b" && (
        <Input label="Commission custom (%)" type="number" inputMode="decimal" value={customCommission} onChange={(e) => setCustomCommission(e.target.value)} placeholder={`Défaut: ${state.settings.commission_default_pct}%`} />
      )}

      {/* Articles */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-bold text-gray-700">Articles</h3>
          <button onClick={addItem} className="text-xs font-semibold text-gray-900 bg-gray-100 px-3 py-1.5 rounded-full">+ Ajouter</button>
        </div>
        {items.map((it, i) => (
          <Card key={i} className="p-3 mb-2">
            <Input label="" value={it.name} onChange={(e) => { const n = [...items]; n[i].name = e.target.value; setItems(n); }} placeholder="Nom produit" />
            <div className="grid grid-cols-3 gap-2 mt-2">
              <Input label="Qté" type="number" value={it.qty} onChange={(e) => { const n = [...items]; n[i].qty = e.target.value; setItems(n); }} />
              <Input label="$ USD" type="number" inputMode="decimal" value={it.price} onChange={(e) => { const n = [...items]; n[i].price = e.target.value; setItems(n); }} />
              <Input label="kg" type="number" inputMode="decimal" value={it.weight} onChange={(e) => { const n = [...items]; n[i].weight = e.target.value; setItems(n); }} />
            </div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Input label="Shipping intl (USD)" type="number" inputMode="decimal" value={shippingIntl} onChange={(e) => setShippingIntl(e.target.value)} />
        <Input label="Frais paiement (USD)" type="number" inputMode="decimal" value={paymentFees} onChange={(e) => setPaymentFees(e.target.value)} />
      </div>

      {/* Résultat */}
      <Card className="p-4 bg-gray-900 text-white">
        <div className="space-y-1.5 text-sm">
          {[
            ["Sous-total", formatUSD(subtotal)],
            ["Poids", `${totalWeight.toFixed(2)} kg`],
            ["Ship intl", formatUSD(shIntl)],
            [`Ship RD→HT (×${zone?.coefficient || 1})`, formatUSD(shRdHt)],
            [`Commission (${commPct}%)`, formatUSD(comm)],
            [`Douane (${state.settings.customs_buffer_pct}%)`, formatUSD(customs)],
            ["Frais", formatUSD(fees)],
          ].map(([l, v], i) => (
            <div key={i} className="flex justify-between opacity-80"><span>{l}</span><span>{v}</span></div>
          ))}
          <div className="border-t border-white/20 pt-2 mt-2">
            <div className="flex justify-between text-lg font-bold"><span>Total USD</span><span>{formatUSD(totalUsd)}</span></div>
            <div className="flex justify-between text-2xl font-black text-emerald-400"><span>Total HTG</span><span>{formatHTG(totalHtg)}</span></div>
          </div>
        </div>
      </Card>
    </div>
  );
}

// ============================================
// PAGE : COMPTABILITÉ
// ============================================
function AccountingPage({ state, setPage, setDetail }) {
  const [tab, setTab] = useState("overview");
  const delivered = state.orders.filter((o) => o.status === "delivered_ht");
  const totalRevenue = delivered.reduce((s, o) => s + (o.costs?.total_htg || 0), 0);
  const totalPayments = state.payments.filter((p) => p.status === "confirmed").reduce((s, p) => s + p.amount_htg, 0);
  const totalCommissions = delivered.reduce((s, o) => s + ((o.costs?.commission || 0) + (o.costs?.customs_buffer || 0)) * state.settings.usd_htg_rate, 0);

  // Coûts réels vs estimés
  const withActual = delivered.filter((o) => o.actual_costs);
  const withoutActual = delivered.filter((o) => !o.actual_costs);

  const totalEstimatedCosts = withActual.reduce((s, o) => s + (o.costs?.subtotal || 0) + (o.costs?.shipping_intl || 0) + (o.costs?.shipping_rd_ht || 0) + (o.costs?.payment_fees || 0), 0);
  const totalActualCosts = withActual.reduce((s, o) => s + (o.actual_costs?.total_cost || 0), 0);
  const totalVariance = totalActualCosts - totalEstimatedCosts;
  const totalRealProfit = withActual.reduce((s, o) => s + (o.actual_costs?.profit_usd || 0), 0);

  // Par plateforme
  const byPlatform = {};
  delivered.forEach((o) => {
    if (!byPlatform[o.platform]) byPlatform[o.platform] = { count: 0, revenue: 0, profit: 0 };
    byPlatform[o.platform].count++;
    byPlatform[o.platform].revenue += o.costs?.total_htg || 0;
    if (o.actual_costs) byPlatform[o.platform].profit += o.actual_costs.profit_usd || 0;
  });

  // Par type client
  const byType = { b2b: { count: 0, revenue: 0, profit: 0 }, b2c: { count: 0, revenue: 0, profit: 0 } };
  delivered.forEach((o) => {
    const client = state.clients.find((c) => c.id === o.client_id);
    const type = client?.client_type || "b2c";
    byType[type].count++;
    byType[type].revenue += o.costs?.total_htg || 0;
    if (o.actual_costs) byType[type].profit += o.actual_costs.profit_usd || 0;
  });

  // Par catégorie (via items)
  const byCategory = {};
  delivered.forEach((o) => {
    (o.items || []).forEach((it) => {
      const product = state.products.find((p) => p.name.toLowerCase().includes(it.product_name.toLowerCase().split(" ")[0]));
      const cat = product?.category || "other";
      if (!byCategory[cat]) byCategory[cat] = { count: 0, revenue: 0 };
      byCategory[cat].count++;
      byCategory[cat].revenue += it.subtotal_usd * state.settings.usd_htg_rate;
    });
  });

  // Recommandations automatiques
  const recommendations = [];
  if (withActual.length > 0) {
    const avgCustomsEst = withActual.reduce((s, o) => s + (o.costs?.customs_buffer || 0), 0) / withActual.length;
    const avgCustomsReal = withActual.reduce((s, o) => s + (o.actual_costs?.customs || 0), 0) / withActual.length;
    if (avgCustomsEst > 0 && avgCustomsReal / avgCustomsEst < 0.7) {
      recommendations.push({ icon: "📉", text: `Douane réelle ~${((avgCustomsReal / avgCustomsEst) * state.settings.customs_buffer_pct).toFixed(1)}% vs buffer ${state.settings.customs_buffer_pct}%. Envisager de baisser le buffer.`, type: "info" });
    }
    if (totalVariance < 0) {
      recommendations.push({ icon: "✅", text: `Tu sur-estimes tes coûts de ${formatUSD(Math.abs(totalVariance))} en moyenne. Tes marges réelles sont meilleures que prévu!`, type: "success" });
    } else if (totalVariance > 0) {
      recommendations.push({ icon: "⚠️", text: `Tu sous-estimes tes coûts de ${formatUSD(totalVariance)}. Ajuste tes % pour éviter les pertes.`, type: "warning" });
    }
  }
  if (withoutActual.length > 0) {
    recommendations.push({ icon: "📝", text: `${withoutActual.length} commande(s) livrée(s) sans coûts réels saisis. Complète-les pour des marges exactes.`, type: "info" });
  }

  return (
    <div className="space-y-5">
      {/* Tabs */}
      <div className="flex gap-2 bg-gray-100 rounded-xl p-1">
        {[{ id: "overview", label: "Vue globale" }, { id: "variance", label: "Estimé vs Réel" }, { id: "details", label: "Détails" }].map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-colors ${tab === t.id ? "bg-white text-gray-900 shadow-sm" : "text-gray-500"}`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <KPICard icon="📈" label="Revenu total" value={formatHTG(totalRevenue)} accent="text-emerald-600" />
            <KPICard icon="💰" label="Encaissé" value={formatHTG(totalPayments)} accent="text-blue-600" />
            <KPICard icon="📊" label="Marge estimée" value={formatHTG(totalCommissions)} accent="text-violet-600" sub="Commissions + buffer" />
            <KPICard icon="✅" label="Profit réel" value={withActual.length > 0 ? formatUSD(totalRealProfit) : "—"} accent="text-emerald-600" sub={`${withActual.length}/${delivered.length} vérifié(s)`} />
          </div>

          {/* Recommandations */}
          {recommendations.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-gray-700">Recommandations</h3>
              {recommendations.map((r, i) => (
                <div key={i} className={`flex items-start gap-2.5 p-3 rounded-xl text-sm ${r.type === "warning" ? "bg-amber-50 text-amber-700" : r.type === "success" ? "bg-emerald-50 text-emerald-700" : "bg-blue-50 text-blue-700"}`}>
                  <span className="shrink-0">{r.icon}</span>
                  <span>{r.text}</span>
                </div>
              ))}
            </div>
          )}

          {/* Par plateforme */}
          <Card className="p-4">
            <h3 className="text-sm font-bold text-gray-700 mb-3">Par plateforme</h3>
            {Object.entries(byPlatform).map(([plat, data]) => {
              const pc = PLATFORM_CONFIG[plat];
              return (
                <div key={plat} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                  <div className="flex items-center gap-2">
                    <span>{pc?.icon}</span>
                    <span className="text-sm font-medium">{pc?.label}</span>
                    <span className="text-xs text-gray-400">{data.count} cmd</span>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-bold">{formatHTG(data.revenue)}</span>
                    {data.profit > 0 && <p className="text-[10px] text-emerald-600">Profit: {formatUSD(data.profit)}</p>}
                  </div>
                </div>
              );
            })}
          </Card>

          {/* Par type client */}
          <Card className="p-4">
            <h3 className="text-sm font-bold text-gray-700 mb-3">B2B vs B2C</h3>
            {Object.entries(byType).map(([type, data]) => (
              <div key={type} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <div className="flex items-center gap-2">
                  <Badge className={type === "b2b" ? "bg-violet-100 text-violet-700" : "bg-sky-100 text-sky-700"}>{type.toUpperCase()}</Badge>
                  <span className="text-xs text-gray-400">{data.count} cmd</span>
                </div>
                <div className="text-right">
                  <span className="text-sm font-bold">{formatHTG(data.revenue)}</span>
                  {data.profit > 0 && <p className="text-[10px] text-emerald-600">Profit: {formatUSD(data.profit)}</p>}
                </div>
              </div>
            ))}
          </Card>

          {/* Par catégorie */}
          {Object.keys(byCategory).length > 0 && (
            <Card className="p-4">
              <h3 className="text-sm font-bold text-gray-700 mb-3">Par catégorie</h3>
              {Object.entries(byCategory).sort((a, b) => b[1].revenue - a[1].revenue).map(([cat, data]) => {
                const cfg = CATEGORY_CONFIG[cat];
                return (
                  <div key={cat} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                    <div className="flex items-center gap-2">
                      <span>{cfg?.icon || "📦"}</span>
                      <span className="text-sm font-medium">{cfg?.label || cat}</span>
                    </div>
                    <span className="text-sm font-bold">{formatHTG(data.revenue)}</span>
                  </div>
                );
              })}
            </Card>
          )}

          {/* Soldes impayés */}
          <Card className="p-4">
            <h3 className="text-sm font-bold text-gray-700 mb-3">Soldes impayés</h3>
            {state.clients.map((c) => {
              const due = state.orders.filter((o) => o.client_id === c.id && !["returned", "refunded"].includes(o.status)).reduce((s, o) => s + (o.costs?.total_htg || 0), 0);
              const paid = state.payments.filter((p) => p.client_id === c.id && p.status === "confirmed").reduce((s, p) => s + p.amount_htg, 0);
              const balance = due - paid;
              if (balance <= 0) return null;
              return (
                <div key={c.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                  <span className="text-sm font-medium">{c.full_name}</span>
                  <span className="text-sm font-bold text-red-600">{formatHTG(balance)}</span>
                </div>
              );
            })}
          </Card>
        </>
      )}

      {tab === "variance" && (
        <>
          {/* Résumé variance */}
          <div className="grid grid-cols-2 gap-3">
            <KPICard icon="📋" label="Estimé total" value={formatUSD(totalEstimatedCosts)} sub={`${withActual.length} cmd`} />
            <KPICard icon="💵" label="Réel total" value={formatUSD(totalActualCosts)} sub={`${withActual.length} cmd`} />
          </div>
          <Card className={`p-4 text-center ${totalVariance > 0 ? "bg-red-50" : "bg-emerald-50"}`}>
            <p className="text-sm text-gray-600">Variance totale</p>
            <p className={`text-2xl font-black ${totalVariance > 0 ? "text-red-600" : "text-emerald-600"}`}>
              {totalVariance > 0 ? "+" : ""}{formatUSD(totalVariance)}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              {totalVariance > 0 ? "Tu sous-estimes → marges réelles plus faibles" : "Tu sur-estimes → marges réelles meilleures"}
            </p>
          </Card>

          {/* Tableau détaillé par commande */}
          <div>
            <h3 className="text-sm font-bold text-gray-700 mb-2">Détail par commande livrée</h3>
            {delivered.map((o) => {
              const client = state.clients.find((c) => c.id === o.client_id);
              const estCost = (o.costs?.subtotal || 0) + (o.costs?.shipping_intl || 0) + (o.costs?.shipping_rd_ht || 0) + (o.costs?.payment_fees || 0);
              const hasActual = !!o.actual_costs;
              const variance = hasActual ? (o.actual_costs.total_cost - estCost) : null;
              const variancePct = estCost > 0 && variance !== null ? (variance / estCost * 100).toFixed(1) : null;
              return (
                <Card key={o.id} className={`p-3.5 mb-2 ${!hasActual ? "border-l-4 border-l-amber-400" : ""}`}>
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <span className="text-sm font-bold">{o.order_ref}</span>
                      <span className="text-xs text-gray-500 ml-2">{client?.full_name}</span>
                    </div>
                    {!hasActual && <Badge className="bg-amber-100 text-amber-700">À saisir</Badge>}
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div>
                      <p className="text-[10px] text-gray-400">Estimé</p>
                      <p className="text-sm font-bold">{formatUSD(estCost)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-gray-400">Réel</p>
                      <p className="text-sm font-bold">{hasActual ? formatUSD(o.actual_costs.total_cost) : "—"}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-gray-400">Variance</p>
                      {variancePct !== null ? (
                        <p className={`text-sm font-bold ${Number(variancePct) > 0 ? "text-red-600" : "text-emerald-600"}`}>
                          {Number(variancePct) > 0 ? "+" : ""}{variancePct}%
                        </p>
                      ) : <p className="text-sm text-gray-300">—</p>}
                    </div>
                  </div>
                  {hasActual && (
                    <div className="mt-2 pt-2 border-t border-gray-50 flex justify-between text-sm">
                      <span className="text-gray-500">Profit réel</span>
                      <span className="font-bold text-emerald-600">{formatUSD(o.actual_costs.profit_usd)} ({formatHTG(o.actual_costs.profit_htg)})</span>
                    </div>
                  )}
                  {!hasActual && (
                    <button onClick={() => { setDetail({ type: "actual-costs", data: o }); setPage("actual-costs"); }}
                      className="w-full mt-2 py-2 text-xs font-semibold text-gray-900 bg-gray-100 rounded-xl active:scale-95 transition-transform">
                      Saisir les coûts réels →
                    </button>
                  )}
                </Card>
              );
            })}
          </div>
        </>
      )}

      {tab === "details" && (
        <>
          {/* Shipping estimé vs réel */}
          {withActual.length > 0 && (
            <Card className="p-4">
              <h3 className="text-sm font-bold text-gray-700 mb-3">Shipping : estimé vs réel</h3>
              {withActual.map((o) => {
                const client = state.clients.find((c) => c.id === o.client_id);
                return (
                  <div key={o.id} className="py-2 border-b border-gray-50 last:border-0">
                    <p className="text-xs font-bold text-gray-700">{o.order_ref} — {client?.full_name}</p>
                    <div className="grid grid-cols-2 gap-3 mt-1">
                      <div>
                        <p className="text-[10px] text-gray-400">Ship intl: {formatUSD(o.costs?.shipping_intl)} → {formatUSD(o.actual_costs?.shipping_intl)}</p>
                        <p className="text-[10px] text-gray-400">Ship RD→HT: {formatUSD(o.costs?.shipping_rd_ht)} → {formatUSD(o.actual_costs?.shipping_rd_ht)}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-gray-400">Douane: {formatUSD(o.costs?.customs_buffer)} → {formatUSD(o.actual_costs?.customs)}</p>
                        <p className="text-[10px] text-gray-400">Poids: {o.costs?.subtotal ? "est." : "—"} → {o.actual_costs?.actual_weight_kg}kg</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </Card>
          )}

          {/* Top clients par revenu */}
          <Card className="p-4">
            <h3 className="text-sm font-bold text-gray-700 mb-3">Top clients</h3>
            {[...state.clients].sort((a, b) => {
              const revA = state.orders.filter((o) => o.client_id === a.id && o.status === "delivered_ht").reduce((s, o) => s + (o.costs?.total_htg || 0), 0);
              const revB = state.orders.filter((o) => o.client_id === b.id && o.status === "delivered_ht").reduce((s, o) => s + (o.costs?.total_htg || 0), 0);
              return revB - revA;
            }).slice(0, 5).map((c) => {
              const rev = state.orders.filter((o) => o.client_id === c.id && o.status === "delivered_ht").reduce((s, o) => s + (o.costs?.total_htg || 0), 0);
              if (rev === 0) return null;
              return (
                <div key={c.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                  <div className="flex items-center gap-2">
                    <Badge className={c.client_type === "b2b" ? "bg-violet-100 text-violet-700" : "bg-sky-100 text-sky-700"}>{c.client_type.toUpperCase()}</Badge>
                    <span className="text-sm font-medium">{c.full_name}</span>
                  </div>
                  <span className="text-sm font-bold">{formatHTG(rev)}</span>
                </div>
              );
            })}
          </Card>

          {/* Top produits */}
          <Card className="p-4">
            <h3 className="text-sm font-bold text-gray-700 mb-3">Top produits vendus</h3>
            {(() => {
              const productSales = {};
              delivered.forEach((o) => {
                (o.items || []).forEach((it) => {
                  if (!productSales[it.product_name]) productSales[it.product_name] = { qty: 0, revenue: 0 };
                  productSales[it.product_name].qty += it.quantity;
                  productSales[it.product_name].revenue += it.subtotal_usd * state.settings.usd_htg_rate;
                });
              });
              return Object.entries(productSales).sort((a, b) => b[1].revenue - a[1].revenue).slice(0, 5).map(([name, data]) => (
                <div key={name} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                  <div>
                    <span className="text-sm font-medium">{name}</span>
                    <span className="text-xs text-gray-400 ml-2">{data.qty} vendus</span>
                  </div>
                  <span className="text-sm font-bold">{formatHTG(data.revenue)}</span>
                </div>
              ));
            })()}
          </Card>
        </>
      )}
    </div>
  );
}

// ============================================
// PAGE : SAISIE COÛTS RÉELS [PHASE 6]
// ============================================
function ActualCostsPage({ state, dispatch, detail, setPage, setToast }) {
  const order = detail?.data;
  if (!order) return null;

  const client = state.clients.find((c) => c.id === order.client_id);
  const [form, setForm] = useState({
    shipping_intl: "",
    shipping_rd_ht: "",
    customs: "",
    actual_weight_kg: "",
  });

  const estCost = (order.costs?.subtotal || 0) + (order.costs?.shipping_intl || 0) + (order.costs?.shipping_rd_ht || 0) + (order.costs?.payment_fees || 0);
  const actualTotal = (order.costs?.subtotal || 0) + Number(form.shipping_intl || 0) + Number(form.shipping_rd_ht || 0) + Number(form.customs || 0) + (order.costs?.payment_fees || 0);
  const profitUsd = (order.costs?.total_usd || 0) - actualTotal;
  const profitHtg = profitUsd * (order.costs?.exchange_rate || state.settings.usd_htg_rate);
  const variance = actualTotal - estCost;
  const variancePct = estCost > 0 ? (variance / estCost * 100).toFixed(1) : 0;

  const handleSubmit = () => {
    dispatch({
      type: "UPDATE_ORDER_ACTUAL_COSTS",
      payload: {
        id: order.id,
        actual_costs: {
          shipping_intl: Number(form.shipping_intl) || 0,
          shipping_rd_ht: Number(form.shipping_rd_ht) || 0,
          customs: Number(form.customs) || 0,
          actual_weight_kg: Number(form.actual_weight_kg) || 0,
          total_cost: actualTotal,
          profit_usd: profitUsd,
          profit_htg: profitHtg,
        },
      },
    });
    setToast({ message: "Coûts réels enregistrés!", type: "success" });
    setPage("accounting");
  };

  return (
    <div className="space-y-5">
      {/* En-tête commande */}
      <Card className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-bold">{order.order_ref}</p>
            <p className="text-xs text-gray-500">{client?.full_name} • {order.items?.length} article(s)</p>
          </div>
          <p className="text-base font-bold">{formatHTG(order.costs?.total_htg)}</p>
        </div>
      </Card>

      {/* Comparaison estimé */}
      <Card className="p-4 bg-gray-50">
        <h3 className="text-sm font-bold text-gray-700 mb-2">Coûts estimés (référence)</h3>
        <div className="space-y-1 text-sm">
          <div className="flex justify-between"><span className="text-gray-500">Shipping intl</span><span>{formatUSD(order.costs?.shipping_intl)}</span></div>
          <div className="flex justify-between"><span className="text-gray-500">Shipping RD→HT</span><span>{formatUSD(order.costs?.shipping_rd_ht)}</span></div>
          <div className="flex justify-between"><span className="text-gray-500">Buffer douane</span><span>{formatUSD(order.costs?.customs_buffer)}</span></div>
          <div className="flex justify-between font-bold border-t border-gray-200 pt-1"><span>Coût estimé total</span><span>{formatUSD(estCost)}</span></div>
        </div>
      </Card>

      {/* Saisie coûts réels */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-gray-700">Coûts réels</h3>
        <Input label={`Shipping intl réel (USD) — estimé: ${formatUSD(order.costs?.shipping_intl)}`} type="number" inputMode="decimal" value={form.shipping_intl} onChange={(e) => setForm({ ...form, shipping_intl: e.target.value })} placeholder="0.00" />
        <Input label={`Shipping RD→HT réel (USD) — estimé: ${formatUSD(order.costs?.shipping_rd_ht)}`} type="number" inputMode="decimal" value={form.shipping_rd_ht} onChange={(e) => setForm({ ...form, shipping_rd_ht: e.target.value })} placeholder="0.00" />
        <Input label={`Douane réelle (USD) — buffer: ${formatUSD(order.costs?.customs_buffer)}`} type="number" inputMode="decimal" value={form.customs} onChange={(e) => setForm({ ...form, customs: e.target.value })} placeholder="0.00" />
        <Input label="Poids réel mesuré (kg)" type="number" inputMode="decimal" value={form.actual_weight_kg} onChange={(e) => setForm({ ...form, actual_weight_kg: e.target.value })} placeholder="0.00" />
      </div>

      {/* Aperçu résultat */}
      {(form.shipping_intl || form.shipping_rd_ht || form.customs) && (
        <Card className={`p-4 ${variance > 0 ? "bg-red-50" : "bg-emerald-50"}`}>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-gray-600">Coût réel total</span><span className="font-bold">{formatUSD(actualTotal)}</span></div>
            <div className="flex justify-between">
              <span className="text-gray-600">Variance</span>
              <span className={`font-bold ${variance > 0 ? "text-red-600" : "text-emerald-600"}`}>
                {variance > 0 ? "+" : ""}{formatUSD(variance)} ({variancePct}%)
              </span>
            </div>
            <div className="border-t border-gray-200 pt-2">
              <div className="flex justify-between text-base font-bold">
                <span>Profit réel</span>
                <span className={profitUsd > 0 ? "text-emerald-600" : "text-red-600"}>{formatUSD(profitUsd)}</span>
              </div>
              <div className="flex justify-between text-lg font-black">
                <span>En gourdes</span>
                <span className={profitHtg > 0 ? "text-emerald-600" : "text-red-600"}>{formatHTG(profitHtg)}</span>
              </div>
            </div>
          </div>
        </Card>
      )}

      <button onClick={handleSubmit} className="w-full py-3.5 bg-gray-900 text-white rounded-2xl text-base font-semibold active:scale-[0.97] transition-transform">
        Enregistrer les coûts réels
      </button>
    </div>
  );
}

// ============================================
// PAGE : PARAMÈTRES
// ============================================
function SettingsPage({ state, dispatch, setToast, setPage }) {
  const [form, setForm] = useState({ ...state.settings });
  const [showZones, setShowZones] = useState(false);

  const handleSave = () => {
    dispatch({ type: "UPDATE_SETTINGS", payload: form });
    setToast({ message: "Paramètres sauvegardés!", type: "success" });
  };

  const lowStock = state.products.filter((p) => p.is_active && p.stock_quantity <= p.min_stock_alert).length;

  return (
    <div className="space-y-5">
      {/* Navigation modules — filtrés par permissions */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-gray-700">Modules</h3>
          <Badge className={ROLE_CONFIG[state.currentUser.role]?.color}>{ROLE_CONFIG[state.currentUser.role]?.icon} {ROLE_CONFIG[state.currentUser.role]?.label}</Badge>
        </div>
        {[
          { icon: "📦", label: "Catalogue produits", sub: `${state.products.filter((p) => p.is_active).length} produits${lowStock > 0 ? ` • ⚠️ ${lowStock} stock faible` : ""}`, page: "catalogue" },
          { icon: "🏪", label: "Fournisseurs", sub: `${state.suppliers.length} fournisseurs`, page: "suppliers" },
          { icon: "🚢", label: "Groupage colis", sub: `${state.shipment_groups.length} lots • ${state.shipment_groups.filter((sg) => sg.status === "preparing").length} en préparation`, page: "groupage" },
          { icon: "📊", label: "Stock", sub: `${state.products.filter((p) => p.is_active).reduce((s, p) => s + p.stock_quantity, 0)} unités en stock`, page: "stock" },
          { icon: "👁️", label: "Veille concurrentielle", sub: `${state.competitor_prices.length} relevés • ${[...new Set(state.competitor_prices.map((cp) => cp.competitor_name))].length} concurrents`, page: "veille" },
          { icon: "💱", label: "Taux de change", sub: `HTG: ${state.settings.usd_htg_rate} • DOP: ${state.settings.usd_dop_rate}`, page: "exchange-history" },
          { icon: "🧮", label: "Calculateur de prix", sub: "Simuler un panier", page: "calculator" },
          { icon: "💰", label: "Comptabilité", sub: "Revenus, marges, soldes", page: "accounting" },
          { icon: "📋", label: "Templates commandes", sub: `${(state.order_templates || []).length} templates récurrentes`, page: "order-templates" },
          { icon: "💬", label: "Messages WhatsApp", sub: "Templates par statut en créole", page: "whatsapp-settings" },
          { icon: "↩️", label: "Retours & Remboursements", sub: `${(state.returns || []).filter((r) => r.status === "pending").length} en cours`, page: "returns" },
          { icon: "📥", label: "Export CSV", sub: "Commandes, clients, paiements...", page: "export" },
          { icon: "👥", label: "Gestion équipe", sub: `${state.team.filter((m) => m.is_active).length} membres actifs`, page: "team" },
        ].filter((item) => {
          const userPerms = PERMISSIONS[state.currentUser.role] || [];
          return userPerms.includes(item.page);
        }).map((item, i) => (
          <Card key={i} onClick={() => setPage(item.page)} className="p-4">
            <div className="flex items-center gap-3">
              <span className="text-2xl">{item.icon}</span>
              <div className="flex-1">
                <p className="text-sm font-bold text-gray-900">{item.label}</p>
                <p className="text-xs text-gray-500">{item.sub}</p>
              </div>
              <span className="text-gray-400">›</span>
            </div>
          </Card>
        ))}
      </div>
      {/* Paramètres — Admin uniquement */}
      {state.currentUser.role === "admin" && (
        <>
      <Card className="p-4 space-y-4">
        <h3 className="text-sm font-bold text-gray-700">Paramètres commerciaux</h3>
        <Input label="Commission par défaut (%)" type="number" inputMode="decimal" value={form.commission_default_pct} onChange={(e) => setForm({ ...form, commission_default_pct: Number(e.target.value) })} />
        <Input label="Buffer douane (%)" type="number" inputMode="decimal" value={form.customs_buffer_pct} onChange={(e) => setForm({ ...form, customs_buffer_pct: Number(e.target.value) })} />
        <Input label="Tarif Domex par kg (USD)" type="number" inputMode="decimal" value={form.domex_rate_per_kg} onChange={(e) => setForm({ ...form, domex_rate_per_kg: Number(e.target.value) })} />
      </Card>

      <Card className="p-4 space-y-4">
        <h3 className="text-sm font-bold text-gray-700">Taux de change</h3>
        <Input label="USD → HTG" type="number" inputMode="decimal" value={form.usd_htg_rate} onChange={(e) => setForm({ ...form, usd_htg_rate: Number(e.target.value) })} />
        <Input label="USD → DOP" type="number" inputMode="decimal" value={form.usd_dop_rate} onChange={(e) => setForm({ ...form, usd_dop_rate: Number(e.target.value) })} />
      </Card>

      <Card className="p-4 space-y-4">
        <h3 className="text-sm font-bold text-gray-700">Entreprise</h3>
        <Input label="Nom de l'entreprise" value={form.business_name} onChange={(e) => setForm({ ...form, business_name: e.target.value })} />
        <Input label="WhatsApp business" type="tel" value={form.business_whatsapp} onChange={(e) => setForm({ ...form, business_whatsapp: e.target.value })} />
        <Input label="Seuil alerte impayé (HTG)" type="number" inputMode="numeric" value={form.unpaid_alert_threshold_htg} onChange={(e) => setForm({ ...form, unpaid_alert_threshold_htg: Number(e.target.value) })} />
      </Card>

      <button onClick={handleSave} className="w-full py-3.5 bg-gray-900 text-white rounded-2xl text-base font-semibold active:scale-[0.97] transition-transform">
        Sauvegarder les paramètres
      </button>

      {/* Zones de livraison */}
      <button onClick={() => setShowZones(!showZones)} className="w-full py-3.5 bg-gray-100 text-gray-700 rounded-2xl text-base font-semibold active:scale-[0.97] transition-transform">
        {showZones ? "Masquer" : "Gérer"} les zones de livraison
      </button>

      {showZones && (
        <div className="space-y-2">
          {state.zones.map((z) => (
            <Card key={z.id} className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold">{z.name}</p>
                  <p className="text-xs text-gray-500">Coeff: ×{z.coefficient} • +{z.extra_days}j</p>
                  <p className="text-[10px] text-gray-400">{z.cities}</p>
                </div>
                <Badge className={z.is_active ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-500"}>
                  {z.is_active ? "Actif" : "Inactif"}
                </Badge>
              </div>
            </Card>
          ))}
        </div>
      )}
        </>
      )}
    </div>
  );
}

// --- Utilitaires ---
function daysDiff(dateStr) {
  return Math.floor((new Date() - new Date(dateStr)) / 86400000);
}

// ============================================
// PAGE : CATALOGUE PRODUITS [PHASE 3]
// ============================================
function CataloguePage({ state, dispatch, setPage, setDetail, setToast }) {
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [showInactive, setShowInactive] = useState(false);

  const products = state.products.filter((p) => {
    if (!showInactive && !p.is_active) return false;
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase()) || (p.description || "").toLowerCase().includes(search.toLowerCase());
    const matchCat = catFilter === "all" || p.category === catFilter;
    return matchSearch && matchCat;
  });

  const sorted = [...products].sort((a, b) => b.created_at.localeCompare(a.created_at));

  // Stats rapides
  const totalProducts = state.products.filter((p) => p.is_active).length;
  const lowStock = state.products.filter((p) => p.is_active && p.stock_quantity <= p.min_stock_alert).length;
  const categories = Object.entries(CATEGORY_CONFIG);

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <KPICard icon="📦" label="Produits" value={totalProducts} />
        <KPICard icon="⚠️" label="Stock faible" value={lowStock} accent={lowStock > 0 ? "text-amber-600" : "text-gray-900"} />
        <KPICard icon="🏷️" label="Catégories" value={categories.length} />
      </div>

      {/* Recherche */}
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">🔍</span>
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher un produit..." className="w-full pl-10 pr-4 py-3 text-base rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-900 bg-white" />
      </div>

      {/* Filtres catégorie */}
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4">
        <button onClick={() => setCatFilter("all")} className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${catFilter === "all" ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600"}`}>
          Tous ({totalProducts})
        </button>
        {categories.map(([key, cfg]) => {
          const count = state.products.filter((p) => p.is_active && p.category === key).length;
          return (
            <button key={key} onClick={() => setCatFilter(key)} className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${catFilter === key ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600"}`}>
              {cfg.icon} {cfg.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Liste produits */}
      {sorted.length === 0 ? (
        <EmptyState icon="📦" message="Aucun produit trouvé" action="Ajouter un produit" onAction={() => setPage("new-product")} />
      ) : (
        <div className="space-y-2">
          {sorted.map((p) => {
            const cat = CATEGORY_CONFIG[p.category];
            const plat = PLATFORM_CONFIG[p.platform];
            const supplier = state.suppliers.find((s) => s.id === p.supplier_id);
            const isLowStock = p.stock_quantity <= p.min_stock_alert;
            const margin = p.selling_price_usd && p.purchase_price_usd ? ((p.selling_price_usd - p.purchase_price_usd) / p.selling_price_usd * 100).toFixed(0) : null;
            return (
              <Card key={p.id} onClick={() => { setDetail({ type: "product", data: p }); setPage("product-detail"); }} className={`p-4 ${!p.is_active ? "opacity-50" : ""}`}>
                <div className="flex items-start gap-3">
                  <ProductImage src={p.image_url} name={p.name} size="w-16 h-16" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-gray-900">{p.name}</span>
                      {!p.is_active && <Badge className="bg-gray-100 text-gray-500">Inactif</Badge>}
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5 truncate">{p.description}</p>
                    <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                      <Badge className={cat?.color || "bg-gray-100 text-gray-600"}>{cat?.icon} {cat?.label}</Badge>
                      <Badge className={plat?.color || "bg-gray-100 text-gray-600"}>{plat?.icon} {plat?.label}</Badge>
                      {isLowStock && <Badge className="bg-red-100 text-red-700">⚠️ Stock: {p.stock_quantity}</Badge>}
                    </div>
                    {supplier && <p className="text-[10px] text-gray-400 mt-1">Fournisseur: {supplier.name}</p>}
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-base font-bold text-gray-900">{formatUSD(p.selling_price_usd)}</p>
                    <p className="text-[10px] text-gray-400">Achat: {formatUSD(p.purchase_price_usd)}</p>
                    {margin && <p className="text-[10px] font-semibold text-emerald-600">Marge: {margin}%</p>}
                    <p className="text-xs text-gray-500 mt-1">Stock: {p.stock_quantity}</p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ============================================
// PAGE : DÉTAIL PRODUIT [PHASE 3]
// ============================================
function ProductDetailPage({ state, dispatch, detail, setPage, setToast }) {
  const product = detail?.data;
  if (!product) return null;

  const cat = CATEGORY_CONFIG[product.category];
  const plat = PLATFORM_CONFIG[product.platform];
  const supplier = state.suppliers.find((s) => s.id === product.supplier_id);
  const margin = product.selling_price_usd && product.purchase_price_usd
    ? ((product.selling_price_usd - product.purchase_price_usd) / product.selling_price_usd * 100).toFixed(1) : null;
  const profitPerUnit = product.selling_price_usd && product.purchase_price_usd
    ? (product.selling_price_usd - product.purchase_price_usd) : 0;
  const isLowStock = product.stock_quantity <= product.min_stock_alert;

  // Commandes contenant ce produit
  const relatedOrders = state.orders.filter((o) => o.items?.some((it) => it.product_name.toLowerCase().includes(product.name.toLowerCase().split(" ")[0])));
  const totalSold = relatedOrders.reduce((s, o) => s + (o.items?.filter((it) => it.product_name.toLowerCase().includes(product.name.toLowerCase().split(" ")[0])).reduce((ss, it) => ss + it.quantity, 0) || 0), 0);

  // Message catalogue WhatsApp pour partage client
  const catalogMsg = `🛍️ *${product.name}*\n${product.description}\n\n💰 Prix: ${formatHTG(product.selling_price_usd * state.settings.usd_htg_rate)}\n${product.weight_kg ? `📦 Poids: ${product.weight_kg}kg` : ""}\n\n📱 Commandez via GudShop!`;

  const handleToggleActive = () => {
    dispatch({ type: "UPDATE_PRODUCT", payload: { id: product.id, is_active: !product.is_active } });
    setToast({ message: product.is_active ? "Produit désactivé" : "Produit réactivé", type: "success" });
  };

  return (
    <div className="space-y-5">
      {/* En-tête avec photo */}
      <div className="text-center">
        <div className="relative inline-block">
          <ProductImage src={product.image_url} name={product.name} size="w-28 h-28" className="mx-auto" />
          <label className="absolute -bottom-1 -right-1 w-8 h-8 bg-gray-900 text-white rounded-full flex items-center justify-center text-sm cursor-pointer active:scale-90 transition-transform shadow-lg">
            📷
            <input type="file" accept="image/*" className="hidden" onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                if (file.size > 5 * 1024 * 1024) { setToast({ message: "Image trop grande (max 5 MB)", type: "error" }); return; }
                const reader = new FileReader();
                reader.onload = (ev) => {
                  dispatch({ type: "UPDATE_PRODUCT", payload: { id: product.id, image_url: ev.target.result } });
                  setToast({ message: "Photo mise à jour!", type: "success" });
                };
                reader.readAsDataURL(file);
              }
            }} />
          </label>
        </div>
        <h2 className="text-xl font-black text-gray-900 mt-3">{product.name}</h2>
        <p className="text-sm text-gray-500 mt-1">{product.description}</p>
        <div className="flex items-center justify-center gap-2 mt-2">
          <Badge className={cat?.color}>{cat?.label}</Badge>
          <Badge className={plat?.color}>{plat?.label}</Badge>
          {!product.is_active && <Badge className="bg-gray-200 text-gray-600">Inactif</Badge>}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="p-3 text-center">
          <p className="text-lg font-bold text-emerald-600">{formatUSD(product.selling_price_usd)}</p>
          <p className="text-[10px] text-gray-500">Prix vente</p>
        </Card>
        <Card className="p-3 text-center">
          <p className="text-lg font-bold text-gray-600">{formatUSD(product.purchase_price_usd)}</p>
          <p className="text-[10px] text-gray-500">Prix achat</p>
        </Card>
        <Card className="p-3 text-center">
          <p className={`text-lg font-bold ${margin >= 30 ? "text-emerald-600" : margin >= 15 ? "text-amber-600" : "text-red-600"}`}>{margin}%</p>
          <p className="text-[10px] text-gray-500">Marge</p>
        </Card>
      </div>

      {/* Détails */}
      <Card className="p-4 space-y-2.5">
        <div className="flex justify-between text-sm"><span className="text-gray-500">Prix vente HTG</span><span className="font-bold text-emerald-600">{formatHTG(product.selling_price_usd * state.settings.usd_htg_rate)}</span></div>
        <div className="flex justify-between text-sm"><span className="text-gray-500">Profit par unité</span><span className="font-semibold">{formatUSD(profitPerUnit)}</span></div>
        <div className="flex justify-between text-sm"><span className="text-gray-500">Poids unitaire</span><span className="font-semibold">{product.weight_kg} kg</span></div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">Stock</span>
          <span className={`font-bold ${isLowStock ? "text-red-600" : "text-gray-900"}`}>
            {product.stock_quantity} unités {isLowStock ? "⚠️" : ""}
          </span>
        </div>
        <div className="flex justify-between text-sm"><span className="text-gray-500">Alerte stock</span><span className="font-semibold">≤ {product.min_stock_alert}</span></div>
        <div className="flex justify-between text-sm"><span className="text-gray-500">Fournisseur</span><span className="font-semibold">{supplier?.name || "—"}</span></div>
        <div className="flex justify-between text-sm"><span className="text-gray-500">Total vendu</span><span className="font-semibold">{totalSold} unités</span></div>
        {product.external_url && (
          <a href={product.external_url} target="_blank" rel="noreferrer" className="text-sm text-blue-600 font-semibold">Voir sur {plat?.label} →</a>
        )}
      </Card>

      {/* Actions */}
      <div className="space-y-2">
        <a href={`https://wa.me/?text=${encodeURIComponent(catalogMsg)}`} target="_blank" rel="noreferrer"
          className="flex items-center justify-center gap-2 w-full py-3.5 bg-emerald-600 text-white rounded-2xl font-semibold active:scale-[0.97] transition-transform">
          📱 Partager sur WhatsApp
        </a>
        <button onClick={handleToggleActive} className={`w-full py-3.5 rounded-2xl text-base font-semibold active:scale-[0.97] transition-transform ${product.is_active ? "bg-red-50 text-red-600" : "bg-emerald-50 text-emerald-600"}`}>
          {product.is_active ? "Désactiver le produit" : "Réactiver le produit"}
        </button>
      </div>

      {/* Commandes liées */}
      {relatedOrders.length > 0 && (
        <div>
          <h3 className="text-sm font-bold text-gray-700 mb-2">Commandes avec ce produit</h3>
          <div className="space-y-2">
            {relatedOrders.slice(0, 5).map((o) => {
              const client = state.clients.find((c) => c.id === o.client_id);
              const sc = STATUS_CONFIG[o.status];
              return (
                <Card key={o.id} onClick={() => { setPage("order-detail"); }} className="p-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-sm font-bold">{o.order_ref}</span>
                      <span className="text-xs text-gray-500 ml-2">{client?.full_name}</span>
                    </div>
                    <Badge className={sc?.color}>{sc?.label}</Badge>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================
// PAGE : NOUVEAU PRODUIT [PHASE 3]
// ============================================
function NewProductPage({ state, dispatch, setPage, setToast }) {
  const [form, setForm] = useState({
    name: "", category: "electronics", description: "", purchase_price_usd: "", selling_price_usd: "",
    weight_kg: "", platform: "amazon", external_url: "", image_url: "", supplier_id: state.suppliers[0]?.id || "",
    stock_quantity: "", min_stock_alert: "5", is_active: true,
  });

  const margin = form.selling_price_usd && form.purchase_price_usd
    ? ((Number(form.selling_price_usd) - Number(form.purchase_price_usd)) / Number(form.selling_price_usd) * 100).toFixed(1) : null;

  const handleSubmit = () => {
    if (!form.name || !form.selling_price_usd) { setToast({ message: "Nom et prix de vente requis", type: "error" }); return; }
    dispatch({
      type: "ADD_PRODUCT",
      payload: {
        ...form,
        purchase_price_usd: Number(form.purchase_price_usd) || 0,
        selling_price_usd: Number(form.selling_price_usd),
        weight_kg: Number(form.weight_kg) || 0,
        stock_quantity: Number(form.stock_quantity) || 0,
        min_stock_alert: Number(form.min_stock_alert) || 5,
      },
    });
    setToast({ message: `Produit "${form.name}" ajouté!`, type: "success" });
    setPage("catalogue");
  };

  return (
    <div className="space-y-4">
      <Input label="Nom du produit *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex: iPhone 15 Case Silicone" />
      <Input label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Description courte..." />

      <Select label="Catégorie" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}
        options={Object.entries(CATEGORY_CONFIG).map(([k, v]) => ({ value: k, label: `${v.icon} ${v.label}` }))} />

      <div className="grid grid-cols-2 gap-3">
        <Input label="Prix achat (USD)" type="number" inputMode="decimal" value={form.purchase_price_usd} onChange={(e) => setForm({ ...form, purchase_price_usd: e.target.value })} placeholder="0.00" />
        <Input label="Prix vente (USD) *" type="number" inputMode="decimal" value={form.selling_price_usd} onChange={(e) => setForm({ ...form, selling_price_usd: e.target.value })} placeholder="0.00" />
      </div>

      {margin && (
        <div className={`text-center text-sm font-bold py-2 rounded-xl ${margin >= 30 ? "bg-emerald-50 text-emerald-700" : margin >= 15 ? "bg-amber-50 text-amber-700" : "bg-red-50 text-red-700"}`}>
          Marge: {margin}% • Profit: {formatUSD(Number(form.selling_price_usd) - Number(form.purchase_price_usd))} / unité
        </div>
      )}

      <Input label="Poids unitaire (kg)" type="number" inputMode="decimal" value={form.weight_kg} onChange={(e) => setForm({ ...form, weight_kg: e.target.value })} placeholder="0.000" />

      <Select label="Plateforme" value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value })}
        options={Object.entries(PLATFORM_CONFIG).map(([k, v]) => ({ value: k, label: `${v.icon} ${v.label}` }))} />

      <Select label="Fournisseur" value={form.supplier_id} onChange={(e) => setForm({ ...form, supplier_id: e.target.value })}
        options={[{ value: "", label: "— Aucun —" }, ...state.suppliers.map((s) => ({ value: s.id, label: `${s.name} (${s.type === "local_rd" ? "Local RD" : "En ligne"})` }))]} />

      <Input label="URL produit externe" value={form.external_url} onChange={(e) => setForm({ ...form, external_url: e.target.value })} placeholder="https://..." />

      {/* Photo produit — Upload ou URL */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">Photo du produit</label>
        {form.image_url ? (
          <div className="relative">
            <div className="w-full aspect-square max-w-[200px] mx-auto rounded-2xl bg-gray-100 overflow-hidden">
              <img src={form.image_url} alt="Aperçu" className="w-full h-full object-cover" onError={(e) => { e.target.src = ""; e.target.style.display = "none"; }} />
            </div>
            <button onClick={() => setForm({ ...form, image_url: "" })} className="absolute top-2 right-2 w-8 h-8 bg-red-500 text-white rounded-full flex items-center justify-center text-sm active:scale-90 transition-transform shadow-lg">
              ×
            </button>
            <p className="text-xs text-gray-400 text-center mt-2">Photo ajoutée ✓</p>
          </div>
        ) : (
          <div className="space-y-2">
            {/* Boutons upload */}
            <div className="grid grid-cols-2 gap-2">
              <label className="flex flex-col items-center justify-center gap-1.5 p-4 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-300 cursor-pointer active:bg-gray-100 transition-colors">
                <span className="text-2xl">📸</span>
                <span className="text-xs font-semibold text-gray-700">Prendre une photo</span>
                <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    if (file.size > 5 * 1024 * 1024) { setToast({ message: "Image trop grande (max 5 MB)", type: "error" }); return; }
                    const reader = new FileReader();
                    reader.onload = (ev) => setForm({ ...form, image_url: ev.target.result });
                    reader.readAsDataURL(file);
                  }
                }} />
              </label>
              <label className="flex flex-col items-center justify-center gap-1.5 p-4 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-300 cursor-pointer active:bg-gray-100 transition-colors">
                <span className="text-2xl">🖼️</span>
                <span className="text-xs font-semibold text-gray-700">Depuis la galerie</span>
                <input type="file" accept="image/*" className="hidden" onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    if (file.size > 5 * 1024 * 1024) { setToast({ message: "Image trop grande (max 5 MB)", type: "error" }); return; }
                    const reader = new FileReader();
                    reader.onload = (ev) => setForm({ ...form, image_url: ev.target.result });
                    reader.readAsDataURL(file);
                  }
                }} />
              </label>
            </div>
            {/* Ou par URL */}
            <div className="flex items-center gap-2">
              <div className="flex-1 h-px bg-gray-200" />
              <span className="text-[10px] text-gray-400 font-medium">OU</span>
              <div className="flex-1 h-px bg-gray-200" />
            </div>
            <Input label="" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} placeholder="Coller une URL d'image..." />
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Input label="Stock initial" type="number" inputMode="numeric" value={form.stock_quantity} onChange={(e) => setForm({ ...form, stock_quantity: e.target.value })} placeholder="0" />
        <Input label="Alerte stock ≤" type="number" inputMode="numeric" value={form.min_stock_alert} onChange={(e) => setForm({ ...form, min_stock_alert: e.target.value })} placeholder="5" />
      </div>

      <button onClick={handleSubmit} className="w-full py-3.5 bg-gray-900 text-white rounded-2xl text-base font-semibold active:scale-[0.97] transition-transform mt-4">
        Enregistrer le produit
      </button>
    </div>
  );
}

// ============================================
// PAGE : FOURNISSEURS [PHASE 3]
// ============================================
function SuppliersPage({ state, dispatch, setPage, setDetail, setToast }) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");

  const filtered = state.suppliers.filter((s) => {
    const matchSearch = s.name.toLowerCase().includes(search.toLowerCase());
    const matchType = typeFilter === "all" || s.type === typeFilter;
    return matchSearch && matchType;
  });

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <KPICard icon="🏪" label="Fournisseurs" value={state.suppliers.length} />
        <KPICard icon="🌐" label="En ligne" value={state.suppliers.filter((s) => s.type === "online").length} />
        <KPICard icon="🇩🇴" label="Locaux RD" value={state.suppliers.filter((s) => s.type === "local_rd").length} />
      </div>

      {/* Recherche */}
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">🔍</span>
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher un fournisseur..." className="w-full pl-10 pr-4 py-3 text-base rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-900 bg-white" />
      </div>

      {/* Filtres */}
      <div className="flex gap-2">
        {[{ id: "all", label: "Tous" }, { id: "online", label: "🌐 En ligne" }, { id: "local_rd", label: "🇩🇴 Locaux RD" }].map((f) => (
          <button key={f.id} onClick={() => setTypeFilter(f.id)} className={`px-4 py-1.5 rounded-full text-xs font-semibold ${typeFilter === f.id ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600"}`}>
            {f.label}
          </button>
        ))}
      </div>

      {/* Liste */}
      {filtered.length === 0 ? (
        <EmptyState icon="🏪" message="Aucun fournisseur trouvé" action="Ajouter un fournisseur" onAction={() => setPage("new-supplier")} />
      ) : (
        <div className="space-y-2">
          {filtered.map((s) => {
            const productCount = state.products.filter((p) => p.supplier_id === s.id && p.is_active).length;
            const plat = PLATFORM_CONFIG[s.platform];
            return (
              <Card key={s.id} onClick={() => { setDetail({ type: "supplier", data: s }); setPage("supplier-detail"); }} className="p-4">
                <div className="flex items-start justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-gray-900">{s.name}</span>
                      <Badge className={s.type === "local_rd" ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700"}>
                        {s.type === "local_rd" ? "Local RD" : "En ligne"}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      {plat && <Badge className={plat.color}>{plat.icon} {plat.label}</Badge>}
                      <span className="text-xs text-gray-500">{productCount} produit(s)</span>
                    </div>
                    <p className="text-[10px] text-gray-400 mt-1 truncate">{s.notes}</p>
                  </div>
                  <div className="text-right ml-3 shrink-0">
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <span key={star} className={`text-xs ${star <= s.reliability_score ? "text-amber-400" : "text-gray-200"}`}>★</span>
                      ))}
                    </div>
                    <p className="text-[10px] text-gray-400 mt-1">~{s.avg_delivery_days}j livraison</p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ============================================
// PAGE : DÉTAIL FOURNISSEUR [PHASE 3]
// ============================================
function SupplierDetailPage({ state, detail, setPage, setDetail }) {
  const supplier = detail?.data;
  if (!supplier) return null;

  const plat = PLATFORM_CONFIG[supplier.platform];
  const supplierProducts = state.products.filter((p) => p.supplier_id === supplier.id && p.is_active);
  const totalRevenue = state.orders.filter((o) => o.platform === supplier.platform && o.status === "delivered_ht").reduce((s, o) => s + (o.costs?.total_htg || 0), 0);

  return (
    <div className="space-y-5">
      {/* En-tête */}
      <div className="text-center">
        <div className={`w-16 h-16 rounded-2xl mx-auto flex items-center justify-center text-3xl ${plat?.color || "bg-gray-100"}`}>
          {plat?.icon || "🏪"}
        </div>
        <h2 className="text-xl font-black text-gray-900 mt-3">{supplier.name}</h2>
        <div className="flex items-center justify-center gap-2 mt-1">
          <Badge className={supplier.type === "local_rd" ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700"}>
            {supplier.type === "local_rd" ? "🇩🇴 Local RD" : "🌐 En ligne"}
          </Badge>
          {plat && <Badge className={plat.color}>{plat.label}</Badge>}
        </div>
        <div className="flex items-center justify-center gap-0.5 mt-2">
          {[1, 2, 3, 4, 5].map((star) => (
            <span key={star} className={`text-lg ${star <= supplier.reliability_score ? "text-amber-400" : "text-gray-200"}`}>★</span>
          ))}
          <span className="text-sm text-gray-500 ml-1">{supplier.reliability_score}/5</span>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="p-3 text-center">
          <p className="text-lg font-bold text-gray-900">{supplierProducts.length}</p>
          <p className="text-[10px] text-gray-500">Produits</p>
        </Card>
        <Card className="p-3 text-center">
          <p className="text-lg font-bold text-blue-600">~{supplier.avg_delivery_days}j</p>
          <p className="text-[10px] text-gray-500">Délai moyen</p>
        </Card>
        <Card className="p-3 text-center">
          <p className="text-lg font-bold text-emerald-600">{formatHTG(totalRevenue)}</p>
          <p className="text-[10px] text-gray-500">CA généré</p>
        </Card>
      </div>

      {/* Infos */}
      <Card className="p-4 space-y-2">
        <div className="flex justify-between text-sm"><span className="text-gray-500">Contact</span><span className="font-semibold">{supplier.contact}</span></div>
        <div className="flex justify-between text-sm"><span className="text-gray-500">Type</span><span className="font-semibold">{supplier.type === "local_rd" ? "Fournisseur local RD" : "Plateforme en ligne"}</span></div>
        {supplier.notes && <div className="text-sm"><span className="text-gray-500">Notes:</span> <span className="font-medium">{supplier.notes}</span></div>}
      </Card>

      {/* Produits du fournisseur */}
      <div>
        <h3 className="text-sm font-bold text-gray-700 mb-2">Produits ({supplierProducts.length})</h3>
        {supplierProducts.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-4">Aucun produit chez ce fournisseur</p>
        ) : (
          <div className="space-y-2">
            {supplierProducts.map((p) => {
              const cat = CATEGORY_CONFIG[p.category];
              return (
                <Card key={p.id} onClick={() => { setDetail({ type: "product", data: p }); setPage("product-detail"); }} className="p-3">
                  <div className="flex items-center gap-3">
                    <ProductImage src={p.image_url} name={p.name} size="w-10 h-10" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold truncate">{p.name}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <Badge className={cat?.color}>{cat?.icon} {cat?.label}</Badge>
                        <span className="text-xs text-gray-400">Stock: {p.stock_quantity}</span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold">{formatUSD(p.selling_price_usd)}</p>
                      <p className="text-[10px] text-gray-400">Achat: {formatUSD(p.purchase_price_usd)}</p>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================
// PAGE : NOUVEAU FOURNISSEUR [PHASE 3]
// ============================================
function NewSupplierPage({ state, dispatch, setPage, setToast }) {
  const [form, setForm] = useState({
    name: "", type: "online", platform: "amazon", contact: "",
    reliability_score: "3", avg_delivery_days: "", notes: "",
  });

  const handleSubmit = () => {
    if (!form.name) { setToast({ message: "Nom du fournisseur requis", type: "error" }); return; }
    dispatch({
      type: "ADD_SUPPLIER",
      payload: {
        ...form,
        reliability_score: Number(form.reliability_score),
        avg_delivery_days: Number(form.avg_delivery_days) || 0,
      },
    });
    setToast({ message: `Fournisseur "${form.name}" ajouté!`, type: "success" });
    setPage("suppliers");
  };

  return (
    <div className="space-y-4">
      <Input label="Nom du fournisseur *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex: Amazon US" />

      <Select label="Type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}
        options={[{ value: "online", label: "🌐 En ligne" }, { value: "local_rd", label: "🇩🇴 Local RD" }]} />

      <Select label="Plateforme" value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value })}
        options={Object.entries(PLATFORM_CONFIG).map(([k, v]) => ({ value: k, label: `${v.icon} ${v.label}` }))} />

      <Input label="Contact" value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} placeholder="URL, téléphone ou email" />

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">Fiabilité</label>
        <div className="flex gap-2">
          {[1, 2, 3, 4, 5].map((star) => (
            <button key={star} onClick={() => setForm({ ...form, reliability_score: String(star) })}
              className={`flex-1 py-3 rounded-xl text-lg text-center active:scale-90 transition-transform ${star <= Number(form.reliability_score) ? "bg-amber-100" : "bg-gray-50"}`}>
              {star <= Number(form.reliability_score) ? "★" : "☆"}
            </button>
          ))}
        </div>
      </div>

      <Input label="Délai de livraison moyen (jours)" type="number" inputMode="numeric" value={form.avg_delivery_days} onChange={(e) => setForm({ ...form, avg_delivery_days: e.target.value })} placeholder="Ex: 7" />

      <Input label="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Détails sur le fournisseur..." />

      <button onClick={handleSubmit} className="w-full py-3.5 bg-gray-900 text-white rounded-2xl text-base font-semibold active:scale-[0.97] transition-transform mt-4">
        Enregistrer le fournisseur
      </button>
    </div>
  );
}

// ============================================
// PAGE : GROUPAGE COLIS [PHASE 4]
// ============================================
function GroupagePage({ state, dispatch, setPage, setDetail, setToast }) {
  const [filter, setFilter] = useState("all");

  const groups = filter === "all" ? state.shipment_groups : state.shipment_groups.filter((sg) => sg.status === filter);
  const sorted = [...groups].sort((a, b) => b.created_at.localeCompare(a.created_at));

  const totalGroups = state.shipment_groups.length;
  const preparing = state.shipment_groups.filter((sg) => sg.status === "preparing").length;
  const inTransit = state.shipment_groups.filter((sg) => sg.status === "shipped").length;

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <KPICard icon="📦" label="Total lots" value={totalGroups} />
        <KPICard icon="📋" label="En préparation" value={preparing} accent={preparing > 0 ? "text-amber-600" : "text-gray-900"} />
        <KPICard icon="✈️" label="En transit" value={inTransit} accent={inTransit > 0 ? "text-blue-600" : "text-gray-900"} />
      </div>

      {/* Filtres */}
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4">
        <button onClick={() => setFilter("all")} className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${filter === "all" ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600"}`}>
          Tous ({totalGroups})
        </button>
        {Object.entries(SHIPMENT_STATUS_CONFIG).map(([key, cfg]) => {
          const count = state.shipment_groups.filter((sg) => sg.status === key).length;
          return (
            <button key={key} onClick={() => setFilter(key)} className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${filter === key ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600"}`}>
              {cfg.icon} {cfg.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Liste */}
      {sorted.length === 0 ? (
        <EmptyState icon="📦" message="Aucun lot d'expédition" action="Créer un lot" onAction={() => setPage("new-groupage")} />
      ) : (
        <div className="space-y-2">
          {sorted.map((sg) => {
            const sc = SHIPMENT_STATUS_CONFIG[sg.status];
            const plat = PLATFORM_CONFIG[sg.platform];
            const orderCount = (sg.order_ids || []).length;
            return (
              <Card key={sg.id} onClick={() => { setDetail({ type: "groupage", data: sg }); setPage("groupage-detail"); }} className="p-4">
                <div className="flex items-start justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-gray-900">{sg.group_ref}</span>
                      <Badge className={sc?.color}>{sc?.icon} {sc?.label}</Badge>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      {plat && <Badge className={plat.color}>{plat.icon} {plat.label}</Badge>}
                      <span className="text-xs text-gray-500">{orderCount} commande(s)</span>
                    </div>
                    <p className="text-[10px] text-gray-400 mt-1">
                      {sg.tracking_number ? `Tracking: ${sg.tracking_number}` : "Pas de tracking"}
                      {sg.shipped_at ? ` • Expédié: ${sg.shipped_at}` : ""}
                    </p>
                  </div>
                  <div className="text-right ml-3 shrink-0">
                    <p className="text-base font-bold text-gray-900">{formatUSD(sg.total_shipping_usd)}</p>
                    <p className="text-xs text-gray-500">{sg.total_weight_kg} kg</p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ============================================
// PAGE : NOUVEAU LOT [PHASE 4]
// ============================================
function NewGroupagePage({ state, dispatch, setPage, setToast }) {
  const [form, setForm] = useState({
    platform: "amazon",
    total_shipping_usd: "",
    tracking_number: "",
    notes: "",
  });
  const [selectedOrders, setSelectedOrders] = useState([]);

  // Commandes éligibles : statut "paid" ou "ordered" sans lot assigné
  const eligibleOrders = state.orders.filter((o) =>
    ["paid", "ordered"].includes(o.status) &&
    !state.shipment_groups.some((sg) => (sg.order_ids || []).includes(o.id)) &&
    o.platform === form.platform
  );

  const toggleOrder = (orderId) => {
    setSelectedOrders((prev) =>
      prev.includes(orderId) ? prev.filter((id) => id !== orderId) : [...prev, orderId]
    );
  };

  const totalWeight = selectedOrders.reduce((s, oid) => {
    const order = state.orders.find((o) => o.id === oid);
    return s + (order?.items?.reduce((ss, it) => ss + (Number(it.weight_kg) || 0) * Number(it.quantity), 0) || 0);
  }, 0);

  // Répartition des coûts au prorata du poids
  const costBreakdown = selectedOrders.map((oid) => {
    const order = state.orders.find((o) => o.id === oid);
    const orderWeight = order?.items?.reduce((ss, it) => ss + (Number(it.weight_kg) || 0) * Number(it.quantity), 0) || 0;
    const share = totalWeight > 0 ? (orderWeight / totalWeight) * (Number(form.total_shipping_usd) || 0) : 0;
    const client = state.clients.find((c) => c.id === order?.client_id);
    return { orderId: oid, ref: order?.order_ref, client: client?.full_name, weight: orderWeight, share };
  });

  const handleSubmit = () => {
    if (selectedOrders.length === 0) { setToast({ message: "Sélectionnez au moins 1 commande", type: "error" }); return; }
    const today = new Date().toISOString().split("T")[0];
    const count = state.shipment_groups.filter((sg) => sg.created_at === today).length + 1;
    dispatch({
      type: "ADD_SHIPMENT_GROUP",
      payload: {
        group_ref: `LOT-${today.replace(/-/g, "")}-${String(count).padStart(2, "0")}`,
        platform: form.platform,
        total_shipping_usd: Number(form.total_shipping_usd) || 0,
        total_weight_kg: totalWeight,
        tracking_number: form.tracking_number,
        status: "preparing",
        shipped_at: null,
        received_at: null,
        notes: form.notes,
        order_ids: selectedOrders,
      },
    });
    setToast({ message: `Lot créé avec ${selectedOrders.length} commande(s)!`, type: "success" });
    setPage("groupage");
  };

  return (
    <div className="space-y-5">
      <Select label="Plateforme" value={form.platform} onChange={(e) => { setForm({ ...form, platform: e.target.value }); setSelectedOrders([]); }}
        options={Object.entries(PLATFORM_CONFIG).map(([k, v]) => ({ value: k, label: `${v.icon} ${v.label}` }))} />

      {/* Commandes éligibles */}
      <div>
        <h3 className="text-sm font-bold text-gray-700 mb-2">Commandes à grouper ({eligibleOrders.length} disponibles)</h3>
        {eligibleOrders.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-4">Aucune commande éligible pour {PLATFORM_CONFIG[form.platform]?.label}</p>
        ) : (
          <div className="space-y-2">
            {eligibleOrders.map((o) => {
              const client = state.clients.find((c) => c.id === o.client_id);
              const isSelected = selectedOrders.includes(o.id);
              const weight = o.items?.reduce((s, it) => s + (Number(it.weight_kg) || 0) * Number(it.quantity), 0) || 0;
              return (
                <Card key={o.id} onClick={() => toggleOrder(o.id)} className={`p-3.5 ${isSelected ? "ring-2 ring-gray-900 bg-gray-50" : ""}`}>
                  <div className="flex items-center gap-3">
                    <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center shrink-0 ${isSelected ? "bg-gray-900 border-gray-900 text-white" : "border-gray-300"}`}>
                      {isSelected && "✓"}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold">{o.order_ref}</span>
                        <Badge className={STATUS_CONFIG[o.status]?.color}>{STATUS_CONFIG[o.status]?.label}</Badge>
                      </div>
                      <p className="text-xs text-gray-500">{client?.full_name} • {weight.toFixed(2)} kg • {o.items?.length} art.</p>
                    </div>
                    <span className="text-sm font-bold">{formatUSD(o.costs?.subtotal)}</span>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <Input label="Coût shipping total du lot (USD)" type="number" inputMode="decimal" value={form.total_shipping_usd} onChange={(e) => setForm({ ...form, total_shipping_usd: e.target.value })} placeholder="0.00" />
      <Input label="Numéro de tracking" value={form.tracking_number} onChange={(e) => setForm({ ...form, tracking_number: e.target.value })} placeholder="Ex: 1Z999AA10123456784" />
      <Input label="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Notes sur le lot..." />

      {/* Récapitulatif répartition */}
      {selectedOrders.length > 0 && form.total_shipping_usd && (
        <Card className="p-4 bg-gray-50">
          <h3 className="text-sm font-bold text-gray-700 mb-3">Répartition du shipping ({formatUSD(form.total_shipping_usd)} / {totalWeight.toFixed(2)} kg)</h3>
          <div className="space-y-2">
            {costBreakdown.map((cb) => (
              <div key={cb.orderId} className="flex items-center justify-between text-sm">
                <div>
                  <span className="font-medium">{cb.ref}</span>
                  <span className="text-gray-400 ml-2">{cb.client} • {cb.weight.toFixed(2)}kg</span>
                </div>
                <span className="font-bold">{formatUSD(cb.share)}</span>
              </div>
            ))}
            <div className="border-t border-gray-200 pt-2 flex justify-between text-sm font-bold">
              <span>Économie vs shipping individuel</span>
              <span className="text-emerald-600">~30-50%</span>
            </div>
          </div>
        </Card>
      )}

      <div className="text-center text-sm text-gray-500">
        {selectedOrders.length} commande(s) • {totalWeight.toFixed(2)} kg total
      </div>

      <button onClick={handleSubmit} className="w-full py-3.5 bg-gray-900 text-white rounded-2xl text-base font-semibold active:scale-[0.97] transition-transform">
        Créer le lot d'expédition
      </button>
    </div>
  );
}

// ============================================
// PAGE : DÉTAIL LOT [PHASE 4]
// ============================================
function GroupageDetailPage({ state, dispatch, detail, setPage, setDetail, setToast }) {
  const sg = detail?.data;
  if (!sg) return null;

  const sc = SHIPMENT_STATUS_CONFIG[sg.status];
  const plat = PLATFORM_CONFIG[sg.platform];
  const orders = (sg.order_ids || []).map((oid) => state.orders.find((o) => o.id === oid)).filter(Boolean);
  const totalWeight = sg.total_weight_kg || orders.reduce((s, o) => s + (o.items?.reduce((ss, it) => ss + (Number(it.weight_kg) || 0) * Number(it.quantity), 0) || 0), 0);

  const nextStatus = { preparing: "shipped", shipped: "received_rd", received_rd: "distributed" };

  const handleAdvance = () => {
    const next = nextStatus[sg.status];
    if (next) {
      const updates = { id: sg.id, status: next };
      if (next === "shipped") updates.shipped_at = new Date().toISOString().split("T")[0];
      if (next === "received_rd") updates.received_at = new Date().toISOString().split("T")[0];
      dispatch({ type: "UPDATE_SHIPMENT_GROUP", payload: updates });
      sg.status = next;
      setToast({ message: `Lot → ${SHIPMENT_STATUS_CONFIG[next].label}`, type: "success" });
    }
  };

  // Répartition coûts
  const breakdown = orders.map((o) => {
    const w = o.items?.reduce((s, it) => s + (Number(it.weight_kg) || 0) * Number(it.quantity), 0) || 0;
    const share = totalWeight > 0 ? (w / totalWeight) * (sg.total_shipping_usd || 0) : 0;
    const client = state.clients.find((c) => c.id === o.client_id);
    return { order: o, client, weight: w, share };
  });

  return (
    <div className="space-y-5">
      {/* En-tête */}
      <div className="text-center">
        <p className="text-3xl">{sc?.icon}</p>
        <h2 className="text-xl font-black text-gray-900 mt-1">{sg.group_ref}</h2>
        <div className="flex items-center justify-center gap-2 mt-2">
          <Badge className={sc?.color}>{sc?.label}</Badge>
          {plat && <Badge className={plat.color}>{plat.icon} {plat.label}</Badge>}
        </div>
      </div>

      {/* Timeline */}
      <div className="flex items-center justify-between px-4">
        {Object.entries(SHIPMENT_STATUS_CONFIG).map(([key, cfg], i) => {
          const stepOrder = ["preparing", "shipped", "received_rd", "distributed"];
          const currentIdx = stepOrder.indexOf(sg.status);
          const thisIdx = stepOrder.indexOf(key);
          const isActive = thisIdx <= currentIdx;
          const isCurrent = key === sg.status;
          return (
            <div key={key} className="flex flex-col items-center flex-1">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs ${isCurrent ? "bg-gray-900 text-white ring-2 ring-gray-400" : isActive ? "bg-emerald-500 text-white" : "bg-gray-200 text-gray-400"}`}>
                {isActive && !isCurrent ? "✓" : i + 1}
              </div>
              <p className="text-[8px] text-gray-400 mt-1 text-center leading-tight">{cfg.label}</p>
            </div>
          );
        })}
      </div>

      {/* Infos */}
      <Card className="p-4 space-y-2">
        <div className="flex justify-between text-sm"><span className="text-gray-500">Shipping total</span><span className="font-bold">{formatUSD(sg.total_shipping_usd)}</span></div>
        <div className="flex justify-between text-sm"><span className="text-gray-500">Poids total</span><span className="font-semibold">{totalWeight.toFixed(2)} kg</span></div>
        <div className="flex justify-between text-sm"><span className="text-gray-500">Tracking</span><span className="font-semibold">{sg.tracking_number || "—"}</span></div>
        {sg.shipped_at && <div className="flex justify-between text-sm"><span className="text-gray-500">Expédié</span><span className="font-semibold">{sg.shipped_at}</span></div>}
        {sg.received_at && <div className="flex justify-between text-sm"><span className="text-gray-500">Reçu RD</span><span className="font-semibold">{sg.received_at}</span></div>}
        {sg.notes && <div className="flex justify-between text-sm"><span className="text-gray-500">Notes</span><span className="font-semibold">{sg.notes}</span></div>}
      </Card>

      {/* Répartition des coûts */}
      <div>
        <h3 className="text-sm font-bold text-gray-700 mb-2">Répartition coûts ({orders.length} commandes)</h3>
        <Card className="divide-y divide-gray-50">
          {breakdown.map((b) => (
            <div key={b.order.id} className="p-3.5 flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold">{b.order.order_ref}</span>
                  <Badge className={STATUS_CONFIG[b.order.status]?.color}>{STATUS_CONFIG[b.order.status]?.label}</Badge>
                </div>
                <p className="text-xs text-gray-500">{b.client?.full_name} • {b.weight.toFixed(2)} kg ({totalWeight > 0 ? ((b.weight / totalWeight) * 100).toFixed(0) : 0}%)</p>
              </div>
              <p className="text-sm font-bold ml-3">{formatUSD(b.share)}</p>
            </div>
          ))}
        </Card>
      </div>

      {/* Actions */}
      {nextStatus[sg.status] && (
        <button onClick={handleAdvance} className="w-full py-3.5 bg-gray-900 text-white rounded-2xl text-base font-semibold active:scale-[0.97] transition-transform">
          Passer → {SHIPMENT_STATUS_CONFIG[nextStatus[sg.status]]?.label}
        </button>
      )}
    </div>
  );
}

// ============================================
// PAGE : STOCK [PHASE 4]
// ============================================
function StockPage({ state, dispatch, setPage, setDetail, setToast }) {
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [showMovements, setShowMovements] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState(null);

  const products = state.products.filter((p) => {
    if (!p.is_active) return false;
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase());
    const matchCat = catFilter === "all" || p.category === catFilter;
    return matchSearch && matchCat;
  });

  const sortedProducts = [...products].sort((a, b) => {
    const aLow = a.stock_quantity <= a.min_stock_alert ? 0 : 1;
    const bLow = b.stock_quantity <= b.min_stock_alert ? 0 : 1;
    return aLow - bLow || a.name.localeCompare(b.name);
  });

  const totalValue = products.reduce((s, p) => s + p.stock_quantity * (p.purchase_price_usd || 0), 0);
  const totalUnits = products.reduce((s, p) => s + p.stock_quantity, 0);
  const lowStockCount = products.filter((p) => p.stock_quantity <= p.min_stock_alert).length;
  const totalWeight = products.reduce((s, p) => s + p.stock_quantity * (p.weight_kg || 0), 0);

  const productMovements = selectedProductId
    ? state.stock_movements.filter((m) => m.product_id === selectedProductId).sort((a, b) => b.created_at.localeCompare(a.created_at))
    : [];

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-2 gap-3">
        <KPICard icon="📦" label="Unités en stock" value={totalUnits} sub={`${totalWeight.toFixed(1)} kg total`} />
        <KPICard icon="💵" label="Valeur stock" value={formatUSD(totalValue)} sub="Prix d'achat" />
        <KPICard icon="⚠️" label="Stock faible" value={lowStockCount} accent={lowStockCount > 0 ? "text-red-600" : "text-emerald-600"} />
        <KPICard icon="🏷️" label="Références" value={products.length} sub="produits actifs" />
      </div>

      {/* Recherche */}
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">🔍</span>
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher un produit..." className="w-full pl-10 pr-4 py-3 text-base rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-900 bg-white" />
      </div>

      {/* Filtres */}
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4">
        <button onClick={() => setCatFilter("all")} className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${catFilter === "all" ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600"}`}>
          Tous
        </button>
        {Object.entries(CATEGORY_CONFIG).map(([key, cfg]) => (
          <button key={key} onClick={() => setCatFilter(key)} className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${catFilter === key ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600"}`}>
            {cfg.icon} {cfg.label}
          </button>
        ))}
      </div>

      {/* Liste stock */}
      <div className="space-y-2">
        {sortedProducts.map((p) => {
          const cat = CATEGORY_CONFIG[p.category];
          const isLow = p.stock_quantity <= p.min_stock_alert;
          const pct = p.min_stock_alert > 0 ? Math.min((p.stock_quantity / (p.min_stock_alert * 3)) * 100, 100) : 100;
          return (
            <Card key={p.id} className="p-4">
              <div className="flex items-center gap-3 mb-2">
                <ProductImage src={p.image_url} name={p.name} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-gray-900 truncate">{p.name}</span>
                    <Badge className={cat?.color}>{cat?.icon}</Badge>
                  </div>
                  <p className="text-[10px] text-gray-400 mt-0.5">Alerte ≤ {p.min_stock_alert} • {(p.weight_kg * p.stock_quantity).toFixed(1)} kg</p>
                </div>
                <div className="text-right shrink-0">
                  <p className={`text-xl font-black ${isLow ? "text-red-600" : "text-gray-900"}`}>{p.stock_quantity}</p>
                  <p className="text-[10px] text-gray-400">{formatUSD(p.stock_quantity * (p.purchase_price_usd || 0))}</p>
                </div>
              </div>
              {/* Barre de progression */}
              <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                <div className={`h-full rounded-full transition-all ${isLow ? "bg-red-500" : pct > 60 ? "bg-emerald-500" : "bg-amber-500"}`} style={{ width: `${pct}%` }} />
              </div>
              <div className="flex gap-2 mt-2">
                <button onClick={() => { setSelectedProductId(p.id); setShowMovements(true); }} className="flex-1 py-2 text-xs font-semibold text-gray-600 bg-gray-50 rounded-xl active:scale-95 transition-transform">
                  📋 Historique
                </button>
                <button onClick={() => { setSelectedProductId(p.id); setPage("new-stock-movement"); setDetail({ type: "stock-product", data: p }); }} className="flex-1 py-2 text-xs font-semibold text-gray-900 bg-gray-100 rounded-xl active:scale-95 transition-transform">
                  ± Mouvement
                </button>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Bottom Sheet historique mouvements */}
      <BottomSheet open={showMovements} title="Historique mouvements" onClose={() => setShowMovements(false)}>
        {productMovements.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-4">Aucun mouvement enregistré</p>
        ) : (
          <div className="space-y-2">
            {productMovements.map((m) => (
              <div key={m.id} className="flex items-center justify-between py-2 border-b border-gray-50">
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${m.movement_type === "in" ? "bg-emerald-100 text-emerald-700" : m.movement_type === "out" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"}`}>
                      {m.movement_type === "in" ? "↓ Entrée" : m.movement_type === "out" ? "↑ Sortie" : "⟳ Ajust."}
                    </span>
                    <span className="text-xs text-gray-400">{m.created_at}</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">{m.reason}</p>
                </div>
                <span className={`text-sm font-bold ${m.quantity > 0 ? "text-emerald-600" : "text-red-600"}`}>
                  {m.quantity > 0 ? "+" : ""}{m.quantity}
                </span>
              </div>
            ))}
          </div>
        )}
      </BottomSheet>
    </div>
  );
}

// ============================================
// PAGE : NOUVEAU MOUVEMENT STOCK [PHASE 4]
// ============================================
function NewStockMovementPage({ state, dispatch, detail, setPage, setToast }) {
  const product = detail?.data;
  const [form, setForm] = useState({
    product_id: product?.id || "",
    movement_type: "in",
    quantity: "",
    weight_kg: "",
    reason: "",
    order_id: "",
  });

  const selectedProduct = state.products.find((p) => p.id === form.product_id);
  const newStock = selectedProduct
    ? selectedProduct.stock_quantity + (form.movement_type === "out" || form.movement_type === "adjustment" ? -Math.abs(Number(form.quantity) || 0) : Math.abs(Number(form.quantity) || 0))
    : 0;

  const handleSubmit = () => {
    if (!form.product_id || !form.quantity) { setToast({ message: "Produit et quantité requis", type: "error" }); return; }
    const qty = form.movement_type === "out" ? -Math.abs(Number(form.quantity)) : form.movement_type === "adjustment" ? -Math.abs(Number(form.quantity)) : Math.abs(Number(form.quantity));
    dispatch({
      type: "ADD_STOCK_MOVEMENT",
      payload: {
        product_id: form.product_id,
        quantity: qty,
        movement_type: form.movement_type,
        weight_kg: Number(form.weight_kg) || (Math.abs(qty) * (selectedProduct?.weight_kg || 0)),
        reason: form.reason,
        order_id: form.order_id || null,
      },
    });
    setToast({ message: `Stock mis à jour: ${qty > 0 ? "+" : ""}${qty} unités`, type: "success" });
    setPage("stock");
  };

  return (
    <div className="space-y-4">
      {/* Sélection produit */}
      <Select label="Produit *" value={form.product_id} onChange={(e) => setForm({ ...form, product_id: e.target.value })}
        options={[{ value: "", label: "Sélectionner..." }, ...state.products.filter((p) => p.is_active).map((p) => ({
          value: p.id, label: `${CATEGORY_CONFIG[p.category]?.icon} ${p.name} (stock: ${p.stock_quantity})`
        }))]} />

      {/* Type de mouvement */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">Type de mouvement</label>
        <div className="grid grid-cols-3 gap-2">
          {[
            { id: "in", label: "↓ Entrée", desc: "Réception", color: "emerald" },
            { id: "out", label: "↑ Sortie", desc: "Vente/Envoi", color: "red" },
            { id: "adjustment", label: "⟳ Ajust.", desc: "Correction", color: "amber" },
          ].map((t) => (
            <button key={t.id} onClick={() => setForm({ ...form, movement_type: t.id })}
              className={`p-3 rounded-xl text-center active:scale-95 transition-transform border-2 ${form.movement_type === t.id ? `border-${t.color}-500 bg-${t.color}-50` : "border-gray-200 bg-white"}`}>
              <p className="text-lg">{t.label.split(" ")[0]}</p>
              <p className="text-xs font-semibold">{t.label.split(" ")[1]}</p>
              <p className="text-[10px] text-gray-400">{t.desc}</p>
            </button>
          ))}
        </div>
      </div>

      <Input label="Quantité *" type="number" inputMode="numeric" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} placeholder="0" />
      <Input label="Poids total (kg)" type="number" inputMode="decimal" value={form.weight_kg} onChange={(e) => setForm({ ...form, weight_kg: e.target.value })}
        placeholder={selectedProduct ? `Auto: ${(Math.abs(Number(form.quantity) || 0) * (selectedProduct.weight_kg || 0)).toFixed(2)} kg` : "0.00"} />
      <Input label="Raison / Description" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Ex: Réception commande Amazon" />

      {/* Aperçu */}
      {selectedProduct && form.quantity && (
        <Card className={`p-4 ${newStock <= selectedProduct.min_stock_alert ? "bg-red-50" : "bg-emerald-50"}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-bold">{selectedProduct.name}</p>
              <p className="text-xs text-gray-500">Stock actuel: {selectedProduct.stock_quantity}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-500">Nouveau stock</p>
              <p className={`text-2xl font-black ${newStock <= selectedProduct.min_stock_alert ? "text-red-600" : "text-emerald-600"}`}>{newStock}</p>
            </div>
          </div>
        </Card>
      )}

      <button onClick={handleSubmit} className="w-full py-3.5 bg-gray-900 text-white rounded-2xl text-base font-semibold active:scale-[0.97] transition-transform">
        Enregistrer le mouvement
      </button>
    </div>
  );
}

// ============================================
// PAGE : VEILLE CONCURRENTIELLE [PHASE 5]
// ============================================
function VeillePage({ state, dispatch, setPage, setDetail, setToast }) {
  const [productFilter, setProductFilter] = useState("all");
  const [showNewPrice, setShowNewPrice] = useState(false);
  const [form, setForm] = useState({ product_id: "", competitor_name: "", price_htg: "", source: "" });

  // Produits avec données concurrentielles
  const productsWithPrices = state.products.filter((p) => p.is_active).map((p) => {
    const prices = state.competitor_prices.filter((cp) => cp.product_id === p.id).sort((a, b) => b.noted_at.localeCompare(a.noted_at));
    const myPriceHtg = p.selling_price_usd * state.settings.usd_htg_rate;
    const lowestCompetitor = prices.length > 0 ? Math.min(...prices.map((cp) => cp.price_htg)) : null;
    const isBeaten = lowestCompetitor !== null && lowestCompetitor < myPriceHtg;
    return { ...p, prices, myPriceHtg, lowestCompetitor, isBeaten };
  });

  const filtered = productFilter === "all"
    ? productsWithPrices
    : productFilter === "beaten"
      ? productsWithPrices.filter((p) => p.isBeaten)
      : productsWithPrices.filter((p) => p.prices.length > 0);

  const beatenCount = productsWithPrices.filter((p) => p.isBeaten).length;
  const trackedCount = productsWithPrices.filter((p) => p.prices.length > 0).length;
  const uniqueCompetitors = [...new Set(state.competitor_prices.map((cp) => cp.competitor_name))];

  const handleSubmitPrice = () => {
    if (!form.product_id || !form.competitor_name || !form.price_htg) {
      setToast({ message: "Produit, concurrent et prix requis", type: "error" }); return;
    }
    dispatch({ type: "ADD_COMPETITOR_PRICE", payload: { ...form, price_htg: Number(form.price_htg) } });
    setToast({ message: "Prix concurrent enregistré!", type: "success" });
    setShowNewPrice(false);
    setForm({ product_id: "", competitor_name: "", price_htg: "", source: "" });
  };

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <KPICard icon="👁️" label="Suivis" value={trackedCount} sub={`/${state.products.filter((p) => p.is_active).length} produits`} />
        <KPICard icon="⚠️" label="Prix battus" value={beatenCount} accent={beatenCount > 0 ? "text-red-600" : "text-emerald-600"} />
        <KPICard icon="🏪" label="Concurrents" value={uniqueCompetitors.length} />
      </div>

      {/* Filtres */}
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4">
        {[
          { id: "all", label: `Tous (${productsWithPrices.length})` },
          { id: "tracked", label: `📊 Suivis (${trackedCount})` },
          { id: "beaten", label: `⚠️ Battus (${beatenCount})` },
        ].map((f) => (
          <button key={f.id} onClick={() => setProductFilter(f.id)} className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${productFilter === f.id ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600"}`}>
            {f.label}
          </button>
        ))}
      </div>

      {/* Liste produits avec comparaison */}
      {filtered.length === 0 ? (
        <EmptyState icon="👁️" message="Aucun produit suivi" action="Ajouter un prix concurrent" onAction={() => setShowNewPrice(true)} />
      ) : (
        <div className="space-y-2">
          {filtered.map((p) => {
            const cat = CATEGORY_CONFIG[p.category];
            const latestPrice = p.prices[0];
            const diff = p.lowestCompetitor !== null ? ((p.myPriceHtg - p.lowestCompetitor) / p.lowestCompetitor * 100).toFixed(0) : null;
            return (
              <Card key={p.id} onClick={() => { setDetail({ type: "veille-product", data: p }); setPage("veille-detail"); }} className={`p-4 ${p.isBeaten ? "border-l-4 border-l-red-500" : ""}`}>
                <div className="flex items-start justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-gray-900 truncate">{p.name}</span>
                      <Badge className={cat?.color}>{cat?.icon}</Badge>
                    </div>
                    <div className="mt-2 space-y-1">
                      <div className="flex items-center gap-2 text-sm">
                        <span className="text-gray-500">Mon prix:</span>
                        <span className="font-bold">{formatHTG(p.myPriceHtg)}</span>
                      </div>
                      {latestPrice && (
                        <div className="flex items-center gap-2 text-sm">
                          <span className="text-gray-500">Meilleur concurrent:</span>
                          <span className={`font-bold ${p.isBeaten ? "text-red-600" : "text-emerald-600"}`}>{formatHTG(p.lowestCompetitor)}</span>
                          {diff && (
                            <Badge className={Number(diff) > 0 ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}>
                              {Number(diff) > 0 ? "+" : ""}{diff}%
                            </Badge>
                          )}
                        </div>
                      )}
                      {latestPrice && (
                        <p className="text-[10px] text-gray-400">{latestPrice.competitor_name} • {latestPrice.source} • {latestPrice.noted_at}</p>
                      )}
                    </div>
                  </div>
                  <div className="ml-3 shrink-0">
                    <span className="text-xs text-gray-400">{p.prices.length} relevé(s)</span>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Bottom Sheet nouveau prix */}
      <BottomSheet open={showNewPrice} title="Nouveau prix concurrent" onClose={() => setShowNewPrice(false)}>
        <div className="space-y-4">
          <Select label="Produit *" value={form.product_id} onChange={(e) => setForm({ ...form, product_id: e.target.value })}
            options={[{ value: "", label: "Sélectionner..." }, ...state.products.filter((p) => p.is_active).map((p) => ({
              value: p.id, label: `${CATEGORY_CONFIG[p.category]?.icon} ${p.name} (${formatHTG(p.selling_price_usd * state.settings.usd_htg_rate)})`
            }))]} />
          <Input label="Nom du concurrent *" value={form.competitor_name} onChange={(e) => setForm({ ...form, competitor_name: e.target.value })} placeholder="Ex: TiMachann PAP" />
          {/* Suggestions de concurrents existants */}
          {uniqueCompetitors.length > 0 && (
            <div className="flex gap-2 flex-wrap">
              {uniqueCompetitors.map((c) => (
                <button key={c} onClick={() => setForm({ ...form, competitor_name: c })} className={`px-3 py-1 rounded-full text-xs font-medium ${form.competitor_name === c ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600"}`}>
                  {c}
                </button>
              ))}
            </div>
          )}
          <Input label="Prix concurrent (HTG) *" type="number" inputMode="numeric" value={form.price_htg} onChange={(e) => setForm({ ...form, price_htg: e.target.value })} placeholder="0" />
          {form.product_id && form.price_htg && (() => {
            const prod = state.products.find((p) => p.id === form.product_id);
            const myPrice = prod ? prod.selling_price_usd * state.settings.usd_htg_rate : 0;
            const diff = myPrice > 0 ? ((myPrice - Number(form.price_htg)) / Number(form.price_htg) * 100).toFixed(0) : 0;
            return (
              <div className={`p-3 rounded-xl text-sm font-medium text-center ${Number(diff) > 0 ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                {Number(diff) > 0 ? `Tu es ${diff}% plus cher — marge de manœuvre ✓` : `Concurrent ${Math.abs(diff)}% moins cher ⚠️`}
              </div>
            );
          })()}
          <Select label="Source" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}
            options={[{ value: "", label: "— Sélectionner —" }, { value: "WhatsApp", label: "WhatsApp" }, { value: "Instagram", label: "Instagram" }, { value: "Facebook", label: "Facebook" }, { value: "Visite magasin", label: "Visite magasin" }, { value: "Visite marché", label: "Visite marché" }, { value: "Téléphone", label: "Téléphone" }, { value: "Autre", label: "Autre" }]} />
          <button onClick={handleSubmitPrice} className="w-full py-3.5 bg-gray-900 text-white rounded-2xl text-base font-semibold active:scale-[0.97] transition-transform">
            Enregistrer
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}

// ============================================
// PAGE : DÉTAIL VEILLE PRODUIT [PHASE 5]
// ============================================
function VeilleDetailPage({ state, detail, setPage }) {
  const product = detail?.data;
  if (!product) return null;

  const cat = CATEGORY_CONFIG[product.category];
  const myPriceHtg = product.selling_price_usd * state.settings.usd_htg_rate;
  const prices = state.competitor_prices.filter((cp) => cp.product_id === product.id).sort((a, b) => b.noted_at.localeCompare(a.noted_at));

  // Grouper par concurrent
  const byCompetitor = {};
  prices.forEach((cp) => {
    if (!byCompetitor[cp.competitor_name]) byCompetitor[cp.competitor_name] = [];
    byCompetitor[cp.competitor_name].push(cp);
  });

  // Historique des prix d'achat (simulation depuis les commandes)
  const purchaseHistory = state.orders
    .filter((o) => o.status === "delivered_ht")
    .flatMap((o) => (o.items || []).filter((it) => it.product_name.toLowerCase().includes(product.name.toLowerCase().split(" ")[0])))
    .map((it) => ({ price: it.unit_price_usd, date: "récent" }));

  return (
    <div className="space-y-5">
      {/* En-tête */}
      <div className="text-center">
        <div className={`w-14 h-14 rounded-2xl mx-auto flex items-center justify-center text-2xl ${cat?.color}`}>{cat?.icon}</div>
        <h2 className="text-xl font-black text-gray-900 mt-2">{product.name}</h2>
        <Badge className={cat?.color}>{cat?.label}</Badge>
      </div>

      {/* Mon prix vs marché */}
      <Card className="p-4">
        <h3 className="text-sm font-bold text-gray-700 mb-3">Position sur le marché</h3>
        <div className="flex items-end justify-around">
          <div className="text-center">
            <p className="text-[10px] text-gray-400 mb-1">Mon prix</p>
            <div className="bg-gray-900 text-white px-4 py-2 rounded-xl">
              <p className="text-lg font-black">{formatHTG(myPriceHtg)}</p>
            </div>
          </div>
          {product.lowestCompetitor && (
            <>
              <div className="text-center text-gray-400 text-sm">vs</div>
              <div className="text-center">
                <p className="text-[10px] text-gray-400 mb-1">Meilleur concurrent</p>
                <div className={`px-4 py-2 rounded-xl ${product.isBeaten ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-700"}`}>
                  <p className="text-lg font-black">{formatHTG(product.lowestCompetitor)}</p>
                </div>
              </div>
            </>
          )}
        </div>
        {product.lowestCompetitor && (
          <div className={`mt-3 text-center text-sm font-semibold ${product.isBeaten ? "text-red-600" : "text-emerald-600"}`}>
            {product.isBeaten
              ? `⚠️ Concurrent ${((myPriceHtg - product.lowestCompetitor) / product.lowestCompetitor * 100).toFixed(0)}% moins cher`
              : `✅ Tu es compétitif (+${((myPriceHtg - product.lowestCompetitor) / product.lowestCompetitor * 100).toFixed(0)}% marge)`}
          </div>
        )}
      </Card>

      {/* Tableau comparatif par concurrent */}
      <div>
        <h3 className="text-sm font-bold text-gray-700 mb-2">Comparatif par concurrent</h3>
        {Object.entries(byCompetitor).map(([name, cprices]) => {
          const latest = cprices[0];
          const diff = ((myPriceHtg - latest.price_htg) / latest.price_htg * 100).toFixed(0);
          const trend = cprices.length >= 2 ? cprices[0].price_htg - cprices[1].price_htg : 0;
          return (
            <Card key={name} className="p-3.5 mb-2">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-gray-900">{name}</p>
                  <p className="text-xs text-gray-500">{latest.source} • {cprices.length} relevé(s)</p>
                  {trend !== 0 && (
                    <p className={`text-[10px] font-semibold ${trend > 0 ? "text-red-500" : "text-emerald-500"}`}>
                      Tendance: {trend > 0 ? "↑" : "↓"} {Math.abs(trend)} HTG
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-base font-bold">{formatHTG(latest.price_htg)}</p>
                  <Badge className={Number(diff) >= 0 ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}>
                    {Number(diff) >= 0 ? "+" : ""}{diff}%
                  </Badge>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Historique tous relevés */}
      <div>
        <h3 className="text-sm font-bold text-gray-700 mb-2">Historique des relevés ({prices.length})</h3>
        <Card className="divide-y divide-gray-50">
          {prices.map((cp) => {
            const diff = ((myPriceHtg - cp.price_htg) / cp.price_htg * 100).toFixed(0);
            return (
              <div key={cp.id} className="p-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">{cp.competitor_name}</p>
                  <p className="text-[10px] text-gray-400">{cp.source} • {cp.noted_at}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold">{formatHTG(cp.price_htg)}</p>
                  <span className={`text-[10px] font-semibold ${Number(diff) >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                    {Number(diff) >= 0 ? "+" : ""}{diff}%
                  </span>
                </div>
              </div>
            );
          })}
        </Card>
      </div>
    </div>
  );
}

// ============================================
// PAGE : HISTORIQUE TAUX DE CHANGE [PHASE 5]
// ============================================
function ExchangeHistoryPage({ state, dispatch, setToast }) {
  const [showNewRate, setShowNewRate] = useState(false);
  const [form, setForm] = useState({ currency_pair: "USD_HTG", rate: "" });

  const htgRates = state.exchange_history.filter((e) => e.currency_pair === "USD_HTG").sort((a, b) => b.changed_at.localeCompare(a.changed_at));
  const dopRates = state.exchange_history.filter((e) => e.currency_pair === "USD_DOP").sort((a, b) => b.changed_at.localeCompare(a.changed_at));

  const htgTrend = htgRates.length >= 2 ? htgRates[0].rate - htgRates[1].rate : 0;
  const dopTrend = dopRates.length >= 2 ? dopRates[0].rate - dopRates[1].rate : 0;

  // Impact sur les marges
  const htgVariation = htgRates.length >= 2 ? ((htgRates[0].rate - htgRates[htgRates.length - 1].rate) / htgRates[htgRates.length - 1].rate * 100).toFixed(1) : 0;

  const handleSubmit = () => {
    if (!form.rate) { setToast({ message: "Taux requis", type: "error" }); return; }
    dispatch({ type: "ADD_EXCHANGE_RATE", payload: { currency_pair: form.currency_pair, rate: Number(form.rate) } });
    // Mettre à jour aussi les settings
    if (form.currency_pair === "USD_HTG") {
      dispatch({ type: "UPDATE_SETTINGS", payload: { usd_htg_rate: Number(form.rate) } });
    } else {
      dispatch({ type: "UPDATE_SETTINGS", payload: { usd_dop_rate: Number(form.rate) } });
    }
    setToast({ message: `Taux mis à jour: ${form.rate}`, type: "success" });
    setShowNewRate(false);
    setForm({ currency_pair: "USD_HTG", rate: "" });
  };

  return (
    <div className="space-y-5">
      {/* Taux actuels */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="p-4 text-center">
          <p className="text-xs text-gray-500">USD → HTG</p>
          <p className="text-2xl font-black text-gray-900">{state.settings.usd_htg_rate}</p>
          {htgTrend !== 0 && (
            <p className={`text-xs font-semibold ${htgTrend > 0 ? "text-red-600" : "text-emerald-600"}`}>
              {htgTrend > 0 ? "↑" : "↓"} {Math.abs(htgTrend).toFixed(2)}
            </p>
          )}
        </Card>
        <Card className="p-4 text-center">
          <p className="text-xs text-gray-500">USD → DOP</p>
          <p className="text-2xl font-black text-gray-900">{state.settings.usd_dop_rate}</p>
          {dopTrend !== 0 && (
            <p className={`text-xs font-semibold ${dopTrend > 0 ? "text-red-600" : "text-emerald-600"}`}>
              {dopTrend > 0 ? "↑" : "↓"} {Math.abs(dopTrend).toFixed(2)}
            </p>
          )}
        </Card>
      </div>

      {/* Impact */}
      <Card className={`p-4 ${Number(htgVariation) > 0 ? "bg-red-50" : "bg-emerald-50"}`}>
        <p className="text-sm font-bold text-gray-700">Impact gourde</p>
        <p className="text-sm text-gray-600 mt-1">
          Variation sur la période: <span className={`font-bold ${Number(htgVariation) > 0 ? "text-red-600" : "text-emerald-600"}`}>{htgVariation}%</span>
        </p>
        <p className="text-xs text-gray-500 mt-1">
          {Number(htgVariation) > 0
            ? "La gourde se dévalue → tes clients paient plus en HTG pour le même prix USD"
            : "La gourde se renforce → tes prix HTG baissent automatiquement"}
        </p>
      </Card>

      <button onClick={() => setShowNewRate(true)} className="w-full py-3.5 bg-gray-900 text-white rounded-2xl text-base font-semibold active:scale-[0.97] transition-transform">
        Mettre à jour un taux
      </button>

      {/* Historique USD/HTG */}
      <div>
        <h3 className="text-sm font-bold text-gray-700 mb-2">Historique USD → HTG ({htgRates.length})</h3>
        <Card className="divide-y divide-gray-50">
          {htgRates.map((r, i) => {
            const prev = htgRates[i + 1];
            const change = prev ? r.rate - prev.rate : 0;
            return (
              <div key={r.id} className="p-3 flex items-center justify-between">
                <span className="text-sm text-gray-500">{r.changed_at}</span>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold">{r.rate}</span>
                  {change !== 0 && (
                    <span className={`text-xs font-semibold ${change > 0 ? "text-red-500" : "text-emerald-500"}`}>
                      {change > 0 ? "+" : ""}{change.toFixed(2)}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </Card>
      </div>

      {/* Historique USD/DOP */}
      <div>
        <h3 className="text-sm font-bold text-gray-700 mb-2">Historique USD → DOP ({dopRates.length})</h3>
        <Card className="divide-y divide-gray-50">
          {dopRates.map((r, i) => {
            const prev = dopRates[i + 1];
            const change = prev ? r.rate - prev.rate : 0;
            return (
              <div key={r.id} className="p-3 flex items-center justify-between">
                <span className="text-sm text-gray-500">{r.changed_at}</span>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold">{r.rate}</span>
                  {change !== 0 && (
                    <span className={`text-xs font-semibold ${change > 0 ? "text-red-500" : "text-emerald-500"}`}>
                      {change > 0 ? "+" : ""}{change.toFixed(2)}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </Card>
      </div>

      {/* Bottom Sheet nouveau taux */}
      <BottomSheet open={showNewRate} title="Mettre à jour un taux" onClose={() => setShowNewRate(false)}>
        <div className="space-y-4">
          <Select label="Devise" value={form.currency_pair} onChange={(e) => setForm({ ...form, currency_pair: e.target.value })}
            options={[{ value: "USD_HTG", label: "USD → HTG (Gourde)" }, { value: "USD_DOP", label: "USD → DOP (Peso)" }]} />
          <Input label="Nouveau taux *" type="number" inputMode="decimal" value={form.rate} onChange={(e) => setForm({ ...form, rate: e.target.value })}
            placeholder={form.currency_pair === "USD_HTG" ? `Actuel: ${state.settings.usd_htg_rate}` : `Actuel: ${state.settings.usd_dop_rate}`} />
          <button onClick={handleSubmit} className="w-full py-3.5 bg-gray-900 text-white rounded-2xl text-base font-semibold active:scale-[0.97] transition-transform">
            Sauvegarder
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}

// ============================================
// PAGE : FACTURE / REÇU [PHASE 7]
// ============================================
function InvoicePage({ state, detail, setPage }) {
  const order = detail?.data;
  if (!order) return null;

  const client = state.clients.find((c) => c.id === order.client_id);
  const zone = state.zones.find((z) => z.id === order.delivery_zone_id);
  const orderPayments = state.payments.filter((p) => p.order_id === order.id && p.status === "confirmed");
  const totalPaid = orderPayments.reduce((s, p) => s + p.amount_htg, 0);
  const remaining = (order.costs?.total_htg || 0) - totalPaid;
  const today = new Date().toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" });

  const printInvoice = () => {
    const el = document.getElementById("invoice-content");
    if (el) {
      const w = window.open("", "_blank");
      w.document.write("<html><head><title>Reçu " + order.order_ref + "</title>");
      w.document.write("<style>body{font-family:sans-serif;padding:20px;max-width:400px;margin:0 auto} table{width:100%;border-collapse:collapse;margin:10px 0} td,th{padding:6px 4px;text-align:left;border-bottom:1px solid #eee;font-size:13px} th{font-weight:600;color:#666} .right{text-align:right} .bold{font-weight:700} .total{font-size:18px;font-weight:900} .header{text-align:center;margin-bottom:15px} .footer{text-align:center;margin-top:20px;color:#999;font-size:11px} .status{display:inline-block;padding:3px 10px;border-radius:12px;font-size:11px;font-weight:600}</style>");
      w.document.write("</head><body>" + el.innerHTML + "</body></html>");
      w.document.close();
      w.print();
    }
  };

  // WhatsApp share
  const invoiceText = `🧾 *REÇU — ${order.order_ref}*\n\n👤 ${client?.full_name}\n📍 ${client?.city} (${zone?.name})\n📅 ${today}\n\n📦 Articles:\n${(order.items || []).map((it) => `• ${it.product_name} ×${it.quantity} — ${formatHTG(it.subtotal_usd * (order.costs?.exchange_rate || state.settings.usd_htg_rate))}`).join("\n")}\n\n💰 *Total: ${formatHTG(order.costs?.total_htg)}*\n${remaining > 0 ? `⚠️ Reste à payer: ${formatHTG(remaining)}` : "✅ Soldé"}\n\nMesi pou konfyans ou — ${state.settings.business_name}`;

  return (
    <div className="space-y-4">
      {/* Aperçu facture */}
      <div id="invoice-content">
        <Card className="p-5">
          {/* Header */}
          <div className="text-center border-b border-gray-200 pb-4 mb-4">
            <h2 className="text-xl font-black text-gray-900">{state.settings.business_name}</h2>
            <p className="text-xs text-gray-500">{state.settings.business_whatsapp}</p>
            <p className="text-[10px] text-gray-400 mt-1">REÇU</p>
          </div>

          {/* Info commande */}
          <div className="flex justify-between text-sm mb-3">
            <div>
              <p className="text-xs text-gray-400">Référence</p>
              <p className="font-bold">{order.order_ref}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-400">Date</p>
              <p className="font-medium">{today}</p>
            </div>
          </div>

          {/* Info client */}
          <div className="bg-gray-50 rounded-xl p-3 mb-4 text-sm">
            <p className="font-bold">{client?.full_name}</p>
            <p className="text-gray-500">{client?.whatsapp}</p>
            <p className="text-gray-500">{client?.city} • {zone?.name}</p>
          </div>

          {/* Tableau articles */}
          <table className="w-full text-sm mb-4">
            <thead>
              <tr className="border-b-2 border-gray-200">
                <th className="text-left py-2 text-xs text-gray-500 font-semibold">Produit</th>
                <th className="text-center py-2 text-xs text-gray-500 font-semibold">Qté</th>
                <th className="text-right py-2 text-xs text-gray-500 font-semibold">P.U.</th>
                <th className="text-right py-2 text-xs text-gray-500 font-semibold">Total</th>
              </tr>
            </thead>
            <tbody>
              {(order.items || []).map((it, i) => (
                <tr key={i} className="border-b border-gray-50">
                  <td className="py-2 text-sm font-medium">{it.product_name}</td>
                  <td className="py-2 text-sm text-center">{it.quantity}</td>
                  <td className="py-2 text-sm text-right">{formatHTG(it.unit_price_usd * (order.costs?.exchange_rate || state.settings.usd_htg_rate))}</td>
                  <td className="py-2 text-sm text-right font-semibold">{formatHTG(it.subtotal_usd * (order.costs?.exchange_rate || state.settings.usd_htg_rate))}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totaux */}
          <div className="border-t-2 border-gray-900 pt-3 space-y-1">
            <div className="flex justify-between text-2xl font-black">
              <span>TOTAL</span>
              <span>{formatHTG(order.costs?.total_htg)}</span>
            </div>
            <p className="text-[10px] text-gray-400 text-right">({formatUSD(order.costs?.total_usd)} × {order.costs?.exchange_rate} HTG/USD)</p>
          </div>

          {/* Statut paiement */}
          <div className={`mt-4 p-3 rounded-xl text-center text-sm font-bold ${remaining <= 0 ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
            {remaining <= 0 ? "✅ PAYÉ INTÉGRALEMENT" : `⚠️ Reste à payer: ${formatHTG(remaining)}`}
          </div>
          {orderPayments.length > 0 && (
            <div className="mt-2 text-xs text-gray-500">
              Paiement(s): {orderPayments.map((p) => `${p.method.toUpperCase()} ${formatHTG(p.amount_htg)}`).join(" + ")}
            </div>
          )}

          {/* Footer */}
          <div className="text-center mt-6 pt-3 border-t border-gray-100">
            <p className="text-xs text-gray-400">Mesi pou konfyans ou — {state.settings.business_name}</p>
          </div>
        </Card>
      </div>

      {/* Actions */}
      <div className="space-y-2">
        <button onClick={printInvoice} className="w-full py-3.5 bg-gray-900 text-white rounded-2xl text-base font-semibold active:scale-[0.97] transition-transform">
          🖨️ Imprimer / Sauvegarder PDF
        </button>
        <a href={`https://wa.me/${client?.whatsapp?.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(invoiceText)}`} target="_blank" rel="noreferrer"
          className="block w-full py-3.5 bg-emerald-600 text-white rounded-2xl text-base font-semibold text-center active:scale-[0.97] transition-transform">
          📱 Envoyer sur WhatsApp
        </a>
      </div>
    </div>
  );
}

// ============================================
// PAGE : TEMPLATES DE COMMANDES [PHASE 7]
// ============================================
function OrderTemplatesPage({ state, dispatch, setPage, setDetail, setToast }) {
  const templates = state.order_templates || [];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <KPICard icon="📋" label="Templates" value={templates.length} />
        <KPICard icon="🔄" label="Utilisations" value={templates.reduce((s, t) => s + (t.use_count || 0), 0)} />
      </div>

      {templates.length === 0 ? (
        <EmptyState icon="📋" message="Aucun template de commande" action="Créer un template" onAction={() => setPage("new-template")} />
      ) : (
        <div className="space-y-2">
          {templates.map((t) => {
            const client = state.clients.find((c) => c.id === t.client_id);
            const plat = PLATFORM_CONFIG[t.platform];
            const items = t.items_json || [];
            const subtotal = items.reduce((s, it) => s + (it.quantity || 0) * (it.unit_price_usd || 0), 0);
            return (
              <Card key={t.id} className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-gray-900">{t.name}</p>
                    <p className="text-xs text-gray-500">{client?.full_name} • {items.length} article(s)</p>
                    <div className="flex items-center gap-2 mt-1">
                      {plat && <Badge className={plat.color}>{plat.icon} {plat.label}</Badge>}
                      <span className="text-[10px] text-gray-400">Utilisé {t.use_count}× • {t.last_used_at}</span>
                    </div>
                  </div>
                  <p className="text-sm font-bold ml-3">{formatUSD(subtotal)}</p>
                </div>
                {/* Articles preview */}
                <div className="bg-gray-50 rounded-xl p-2.5 mb-2">
                  {items.slice(0, 3).map((it, i) => (
                    <p key={i} className="text-xs text-gray-600">• {it.product_name} ×{it.quantity} — {formatUSD(it.unit_price_usd)}</p>
                  ))}
                  {items.length > 3 && <p className="text-xs text-gray-400">+{items.length - 3} autre(s)</p>}
                </div>
                <button onClick={() => {
                  setPage("new-order");
                  // Pre-fill will happen through template selection in NewOrderPage
                  setToast({ message: `Template "${t.name}" — utilise le sélecteur dans Nouvelle commande`, type: "success" });
                }} className="w-full py-2.5 bg-gray-900 text-white rounded-xl text-sm font-semibold active:scale-95 transition-transform">
                  Utiliser ce template →
                </button>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ============================================
// PAGE : NOUVEAU TEMPLATE [PHASE 7]
// ============================================
function NewTemplatePage({ state, dispatch, setPage, setToast }) {
  const [form, setForm] = useState({ name: "", client_id: state.clients[0]?.id || "", platform: "amazon", notes: "" });
  const [items, setItems] = useState([{ product_name: "", quantity: 1, unit_price_usd: "", weight_kg: "" }]);

  const addItem = () => setItems([...items, { product_name: "", quantity: 1, unit_price_usd: "", weight_kg: "" }]);
  const updateItem = (i, field, val) => setItems(items.map((it, idx) => idx === i ? { ...it, [field]: val } : it));

  const handleSubmit = () => {
    if (!form.name || !form.client_id) { setToast({ message: "Nom et client requis", type: "error" }); return; }
    const validItems = items.filter((it) => it.product_name).map((it) => ({
      product_name: it.product_name,
      quantity: Number(it.quantity) || 1,
      unit_price_usd: Number(it.unit_price_usd) || 0,
      weight_kg: Number(it.weight_kg) || 0,
    }));
    if (validItems.length === 0) { setToast({ message: "Au moins 1 article requis", type: "error" }); return; }
    dispatch({
      type: "ADD_ORDER_TEMPLATE",
      payload: { ...form, items_json: validItems, last_used_at: null },
    });
    setToast({ message: `Template "${form.name}" créé!`, type: "success" });
    setPage("order-templates");
  };

  return (
    <div className="space-y-4">
      <Input label="Nom du template *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex: Commande mensuelle Marie" />
      <Select label="Client *" value={form.client_id} onChange={(e) => setForm({ ...form, client_id: e.target.value })}
        options={state.clients.map((c) => ({ value: c.id, label: `${c.full_name} (${c.client_type.toUpperCase()})` }))} />
      <Select label="Plateforme" value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value })}
        options={Object.entries(PLATFORM_CONFIG).map(([k, v]) => ({ value: k, label: `${v.icon} ${v.label}` }))} />

      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-bold text-gray-700">Articles du template</h3>
          <button onClick={addItem} className="text-xs font-semibold text-gray-900 bg-gray-100 px-3 py-1.5 rounded-full">+ Ajouter</button>
        </div>
        {items.map((item, i) => (
          <Card key={i} className="p-3 mb-2">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Produit</label>
              <select value={item.product_id || ""} onChange={(e) => {
                const prod = state.products.find((p) => p.id === e.target.value);
                if (prod) {
                  const n = [...items]; n[i] = { ...n[i], product_name: prod.name, unit_price_usd: String(prod.selling_price_usd), weight_kg: String(prod.weight_kg || ""), product_id: prod.id }; setItems(n);
                }
              }} className="w-full px-4 py-3 text-base rounded-xl border border-gray-200 bg-white appearance-none mb-2">
                <option value="">— Saisie libre —</option>
                {state.products.filter((p) => p.is_active).map((p) => (
                  <option key={p.id} value={p.id}>{CATEGORY_CONFIG[p.category]?.icon} {p.name} — {formatUSD(p.selling_price_usd)}</option>
                ))}
              </select>
            </div>
            <Input label="" value={item.product_name} onChange={(e) => updateItem(i, "product_name", e.target.value)} placeholder="Nom produit" />
            <div className="grid grid-cols-3 gap-2 mt-2">
              <Input label="Qté" type="number" value={item.quantity} onChange={(e) => updateItem(i, "quantity", e.target.value)} />
              <Input label="$ USD" type="number" inputMode="decimal" value={item.unit_price_usd} onChange={(e) => updateItem(i, "unit_price_usd", e.target.value)} />
              <Input label="kg" type="number" inputMode="decimal" value={item.weight_kg} onChange={(e) => updateItem(i, "weight_kg", e.target.value)} />
            </div>
          </Card>
        ))}
      </div>

      <Input label="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Notes par défaut..." />

      <button onClick={handleSubmit} className="w-full py-3.5 bg-gray-900 text-white rounded-2xl text-base font-semibold active:scale-[0.97] transition-transform">
        Créer le template
      </button>
    </div>
  );
}

// ============================================
// PAGE : PARAMÈTRES WHATSAPP [PHASE 7]
// ============================================
function WhatsAppSettingsPage({ state, dispatch, setToast }) {
  const statuses = Object.entries(STATUS_CONFIG).filter(([k]) => !["refunded"].includes(k));
  const [templates, setTemplates] = useState(
    statuses.map(([status, cfg]) => ({
      status,
      label: cfg.label,
      icon: cfg.icon,
      text: WHATSAPP_TEMPLATES[status] || "",
    }))
  );

  const variables = ["{nom}", "{ref}", "{total}", "{montant}", "{plateforme}", "{tracking}", "{produits}", "{zone}"];

  const updateTemplate = (status, text) => {
    setTemplates(templates.map((t) => (t.status === status ? { ...t, text } : t)));
  };

  const handleSave = () => {
    setToast({ message: "Templates WhatsApp sauvegardés!", type: "success" });
  };

  return (
    <div className="space-y-4">
      {/* Variables disponibles */}
      <Card className="p-3.5">
        <p className="text-xs font-bold text-gray-700 mb-2">Variables disponibles</p>
        <div className="flex gap-1.5 flex-wrap">
          {variables.map((v) => (
            <span key={v} className="text-[10px] font-mono bg-gray-100 text-gray-700 px-2 py-1 rounded-lg">{v}</span>
          ))}
        </div>
      </Card>

      {/* Templates par statut */}
      {templates.map((t) => (
        <Card key={t.status} className="p-4">
          <div className="flex items-center gap-2 mb-2">
            <span>{t.icon}</span>
            <span className="text-sm font-bold text-gray-900">{t.label}</span>
          </div>
          <textarea value={t.text} onChange={(e) => updateTemplate(t.status, e.target.value)}
            rows={3} className="w-full px-3 py-2.5 text-sm rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-900 bg-white resize-none" />
          {/* Preview */}
          <div className="mt-2 bg-emerald-50 rounded-xl p-3">
            <p className="text-[10px] text-gray-500 mb-1">Aperçu :</p>
            <p className="text-xs text-emerald-900 leading-relaxed">
              {t.text.replace("{nom}", "Marie").replace("{ref}", "GS-20260325-001").replace("{total}", "10 000 G").replace("{montant}", "5 000 G").replace("{plateforme}", "Amazon").replace("{tracking}", "1Z999AA1").replace("{zone}", "PAP")}
            </p>
          </div>
        </Card>
      ))}

      <button onClick={handleSave} className="w-full py-3.5 bg-gray-900 text-white rounded-2xl text-base font-semibold active:scale-[0.97] transition-transform">
        Sauvegarder les templates
      </button>
    </div>
  );
}

// ============================================
// PAGE : RETOURS & REMBOURSEMENTS [PHASE 8]
// ============================================
function ReturnsPage({ state, dispatch, setPage, setToast }) {
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({ order_id: "", reason: "broken", description: "", action: "replacement", refund_amount_htg: "", restock: false });

  const returns = (state.returns || []).sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""));
  const pendingReturns = returns.filter((r) => r.status === "pending").length;
  const totalRefunded = returns.filter((r) => r.status !== "pending").reduce((s, r) => s + (r.refund_amount_htg || 0), 0);

  const reasonLabels = { broken: "Produit cassé", wrong_size: "Mauvaise taille", wrong_product: "Mauvais produit", unsatisfied: "Insatisfaction", other: "Autre" };
  const actionLabels = { replacement: "Remplacement", full_refund: "Remb. total", partial_refund: "Remb. partiel", credit: "Crédit client" };

  const handleSubmit = () => {
    if (!form.order_id) { setToast({ message: "Commande requise", type: "error" }); return; }
    const newReturn = {
      id: "rt" + Date.now(), order_id: form.order_id, reason: form.reason, description: form.description,
      action: form.action, refund_amount_htg: Number(form.refund_amount_htg) || 0, restock: form.restock,
      status: "pending", created_at: new Date().toISOString().split("T")[0], resolved_at: null,
    };
    dispatch({ type: "ADD_RETURN", payload: newReturn });
    setToast({ message: "Retour enregistré!", type: "success" });
    setShowNew(false);
    setForm({ order_id: "", reason: "broken", description: "", action: "replacement", refund_amount_htg: "", restock: false });
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        <KPICard icon="↩️" label="Total retours" value={returns.length} />
        <KPICard icon="⏳" label="En cours" value={pendingReturns} accent={pendingReturns > 0 ? "text-amber-600" : "text-gray-900"} />
        <KPICard icon="💸" label="Remboursé" value={formatHTG(totalRefunded)} accent="text-red-600" />
      </div>

      {returns.length === 0 ? (
        <EmptyState icon="✅" message="Aucun retour enregistré" action="Déclarer un retour" onAction={() => setShowNew(true)} />
      ) : (
        <div className="space-y-2">
          {returns.map((r) => {
            const order = state.orders.find((o) => o.id === r.order_id);
            const client = state.clients.find((c) => c.id === order?.client_id);
            return (
              <Card key={r.id} className="p-4">
                <div className="flex items-start justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold">{order?.order_ref || "—"}</span>
                      <Badge className={r.status === "pending" ? "bg-amber-100 text-amber-700" : r.status === "resolved" ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-600"}>
                        {r.status === "pending" ? "En cours" : r.status === "resolved" ? "Résolu" : "Fermé"}
                      </Badge>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">{client?.full_name} • {reasonLabels[r.reason]}</p>
                    <p className="text-[10px] text-gray-400 mt-0.5">{actionLabels[r.action]} • {r.created_at}</p>
                    {r.description && <p className="text-xs text-gray-500 mt-1 italic">"{r.description}"</p>}
                  </div>
                  {r.refund_amount_htg > 0 && (
                    <p className="text-sm font-bold text-red-600 ml-3">-{formatHTG(r.refund_amount_htg)}</p>
                  )}
                </div>
                {r.status === "pending" && (
                  <button onClick={() => {
                    dispatch({ type: "RESOLVE_RETURN", payload: r.id });
                    setToast({ message: "Retour résolu!", type: "success" });
                  }} className="w-full mt-2 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 rounded-xl active:scale-95 transition-transform">
                    ✅ Marquer comme résolu
                  </button>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <BottomSheet open={showNew} title="Déclarer un retour" onClose={() => setShowNew(false)}>
        <div className="space-y-4">
          <Select label="Commande *" value={form.order_id} onChange={(e) => setForm({ ...form, order_id: e.target.value })}
            options={[{ value: "", label: "Sélectionner..." }, ...state.orders.filter((o) => ["delivered_ht", "arrived_rd"].includes(o.status)).map((o) => {
              const cl = state.clients.find((c) => c.id === o.client_id);
              return { value: o.id, label: `${o.order_ref} — ${cl?.full_name}` };
            })]} />
          <Select label="Raison" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })}
            options={Object.entries(reasonLabels).map(([k, v]) => ({ value: k, label: v }))} />
          <Input label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Détails du problème..." />
          <Select label="Action" value={form.action} onChange={(e) => setForm({ ...form, action: e.target.value })}
            options={Object.entries(actionLabels).map(([k, v]) => ({ value: k, label: v }))} />
          {["partial_refund", "full_refund"].includes(form.action) && (
            <Input label="Montant remboursé (HTG)" type="number" inputMode="numeric" value={form.refund_amount_htg} onChange={(e) => setForm({ ...form, refund_amount_htg: e.target.value })} placeholder="0" />
          )}
          <div className="flex items-center gap-3">
            <button onClick={() => setForm({ ...form, restock: !form.restock })} className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center ${form.restock ? "bg-gray-900 border-gray-900 text-white" : "border-gray-300"}`}>
              {form.restock && "✓"}
            </button>
            <span className="text-sm text-gray-700">Remettre en stock</span>
          </div>
          <button onClick={handleSubmit} className="w-full py-3.5 bg-gray-900 text-white rounded-2xl text-base font-semibold active:scale-[0.97] transition-transform">Enregistrer</button>
        </div>
      </BottomSheet>
    </div>
  );
}

// ============================================
// PAGE : EXPORT CSV [PHASE 8]
// ============================================
function ExportPage({ state, setToast }) {
  const exportCSV = (type) => {
    let csv = "";
    let filename = "";

    if (type === "orders") {
      csv = "Référence,Client,Plateforme,Statut,Articles,Total USD,Total HTG,Date\n";
      state.orders.forEach((o) => {
        const client = state.clients.find((c) => c.id === o.client_id);
        csv += `${o.order_ref},"${client?.full_name || ""}",${o.platform},${o.status},${o.items?.length || 0},${o.costs?.total_usd || 0},${o.costs?.total_htg || 0},${o.created_at}\n`;
      });
      filename = "gudshop_commandes.csv";
    } else if (type === "clients") {
      csv = "Nom,WhatsApp,Ville,Pays,Type,Zone,Commission %,Commandes\n";
      state.clients.forEach((c) => {
        const zone = state.zones.find((z) => z.id === c.delivery_zone_id);
        const orderCount = state.orders.filter((o) => o.client_id === c.id).length;
        csv += `"${c.full_name}",${c.whatsapp},"${c.city || ""}",${c.country},${c.client_type},${zone?.name || ""},${c.commission_override || ""},${orderCount}\n`;
      });
      filename = "gudshop_clients.csv";
    } else if (type === "payments") {
      csv = "Commande,Client,Montant HTG,Méthode,Référence,Date\n";
      state.payments.forEach((p) => {
        const order = state.orders.find((o) => o.id === p.order_id);
        const client = state.clients.find((c) => c.id === p.client_id);
        csv += `${order?.order_ref || ""},"${client?.full_name || ""}",${p.amount_htg},${p.method},${p.reference || ""},${p.received_at}\n`;
      });
      filename = "gudshop_paiements.csv";
    } else if (type === "products") {
      csv = "Nom,Catégorie,Prix Achat USD,Prix Vente USD,Marge %,Stock,Poids kg,Fournisseur\n";
      state.products.filter((p) => p.is_active).forEach((p) => {
        const supplier = state.suppliers.find((s) => s.id === p.supplier_id);
        const margin = p.selling_price_usd && p.purchase_price_usd ? ((p.selling_price_usd - p.purchase_price_usd) / p.selling_price_usd * 100).toFixed(1) : "";
        csv += `"${p.name}",${p.category},${p.purchase_price_usd || 0},${p.selling_price_usd},${margin},${p.stock_quantity},${p.weight_kg || 0},"${supplier?.name || ""}"\n`;
      });
      filename = "gudshop_produits.csv";
    } else if (type === "stock") {
      csv = "Produit,Type,Quantité,Poids kg,Raison,Date\n";
      state.stock_movements.forEach((m) => {
        const product = state.products.find((p) => p.id === m.product_id);
        csv += `"${product?.name || ""}",${m.movement_type},${m.quantity},${m.weight_kg || 0},"${m.reason || ""}",${m.created_at}\n`;
      });
      filename = "gudshop_mouvements_stock.csv";
    }

    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    setToast({ message: `${filename} exporté!`, type: "success" });
  };

  const exports = [
    { type: "orders", icon: "📋", label: "Commandes", count: state.orders.length, desc: "Réf, client, statut, montants, dates" },
    { type: "clients", icon: "👥", label: "Clients", count: state.clients.length, desc: "Nom, WhatsApp, ville, type, zone" },
    { type: "payments", icon: "💳", label: "Paiements", count: state.payments.length, desc: "Montant, méthode, référence, date" },
    { type: "products", icon: "📦", label: "Produits", count: state.products.filter((p) => p.is_active).length, desc: "Prix, marge, stock, fournisseur" },
    { type: "stock", icon: "📊", label: "Mouvements stock", count: state.stock_movements.length, desc: "Entrées, sorties, ajustements" },
  ];

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-500">Exporter les données en CSV pour analyse dans Excel, Google Sheets, ou autre outil.</p>
      <div className="space-y-2">
        {exports.map((e) => (
          <Card key={e.type} onClick={() => exportCSV(e.type)} className="p-4">
            <div className="flex items-center gap-3">
              <span className="text-2xl">{e.icon}</span>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold text-gray-900">{e.label}</p>
                  <Badge className="bg-gray-100 text-gray-600">{e.count}</Badge>
                </div>
                <p className="text-xs text-gray-500">{e.desc}</p>
              </div>
              <span className="text-gray-400 text-sm">📥</span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

// ============================================
// PAGE : GESTION ÉQUIPE [PERMISSIONS]
// ============================================
function TeamPage({ state, dispatch, setPage, setToast, onLogout }) {
  const [showNew, setShowNew] = useState(false);
  const [showSwitch, setShowSwitch] = useState(false);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteCode, setInviteCode] = useState("");
  const [inviteRole, setInviteRole] = useState("operations");
  const [form, setForm] = useState({ full_name: "", role: "operations", phone: "" });
  const [editId, setEditId] = useState(null);

  const isAdmin = state.currentUser.role === "admin";

  // Générer un code d'invitation unique
  const generateInviteCode = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "GS-";
    for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
    return code;
  };

  const handleCreateInvite = () => {
    const code = generateInviteCode();
    setInviteCode(code);
    setShowInvite(true);
    // En production, sauvegarder l'invitation dans Supabase
    // await supabase.from('invitations').insert({ code, role: inviteRole, created_by: currentUser.id })
  };

  const copyInviteCode = () => {
    navigator.clipboard?.writeText(inviteCode).then(() => {
      setToast({ message: "Code copié!", type: "success" });
    }).catch(() => {
      setToast({ message: `Code: ${inviteCode}`, type: "success" });
    });
  };

  const shareInviteWhatsApp = () => {
    const msg = `Tu es invité(e) à rejoindre GudShop Manager en tant que ${ROLE_CONFIG[inviteRole]?.label}.\n\nCode d'invitation: ${inviteCode}\n\nOuvre l'app et utilise ce code pour t'inscrire.`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
  };

  const handleSubmit = () => {
    if (!form.full_name) { setToast({ message: "Nom requis", type: "error" }); return; }
    if (editId) {
      dispatch({ type: "UPDATE_TEAM_MEMBER", payload: { id: editId, ...form } });
      setToast({ message: `${form.full_name} mis à jour!`, type: "success" });
    } else {
      dispatch({ type: "ADD_TEAM_MEMBER", payload: form });
      setToast({ message: `${form.full_name} ajouté à l'équipe!`, type: "success" });
    }
    setShowNew(false);
    setEditId(null);
    setForm({ full_name: "", role: "operations", phone: "" });
  };

  const startEdit = (member) => {
    setForm({ full_name: member.full_name, role: member.role, phone: member.phone || "" });
    setEditId(member.id);
    setShowNew(true);
  };

  return (
    <div className="space-y-5">
      {/* Utilisateur actuel */}
      <Card className="p-4 bg-gray-900 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center text-xl">
              {ROLE_CONFIG[state.currentUser.role]?.icon}
            </div>
            <div>
              <p className="text-base font-bold">{state.currentUser.full_name}</p>
              <p className="text-sm text-white/70">{ROLE_CONFIG[state.currentUser.role]?.label}</p>
            </div>
          </div>
          <button onClick={() => setShowSwitch(true)} className="px-3 py-1.5 bg-white/20 text-white text-xs font-semibold rounded-full active:scale-95 transition-transform">
            Changer ↔
          </button>
        </div>
      </Card>

      {/* Matrice des permissions */}
      <Card className="p-4">
        <h3 className="text-sm font-bold text-gray-700 mb-3">Matrice des permissions</h3>
        <div className="overflow-x-auto -mx-2">
          <table className="w-full text-[10px]">
            <thead>
              <tr>
                <th className="text-left py-1 px-1 text-gray-500 font-semibold">Module</th>
                {Object.entries(ROLE_CONFIG).map(([role, cfg]) => (
                  <th key={role} className="text-center py-1 px-1 font-semibold">{cfg.icon}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                { label: "Dashboard", pages: ["dashboard"] },
                { label: "Commandes CRUD", pages: ["orders", "new-order"] },
                { label: "Clients CRUD", pages: ["clients", "new-client"] },
                { label: "Paiements", pages: ["payments"] },
                { label: "Catalogue", pages: ["catalogue", "new-product"] },
                { label: "Fournisseurs", pages: ["suppliers"] },
                { label: "Groupage", pages: ["groupage"] },
                { label: "Stock", pages: ["stock"] },
                { label: "Veille", pages: ["veille"] },
                { label: "Comptabilité", pages: ["accounting"] },
                { label: "Calculateur", pages: ["calculator"] },
                { label: "Factures", pages: ["invoice"] },
                { label: "WhatsApp", pages: ["whatsapp-settings"] },
                { label: "Retours", pages: ["returns"] },
                { label: "Export", pages: ["export"] },
                { label: "Taux change", pages: ["exchange-history"] },
                { label: "Templates", pages: ["order-templates"] },
                { label: "Équipe", pages: ["team"] },
              ].map((mod) => (
                <tr key={mod.label} className="border-t border-gray-50">
                  <td className="py-1.5 px-1 text-gray-700 font-medium">{mod.label}</td>
                  {Object.keys(ROLE_CONFIG).map((role) => {
                    const hasAccess = mod.pages.some((p) => PERMISSIONS[role]?.includes(p));
                    return (
                      <td key={role} className="text-center py-1.5">
                        <span className={hasAccess ? "text-emerald-600" : "text-gray-300"}>{hasAccess ? "✓" : "—"}</span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Liste des membres */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-bold text-gray-700">Équipe ({state.team.length})</h3>
          {isAdmin && (
            <div className="flex gap-2">
              <button onClick={() => { setInviteCode(""); setShowInvite(true); }}
                className="text-xs font-semibold bg-emerald-600 text-white px-3 py-2 rounded-full active:scale-95 transition-transform">
                🔗 Inviter
              </button>
              <button onClick={() => { setEditId(null); setForm({ full_name: "", role: "operations", phone: "" }); setShowNew(true); }}
                className="text-xs font-semibold bg-gray-900 text-white px-3 py-2 rounded-full active:scale-95 transition-transform">
                + Membre
              </button>
            </div>
          )}
        </div>
        <div className="space-y-2">
          {state.team.map((m) => {
            const rc = ROLE_CONFIG[m.role];
            const isCurrent = m.id === state.currentUser.id;
            const permCount = PERMISSIONS[m.role]?.length || 0;
            return (
              <Card key={m.id} className={`p-4 ${!m.is_active ? "opacity-50" : ""} ${isCurrent ? "ring-2 ring-gray-900" : ""}`}>
                <div className="flex items-center gap-3">
                  <div className={`w-11 h-11 rounded-full flex items-center justify-center text-lg ${rc?.color || "bg-gray-100"}`}>
                    {rc?.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-gray-900">{m.full_name}</p>
                      {isCurrent && <Badge className="bg-gray-900 text-white">Vous</Badge>}
                      {!m.is_active && <Badge className="bg-red-100 text-red-600">Inactif</Badge>}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <Badge className={rc?.color}>{rc?.label}</Badge>
                      <span className="text-[10px] text-gray-400">{permCount} permissions</span>
                    </div>
                    {m.phone && <p className="text-[10px] text-gray-400 mt-0.5">{m.phone}</p>}
                  </div>
                  {isAdmin && !isCurrent && (
                    <div className="flex gap-1 shrink-0">
                      <button onClick={() => startEdit(m)} className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center text-xs active:scale-90 transition-transform">✏️</button>
                      <button onClick={() => { dispatch({ type: "TOGGLE_TEAM_MEMBER", payload: m.id }); setToast({ message: m.is_active ? "Membre désactivé" : "Membre réactivé", type: "success" }); }}
                        className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs active:scale-90 transition-transform ${m.is_active ? "bg-red-50" : "bg-emerald-50"}`}>
                        {m.is_active ? "🚫" : "✅"}
                      </button>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Rôles expliqués */}
      <Card className="p-4">
        <h3 className="text-sm font-bold text-gray-700 mb-3">Rôles disponibles</h3>
        {Object.entries(ROLE_CONFIG).map(([role, cfg]) => (
          <div key={role} className="flex items-start gap-3 py-2 border-b border-gray-50 last:border-0">
            <span className="text-lg">{cfg.icon}</span>
            <div>
              <p className="text-sm font-bold text-gray-900">{cfg.label}</p>
              <p className="text-xs text-gray-500">{cfg.desc}</p>
            </div>
          </div>
        ))}
      </Card>

      {/* Bottom Sheet — Ajouter/Modifier membre */}
      <BottomSheet open={showNew} title={editId ? "Modifier le membre" : "Ajouter un membre"} onClose={() => { setShowNew(false); setEditId(null); }}>
        <div className="space-y-4">
          <Input label="Nom complet *" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} placeholder="Ex: Stéphanie" />
          <Input label="Téléphone" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+509..." />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Rôle / Permissions</label>
            <div className="space-y-2">
              {Object.entries(ROLE_CONFIG).map(([role, cfg]) => (
                <button key={role} onClick={() => setForm({ ...form, role })}
                  className={`w-full p-3.5 rounded-xl text-left flex items-center gap-3 border-2 transition-colors active:scale-[0.98] ${form.role === role ? "border-gray-900 bg-gray-50" : "border-gray-200"}`}>
                  <span className="text-xl">{cfg.icon}</span>
                  <div className="flex-1">
                    <p className="text-sm font-bold">{cfg.label}</p>
                    <p className="text-xs text-gray-500">{cfg.desc}</p>
                  </div>
                  {form.role === role && <span className="text-gray-900 font-bold">✓</span>}
                </button>
              ))}
            </div>
          </div>
          <button onClick={handleSubmit} className="w-full py-3.5 bg-gray-900 text-white rounded-2xl text-base font-semibold active:scale-[0.97] transition-transform">
            {editId ? "Mettre à jour" : "Ajouter à l'équipe"}
          </button>
        </div>
      </BottomSheet>

      {/* Bottom Sheet — Changer d'utilisateur (démo) */}
      <BottomSheet open={showSwitch} title="Changer d'utilisateur" onClose={() => setShowSwitch(false)}>
        <div className="space-y-2">
          <p className="text-xs text-gray-500 mb-3">Testez les différentes permissions en changeant de profil :</p>
          {state.team.filter((m) => m.is_active).map((m) => {
            const rc = ROLE_CONFIG[m.role];
            const isCurrent = m.id === state.currentUser.id;
            return (
              <button key={m.id} onClick={() => { dispatch({ type: "SWITCH_USER", payload: m.id }); setShowSwitch(false); setToast({ message: `Connecté en tant que ${m.full_name} (${rc?.label})`, type: "success" }); }}
                className={`w-full p-4 rounded-xl text-left flex items-center gap-3 active:scale-[0.98] transition-transform ${isCurrent ? "bg-gray-900 text-white" : "bg-gray-50"}`}>
                <span className="text-xl">{rc?.icon}</span>
                <div className="flex-1">
                  <p className={`text-sm font-bold ${isCurrent ? "text-white" : "text-gray-900"}`}>{m.full_name}</p>
                  <p className={`text-xs ${isCurrent ? "text-white/70" : "text-gray-500"}`}>{rc?.label} • {PERMISSIONS[m.role]?.length} permissions</p>
                </div>
                {isCurrent && <Badge className="bg-white/20 text-white">Actif</Badge>}
              </button>
            );
          })}
        </div>
      </BottomSheet>

      {/* Bottom Sheet — Invitation */}
      <BottomSheet open={showInvite} title="Inviter un collaborateur" onClose={() => setShowInvite(false)}>
        <div className="space-y-4">
          {!inviteCode ? (
            <>
              <p className="text-sm text-gray-500">Choisis le rôle à attribuer au nouveau collaborateur :</p>
              <div className="space-y-2">
                {Object.entries(ROLE_CONFIG).filter(([k]) => k !== "admin").map(([role, cfg]) => (
                  <button key={role} onClick={() => setInviteRole(role)}
                    className={`w-full p-3.5 rounded-xl text-left flex items-center gap-3 border-2 transition-colors ${inviteRole === role ? "border-gray-900 bg-gray-50" : "border-gray-200"}`}>
                    <span className="text-xl">{cfg.icon}</span>
                    <div className="flex-1">
                      <p className="text-sm font-bold">{cfg.label}</p>
                      <p className="text-xs text-gray-500">{cfg.desc}</p>
                    </div>
                    {inviteRole === role && <span className="font-bold">✓</span>}
                  </button>
                ))}
              </div>
              <button onClick={handleCreateInvite} className="w-full py-3.5 bg-gray-900 text-white rounded-2xl text-base font-semibold active:scale-[0.97] transition-transform">
                Générer le code d'invitation
              </button>
            </>
          ) : (
            <>
              <div className="text-center py-4">
                <p className="text-xs text-gray-500 mb-2">Code d'invitation ({ROLE_CONFIG[inviteRole]?.label})</p>
                <div className="bg-gray-100 rounded-2xl py-4 px-6 inline-block">
                  <p className="text-3xl font-black tracking-[0.2em] font-mono text-gray-900">{inviteCode}</p>
                </div>
                <p className="text-xs text-gray-400 mt-3">Ce code ne peut être utilisé qu'une seule fois</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={copyInviteCode} className="py-3 bg-gray-100 text-gray-900 rounded-xl text-sm font-semibold active:scale-95 transition-transform">
                  📋 Copier
                </button>
                <button onClick={shareInviteWhatsApp} className="py-3 bg-emerald-600 text-white rounded-xl text-sm font-semibold active:scale-95 transition-transform">
                  📱 WhatsApp
                </button>
              </div>
              <button onClick={() => { setInviteCode(""); setShowInvite(false); }} className="w-full py-2 text-sm text-gray-500">Fermer</button>
            </>
          )}
        </div>
      </BottomSheet>

      {/* Déconnexion */}
      <button onClick={onLogout} className="w-full py-3.5 bg-red-50 text-red-600 rounded-2xl text-base font-semibold active:scale-[0.97] transition-transform mt-2">
        Se déconnecter
      </button>
    </div>
  );
}

// ============================================
// ÉCRANS D'AUTHENTIFICATION
// ============================================

function LoginScreen({ onLogin, onGoSignup, onDemoMode }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async () => {
    if (!email || !password) { setError("Email et mot de passe requis"); return; }
    setLoading(true);
    setError("");
    // En mode production, utiliser Supabase Auth
    // En mode démo, simuler la connexion
    if (APP_MODE === "demo") {
      setTimeout(() => {
        onLogin({ id: "u1", email, full_name: email.split("@")[0], role: "admin" });
        setLoading(false);
      }, 800);
    } else {
      try {
        const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "apikey": SUPABASE_ANON_KEY },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json();
        if (data.error) { setError(data.error_description || data.error.message || "Erreur de connexion"); setLoading(false); return; }
        const token = data.access_token;
        // Récupérer le profil
        const profileRes = await fetch(`${SUPABASE_URL}/rest/v1/profiles?id=eq.${data.user.id}&select=*`, {
          headers: { "apikey": SUPABASE_ANON_KEY, "Authorization": `Bearer ${token}` },
        });
        const profiles = await profileRes.json();
        const profile = profiles[0];
        if (!profile) { setError("Profil non trouvé. Contactez l'administrateur."); setLoading(false); return; }
        if (!profile.is_active) { setError("Votre compte a été désactivé. Contactez l'administrateur."); setLoading(false); return; }
        onLogin({ ...profile, email: data.user.email, token, user_id: data.user.id });
      } catch (e) {
        setError("Erreur de connexion au serveur");
      }
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4" style={{ fontFamily: "'SF Pro Display', -apple-system, BlinkMacSystemFont, sans-serif" }}>
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gray-900 rounded-2xl mx-auto flex items-center justify-center text-2xl text-white font-black mb-4">G</div>
          <h1 className="text-2xl font-black text-gray-900">GudShop Manager</h1>
          <p className="text-sm text-gray-500 mt-1">Proxy buying RD → Haïti</p>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 text-red-700 text-sm rounded-xl font-medium">{error}</div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="votre@email.com"
              className="w-full px-4 py-3 text-base rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-900 bg-white" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Mot de passe</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••"
              className="w-full px-4 py-3 text-base rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-900 bg-white" />
          </div>
          <button onClick={handleLogin} disabled={loading}
            className="w-full py-3.5 bg-gray-900 text-white rounded-2xl text-base font-semibold active:scale-[0.97] transition-transform disabled:opacity-50">
            {loading ? "Connexion..." : "Se connecter"}
          </button>
        </div>

        <div className="text-center mt-4 space-y-3">
          <button onClick={onGoSignup} className="text-sm font-semibold text-gray-600">
            Pas encore de compte ? <span className="text-gray-900 underline">S'inscrire</span>
          </button>
          <div className="flex items-center gap-2">
            <div className="flex-1 h-px bg-gray-200" />
            <span className="text-[10px] text-gray-400">OU</span>
            <div className="flex-1 h-px bg-gray-200" />
          </div>
          <button onClick={onDemoMode} className="text-sm font-semibold text-gray-500 active:scale-95 transition-transform">
            Essayer en mode démo →
          </button>
        </div>
      </div>
    </div>
  );
}

function SignupScreen({ onSignup, onGoLogin }) {
  const [form, setForm] = useState({ full_name: "", email: "", password: "", confirm: "", invite_code: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [step, setStep] = useState(1); // 1 = infos, 2 = code invitation

  const handleSignup = async () => {
    if (!form.full_name || !form.email || !form.password) { setError("Tous les champs sont requis"); return; }
    if (form.password.length < 6) { setError("Mot de passe: 6 caractères minimum"); return; }
    if (form.password !== form.confirm) { setError("Les mots de passe ne correspondent pas"); return; }
    setLoading(true);
    setError("");

    if (APP_MODE === "demo") {
      setTimeout(() => {
        // En démo, le premier utilisateur est toujours admin
        onSignup({
          id: "u" + Date.now(),
          full_name: form.full_name,
          email: form.email,
          role: "admin", // Premier = admin
          is_first_user: true,
        });
        setLoading(false);
      }, 800);
    } else {
      try {
        // Vérifier s'il y a déjà des utilisateurs (premier = admin)
        const countRes = await fetch(`${SUPABASE_URL}/rest/v1/profiles?select=id&limit=1`, {
          headers: { "apikey": SUPABASE_ANON_KEY },
        });
        const existing = await countRes.json();
        const isFirstUser = !existing || existing.length === 0;

        // Si pas premier utilisateur, un code d'invitation est requis
        if (!isFirstUser && !form.invite_code) {
          setStep(2);
          setLoading(false);
          return;
        }

        // Vérifier le code d'invitation si nécessaire
        let assignedRole = "operations"; // rôle par défaut
        if (!isFirstUser && form.invite_code) {
          const inviteRes = await fetch(`${SUPABASE_URL}/rest/v1/invitations?code=eq.${form.invite_code}&is_used=eq.false&select=*`, {
            headers: { "apikey": SUPABASE_ANON_KEY },
          });
          const invites = await inviteRes.json();
          if (!invites || invites.length === 0) {
            setError("Code d'invitation invalide ou déjà utilisé");
            setLoading(false);
            return;
          }
          assignedRole = invites[0].role;
        }

        // Créer le compte Supabase Auth
        const signupRes = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "apikey": SUPABASE_ANON_KEY },
          body: JSON.stringify({
            email: form.email,
            password: form.password,
            data: { full_name: form.full_name, role: isFirstUser ? "admin" : assignedRole },
          }),
        });
        const signupData = await signupRes.json();
        if (signupData.error) { setError(signupData.error.message || "Erreur d'inscription"); setLoading(false); return; }

        // Si invitation, la marquer comme utilisée
        if (!isFirstUser && form.invite_code) {
          await fetch(`${SUPABASE_URL}/rest/v1/invitations?code=eq.${form.invite_code}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json", "apikey": SUPABASE_ANON_KEY, "Prefer": "return=minimal" },
            body: JSON.stringify({ is_used: true, used_by: signupData.user?.id }),
          });
        }

        onSignup({
          id: signupData.user?.id,
          full_name: form.full_name,
          email: form.email,
          role: isFirstUser ? "admin" : assignedRole,
          is_first_user: isFirstUser,
        });
      } catch (e) {
        setError("Erreur de connexion au serveur");
      }
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4" style={{ fontFamily: "'SF Pro Display', -apple-system, BlinkMacSystemFont, sans-serif" }}>
      <div className="w-full max-w-sm">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-gray-900 rounded-2xl mx-auto flex items-center justify-center text-2xl text-white font-black mb-4">G</div>
          <h1 className="text-2xl font-black text-gray-900">Créer un compte</h1>
          <p className="text-sm text-gray-500 mt-1">
            {step === 1 ? "Le premier inscrit devient Administrateur" : "Entrez le code d'invitation reçu de l'admin"}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 text-red-700 text-sm rounded-xl font-medium">{error}</div>
          )}

          {step === 1 && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Nom complet</label>
                <input type="text" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} placeholder="Ex: Hesemy"
                  className="w-full px-4 py-3 text-base rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-900 bg-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
                <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="votre@email.com"
                  className="w-full px-4 py-3 text-base rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-900 bg-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Mot de passe (6 car. min.)</label>
                <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="••••••••"
                  className="w-full px-4 py-3 text-base rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-900 bg-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Confirmer le mot de passe</label>
                <input type="password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} placeholder="••••••••"
                  className="w-full px-4 py-3 text-base rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-900 bg-white" />
              </div>
            </>
          )}

          {step === 2 && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Code d'invitation</label>
              <input type="text" value={form.invite_code} onChange={(e) => setForm({ ...form, invite_code: e.target.value.toUpperCase() })} placeholder="EX: GUDSHOP-XXXX"
                className="w-full px-4 py-3 text-base rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-900 bg-white text-center tracking-widest font-mono" />
              <p className="text-xs text-gray-400 mt-2 text-center">Demandez ce code à l'administrateur de l'équipe</p>
            </div>
          )}

          <button onClick={handleSignup} disabled={loading}
            className="w-full py-3.5 bg-gray-900 text-white rounded-2xl text-base font-semibold active:scale-[0.97] transition-transform disabled:opacity-50">
            {loading ? "Inscription..." : step === 2 ? "Valider et rejoindre" : "S'inscrire"}
          </button>

          {step === 2 && (
            <button onClick={() => setStep(1)} className="w-full py-2 text-sm text-gray-500 font-semibold">← Retour</button>
          )}
        </div>

        <div className="text-center mt-4">
          <button onClick={onGoLogin} className="text-sm font-semibold text-gray-600">
            Déjà un compte ? <span className="text-gray-900 underline">Se connecter</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function WelcomeAdminScreen({ user, onContinue }) {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4" style={{ fontFamily: "'SF Pro Display', -apple-system, BlinkMacSystemFont, sans-serif" }}>
      <div className="w-full max-w-sm text-center">
        <div className="text-5xl mb-4">👑</div>
        <h1 className="text-2xl font-black text-gray-900">Bienvenue, {user.full_name} !</h1>
        <p className="text-sm text-gray-500 mt-2 mb-6">
          Tu es le premier utilisateur — tu as automatiquement le rôle <strong>Administrateur</strong>. Tu as accès complet au système.
        </p>

        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 text-left space-y-3 mb-6">
          <h3 className="text-sm font-bold text-gray-700">Ce que tu peux faire :</h3>
          <div className="flex items-start gap-2"><span>✅</span><span className="text-sm text-gray-600">Gérer toutes les commandes, clients, produits</span></div>
          <div className="flex items-start gap-2"><span>✅</span><span className="text-sm text-gray-600">Configurer les paramètres (commission, douane, taux)</span></div>
          <div className="flex items-start gap-2"><span>✅</span><span className="text-sm text-gray-600">Inviter des collaborateurs et leur assigner un rôle</span></div>
          <div className="flex items-start gap-2"><span>✅</span><span className="text-sm text-gray-600">Voir la comptabilité, exporter les données</span></div>
        </div>

        <div className="bg-blue-50 rounded-2xl p-4 mb-6 text-left">
          <p className="text-sm text-blue-800 font-medium">Pour inviter un collaborateur :</p>
          <p className="text-xs text-blue-600 mt-1">Va dans Plus → Gestion équipe → + Membre. Un code d'invitation sera généré que tu partageras.</p>
        </div>

        <button onClick={onContinue} className="w-full py-3.5 bg-gray-900 text-white rounded-2xl text-base font-semibold active:scale-[0.97] transition-transform">
          Commencer à utiliser GudShop →
        </button>
      </div>
    </div>
  );
}

// ============================================
// APP PRINCIPALE
// ============================================
export default function GudShopManager() {
  const [authState, setAuthState] = useState("loading"); // loading, login, signup, welcome, app
  const [authUser, setAuthUser] = useState(null);
  const [state, dispatch] = useReducer(appReducer, initialState);
  const [page, setPage] = useState("dashboard");
  const [detail, setDetail] = useState(null);
  const [toast, setToast] = useState(null);

  // Vérifier si un utilisateur est déjà connecté (session locale)
  useEffect(() => {
    const saved = localStorage.getItem("gudshop_session");
    if (saved) {
      try {
        const session = JSON.parse(saved);
        setAuthUser(session);
        dispatch({ type: "SWITCH_USER", payload: session.id });
        setAuthState("app");
      } catch {
        setAuthState("login");
      }
    } else {
      setAuthState("login");
    }
  }, []);

  const handleLogin = (user) => {
    setAuthUser(user);
    localStorage.setItem("gudshop_session", JSON.stringify(user));
    // Mettre à jour le currentUser dans le state
    const existingMember = state.team.find((m) => m.id === user.id);
    if (existingMember) {
      dispatch({ type: "SWITCH_USER", payload: user.id });
    }
    setAuthState("app");
  };

  const handleSignup = (user) => {
    setAuthUser(user);
    localStorage.setItem("gudshop_session", JSON.stringify(user));
    // Ajouter le nouveau membre à l'équipe
    if (!state.team.find((m) => m.id === user.id)) {
      dispatch({ type: "ADD_TEAM_MEMBER", payload: { id: user.id, full_name: user.full_name, role: user.role, phone: "", is_active: true } });
    }
    dispatch({ type: "SWITCH_USER", payload: user.id });
    if (user.is_first_user) {
      setAuthState("welcome");
    } else {
      setAuthState("app");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("gudshop_session");
    setAuthUser(null);
    setAuthState("login");
    setPage("dashboard");
  };

  const handleDemoMode = () => {
    const demoUser = { id: "u1", full_name: "Mode Démo", email: "demo@gudshop.com", role: "admin" };
    setAuthUser(demoUser);
    setAuthState("app");
  };

  // --- Écrans d'auth ---
  if (authState === "loading") {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center" style={{ fontFamily: "'SF Pro Display', -apple-system, BlinkMacSystemFont, sans-serif" }}>
        <div className="text-center">
          <div className="w-16 h-16 bg-gray-900 rounded-2xl mx-auto flex items-center justify-center text-2xl text-white font-black mb-4 animate-pulse">G</div>
          <p className="text-sm text-gray-500">Chargement...</p>
        </div>
      </div>
    );
  }

  if (authState === "login") {
    return <LoginScreen onLogin={handleLogin} onGoSignup={() => setAuthState("signup")} onDemoMode={handleDemoMode} />;
  }

  if (authState === "signup") {
    return <SignupScreen onSignup={handleSignup} onGoLogin={() => setAuthState("login")} />;
  }

  if (authState === "welcome") {
    return <WelcomeAdminScreen user={authUser} onContinue={() => setAuthState("app")} />;
  }

  const tabs = [
    { id: "dashboard", label: "Accueil", icon: "🏠", iconActive: "🏠" },
    { id: "orders", label: "Commandes", icon: "📋", iconActive: "📋" },
    { id: "clients", label: "Clients", icon: "👥", iconActive: "👥" },
    { id: "payments", label: "Paiements", icon: "💳", iconActive: "💳" },
    { id: "settings", label: "Plus", icon: "⚙️", iconActive: "⚙️" },
  ];

  const isSubPage = ["new-client", "new-order", "client-detail", "order-detail", "calculator", "accounting", "catalogue", "new-product", "product-detail", "suppliers", "new-supplier", "supplier-detail", "groupage", "new-groupage", "groupage-detail", "stock", "new-stock-movement", "veille", "veille-detail", "exchange-history", "actual-costs", "invoice", "order-templates", "new-template", "whatsapp-settings", "returns", "export", "team"].includes(page);

  const pageTitle = {
    dashboard: "GudShop",
    orders: "Commandes",
    clients: "Clients",
    payments: "Paiements",
    settings: "Paramètres",
    "new-client": "Nouveau client",
    "new-order": "Nouvelle commande",
    "client-detail": detail?.data?.full_name || "Client",
    "order-detail": detail?.data?.order_ref || "Commande",
    calculator: "Calculateur",
    accounting: "Comptabilité",
    catalogue: "Catalogue",
    "new-product": "Nouveau produit",
    "product-detail": detail?.data?.name || "Produit",
    suppliers: "Fournisseurs",
    "new-supplier": "Nouveau fournisseur",
    "supplier-detail": detail?.data?.name || "Fournisseur",
    groupage: "Groupage colis",
    "new-groupage": "Nouveau lot",
    "groupage-detail": detail?.data?.group_ref || "Lot",
    stock: "Stock",
    "new-stock-movement": "Mouvement stock",
    veille: "Veille concurrentielle",
    "veille-detail": "Analyse produit",
    "exchange-history": "Taux de change",
    "actual-costs": "Coûts réels",
    invoice: "Reçu / Facture",
    "order-templates": "Templates commandes",
    "new-template": "Nouveau template",
    "whatsapp-settings": "Messages WhatsApp",
    returns: "Retours",
    export: "Export CSV",
    team: "Équipe",
  };

  const parentPage = {
    "new-client": "clients",
    "new-order": "orders",
    "client-detail": "clients",
    "order-detail": "orders",
    calculator: "dashboard",
    accounting: "dashboard",
    catalogue: "settings",
    "new-product": "catalogue",
    "product-detail": "catalogue",
    suppliers: "settings",
    "new-supplier": "suppliers",
    "supplier-detail": "suppliers",
    groupage: "settings",
    "new-groupage": "groupage",
    "groupage-detail": "groupage",
    stock: "settings",
    "new-stock-movement": "stock",
    veille: "settings",
    "veille-detail": "veille",
    "exchange-history": "settings",
    "actual-costs": "accounting",
    invoice: "order-detail",
    "order-templates": "settings",
    "new-template": "order-templates",
    "whatsapp-settings": "settings",
    returns: "settings",
    export: "settings",
    team: "settings",
  };

  return (
    <div className="min-h-screen bg-gray-50" style={{ fontFamily: "'SF Pro Display', -apple-system, BlinkMacSystemFont, sans-serif" }}>
      {/* Toast */}
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-md mx-auto px-4 h-14 flex items-center justify-between">
          {isSubPage ? (
            <button onClick={() => setPage(parentPage[page] || "dashboard")} className="flex items-center gap-1 text-sm font-semibold text-gray-600 active:scale-95 transition-transform min-h-[44px]">
              ← Retour
            </button>
          ) : (
            <h1 className="text-lg font-black text-gray-900">{pageTitle[page]}</h1>
          )}
          {isSubPage && <h1 className="text-base font-bold text-gray-900 truncate max-w-[200px]">{pageTitle[page]}</h1>}
          {!isSubPage && page === "dashboard" && (
            <div className="flex items-center gap-1.5">
              <button onClick={() => { setPage("team"); }} className="w-8 h-8 rounded-full bg-gray-900 flex items-center justify-center text-xs font-bold text-white active:scale-90 transition-transform"
                title={`${state.currentUser.full_name} (${ROLE_CONFIG[state.currentUser.role]?.label})`}>
                {state.currentUser.full_name?.[0]?.toUpperCase() || "?"}
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Contenu */}
      <main className="max-w-md mx-auto px-4 pt-16 pb-24">
        {page === "dashboard" && <DashboardPage state={state} setPage={setPage} setDetail={setDetail} />}
        {page === "clients" && <ClientsPage state={state} dispatch={dispatch} setPage={setPage} setDetail={setDetail} setToast={setToast} />}
        {page === "new-client" && <NewClientPage state={state} dispatch={dispatch} setPage={setPage} setToast={setToast} />}
        {page === "client-detail" && <ClientDetailPage state={state} detail={detail} setPage={setPage} setDetail={setDetail} />}
        {page === "orders" && <OrdersPage state={state} setPage={setPage} setDetail={setDetail} />}
        {page === "new-order" && <NewOrderPage state={state} dispatch={dispatch} setPage={setPage} setToast={setToast} />}
        {page === "order-detail" && <OrderDetailPage state={state} dispatch={dispatch} detail={detail} setPage={setPage} setToast={setToast} />}
        {page === "payments" && <PaymentsPage state={state} dispatch={dispatch} setPage={setPage} setToast={setToast} />}
        {page === "calculator" && <CalculatorPage state={state} />}
        {page === "accounting" && <AccountingPage state={state} setPage={setPage} setDetail={setDetail} />}
        {page === "actual-costs" && <ActualCostsPage state={state} dispatch={dispatch} detail={detail} setPage={setPage} setToast={setToast} />}
        {page === "settings" && <SettingsPage state={state} dispatch={dispatch} setToast={setToast} setPage={setPage} />}
        {page === "catalogue" && <CataloguePage state={state} dispatch={dispatch} setPage={setPage} setDetail={setDetail} setToast={setToast} />}
        {page === "new-product" && <NewProductPage state={state} dispatch={dispatch} setPage={setPage} setToast={setToast} />}
        {page === "product-detail" && <ProductDetailPage state={state} dispatch={dispatch} detail={detail} setPage={setPage} setToast={setToast} />}
        {page === "suppliers" && <SuppliersPage state={state} dispatch={dispatch} setPage={setPage} setDetail={setDetail} setToast={setToast} />}
        {page === "new-supplier" && <NewSupplierPage state={state} dispatch={dispatch} setPage={setPage} setToast={setToast} />}
        {page === "supplier-detail" && <SupplierDetailPage state={state} detail={detail} setPage={setPage} setDetail={setDetail} />}
        {page === "groupage" && <GroupagePage state={state} dispatch={dispatch} setPage={setPage} setDetail={setDetail} setToast={setToast} />}
        {page === "new-groupage" && <NewGroupagePage state={state} dispatch={dispatch} setPage={setPage} setToast={setToast} />}
        {page === "groupage-detail" && <GroupageDetailPage state={state} dispatch={dispatch} detail={detail} setPage={setPage} setDetail={setDetail} setToast={setToast} />}
        {page === "stock" && <StockPage state={state} dispatch={dispatch} setPage={setPage} setDetail={setDetail} setToast={setToast} />}
        {page === "new-stock-movement" && <NewStockMovementPage state={state} dispatch={dispatch} detail={detail} setPage={setPage} setToast={setToast} />}
        {page === "veille" && <VeillePage state={state} dispatch={dispatch} setPage={setPage} setDetail={setDetail} setToast={setToast} />}
        {page === "veille-detail" && <VeilleDetailPage state={state} detail={detail} setPage={setPage} />}
        {page === "exchange-history" && <ExchangeHistoryPage state={state} dispatch={dispatch} setToast={setToast} />}
        {page === "invoice" && <InvoicePage state={state} detail={detail} setPage={setPage} />}
        {page === "order-templates" && <OrderTemplatesPage state={state} dispatch={dispatch} setPage={setPage} setDetail={setDetail} setToast={setToast} />}
        {page === "new-template" && <NewTemplatePage state={state} dispatch={dispatch} setPage={setPage} setToast={setToast} />}
        {page === "whatsapp-settings" && <WhatsAppSettingsPage state={state} dispatch={dispatch} setToast={setToast} />}
        {page === "returns" && <ReturnsPage state={state} dispatch={dispatch} setPage={setPage} setToast={setToast} />}
        {page === "export" && <ExportPage state={state} setToast={setToast} />}
        {page === "team" && <TeamPage state={state} dispatch={dispatch} setPage={setPage} setToast={setToast} onLogout={handleLogout} />}
      </main>

      {/* FAB contextuel */}
      {!isSubPage && page !== "settings" && (
        <button onClick={() => setPage("new-order")} className="fixed bottom-20 right-4 z-30 w-14 h-14 bg-gray-900 text-white rounded-full shadow-lg shadow-gray-900/30 flex items-center justify-center text-2xl active:scale-90 transition-transform">
          +
        </button>
      )}
      {page === "catalogue" && (
        <button onClick={() => setPage("new-product")} className="fixed bottom-20 right-4 z-30 w-14 h-14 bg-gray-900 text-white rounded-full shadow-lg shadow-gray-900/30 flex items-center justify-center text-2xl active:scale-90 transition-transform">
          +
        </button>
      )}
      {page === "suppliers" && (
        <button onClick={() => setPage("new-supplier")} className="fixed bottom-20 right-4 z-30 w-14 h-14 bg-gray-900 text-white rounded-full shadow-lg shadow-gray-900/30 flex items-center justify-center text-2xl active:scale-90 transition-transform">
          +
        </button>
      )}
      {page === "groupage" && (
        <button onClick={() => setPage("new-groupage")} className="fixed bottom-20 right-4 z-30 w-14 h-14 bg-gray-900 text-white rounded-full shadow-lg shadow-gray-900/30 flex items-center justify-center text-2xl active:scale-90 transition-transform">
          +
        </button>
      )}

      {/* Tab bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-gray-100">
        <div className="max-w-md mx-auto flex">
          {tabs.map((tab) => (
            <button key={tab.id} onClick={() => { setPage(tab.id); setDetail(null); }}
              className={`flex-1 py-2 flex flex-col items-center gap-0.5 min-h-[44px] ${page === tab.id || (isSubPage && parentPage[page] === tab.id) ? "text-gray-900" : "text-gray-400"}`}>
              <span className="text-xl">{page === tab.id ? tab.iconActive : tab.icon}</span>
              <span className="text-[10px] font-semibold">{tab.label}</span>
            </button>
          ))}
        </div>
      </nav>

      <style>{`
        @keyframes slide-down {
          from { transform: translateY(-100%); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        .animate-slide-down { animation: slide-down 0.3s ease-out; }
        @keyframes slide-up {
          from { transform: translateY(100%); }
          to { transform: translateY(0); }
        }
        .animate-slide-up { animation: slide-up 0.3s ease-out; }
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
}
