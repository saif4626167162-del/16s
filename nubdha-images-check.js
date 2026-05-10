(function(){
  const LOCAL_KEYS=["hassoun_admin_live_data","hassoun_complete_data","hassoun_complete_data_cache_v3"];

  function readLocal(){
    for(const k of LOCAL_KEYS){
      try{ const d=JSON.parse(localStorage.getItem(k)||"null"); if(d&&d.site) return d; }catch(e){}
    }
    try{ const f=JSON.parse(localStorage.getItem("hassoun_complete_data_fast_cache_v2")||"null"); if(f&&f.d&&f.d.site) return f.d; }catch(e){}
    return window.RESTAURANT_DATA || null;
  }

  function writeLocal(d){
    if(!d||!d.site) return;
    try{
      localStorage.setItem("hassoun_admin_live_data",JSON.stringify(d));
      localStorage.setItem("hassoun_complete_data",JSON.stringify(d));
      localStorage.setItem("hassoun_complete_data_cache_v3",JSON.stringify(d));
      localStorage.setItem("hassoun_complete_data_fast_cache_v2",JSON.stringify({d:d,t:Date.now()}));
    }catch(e){}
  }

  function img(v){
    v=String(v||"").trim();
    if(!v) return "";
    if(v.startsWith("images/") || v.includes("source.unsplash.com")) return "";
    if(v.startsWith("data:image") || v.startsWith("http") || v.startsWith("blob:")) return v;
    if(/^[A-Za-z0-9+/=]+$/.test(v.slice(0,160)) && v.length>300) return "data:image/jpeg;base64,"+v;
    return v;
  }

  function pick(h){
    for(const k of ["image","imageUrl","src","photo","picture","img","url","thumbnail","thumb"]){
      const v=img(h&&h[k]);
      if(v) return v;
    }
    return "";
  }

  function items(d){
    const h=d&&d.site&&d.site.history;
    if(Array.isArray(h)) return h;
    if(h&&typeof h==="object") return Object.values(h);
    return [];
  }

  function count(d){ return items(d).filter(x=>pick(x)).length; }

  function better(a,b){
    if(!a||!a.site) return b;
    if(!b||!b.site) return a;
    if(count(a)>count(b)) return a;
    if(count(b)>count(a)) return b;
    return Number((b.site&&b.site.updatedAt)||0) >= Number((a.site&&a.site.updatedAt)||0) ? b : a;
  }

  async function getRemote(){
    try{
      if(window.db){
        const snap=await window.db.collection("settings").doc("main").get({source:"server"}).catch(()=>window.db.collection("settings").doc("main").get());
        if(snap.exists) return snap.data();
      }
    }catch(e){}
    return null;
  }

  function render(d){
    const grid=document.getElementById("historyGrid");
    if(!grid||!d||!d.site) return;

    const titleEl=document.getElementById("historyTitle");
    const introEl=document.getElementById("historyIntro")||document.getElementById("history");
    if(titleEl) titleEl.textContent=d.site.historyTitle||"نبذة";
    if(introEl) introEl.textContent=d.site.historyIntro||"";

    const arr=items(d);
    grid.innerHTML=arr.map(h=>{
      const src=pick(h);
      const title=h.title||h.titleEn||"";
      const details=h.details||h.detailsEn||h.desc||h.text||"";
      return `<div class="history-card ${src?"has-image":"no-image"}">
        ${src?`<div class="history-image-box"><img class="history-img" src="${src}" alt="${title}" loading="eager" decoding="async"></div>`:""}
        <div class="history-body"><h3>${title}</h3><p>${details}</p></div>
      </div>`;
    }).join("");
  }

  async function refreshHistory(){
    const local=readLocal();
    if(local) render(local);

    const remote=await getRemote();
    const finalData=better(local,remote);
    if(finalData){
      writeLocal(finalData);
      render(finalData);
    }
  }

  function compress(file,cb){
    const r=new FileReader();
    r.onload=e=>{
      const im=new Image();
      im.onload=()=>{
        const max=520; let w=im.width,h=im.height;
        if(w>h&&w>max){h=Math.round(h*max/w);w=max;} else if(h>max){w=Math.round(w*max/h);h=max;}
        const c=document.createElement("canvas"); c.width=w;c.height=h;
        c.getContext("2d").drawImage(im,0,0,w,h);
        cb(c.toDataURL("image/jpeg",0.72));
      };
      im.onerror=()=>cb(e.target.result);
      im.src=e.target.result;
    };
    r.readAsDataURL(file);
  }

  async function saveRemote(d){
    writeLocal(d);
    try{
      if(window.db){
        await window.db.collection("settings").doc("main").set(d,{merge:false});
        return true;
      }
      if(window.saveSiteDataOnline){
        return await window.saveSiteDataOnline(d);
      }
    }catch(e){ console.warn(e); }
    return false;
  }

  function installUploader(){
    window.hassounSaveHistoryImageFinal=
    window.readHistoryImageToData=
    window.readHistoryImageToDataFixed=function(input,i){
      const file=input.files&&input.files[0];
      if(!file) return;

      compress(file,async dataUrl=>{
        const d=(window.adminData&&window.adminData.site)?window.adminData:(readLocal()||{site:{history:[]}});
        window.adminData=d;
        d.site=d.site||{};
        d.site.history=Array.isArray(d.site.history)?d.site.history:[];
        d.site.history[i]=d.site.history[i]||{};
        d.site.history[i].image=dataUrl;
        d.site.history[i].imageUrl=dataUrl;
        d.site.history[i].src=dataUrl;
        d.site.history[i].photo=dataUrl;
        d.site.history[i].picture=dataUrl;
        d.site.updatedAt=Date.now();
        d.site.historyUpdatedAt=Date.now();

        writeLocal(d);
        await saveRemote(d);

        try{
          if(typeof renderHistoryAdminFixed==="function") renderHistoryAdminFixed();
          else if(typeof renderHistoryAdmin==="function") renderHistoryAdmin();
        }catch(e){}

        alert("✅ تم حفظ صورة النبذة وتطبيقها");
      });
    };
  }

  function protect(){
    const grid=document.getElementById("historyGrid");
    if(!grid) return;
    const local=readLocal();
    if(local && count(local)>0 && grid.querySelectorAll(".history-img").length===0) render(local);
  }

  installUploader();
  setTimeout(installUploader,600);
  setTimeout(installUploader,1800);

  document.addEventListener("DOMContentLoaded",function(){
    installUploader();
    if(document.getElementById("historyGrid")){
      refreshHistory();
      setTimeout(refreshHistory,800);
      setTimeout(protect,1600);
      setTimeout(protect,3000);
      const grid=document.getElementById("historyGrid");
      if(grid) new MutationObserver(()=>setTimeout(protect,60)).observe(grid,{childList:true,subtree:true});
    }
  });
})();