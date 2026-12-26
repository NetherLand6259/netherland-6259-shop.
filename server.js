require("dotenv").config();
const express = require("express");
const path = require("path");
const crypto = require("crypto");
const fs = require("fs");
const Database = require("better-sqlite3");

const app = express();
const PORT = process.env.PORT || 3000;
const BOT_TOKEN = process.env.BOT_TOKEN || "";
const ADMIN_CHAT_ID = process.env.ADMIN_CHAT_ID || "";
const DEMO = process.env.ALLOW_DEMO_MODE === "true";

app.use(express.json({ limit: "100kb" }));
app.use(express.static(path.join(__dirname, "public")));

const dataDir = path.join(__dirname, "data");
fs.mkdirSync(dataDir, { recursive: true });
const db = new Database(path.join(dataDir, "shop.sqlite"));
db.pragma("journal_mode = WAL");
db.exec(`
  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    telegram_user_id TEXT,
    customer_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    items_json TEXT NOT NULL,
    total_cents INTEGER NOT NULL,
    payment_method TEXT NOT NULL,
    fulfilment TEXT NOT NULL,
    address TEXT,
    note TEXT,
    status TEXT NOT NULL DEFAULT 'new',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`);

const products = [
  {id:"tee", name:"T-shirt essentiel", category:"Mode", price:1590, description:"T-shirt confortable, coupe classique.", emoji:"👕"},
  {id:"sneakers", name:"Sneakers urbaines", category:"Chaussures", price:4990, description:"Style quotidien et semelle confortable.", emoji:"👟"},
  {id:"perfume", name:"Parfum signature", category:"Beauté", price:2990, description:"Une fragrance élégante pour tous les jours.", emoji:"🧴"},
  {id:"headphones", name:"Casque sans fil", category:"Électronique", price:3990, description:"Écoute sans fil pour vos déplacements.", emoji:"🎧"},
  {id:"watch", name:"Montre minimaliste", category:"Accessoires", price:3490, description:"Un design sobre et polyvalent.", emoji:"⌚"},
  {id:"lamp", name:"Lampe décorative", category:"Maison", price:2490, description:"Une touche chaleureuse pour votre intérieur.", emoji:"💡"}
];

function verifyTelegramInitData(initData) {
  if (!BOT_TOKEN || !initData) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) return null;
  params.delete("hash");
  const authDate = Number(params.get("auth_date") || 0);
  if (!authDate || Math.abs(Date.now()/1000 - authDate) > 86400) return null;

  const dataCheckString = [...params.entries()]
    .sort(([a],[b]) => a.localeCompare(b))
    .map(([k,v]) => `${k}=${v}`)
    .join("\n");
  const secretKey = crypto.createHmac("sha256", "WebAppData").update(BOT_TOKEN).digest();
  const calculated = crypto.createHmac("sha256", secretKey).update(dataCheckString).digest("hex");
  const a = Buffer.from(calculated, "hex");
  const b = Buffer.from(hash, "hex");
  if (a.length !== b.length || !crypto.timingSafeEqual(a,b)) return null;
  let user = null;
  try { user = JSON.parse(params.get("user") || "null"); } catch {}
  return user;
}

app.get("/api/products", (_req,res) => res.json(products));

app.post("/api/orders", async (req,res) => {
  const { initData, customerName, phone, items, paymentMethod, fulfilment, address, note } = req.body || {};
  const user = verifyTelegramInitData(initData);
  if (!user && !DEMO) return res.status(401).json({error:"Ouvre la boutique depuis Telegram pour passer commande."});
  if (!customerName?.trim() || !phone?.trim()) return res.status(400).json({error:"Nom et téléphone obligatoires."});
  if (!["card","paypal","cash"].includes(paymentMethod)) return res.status(400).json({error:"Moyen de paiement invalide."});
  if (!["delivery","pickup"].includes(fulfilment)) return res.status(400).json({error:"Mode de réception invalide."});
  if (fulfilment === "delivery" && !address?.trim()) return res.status(400).json({error:"Adresse de livraison obligatoire."});
  if (!Array.isArray(items) || !items.length || items.length > 50) return res.status(400).json({error:"Panier invalide."});

  let total = 0;
  const safeItems = [];
  for (const line of items) {
    const product = products.find(p => p.id === line.id);
    const qty = Number(line.qty);
    if (!product || !Number.isInteger(qty) || qty < 1 || qty > 20) return res.status(400).json({error:"Produit ou quantité invalide."});
    total += product.price * qty;
    safeItems.push({id:product.id, name:product.name, price:product.price, qty});
  }
  if (total > 2000000) return res.status(400).json({error:"Montant de commande trop élevé."});

  const info = db.prepare(`INSERT INTO orders
    (telegram_user_id, customer_name, phone, items_json, total_cents, payment_method, fulfilment, address, note)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(user?.id ? String(user.id) : null, customerName.trim(), phone.trim(),
      JSON.stringify(safeItems), total, paymentMethod, fulfilment, address?.trim() || "", note?.trim() || "");

  const orderId = info.lastInsertRowid;
  const lines = safeItems.map(x => `• ${x.name} × ${x.qty} — ${(x.price*x.qty/100).toFixed(2)} €`).join("\n");
  const msg = `🛍️ Nouvelle commande #${orderId}\n${lines}\nTotal : ${(total/100).toFixed(2)} €\nClient : ${customerName}\nTéléphone : ${phone}\nPaiement choisi : ${paymentMethod}\nRéception : ${fulfilment}\nAdresse : ${address || "Retrait"}\nNote : ${note || "—"}`;
  if (BOT_TOKEN && ADMIN_CHAT_ID) {
    try {
      await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
        method:"POST", headers:{"content-type":"application/json"},
        body:JSON.stringify({chat_id:ADMIN_CHAT_ID, text:msg})
      });
    } catch (e) { console.error("Telegram notification failed:", e.message); }
  }
  res.json({ok:true, orderId, totalCents:total, message:"Commande enregistrée. Le vendeur te contactera pour confirmer le paiement et la disponibilité."});
});

app.get("/health", (_req,res) => res.json({ok:true}));
app.listen(PORT, () => console.log(`Netherland 62/59 running on port ${PORT}`));
