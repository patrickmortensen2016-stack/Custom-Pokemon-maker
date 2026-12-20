const $ = id => document.getElementById(id);
const fields = ["cardName","hp","type","stage","rarity","description","attack1","damage1","attack2","damage2","weakness","resistance","retreat","number"];
let artworkData = "";
let deferredInstall = null;

function val(id, fallback="") { return $(id).value || fallback; }
function updatePreview(){
  $("previewName").textContent = val("cardName","Unnamed");
  $("previewHp").textContent = val("hp","0");
  $("previewStage").textContent = val("stage").toUpperCase();
  $("previewDescription").textContent = val("description");
  $("previewAttack1").textContent = val("attack1","Attack");
  $("previewDamage1").textContent = val("damage1","0");
  $("previewAttack2").textContent = val("attack2","Attack");
  $("previewDamage2").textContent = val("damage2","0");
  $("previewWeakness").textContent = val("weakness","—");
  $("previewResistance").textContent = val("resistance","—");
  $("previewRetreat").textContent = "✦".repeat(Math.max(0,Math.min(5,Number(val("retreat",0)))));
  $("previewNumber").textContent = val("number");
  $("previewRarity").textContent = val("rarity").toUpperCase();
  $("card").className = "trading-card " + val("type").toLowerCase();
  $("previewArt").src = artworkData || "icons/art-placeholder.svg";
}
fields.forEach(id => $(id).addEventListener("input", updatePreview));
$("artwork").addEventListener("change", e => {
  const file = e.target.files && e.target.files[0];
  if(!file) return;
  if(!file.type.startsWith("image/")) { setStatus("Please choose an image file."); return; }
  if(file.size > 8*1024*1024) { setStatus("That image is over 8 MB. Please choose a smaller image."); return; }
  const reader = new FileReader();
  reader.onload = () => { artworkData = reader.result; updatePreview(); setStatus("Artwork added."); };
  reader.readAsDataURL(file);
});
function setStatus(message){ $("status").textContent = message; }
function getCard(){
  const data = {};
  fields.forEach(id => data[id] = val(id));
  data.artwork = artworkData;
  data.id = Date.now().toString(36) + Math.random().toString(36).slice(2,6);
  return data;
}
function applyCard(data){
  fields.forEach(id => { if(data[id] !== undefined) $(id).value = data[id]; });
  artworkData = data.artwork || "";
  $("artwork").value = "";
  updatePreview();
}
function renderCollection(){
  let cards=[];
  try { cards=JSON.parse(localStorage.getItem("pokecard_collection")||"[]"); } catch(e){}
  $("collectionCount").textContent = `${cards.length} card${cards.length===1?"":"s"}`;
  const list=$("collectionList"); list.innerHTML="";
  if(!cards.length){ list.innerHTML='<p class="empty">Your saved cards will appear here.</p>'; return; }
  cards.slice().reverse().forEach(card=>{
    const item=document.createElement("div"); item.className="saved-card";
    const info=document.createElement("div");
    const name=document.createElement("strong"); name.textContent=card.cardName||"Unnamed card";
    const meta=document.createElement("small"); meta.textContent=`${card.type} • ${card.hp} HP • ${card.rarity}`;
    info.append(name,meta);
    const actions=document.createElement("div"); actions.className="saved-actions";
    const load=document.createElement("button"); load.textContent="Edit"; load.addEventListener("click",()=>{applyCard(card);setStatus("Card loaded for editing.");window.scrollTo({top:0,behavior:"smooth"});});
    const remove=document.createElement("button"); remove.textContent="Delete"; remove.addEventListener("click",()=>{
      const latest=JSON.parse(localStorage.getItem("pokecard_collection")||"[]").filter(x=>x.id!==card.id);
      localStorage.setItem("pokecard_collection",JSON.stringify(latest));renderCollection();setStatus("Card deleted.");
    });
    actions.append(load,remove);item.append(info,actions);list.append(item);
  });
}
$("saveBtn").addEventListener("click",()=>{
  try{
    const cards=JSON.parse(localStorage.getItem("pokecard_collection")||"[]");
    if(cards.length>=30){setStatus("Collection is full (30 cards). Delete one before saving another.");return;}
    cards.push(getCard());localStorage.setItem("pokecard_collection",JSON.stringify(cards));renderCollection();setStatus("Saved to your collection on this device.");
  }catch(e){setStatus("Could not save. Try using a smaller artwork image.");}
});

