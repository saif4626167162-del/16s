(function(){
  const KEYS = [
    "hassoun_admin_live_data",
    "hassoun_complete_data",
    "hassoun_complete_data_cache_v3",
    "hassoun_complete_data_fast_cache_v2"
  ];

  function now(){ return Date.now(); }

  function fromFastCache(){
    try{
      const f = JSON.parse(localStorage.getItem("hassoun_complete_data_fast_cache_v2") || "null");
      if(f && f.d && f.d.site) return f.d;
    }catch(e){}
    return null;
  }

  function readLocal(){
    for(const k of ["hassoun_admin_live_data","hassoun_complete_data","hassoun_complete_data_cache_v3"]){
      try{
        const d = JSON.parse(localStorage.getItem(k) || "null");
        if(d && d.site) return d;
      }catch(e){}
    }
    return fromFastCache() || window.RESTAURANT_DATA || {site:{},categories:[]};
  }

  function writeLocal(d){
    if(!d) d = {};
    d.site = d.site || {};
    d.categories = Array.isArray(d.categories) ? d.categories : [];
    d.site.updatedAt = now();
    d.site.syncVersion = "final-admin-site-sync";
    try{
      localStorage.setItem("hassoun_admin_live_data", JSON.stringify(d));
      localStorage.setItem("hassoun_complete_data", JSON.stringify(d));
      localStorage.setItem("hassoun_complete_data_cache_v3", JSON.stringify(d));
      localStorage.setItem("hassoun_complete_data_fast_cache_v2", JSON.stringify({d:d,t:now()}));
    }catch(e){ console.warn("local write failed", e); }
    window.RESTAURANT_DATA = d;
    try{ if(typeof data !== "undefined") data = d; }catch(e){}
    return d;
  }

  function img(v){
    v = String(v || "").trim();
    if(!v) return "";
    if(v.startsWith("images/")) return "";
    if(v.includes("source.unsplash.com")) return "";
    return v;
  }

  function mergeKeepImages(base, incoming){
    if(!incoming || !incoming.site) return base || incoming;
    if(!base || !base.site) return incoming;

    // Keep newer data normally, but never lose images already present locally.
    const local = JSON.parse(JSON.stringify(base));
    const remote = JSON.parse(JSON.stringify(incoming));

    // Hero
    const lHero = img(local.site.heroImage || local.site.heroBackground);
    const rHero = img(remote.site.heroImage || remote.site.heroBackground);
    if(lHero && !rHero){
      remote.site.heroImage = lHero;
      remote.site.heroBackground = lHero;
    }

    // History
    const lHist = Array.isArray(local.site.history) ? local.site.history : [];
    const rHist = Array.isArray(remote.site.history) ? remote.site.history : [];
    remote.site.history = (rHist.length ? rHist : lHist).map((h,i)=>{
      const old = lHist[i] || {};
      const oi = img(old.image || old.imageUrl || old.src || old.photo || old.picture);
      const ni = img(h.image || h.imageUrl || h.src || h.photo || h.picture);
      if(oi && !ni){
        h.image=oi; h.imageUrl=oi; h.src=oi; h.photo=oi; h.picture=oi;
      }
      return h;
    });

    // Menu item images by item id
    try{
      const map = {};
      (local.categories||[]).forEach(c=>(c.items||[]).forEach(it=>{
        if(it && it.id && img(it.image)) map[it.id] = it.image;
      }));
      (remote.categories||[]).forEach(c=>(c.items||[]).forEach(it=>{
        if(it && it.id && !img(it.image) && map[it.id]) it.image = map[it.id];
      }));
    }catch(e){}

    return remote;
  }

  async function saveCloud(d){
    d = writeLocal(d);
    try{
      if(window.db){
        await window.db.collection("settings").doc("main").set(d,{merge:false});
        return true;
      }
    }catch(e){ console.warn("firebase direct save failed", e); }

    return false;
  }

  async function loadCloud(){
    let local = readLocal();
    if(window.db){
      try{
        const ref = window.db.collection("settings").doc("main");
        const snap = await ref.get({source:"server"}).catch(()=>ref.get());
        if(snap.exists){
          const remote = snap.data() || {};
          const lu = Number((local && local.site && local.site.updatedAt) || 0);
          const ru = Number((remote && remote.site && remote.site.updatedAt) || 0);
          let chosen = ru >= lu ? remote : local;
          chosen = mergeKeepImages(local, chosen);
          writeLocal(chosen);
          if(lu > ru) await ref.set(local,{merge:false});
          return chosen;
        }else{
          await ref.set(local,{merge:false});
          return local;
        }
      }catch(e){ console.warn("firebase load failed", e); }
    }
    return local;
  }

  function collectFromAdminDom(){
    let d = window.adminData || readLocal();
    d.site = d.site || {};
    d.categories = Array.isArray(d.categories) ? d.categories : [];

    // Common IDs if present
    const pairs = [
      ["restaurantName","restaurantName"],
      ["orderWhatsapp","orderWhatsapp"],
      ["feedbackWhatsapp","feedbackWhatsapp"],
      ["aboutText","aboutText"],
      ["locationText","locationText"],
      ["mapUrl","mapUrl"],
      ["heroImageAdmin","heroImage"],
      ["heroBackgroundAdmin","heroBackground"],
      ["historyTitleAdmin","historyTitle"],
      ["historyIntroAdmin","historyIntro"]
    ];
    pairs.forEach(([id,key])=>{
      const el = document.getElementById(id);
      if(el) d.site[key] = el.value;
    });

    // History panel rows
    const rows = Array.from(document.querySelectorAll(".history-admin-item"));
    if(rows.length){
      d.site.history = d.site.history || [];
      rows.forEach((row,i)=>{
        d.site.history[i] = d.site.history[i] || {};
        const fields = Array.from(row.querySelectorAll("input.admin-input:not([type='file']), textarea.admin-input"));
        if(fields[0]) d.site.history[i].title = fields[0].value;
        if(fields[1]) d.site.history[i].details = fields[1].value;
        if(fields[2] && fields[2].value){
          const v = fields[2].value;
          d.site.history[i].image = v;
          d.site.history[i].imageUrl = v;
          d.site.history[i].src = v;
        }
      });
    }

    window.adminData = d;
    return d;
  }

  function compress(file, max, cb){
    const r = new FileReader();
    r.onload = e=>{
      const im = new Image();
      im.onload = ()=>{
        let w=im.width, h=im.height, m=max||700;
        if(w>h && w>m){ h=Math.round(h*m/w); w=m; }
        else if(h>m){ w=Math.round(w*m/h); h=m; }
        const c=document.createElement("canvas");
        c.width=w; c.height=h;
        c.getContext("2d").drawImage(im,0,0,w,h);
        cb(c.toDataURL("image/jpeg",0.72));
      };
      im.onerror = ()=>cb(e.target.result);
      im.src = e.target.result;
    };
    r.readAsDataURL(file);
  }

  // Public API used by admin/app
  window.hassounSyncReadLocal = readLocal;
  window.hassounSyncWriteLocal = writeLocal;
  window.hassounSyncSaveCloud = saveCloud;
  window.hassounSyncLoadCloud = loadCloud;

  window.saveSiteDataOnline = async function(d){ return await saveCloud(d); };
  window.loadSiteDataOnline = async function(defaultData){
    const d = await loadCloud();
    return d || defaultData || window.RESTAURANT_DATA;
  };

  window.saveAdminData = async function(options){
    options = options || {};
    const d = collectFromAdminDom();
    await saveCloud(d);
    if(options.silent !== true) alert("✅ تم الحفظ وتطبيقه بالموقع");
    if(options.rerender === true && typeof renderAdmin === "function") renderAdmin();
    return true;
  };

  window.hassounForceSaveAdmin = window.saveAdminData;

  // Add/delete functions, ensure they persist.
  window.addCategory = function(){
    const d = collectFromAdminDom();
    d.categories.push({id:(typeof uid==="function"?uid("cat_"):"cat_"+now()),name:"صنف جديد",nameEn:"New Category",items:[]});
    writeLocal(d); saveCloud(d);
    if(typeof renderMenu==="function") renderMenu();
  };

  window.addItem = function(ci){
    const d = collectFromAdminDom();
    d.categories[ci] = d.categories[ci] || {items:[]};
    d.categories[ci].items = d.categories[ci].items || [];
    d.categories[ci].items.push({id:(typeof uid==="function"?uid("item_"):"item_"+now()),name:"مادة جديدة",nameEn:"New Item",desc:"",descEn:"",price:0,image:""});
    writeLocal(d); saveCloud(d);
    if(typeof renderMenu==="function") renderMenu();
  };

  window.deleteCategory = function(i){
    const d = collectFromAdminDom();
    if(confirm("حذف الصنف؟")){
      d.categories.splice(i,1);
      writeLocal(d); saveCloud(d);
      if(typeof renderMenu==="function") renderMenu();
    }
  };

  window.deleteItem = function(ci,ii){
    const d = collectFromAdminDom();
    if(confirm("حذف المادة؟")){
      if(d.categories[ci] && d.categories[ci].items) d.categories[ci].items.splice(ii,1);
      writeLocal(d); saveCloud(d);
      if(typeof renderMenu==="function") renderMenu();
    }
  };

  window.addHistoryItemFixed = function(){
    const d = collectFromAdminDom();
    d.site.history = Array.isArray(d.site.history) ? d.site.history : [];
    d.site.history.push({title:"عنوان جديد",details:"",image:"",imageUrl:"",src:""});
    writeLocal(d); saveCloud(d);
    if(typeof renderHistoryAdminFixed==="function") renderHistoryAdminFixed();
  };

  window.deleteHistoryItemFixed = function(i){
    const d = collectFromAdminDom();
    d.site.history = Array.isArray(d.site.history) ? d.site.history : [];
    d.site.history.splice(i,1);
    writeLocal(d); saveCloud(d);
    if(typeof renderHistoryAdminFixed==="function") renderHistoryAdminFixed();
  };

  window.readImageToField = function(input, fieldId){
    const file=input.files && input.files[0];
    if(!file) return;
    compress(file,900,async dataUrl=>{
      const d=collectFromAdminDom();
      const el=document.getElementById(fieldId);
      if(el) el.value=dataUrl;
      if(String(fieldId).toLowerCase().includes("hero")){
        d.site.heroImage=dataUrl; d.site.heroBackground=dataUrl;
      }
      await saveCloud(d);
      if(typeof renderAppearancePreview==="function") renderAppearancePreview();
      alert("✅ تم حفظ الصورة وتطبيقها بالموقع");
    });
  };

  window.readItemImageToData = function(input,ci,ii){
    const file=input.files && input.files[0];
    if(!file) return;
    compress(file,650,async dataUrl=>{
      const d=collectFromAdminDom();
      d.categories[ci]=d.categories[ci]||{items:[]};
      d.categories[ci].items=d.categories[ci].items||[];
      d.categories[ci].items[ii]=d.categories[ci].items[ii]||{};
      d.categories[ci].items[ii].image=dataUrl;
      await saveCloud(d);
      if(typeof renderMenu==="function") renderMenu();
      alert("✅ تم حفظ صورة المنيو وتطبيقها بالموقع");
    });
  };

  window.readHistoryImageToData =
  window.readHistoryImageToDataFixed =
  window.hassounSaveHistoryImageFinal = function(input,i){
    const file=input.files && input.files[0];
    if(!file) return;
    compress(file,650,async dataUrl=>{
      const d=collectFromAdminDom();
      d.site.history=Array.isArray(d.site.history)?d.site.history:[];
      d.site.history[i]=d.site.history[i]||{};
      d.site.history[i].image=dataUrl;
      d.site.history[i].imageUrl=dataUrl;
      d.site.history[i].src=dataUrl;
      d.site.history[i].photo=dataUrl;
      d.site.history[i].picture=dataUrl;
      await saveCloud(d);
      if(typeof renderHistoryAdminFixed==="function") renderHistoryAdminFixed();
      else if(typeof renderHistoryAdmin==="function") renderHistoryAdmin();
      alert("✅ تم حفظ صورة النبذة وتطبيقها بالموقع");
    });
  };

  window.hassounHistorySaveLink = async function(i,val){
    const d=collectFromAdminDom();
    d.site.history=Array.isArray(d.site.history)?d.site.history:[];
    d.site.history[i]=d.site.history[i]||{};
    d.site.history[i].image=val||"";
    d.site.history[i].imageUrl=val||"";
    d.site.history[i].src=val||"";
    await saveCloud(d);
  };

  // Update local immediately, cloud after a short pause.
  let timer=null;
  document.addEventListener("change", e=>{
    try{
      if(document.getElementById("adminContent") && (e.target.matches("input") || e.target.matches("textarea") || e.target.matches("select"))){
        const d=collectFromAdminDom();
        writeLocal(d);
        clearTimeout(timer);
        timer=setTimeout(()=>saveCloud(collectFromAdminDom()),700);
      }
    }catch(err){}
  }, false);

  document.addEventListener("input", e=>{
    try{
      if(document.getElementById("adminContent") && (e.target.matches("input") || e.target.matches("textarea") || e.target.matches("select"))){
        writeLocal(collectFromAdminDom());
      }
    }catch(err){}
  }, false);

  // On site pages, load unified data and apply.
  setTimeout(async ()=>{
    try{
      const d=await loadCloud();
      if(d){
        window.RESTAURANT_DATA=d;
        try{ if(typeof data!=="undefined") data=d; }catch(e){}
        try{ if(typeof applySiteTheme==="function") applySiteTheme(); }catch(e){}
        try{ if(document.getElementById("historyGrid") && typeof initHistory==="function") initHistory(); }catch(e){}
        try{ if(document.getElementById("tabs") && typeof renderItems==="function"){ renderTabs(); renderItems(); } }catch(e){}
      }
    }catch(e){}
  },300);

  console.log("✅ Hassoun final unified admin-site sync loaded");
})();