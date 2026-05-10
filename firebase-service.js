
/* UNIFIED SYNC SYSTEM */
window.HASSOUN_SYNC_VERSION = 7;

function unifiedLocalData(){
  const keys = [
    "hassoun_admin_live_data",
    "hassoun_complete_data",
    "hassoun_complete_data_cache_v3"
  ];

  for(const k of keys){
    try{
      const d = JSON.parse(localStorage.getItem(k)||"null");
      if(d && d.site) return d;
    }catch(e){}
  }

  try{
    const f = JSON.parse(localStorage.getItem("hassoun_complete_data_fast_cache_v2")||"null");
    if(f && f.d && f.d.site) return f.d;
  }catch(e){}

  return null;
}

function unifiedSaveLocal(data){
  if(!data || !data.site) return;
  try{
    localStorage.setItem("hassoun_admin_live_data", JSON.stringify(data));
    localStorage.setItem("hassoun_complete_data", JSON.stringify(data));
    localStorage.setItem("hassoun_complete_data_cache_v3", JSON.stringify(data));
    localStorage.setItem("hassoun_complete_data_fast_cache_v2", JSON.stringify({d:data,t:Date.now()}));
  }catch(e){}
}

function unifiedImage(v){
  v = String(v||"").trim();
  if(!v) return "";
  if(v.startsWith("images/")) return "";
  if(v.includes("source.unsplash.com")) return "";
  return v;
}

function unifiedMerge(local, remote){
  if(!remote || !remote.site) return local || remote;
  if(!local || !local.site) return remote;

  local.site = local.site || {};
  remote.site = remote.site || {};
  try{
    if(HIST_FINAL_count(local) > HIST_FINAL_count(remote)){
      remote.site.history = local.site.history || remote.site.history || [];
    }
  }catch(e){}

  const lUpdated = Number(local.site.updatedAt || 0);
  const rUpdated = Number(remote.site.updatedAt || 0);

  function hasRealHero(d){
    const v = unifiedImage(d && d.site && (d.site.heroImage || d.site.heroBackground));
    return !!v;
  }

  function historyItems(d){
    const h = d && d.site && d.site.history;
    if(Array.isArray(h)) return h;
    if(h && typeof h === "object") return Object.values(h);
    return [];
  }

  function historyImagesCount(d){
    return historyItems(d).filter(x=>{
      const v = unifiedImage(x.image||x.imageUrl||x.src||x.photo||x.picture);
      return !!v;
    }).length;
  }

  const localGood =
    hasRealHero(local) ||
    historyImagesCount(local) > 0;

  const remoteGood =
    hasRealHero(remote) ||
    historyImagesCount(remote) > 0;

  // إذا المحلي ناقص والريموت أفضل -> استخدم الريموت
  if(!localGood && remoteGood){
    return remote;
  }

  // إذا الريموت ناقص والمحلي أفضل -> استخدم المحلي
  if(localGood && !remoteGood){
    return local;
  }

  // إذا المحلي أحدث وبنفس الجودة أو أفضل
  if(localGood && lUpdated > rUpdated){
    return local;
  }

  // hero حماية
  const lHero = unifiedImage(local.site.heroImage || local.site.heroBackground);
  const rHero = unifiedImage(remote.site.heroImage || remote.site.heroBackground);

  if(lHero && !rHero){
    remote.site.heroImage = lHero;
    remote.site.heroBackground = lHero;
  }

  // history حماية
  const localHistory = historyItems(local);
  const remoteHistory = historyItems(remote);

  if(historyImagesCount(local) > historyImagesCount(remote)){
    remote.site.history = localHistory;
  }else{
    remote.site.history = remoteHistory.map((h,i)=>{
      const old = localHistory[i] || {};

      const oi = unifiedImage(old.image||old.imageUrl||old.src||old.photo||old.picture);
      const ni = unifiedImage(h.image||h.imageUrl||h.src||h.photo||h.picture);

      if(oi && !ni){
        h.image = oi;
        h.imageUrl = oi;
        h.src = oi;
        h.photo = oi;
        h.picture = oi;
      }

      return h;
    });
  }

  return remote;
}

