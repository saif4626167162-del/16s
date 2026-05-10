(function(){
  const DATA_KEYS = [
    "hassoun_admin_live_data",
    "hassoun_complete_data",
    "hassoun_complete_data_cache_v3",
    "hassoun_complete_data_fast_cache_v2"
  ];

  function stamp(d){
    d = d || {};
    d.site = d.site || {};
    d.site.updatedAt = Date.now();
    d.site.cacheVersion = "no-old-cache-final";
    d.site.syncVersion = 999999;
    return d;
  }

  function writeOnlyThisData(d){
    d = stamp(d);

    // امسح أي كاش قديم ممكن يرجع الصور القديمة
    try{
      DATA_KEYS.forEach(k=>localStorage.removeItem(k));
      localStorage.removeItem("hassoun_complete_data_fast_cache");
      localStorage.removeItem("hassoun_cached_data");
      localStorage.removeItem("restaurant_data");
    }catch(e){}

    try{
      localStorage.setItem("hassoun_admin_live_data", JSON.stringify(d));
      localStorage.setItem("hassoun_complete_data", JSON.stringify(d));
      localStorage.setItem("hassoun_complete_data_cache_v3", JSON.stringify(d));
      localStorage.setItem("hassoun_complete_data_fast_cache_v2", JSON.stringify({d:d,t:Date.now()}));
    }catch(e){ console.warn(e); }

    window.RESTAURANT_DATA = d;
    try{ if(typeof data !== "undefined") data = d; }catch(e){}
    return d;
  }

  function readBestData(){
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
    return window.RESTAURANT_DATA || null;
  }

  async function saveRemote(d){
    d = writeOnlyThisData(d);
    try{
      if(window.db){
        await window.db.collection("settings").doc("main").set(d,{merge:false});
        return true;
      }
      if(window.saveSiteDataOnline){
        await window.saveSiteDataOnline(d);
        return true;
      }
    }catch(e){ console.warn("remote save failed", e); }
    return false;
  }

  function compressImage(file, maxSide, cb){
    const r = new FileReader();
    r.onload = e=>{
      const im = new Image();
      im.onload = ()=>{
        let w = im.width, h = im.height, max = maxSide || 700;
        if(w > h && w > max){ h = Math.round(h * max / w); w = max; }
        else if(h > max){ w = Math.round(w * max / h); h = max; }
        const c = document.createElement("canvas");
        c.width = w; c.height = h;
        c.getContext("2d").drawImage(im,0,0,w,h);
        cb(c.toDataURL("image/jpeg",0.72));
      };
      im.onerror = ()=>cb(e.target.result);
      im.src = e.target.result;
    };
    r.readAsDataURL(file);
  }

  // حفظ كل إعدادات اللوحة من مصدر واحد
  window.hassounFinalSaveAll = async function(showAlert){
    const d = window.adminData || readBestData() || {site:{},categories:[]};
    window.adminData = d;
    await saveRemote(d);
    if(showAlert) alert("✅ تم الحفظ وتطبيقه بالموقع");
    return true;
  };

  // صورة الواجهة / الرئيسية
  window.readImageToField = function(input, fieldId){
    const file = input.files && input.files[0];
    if(!file) return;
    compressImage(file, 900, async img=>{
      const d = window.adminData || readBestData() || {site:{},categories:[]};
      window.adminData = d;
      d.site = d.site || {};
      const el = document.getElementById(fieldId);
      if(el) el.value = img;

      if(String(fieldId).toLowerCase().includes("hero")){
        d.site.heroImage = img;
        d.site.heroBackground = img;
        d.site.heroUpdatedAt = Date.now();
      }

      await saveRemote(d);
      try{ if(typeof renderAppearancePreview === "function") renderAppearancePreview(); }catch(e){}
      alert("✅ تم حفظ الصورة وتطبيقها بالموقع");
    });
  };

  // صورة المنيو
  window.readItemImageToData = function(input, ci, ii){
    const file = input.files && input.files[0];
    if(!file) return;
    compressImage(file, 650, async img=>{
      const d = window.adminData || readBestData() || {site:{},categories:[]};
      window.adminData = d;
      d.categories = Array.isArray(d.categories) ? d.categories : [];
      d.categories[ci] = d.categories[ci] || {items:[]};
      d.categories[ci].items = d.categories[ci].items || [];
      d.categories[ci].items[ii] = d.categories[ci].items[ii] || {};
      d.categories[ci].items[ii].image = img;

      await saveRemote(d);
      try{ if(typeof renderMenu === "function") renderMenu(); }catch(e){}
      alert("✅ تم حفظ صورة المنيو وتطبيقها بالموقع");
    });
  };

  // صورة النبذة
  window.readHistoryImageToData =
  window.readHistoryImageToDataFixed =
  window.hassounSaveHistoryImageFinal = function(input, i){
    const file = input.files && input.files[0];
    if(!file) return;
    compressImage(file, 650, async img=>{
      const d = window.adminData || readBestData() || {site:{history:[]},categories:[]};
      window.adminData = d;
      d.site = d.site || {};
      d.site.history = Array.isArray(d.site.history) ? d.site.history : [];
      d.site.history[i] = d.site.history[i] || {};
      d.site.history[i].image = img;
      d.site.history[i].imageUrl = img;
      d.site.history[i].src = img;
      d.site.history[i].photo = img;
      d.site.history[i].picture = img;
      d.site.historyUpdatedAt = Date.now();

      await saveRemote(d);
      try{
        if(typeof renderHistoryAdminFixed === "function") renderHistoryAdminFixed();
        else if(typeof renderHistoryAdmin === "function") renderHistoryAdmin();
      }catch(e){}
      alert("✅ تم حفظ صورة النبذة وتطبيقها بالموقع");
    });
  };

  window.hassounHistorySaveLink = async function(i,val){
    const d = window.adminData || readBestData() || {site:{history:[]},categories:[]};
    window.adminData = d;
    d.site = d.site || {};
    d.site.history = Array.isArray(d.site.history) ? d.site.history : [];
    d.site.history[i] = d.site.history[i] || {};
    d.site.history[i].image = val || "";
    d.site.history[i].imageUrl = val || "";
    d.site.history[i].src = val || "";
    await saveRemote(d);
  };

  // زر الحفظ العام
  window.saveAdminData = async function(options){
    options = options || {};
    await window.hassounFinalSaveAll(options.silent !== true);
    if(options.rerender === true && typeof renderAdmin === "function") renderAdmin();
    return true;
  };

  // عند فتح صفحات الموقع: استخدم آخر نسخة موحدة فقط
  const d = readBestData();
  if(d){
    window.RESTAURANT_DATA = d;
    try{ if(typeof data !== "undefined") data = d; }catch(e){}
  }

  console.log("✅ Hassoun no-old-cache final loaded");
})();