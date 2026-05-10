(function(){
  function byId(id){ return document.getElementById(id); }

  function readLocal(){
    const keys = ["hassoun_admin_live_data","hassoun_complete_data","hassoun_complete_data_cache_v3"];
    for(const k of keys){
      try{
        const d = JSON.parse(localStorage.getItem(k) || "null");
        if(d && d.site) return d;
      }catch(e){}
    }
    try{
      const f = JSON.parse(localStorage.getItem("hassoun_complete_data_fast_cache_v2") || "null");
      if(f && f.d && f.d.site) return f.d;
    }catch(e){}
    return window.RESTAURANT_DATA || {site:{history:[]}};
  }

  function writeLocal(d){
    if(!d || !d.site) return;
    try{
      localStorage.setItem("hassoun_admin_live_data", JSON.stringify(d));
      localStorage.setItem("hassoun_complete_data", JSON.stringify(d));
      localStorage.setItem("hassoun_complete_data_cache_v3", JSON.stringify(d));
      localStorage.setItem("hassoun_complete_data_fast_cache_v2", JSON.stringify({d:d,t:Date.now()}));
    }catch(e){}
  }

  function imgOf(h){
    const keys = ["image","imageUrl","src","photo","picture","img","url","thumbnail","thumb"];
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

  function historyArray(d){
    const h = d && d.site && d.site.history;
    if(Array.isArray(h)) return h;
    if(h && typeof h === "object") return Object.values(h);
    return [];
  }

  function countImages(d){
    return historyArray(d).filter(x=>imgOf(x)).length;
  }

  function mergeKeepLocalImages(local, remote){
    if(!remote || !remote.site) return local || remote;
    if(!local || !local.site) return remote;

    const localHist = historyArray(local);
    const remoteHist = historyArray(remote);
    const localCount = countImages(local);
    const remoteCount = countImages(remote);

    // الأهم: إذا النسخة المحلية تحتوي صور أكثر، ممنوع Firebase يمسحها
    if(localCount > remoteCount){
      remote.site.history = localHist;
      remote.site.historyVersion = local.site.historyVersion || local.site.menuVersion || Date.now();
      return remote;
    }

    remote.site.history = remoteHist.map((h,i)=>{
      const old = localHist[i] || {};
      const oldImg = imgOf(old);
      const newImg = imgOf(h);
      if(oldImg && !newImg){
        h.image = oldImg;
        h.imageUrl = oldImg;
        h.src = oldImg;
        h.photo = oldImg;
        h.picture = oldImg;
      }
      return h;
    });

    return remote;
  }

  function render(d){
    if(!d || !d.site) return;
    const site = d.site;
    const titleEl = byId("historyTitle");
    const introEl = byId("historyIntro") || byId("history");
    const grid = byId("historyGrid");

    if(titleEl) titleEl.textContent = site.historyTitle || "نبذة";
    if(introEl) introEl.textContent = site.historyIntro || "";

    if(!grid) return;

    const items = historyArray(d);
    grid.innerHTML = items.map(h=>{
      const img = imgOf(h);
      const title = h.title || h.titleEn || "";
      const details = h.details || h.detailsEn || h.desc || h.text || "";
      return `
        <div class="history-card ${img ? "has-image" : "no-image"}">
          ${img ? `<div class="history-image-box"><img class="history-img" src="${img}" alt="${title}"></div>` : ""}
          <div class="history-body">
            <h3>${title}</h3>
            <p>${details}</p>
          </div>
        </div>`;
    }).join("");
  }

  async function updateFirebaseWithLocalIfNeeded(local){
    // إذا عندنا صور محلية، نرفعها لفirebase حتى الهاتف والكمبيوتر يشوفوها
    if(!local || !local.site || !countImages(local)) return;
    try{
      if(window.db){
        local.site.historyVersion = Date.now();
        local.site.menuVersion = Date.now();
        await window.db.collection("settings").doc("main").set(local,{merge:false});
      }else if(window.saveSiteDataOnline){
        await window.saveSiteDataOnline(local);
      }
    }catch(e){ console.warn("history firebase save skipped", e); }
  }

  window.initHistory = async function(){
    // مثل الطلبات: اعرض من الكاش فوراً ولا تترك أي تحديث يمسح الصور
    const local = readLocal();
    render(local);

    // تحديث Firebase بالصور المحلية، لكن لا نعيد رسم الصفحة ببيانات ناقصة
    setTimeout(()=>updateFirebaseWithLocalIfNeeded(local), 120);
  };

  function compress(file, cb){
    const r = new FileReader();
    r.onload = e=>{
      const im = new Image();
      im.onload = ()=>{
        const max = 420;
        let w = im.width, h = im.height;
        if(w > h && w > max){ h = Math.round(h * max / w); w = max; }
        else if(h > max){ w = Math.round(w * max / h); h = max; }
        const c = document.createElement("canvas");
        c.width = w; c.height = h;
        c.getContext("2d").drawImage(im,0,0,w,h);
        cb(c.toDataURL("image/jpeg",0.62));
      };
      im.onerror = ()=>cb(e.target.result);
      im.src = e.target.result;
    };
    r.readAsDataURL(file);
  }

  window.hassounSaveHistoryImageFinal =
  window.readHistoryImageToData =
  window.readHistoryImageToDataFixed = function(input, i){
    const file = input.files && input.files[0];
    if(!file) return;

    compress(file, async img=>{
      window.adminData = window.adminData || readLocal() || {site:{history:[]}};
      adminData.site = adminData.site || {};
      adminData.site.history = Array.isArray(adminData.site.history) ? adminData.site.history : [];
      adminData.site.history[i] = adminData.site.history[i] || {};

      adminData.site.history[i].image = img;
      adminData.site.history[i].imageUrl = img;
      adminData.site.history[i].src = img;
      adminData.site.history[i].photo = img;
      adminData.site.history[i].picture = img;
      adminData.site.historyVersion = Date.now();
      adminData.site.menuVersion = Date.now();

      writeLocal(adminData);
      render(adminData);
      await updateFirebaseWithLocalIfNeeded(adminData);

      if(typeof renderHistoryAdminFixed === "function") renderHistoryAdminFixed();
      else if(typeof renderHistoryAdmin === "function") renderHistoryAdmin();

      alert("✅ تم حفظ صورة النبذة وتطبيقها");
    });
  };

  // امنع أي كود آخر يستبدل صفحة النبذة بعد التحميل
  document.addEventListener("DOMContentLoaded", ()=>{
    if(byId("historyGrid")) window.initHistory();
  });
  window.__HASSOUN_HISTORY_FIXED__ = true;
})();