(function(){
  function HIST_FINAL_img(h){
    const keys=["image","imageUrl","src","photo","picture","img","url","thumbnail","thumb"];
    for(const k of keys){
      const v=String((h&&h[k])||"").trim();
      if(v && !v.startsWith("images/") && !v.includes("source.unsplash.com")) return v;
    }
    return "";
  }
  function HIST_FINAL_items(d){
    const h=d&&d.site&&d.site.history;
    if(Array.isArray(h)) return h;
    if(h&&typeof h==="object") return Object.values(h);
    return [];
  }
  function HIST_FINAL_count(d){ return HIST_FINAL_items(d).filter(x=>HIST_FINAL_img(x)).length; }

  function FIRE_FINAL_img(v){
    v=String(v||"").trim();
    if(!v || v.startsWith("images/") || v.includes("source.unsplash.com")) return "";
    return v;
  }
  function FIRE_FINAL_local(){
    try{const d=JSON.parse(localStorage.getItem("hassoun_admin_live_data")||"null"); if(d&&d.site) return d;}catch(e){}
    try{const d=JSON.parse(localStorage.getItem("hassoun_complete_data")||"null"); if(d&&d.site) return d;}catch(e){}
    return null;
  }
  function FIRE_FINAL_history(d){
    const h=d&&d.site&&d.site.history;
    if(Array.isArray(h)) return h;
    if(h&&typeof h==="object") return Object.values(h);
    return [];
  }
  function FIRE_FINAL_merge(remote){
    const local = FIRE_FINAL_local();
    if(!local||!local.site||!remote||!remote.site) return remote;

    const lHero = FIRE_FINAL_img(local.site.heroImage || local.site.heroBackground);
    const rHero = FIRE_FINAL_img(remote.site.heroImage || remote.site.heroBackground);

    const lHeroTs = Number(local.site.heroUpdatedAt || 0);
    const rHeroTs = Number(remote.site.heroUpdatedAt || 0);

    if(lHero && (!rHero || lHeroTs >= rHeroTs)){
      remote.site.heroImage = lHero;
      remote.site.heroBackground = lHero;
      remote.site.heroUpdatedAt = lHeroTs || Date.now();
    }

    const lHist = FIRE_FINAL_history(local);
    const rHist = FIRE_FINAL_history(remote);

    const lHistTs = Number(local.site.historyUpdatedAt || 0);
    const rHistTs = Number(remote.site.historyUpdatedAt || 0);

    if(lHist.length && (lHistTs >= rHistTs || !rHist.length)){
      remote.site.history = lHist;
      remote.site.historyUpdatedAt = lHistTs || Date.now();
    }

    return remote;
  }

  function FB_HH_img(v){
    v=String(v||"").trim();
    if(!v || v.startsWith("images/") || v.includes("source.unsplash.com")) return "";
    return v;
  }
  function FB_HH_local(){
    try{let d=JSON.parse(localStorage.getItem("hassoun_admin_live_data")||"null"); if(d&&d.site) return d;}catch(e){}
    try{let d=JSON.parse(localStorage.getItem("hassoun_complete_data")||"null"); if(d&&d.site) return d;}catch(e){}
    return null;
  }
  function FB_HH_count(d){
    try{const h=(d&&d.site&&Array.isArray(d.site.history))?d.site.history:[]; return h.filter(x=>FB_HH_img(x.image||x.imageUrl||x.src||x.photo||x.picture)).length;}catch(e){return 0;}
  }
  function FB_HH_merge(remote){
    const local=FB_HH_local();
    if(!local||!local.site||!remote||!remote.site) return remote;
    const lHero=FB_HH_img(local.site.heroImage||local.site.heroBackground);
    const rHero=FB_HH_img(remote.site.heroImage||remote.site.heroBackground);
    if(lHero&&!rHero){remote.site.heroImage=lHero; remote.site.heroBackground=lHero;}
    if(FB_HH_count(local)>FB_HH_count(remote)){remote.site.history=local.site.history||remote.site.history||[];}
    return remote;
  }

  function F_HISTORY_img(h){
    const keys=["image","imageUrl","src","photo","picture","img","url","thumbnail","thumb"];
    for(const k of keys){
      const v=String((h&&h[k])||"").trim();
      if(v && !v.startsWith("images/") && !v.includes("source.unsplash.com")) return v;
    }
    return "";
  }
  function F_HISTORY_items(d){
    const h=d&&d.site&&d.site.history;
    if(Array.isArray(h)) return h;
    if(h&&typeof h==="object") return Object.values(h);
    return [];
  }
  function F_HISTORY_count(d){ return F_HISTORY_items(d).filter(x=>F_HISTORY_img(x)).length; }
  function F_HISTORY_local(){
    try{ const d=JSON.parse(localStorage.getItem("hassoun_admin_live_data")||"null"); if(d&&d.site) return d; }catch(e){}
    try{ const d=JSON.parse(localStorage.getItem("hassoun_complete_data")||"null"); if(d&&d.site) return d; }catch(e){}
    return null;
  }
  function F_HISTORY_merge(local,remote){
    if(local&&remote&&local.site&&remote.site&&F_HISTORY_count(local)>F_HISTORY_count(remote)){
      remote.site.history=local.site.history;
      return remote;
    }
    return remote;
  }

  window.HAS_FIREBASE = false;
  window.FIREBASE_ERROR = "";
  window.db = null;
  window.SETTINGS_SOURCE = "default";

  function setError(msg){ window.FIREBASE_ERROR = msg; console.error(msg); }

  
  function serviceHistoryImgCount(d){
    try{
      const hist=(d&&d.site&&Array.isArray(d.site.history))?d.site.history:[];
      return hist.filter(h=>{
        const img=String(h.image||h.imageUrl||h.src||h.photo||h.picture||"").trim();
        return img && !img.startsWith("images/") && !img.includes("source.unsplash.com");
      }).length;
    }catch(e){return 0;}
  }
  function serviceKeepHistory(local,remote){
    if(local && remote && local.site && remote.site && serviceHistoryImgCount(local)>serviceHistoryImgCount(remote)){
      remote.site.history=local.site.history;
      return remote;
    }
    return remote;
  }

  function cacheAll(data){
    try{
      if(data && data.site){
        localStorage.setItem("hassoun_admin_live_data", JSON.stringify(data));
        localStorage.setItem("hassoun_complete_data", JSON.stringify(data));
        localStorage.setItem("hassoun_complete_data_fast_cache_v2", JSON.stringify({d:data,t:Date.now()}));
      }
    }catch(e){}
  }

  
  function historyImageCountService(d){
    try{
      const hist = (d && d.site && Array.isArray(d.site.history)) ? d.site.history : [];
      return hist.filter(h=>{
        const img = String(h.image || h.imageUrl || h.src || h.photo || h.picture || "").trim();
        return img && !img.startsWith("images/") && !img.includes("source.unsplash.com");
      }).length;
    }catch(e){ return 0; }
  }

  function mergeHistoryService(local, remote){
    if(!remote || !remote.site) return local || remote;
    if(!local || !local.site) return remote;
    if(historyImageCountService(local) > historyImageCountService(remote)){
      remote.site.history = local.site.history || remote.site.history || [];
      remote.site.historyVersion = local.site.historyVersion || local.site.menuVersion || Date.now();
      return remote;
    }
    return remote;
  }

  function localData(){
    try{
      const a = JSON.parse(localStorage.getItem("hassoun_admin_live_data") || "null");
      if(a && a.site) return a;
    }catch(e){}
    try{
      const a = JSON.parse(localStorage.getItem("hassoun_complete_data") || "null");
      if(a && a.site) return a;
    }catch(e){}
    try{
      const f = JSON.parse(localStorage.getItem("hassoun_complete_data_fast_cache_v2") || "null");
      if(f && f.d && f.d.site) return f.d;
    }catch(e){}
    return null;
  }

  function showFirebaseStatus(){
    const el = document.getElementById("firebaseStatus") || document.getElementById("cloudStatus");
    if(!el) return;
    el.textContent = window.HAS_FIREBASE
      ? "✅ Firebase متصل — التعديلات والصور تظهر على الهاتف والكمبيوتر"
      : "❌ Firebase غير متصل — " + (window.FIREBASE_ERROR || "راجع firebase-config.js");
    el.style.padding="10px";
    el.style.borderRadius="12px";
    el.style.margin="10px 0";
    el.style.background=window.HAS_FIREBASE ? "#052e16" : "#450a0a";
    el.style.color="#fff";
  }

  try{
    const cfg = window.FIREBASE_CONFIG || window.firebaseConfig;
    if(!window.firebase){
      setError("مكتبة Firebase لم يتم تحميلها");
    }else if(!cfg || !cfg.apiKey || !cfg.projectId || !cfg.appId){
      setError("firebase-config.js غير صحيح");
    }else{
      if(!firebase.apps.length) firebase.initializeApp(cfg);
      window.db = firebase.firestore();
      window.HAS_FIREBASE = true;
    }
  }catch(e){ setError("خطأ Firebase: " + (e.message || e)); }

  window.loadSiteDataOnline = async function(defaultData){
    let data = defaultData || window.RESTAURANT_DATA || {};

    if(window.HAS_FIREBASE){
      try{
        const ref = window.db.collection("settings").doc("main");
        const snap = await ref.get({source:"server"}).catch(()=>ref.get());
        if(snap.exists){
          data = mergeHistoryService(localData(), FB_HH_merge(FIRE_FINAL_merge(snap.data() || data)));
          cacheAll(data);
          window.SETTINGS_SOURCE = "firebase/settings/main";
          showFirebaseStatus();
          return data;
        }else{
          const local = localData();
          if(local) data = local;
          await ref.set(data,{merge:false});
          cacheAll(data);
          window.SETTINGS_SOURCE = "firebase/settings/main-created";
          showFirebaseStatus();
          return data;
        }
      }catch(e){
        console.warn("Firebase read failed", e);
      }
    }

    const local = localData();
    if(local) data = local;
    showFirebaseStatus();
    return data;
  };

  window.saveSiteDataOnline = async function(data){
    data = data || {};
    data.site = data.site || {};
    data.site.menuVersion = Date.now();
    cacheAll(data);

    if(!window.HAS_FIREBASE){
      showFirebaseStatus();
      return true;
    }

    try{
      await window.db.collection("settings").doc("main").set(data,{merge:false});
      cacheAll(data);
      window.SETTINGS_SOURCE = "firebase/save-ok";
      showFirebaseStatus();
      return true;
    }catch(e){
      setError("فشل حفظ الصور في Firebase: " + (e.message || e));
      showFirebaseStatus();
      return false;
    }
  };

  window.listenSettingsOnline = function(callback){
    if(!window.HAS_FIREBASE) return null;
    return window.db.collection("settings").doc("main").onSnapshot(
      snap=>{
        if(snap.exists){
          const d=snap.data();
          cacheAll(d);
          window.SETTINGS_SOURCE="firebase/live";
          callback(d);
          showFirebaseStatus();
        }
      },
      e=>{ setError("فشل التحديث المباشر: "+e.message); showFirebaseStatus(); }
    );
  };

  window.saveOrderOnline = async function(order){
    if(!window.HAS_FIREBASE) return false;
    await window.db.collection("orders").add({...order, createdAt: firebase.firestore.FieldValue.serverTimestamp()});
    return true;
  };

  window.saveFeedbackOnline = async function(feedback){
    if(!window.HAS_FIREBASE) return false;
    await window.db.collection("feedback").add({...feedback, createdAt: firebase.firestore.FieldValue.serverTimestamp()});
    return true;
  };

  window.listenOrdersOnline = function(callback){
    if(!window.HAS_FIREBASE) return null;
    return window.db.collection("orders").orderBy("createdAt","desc").onSnapshot(
      s=>callback(s.docs.map(doc=>({id:doc.id,...doc.data()}))),
      e=>console.warn(e)
    );
  };

  window.listenFeedbackOnline = function(callback){
    if(!window.HAS_FIREBASE) return null;
    return window.db.collection("feedback").orderBy("createdAt","desc").onSnapshot(
      s=>callback(s.docs.map(doc=>({id:doc.id,...doc.data()}))),
      e=>console.warn(e)
    );
  };

  window.showFirebaseStatus = showFirebaseStatus;
})();


