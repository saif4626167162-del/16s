
const KEY="hassoun_complete_data";
let data=window.RESTAURANT_DATA;
let active=data.categories?.[0]?.id;
let cart=[];
const CART_KEY="hassoun_cart_v1";
function loadCart(){
 try{
   cart = JSON.parse(sessionStorage.getItem(CART_KEY) || localStorage.getItem(CART_KEY) || "[]") || [];
 }catch(e){ cart=[]; }
}
function saveCart(){
 try{
   const v = JSON.stringify(cart || []);
   sessionStorage.setItem(CART_KEY, v);
   localStorage.setItem(CART_KEY, v);
 }catch(e){}
}

let rate={};
let lang=localStorage.getItem("hassoun_lang")||"ar";
let DATA_READY=false;

function getUnifiedLiveData(){
  try{
    const d = JSON.parse(localStorage.getItem("hassoun_admin_live_data") || "null");
    if(d && d.site) return d;
  }catch(e){}
  try{
    const d = JSON.parse(localStorage.getItem("hassoun_complete_data") || "null");
    if(d && d.site) return d;
  }catch(e){}
  try{
    const f = JSON.parse(localStorage.getItem("hassoun_complete_data_fast_cache_v2") || "null");
    if(f && f.d && f.d.site) return f.d;
  }catch(e){}
  return null;
}

function setUnifiedLiveData(d){
  try{
    if(d && d.site){
      localStorage.setItem("hassoun_admin_live_data", JSON.stringify(d));
      localStorage.setItem("hassoun_complete_data", JSON.stringify(d));
      localStorage.setItem("hassoun_complete_data_fast_cache_v2", JSON.stringify({d:d,t:Date.now()}));
    }
  }catch(e){}
}


function getImageSafeData(){
  return getUnifiedLiveData ? getUnifiedLiveData() : null;
}
function saveImageSafeData(d){
  try{
    if(d && d.site){
      localStorage.setItem("hassoun_admin_live_data", JSON.stringify(d));
      localStorage.setItem("hassoun_complete_data", JSON.stringify(d));
      localStorage.setItem("hassoun_complete_data_fast_cache_v2", JSON.stringify({d:d,t:Date.now()}));
    }
  }catch(e){}
}


function loadAdminSavedDataFirst(){
  try{
    const direct = JSON.parse(localStorage.getItem('hassoun_admin_live_data') || 'null');
    if(direct && direct.site) return direct;
  }catch(e){}
  try{
    const fast = JSON.parse(localStorage.getItem('hassoun_complete_data_fast_cache_v2') || 'null');
    if(fast && fast.d && fast.d.site) return fast.d;
  }catch(e){}
  try{
    const old = JSON.parse(localStorage.getItem('hassoun_complete_data') || 'null');
    if(old && old.site) return old;
  }catch(e){}
  return null;
}

function saveSiteSnapshot(d){
  try{
    if(d && d.site){
      localStorage.setItem('hassoun_admin_live_data', JSON.stringify(d));
      localStorage.setItem('hassoun_complete_data_fast_cache_v2', JSON.stringify({d:d,t:Date.now()}));
      localStorage.setItem('hassoun_complete_data', JSON.stringify(d));
    }
  }catch(e){}
}


function getFastCachedDataStable(){
  try{
    const fast = JSON.parse(localStorage.getItem('hassoun_complete_data_fast_cache_v2') || 'null');
    if(fast && fast.d && fast.d.site) return fast.d;
  }catch(e){}
  try{
    const old = JSON.parse(localStorage.getItem('hassoun_complete_data') || 'null');
    if(old && old.site) return old;
  }catch(e){}
  return null;
}

function cacheSiteDataStable(d){
  try{
    if(d && d.site) localStorage.setItem('hassoun_complete_data_fast_cache_v2', JSON.stringify({d,t:Date.now()}));
  }catch(e){}
}

function safeImg(src){
 src = String(src || '').trim();
 return src || '';
}

function setSafeImage(el, src, fallback){
  if(!el) return;
  const fb = fallback || '';
  el.onerror = function(){ this.onerror=null; this.src=fb; };
  el.src = safeImg(src, fb);
  el.setAttribute('src', el.src);
  el.style.display = '';
}


function countMenuImages(d){
 try{
   return ((d && d.categories) || []).reduce((sum,c)=>sum+((c.items||[]).filter(i=>String(i.image||'').trim()).length),0);
 }catch(e){ return 0; }
}
function mergePreserveImages(localData, remoteData){
 if(!remoteData || !remoteData.site) return localData || remoteData;
 if(!localData || !localData.site) return remoteData;

 const localImgs = countMenuImages(localData);
 const remoteImgs = countMenuImages(remoteData);
 const localVer = Number((localData.site && localData.site.menuVersion) || 0);
 const remoteVer = Number((remoteData.site && remoteData.site.menuVersion) || 0);

 const localHero = (localData.site.heroImage || localData.site.heroBackground || "");
 const remoteHero = (remoteData.site.heroImage || remoteData.site.heroBackground || "");
 const localHistoryImgs = ((localData.site.history||[]).filter(h=>String(h.image||'').trim()).length);
 const remoteHistoryImgs = ((remoteData.site.history||[]).filter(h=>String(h.image||'').trim()).length);

 if(localImgs > remoteImgs || localVer > remoteVer || (localHero && !remoteHero) || localHistoryImgs > remoteHistoryImgs){
   const merged = Object.assign({}, remoteData);
   merged.site = Object.assign({}, remoteData.site || {}, localData.site || {});
   merged.categories = localData.categories || remoteData.categories || [];
   return merged;
 }

 try{
   const localMap = {};
   (localData.categories||[]).forEach(c=>(c.items||[]).forEach(i=>{
     if(i && i.id && i.image) localMap[i.id]=i.image;
   }));
   (remoteData.categories||[]).forEach(c=>(c.items||[]).forEach(i=>{
     if(i && i.id && !i.image && localMap[i.id]) i.image = localMap[i.id];
   }));
   if(!remoteData.site.heroImage && localData.site.heroImage) remoteData.site.heroImage = localData.site.heroImage;
   if(!remoteData.site.heroBackground && localData.site.heroBackground) remoteData.site.heroBackground = localData.site.heroBackground;
 }catch(e){}
 return remoteData;
}

