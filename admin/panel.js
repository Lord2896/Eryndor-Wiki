import {initializeApp} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import {getAuth,signInWithEmailAndPassword,onAuthStateChanged,signOut} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import {getFirestore,collection,doc,getDocs,setDoc,deleteDoc} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
const $=id=>document.getElementById(id), status=s=>$("status").textContent=s;
let auth,db,editing=null;
const cfg=await fetch("./firebase-config.json",{cache:"no-store"}).then(r=>r.json()).catch(()=>null);
if(!cfg||!cfg.appId){status("Panel oczekuje na konfigurację aplikacji Web w Firebase.");$("sign").disabled=true;}else{
 const app=initializeApp(cfg);auth=getAuth(app);db=getFirestore(app);
 const events=collection(db,"events");
 const safeRun=fn=>async()=>{try{await fn()}catch(e){status("Błąd: "+e.code||e.message)}};
 $("sign").onclick=safeRun(async()=>{await signInWithEmailAndPassword(auth,$("email").value,$("password").value);$("password").value=""});
 $("out").onclick=()=>signOut(auth);
 const local=iso=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Warsaw",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(new Date(iso)).replace(" ","T");
 function utc(s){const guess=Date.parse(s+"Z");const candidates=[1,2].map(h=>new Date(guess-h*3600000).toISOString()).filter(x=>local(x)===s);if(candidates.length!==1)throw Error("Nieistniejąca lub niejednoznaczna godzina zmiany czasu");return candidates[0]}
 function clear(){editing=null;$("form").reset()}
 $("clear").onclick=clear;
 async function load(){const snap=await getDocs(events);$("list").replaceChildren();for(const d of snap.docs.sort((a,b)=>a.data().start.localeCompare(b.data().start))){const e=d.data(),a=document.createElement("article"),t=document.createElement("strong");t.textContent=e.pl.title+" — "+local(e.start);a.append(t);const b=document.createElement("button");b.textContent="Edytuj";b.onclick=()=>{editing=d.id;$("start").value=local(e.start);$("end").value=local(e.end);for(const l of ["pl","en"]){$(l+"Title").value=e[l].title;$(l+"Desc").value=e[l].description}for(const c of document.querySelectorAll("fieldset input"))c.checked=(e.reminders||[]).includes(c.value)};a.append(b);const del=document.createElement("button");del.textContent="Usuń";del.onclick=safeRun(async()=>{if(confirm("Usunąć wydarzenie?")){await deleteDoc(doc(events,d.id));clear();await load()}});a.append(del);$("list").append(a)}}
 $("form").onsubmit=async ev=>{ev.preventDefault();try{const start=utc($("start").value),end=utc($("end").value);if(end<=start)throw Error("Koniec musi być po rozpoczęciu");const id=editing||crypto.randomUUID();await setDoc(doc(events,id),{id,start,end,pl:{title:$("plTitle").value,description:$("plDesc").value},en:{title:$("enTitle").value,description:$("enDesc").value},reminders:[...document.querySelectorAll("fieldset input:checked")].map(c=>c.value)});clear();await load();status("Zapisano w bazie.")}catch(e){status(e.message)}};
 onAuthStateChanged(auth,async user=>{$("panel").hidden=true;$("login").hidden=!!user;if(!user){status("Zaloguj się.");return}try{await load();$("panel").hidden=false;status("Zalogowano.")}catch(e){status("Brak uprawnień lub niedostępna baza.");await signOut(auth)}});
}