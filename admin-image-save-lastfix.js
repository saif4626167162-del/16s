(function(){
  function getData(){
    window.adminData = window.adminData || window.RESTAURANT_DATA || {};
    adminData.site = adminData.site || {};
    adminData.categories = Array.isArray(adminData.categories) ? adminData.categories : [];
    return adminData;
  }

  function saveLocal(){
    const d = getData();
    d.site.updatedAt = Date.now();
    d.site.syncVersion = 99999;
    try{
      localStorage.setItem("hassoun_admin_live_data", JSON.stringify(d));
      localStorage.setItem("hassoun_complete_data", JSON.stringify(d));
      localStorage.setItem("hassoun_complete_data_cache_v3", JSON.stringify(d));
      localStorage.setItem("hassoun_complete_data_fast_cache_v2", JSON.stringify({d:d,t:Date.now()}));
    }catch(e){ console.warn("local image save failed", e); }
    return d;
  }

  async function saveCloud(){
    const d = saveLocal();
    try{
      if(window.db){
        await window.db.collection("settings").doc("main").set(d,{merge:false});
        return true;
      }
      if(window.saveSiteDataOnline){
        await window.saveSiteDataOnline(d);
        return true;
      }
    }catch(e){ console.warn("firebase image save failed", e); }
    return false;
  }

  function compress(file, cb){
    const reader = new FileReader();
    reader.onload = function(e){
      const image = new Image();
      image.onload = function(){
        const max = 650;
        let w = image.width, h = image.height;
        if(w > h && w > max){ h = Math.round(h * max / w); w = max; }
        else if(h > max){ w = Math.round(w * max / h); h = max; }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        canvas.getContext("2d").drawImage(image,0,0,w,h);
        cb(canvas.toDataURL("image/jpeg",0.72));
      };
      image.onerror = function(){ cb(e.target.result); };
      image.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  window.readItemImageToData = function(input, ci, ii){
    const file = input.files && input.files[0];
    if(!file) return;
    compress(file, async function(dataUrl){
      const d = getData();
      d.categories[ci] = d.categories[ci] || {items:[]};
      d.categories[ci].items = d.categories[ci].items || [];
      d.categories[ci].items[ii] = d.categories[ci].items[ii] || {};
      d.categories[ci].items[ii].image = dataUrl;

      saveLocal();
      await saveCloud();

      if(typeof renderMenu === "function") renderMenu();
      alert("✅ تم حفظ صورة المادة وتطبيقها بالموقع");
    });
  };

  window.readHistoryImageToData =
  window.readHistoryImageToDataFixed =
  window.hassounSaveHistoryImageFinal = function(input, i){
    const file = input.files && input.files[0];
    if(!file) return;
    compress(file, async function(dataUrl){
      const d = getData();
      d.site.history = Array.isArray(d.site.history) ? d.site.history : [];
      d.site.history[i] = d.site.history[i] || {};
      d.site.history[i].image = dataUrl;
      d.site.history[i].imageUrl = dataUrl;
      d.site.history[i].src = dataUrl;
      d.site.history[i].photo = dataUrl;
      d.site.history[i].picture = dataUrl;

      saveLocal();
      await saveCloud();

      if(typeof renderHistoryAdminFixed === "function") renderHistoryAdminFixed();
      else if(typeof renderHistoryAdmin === "function") renderHistoryAdmin();
      alert("✅ تم حفظ صورة النبذة وتطبيقها بالموقع");
    });
  };

  window.hassounHistorySaveLink = async function(i, val){
    const d = getData();
    d.site.history = Array.isArray(d.site.history) ? d.site.history : [];
    d.site.history[i] = d.site.history[i] || {};
    d.site.history[i].image = val || "";
    d.site.history[i].imageUrl = val || "";
    d.site.history[i].src = val || "";
    saveLocal();
    await saveCloud();
  };

  window.clearItemImage = async function(ci, ii){
    const d = getData();
    if(d.categories[ci] && d.categories[ci].items && d.categories[ci].items[ii]){
      d.categories[ci].items[ii].image = "";
      saveLocal();
      await saveCloud();
      if(typeof renderMenu === "function") renderMenu();
    }
  };

  // Force all existing file inputs in admin panel to use the final handlers.
  document.addEventListener("change", function(e){
    const t = e.target;
    if(!t || t.type !== "file") return;
    const html = (t.outerHTML || "") + " " + (t.getAttribute("onchange") || "");
    if(html.includes("readItemImageToData")) return;
    if(html.includes("History") || html.includes("history") || html.includes("نبذة")){
      // handled by inline if present
      return;
    }
  }, true);

  console.log("✅ Hassoun final image save handlers loaded last");
})();