function withTimeoutFast(promise, ms, fallback){
 return Promise.race([
   promise,
   new Promise(resolve=>setTimeout(()=>resolve(fallback), ms))
 ]);
}
window.addEventListener('load',()=>{document.body.classList.add('loaded')});
function applyRequiredDefaults(){
 if(!data || !Array.isArray(data.categories) || data.categories.length===0){
   data = window.RESTAURANT_DATA;
 }
 data.site = data.site || {};
 const defSite = (window.RESTAURANT_DATA && window.RESTAURANT_DATA.site) || {};
 data.site = Object.assign({}, defSite, data.site || {});
 data.site.feedbackOptions = (Array.isArray(data.site.feedbackOptions) && data.site.feedbackOptions.length) ? data.site.feedbackOptions : (defSite.feedbackOptions || ['رديء','متوسط','جيد','جيد جداً','ممتاز']);
 data.site.feedbackSections = (Array.isArray(data.site.feedbackSections) && data.site.feedbackSections.length) ? data.site.feedbackSections : (defSite.feedbackSections || [
   {id:'food', icon:'🍴', name:'الطعام', nameEn:'Food'},
   {id:'service', icon:'🛎️', name:'الخدمة', nameEn:'Service'},
   {id:'captain', icon:'👨‍🍳', name:'الكابتن', nameEn:'Captain'},
   {id:'vibe', icon:'🙂', name:'الأجواء', nameEn:'Atmosphere'}
 ]);
 data.site.deliveryAreas = Array.isArray(data.site.deliveryAreas) ? data.site.deliveryAreas : [];
 active = (data.categories && data.categories[0] && data.categories[0].id) || active;
}


function hassounHistoryImageCount(d){
  try{
    const hist = (d && d.site && Array.isArray(d.site.history)) ? d.site.history : [];
    return hist.filter(h=>{
      const img = String(h.image || h.imageUrl || h.src || h.photo || h.picture || "").trim();
      return img && !img.startsWith("images/") && !img.includes("source.unsplash.com");
    }).length;
  }catch(e){ return 0; }
}

function hassounMergeKeepHistoryImages(currentData, incomingData){
  if(!incomingData || !incomingData.site) return currentData || incomingData;
  if(!currentData || !currentData.site) return incomingData;

  const oldCount = hassounHistoryImageCount(currentData);
  const newCount = hassounHistoryImageCount(incomingData);

  // إذا النسخة الجديدة ما بيها صور نبذة، لا تمسح الصور الحالية
  if(oldCount > newCount){
    const merged = JSON.parse(JSON.stringify(incomingData));
    merged.site = Object.assign({}, incomingData.site || {});
    merged.site.history = (currentData.site.history || []);
    merged.site.historyVersion = currentData.site.historyVersion || currentData.site.menuVersion || Date.now();
    return merged;
  }

  // إذا بعض العناصر رجعت بدون صورة، رجّع صورتها من النسخة الحالية
  try{
    const oldHist = currentData.site.history || [];
    incomingData.site.history = (incomingData.site.history || []).map((h,i)=>{
      const old = oldHist[i] || {};
      const oldImg = old.image || old.imageUrl || old.src || old.photo || old.picture || "";
      const newImg = h.image || h.imageUrl || h.src || h.photo || h.picture || "";
      if(!newImg && oldImg){
        h.image = oldImg;
        h.imageUrl = oldImg;
        h.src = oldImg;
      }
      return h;
    });
  }catch(e){}
  return incomingData;
}


function hassounFastLocalData(){
  try{
    const a = JSON.parse(localStorage.getItem("hassoun_admin_live_data") || "null");
    if(a && a.site) return a;
  }catch(e){}
  try{
    const b = JSON.parse(localStorage.getItem("hassoun_complete_data") || "null");
    if(b && b.site) return b;
  }catch(e){}
  try{
    const c = JSON.parse(localStorage.getItem("hassoun_complete_data_fast_cache_v2") || "null");
    if(c && c.d && c.d.site) return c.d;
  }catch(e){}
  return null;
}
function hassounFastSaveData(d){
  try{
    if(d && d.site){
      localStorage.setItem("hassoun_admin_live_data", JSON.stringify(d));
      localStorage.setItem("hassoun_complete_data", JSON.stringify(d));
      localStorage.setItem("hassoun_complete_data_fast_cache_v2", JSON.stringify({d:d,t:Date.now()}));
    }
  }catch(e){}
}
function hassounHistoryImg(h){
  const keys=["image","imageUrl","src","photo","picture","url","img","thumbnail","thumb"];
  for(const k of keys){
    let v=String((h&&h[k])||"").trim();
    if(!v) continue;
    if(v.startsWith("images/")) continue;
    if(v.includes("source.unsplash.com")) continue;
    if(!v.startsWith("data:image") && /^[A-Za-z0-9+/=]+$/.test(v.slice(0,120)) && v.length>300){
      v="data:image/jpeg;base64,"+v;
    }
    return v;
  }
  return "";
}
function hassounKeepHistoryImages(oldData,newData){
  if(!oldData || !oldData.site || !newData || !newData.site) return newData || oldData;
  const oldHist=Array.isArray(oldData.site.history)?oldData.site.history:[];
  const newHist=Array.isArray(newData.site.history)?newData.site.history:[];
  const oldCount=oldHist.filter(h=>hassounHistoryImg(h)).length;
  const newCount=newHist.filter(h=>hassounHistoryImg(h)).length;
  if(oldCount>newCount){
    newData.site.history=oldHist;
  }else{
    newData.site.history=newHist.map((h,i)=>{
      const old=oldHist[i]||{};
      const oi=hassounHistoryImg(old);
      const ni=hassounHistoryImg(h);
      if(oi && !ni){
        h.image=oi; h.imageUrl=oi; h.src=oi;
      }
      return h;
    });
  }
  return newData;
}


/* HOME + HISTORY IMAGE PROTECTION */
function HH_img(v){
  v=String(v||"").trim();
  if(!v) return "";
  if(v.startsWith("images/")) return "";
  if(v.includes("source.unsplash.com")) return "";
  return v;
}
function HH_countHistory(d){
  try{
    const h=(d&&d.site&&Array.isArray(d.site.history))?d.site.history:[];
    return h.filter(x=>HH_img(x.image||x.imageUrl||x.src||x.photo||x.picture)).length;
  }catch(e){return 0;}
}
function HH_local(){
  for(const k of ["hassoun_admin_live_data","hassoun_complete_data","hassoun_complete_data_cache_v3"]){
    try{const d=JSON.parse(localStorage.getItem(k)||"null"); if(d&&d.site) return d;}catch(e){}
  }
  try{const f=JSON.parse(localStorage.getItem("hassoun_complete_data_fast_cache_v2")||"null"); if(f&&f.d&&f.d.site) return f.d;}catch(e){}
  return null;
}
function HH_save(d){
  try{
    if(d&&d.site){
      localStorage.setItem("hassoun_admin_live_data",JSON.stringify(d));
      localStorage.setItem("hassoun_complete_data",JSON.stringify(d));
      localStorage.setItem("hassoun_complete_data_cache_v3",JSON.stringify(d));
      localStorage.setItem("hassoun_complete_data_fast_cache_v2",JSON.stringify({d:d,t:Date.now()}));
    }
  }catch(e){}
}
function HH_merge(local, remote){
  if(!remote||!remote.site) return local||remote;
  if(!local||!local.site) return remote;

  const lHero=HH_img(local.site.heroImage||local.site.heroBackground);
  const rHero=HH_img(remote.site.heroImage||remote.site.heroBackground);
  if(lHero && !rHero){
    remote.site.heroImage=lHero;
    remote.site.heroBackground=lHero;
  }

  if(HH_countHistory(local)>HH_countHistory(remote)){
    remote.site.history=local.site.history||remote.site.history||[];
  }else{
    const lh=Array.isArray(local.site.history)?local.site.history:[];
    remote.site.history=(Array.isArray(remote.site.history)?remote.site.history:[]).map((h,i)=>{
      const old=lh[i]||{};
      const oi=HH_img(old.image||old.imageUrl||old.src||old.photo||old.picture);
      const ni=HH_img(h.image||h.imageUrl||h.src||h.photo||h.picture);
      if(oi && !ni){ h.image=oi; h.imageUrl=oi; h.src=oi; h.photo=oi; h.picture=oi; }
      return h;
    });
  }
  return remote;
}