window.startUnifiedLiveSync = function(){
  try{
    if(!window.db) return;

    window.db.collection("settings").doc("main")
      .onSnapshot(function(doc){
        try{
          if(!doc.exists) return;

          const remote = doc.data() || {};
          const local = unifiedLocalData();

          const merged = unifiedMerge(local, remote);

          unifiedSaveLocal(merged);

          window.RESTAURANT_DATA = merged;

          try{
            if(typeof applySiteTheme === "function"){
              applySiteTheme();
            }
          }catch(e){}

        }catch(e){
          console.warn(e);
        }
      });
  }catch(e){
    console.warn(e);
  }
};

setTimeout(function(){
  try{
    if(window.HAS_FIREBASE) window.startUnifiedLiveSync();
  }catch(e){}
},1500);


/* FINAL SAVE RELIABILITY PATCH */
(function(){
  const oldSave = window.saveSiteDataOnline;
  window.saveSiteDataOnline = async function(data){
    data = data || {};
    data.site = data.site || {};
    data.site.updatedAt = Date.now();
    try{
      localStorage.setItem("hassoun_admin_live_data", JSON.stringify(data));
      localStorage.setItem("hassoun_complete_data", JSON.stringify(data));
      localStorage.setItem("hassoun_complete_data_cache_v3", JSON.stringify(data));
      localStorage.setItem("hassoun_complete_data_fast_cache_v2", JSON.stringify({d:data,t:Date.now()}));
    }catch(e){}

    try{
      if(window.db){
        await window.db.collection("settings").doc("main").set(data,{merge:false});
        return true;
      }
    }catch(e){ console.warn(e); }

    try{
      if(oldSave) return await oldSave(data);
    }catch(e){}

    return true;
  };
})();