function drawCardCanvas(data){
  return new Promise((resolve,reject)=>{
    const canvas=document.createElement("canvas");canvas.width=750;canvas.height=1050;
    const c=canvas.getContext("2d");
    const colors={Lightning:["#f9d64b","#a87a25"],Fire:["#ffb04d","#d44338"],Water:["#7bd7ff","#3674c9"],Grass:["#a5e67e","#4a9c54"],Psychic:["#ef9bdf","#9657bd"],Fighting:["#e9a66d","#a65b32"],Darkness:["#8d83a8","#30283e"],Metal:["#d8e0e9","#78879b"],Fairy:["#ffc4df","#d979a9"],Dragon:["#c5a0f4","#7250a9"],Colorless:["#e4e0d6","#9b978e"]};
    const pair=colors[data.type]||colors.Colorless;
    const grad=c.createLinearGradient(0,0,750,1050);grad.addColorStop(0,pair[0]);grad.addColorStop(1,pair[1]);c.fillStyle=grad;c.fillRect(0,0,750,1050);
    c.fillStyle="#fffdf2";roundRect(c,22,22,706,1006,25,true);
    c.strokeStyle="#c7a74a";c.lineWidth=9;roundRect(c,31,31,688,988,18,false,true);
    c.fillStyle="#282637";roundRect(c,55,53,115,34,8,true);
    c.fillStyle="#fff";c.font="bold 18px Arial";c.fillText(data.stage.toUpperCase(),67,76);
    c.fillStyle="#191821";c.font="bold 48px Arial";c.fillText((data.cardName||"Unnamed").slice(0,20),190,91);
    c.fillStyle="#c73d37";c.font="bold 38px Arial";c.textAlign="right";c.fillText(`${data.hp} HP`,690,91);c.textAlign="left";
    const finishArt=(img)=>{
      c.save();roundRect(c,60,115,630,470,10,true);c.clip();
      if(img){let scale=Math.max(630/img.width,470/img.height);let w=img.width*scale,h=img.height*scale;c.drawImage(img,(750-w)/2,115+(470-h)/2,w,h);}
      else {const ag=c.createLinearGradient(60,115,690,585);ag.addColorStop(0,"#b5e7e5");ag.addColorStop(1,"#f4df90");c.fillStyle=ag;c.fillRect(60,115,630,470);c.fillStyle="#4a6570";c.font="bold 52px Arial";c.textAlign="center";c.fillText("YOUR ARTWORK",375,365);c.textAlign="left";}
      c.restore();c.strokeStyle="#c7a74a";c.lineWidth=9;roundRect(c,60,115,630,470,10,false,true);
      c.fillStyle="#fff";c.fillRect(60,540,630,45);c.fillStyle="#20202a";c.font="18px Arial";c.fillText(data.description||"",75,568,600);
      let y=660;
      [[data.attack1,data.damage1],[data.attack2,data.damage2]].forEach(([attack,damage])=>{
        c.fillStyle="#9b6e08";c.font="bold 26px Arial";c.fillText("✦  ✦",75,y);
        c.fillStyle="#20202a";c.font="bold 30px Arial";c.fillText(attack||"Attack",190,y);
        c.textAlign="right";c.font="bold 40px Arial";c.fillText(damage||"0",675,y);c.textAlign="left";
        c.strokeStyle="#b9b5a7";c.lineWidth=2;c.beginPath();c.moveTo(75,y+22);c.lineTo(675,y+22);c.stroke();y+=105;
      });
      c.fillStyle="#666";c.font="bold 16px Arial";c.fillText("WEAKNESS",75,900);c.fillText("RESISTANCE",280,900);c.fillText("RETREAT",500,900);
      c.fillStyle="#25232a";c.font="bold 22px Arial";c.fillText(data.weakness||"—",75,930);c.fillText(data.resistance||"—",280,930);c.fillText("✦".repeat(Math.max(0,Math.min(5,Number(data.retreat)))),500,930);
      c.fillStyle="#777";c.font="16px Arial";c.fillText(`FAN-MADE CUSTOM CARD • ${data.rarity.toUpperCase()}`,60,980);
      c.textAlign="right";c.fillStyle="#333";c.font="bold 18px Arial";c.fillText(data.number||"",690,980);c.textAlign="left";
      resolve(canvas);
    };
    if(data.artwork){const img=new Image();img.onload=()=>finishArt(img);img.onerror=()=>finishArt(null);img.src=data.artwork;}else finishArt(null);
  });
}
function roundRect(ctx,x,y,w,h,r,fill,stroke=false){ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill)ctx.fill();if(stroke)ctx.stroke();}
async function exportCard(data=getCard()){
  try{
    const canvas=await drawCardCanvas(data);
    const a=document.createElement("a");a.download=(data.cardName||"custom-card").trim().replace(/[^a-z0-9]+/gi,"-").toLowerCase()+".png";a.href=canvas.toDataURL("image/png");a.click();setStatus("PNG exported.");
  }catch(e){setStatus("Export failed. Please try again.");}
}
$("exportBtn").addEventListener("click",()=>exportCard());
$("resetBtn").addEventListener("click",()=>{
  if(!confirm("Reset the editor to its starter card?"))return;
  $("cardName").value="Voltiger";$("hp").value=120;$("type").value="Lightning";$("stage").value="Basic";$("rarity").value="Common";$("description").value="A bright and curious creature that stores energy in its tail.";$("attack1").value="Spark Dash";$("damage1").value=40;$("attack2").value="Thunder Burst";$("damage2").value=90;$("weakness").value="Fighting";$("resistance").value="Metal";$("retreat").value=2;$("number").value="014/120";artworkData="";$("artwork").value="";updatePreview();setStatus("Editor reset.");
});
if("serviceWorker" in navigator && location.protocol.startsWith("http")) window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInstall=e;$("installBtn").classList.remove("hidden");});
$("installBtn").addEventListener("click",async()=>{if(!deferredInstall)return;deferredInstall.prompt();await deferredInstall.userChoice;deferredInstall=null;$("installBtn").classList.add("hidden");});
updatePreview();renderCollection();