/* FINAL LIVE SYNC IMAGE PROTECTION */
function FINAL_img(v){
  v=String(v||"").trim();
  if(!v) return "";
  if(v.startsWith("images/")) return "";
  if(v.includes("source.unsplash.com")) return "";
  return v;
}
function FINAL_local(){
  for(const k of ["hassoun_admin_live_data","hassoun_complete_data","hassoun_complete_data_cache_v3"]){
    try{
      const d=JSON.parse(localStorage.getItem(k)||"null");
      if(d&&d.site) return d;
    }catch(e){}
  }
  try{
    const f=JSON.parse(localStorage.getItem("hassoun_complete_data_fast_cache_v2")||"null");
    if(f&&f.d&&f.d.site) return f.d;
  }catch(e){}
  return null;
}
function FINAL_save(d){
  try{
    if(d&&d.site){
      localStorage.setItem("hassoun_admin_live_data",JSON.stringify(d));
      localStorage.setItem("hassoun_complete_data",JSON.stringify(d));
      localStorage.setItem("hassoun_complete_data_cache_v3",JSON.stringify(d));
      localStorage.setItem("hassoun_complete_data_fast_cache_v2",JSON.stringify({d:d,t:Date.now()}));
    }
  }catch(e){}
}
function FINAL_historyItems(d){
  const h=d&&d.site&&d.site.history;
  if(Array.isArray(h)) return h;
  if(h&&typeof h==="object") return Object.values(h);
  return [];
}
function FINAL_merge(local, remote){
  if(!remote||!remote.site) return local||remote;
  if(!local||!local.site) return remote;

  local.site = local.site || {};
  remote.site = remote.site || {};

  // hero
  const localHero = FINAL_img(local.site.heroImage || local.site.heroBackground);
  const remoteHero = FINAL_img(remote.site.heroImage || remote.site.heroBackground);

  const localHeroTs = Number(local.site.heroUpdatedAt || 0);
  const remoteHeroTs = Number(remote.site.heroUpdatedAt || 0);

  if(localHero && (!remoteHero || localHeroTs >= remoteHeroTs)){
    remote.site.heroImage = localHero;
    remote.site.heroBackground = localHero;
    remote.site.heroUpdatedAt = localHeroTs || Date.now();
  }

  // history
  const localHistoryTs = Number(local.site.historyUpdatedAt || 0);
  const remoteHistoryTs = Number(remote.site.historyUpdatedAt || 0);

  const localItems = FINAL_historyItems(local);
  let remoteItems = FINAL_historyItems(remote);

  if(localItems.length && (localHistoryTs >= remoteHistoryTs || !remoteItems.length)){
    remote.site.history = localItems;
    remote.site.historyUpdatedAt = localHistoryTs || Date.now();
  }else{
    remote.site.history = remoteItems.map((h,i)=>{
      const old = localItems[i] || {};
      const oi = FINAL_img(old.image||old.imageUrl||old.src||old.photo||old.picture);
      const ni = FINAL_img(h.image||h.imageUrl||h.src||h.photo||h.picture);
      if(oi && !ni){
        h.image=oi; h.imageUrl=oi; h.src=oi; h.photo=oi; h.picture=oi;
      }
      return h;
    });
  }

  return remote;
}

async function ensureData(){
 if(DATA_READY) return data;

 data = window.RESTAURANT_DATA || data;

 try{
   if(window.loadSiteDataOnline){
     data = hassounMergeKeepHistoryImages(data, FINAL_merge(FINAL_local()||data, await window.loadSiteDataOnline(window.RESTAURANT_DATA)));
   }else{
     const local = getUnifiedLiveData ? getUnifiedLiveData() : null;
     if(local) data = local;
   }
 }catch(e){
   const local = getUnifiedLiveData ? getUnifiedLiveData() : null;
   if(local) data = local;
 }

 applyRequiredDefaults();
 DATA_READY = true;

 if(window.listenSettingsOnline && !window.__hassounLiveSettings){
   window.__hassounLiveSettings = true;
   try{
     window.listenSettingsOnline((latest)=>{
       if(latest && latest.site){
         data = hassounMergeKeepHistoryImages(data, latest);
         applyRequiredDefaults();
         setupCommon();
         /* history protected */
         if(document.getElementById("tabs")){ renderTabs(); renderItems(); renderCart(); }
         if(document.getElementById("rateGrid")) renderFeedbackForm();
       }
     });
   }catch(e){}
 }

 return data;
}


async function refreshLatestSiteData(){
 try{
   if(window.loadSiteDataOnline){
     const localNow = getImageSafeData ? getImageSafeData() : null; const latestRaw = localNow || FINAL_merge(FINAL_local()||data, await window.loadSiteDataOnline(window.RESTAURANT_DATA)); const latest = mergePreserveImages(localNow || loadAdminSavedDataFirst() || data, latestRaw);
     if(latest){
       data = mergePreserveImages(data, latest); cacheSiteDataStable(data);
       if(data.categories && data.categories[0]) active = active || data.categories[0].id;
     }
   }
 }catch(e){
   console.warn('Could not refresh latest settings', e);
 }
 return data;
}

const $=id=>document.getElementById(id);
const en=()=>data.site.en||{};
const isEn=()=>lang==="en";
const t=(ar,key)=>isEn()?(en()[key]||ar):ar;
const money=n=>Number(n||0).toLocaleString("en-US")+" "+(data.site.currency||"د.ع");

