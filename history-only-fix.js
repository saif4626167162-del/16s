(function(){
  function readLocal(){
    const keys=["hassoun_admin_live_data","hassoun_complete_data","hassoun_complete_data_cache_v3"];
    for(const k of keys){
      try{ const d=JSON.parse(localStorage.getItem(k)||"null"); if(d&&d.site) return d; }catch(e){}
    }
    try{ const f=JSON.parse(localStorage.getItem("hassoun_complete_data_fast_cache_v2")||"null"); if(f&&f.d&&f.d.site) return f.d; }catch(e){}
    return window.RESTAURANT_DATA || null;
  }

  function saveLocal(d){
    if(!d||!d.site) return;
    try{
      localStorage.setItem("hassoun_admin_live_data",JSON.stringify(d));
      localStorage.setItem("hassoun_complete_data",JSON.stringify(d));
      localStorage.setItem("hassoun_complete_data_cache_v3",JSON.stringify(d));
      localStorage.setItem("hassoun_complete_data_fast_cache_v2",JSON.stringify({d:d,t:Date.now()}));
    }catch(e){}
  }

  function normalizeImg(v){
    v=String(v||"").trim();
    if(!v) return "";
    if(v.startsWith("images/")) return "";
    if(v.includes("source.unsplash.com")) return "";
    if(v.startsWith("data:image")) return v;
    if(v.startsWith("http")) return v;
    if(/^[A-Za-z0-9+/=]+$/.test(v.slice(0,160)) && v.length>300){
      return "data:image/jpeg;base64,"+v;
    }
    return v;
  }

  function imgOf(h){
    const keys=["image","imageUrl","src","photo","picture","img","url","thumbnail","thumb"];
    for(const k of keys){
      const img=normalizeImg(h&&h[k]);
      if(img) return img;
    }
    return "";
  }

  function historyItems(d){
    const h=d&&d.site&&d.site.history;
    if(Array.isArray(h)) return h;
    if(h&&typeof h==="object") return Object.values(h);
    return [];
  }

  function countImgs(d){ return historyItems(d).filter(x=>imgOf(x)).length; }

  function bestData(a,b){
    if(!a||!a.site) return b;
    if(!b||!b.site) return a;
    if(countImgs(a)>countImgs(b)) return a;
    if(countImgs(b)>countImgs(a)) return b;
    return (Number(b.site.updatedAt||0)>=Number(a.site.updatedAt||0)) ? b : a;
  }

  async function remoteData(){
    try{
      if(window.db){
        const snap=await window.db.collection("settings").doc("main").get({source:"server"}).catch(()=>window.db.collection("settings").doc("main").get());
        if(snap.exists) return snap.data();
      }
    }catch(e){}
    return null;
  }

  function render(d){
    if(!d||!d.site) return;
    const grid=document.getElementById("historyGrid");
    if(!grid) return;

    const titleEl=document.getElementById("historyTitle");
    const introEl=document.getElementById("historyIntro")||document.getElementById("history");

    if(titleEl) titleEl.textContent=d.site.historyTitle||"نبذة";
    if(introEl) introEl.textContent=d.site.historyIntro||"";

    const items=historyItems(d);
    grid.innerHTML=items.map(h=>{
      const img=imgOf(h);
      const t=h.title||h.titleEn||"";
      const details=h.details||h.detailsEn||h.desc||h.text||"";
      return `<div class="history-card ${img?'has-image':'no-image'}">
        ${img?`<div class="history-image-box"><img class="history-img" src="${img}" alt="${t}"></div>`:""}
        <div class="history-body"><h3>${t}</h3><p>${details}</p></div>
      </div>`;
    }).join("");
  }

  async function loadAndRender(){
    const local=readLocal();
    if(local) render(local);

    const remote=await remoteData();
    const finalData=bestData(local,remote);
    if(finalData){
      saveLocal(finalData);
      render(finalData);
    }
  }

  window.initHistory=function(){ loadAndRender(); };

  // حماية: إذا كود قديم مسح الصور بعد ثواني، نرجعها من الكاش
  function protect(){
    const grid=document.getElementById("historyGrid");
    if(!grid) return;
    const local=readLocal();
    if(local && countImgs(local)>0 && grid.querySelectorAll(".history-img").length===0){
      render(local);
    }
  }

  document.addEventListener("DOMContentLoaded",function(){
    if(document.getElementById("historyGrid")){
      loadAndRender();
      setTimeout(protect,400);
      setTimeout(protect,1200);
      setTimeout(protect,2500);
      const grid=document.getElementById("historyGrid");
      if(grid){
        new MutationObserver(function(){ setTimeout(protect,50); }).observe(grid,{childList:true,subtree:true});
      }
    }
  });

  // لوحة التحكم: حفظ صورة النبذة بشكل مضمون
  function compress(file,cb){
    const r=new FileReader();
    r.onload=e=>{
      const im=new Image();
      im.onload=()=>{
        const max=520; let w=im.width,h=im.height;
        if(w>h&&w>max){h=Math.round(h*max/w);w=max;} else if(h>max){w=Math.round(w*max/h);h=max;}
        const c=document.createElement("canvas"); c.width=w;c.height=h;
        c.getContext("2d").drawImage(im,0,0,w,h);
        cb(c.toDataURL("image/jpeg",0.70));
      };
      im.onerror=()=>cb(e.target.result);
      im.src=e.target.result;
    };
    r.readAsDataURL(file);
  }

  async function saveAdminHistory(){
    try{
      adminData.site=adminData.site||{};
      adminData.site.updatedAt=Date.now();
      adminData.site.historyUpdatedAt=Date.now();
      saveLocal(adminData);
      if(window.saveSiteDataOnline) await window.saveSiteDataOnline(adminData);
      else if(window.db) await window.db.collection("settings").doc("main").set(adminData,{merge:false});
    }catch(e){ console.warn(e); }
  }

  window.readHistoryImageToData=window.readHistoryImageToDataFixed=window.hassounSaveHistoryImageFinal=function(input,i){
    const file=input.files&&input.files[0];
    if(!file) return;

    compress(file,async img=>{
      const base = (typeof adminData !== "undefined" && adminData && adminData.site)
        ? adminData
        : (readLocal() || {site:{history:[]}});

      window.adminData = base;
      adminData.site = adminData.site || {};
      adminData.site.history = Array.isArray(adminData.site.history) ? adminData.site.history : [];
      adminData.site.history[i] = adminData.site.history[i] || {};

      adminData.site.history[i].image = img;
      adminData.site.history[i].imageUrl = img;
      adminData.site.history[i].src = img;
      adminData.site.history[i].photo = img;
      adminData.site.history[i].picture = img;

      adminData.site.updatedAt = Date.now();
      adminData.site.historyUpdatedAt = Date.now();
      adminData.site.syncVersion = 101;

      saveLocal(adminData);

      // عرض فوري إذا صفحة النبذة مفتوحة بنفس المتصفح
      try{ render(adminData); }catch(e){}

      // حفظ مباشر في Firebase حتى يظهر على الهاتف/المتصفح الآخر
      try{
        if(window.db){
          await window.db.collection("settings").doc("main").set(adminData,{merge:false});
        }else if(window.saveSiteDataOnline){
          await window.saveSiteDataOnline(adminData);
        }
      }catch(e){ console.warn(e); }

      saveLocal(adminData);

      if(typeof renderHistoryAdminFixed==="function") renderHistoryAdminFixed();
      else if(typeof renderHistoryAdmin==="function") renderHistoryAdmin();

      alert("✅ تم حفظ صورة النبذة وتطبيقها بالموقع");
    });
  };
})();

window.addEventListener('storage',function(e){
  if(e.key==="hassoun_admin_live_data" || e.key==="hassoun_complete_data"){
    try{
      const d=readLocal();
      if(d && document.getElementById("historyGrid")) render(d);
    }catch(err){}
  }
});


/* CORE APPLY FIX MARKER */
window.addEventListener("focus",function(){
  try{
    if(document.getElementById("historyGrid") && typeof initHistory === "function") initHistory();
  }catch(e){}
});