/* REAL CLOUD SAVE FIX */
(function(){
  const oldSave = window.saveSiteDataOnline;
  window.saveSiteDataOnline = async function(data){
    data = data || {};
    data.site = data.site || {};
    data.site.updatedAt = Date.now();

    try{
      localStorage.setItem("hassoun_admin_live_data", JSON.stringify(data));
      localStorage.setItem("hassoun_complete_data", JSON.stringify(data));
      localStorage.setItem("hassoun_complete_data_cache_v3", JSON.stringify(data));
      localStorage.setItem("hassoun_complete_data_fast_cache_v2", JSON.stringify({d:data,t:Date.now()}));
    }catch(e){}

    try{
      if(window.db){
        await window.db.collection("settings").doc("main").set(data,{merge:false});
        return true;
      }
    }catch(e){ console.warn(e); }

    try{
      if(oldSave) return await oldSave(data);
    }catch(e){}

    return true;
  };
})();


/* FAST CLOUD SAVE OVERRIDE */
(function(){
  window.saveSiteDataOnline = async function(data){
    data = data || {};
    data.site = data.site || {};
    data.site.updatedAt = Date.now();
    try{
      localStorage.setItem("hassoun_admin_live_data", JSON.stringify(data));
      localStorage.setItem("hassoun_complete_data", JSON.stringify(data));
      localStorage.setItem("hassoun_complete_data_cache_v3", JSON.stringify(data));
      localStorage.setItem("hassoun_complete_data_fast_cache_v2", JSON.stringify({d:data,t:Date.now()}));
    }catch(e){}
    try{
      if(window.db){
        await window.db.collection("settings").doc("main").set(data,{merge:false});
      }
    }catch(e){ console.warn(e); }
    return true;
  };
})();