function getDeliveryAreas(){
 const list = data && data.site && Array.isArray(data.site.deliveryAreas) ? data.site.deliveryAreas : [];
 return list.filter(a=>a && String(a.name||'').trim());
}
function getSelectedDeliveryArea(){
 const areas=getDeliveryAreas();
 const sel=$('deliveryArea');
 if(!areas.length || !sel) return null;
 const value = String(sel.value || '');
 return areas.find(a=>String(a.id||a.name)===value || String(a.name||'')===value || String(a.nameEn||'')===value) || null;
}
function deliveryFee(){
 const area=getSelectedDeliveryArea();
 return area ? Number(area.fee||0) : 0;
}
function grandTotal(){ return total()+deliveryFee(); }
function renderDeliveryAreas(){
 const sel=$('deliveryArea');
 if(!sel) return;
 const areas=getDeliveryAreas();
 if(!areas.length){
   sel.innerHTML = `<option value="">${isEn()?"No delivery areas in admin":"لا توجد مناطق توصيل في لوحة التحكم"}</option>`;
   sel.disabled = true;
   return;
 }
 sel.disabled = false;
 const current=sel.value;
 sel.innerHTML = `<option value="">${isEn()?"Choose delivery area *":"اختر منطقة التوصيل *"}</option>` + areas.map(a=>{
   const id=String(a.id||a.name);
   const name=isEn()?(a.nameEn||a.name):a.name;
   return `<option value="${id}">${name} - ${money(a.fee||0)}</option>`;
 }).join('');
 if(current) sel.value=current;
 sel.onchange=renderCart;
}


function menuImage(item, cat){
  const id = String((item && item.id) || '').trim();
  const catId = String((cat && cat.id) || '').trim();
  const src = String((item && item.image) || '').trim();
  // صور الإنترنت تسبب بطء كبير بالهاتف، لذلك نعرض نسخة محلية فورية للمنيو
  if(id) return `images/${id}.svg`;
  if(catId) return `images/${catId}.svg`;
  return '';
}

function safeImg(src){
  src = String(src || '').trim();
  if(!src) return '';
  // روابط الصور الخارجية كانت سبب اختفاء صور نبذة على بعض الهواتف
  if(src.startsWith('http://') || src.startsWith('https://')) return '';
  return src;
}


function cleanWhatsappNumber(n){
 return String(n || "").replace(/[^0-9]/g, "").replace(/^00/, "");
}
function openWhatsapp(phone, msg){
 const cleanPhone = cleanWhatsappNumber(phone);
 if(!cleanPhone){
   alert(isEn()?"WhatsApp number is missing":"رقم الواتساب غير موجود");
   return false;
 }
 const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;
 window.location.href = url;
 return true;
}



function applySiteTheme(){
 const live = (typeof HH_local==="function" ? HH_local() : null);
 if(live && live.site) data = HH_merge(data, live);

 const site = (data && data.site) || {};
 const theme = site.theme || {};
 const heroBg = HH_img(site.heroImage || site.heroBackground || "");
 const root = document.documentElement;

 root.style.setProperty("--hero-bg-url", heroBg ? `url("${heroBg}")` : "none");
 if(theme.primaryColor) root.style.setProperty("--orange", theme.primaryColor);
 if(theme.primaryDark) root.style.setProperty("--orange2", theme.primaryDark);
 if(theme.backgroundColor) root.style.setProperty("--bg", theme.backgroundColor);
 if(theme.panelColor) root.style.setProperty("--panel", theme.panelColor);
 if(theme.textColor) root.style.setProperty("--text", theme.textColor);

 document.querySelectorAll(".hero").forEach(el=>{
   el.style.backgroundImage = heroBg ? `linear-gradient(90deg,rgba(0,0,0,.60),rgba(0,0,0,.24)),url("${heroBg}")` : "none";
   el.style.backgroundSize = "cover";
   el.style.backgroundPosition = "center";
   el.style.backgroundRepeat = "no-repeat";
 });
}

function setDirection(){
 document.documentElement.lang=isEn()?"en":"ar";
 document.documentElement.dir=isEn()?"ltr":"rtl";
 document.body.classList.toggle("lang-en",isEn());
}
function itemName(i){return isEn()?(i.nameEn||i.name):i.name}
function itemDesc(i){return isEn()?(i.descEn||i.desc||""):(i.desc||"")}
function catName(c){return isEn()?(c.nameEn||c.name):c.name}
function allItems(){return (data.categories||[]).flatMap(c=>(c.items||[]).map(i=>({...i,cat:c.name})));}

function setupCommon(){
 applySiteTheme();
 setDirection();
 const restaurantName=isEn()?(en().restaurantName||data.site.restaurantName):data.site.restaurantName;
 const tagline=isEn()?(en().tagline||data.site.tagline||""):(data.site.tagline||"");
 if($("brand")) $("brand").innerHTML=`<span class="brand-icon">🍴</span><div>${restaurantName}<small>${tagline}</small></div>`;
 if($("mobileBrand")) $("mobileBrand").innerHTML=`🍴 <div>${restaurantName}<small>${tagline}</small></div>`;
 const count=cart.reduce((s,x)=>s+x.qty,0);
 if($("cartCount")) $("cartCount").textContent=count;
 if($("mobileCartCount")) $("mobileCartCount").textContent=count;
 if($("langBtn")) $("langBtn").textContent=isEn()?"عربي":"ENGLISH";
 document.querySelectorAll("[data-i18n]").forEach(el=>{ el.textContent=t(el.getAttribute("data-ar")||el.textContent, el.dataset.i18n); });
 document.querySelectorAll("[data-ph]").forEach(el=>{ el.placeholder=t(el.getAttribute("data-ar")||el.placeholder, el.dataset.ph); });
}

async function initHome(){
 const local = HH_local ? HH_local() : null;
 if(local) data = local;
 else await ensureData();

 setupCommon();
 if($("heroTitle")) $("heroTitle").innerHTML="";
 if($("heroSubtitle")) $("heroSubtitle").textContent="";
 if($("heroPlate")) $("heroPlate").style.display="none";
 applySiteTheme();

 setTimeout(async ()=>{
   try{
     if(window.loadSiteDataOnline){
       const remote = FINAL_merge(FINAL_local()||data, await window.loadSiteDataOnline(window.RESTAURANT_DATA));
       data = HH_merge(data, remote);
       HH_save(data);
       applySiteTheme();
     }
   }catch(e){}
 },80);
}
async function initAbout(){
 await ensureData();setupCommon(); if($("aboutText")) $("aboutText").textContent=isEn()?(en().aboutText||data.site.aboutText||""):(data.site.aboutText||"");}
async function initLocation(){
 await ensureData();
 setupCommon();
 if($("locationText")) $("locationText").textContent=isEn()?(en().locationText||data.site.locationText||""):(data.site.locationText||"");
 if($("addressText")) $("addressText").textContent=isEn()?(en().address||data.site.address||""):(data.site.address||"");
 if($("mapLink")) $("mapLink").href=data.site.mapUrl||"https://maps.google.com";
}

function hassounHistoryLocalData(){
  try{
    const live = JSON.parse(localStorage.getItem("hassoun_admin_live_data") || "null");
    if(live && live.site) return live;
  }catch(e){}
  try{
    const full = JSON.parse(localStorage.getItem("hassoun_complete_data") || "null");
    if(full && full.site) return full;
  }catch(e){}
  try{
    const fast = JSON.parse(localStorage.getItem("hassoun_complete_data_fast_cache_v2") || "null");
    if(fast && fast.d && fast.d.site) return fast.d;
  }catch(e){}
  return null;
}

