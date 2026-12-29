import React,{useEffect,useMemo,useRef,useState} from "react";
import {createClient} from "@supabase/supabase-js";
import "./newyear.css";

const SB_URL="https://dpucptcrxoddfpvaqsdl.supabase.co";
const SB_KEY="sb_publishable_YiTDrcX7nnotBkoWqEWaHQ_tYHlT3NK";
const supabase=createClient(SB_URL,SB_KEY);
const ROOM="lurk-new-year-2027";
const HOST_KEY="lurk-ny-host-7f3a91";
const QUESTIONS=[
{q:"Yeni yılda saat 00.00 olduğunda ilk yapılan klasik hareket hangisi?",a:["Buzdolabını açmak","Geri sayım yapmak","Wi-Fi şifresini değiştirmek","Uyumak"],c:1},
{q:"Bir arkadaşın '5 dakikaya oradayım' dediyse gerçekte ne kadar sürer?",a:["5 dakika","12 dakika","En az 40 dakika","Bir sonraki yıl"],c:2},
{q:"Partide AUX kablosunu eline alan kişi neye dönüşür?",a:["DJ","Vergi müfettişi","Garson","Meteorolog"],c:0},
{q:"Yeni yıl kararlarının en sık görülen kaderi nedir?",a:["İlk gün başlamak","Şubat'ta unutulmak","Notere onaylatılmak","Duvara asılmak"],c:1},
{q:"Birisi 'son bir şarkı' dediğinde ne olur?",a:["Gerçekten son şarkı olur","Playlist 2 saat uzar","Elektrikler kesilir","Herkes eve gider"],c:1},
{q:"Hangisi bir yılbaşı gecesi için en gerçekçi cümle?",a:["Erken kalkacağım","Sadece bir tane yiyeceğim","Bu sene kesin düzenli olacağım","Şarjım yüzde 2 ama idare eder"],c:3},
{q:"Grup fotoğrafında herkesin aynı anda iyi çıktığı an kaçıncı denemedir?",a:["1","2","17","Hiçbir zaman, bir kişi gözünü kapatır"],c:3},
{q:"Bir arkadaşın 'ben karışmam' dedikten sonra ne yapar?",a:["Karışmaz","En çok o karışır","Eve gider","Sessizce not alır"],c:1},
{q:"Yeni yılın ilk dakikasında telefonun şarjı yüzde kaçtır?",a:["100","75","13","Şarj aleti başkasında"],c:2},
{q:"Partide müziği değiştirmek isteyen kişinin ilk cümlesi?",a:["Bunu kim açtı?","Bir şey göstereceğim","Ses biraz kısık","Benim listem daha iyi"],c:1},
{q:"Hangisi gece sonunda kesinlikle kaybolur?",a:["Bir çorap","Bir telefon şarjı","Birinin ceketi","Hepsi"],c:3},
{q:"Birisi 'ben dans etmem' dedikten sonra ne olur?",a:["Oturur","İlk dans eden olur","DJ olur","Eve gider"],c:1},
{q:"Yılbaşı gecesi en güçlü süper güç hangisi?",a:["Sınırsız telefon şarjı","Ertesi gün baş ağrısız uyanmak","Her fotoğrafta iyi çıkmak","Herkesin adını hatırlamak"],c:1},
{q:"Saat 00.01'de en çok hangi mesaj gelir?",a:["Faturayı yatırdın mı?","Mutlu yıllarrrr","Toplantı linki nerede?","Kargom nerede?"],c:1},
{q:"Bir arkadaş 'ben sadece izlemeye geldim' diyorsa...",a:["Gerçekten izler","Gecenin yıldızı olur","Erken kaçar","DJ kabinine geçer"],c:1},
{q:"Parti sonunda kalan son atıştırmalık genelde nedir?",a:["En sevilen şey","Kimsenin istemediği son zeytin","Kocaman pasta","Sadece buz"],c:1},
{q:"Birisi telefonunu masada unutursa ilk kim fark eder?",a:["Kimse","Garson","Telefonun sahibi eve gidince","Bluetooth hoparlör"],c:2},
{q:"Yeni yıl hedefini yazmak için en uygun zaman?",a:["1 Ocak 00.05","1 Ocak 23.59","Bir sonraki Aralık","Şimdi, ama kısa tut"],c:3},
{q:"'Bir tur daha oynayalım' cümlesinin anlamı nedir?",a:["Bir tur","En az beş tur","Oyun bitti","Hesap isteyelim"],c:1},
{q:"Partide en zor bulunan eşya hangisi?",a:["Masa","Tuvalet","Kendi montun","Çatal"],c:2},
{q:"Birisi 'fotoğrafı bana da at' derse ne olur?",a:["Hemen atılır","Üç hafta sonra hatırlanır","Fotoğraf silinir","Telefon değişir"],c:1},
{q:"Yeni yılın ilk kahvesi nasıl olmalı?",a:["Sade ve sakin","Ekstra büyük","Matcha","Önce su, sonra düşünürüz"],c:2},
{q:"Gecenin sonunda en çok duyulan cümle hangisi?",a:["Yarın erken kalkıyorum","Bir foto daha çekelim","Ben çok yoruldum","Hepsi aynı anda"],c:3}
];
const makeId=()=>{let id=localStorage.getItem("lurk-ny-player-id");if(!id){id=crypto.randomUUID();localStorage.setItem("lurk-ny-player-id",id);}return id;};
export default function NewYearGame(){
 const host=new URLSearchParams(location.search).get("host")===HOST_KEY;
 const [name,setName]=useState("");const [joined,setJoined]=useState(false);const [players,setPlayers]=useState([]);
 const [gameState,setGameState]=useState({phase:"lobby",round:0,endsAt:null,question:null,leaderboard:[]});
 const [selected,setSelected]=useState(null);const [timeLeft,setTimeLeft]=useState(0);const [status,setStatus]=useState("Bağlanıyor...");
 const channelRef=useRef(null);const scoresRef=useRef({});const answeredRef=useRef(new Set());const timerRef=useRef(null);
 const playerId=useMemo(makeId,[]);
 const emit=(event,payload)=>channelRef.current?.send({type:"broadcast",event,payload});
 const publish=next=>{setGameState(next);emit("game_state",next);};
 useEffect(()=>{
  const channel=supabase.channel(ROOM,{config:{broadcast:{self:false},presence:{key:playerId}}});
  channelRef.current=channel;
  channel.on("presence",{event:"sync"},()=>{const state=channel.presenceState();const all=Object.values(state).flat().filter(p=>p?.role==="player");setPlayers(all);});
  channel.on("broadcast",{event:"join"},({payload})=>{if(host){setPlayers(p=>p.some(x=>x.id===payload.id)?p:[...p,payload]);}});
  channel.on("broadcast",{event:"answer"},({payload})=>{if(!host||gameStateRef.current.phase!=="question")return;const key=payload.id+":"+gameStateRef.current.round;if(answeredRef.current.has(key))return;answeredRef.current.add(key);const q=QUESTIONS[gameStateRef.current.round];const correct=payload.choice===q.c;const left=Math.max(0,gameStateRef.current.endsAt-Date.now());const points=correct?1000+Math.round(500*left/15000):0;scoresRef.current[payload.id]=(scoresRef.current[payload.id]||{name:payload.name,score:0});scoresRef.current[payload.id].name=payload.name;scoresRef.current[payload.id].score+=points;});
  channel.on("broadcast",{event:"game_state"},({payload})=>{if(!host)setGameState(payload);});
  channel.subscribe(async s=>{if(s==="SUBSCRIBED"){setStatus("Bağlandı");if(host){await channel.track({id:"host",role:"host",name:"LURK HOST"});}else{const n=localStorage.getItem("lurk-ny-name");if(n){setName(n);setJoined(true);await channel.track({id:playerId,role:"player",name:n});emit("join",{id:playerId,name:n});}}}});
  return()=>{clearInterval(timerRef.current);supabase.removeChannel(channel);};
 },[host,playerId]);
 const gameStateRef=useRef(gameState);useEffect(()=>{gameStateRef.current=gameState;},[gameState]);
 useEffect(()=>{if(gameState.phase!=="question"||!gameState.endsAt)return;const tick=()=>setTimeLeft(Math.max(0,Math.ceil((gameState.endsAt-Date.now())/1000)));tick();const interval=setInterval(tick,200);return()=>clearInterval(interval);},[gameState.phase,gameState.endsAt]);
 useEffect(()=>{if(!host||gameState.phase!=="question"||!gameState.endsAt)return;clearInterval(timerRef.current);const tick=()=>{const left=Math.max(0,Math.ceil((gameState.endsAt-Date.now())/1000));setTimeLeft(left);if(left<=0){clearInterval(timerRef.current);const leaderboard=Object.entries(scoresRef.current).map(([id,p])=>({id,...p})).sort((a,b)=>b.score-a.score);publish({...gameState,phase:"reveal",leaderboard});}};tick();timerRef.current=setInterval(tick,200);return()=>clearInterval(timerRef.current);},[host,gameState.phase,gameState.endsAt]);
 useEffect(()=>{if(!host)return;setTimeLeft(gameState.endsAt?Math.max(0,Math.ceil((gameState.endsAt-Date.now())/1000)):0);},[host,gameState.endsAt]);
 const join=async()=>{const clean=name.trim().replace(/[^\p{L}\p{N} _.-]/gu,"").slice(0,18);if(!clean)return;if(players.length>=30&&!players.some(p=>p.id===playerId))return alert("Oyun dolu!");localStorage.setItem("lurk-ny-name",clean);setName(clean);setJoined(true);await channelRef.current?.track({id:playerId,role:"player",name:clean});emit("join",{id:playerId,name:clean});};
 const start=()=>{scoresRef.current={};answeredRef.current.clear();publish({phase:"question",round:0,endsAt:Date.now()+15000,question:QUESTIONS[0],leaderboard:[]});};
 const next=()=>{const round=gameState.round+1;if(round>=QUESTIONS.length){const leaderboard=Object.entries(scoresRef.current).map(([id,p])=>({id,...p})).sort((a,b)=>b.score-a.score);publish({...gameState,phase:"finished",leaderboard});return;}answeredRef.current.clear();publish({phase:"question",round,endsAt:Date.now()+15000,question:QUESTIONS[round],leaderboard:[]});};
 const answer=choice=>{if(selected!==null||gameState.phase!=="question")return;setSelected(choice);emit("answer",{id:playerId,name,choice});};
 const leave=()=>{localStorage.removeItem("lurk-ny-name");location.reload();};
 const leaderboard=gameState.leaderboard||[];
 return <main className="ny-shell"><div className="ny-noise"/><header className="ny-header"><span className="ny-mark">LURK<span>®</span></span><span className="ny-live">● {status}</span></header>
 {!host&&!joined&&<section className="ny-panel ny-entry"><div className="ny-eyebrow">NEW YEAR · PARTY GAME</div><div className="ny-spark">✳</div><h1>LURK<br/><em>NEW YEAR</em></h1><p>Yeni yıla girmeden önce biraz eğlenelim.</p><label htmlFor="ny-name">OYUNCU ADIN</label><input id="ny-name" maxLength="18" placeholder="Bir isim seç..." value={name} onChange={e=>setName(e.target.value)} onKeyDown={e=>e.key==="Enter"&&join()}/><button className="ny-primary" onClick={join}>OYUNA KATIL <span>↗</span></button><small>23 soru · Tek kazanan · 30 oyuncuya kadar</small></section>}
 {!host&&joined&&<section className="ny-panel ny-player"><div className="ny-eyebrow">HOŞ GELDİN, {name.toUpperCase()}</div>{gameState.phase==="lobby"&&<><div className="ny-big-icon">✳</div><h1>Birazdan<br/><em>başlıyoruz.</em></h1><p>Diğer oyuncuların katılmasını bekle. Ekranını açık tut.</p><div className="ny-player-count">{players.length}<small>OYUNCU</small></div></>}
 {gameState.phase==="question"&&gameState.question&&<><div className="ny-round">ROUND {gameState.round+1} / 23 <b>{timeLeft}s</b></div><div className="ny-progress"><i style={{width:((gameState.round+1)/23*100)+"%"}}/></div><h2>{gameState.question.q}</h2><div className="ny-options">{gameState.question.a.map((a,i)=><button key={i} disabled={selected!==null} className={selected===i?"selected":""} onClick={()=>answer(i)}><b>{String.fromCharCode(65+i)}</b>{a}</button>)}</div>{selected!==null&&<p className="ny-feedback">Cevabın alındı. Sonuç bekleniyor...</p>}</>}
 {gameState.phase==="reveal"&&<><div className="ny-spark">✳</div><h1>Cevaplar<br/><em>kilitlendi.</em></h1><p>Bir sonraki soru birazdan geliyor.</p><div className="ny-player-count">{gameState.round+1}<small>/ 23</small></div></>}
 {gameState.phase==="finished"&&<><div className="ny-spark">✳</div><div className="ny-eyebrow">THE ONE AND ONLY</div><h1>YILIN<br/><em>KAZANANI.</em></h1><div className="ny-winner">{leaderboard[0]?.name||"?"}<small>{leaderboard[0]?.score||0} PUAN</small></div><h3>İLK 3</h3>{leaderboard.slice(0,3).map((p,i)=><div className="ny-rank" key={p.id}><b>0{i+1}</b><span>{p.name}</span><strong>{p.score}</strong></div>)}</>}
 <button className="ny-quiet" onClick={leave}>Oyuncu değiştir</button></section>}
 {host&&<section className="ny-panel ny-admin"><div className="ny-eyebrow">PRIVATE CONTROL ROOM</div><h1>LURK<br/><em>NEW YEAR</em></h1><div className="ny-admin-stats"><strong>{players.length}<small>OYUNCU</small></strong><strong>{gameState.phase==="lobby"?"LOBBY":gameState.phase==="question"?"CANLI":gameState.phase==="finished"?"BİTTİ":"TUR ARASI"}<small>DURUM</small></strong></div>{gameState.phase==="lobby"? <><div className="ny-player-list">{players.map(p=><span key={p.id}>{p.name}</span>)}</div><button className="ny-primary" disabled={players.length===0} onClick={start}>OYUNU BAŞLAT ↗</button></>:gameState.phase==="question"?<><div className="ny-admin-question"><small>ROUND {gameState.round+1} / 23 · {timeLeft} SANİYE</small><h2>{gameState.question?.q}</h2></div><div className="ny-player-list">{players.map(p=><span key={p.id}>{p.name}</span>)}</div><button className="ny-primary" onClick={next}>SONRAKİ SORU ↗</button></>:gameState.phase==="reveal"?<><div className="ny-admin-question"><small>ROUND {gameState.round+1} TAMAMLANDI</small><h2>Sonraki tura geçmeye hazır mısın?</h2></div><button className="ny-primary" onClick={next}>DEVAM ET ↗</button></>:<><h2>ŞAMPİYON</h2><div className="ny-winner">{leaderboard[0]?.name||"?"}<small>{leaderboard[0]?.score||0} PUAN</small></div>{leaderboard.slice(0,3).map((p,i)=><div className="ny-rank" key={p.id}><b>0{i+1}</b><span>{p.name}</span><strong>{p.score}</strong></div>)}<button className="ny-primary" onClick={()=>{scoresRef.current={};answeredRef.current.clear();publish({phase:"lobby",round:0,endsAt:null,question:null,leaderboard:[]});}}>YENİ OYUN ↗</button></>}</section>}
 <footer className="ny-footer">MADE FOR THE NIGHT · BE KIND, STAY LURK.</footer></main>;
}
