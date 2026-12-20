(function(){
"use strict";
const D=window.DDJ,$=id=>document.getElementById(id);
const C=()=>window.DDJ_COMM||{intro:[],ch:{},edition:{edits:[],not_followed:[],sources:{}}};
const HAN=/[㐀-鿿\u{20000}-\u{2ffff}]/u;
const D10="〇一二三四五六七八九",cn=n=>n<10?D10[n]:n<20?"十"+(n%10?D10[n%10]:""):D10[Math.floor(n/10)]+"十"+(n%10?D10[n%10]:"");
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const zhWrap=s=>esc(s).replace(/([㐀-鿿\u{20000}-\u{2ffff}□﹦][㐀-鿿\u{20000}-\u{2ffff}□﹦，。；：？！、「」]*)/gu,'<span class="zhi">$1</span>');
const NCH=81,G=window.Globe||{};
const VERSION="3.4";
// Where a coffee can be left. Empty: no link anywhere. Never shown in the Google Play build (its rules on outside payments).
const SUPPORT_URL="";
const NB=window.NativeBridge,CHANNEL=NB&&NB.channel?NB.channel():(NB?"direct":"web");
const canSupport=!!SUPPORT_URL&&CHANNEL!=="play";

// ---------- settings ----------
const SKEY="uncarved-settings";
const S=Object.assign({sound:true,haptics:true,autoRead:true,pinyin:true,size:1,pace:1.7,flow:false,lang:(l=>/^zh/.test(l)?(/hant|tw|hk|mo/.test(l)?"zh":"hans"):"en")((navigator.language||"").toLowerCase())},JSON.parse(localStorage.getItem(SKEY)||"{}"));
const saveS=()=>{localStorage.setItem(SKEY,JSON.stringify(S));apply();};
const ZT=(window.DDJ_ZH||{}).ch;
const HS=window.DDJ_HANS;
const isZh=()=>S.lang!=="en"&&!!ZT;
const isHans=()=>S.lang==="hans"&&!!HS&&!!ZT;
const HMAP=new Map();if(HS)for(let i=0;i<HS.map.length;i+=2)HMAP.set(HS.map[i],HS.map[i+1]);
const toHans=t=>isHans()?[...t].map(c=>HMAP.get(c)||c).join(""):t;
const tr=(en,z)=>isZh()?toHans(z):en;
const kz=c=>{const z=window.DDJ_ZH&&window.DDJ_ZH.key;if(!isZh()||!z||!z[c])return null;return isHans()&&HS.key&&HS.key[c]?HS.key[c]:z[c];};
const ttl=k=>isHans()?HS.titles[k]:D.TITLES[k][0];
const WEDZ=["河上公","傅奕","帛書甲","帛書乙"];
const edName=e=>isZh()?toHans(WEDZ[e]):D.WED[e];
function apply(){if(G.set)G.set({sound:S.sound,haptics:S.haptics,autoRead:S.autoRead,pace:S.pace,flow:S.flow,lang:isZh()?"zh":"en",hans:isHans()});document.documentElement.style.setProperty("--fs",S.size);
  document.documentElement.lang=isHans()?"zh-Hans":isZh()?"zh-Hant":"en";document.body.classList.toggle("zh",isZh());
  if(isZh()&&apply.fz!==S.lang&&document.fonts){apply.fz=S.lang;const t=[...new Set((isHans()?HS.bh:ZT).flat(2).join(""))].join("");document.fonts.load('400 20px "UI Serif TC"',t).catch(()=>{});}
  const hint=$("hint");if(hint)hint.textContent=tr("turn it with a finger · let go, and it reads","用手指轉動它 · 放手，它便誦讀");}
apply();

// ---------- the text, cut into passages as the globe cuts it ----------
const glyphsOf=k=>[...D.DATA.ch[k][1]].filter(c=>HAN.test(c));
function passages(k){
  const txt=D.DATA.ch[k][1],g=glyphsOf(k),an=D.ANCHORS[k+1]||[],cuts=[0];
  for(const a of an){const i=g.join("").indexOf(a,cuts[cuts.length-1]+1);cuts.push(i>0?i:cuts[cuts.length-1]+1);}
  cuts.push(g.length);
  // split the punctuated text at the same glyph boundaries
  const parts=[];let gi=0,cur="",ci=1;
  for(const ch of txt){
    if(HAN.test(ch)){if(gi===cuts[ci]){parts.push(cur);cur="";ci++;}gi++;}
    cur+=ch;
  }
  parts.push(cur);
  const en=D.DATA.en[k].split("\n\n");
  const bh=isHans()?HS.bh[k]:ZT&&ZT[k]?ZT[k]:[];
  let off=0;const ht=isHans()?HS.text[k]:null;
  return parts.map((zt,s)=>{const zh=ht?ht.slice(off,off+zt.length):zt;off+=zt.length;return{zh,zt,en:en[s]||"",bh:(bh[s]||[]).join("\n"),a:cuts[s],b:cuts[s+1]};});
}
const tl=p=>isZh()&&p.bh?p.bh:p.en;
const firstLine=k=>{const t=isHans()?HS.text[k]:D.DATA.ch[k][1];const m=t.match(/^[^，。；：？！]+/);return m?m[0]:t.slice(0,8);};

// ---------- panels and the back button ----------
const stack=[];
function cover(on){document.body.classList.toggle("covered",on);if(on){G.pause&&G.pause();}else{G.resume&&G.resume();}}
function openPanel(id,render){
  const el=$(id);if(render)render();
  el.classList.add("open");el.setAttribute("aria-hidden","false");
  if(!stack.includes(id)){stack.push(id);history.pushState({p:id},"");}
  if(id==="sheet")cover(true);
  hideCard();
}
function closeTop(fromPop){
  const id=stack.pop();if(!id)return false;
  const el=$(id);el.classList.remove("open");el.setAttribute("aria-hidden","true");
  if(id==="sheet")cover(false);
  hideGloss();
  if(!fromPop)history.back();
  return true;
}
window.addEventListener("popstate",()=>{if(stack.length)closeTop(true);});
window.__back=()=>{if($("gloss").classList.contains("on")){hideGloss();return true;}if(stack.length){closeTop(false);return true;}return false;};
$("lib").querySelector(".scrim").addEventListener("click",()=>closeTop(false));

// ---------- the library ----------
function renderLib(){
  const st=G.state?G.state():{pressed:0,total:5286,k:1};
  const pct=Math.round(100*st.pressed/st.total);
  let h=`<div class="brand"><i class="seal">樸</i><div><b>UNCARVED</b><span>${tr("道德經 · TAO TE CHING","道德經 · 老子")}</span></div></div>
  <div class="nav">
    <button data-go="intro"><b>${tr("How to hold it","用法")}</b><i>用</i></button>
    <button data-go="ask"><b>${tr("Ask the Way","問道")}</b><i>問</i></button>
    <button data-go="book"><b>${tr("The book and this edition","關於此書與此版本")}</b><i>經</i></button>
    <button data-go="settings"><b>${tr("Settings","設定")}</b><i>設</i></button>
  </div>
  <div class="prog"><small>${st.pressed?tr(`${st.pressed.toLocaleString()} of ${st.total.toLocaleString()} characters read into the stone`,`石上已讀 ${st.pressed} 字，共 ${st.total} 字`):tr("Nothing read into the stone yet","石上還沒有讀過的字")}</small><div class="bar"><i style="width:${pct}%"></i></div></div>
  <div class="label">${tr("The eighty-one chapters","八十一章")}</div><div class="chlist">`;
  for(let k=0;k<NCH;k++){const zh=ttl(k),en=D.TITLES[k][1];
    h+=`<button data-ch="${k+1}" class="${st.k===k+1?"here":""}"><span class="n">${k+1}</span><span class="zh">${esc(zh)}</span>${isZh()?"":`<span class="en">${esc(en)}</span>`}<span class="l">${esc(firstLine(k))}</span></button>`;}
  h+="</div>";
  if(canSupport)h+=`<p class="tip">${tr("Uncarved is free, with nothing to buy and nothing collected.<br>If it gave you something, ","樸是免費的，沒有要買的東西，也不收集任何資料。<br>如果它給了你什麼，可以")}<a href="${esc(SUPPORT_URL)}" target="_blank" rel="noopener">${tr("leave a coffee","請我喝杯咖啡")}</a>${tr(".","。")}</p>`;
  h+=`<p class="ver">${tr("Uncarved","樸")} ${VERSION} · <a href="#" data-x="privacy">${tr("privacy","隱私")}</a></p>`;
  const p=$("lib").querySelector(".panel");p.innerHTML=h;
  const here=p.querySelector(".here");if(here)setTimeout(()=>here.scrollIntoView({block:"center"}),60);
}
$("lib").addEventListener("click",e=>{
  const a=e.target.closest("a[data-x]");if(a){e.preventDefault();closeTop(false);setTimeout(()=>openPage(a.dataset.x),80);return;}
  const b=e.target.closest("button");if(!b)return;
  if(b.dataset.ch){const k=+b.dataset.ch;closeTop(false);setTimeout(()=>openChapter(k),80);return;}
  const go=b.dataset.go;closeTop(false);
  setTimeout(()=>{if(go==="ask")ask();else openPage(go);},80);
});
$("bLib").addEventListener("click",()=>{G.unlock&&G.unlock();openPanel("lib",renderLib);});
$("bAsk").addEventListener("click",()=>{G.unlock&&G.unlock();ask();});

// ---------- a chapter ----------
let curK=1;
function openChapter(k,section){
  curK=k;openPanel("sheet",()=>renderChapter(k));
  const sh=$("sheet").querySelector(".sheetIn");
  setTimeout(()=>{if(section){const el=sh.querySelector("#sec-"+section);if(el)el.scrollIntoView({behavior:"smooth"});}else sh.scrollTop=0;},section?420:0);
}
function chapterHTML(k){
  const i=k-1,zh=ttl(i),en=D.TITLES[i][1],cm=C().ch[k]||{};
  const ps=passages(i),py=D.PY[i];
  let h=`<div class="hdr"><button data-x="close" aria-label="Close">✕</button><span class="mid">第${cn(k)}章</span><span><button data-x="prev" aria-label="Previous chapter">‹</button><button data-x="next" aria-label="Next chapter">›</button></span></div><div class="page">
  <div class="hero"><div class="num">${k}</div><div class="zh">${esc(zh)}</div>${isZh()?"":`<div class="en">${esc(en)}</div>`}</div>`;
  if(cm.lead&&!isZh())h+=`<p class="lead">${zhWrap(cm.lead)}</p>`;
  h+=`<div class="acts"><button class="pill red" data-x="globe">${tr("Read it on the stone","在石上讀")}</button><button class="pill" data-x="share">${tr("Share","分享")}</button></div>`;
  ps.forEach((p,s)=>{
    let gi=p.a,z="";
    for(const c of p.zh){if(HAN.test(c)){const r=S.pinyin?`<rt>${esc(py[gi]||"")}</rt>`:"";z+=`<ruby class="c" data-g="${gi}">${c}${r}</ruby>`;gi++;}else if(c.trim())z+=`<span class="p">${esc(c)}</span>`;}
    h+=`<div class="pass" id="p-${s}"><div class="zh">${z}</div><div class="en${isZh()?" bh":""}">${esc(tl(p)).replace(/\n/g,"<br>")}</div><button class="exb" data-x="exam" data-s="${s}"><b>釋</b> ${tr("examine","細讀")}</button></div>`;
  });
  // the other editions
  let ed="";
  ps.forEach((p,s)=>{ed+=edBlock(k,s,p,false);});
  h+=`<h3 class="sec" id="sec-editions">${tr("Other editions","其他版本")}</h3><div class="eds">${ed||`<p class="note" style="text-align:center">${tr("Every edition reads these lines the same way.","各版本這幾句都相同。")}</p>`}<p class="note">${tr("Red: where an edition reads differently from Wang Bi. □: lost from the silk. A red dot: a word Wang Bi has that this edition lacks.","紅字：與王弼本不同之處。□：帛書殘缺。紅點：王弼本有而此本沒有的字。")}</p></div>`;
  // the commentary
  if(cm.ex){
    const para=a=>(a||[]).map(x=>`<p>${zhWrap(x)}</p>`).join("");
    h+=`<h3 class="sec" id="sec-comm">${tr("Commentary","評注（英文）")}</h3><div class="comm">${isZh()?'<p class="note ctr">評注目前只有英文。</p>':""}<h4>What the characters say</h4>${para(cm.ex)}<h4>How it is built</h4>${para(cm.an)}<h4>What is at stake</h4>${para(cm.di)}</div>`;
  }
  // the key words in this chapter
  const seen=new Set(),kw=[];for(const c of glyphsOf(i)){if(D.KEY[c]&&!seen.has(c)){seen.add(c);kw.push(c);}}
  if(kw.length){h+=`<h3 class="sec">${tr("Key words","關鍵字")}</h3><div class="kw">`+kw.map(c=>{const z=kz(c);return z?`<div><b>${z[2]||c}</b><em>${esc(z[0])}</em><p>${esc(z[1])}</p></div>`:`<div><b>${c}</b><em>${esc(D.KEY[c].en)}</em><p>${zhWrap(D.KEY[c].note)}</p></div>`;}).join("")+`</div>`;}
  const pk=k>1?k-1:81,nk=k<81?k+1:1;
  h+=`<div class="navch"><button data-x="prev"><small>‹ ${pk}</small><b>${esc(ttl(pk-1))}</b></button><button data-x="next"><small>${nk} ›</small><b>${esc(ttl(nk-1))}</b></button></div>
  <p class="note" style="text-align:center;margin-top:30px">${tr(`Wang Bi’s text · English translation and commentary made with Claude · <a href="#" data-x="book" style="color:var(--muted)">about this edition</a>`,`王弼本 · 白話、英譯與評注由 Claude 協助完成 · <a href="#" data-x="book" style="color:var(--muted)">關於此版本</a>`)}</p></div>`;
  return h;
}
function edBlock(k,s,p,full){
  const rows=D.WIT[k+"."+s];if(!rows)return "";
  let ed=`<div class="blk"><div class="wr"><span>${tr("Wang Bi","王弼")}</span><span class="t" style="color:var(--bone)">${esc(p.zt.replace(/[，。；：？！、「」（）]/g,""))}</span></div>`;
  for(const [e,t,m,o] of rows){const om=new Set(o);let z="";[...t].forEach((c,j)=>{if(om.has(j))z+="<u>·</u>";z+=c==="□"?"<i>□</i>":m[j]==="1"?"<b>"+esc(c)+"</b>":esc(c);});
    ed+=`<div class="wr"><span>${edName(e)}</span><span class="t">${z}</span></div>`;}
  const X=window.DDJ_EXAM||{},vn=full&&X.var?X.var[k+"."+s]:null;
  if(isZh()){}
  else if(vn&&vn.length)ed+=vn.map(x=>`<div class="nt">${zhWrap(x)}</div>`).join("");
  else{const nt=D.WNOTE[k+"."+s];if(nt)ed+=`<div class="nt">${zhWrap(nt)}</div>`;}
  return ed+"</div>";
}
// ---------- one passage, examined ----------
let curS=0;
const SECN={ex:"What the characters say",an:"How it is built",di:"What is at stake"};
function openExamine(k,s){curK=k;curS=s;openPanel("sheet",()=>renderExamine(k,s));$("sheet").querySelector(".sheetIn").scrollTop=0;}
function examineHTML(k,s){
  const i=k-1,ps=passages(i),p=ps[s]||ps[0],py=D.PY[i],tz=ttl(i),te=D.TITLES[i][1],X=window.DDJ_EXAM||{wb:{},var:{},para:{},nowb:{}},key=k+"."+s,cm=C().ch[k]||{};
  let h=`<div class="hdr"><button data-x="close" aria-label="Close">✕</button><span class="mid">第${cn(k)}章 · ${s+1}/${ps.length}</span><span><button data-x="pprev" aria-label="Previous passage">‹</button><button data-x="pnext" aria-label="Next passage">›</button></span></div><div class="page exam">
  <div class="ehero"><span class="num">${k}</span><span class="zh">${esc(tz)}</span>${isZh()?"":`<span class="en">${esc(te)}</span>`}</div>`;
  let gi=p.a,z="";
  for(const c of p.zh){if(HAN.test(c)){const r=S.pinyin?`<rt>${esc(py[gi]||"")}</rt>`:"";z+=`<ruby class="c" data-g="${gi}">${c}${r}</ruby>`;gi++;}else if(c.trim())z+=`<span class="p">${esc(c)}</span>`;}
  h+=`<div class="pass"><div class="zh">${z}</div><div class="en${isZh()?" bh":""}">${esc(tl(p)).replace(/\n/g,"<br>")}</div></div>`;
  // Wang Bi
  const wb=X.wb[key]||[];
  h+=`<h3 class="sec">${tr("Wang Bi’s notes","王弼注")}</h3>`;
  if(wb.length){
    h+=`<p class="note ctr">${tr("Wang Bi (226–249) wrote these notes between the lines of the text. Chinese from the same Daozang print as the text above; English made for this edition.","王弼（226–249）在經文行間所作的注，據與經文相同的《道藏》本。")}</p>`;
    h+=wb.map(([lem,zh,en],wi)=>{if(isHans()&&HS.wb[key]&&HS.wb[key][wi])[lem,zh]=[lem?HS.wb[key][wi][0]:lem,HS.wb[key][wi][1]];return `<div class="wbn">${lem?`<div class="lem">${esc(lem)}</div>`:""}<div class="z">${esc(zh)}</div>${isZh()?"":`<div class="e">${zhWrap(en||"")}</div>`}</div>`;}).join("");
  }else if(X.wbnext&&X.wbnext[key]){const t=+X.wbnext[key].split(".")[1];h+=`<p class="note ctr">${tr("Wang Bi comments on these lines together with the lines that follow.","王弼把這幾句與下文合在一起注釋。")}</p><div class="acts"><button class="pill" data-x="pgo" data-s="${t}">${tr(`Wang Bi on passage ${t+1} ›`,`第${t+1}段的王弼注 ›`)}</button></div>`;}
  else h+=`<p class="note ctr">${isZh()?(k===31?"王弼對這一章沒有注。歷來有人懷疑此章晚出，或混入了古注；郭店楚簡（約公元前300年）有此章後半。":"王弼對這幾句沒有注。"):zhWrap((X.nowb&&X.nowb[k])||"Wang Bi has no note on these lines.")}</p>`;
  // other editions
  const ed=edBlock(k,s,p,true);
  h+=`<h3 class="sec">${tr("Other editions","其他版本")}</h3><div class="eds">${ed||`<p class="note ctr">${tr("Every edition reads these lines the same way.","各版本這幾句都相同。")}</p>`}${ed&&isZh()?'<p class="note">紅字：與王弼本不同之處。□：帛書殘缺。紅點：王弼本有而此本沒有的字。﹦：帛書的重文號。帛書常以音近字相代（聲代聖、胃代謂、亓代其、恆代常）；後世改「邦」為「國」，是避漢高祖劉邦之諱。</p>':""}${ed&&!isZh()?'<p class="note">Red: where an edition reads differently from Wang Bi. □: lost from the silk. A red dot: a word Wang Bi has that this edition lacks. ﹦: the silk’s mark for “repeat the word”. The silk often writes one character for another of similar sound (聲 for 聖, 胃 for 謂, 亓 for 其, 恆 for 常); it has 邦, “state”, where later copies have 國, after the Han founder Liu Bang made 邦 taboo. The notes mention such spellings only when the meaning changes.</p>':""}</div>`;
  // the commentary on these lines
  const pr=X.para[key]||[];
  if(pr.length&&!isZh()){
    h+=`<h3 class="sec">From the commentary</h3><div class="comm">`;
    let last="";for(const [sec,j] of pr){const t=(cm[sec]||[])[j];if(!t)continue;if(sec!==last){h+=`<h4>${SECN[sec]}</h4>`;last=sec;}h+=`<p>${zhWrap(t)}</p>`;}
    h+=`</div>`;
  }
  h+=`<div class="acts" style="margin-top:34px"><button class="pill red" data-x="chapter">${tr("The whole chapter","全章")}</button><button class="pill" data-x="globeP">${tr("Read it on the stone","在石上讀")}</button></div>
  <p class="note" style="text-align:center;margin-top:30px">${tr(`Wang Bi’s text and notes · English translation and commentary made with Claude · <a href="#" data-x="book" style="color:var(--muted)">about this edition</a>`,`王弼本 · 白話、英譯與評注由 Claude 協助完成 · <a href="#" data-x="book" style="color:var(--muted)">關於此版本</a>`)}</p></div>`;
  return h;
}
function renderExamine(k,s){curK=k;curS=s;const sh=$("sheet").querySelector(".sheetIn");sh.innerHTML=examineHTML(k,s);sh.setAttribute("aria-label","Chapter "+k+", passage "+(s+1));}
function stepPassage(d){let k=curK,s=curS+d;const n=passages(k-1).length;if(s<0){k=k>1?k-1:81;s=passages(k-1).length-1;}else if(s>=n){k=k<81?k+1:1;s=0;}renderExamine(k,s);$("sheet").querySelector(".sheetIn").scrollTop=0;}
window.addEventListener("globe:examine",e=>openExamine(e.detail.k,e.detail.s));
function renderChapter(k){const sh=$("sheet").querySelector(".sheetIn");sh.innerHTML=chapterHTML(k);sh.setAttribute("aria-label","Chapter "+k);}
$("sheet").addEventListener("click",e=>{
  const c=e.target.closest(".c");if(c){showGloss(+c.dataset.g,c);return;}
  const b=e.target.closest("[data-x]");if(!b){hideGloss();return;}
  e.preventDefault();const x=b.dataset.x;
  if(x==="close")closeTop(false);
  else if(x==="prev"||x==="next"){curK=x==="prev"?(curK>1?curK-1:81):(curK<81?curK+1:1);renderChapter(curK);$("sheet").querySelector(".sheetIn").scrollTop=0;}
  else if(x==="globe"){const k=curK;closeTop(false);setTimeout(()=>{G.goto&&G.goto(k,0);},350);}
  else if(x==="share")shareCard(curK,0);
  else if(x==="exam"){renderExamine(curK,+b.dataset.s);$("sheet").querySelector(".sheetIn").scrollTop=0;}
  else if(x==="pprev"||x==="pnext")stepPassage(x==="pprev"?-1:1);
  else if(x==="pgo"){renderExamine(curK,+b.dataset.s);$("sheet").querySelector(".sheetIn").scrollTop=0;}
  else if(x==="chapter"){renderChapter(curK);const sh=$("sheet").querySelector(".sheetIn");sh.scrollTop=0;setTimeout(()=>{const el=sh.querySelector("#p-"+curS);if(el&&curS)el.scrollIntoView();},30);}
  else if(x==="globeP"){const k=curK,s=curS;closeTop(false);setTimeout(()=>{G.goto&&G.goto(k,s);},350);}
  else if(x==="book"){renderPage("book");$("sheet").querySelector(".sheetIn").scrollTop=0;}
  else if(x==="intro"||x==="settings"){renderPage(x);}
});

// ---------- one character, from a chapter page ----------
const PYT={"ā":1,"ē":1,"ī":1,"ō":1,"ū":1,"ǖ":1,"á":2,"é":2,"í":2,"ó":2,"ú":2,"ǘ":2,"ǎ":3,"ě":3,"ǐ":3,"ǒ":3,"ǔ":3,"ǚ":3,"à":4,"è":4,"ì":4,"ò":4,"ù":4,"ǜ":4};
let COUNT=null;
function showGloss(gi,el){
  const k=curK-1,g=glyphsOf(k),c=g[gi],py=D.PY[k][gi]||"",key=D.KEY[c];
  if(!COUNT){COUNT=new Map();for(let i=0;i<81;i++)for(const x of glyphsOf(i))COUNT.set(x,(COUNT.get(x)||0)+1);}
  const G2=D.GLOSS[c]||[];const tn=[...py].map(x=>PYT[x]).find(Boolean)||5;
  const e=G2.find(r=>[...r[0]].map(x=>PYT[x]).find(Boolean)===tn)||G2[0]||["",0,""];
  const n=COUNT.get(c)||1;
  const gl=$("gloss");
  const shown=el.textContent.replace(py,"").trim()||c;
  gl.innerHTML=isZh()?`<div class="big">${shown}</div><div class="tx"><div class="py">${esc(py)}${shown!==c?`<i>${tr("","繁：")}${c}</i>`:""}</div>${kz(c)?`<div class="gl"><b>${esc(kz(c)[0])}</b>　${esc(kz(c)[1])}</div>`:""}<div class="ct">${tr("","全書出現")} ${n} ${tr("","次")}</div></div>`:`<div class="big">${c}</div><div class="tx"><div class="py">${esc(py)}${key?`<i>${esc(key.en)}</i>`:""}</div><div class="gl">${esc(key?key.note:senses(e[2]))}</div><div class="ct">${n===1?"once":n+" times"} in the book · meanings from CC-CEDICT</div></div>`;
  gl.classList.add("on");
  document.querySelectorAll(".c.sel").forEach(x=>x.classList.remove("sel"));el.classList.add("sel");
}
const senses=t=>{const a=(t||"").split("; ").filter(x=>!/^(surname|short name|abbr|old variant|variant of|CL:|used in|see )/i.test(x));return (a.length?a:(t||"").split("; ")).slice(0,4).join("; ");};
function hideGloss(){$("gloss").classList.remove("on");document.querySelectorAll(".c.sel").forEach(x=>x.classList.remove("sel"));}
$("gloss").addEventListener("click",hideGloss);

// ---------- pages: how to hold it, the book, settings ----------
const INTRO_ZH=`<h2>用法</h2><p>整部《道德經》都刻在這塊石頭上：八十一章，五千二百八十六字，一條螺旋形的刻槽，從北極一直繞到南極。觸摸它之前，什麼都不必解釋。</p>
    <div class="gest">
      <div><b>轉</b><span><em>轉動它</em>經過中線的每一個字，都按它自己的普通話聲調被撥響。用力一撥，它會像古箏一樣流過。</span></div>
      <div><b>靜</b><span><em>放手</em>石頭停下來時，鏡頭下的那一段會一起升起。聲音逐字吟唱，唱到哪個字，哪個字就亮起金光，接著是白話。它會一直停在那裡：輕點進入下一段，或轉動石頭去別處。</span></div>
      <div><b>觸</b><span><em>點一個字</em>聽它的讀音。點石頭，一圈漣漪會在文字間散開。</span></div>
      <div><b>聚</b><span><em>按住它</em>按住不放，字會像鐵屑一樣聚到你的指尖。拖動它們；放手，它們便落回原位。</span></div>
      <div><b>問</b><span><em>問道</em>心裡想著一個問題，然後搖一搖手機，或按「問」。石頭會旋轉，落在一段經文上。兩千年來，人們一直這樣讀這本書。</span></div>
      <div><b>釋</b><span><em>細讀一段</em>點經文下方的「釋」：王弼的注，以及各個古本的異文。</span></div>
      <div><b>章</b><span><em>打開一章</em>誦讀時點章名，或按「樸」打開目錄：附拼音的經文、並列的古抄本與白話。</span></div>
    </div>`;
function bookZh(){const cm=C();return `<h2>關於此書</h2><p>《老子》，又稱《道德經》，約五千字，成書於戰國時代。現存最早的抄本是約公元前300年下葬的郭店楚簡。相傳作者是老子，但他的生平沒有確切可考的記載。兩千多年來，人們把它讀作哲學、治國之書、修身之法，也奉為經典。它是被翻譯得最多的中文典籍。</p>
    <h4>石上的經文</h4><p>王弼本，據明正統《道藏》（1445年）所收本，取自漢籍リポジトリ（Kanseki Repository）的數位版。王弼（226–249）的注是後世讀《老子》最主要的依據，他的本子就是通常所說的通行本。與此石的初版相比，經文改動了 ${cm.edition.edits.length} 處；《道藏》刻本的十處抄寫錯誤未予採用。全部列於下方。字形採用標準繁體。</p>
    <h4>其他版本</h4><p>每段旁列出：河上公本（據《四部叢刊》影宋本）、傅奕《道德經古本篇》（唐），以及長沙馬王堆漢墓出土、公元前168年下葬的帛書甲本、乙本，逐字照錄。郭店楚簡因尚無可靠的數位釋文，暫未收入。</p>
    <h4>白話</h4><p>白話語譯依王弼注的理解譯出，與英譯一致，由 Claude 協助完成，尚待中文讀者校閱。章節評注與關鍵字目前只有英文。</p>
    <h4>讀音、字義、字體</h4><p>讀音據 pinyin-pro，聲調經人工校對。字義取自 CC-CEDICT（CC BY-SA 4.0）。漢字使用 Noto Serif CJK TC 與 Noto Serif TC（SIL Open Font License）；英文使用 Old Standard TT 與 Cormorant Garamond。</p>
    <h4>經文的全部改動</h4><table class="chg">${cm.edition.edits.map(e=>`<tr><td>${e.ch}</td><td class="zhi">${esc(e.old)}</td><td class="zhi">${esc(e.new)}</td><td>${esc(e.note||e.kind)}</td></tr>`).join("")}</table>
    <h4>未採用的《道藏》抄寫錯誤</h4><table class="chg">${cm.edition.not_followed.map(e=>`<tr><td>${e.ch}</td><td class="zhi">${esc(e.keep)}</td><td class="zhi">${esc(e.daozang.replace("DZ ",""))}</td><td>${esc(e.why)}</td></tr>`).join("")}</table>`;}
function openPage(p){openPanel("sheet",()=>renderPage(p));}
function renderPage(p){
  const sh=$("sheet").querySelector(".sheetIn");let h=`<div class="hdr"><button data-x="close" aria-label="Close">✕</button><span class="mid">${{intro:"用",book:"經",settings:"設",privacy:"私"}[p]}</span><span style="width:44px"></span></div><div class="page prose">`;
  if(p==="intro"&&isZh()){
    h+=toHans(INTRO_ZH);
  }else if(p==="book"&&isZh()){
    h+=toHans(bookZh());
  }else if(p==="privacy"&&isZh()){
    h+=toHans(`<h2>隱私</h2><p>樸不收集任何資料。沒有帳號、沒有分析、沒有廣告、沒有追蹤；手機上的應用程式完全不使用網路。</p><p>你的設定、你在石上的位置和閱讀進度，都只存在你自己的裝置上；除非你自己分享卡片，否則不會離開它。解除安裝應用程式，或清除瀏覽器中此網站的資料，就會刪除它們。</p><p>應用程式不要求任何權限。分享卡片在你的裝置上製作，再交給你選擇的應用程式。</p><p class="note">樸 ${VERSION}。同一份聲明也在網上：superdenis777.github.io/uncarved/privacy/</p>`);
  }else if(p==="intro"){
    h+=`<h2>How to hold it</h2><p>The whole of the Tao Te Ching is carved on this stone: 81 chapters, 5,286 characters, one spiral groove from the north pole to the south. Nothing on it needs explaining before you touch it.</p>
    <div class="gest">
      <div><b>轉</b><span><em>Turn it</em>Every character that passes the middle is plucked in its own Mandarin tone. Flick it hard and it runs like a zither.</span></div>
      <div><b>靜</b><span><em>Let go</em>When it comes to rest, the passage under the lens rises. A voice sings it, lighting each character in gold, and the English follows. It stays as long as you like: tap for the next passage, or turn the stone to go elsewhere.</span></div>
      <div><b>觸</b><span><em>Touch a character</em>Its sound and meaning. Touch the stone and a ripple runs through the text.</span></div>
      <div><b>聚</b><span><em>Hold it</em>Press and hold. The characters gather round your finger like iron filings. Drag them. Let go and they fall back into place.</span></div>
      <div><b>問</b><span><em>Ask the Way</em>Hold a question in mind, then shake the phone or press 問. The stone spins and lands on a passage. People have read this book that way for two thousand years.</span></div>
      <div><b>釋</b><span><em>Examine a passage</em>Touch 釋 under a passage, on the stone or on a chapter page: Wang Bi’s own notes in Chinese and English, what the oldest editions change, and the commentary on those lines.</span></div>
      <div><b>章</b><span><em>Open a chapter</em>Touch the chapter’s name while it reads, or open the library with 樸: the text with pinyin, the oldest manuscripts beside it, and a commentary on every chapter.</span></div>
    </div>`;
  }else if(p==="book"){
    const cm=C();
    h+=`<h2>The book</h2><p>The <i>Laozi</i>, also called the <i>Tao Te Ching</i> (道德經, “the classic of the Way and its virtue”), is a book of about five thousand characters from China’s Warring States period. Its oldest surviving copy, on bamboo slips, was buried around 300 BCE. It is credited to Laozi, “the old master”, about whom nothing certain is known. It has been read as philosophy, as a manual for rulers, as instruction for the body, and as scripture. It is the most translated book in Chinese.</p>
    <h4>The text on the stone</h4><p>Wang Bi’s text (王弼本), as printed in the Ming Daoist canon of 1445 (Daozang, DZ 690), from the Kanseki Repository’s digital edition. Wang Bi (226–249) wrote the commentary through which the book was read for most of its history, and his text is what scholars call the received text. ${cm.edition.edits.length} places differ from the first version of this globe; ten copying errors in the Daozang print are corrected; every one is listed below. Characters are given in standard traditional forms.</p>
    <h4>The other editions</h4><p>Beside each passage: Heshang Gong’s text (Han, by tradition; checked against the Song print in the Sibu congkan), Fu Yi’s “ancient text” (Tang), and the two silk manuscripts from Mawangdui, buried in 168 BCE, transcribed letter for letter. The Guodian slips are not yet included, because no reliable digital transcription exists.</p>
    <h4>The English and the commentary</h4>${(cm.intro||[]).map(x=>`<p>${zhWrap(x)}</p>`).join("")}
    <h4>Sound, meanings, type</h4><p>Readings in context from pinyin-pro, with tones checked by hand. Meanings from CC-CEDICT (CC BY-SA 4.0). Characters set in Noto Serif CJK TC and Noto Serif TC (SIL Open Font License); English in Old Standard TT and Cormorant Garamond.</p>
    <h4>Every change to the Chinese</h4><table class="chg">${cm.edition.edits.map(e=>`<tr><td>${e.ch}</td><td class="zhi">${esc(e.old)}</td><td class="zhi">${esc(e.new)}</td><td>${esc(e.note||e.kind)}</td></tr>`).join("")}</table>
    <h4>Daozang copying errors not followed</h4><table class="chg">${cm.edition.not_followed.map(e=>`<tr><td>${e.ch}</td><td class="zhi">${esc(e.keep)}</td><td class="zhi">${esc(e.daozang.replace("DZ ",""))}</td><td>${esc(e.why)}</td></tr>`).join("")}</table>
    <p class="note">Data, sources with exact versions, and downloads: superdenis777.github.io/dao-de-qiu/about.html</p>`;
  }else if(p==="settings"){
    const sw=(k,t,sub)=>`<label>${t}${sub?`<small>${sub}</small>`:""}<input class="sw" type="checkbox" data-s="${k}" ${S[k]?"checked":""}></label>`;
    const langRow=ZT?`<label>${tr("Language","語言")}<small>${tr("what is shown under the text","經文下方的文字")}</small><span class="seg">${[["en","English"],["zh","繁體"],["hans","简体"]].map(([v,t])=>`<button data-lang="${v}" class="${S.lang===v?"on":""}">${t}</button>`).join("")}</span></label>`:"";
    h+=`<h2>${tr("Settings","設定")}</h2><div class="set">${langRow}${sw("sound",tr("Sound","聲音"),tr("the voice, the strings, the bowl","人聲、琴弦、缽"))}${sw("haptics",tr("Vibration","震動"),tr("a tick under the finger","指下輕輕一觸"))}${sw("autoRead",tr("Read when still","靜時誦讀"),tr("the passage under the lens rises when the stone rests","石頭停下時，鏡頭下的段落升起"))}${sw("flow",tr("Read on by itself","自動續讀"),tr("each passage falls back and the next rises, without a tap","每段落回後，下一段自行升起，不必輕點"))}${sw("pinyin",tr("Pinyin in chapters","章節頁顯示拼音"),tr("the reading above each character","每個字上方的讀音"))}
    <label>${tr("Pace","速度")}<small>${tr("how slowly the voice reads","吟唱的快慢")}</small><span class="seg">${[[2.4,tr("Slow","慢")],[1.7,tr("Calm","中")],[1,tr("Quick","快")]].map(([v,t])=>`<button data-pace="${v}" class="${S.pace==v?"on":""}">${t}</button>`).join("")}</span></label>
    <label>${tr("Text size","字號")}<span class="seg">${[[.9,tr("S","小")],[1,tr("M","中")],[1.15,tr("L","大")]].map(([v,t])=>`<button data-size="${v}" class="${S.size==v?"on":""}">${t}</button>`).join("")}</span></label></div>
    <p class="note" style="margin-top:24px">${tr("Your place and what you have read are kept on this device only. Nothing is collected or sent anywhere.","你讀到哪裡、讀了多少，只存在這部裝置上。不收集、也不傳送任何資料。")}</p>`;
  }else if(p==="privacy"){
    h+=`<h2>Privacy</h2><p>Uncarved collects nothing. It has no accounts, no analytics, no advertising and no tracking, and the app on a phone does not use the internet at all.</p>
    <p>Your settings, your place on the stone and how much you have read are kept on your own device, and leave it only if you share a card yourself. Uninstalling the app, or clearing this site’s data in your browser, removes them.</p>
    <p>The app asks for no permissions. A share card is made on your device and handed to whatever app you choose.</p>
    <p class="note">Uncarved ${VERSION}. The same statement is online at superdenis777.github.io/uncarved/privacy/</p>`;
  }
  h+="</div>";sh.innerHTML=h;
}
$("sheet").addEventListener("change",e=>{const i=e.target.closest("[data-s]");if(!i)return;S[i.dataset.s]=i.checked;saveS();});
$("sheet").addEventListener("click",e=>{const b=e.target.closest("[data-size],[data-pace],[data-lang]");if(!b)return;if(b.dataset.lang)S.lang=b.dataset.lang;else if(b.dataset.pace)S.pace=+b.dataset.pace;else S.size=+b.dataset.size;saveS();renderPage("settings");});

// ---------- ask the Way ----------
let asked=null;
function ask(){hideCard();toast(tr("Hold your question.","心裡想著你的問題。"));G.cast&&G.cast();}
window.addEventListener("globe:landed",e=>{if(e.detail.why==="cast")asked=e.detail;});
window.addEventListener("globe:passageEnd",e=>{const d=e.detail;if(d.once&&asked&&asked.k===d.k&&asked.s===d.s)showCard(d.k,d.s);});
window.addEventListener("globe:readOn",hideCard);
window.addEventListener("globe:hint",e=>toast(tr(e.detail.t,"輕點進入下一段，或轉動石頭去別處。"),4200));
window.addEventListener("globe:openChapter",e=>openChapter(e.detail.k,e.detail.section));
window.addEventListener("globe:shake",()=>toast(tr("You asked the Way.","你向道發問了。")));
function showCard(k,s){
  const o=$("oracle"),zh=ttl(k-1),en=D.TITLES[k-1][1];
  o.innerHTML=`<div class="k">第${cn(k)}章 · ${esc(zh)}</div>${isZh()?"":`<div class="t">${esc(en)}</div>`}<div class="row"><button class="pill red" data-o="exam">${tr("Examine","細讀")}</button><button class="pill" data-o="read">${tr("Chapter","全章")}</button><button class="pill" data-o="share">${tr("Share","分享")}</button><button class="pill" data-o="again">${tr("Again","再問")}</button></div>`;
  o.dataset.k=k;o.dataset.s=s;o.classList.add("on");document.body.classList.add("carded");
}
function hideCard(){$("oracle").classList.remove("on");document.body.classList.remove("carded");}
$("oracle").addEventListener("click",e=>{const b=e.target.closest("[data-o]");if(!b)return;const o=$("oracle"),k=+o.dataset.k,s=+o.dataset.s;
  if(b.dataset.o==="exam"){hideCard();openExamine(k,s);}else if(b.dataset.o==="read"){hideCard();openChapter(k);}else if(b.dataset.o==="share")shareCard(k,s);else{hideCard();ask();}});
let tT=0;function toast(t,ms){let el=document.querySelector(".toast");if(!el){el=document.createElement("div");el.className="toast";document.body.appendChild(el);}el.textContent=t;el.classList.add("on");clearTimeout(tT);tT=setTimeout(()=>el.classList.remove("on"),ms||2200);}

// ---------- a card to share ----------
function wrapZh(x,txt,maxW){const out=[];let line="";for(const c of txt){const t=line+c;if(x.measureText(t).width>maxW&&line){if(/[，。；：？！、」]/.test(c)){out.push(t);line="";continue;}out.push(line);line=c;}else line=t;}if(line)out.push(line);return out;}
function wrapEn(x,txt,maxW){const out=[];for(const para of txt.split("\n")){let line="";for(const w of para.split(" ")){const t=line?line+" "+w:w;if(x.measureText(t).width>maxW&&line){out.push(line);line=w;}else line=t;}out.push(line);}return out;}
async function shareCard(k,s){
  const p=passages(k-1)[s]||passages(k-1)[0],zh=ttl(k-1),en=D.TITLES[k-1][1];
  try{await Promise.all([document.fonts.load('700 60px "UI Serif TC"',p.zh),document.fonts.load('italic 400 40px "Cormorant"'),document.fonts.load('400 30px "Old Standard TT"')]);}catch(e){}
  const W=1080,H=1350,cv=document.createElement("canvas");cv.width=W;cv.height=H;const x=cv.getContext("2d");
  const g=x.createRadialGradient(W*0.5,H*0.42,80,W*0.5,H*0.5,H*0.8);g.addColorStop(0,"#15140f");g.addColorStop(1,"#050506");x.fillStyle=g;x.fillRect(0,0,W,H);
  x.fillStyle="#b3321e";x.fillRect(84,84,64,64);x.fillStyle="#f6ecd6";x.font='700 42px "UI Serif TC","Noto Serif TC",serif';x.textAlign="center";x.textBaseline="middle";x.fillText("樸",116,118);
  x.textAlign="left";x.fillStyle="#8a8274";x.font='500 26px "Cormorant",Georgia,serif';x.fillText("第"+cn(k)+"章 · "+zh+(isZh()?"":"  ·  "+en),170,116);
  let fs=66,ef=40,zl,el;const fit=()=>{x.font=`700 ${fs}px "UI Serif TC","Noto Serif TC",serif`;zl=wrapZh(x,p.zh,W-200);x.font=isZh()?`400 ${ef}px "UI Serif TC","Noto Serif TC",serif`:`italic 400 ${ef}px "Cormorant",Georgia,serif`;el=isZh()&&p.bh?wrapZh(x,p.bh.replace(/\n/g,""),W-220):wrapEn(x,p.en,W-220);return 250+zl.length*fs*1.55+90+el.length*ef*1.4;};
  while(fit()>H-160&&(fs>38||ef>24)){if(fs>38)fs-=3;if(ef>24)ef-=2;}
  if(fit()>H-160){const room=Math.floor((H-160-250-zl.length*fs*1.55-90)/(ef*1.4));el=el.slice(0,Math.max(1,room-1));el[el.length-1]+=" …";}
  let y=250+fs*0.5;x.font=`700 ${fs}px "UI Serif TC","Noto Serif TC",serif`;x.fillStyle="#ece2cc";x.textAlign="center";for(const l of zl){x.fillText(l,W/2,y);y+=fs*1.55;}
  y+=20;x.fillStyle="rgba(239,106,76,.6)";x.fillRect(W/2-24,y,48,2);y+=60;
  x.font=isZh()?`400 ${ef}px "UI Serif TC","Noto Serif TC",serif`:`italic 400 ${ef}px "Cormorant",Georgia,serif`;x.fillStyle="#d4cab4";for(const l of el){x.fillText(l,W/2,y);y+=ef*1.4;}
  x.fillStyle="#6c665c";x.font='300 30px "Cormorant",Georgia,serif';x.fillText(isZh()?"樸  ·  道德經":"U N C A R V E D   ·   Tao Te Ching",W/2,H-96);
  const url=cv.toDataURL("image/png"),text=isZh()?`《道德經》第${cn(k)}章 · ${zh}`:`Tao Te Ching, chapter ${k}: ${en}`;
  if(window.NativeBridge&&window.NativeBridge.shareImage){window.NativeBridge.shareImage(url,text);return;}
  try{const blob=await (await fetch(url)).blob(),file=new File([blob],`tao-te-ching-${k}.png`,{type:"image/png"});
    if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],text});return;}}catch(e){if(e&&e.name==="AbortError")return;}
  const a=document.createElement("a");a.href=url;a.download=`tao-te-ching-${k}.png`;document.body.appendChild(a);a.click();a.remove();
}

// ---------- first hints ----------
const FKEY="uncarved-hints";let hints=+(localStorage.getItem(FKEY)||0);
window.addEventListener("globe:passageEnd",()=>{if(hints<1){hints=1;localStorage.setItem(FKEY,"1");setTimeout(()=>toast(tr("Hold the stone to gather the characters.","按住石頭，字會聚到你的指尖。")),600);}else if(hints<2){hints=2;localStorage.setItem(FKEY,"2");$("bAsk").classList.add("pulse");setTimeout(()=>toast(tr("Shake, or press 問, to ask the Way.","搖一搖手機，或按「問」，向道發問。")),600);}});
window.addEventListener("globe:gather",()=>{if(hints<1){hints=1;localStorage.setItem(FKEY,"1");}});
// the native shell asks for the safe areas it cannot give CSS
window.__insets=(t,b)=>{document.documentElement.style.setProperty("--sat",t+"px");document.documentElement.style.setProperty("--sab",b+"px");};
})();
if("serviceWorker" in navigator&&location.protocol==="https:"&&!window.NativeBridge){navigator.serviceWorker.register("sw.js").catch(()=>{});}