function hassounPickHistoryImage(h){
  const keys = ["image","imageUrl","src","photo","picture","url","img","thumbnail","thumb"];
  for(const k of keys){
    let v = String((h && h[k]) || "").trim();
    if(!v) continue;
    if(v.startsWith("images/")) continue;
    if(v.includes("source.unsplash.com")) continue;
    if(!v.startsWith("data:image") && /^[A-Za-z0-9+/=]+$/.test(v.slice(0,120)) && v.length > 300){
      v = "data:image/jpeg;base64," + v;
    }
    return v;
  }
  return "";
}


/* HISTORY VIDEO FIX: protect history images from late Firebase overwrite */
function H_HISTORY_img(h){
  const keys=["image","imageUrl","src","photo","picture","img","url","thumbnail","thumb"];
  for(const k of keys){
    let v=String((h&&h[k])||"").trim();
    if(!v) continue;
    if(v.startsWith("images/")) continue;
    if(v.includes("source.unsplash.com")) continue;
    if(!v.startsWith("data:image") && /^[A-Za-z0-9+/=]+$/.test(v.slice(0,120)) && v.length>300){
      v="data:image/jpeg;base64,"+v;
    }
    return v;
  }
  return "";
}
function H_HISTORY_items(d){
  const h=d&&d.site&&d.site.history;
  if(Array.isArray(h)) return h;
  if(h&&typeof h==="object") return Object.values(h);
  return [];
}
function H_HISTORY_count(d){ return H_HISTORY_items(d).filter(x=>H_HISTORY_img(x)).length; }
function H_HISTORY_local(){
  const keys=["hassoun_admin_live_data","hassoun_complete_data","hassoun_complete_data_cache_v3"];
  for(const k of keys){
    try{ const d=JSON.parse(localStorage.getItem(k)||"null"); if(d&&d.site) return d; }catch(e){}
  }
  try{ const f=JSON.parse(localStorage.getItem("hassoun_complete_data_fast_cache_v2")||"null"); if(f&&f.d&&f.d.site) return f.d; }catch(e){}
  return null;
}
function H_HISTORY_save(d){
  try{
    if(d&&d.site){
      localStorage.setItem("hassoun_admin_live_data",JSON.stringify(d));
      localStorage.setItem("hassoun_complete_data",JSON.stringify(d));
      localStorage.setItem("hassoun_complete_data_cache_v3",JSON.stringify(d));
      localStorage.setItem("hassoun_complete_data_fast_cache_v2",JSON.stringify({d:d,t:Date.now()}));
    }
  }catch(e){}
}
function H_HISTORY_merge(oldData,newData){
  if(!newData||!newData.site) return oldData||newData;
  if(!oldData||!oldData.site) return newData;
  const oldItems=H_HISTORY_items(oldData);
  let newItems=H_HISTORY_items(newData);
  if(H_HISTORY_count(oldData)>H_HISTORY_count(newData)){
    newData.site.history=oldItems;
    return newData;
  }
  newData.site.history=newItems.map((h,i)=>{
    const oi=H_HISTORY_img(oldItems[i]||{});
    const ni=H_HISTORY_img(h||{});
    if(oi&&!ni){ h.image=oi; h.imageUrl=oi; h.src=oi; h.photo=oi; h.picture=oi; }
    return h;
  });
  return newData;
}
function H_HISTORY_render(d){
  if(!d||!d.site) return;
  const site=d.site;
  const titleEl=document.getElementById("historyTitle");
  const introEl=document.getElementById("historyIntro")||document.getElementById("history");
  const grid=document.getElementById("historyGrid");
  if(titleEl) titleEl.textContent=site.historyTitle||"نبذة";
  if(introEl) introEl.textContent=site.historyIntro||"";
  if(!grid) return;
  const items=H_HISTORY_items(d);
  grid.innerHTML=items.map(h=>{
    const img=H_HISTORY_img(h);
    const title=h.title||h.titleEn||"";
    const details=h.details||h.detailsEn||h.desc||h.text||"";
    return `<div class="history-card ${img?"has-image":"no-image"}">
      ${img?`<div class="history-image-box"><img class="history-img" src="${img}" alt="${title}" loading="eager" decoding="async"></div>`:""}
      <div class="history-body"><h3>${title}</h3><p>${details}</p></div>
    </div>`;
  }).join("");
}


/* FINAL HISTORY IMAGE DISPLAY */
function FINAL_HISTORY_local(){
  for(const k of ["hassoun_admin_live_data","hassoun_complete_data","hassoun_complete_data_cache_v3"]){
    try{
      const d=JSON.parse(localStorage.getItem(k)||"null");
      if(d&&d.site) return d;
    }catch(e){}
  }
  try{
    const f=JSON.parse(localStorage.getItem("hassoun_complete_data_fast_cache_v2")||"null");
    if(f&&f.d&&f.d.site) return f.d;
  }catch(e){}
  return window.RESTAURANT_DATA || null;
}
function FINAL_HISTORY_img(h){
  const keys=["image","imageUrl","src","photo","picture","img","url","thumbnail","thumb"];
  for(const k of keys){
    let v=String((h&&h[k])||"").trim();
    if(!v) continue;
    if(v.startsWith("images/")) continue;
    if(v.includes("source.unsplash.com")) continue;
    if(!v.startsWith("data:image") && /^[A-Za-z0-9+/=]+$/.test(v.slice(0,120)) && v.length>300){
      v="data:image/jpeg;base64,"+v;
    }
    return v;
  }
  return "";
}
function FINAL_HISTORY_items(d){
  const h=d&&d.site&&d.site.history;
  if(Array.isArray(h)) return h;
  if(h&&typeof h==="object") return Object.values(h);
  return [];
}
function FINAL_HISTORY_render(d){
  if(!d||!d.site) return;
  const site=d.site||{};
  const title=document.getElementById("historyTitle");
  const intro=document.getElementById("historyIntro")||document.getElementById("history");
  const grid=document.getElementById("historyGrid");
  if(title) title.textContent=site.historyTitle||"نبذة";
  if(intro) intro.textContent=site.historyIntro||"";
  if(!grid) return;
  const items=FINAL_HISTORY_items(d);
  grid.innerHTML=items.map(h=>{
    const img=FINAL_HISTORY_img(h);
    const t=h.title||h.titleEn||"";
    const details=h.details||h.detailsEn||h.desc||h.text||"";
    return `<div class="history-card ${img?"has-image":"no-image"}">
      ${img?`<div class="history-image-box"><img class="history-img" src="${img}" alt="${t}" loading="eager" decoding="async"></div>`:""}
      <div class="history-body"><h3>${t}</h3><p>${details}</p></div>
    </div>`;
  }).join("");
}

