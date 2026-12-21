(() => {
"use strict";
const cfg=window.SHABCHERAGH_CONFIG||{};
const ready=cfg.SUPABASE_URL&&!cfg.SUPABASE_URL.includes("YOUR_PROJECT")&&cfg.SUPABASE_ANON_KEY&&!cfg.SUPABASE_ANON_KEY.includes("YOUR_SUPABASE");
const sb=ready?window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY):null;
const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
const inviterId=params.get("invite");
let currentUser=null,isOwner=false,authMode="login",toastTimer;
const visitorKey=(()=>{let k=localStorage.getItem("shabcheragh_visitor_key");if(!k){k=crypto.randomUUID();localStorage.setItem("shabcheragh_visitor_key",k)}return k})();
const fa=n=>String(n).replace(/\d/g,d=>"۰۱۲۳۴۵۶۷۸۹"[+d]);
function toast(s){const t=$("toast");t.textContent=s;t.classList.remove("hidden");clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.add("hidden"),3200)}
function show(id){$(id).classList.remove("hidden");document.body.classList.add("modal-open")}
function hide(id){$(id).classList.add("hidden");if(!document.querySelector(".modal:not(.hidden)"))document.body.classList.remove("modal-open")}
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>hide(b.dataset.close)));
document.querySelectorAll(".modal").forEach(m=>m.addEventListener("click",e=>{if(e.target===m)hide(m.id)}));
document.addEventListener("keydown",e=>{if(e.key==="Escape")document.querySelectorAll(".modal:not(.hidden)").forEach(m=>hide(m.id))});
function phoneToIntl(v){let s=v.replace(/[^\d]/g,"");if(s.length!==11||!s.startsWith("09"))return null;return "+98"+s.slice(1)}
function needConfig(){if(!sb){toast("ابتدا آدرس و کلید Supabase را در فایل config.js وارد کن.");return false}return true}
function setAuthMode(mode){authMode=mode;document.querySelectorAll("[data-mode]").forEach(b=>b.classList.toggle("active",b.dataset.mode===mode));$("nameField").classList.toggle("hidden",mode!=="signup");$("authName").required=mode==="signup";$("authTitle").textContent=mode==="signup"?"ساخت حساب شب‌چراغ":"ورود به جشنواره";$("authSubmit").textContent=mode==="signup"?"ساخت حساب":"ورود";$("authMessage").textContent="";$("authPassword").autocomplete=mode==="signup"?"new-password":"current-password"}
document.querySelectorAll("[data-mode]").forEach(b=>b.addEventListener("click",()=>setAuthMode(b.dataset.mode)));
function authOpen(){setAuthMode("login");show("authModal")}
$("authOpen").onclick=authOpen;$("gateAuth").onclick=authOpen;
$("authForm").addEventListener("submit",async e=>{e.preventDefault();if(!needConfig())return;const phone=phoneToIntl($("authPhone").value);if(!phone){$("authMessage").textContent="شماره را به شکل ۰۹۱۲۳۴۵۶۷۸۹ وارد کن.";return}const password=$("authPassword").value;if(password.length<8){$("authMessage").textContent="رمز عبور باید حداقل ۸ کاراکتر باشد.";return}const btn=$("authSubmit");btn.disabled=true;$("authMessage").textContent="در حال بررسی…";try{let res;if(authMode==="signup"){res=await sb.auth.signUp({phone,password,options:{data:{display_name:$("authName").value.trim()||"همراه شب‌چراغ"}}})}else{res=await sb.auth.signInWithPassword({phone,password})}if(res.error)throw res.error;if(authMode==="signup"&&!res.data.session){$("authMessage").textContent="حساب ساخته شد. اگر تأیید شماره در Supabase روشن باشد، ادامه ورود به تنظیمات پیامک نیاز دارد.";return}currentUser=res.data.user;await afterAuth();hide("authModal");toast(authMode==="signup"?"به شب‌چراغ خوش آمدی!":"با موفقیت وارد شدی.")}catch(err){$("authMessage").textContent=err.message||"خطا در ورود یا ثبت‌نام"}finally{btn.disabled=false}});
$("logoutBtn").onclick=async()=>{if(sb)await sb.auth.signOut();currentUser=null;isOwner=false;updateAuthUI();toast("از حساب خارج شدی.")};
async function afterAuth(){if(!currentUser)return;localStorage.setItem("shabcheragh_owner_id",currentUser.id);const {data:profile}=await sb.from("profiles").select("display_name").eq("id",currentUser.id).maybeSingle();$("userBadge").textContent=profile?.display_name||currentUser.phone||"همراه شب‌چراغ";const {data:admin}=await sb.rpc("is_festival_admin");isOwner=!!admin;updateAuthUI();await loadInviteCount();await loadPublicContent()}
function updateAuthUI(){const logged=!!currentUser;$("authOpen").classList.toggle("hidden",logged);$("logoutBtn").classList.toggle("hidden",!logged);$("userBadge").classList.toggle("hidden",!logged);$("missionGate").classList.toggle("hidden",logged);$("missionGrid").classList.toggle("hidden",!logged);$("ownerShortcut").classList.toggle("hidden",!isOwner)}
async function loadInviteCount(){if(!sb||!currentUser)return;const {data,error}=await sb.rpc("get_my_invite_count");if(error)return;const n=Math.min(3,Number(data)||0);$("inviteCount").textContent=`${fa(n)} از ۳ نفر`;$("inviteProgressBar").style.width=(n/3*100)+"%";$("inviteStatus").textContent=n>=3?"مأموریت دعوت تکمیل شد 🎉":"تا تکمیل مأموریت "+fa(3-n)+" نفر دیگر"}
$("copyInvite").onclick=async()=>{if(!currentUser)return authOpen();const url=new URL(location.href);url.searchParams.set("invite",currentUser.id);url.hash="";try{await navigator.clipboard.writeText(url.toString());toast("لینک اختصاصی کپی شد؛ برای سه نفر بفرست.")}catch{prompt("لینک اختصاصی‌ات را کپی کن:",url.toString())}};
async function handleGift(){if(!inviterId)return;if(!sb){$("giftMessage").textContent="برای ثبت هدیه، اتصال Supabase هنوز تنظیم نشده است.";return}const own=localStorage.getItem("shabcheragh_owner_id");if(own===inviterId){$("giftMessage").textContent="خودت نمی‌تونی باز کنی شیطون 😉";return}const btn=$("openGift");btn.disabled=true;$("giftEnvelope").classList.add("opened");$("giftMessage").textContent="در حال ثبت هدیه…";try{const {data,error}=await sb.rpc("claim_yalda_invite",{p_inviter_id:inviterId,p_visitor_key:visitorKey});if(error)throw error;const messages={ok:"هدیه با موفقیت ثبت شد؛ شب یلدات مبارک! 🎉",duplicate:"این هدیه قبلاً از همین مرورگر ثبت شده است.",full:"ظرفیت سه دعوت این لینک تکمیل شده است.",self:"خودت نمی‌تونی باز کنی شیطون 😉",invalid:"این لینک هدیه معتبر نیست."};$("giftMessage").textContent=messages[data]||"امکان ثبت هدیه وجود ندارد.";btn.textContent=data==="ok"?"هدیه ثبت شد":"باز کردن پاکت";if(data!=="ok")btn.disabled=false}catch(err){$("giftMessage").textContent="ثبت هدیه انجام نشد: "+(err.message||"خطای ارتباط")} }
if(inviterId){show("giftModal");$("openGift").onclick=handleGift}else{$("openGift").onclick=()=>{$("giftMessage").textContent="این پاکت لینک اختصاصی ندارد. از دوستی که دعوتت کرده لینک هدیه را بگیر.";}}
const fortunes=[
{poem:"الا یا ایها الساقی ادر کاساً و ناولها\nکه عشق آسان نمود اول ولی افتاد مشکل‌ها\n\nبه بوی نافه‌ای کآخر صبا زان طره بگشاید\nز تاب جعد مشکینش چه خون افتاد در دل‌ها",meaning:"برای رسیدن به خواسته‌ات صبور باش. راهی که پیش رو داری با امید و تلاش روشن‌تر می‌شود؛ از شتاب‌زدگی دوری کن."},
{poem:"یوسف گمگشته بازآید به کنعان غم مخور\nکلبه احزان شود روزی گلستان غم مخور\n\nای دل غمدیده حالت به شود دل بد مکن\nوین سر شوریده بازآید به سامان غم مخور",meaning:"روزهای بهتر از راه می‌رسند. امیدت را حفظ کن و برای بهتر شدن اوضاع قدم‌های کوچک اما پیوسته بردار."},
{poem:"دوش وقت سحر از غصه نجاتم دادند\nواندر آن ظلمت شب آب حیاتم دادند\n\nبیخود از شعشعه پرتو ذاتم کردند\nباده از جام تجلی صفاتم دادند",meaning:"فرصتی تازه برای آرامش و شروعی نو پیش روی توست. به توانایی‌هایت اعتماد کن و قدر لحظه‌های روشن را بدان."}
];
function newFortune(){const f=fortunes[Math.floor(Math.random()*fortunes.length)];$("fortunePoem").textContent=f.poem;$("fortuneMeaning").textContent=f.meaning}
$("fortuneBtn").onclick=()=>{newFortune();show("fortuneModal")};$("newFortune").onclick=newFortune;
const quizQuestions=[
{q:"شب یلدا در تقویم ایرانی با کدام شب شناخته می‌شود؟",a:["آخرین شب پاییز","اولین شب بهار","آخرین شب زمستان","اولین شب تابستان"],c:0,why:"یلدا، آخرین شب پاییز و بلندترین شب سال است."},
{q:"کدام میوه از نمادهای شناخته‌شده شب یلداست؟",a:["موز","هندوانه","آناناس","نارگیل"],c:1,why:"هندوانه و انار از میوه‌های نمادین سفره یلدا هستند."},
{q:"ایرانیان در شب یلدا معمولاً چه کار فرهنگی‌ای انجام می‌دهند؟",a:["شاهنامه‌خوانی و فال حافظ","خانه‌تکانی نوروز","سیزده‌به‌در","آب‌بازی"],c:0,why:"قصه‌گویی، شاهنامه‌خوانی و فال حافظ از رسم‌های رایج یلدا هستند."},
{q:"پس از شب یلدا، طول روزها به‌تدریج چه تغییری می‌کند؟",a:["کوتاه‌تر می‌شود","بلندتر می‌شود","ثابت می‌ماند","شب‌ها حذف می‌شوند"],c:1,why:"پس از انقلاب زمستانی، روزها به‌تدریج بلندتر می‌شوند."},
{q:"نام دیگر شب یلدا چیست؟",a:["شب چله","شب قدر","چهارشنبه‌سوری","مهرگان"],c:0,why:"در بسیاری از مناطق ایران، یلدا را شب چله نیز می‌نامند."}
];
let quizIndex=0,quizScore=0,quizSeconds=10,quizInterval=null,quizLocked=false;
function stopQuizTimer(){if(quizInterval){clearInterval(quizInterval);quizInterval=null}}
function renderQuizQuestion(){
 stopQuizTimer();quizLocked=false;quizSeconds=10;
 const q=quizQuestions[quizIndex];
 $("quizProgress").textContent=`سؤال ${fa(quizIndex+1)} از ۵`;
 $("quizTimer").textContent=fa(quizSeconds);
 $("quizTrackFill").style.width=((quizIndex+1)/5*100)+"%";
 $("quizQuestion").textContent=q.q;$("quizFeedback").textContent="یک پاسخ را انتخاب کن.";
 $("quizAnswers").innerHTML="";$("quizResult").classList.add("hidden");$("quizNext").classList.add("hidden");$("quizRestart").classList.add("hidden");
 q.a.forEach((answer,i)=>{const b=document.createElement("button");b.type="button";b.className="quiz-answer";b.textContent=answer;b.onclick=()=>answerQuiz(i);$("quizAnswers").appendChild(b)});
 quizInterval=setInterval(()=>{quizSeconds--;$("quizTimer").textContent=fa(quizSeconds);if(quizSeconds<=0){stopQuizTimer();answerQuiz(-1)}},1000);
}
function answerQuiz(choice){
 if(quizLocked)return;quizLocked=true;stopQuizTimer();
 const q=quizQuestions[quizIndex],buttons=[...$("quizAnswers").children];
 buttons.forEach((b,i)=>{b.disabled=true;if(i===q.c)b.classList.add("correct");else if(i===choice)b.classList.add("wrong")});
 if(choice===q.c)quizScore++;
 $("quizFeedback").textContent=(choice===q.c?"آفرین! پاسخ درست بود. ":"پاسخ درست: "+q.a[q.c]+" — ")+q.why;
 if(quizIndex===quizQuestions.length-1){
  $("quizResult").classList.remove("hidden");
  $("quizResult").textContent=`نتیجه تو: ${fa(quizScore)} از ۵ پاسخ درست ${quizScore>=4?"🌟 عالی بود!":quizScore>=2?"👏 خوب پیش رفتی!":"🍉 دوباره امتحان کن!"}`;
  $("quizRestart").classList.remove("hidden");
 }else{$("quizNext").textContent="سؤال بعدی";$("quizNext").classList.remove("hidden")}
}
function startQuiz(){quizIndex=0;quizScore=0;show("quizModal");renderQuizQuestion()}
$("quizOpen").onclick=startQuiz;
$("quizNext").onclick=()=>{quizIndex++;renderQuizQuestion()};
$("quizRestart").onclick=()=>{quizIndex=0;quizScore=0;renderQuizQuestion()};
document.querySelector('[data-close="quizModal"]').addEventListener("click",stopQuizTimer);
async function loadPublicContent(){if(!sb)return;const {data:prizes}=await sb.from("prizes").select("*").eq("is_published",true).order("created_at",{ascending:false});const pg=$("prizeGrid");pg.innerHTML="";if(!prizes?.length)pg.innerHTML='<div class="empty-state">هنوز جایزه‌ای منتشر نشده است.</div>';else prizes.forEach(p=>{const el=document.createElement("article");el.className="prize-card";el.innerHTML=`${p.image_url?`<img src="${escapeHtml(p.image_url)}" alt="">`:'<div class="prize-placeholder">🎁</div>'}<div class="prize-body"><h3>${escapeHtml(p.title)}</h3><p>${escapeHtml(p.description||"")}</p></div>`;pg.appendChild(el)});const {data:wins}=await sb.from("winners").select("*").eq("is_published",true).order("created_at",{ascending:false});const wl=$("winnerList");wl.innerHTML="";if(!wins?.length)wl.innerHTML='<div class="empty-state">هنوز نتیجه‌ای منتشر نشده است.</div>';else wins.forEach(w=>{const el=document.createElement("div");el.className="winner";el.innerHTML=`<span class="winner-medal">🏆</span><div><b>${escapeHtml(w.display_name)}</b><small>${escapeHtml(w.prize_title)} ${w.note? "— "+escapeHtml(w.note):""}</small></div>`;wl.appendChild(el)})}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
$("ownerShortcut").onclick=async()=>{if(!isOwner)return;await loadAdmin();show("ownerModal")};
document.querySelectorAll("[data-owner-tab]").forEach(b=>b.onclick=()=>{document.querySelectorAll("[data-owner-tab]").forEach(x=>x.classList.toggle("active",x===b));$("ownerPrizes").classList.toggle("hidden",b.dataset.ownerTab!=="prizes");$("ownerWinners").classList.toggle("hidden",b.dataset.ownerTab!=="winners")});
async function loadAdmin(){if(!sb||!isOwner)return;const [{data:p},{data:w}]=await Promise.all([sb.from("prizes").select("*").order("created_at",{ascending:false}),sb.from("winners").select("*").order("created_at",{ascending:false})]);$("adminPrizes").innerHTML=(p||[]).map(x=>`<div class="owner-row"><span>${escapeHtml(x.title)} ${x.is_published?"(منتشرشده)":"(پیش‌نویس)"}</span><button data-del-prize="${x.id}">حذف</button></div>`).join("");$("adminWinners").innerHTML=(w||[]).map(x=>`<div class="owner-row"><span>${escapeHtml(x.display_name)} — ${escapeHtml(x.prize_title)}</span><button data-del-winner="${x.id}">حذف</button></div>`).join("");document.querySelectorAll("[data-del-prize]").forEach(b=>b.onclick=async()=>{await sb.from("prizes").delete().eq("id",b.dataset.delPrize);await loadAdmin();await loadPublicContent()});document.querySelectorAll("[data-del-winner]").forEach(b=>b.onclick=async()=>{await sb.from("winners").delete().eq("id",b.dataset.delWinner);await loadAdmin();await loadPublicContent()})}
$("prizeForm").onsubmit=async e=>{e.preventDefault();if(!isOwner)return;const {error}=await sb.from("prizes").insert({title:$("prizeTitle").value.trim(),description:$("prizeDesc").value.trim(),image_url:$("prizeImage").value.trim()||null,is_published:true});if(error){toast(error.message);return}e.target.reset();await loadAdmin();await loadPublicContent();toast("جایزه منتشر شد.")};
$("winnerForm").onsubmit=async e=>{e.preventDefault();if(!isOwner)return;const {error}=await sb.from("winners").insert({display_name:$("winnerName").value.trim(),prize_title:$("winnerPrize").value.trim(),note:$("winnerNote").value.trim()||null,is_published:true});if(error){toast(error.message);return}e.target.reset();await loadAdmin();await loadPublicContent();toast("برگزیده منتشر شد.")};
async function init(){if(!sb){$("missionGate").querySelector("p").textContent="برای فعال شدن جشنواره، اتصال Supabase را در config.js تنظیم کن.";return}const {data:{session}}=await sb.auth.getSession();if(session){currentUser=session.user;await afterAuth()}sb.auth.onAuthStateChange((_event,session)=>{currentUser=session?.user||null;if(currentUser)setTimeout(afterAuth,0);else{isOwner=false;updateAuthUI()}});await loadPublicContent()}
init();
})();