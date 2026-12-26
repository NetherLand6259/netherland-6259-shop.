const tg = window.Telegram?.WebApp;
if (tg) { tg.ready(); tg.expand(); }
const money = n => (n/100).toLocaleString("fr-FR",{style:"currency",currency:"EUR"});
const categories = ["Tout","Mode","Chaussures","Beauté","Électronique","Accessoires","Maison"];
let products = [], cart = {}, activeCategory = "Tout";
const $ = id => document.getElementById(id);
const initData = tg?.initData || "";
const demo = new URLSearchParams(location.search).get("demo") === "1";

async function loadProducts(){
  const r = await fetch("/api/products"); products = await r.json();
  renderCategories(); renderProducts();
}
function renderCategories(){
  $("categories").innerHTML = categories.map(c=>`<button class="category ${c===activeCategory?"active":""}" data-cat="${c}">${c}</button>`).join("");
  $("categories").querySelectorAll("button").forEach(b=>b.onclick=()=>{activeCategory=b.dataset.cat;renderCategories();renderProducts()});
}
function renderProducts(){
  const q = $("search").value.toLowerCase();
  const shown = products.filter(p=>(activeCategory==="Tout"||p.category===activeCategory)&&(`${p.name} ${p.description} ${p.category}`).toLowerCase().includes(q));
  $("resultCount").textContent = `${shown.length} article(s)`;
  $("products").innerHTML = shown.map(p=>`<article class="product"><div class="product-art" aria-hidden="true">${p.emoji}</div><div class="product-info"><span class="tag">${p.category}</span><h3>${p.name}</h3><div class="desc">${p.description}</div><div class="buy-row"><span class="price">${money(p.price)}</span><button class="add" data-add="${p.id}" aria-label="Ajouter ${p.name}">+</button></div></div></article>`).join("") || "<p>Aucun produit trouvé.</p>";
  document.querySelectorAll("[data-add]").forEach(b=>b.onclick=()=>{cart[b.dataset.add]=(cart[b.dataset.add]||0)+1;renderCart();});
}
function cartItems(){return Object.entries(cart).filter(([,qty])=>qty>0).map(([id,qty])=>({id,qty,product:products.find(p=>p.id===id)})).filter(x=>x.product)}
function renderCart(){
  const items=cartItems(), count=items.reduce((s,x)=>s+x.qty,0), total=items.reduce((s,x)=>s+x.qty*x.product.price,0);
  $("cartCount").textContent=count;$("cartTotal").textContent=money(total);
  $("cartLines").innerHTML=items.map(x=>`<div class="cart-line"><div><b>${x.product.name}</b><br><span class="muted">${money(x.product.price)} / unité</span></div><div class="qty"><button data-minus="${x.product.id}">−</button><b>${x.qty}</b><button data-plus="${x.product.id}">+</button></div></div>`).join("") || "<p class='muted'>Votre panier est vide.</p>";
  document.querySelectorAll("[data-minus]").forEach(b=>b.onclick=()=>{cart[b.dataset.minus]--;if(cart[b.dataset.minus]<=0)delete cart[b.dataset.minus];renderCart()});
  document.querySelectorAll("[data-plus]").forEach(b=>b.onclick=()=>{cart[b.dataset.plus]++;renderCart()});
}
function show(id){$(id).classList.remove("hidden");$("overlay").classList.remove("hidden")}
function hideAll(){$("cartPanel").classList.add("hidden");$("checkoutPanel").classList.add("hidden");$("overlay").classList.add("hidden")}
$("cartTop").onclick=()=>show("cartPanel");$("closeCart").onclick=hideAll;$("closeCheckout").onclick=hideAll;$("overlay").onclick=hideAll;
$("search").addEventListener("input",renderProducts);
$("checkoutBtn").onclick=()=>{if(!cartItems().length)return;show("checkoutPanel");$("cartPanel").classList.add("hidden")};
$("fulfilment").onchange=()=>{$("addressWrap").style.display=$("fulfilment").value==="delivery"?"block":"none"};
$("checkoutForm").onsubmit=async e=>{
  e.preventDefault(); const f=new FormData(e.target);
  const payload={initData,customerName:f.get("customerName"),phone:f.get("phone"),paymentMethod:f.get("paymentMethod"),fulfilment:f.get("fulfilment"),address:f.get("address"),note:f.get("note"),items:cartItems().map(x=>({id:x.id,qty:x.qty}))};
  const btn=e.target.querySelector("button[type=submit]");btn.disabled=true;btn.textContent="Envoi…";
  try{
    const r=await fetch("/api/orders",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(payload)});
    const data=await r.json();if(!r.ok)throw new Error(data.error||"Erreur lors de l'envoi.");
    $("formMessage").textContent=`Commande #${data.orderId} enregistrée. ${data.message}`;
    cart={};renderCart();e.target.reset();$("addressWrap").style.display="block";
    if(tg)tg.HapticFeedback?.notificationOccurred("success");
  }catch(err){$("formMessage").textContent=err.message;if(demo&&!initData)$("formMessage").textContent+=" (Le mode démo doit être activé côté serveur pour tester dans un navigateur.)";}
  finally{btn.disabled=false;btn.textContent="Envoyer ma commande";}
};
loadProducts();renderCart();