async function initHistory(){
  let local=FINAL_HISTORY_local ? FINAL_HISTORY_local() : null;
  if(local) FINAL_HISTORY_render(local);

  try{
    if(window.loadSiteDataOnline){
      const latest=await window.loadSiteDataOnline(window.RESTAURANT_DATA);
      if(latest&&latest.site){
        data=latest;
        FINAL_HISTORY_render(data);
        return;
      }
    }
  }catch(e){}

  if(local){ data=local; FINAL_HISTORY_render(data); }
}

function setupOrderRequiredFields(){
 const reqs = [
   ["name", isEn()?"Customer name *":"اسم الزبون *"],
   ["phone", isEn()?"Phone number *":"رقم الهاتف *"],
   ["notes", isEn()?"Notes":"الملاحظات"]
 ];
 reqs.forEach(([id, ph])=>{
   const el = $(id);
   if(el){
     el.placeholder = ph;
     if(id !== "notes") el.setAttribute("required","required");
   }
 });
}

async function initOrder(){
 const local = getImageSafeData ? getImageSafeData() : null;
 if(local) data = local;
 if(!data || !Array.isArray(data.categories) || !data.categories.length) data = window.RESTAURANT_DATA;
 applyRequiredDefaults();
 DATA_READY = true;
 setupCommon();
 if(typeof setupOrderRequiredFields==="function") setupOrderRequiredFields();
 if(typeof renderDeliveryAreas==="function") renderDeliveryAreas();
 renderTabs();
 renderItems();
 renderCart();
}
async function initFeedback(){
 await ensureData();
 setupCommon();
 renderFeedbackForm();
}

function getFeedbackSections(){
 const defaults = [
   {id:'food', icon:'🍴', name:'الطعام', nameEn:'Food'},
   {id:'service', icon:'🛎️', name:'الخدمة', nameEn:'Service'},
   {id:'captain', icon:'👨‍🍳', name:'الكابتن', nameEn:'Captain'},
   {id:'vibe', icon:'🙂', name:'الأجواء', nameEn:'Atmosphere'}
 ];
 const s = data && data.site && Array.isArray(data.site.feedbackSections) ? data.site.feedbackSections.filter(x=>x && x.name) : [];
 return s.length ? s : defaults;
}
function getFeedbackOptions(){
 let opts = data && data.site ? (data.site.feedbackOptions || []) : [];
 if(typeof opts === "string") opts = opts.split(",");
 opts = Array.isArray(opts) ? opts.map(x=>String(x).trim()).filter(Boolean) : [];
 return opts.length ? opts : ['رديء','متوسط','جيد','جيد جداً','ممتاز'];
}
function renderFeedbackForm(){
 const grid=$('rateGrid');
 if(!grid) return;
 const sections=getFeedbackSections();
 const options=getFeedbackOptions();
 grid.innerHTML=sections.map(sec=>`
  <div class="rate-card rating-box">
    <div class="icon">${sec.icon||'⭐'}</div>
    <h3>${isEn()?(sec.nameEn||sec.name):sec.name}</h3>
    <div class="rate-options">
      ${options.map(opt=>`<button type="button" onclick="setRate('${sec.id}','${String(opt).replace(/'/g,"\'")}',this)">${opt}</button>`).join('')}
    </div>
  </div>`).join('');
}

function renderTabs(){
 if(!$("tabs"))return;
 $("tabs").innerHTML=(data.categories||[]).map(c=>`
   <button class="tab ${c.id===active?'active':''}" onclick="active='${c.id}';renderTabs();renderItems()">${catName(c)}</button>
 `).join("");
}

function renderItems(){
 if(!$("items")) return;
 const c=(data.categories||[]).find(x=>x.id===active)||(data.categories||[])[0];
 if(!c){ $("items").innerHTML="<div class='muted'>المنيو غير موجود</div>"; return; }

 $("items").innerHTML=(c.items||[]).map(i=>{
   const q=(cart.find(x=>x.id===i.id)||{}).qty||0;
   let img=String(i.image||"").trim();
   if(img.startsWith("images/") || img.includes("source.unsplash.com")) img="";
   return `
   <div class="card ${img ? "has-image" : "no-image"}">
     ${img ? `<div class="item-img-wrap"><img src="${img}" alt="${itemName(i)}" loading="lazy" decoding="async">${q>0?`<span class="item-count">${q}</span>`:''}</div>` : ``}
     <div class="card-body">
       <h3>${itemName(i)}</h3>
       <div class="muted">${itemDesc(i)}</div>
       <div class="price">${money(i.price)}</div>
       <div class="item-actions">
         ${q>0 ? `<div class="item-counter"><button type="button" onclick="addCart('${i.id}')">+</button><b>${q}</b><button type="button" onclick="decreaseItem('${i.id}')">-</button></div>` : `<button type="button" class="add-plus" onclick="addCart('${i.id}')">+</button>`}
       </div>
     </div>
   </div>`;
 }).join("");
}

function addCart(id){
 const i=allItems().find(x=>x.id===id);
 if(!i)return;
 const f=cart.find(x=>x.id===id);
 if(f) f.qty++;
 else cart.push({id:i.id,name:i.name,nameEn:i.nameEn||i.name,price:+i.price,qty:1});
 saveCart();
 setupCommon();
 renderCart();
 renderItems();
}

function decreaseItem(id){
 const f=cart.find(x=>x.id===id);
 if(!f)return;
 f.qty--;
 if(f.qty<=0) cart=cart.filter(x=>x.id!==id);
 saveCart();
 setupCommon();
 renderCart();
 renderItems();
}

function qty(id,d){
 if(d>0) return addCart(id);
 return decreaseItem(id);
}

function total(){return cart.reduce((s,x)=>s+x.price*x.qty,0)}
function updateMobileConfirmBar(){
 const btn=document.querySelector(".mobile-confirm-bar .btn");
 if(!btn) return;
 const count=cart.reduce((s,x)=>s+x.qty,0);
 btn.textContent = count ? `تأكيد الطلب (${count}) - ${money(total())}` : "تأكيد الطلب";
 btn.disabled = !count;
}


function renderCart(){
 if(!$("cartItems"))return;
 $("cartItems").innerHTML=cart.length?cart.map(x=>`
   <div class="cart-row">
     <div><b>${isEn()?(x.nameEn||x.name):x.name}</b><div class="muted">${money(x.price)} × ${x.qty}</div></div>
     <div class="qty">
       <button type="button" onclick="addCart('${x.id}')">+</button>
       <b>${x.qty}</b>
       <button type="button" onclick="decreaseItem('${x.id}')">-</button>
       <button type="button" class="x" onclick="removeItem('${x.id}')">×</button>
     </div>
   </div>`).join(""):`<div class='muted'>${t('السلة فارغة','emptyCart')}</div>`;
 const fee=deliveryFee();
 const area=getSelectedDeliveryArea();
 if($('total')){
   if($('deliveryArea')){
     $('total').innerHTML = `
       <div>${isEn()?"Invoice amount":"مبلغ الفاتورة"}: ${money(total())}</div>
       <div>${isEn()?"Delivery":"مبلغ التوصيل"}${area?` - ${isEn()?(area.nameEn||area.name):area.name}`:''}: ${money(fee)}</div>
       <div><b>${isEn()?"Grand total":"المجموع الكلي"}: ${money(grandTotal())}</b></div>`;
   }else{
     $('total').innerHTML = `<div><b>${isEn()?"Invoice amount":"مبلغ الفاتورة"}: ${money(total())}</b></div>`;
   }
 }
 updateMobileConfirmBar();
}

function removeItem(id){
 cart=cart.filter(x=>x.id!==id);
 saveCart();
 setupCommon();
 renderCart();
 renderItems();
}

function getGPS(){
 if(!navigator.geolocation)return alert(isEn()?"GPS is not supported":"GPS غير مدعوم");
 navigator.geolocation.getCurrentPosition(p=>{
   $("location").value=`https://maps.google.com/?q=${p.coords.latitude},${p.coords.longitude}`;
 },()=>alert(isEn()?"Location permission denied":"لم يتم السماح بالموقع"));
}


function buildOrderMessage(name, phone, notes, selectedArea){
 const fee = deliveryFee();
 const lines = cart.map(x=>`- ${isEn()?(x.nameEn||x.name):x.name} × ${x.qty} = ${money(x.price*x.qty)}`).join("\n");
 const areaName = selectedArea ? (isEn()?(selectedArea.nameEn||selectedArea.name):selectedArea.name) : "-";
 return isEn()
 ? `New order from ${en().restaurantName||data.site.restaurantName}

Customer: ${name}
Phone: ${phone||"-"}
Delivery area: ${areaName}
Notes: ${notes||"-"}

Order:
${lines}

Items total: ${money(total())}
Delivery: ${money(fee)}
Grand total: ${money(grandTotal())}`
 : `طلب جديد من ${data.site.restaurantName}

الزبون: ${name}
الهاتف: ${phone||"-"}
منطقة التوصيل: ${areaName}
الملاحظات: ${notes||"-"}

الطلب:
${lines}

مجموع الطلبات: ${money(total())}
مبلغ التوصيل: ${money(fee)}
المجموع الكلي: ${money(grandTotal())}`;
}

function showOrderConfirmModal({name, phone, notes, selectedArea, msg, orderWhatsapp, orderData}){
 const old=document.getElementById("orderConfirmModal");
 if(old) old.remove();
 const areaName = selectedArea ? (isEn()?(selectedArea.nameEn||selectedArea.name):selectedArea.name) : "-";
 const itemsHtml = cart.map(x=>`
   <div class="confirm-row">
     <span>${isEn()?(x.nameEn||x.name):x.name} × ${x.qty}</span>
     <b>${money(x.price*x.qty)}</b>
   </div>`).join("");
 const modal=document.createElement("div");
 modal.id="orderConfirmModal";
 modal.className="order-confirm-backdrop";
 modal.innerHTML=`
  <div class="order-confirm-box">
    <h2>${isEn()?"Confirm invoice":"تأكيد الفاتورة"}</h2>
    <p class="confirm-muted">${isEn()?"Review the invoice before sending to WhatsApp.":"راجع مبلغ الفاتورة قبل الإرسال إلى واتساب."}</p>
    <div class="confirm-customer">
      <div><b>${isEn()?"Name":"الاسم"}:</b> ${name}</div>
      <div><b>${isEn()?"Phone":"الهاتف"}:</b> ${phone || "-"}</div>
      <div><b>${isEn()?"Delivery area":"منطقة التوصيل"}:</b> ${areaName}</div>
    </div>
    <div class="confirm-items">${itemsHtml}</div>
    <div class="confirm-total">
      <div><span>${isEn()?"Invoice amount":"مبلغ الفاتورة"}</span><b>${money(total())}</b></div>
      <div><span>${isEn()?"Delivery fee":"مبلغ التوصيل"}</span><b>${money(deliveryFee())}</b></div>
      <div class="grand"><span>${isEn()?"Final total":"المجموع النهائي"}</span><b>${money(grandTotal())}</b></div>
    </div>
    <div class="confirm-actions">
      <button type="button" class="btn secondary" id="cancelOrderConfirm">${isEn()?"Back":"رجوع"}</button>
      <button type="button" class="btn" id="sendOrderConfirm">${isEn()?"Send WhatsApp":"إرسال واتساب"}</button>
    </div>
  </div>`;
 document.body.appendChild(modal);
 document.body.classList.add("modal-open");
 document.getElementById("cancelOrderConfirm").onclick=()=>{
   modal.remove(); document.body.classList.remove("modal-open");
 };
 document.getElementById("sendOrderConfirm").onclick=()=>{
   const btn=document.getElementById("sendOrderConfirm");
   if(btn){ btn.disabled=true; btn.textContent=isEn()?"Opening WhatsApp...":"جاري فتح واتساب..."; }

   // فتح واتساب فوراً بدون انتظار حفظ الطلب
   const opened = openWhatsapp(orderWhatsapp, msg);
   if(!opened){
     if(btn){ btn.disabled=false; btn.textContent=isEn()?"Send WhatsApp":"إرسال واتساب"; }
     return;
   }

   // تفريغ السلة وإغلاق النافذة فوراً حتى لا يشعر الزبون بالبطء
   const orderToSave = JSON.parse(JSON.stringify(orderData));
   cart=[];
   saveCart();
   try{sessionStorage.removeItem(CART_KEY);localStorage.removeItem(CART_KEY);}catch(e){}
   setupCommon();
   renderCart();
   renderItems();
   modal.remove();
   document.body.classList.remove("modal-open");

   // حفظ الطلب بلوحة التحكم بالخلفية بدون تعطيل واتساب
   setTimeout(()=>{
     try{
       const localOrders=JSON.parse(localStorage.getItem("hassoun_orders_pending")||"[]");
       localOrders.push(orderToSave);
       localStorage.setItem("hassoun_orders_pending",JSON.stringify(localOrders));
     }catch(e){}

     if(window.saveOrderOnline){
       Promise.resolve(saveOrderOnline(orderToSave)).then(()=>{
         try{ localStorage.removeItem("hassoun_orders_pending"); }catch(e){}
       }).catch(e=>console.warn("Order background save failed", e));
     }else{
       try{
         const orders=JSON.parse(localStorage.getItem("hassoun_orders")||"[]");
         orders.push(orderToSave);
         localStorage.setItem("hassoun_orders",JSON.stringify(orders));
       }catch(e){}
     }
   }, 20);
 };
}


function goCheckout(){
 if(!cart.length) loadCart();
 if(!cart.length) return alert(isEn()?"Add items to cart first":"أضف أكلات للسلة أولاً");
 saveCart();
 window.location.href="checkout.html";
}

async function initCheckout(){
 await ensureData();
 loadCart();
 setupCommon();
 renderCheckoutCart();
 renderDeliveryAreas();
 renderCart();
}

function renderCheckoutCart(){
 const box=document.getElementById("checkoutItems");
 if(!box) return;
 box.innerHTML = cart.length ? cart.map(x=>`
   <div class="cart-row">
     <div><b>${isEn()?(x.nameEn||x.name):x.name}</b><div class="muted">${money(x.price)} × ${x.qty}</div></div>
     <b>${money(x.price*x.qty)}</b>
   </div>`).join("") : `<div class='muted'>${t('السلة فارغة','emptyCart')}</div>`;
}

function updateCheckoutTotals(){
 renderCart();
}

async function sendOrder(){
 loadCart();
 renderDeliveryAreas();
 renderCart();

 if(!cart.length)return alert(isEn()?"Add items to the cart":"أضف أكلات للسلة");

 const name=$("name").value.trim();
 const phone=$("phone").value.trim();
 const notes=$("notes").value.trim();
 const selectedArea=getSelectedDeliveryArea();
 const fee=deliveryFee();

 if(!name){
   $("name").focus();
   return alert(isEn()?"Write customer name":"اكتب اسم الزبون");
 }
 if(!phone){
   $("phone").focus();
   return alert(isEn()?"Write phone number":"اكتب رقم الهاتف");
 }
 if(!selectedArea){
   if($("deliveryArea")) $("deliveryArea").focus();
   return alert(isEn()?"Choose delivery area":"اختر منطقة التوصيل");
 }

 const orderWhatsapp = data && data.site ? data.site.orderWhatsapp : "";
 if(!cleanWhatsappNumber(orderWhatsapp)){
   alert(isEn()?"Order WhatsApp number is missing in admin panel":"رقم واتساب الطلبات غير موجود في لوحة التحكم");
   return;
 }

 const msg = buildOrderMessage(name, phone, notes, selectedArea);
 const orderData={
   date:new Date().toLocaleString(),
   name, phone,
   deliveryArea:selectedArea||null,
   deliveryFee:fee,
   notes,
   items:[...cart],
   itemsTotal:total(),
   total:grandTotal(),
   grandTotal:grandTotal(),
   message:msg
 };

 // في الهاتف والكمبيوتر: يظهر للزبون مبلغ الفاتورة والتوصيل قبل واتساب
 showOrderConfirmModal({name, phone, notes, selectedArea, msg, orderWhatsapp, orderData});
}

function setRate(part,val,btn){
 rate[part]=val;
 [...btn.parentElement.querySelectorAll("button")].forEach(b=>b.classList.remove("active"));
 btn.classList.add("active");
}

async function sendFeedback(){
 const name=$('fbName').value.trim(),phone=$('fbPhone').value.trim(),comment=$('fbComment').value.trim();
 const feedbackWhatsapp = data && data.site ? data.site.feedbackWhatsapp : "";
 if(!cleanWhatsappNumber(feedbackWhatsapp)){
   alert(isEn()?"Feedback WhatsApp number is missing in admin panel":"رقم واتساب التقييم غير موجود في لوحة التحكم");
   return;
 }
 const sections=getFeedbackSections();
 const ratingLines=sections.map(sec=>`${isEn()?(sec.nameEn||sec.name):sec.name}: ${rate[sec.id]||'-'}`).join("\n");
 const msg=isEn()
 ?`New feedback\nName: ${name||"-"}\nPhone: ${phone||"-"}\n${ratingLines}\nComment: ${comment||"-"}`
 :`تقييم جديد\nالاسم: ${name||"-"}\nالهاتف: ${phone||"-"}\n${ratingLines}\nالتعليق: ${comment||"-"}`;
 const feedbackData={date:new Date().toLocaleString(),name,phone,comment,ratings:{...rate},message:msg};
 if(window.saveFeedbackOnline){ await saveFeedbackOnline(feedbackData); }
 else{
   const list=JSON.parse(localStorage.getItem("hassoun_feedback")||"[]");
   list.push(feedbackData);
   localStorage.setItem("hassoun_feedback",JSON.stringify(list));
 }
 openWhatsapp(feedbackWhatsapp, msg);
}

function toggleLang(){
 lang=isEn()?"ar":"en";
 localStorage.setItem("hassoun_lang",lang);
 location.reload();
}





async function initMenu(){
  // منع كسر الموقع إذا الصفحة لا تحتوي منيو منفصل
  return true;
}



document.addEventListener('DOMContentLoaded', ()=>{
  setTimeout(()=>{
    const notes = document.getElementById('notes');
    const location = document.getElementById('location');
    if(notes && location && notes.parentNode){
      notes.parentNode.insertAdjacentElement('afterend', location);
    }
  },300);
});


document.addEventListener('DOMContentLoaded', ()=>{
  setTimeout(()=>{
    const name = document.getElementById('name');
    const phone = document.getElementById('phone');
    const notes = document.getElementById('notes');
    const location = document.getElementById('location');
    const sendBtn = document.querySelector('.send-order-btn,.order-send-btn,#sendOrder,.send-btn');

    if(name && phone && notes && location){
      const parent = name.parentNode;

      parent.appendChild(name);
      parent.appendChild(phone);
      parent.appendChild(location);
      parent.appendChild(notes);

      if(sendBtn){
        parent.appendChild(sendBtn);
      }
    }
  },500);
});


window.addEventListener('load',()=>{
  if(window.requestIdleCallback){
    requestIdleCallback(()=>{
      try{
        document.querySelectorAll('img').forEach(img=>{
          if(img.decode) img.decode().catch(()=>{});
        });
      }catch(e){}
    });
  }
});


// Realtime sync disabled to prevent old Firebase data from removing menu images.


/* UNIFIED UI STABILIZER */
window.__HASSOUN_UNIFIED_SYNC__ = true;

setTimeout(function(){
  try{
    if(typeof applySiteTheme === "function") applySiteTheme();
  }catch(e){}
},500);


/* FINAL LOCK UI */
setTimeout(function(){
  try{
    if(typeof applySiteTheme === "function"){
      applySiteTheme();
    }
  }catch(e){}
},1200);


/* FINAL READ LATEST SAVED DATA */
(function(){
  function latest(){
    try{ const d=JSON.parse(localStorage.getItem("hassoun_admin_live_data")||"null"); if(d&&d.site) return d; }catch(e){}
    try{ const d=JSON.parse(localStorage.getItem("hassoun_complete_data")||"null"); if(d&&d.site) return d; }catch(e){}
    return null;
  }
  const d = latest();
  if(d){
    window.RESTAURANT_DATA = d;
    try{ if(typeof data !== "undefined") data = d; }catch(e){}
  }
})();
