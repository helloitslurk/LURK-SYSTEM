import { useMemo, useState } from "react";

const DEFAULT_CATEGORIES = ["TAKE AWAY / AMBALAJ","COFFEE BEANS","STUFFS","MATCHA","BILLS","MILK","ADS","MARKET"];
const COLORS = ["#168D35","#74A96B","#B6C99B","#D6A64A","#6B8E9E","#9A7BB5","#D17C68","#8C9A8A","#C1A5A0","#64745F"];
const money = (v) => (Number(v)||0).toLocaleString("tr-TR",{minimumFractionDigits:2,maximumFractionDigits:2})+" TL";
const dateLabel = (v) => { if(!v)return "—"; const [y,m,d]=v.split("-").map(Number); return new Date(y,m-1,d).toLocaleDateString("tr-TR",{day:"2-digit",month:"short",year:"numeric"}); };
function bounds(period, value) {
  const [y,m,d]=value.split("-").map(Number), date=new Date(y,m-1,d);
  const fmt=x=>x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0");
  if(period==="daily")return [value,value];
  if(period==="weekly"){const a=new Date(date);a.setDate(a.getDate()-((a.getDay()+6)%7));const b=new Date(a);b.setDate(a.getDate()+6);return [fmt(a),fmt(b)];}
  if(period==="yearly")return [y+"-01-01",y+"-12-31"];
  return [y+"-"+String(m).padStart(2,"0")+"-01",y+"-"+String(m).padStart(2,"0")+"-"+String(new Date(y,m,0).getDate()).padStart(2,"0")];
}

export default function ExpensesScreen({expenses,setExpenses,categories,setCategories,msg}) {
  const now=new Date(), today=now.getFullYear()+"-"+String(now.getMonth()+1).padStart(2,"0")+"-"+String(now.getDate()).padStart(2,"0");
  const cats=Array.isArray(categories)&&categories.length?categories:DEFAULT_CATEGORIES;
  const rows=Array.isArray(expenses)?expenses:[];
  const [period,setPeriod]=useState("monthly"),[anchor,setAnchor]=useState(today),[chartMonth,setChartMonth]=useState(today.slice(0,7));
  const [query,setQuery]=useState(""),[categoryFilter,setCategoryFilter]=useState("all"),[sort,setSort]=useState("newest");
  const [modal,setModal]=useState(false),[editing,setEditing]=useState(null),[manage,setManage]=useState(false),[newCategory,setNewCategory]=useState(""),[dragged,setDragged]=useState(null);
  const [form,setForm]=useState({date:today,category:cats[0],vendor:"",description:"",amount:""}),[error,setError]=useState("");
  const [from,to]=bounds(period,anchor);
  const inPeriod=useMemo(()=>rows.filter(x=>x.date>=from&&x.date<=to),[rows,from,to]);
  const filtered=useMemo(()=>inPeriod.filter(x=>(categoryFilter==="all"||x.category===categoryFilter)&&(!query.trim()||[x.description,x.category,x.vendor].some(v=>String(v||"").toLocaleLowerCase("tr-TR").includes(query.trim().toLocaleLowerCase("tr-TR"))))).sort((a,b)=>sort==="oldest"?String(a.date).localeCompare(String(b.date)):sort==="highest"?Number(b.amount)-Number(a.amount):sort==="lowest"?Number(a.amount)-Number(b.amount):String(b.date).localeCompare(String(a.date))||Number(b.createdAt||0)-Number(a.createdAt||0)),[inPeriod,categoryFilter,query,sort]);
  const total=inPeriod.reduce((s,x)=>s+(Number(x.amount)||0),0), average=inPeriod.length?total/inPeriod.length:0;
  const totals={};inPeriod.forEach(x=>{totals[x.category]=(totals[x.category]||0)+(Number(x.amount)||0);});
  const top=Object.entries(totals).sort((a,b)=>b[1]-a[1])[0];
  const chartTotals={};rows.filter(x=>String(x.date||"").slice(0,7)===chartMonth).forEach(x=>{chartTotals[x.category]=(chartTotals[x.category]||0)+(Number(x.amount)||0);});
  const chartRows=Object.entries(chartTotals).sort((a,b)=>b[1]-a[1]),chartTotal=chartRows.reduce((s,x)=>s+x[1],0);
  let cursor=0;const stops=chartRows.map(([name,amount],i)=>{const start=cursor;cursor+=chartTotal?amount/chartTotal*100:0;return COLORS[i%COLORS.length]+" "+start+"% "+cursor+"%";});
  const pie=chartTotal?"conic-gradient("+stops.join(",")+")":"#E8EEE8";
  function openNew(){setEditing(null);setForm({date:today,category:cats[0]||"",vendor:"",description:"",amount:""});setError("");setModal(true);}
  function openEdit(x){setEditing(x.id);setForm({date:x.date,category:x.category,vendor:x.vendor||"",description:x.description||"",amount:String(x.amount)});setError("");setModal(true);}
  function submit(e){e.preventDefault();const amount=Number(String(form.amount).replace(",","."));if(!form.date||!form.category||!Number.isFinite(amount)||amount<=0){setError("Lütfen tarih, kategori ve geçerli bir tutar gir.");return;}const old=rows.find(x=>x.id===editing);const record={id:editing||("expense-"+Date.now().toString(36)+Math.random().toString(36).slice(2,7)),date:form.date,category:form.category,vendor:form.vendor.trim(),description:form.description.trim(),amount,createdAt:old?.createdAt||Date.now()};setExpenses(prev=>editing?prev.map(x=>x.id===editing?record:x):[record,...prev]);setModal(false);msg?.(editing?"Harcama güncellendi.":"Harcama kaydedildi.");}
  function removeExpense(x){if(!window.confirm("Bu harcama kaydını silmek istiyor musun?"))return;setExpenses(prev=>prev.filter(y=>y.id!==x.id));msg?.("Harcama silindi.");}
  function addCategory(){const v=newCategory.trim().toLocaleUpperCase("tr-TR");if(!v)return;if(cats.some(x=>x.toLocaleLowerCase("tr-TR")===v.toLocaleLowerCase("tr-TR"))){msg?.("Bu kategori zaten mevcut.");return;}setCategories(prev=>[...prev,v]);setNewCategory("");}
  function renameCategory(old){const raw=window.prompt("Yeni kategori adı",old);if(raw===null)return;const v=raw.trim().toLocaleUpperCase("tr-TR");if(!v)return;if(cats.some(x=>x!==old&&x.toLocaleLowerCase("tr-TR")===v.toLocaleLowerCase("tr-TR"))){msg?.("Bu kategori zaten mevcut.");return;}setCategories(prev=>prev.map(x=>x===old?v:x));setExpenses(prev=>prev.map(x=>x.category===old?{...x,category:v}:x));setForm(prev=>prev.category===old?{...prev,category:v}:prev);}
  function deleteCategory(name){if(cats.length<=1){msg?.("En az bir kategori kalmalı.");return;}if(!window.confirm('"'+name+'" kategorisini silmek istiyor musun? Eski harcama kayıtları korunur.'))return;setCategories(prev=>prev.filter(x=>x!==name));setCategoryFilter(prev=>prev===name?"all":prev);if(form.category===name)setForm(prev=>({...prev,category:cats.find(x=>x!==name)||""}));}
  function reorder(name,target){if(!dragged||dragged===target)return;setCategories(prev=>{const a=[...prev],i=a.indexOf(dragged),j=a.indexOf(target);if(i<0||j<0)return prev;a.splice(i,1);a.splice(j,0,dragged);return a;});setDragged(null);}

  return <div className="lurk-screen lurk-expenses-screen">
    <style>{`
      .lurk-expenses-screen{padding:24px clamp(14px,3vw,34px) 110px!important;max-width:1500px!important;margin:0 auto!important}
      .le-head{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:20px}.le-eyebrow{font-size:10px;font-weight:850;letter-spacing:1.7px;color:#7b897d;margin-bottom:6px}.le-title{font-size:27px;font-weight:850;letter-spacing:-.8px;color:#172019;margin:0}
      .le-btn{border:1px solid #168d35;border-radius:9px;background:#168d35;color:#fff;padding:10px 14px;font-size:12px;font-weight:800;cursor:pointer;white-space:nowrap}.le-btn.alt{background:#fff;color:#26342a;border-color:#dfe7df}
      .le-card{background:#fff;border:1px solid #e3eae3;border-radius:13px;padding:15px;box-shadow:0 4px 16px #17201908;min-width:0}.le-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:11px;margin:14px 0}.le-label{font-size:10px;font-weight:800;letter-spacing:1px;color:#788579;text-transform:uppercase}.le-value{font-size:clamp(17px,2vw,24px);font-weight:850;color:#172019;margin-top:9px;overflow-wrap:anywhere}.le-note,.le-muted{font-size:10px;color:#89958b;margin-top:5px;line-height:1.5}
      .le-analysis{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(260px,.8fr);gap:13px;margin-bottom:14px}.le-section-title{font-size:14px;font-weight:850;color:#172019;margin:0 0 4px}.le-controls{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:13px 0}.le-control{min-width:0;padding:10px;border:1px solid #dfe7df;border-radius:9px;background:#fff;color:#172019;font-size:12px}
      .le-pie-wrap{display:flex;align-items:center;gap:17px;margin-top:15px}.le-pie{width:145px;height:145px;flex:0 0 145px;border-radius:50%;position:relative}.le-pie:after{content:"";position:absolute;inset:27px;border-radius:50%;background:#fff}.le-legend{display:grid;gap:8px;flex:1;min-width:0}.le-legend-row{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:11px;color:#536056}.le-dot{width:9px;height:9px;border-radius:3px;display:inline-block;flex:0 0 9px;margin-right:7px}
      .le-table-wrap{overflow-x:auto;border:1px solid #e3eae3;border-radius:11px;background:#fff}.le-table{width:100%;border-collapse:collapse;min-width:600px;text-align:left}.le-table th{font-size:10px;letter-spacing:.8px;text-transform:uppercase;color:#788579;background:#f5f8f5;padding:12px}.le-table td{padding:12px;border-top:1px solid #edf1ed;font-size:12px;color:#26342a}.le-action{border:1px solid #e1e9e1;background:#fff;color:#526155;border-radius:7px;padding:6px 8px;font-size:10px;font-weight:750;cursor:pointer;margin-left:4px}.le-empty{padding:28px 14px;text-align:center;color:#89958b;font-size:12px}
      .le-overlay{position:fixed;inset:0;z-index:120;background:#0f18177a;display:flex;align-items:center;justify-content:center;padding:14px}.le-modal{width:min(100%,510px);max-height:calc(100dvh - 28px);overflow-y:auto;background:#fff;border:1px solid #e3eae3;border-radius:15px;padding:19px;box-shadow:0 20px 70px #0d1b1040}.le-field{display:grid;gap:5px;margin-bottom:11px}.le-field label{font-size:11px;font-weight:750;color:#68756b}.le-field input,.le-field select,.le-field textarea{width:100%;padding:10px 11px;border:1px solid #dfe7df;border-radius:9px;background:#fff;color:#172019;font:inherit;font-size:13px;box-sizing:border-box}.le-field textarea{min-height:70px;resize:vertical}.le-cat-row{display:flex;align-items:center;gap:7px;padding:9px 0;border-bottom:1px solid #edf1ed}

      .lurk-app[data-theme="dark"] .lurk-expenses-screen .le-title,.lurk-app[data-theme="dark"] .lurk-expenses-screen .le-section-title{color:#E8F0E8!important}
      .lurk-app[data-theme="dark"] .lurk-expenses-screen .le-card,.lurk-app[data-theme="dark"] .lurk-expenses-screen .le-table-wrap{background:#17231B!important;border:1px solid #304637!important;color:#E8F0E8!important;box-shadow:none!important}
      .lurk-app[data-theme="dark"] .lurk-expenses-screen .le-label,.lurk-app[data-theme="dark"] .lurk-expenses-screen .le-note,.lurk-app[data-theme="dark"] .lurk-expenses-screen .le-muted{color:#A7B7A9!important}
      .lurk-app[data-theme="dark"] .lurk-expenses-screen .le-value,.lurk-app[data-theme="dark"] .lurk-expenses-screen .le-table td{color:#E8F0E8!important}
      .lurk-app[data-theme="dark"] .lurk-expenses-screen .le-control,.lurk-app[data-theme="dark"] .lurk-expenses-screen .le-field input,.lurk-app[data-theme="dark"] .lurk-expenses-screen .le-field select,.lurk-app[data-theme="dark"] .lurk-expenses-screen .le-field textarea{background:#101A13!important;color:#E8F0E8!important;border:1px solid #3A5140!important;color-scheme:dark}
      .lurk-app[data-theme="dark"] .lurk-expenses-screen .le-btn.alt,.lurk-app[data-theme="dark"] .lurk-expenses-screen .le-action{background:#203126!important;color:#DCE9DE!important;border-color:#3A5140!important}
      .lurk-app[data-theme="dark"] .lurk-expenses-screen .le-table th{background:#203126!important;color:#AFC1B2!important}
      .lurk-app[data-theme="dark"] .lurk-expenses-screen .le-table td{background:#17231B!important;border-color:#2B3C30!important}
      .lurk-app[data-theme="dark"] .lurk-expenses-screen .le-modal{background:#17231B!important;border-color:#304637!important;color:#E8F0E8!important}
      .lurk-app[data-theme="dark"] .lurk-expenses-screen .le-field label{color:#B6C5B8!important}
      .lurk-app[data-theme="dark"] .lurk-expenses-screen .le-cat-row{border-color:#2B3C30!important}

      @media(max-width:850px){.le-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.le-analysis{grid-template-columns:1fr}}
      @media(max-width:560px){.lurk-expenses-screen{padding:18px 12px 100px!important}.le-title{font-size:23px}.le-card{padding:12px}.le-pie-wrap{gap:11px;align-items:flex-start}.le-pie{width:108px;height:108px;flex-basis:108px}.le-pie:after{inset:21px}.le-legend{gap:6px}.le-legend-row{font-size:10px}}

      /* Expenses visual language aligned with Personal Finance */
      .lurk-app .lurk-expenses-screen{color:#edf4ee!important}
      .lurk-app .lurk-expenses-screen .le-eyebrow{color:#9caf9f!important}
      .lurk-app .lurk-expenses-screen .le-title{color:#f1f6f1!important}
      .lurk-app .lurk-expenses-screen .le-card,
      .lurk-app .lurk-expenses-screen .le-table-wrap{
        background:linear-gradient(110deg,#18231c,#111a14)!important;
        border:1px solid rgba(255,255,255,.10)!important;
        border-radius:14px!important;box-shadow:none!important;color:#edf4ee!important
      }
      .lurk-app .lurk-expenses-screen .le-label{color:#a9b9ab!important}
      .lurk-app .lurk-expenses-screen .le-value{color:#f3f7f1!important}
      .lurk-app .lurk-expenses-screen .le-note,.lurk-app .lurk-expenses-screen .le-muted{color:#9aab9d!important}
      .lurk-app .lurk-expenses-screen .le-section-title{color:#eef5ef!important}
      .lurk-app .lurk-expenses-screen .le-btn{background:#287b43!important;border:1px solid #3b9657!important;color:#f4fff5!important;border-radius:9px!important}
      .lurk-app .lurk-expenses-screen .le-btn.alt,
      .lurk-app .lurk-expenses-screen .le-action{background:#203126!important;color:#dce9de!important;border:1px solid #405744!important}
      .lurk-app .lurk-expenses-screen .le-control,
      .lurk-app .lurk-expenses-screen .le-field input,
      .lurk-app .lurk-expenses-screen .le-field select,
      .lurk-app .lurk-expenses-screen .le-field textarea{
        background:#101a13!important;color:#edf4ee!important;border:1px solid #405744!important;color-scheme:dark
      }
      .lurk-app .lurk-expenses-screen .le-table-wrap{overflow:visible!important;padding:8px!important}
      .lurk-app .lurk-expenses-screen .le-table{width:100%!important;min-width:0!important;border-collapse:separate!important;border-spacing:0 8px!important}
      .lurk-app .lurk-expenses-screen .le-table thead th{background:transparent!important;color:#9eaf9f!important;border:0!important}
      .lurk-app .lurk-expenses-screen .le-table tbody tr{background:linear-gradient(110deg,#1a2a20,#142018)!important;outline:1px solid rgba(255,255,255,.08)!important}
      .lurk-app .lurk-expenses-screen .le-table tbody td{background:transparent!important;color:#e6efe7!important;border-top:0!important;padding:13px 11px!important}
      .lurk-app .lurk-expenses-screen .le-table tbody td b{color:#f1f6f1!important}
      .lurk-app .lurk-expenses-screen .le-table tbody td:nth-child(2) span{background:#263d2d!important;color:#bce9c2!important}
      .lurk-app .lurk-expenses-screen .le-pie:after{background:#18251c!important}
      .lurk-app .lurk-expenses-screen .le-legend-row{color:#dce8dd!important}
      .lurk-app .lurk-expenses-screen .le-empty{color:#a7b8a9!important}
      .lurk-app .lurk-expenses-screen .le-modal{background:#17251b!important;border:1px solid #405744!important;color:#edf4ee!important}
      .lurk-app .lurk-expenses-screen .le-field label{color:#c3d2c5!important}
      .lurk-app .lurk-expenses-screen .le-cat-row{border-color:#304536!important}
      .lurk-app .lurk-expenses-screen .le-cat-row b{color:#e4eee5!important}
      @media(max-width:700px){
        .lurk-app .lurk-expenses-screen .le-table thead{display:none!important}
        .lurk-app .lurk-expenses-screen .le-table,
        .lurk-app .lurk-expenses-screen .le-table tbody{display:block!important;width:100%!important}
        .lurk-app .lurk-expenses-screen .le-table tbody tr{display:grid!important;grid-template-columns:1fr 1fr!important;gap:0 10px!important;padding:8px 10px!important;border-radius:11px!important;margin-bottom:9px!important}
        .lurk-app .lurk-expenses-screen .le-table tbody td{display:block!important;padding:7px 2px!important;white-space:normal!important;min-width:0!important;overflow-wrap:anywhere!important}
        .lurk-app .lurk-expenses-screen .le-table tbody td:nth-child(1):before{content:"TARİH";display:block;color:#8fa391;font-size:8px;font-weight:850;letter-spacing:.7px;margin-bottom:4px}
        .lurk-app .lurk-expenses-screen .le-table tbody td:nth-child(2):before{content:"KATEGORİ";display:block;color:#8fa391;font-size:8px;font-weight:850;letter-spacing:.7px;margin-bottom:4px}
        .lurk-app .lurk-expenses-screen .le-table tbody td:nth-child(3){grid-column:1/-1}
        .lurk-app .lurk-expenses-screen .le-table tbody td:nth-child(3):before{content:"AÇIKLAMA";display:block;color:#8fa391;font-size:8px;font-weight:850;letter-spacing:.7px;margin-bottom:4px}
        .lurk-app .lurk-expenses-screen .le-table tbody td:nth-child(4):before{content:"TUTAR";display:block;color:#8fa391;font-size:8px;font-weight:850;letter-spacing:.7px;margin-bottom:4px}
        .lurk-app .lurk-expenses-screen .le-table tbody td:nth-child(5){grid-column:1/-1;text-align:left!important}
        .lurk-app .lurk-expenses-screen .le-table tbody td:nth-child(5):before{content:"İŞLEMLER";display:block;color:#8fa391;font-size:8px;font-weight:850;letter-spacing:.7px;margin-bottom:5px}
      }
    `}</style>
    <div className="le-head"><div><div className="le-eyebrow">LURK / OPERATIONS</div><h1 className="le-title">Expenses</h1></div><button className="le-btn" onClick={openNew}>＋ Harcama Ekle</button></div>
    <div className="le-controls" style={{marginTop:0}}>
      <select className="le-control" value={period} onChange={e=>setPeriod(e.target.value)}><option value="daily">Günlük</option><option value="weekly">Haftalık</option><option value="monthly">Aylık</option><option value="yearly">Yıllık</option></select>
      <input className="le-control" type="date" value={anchor} onChange={e=>setAnchor(e.target.value)}/>
      <span className="le-muted">{dateLabel(from)} – {dateLabel(to)}</span>
    </div>
    <div className="le-kpis">
      <div className="le-card"><div className="le-label">Toplam harcama</div><div className="le-value">{money(total)}</div><div className="le-note">Seçili dönemde</div></div>
      <div className="le-card"><div className="le-label">Kayıt sayısı</div><div className="le-value">{inPeriod.length}</div><div className="le-note">Harcama işlemi</div></div>
      <div className="le-card"><div className="le-label">Ortalama harcama</div><div className="le-value">{money(average)}</div><div className="le-note">Kayıt başına</div></div>
      <div className="le-card"><div className="le-label">En yüksek kategori</div><div className="le-value" style={{fontSize:top?17:22}}>{top?top[0]:"—"}</div><div className="le-note">{top?money(top[1]):"Henüz kayıt yok"}</div></div>
    </div>
    <div className="le-analysis">
      <section className="le-card"><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:9,flexWrap:"wrap"}}><div><h2 className="le-section-title">Kategori dağılımı</h2><div className="le-muted">Seçtiğin ayın harcama kırılımı</div></div><input className="le-control" type="month" value={chartMonth} onChange={e=>setChartMonth(e.target.value)}/></div>
        {chartTotal?<div className="le-pie-wrap"><div className="le-pie" style={{background:pie}}/><div className="le-legend">{chartRows.map(([name,amount],i)=><div className="le-legend-row" key={name}><span style={{display:"flex",alignItems:"center",minWidth:0}}><i className="le-dot" style={{background:COLORS[i%COLORS.length]}}/>{name}</span><b style={{whiteSpace:"nowrap"}}>{money(amount)}</b></div>)}<div className="le-legend-row" style={{borderTop:"1px solid #edf1ed",paddingTop:7,fontWeight:850,color:"#172019"}}><span>TOPLAM</span><span>{money(chartTotal)}</span></div></div></div>:<div className="le-empty">Bu ay için henüz harcama kaydı yok.</div>}
      </section>
      <section className="le-card"><div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:8}}><div><h2 className="le-section-title">Kategoriler</h2><div className="le-muted">Sürükleyerek sıralayabilir, düzenleyebilirsin</div></div><button className="le-btn alt" onClick={()=>setManage(v=>!v)}>{manage?"Kapat":"Yönet"}</button></div>
        {manage?<div style={{marginTop:11}}><div style={{display:"flex",gap:7,marginBottom:9}}><input className="le-control" style={{flex:1,width:0}} value={newCategory} onChange={e=>setNewCategory(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")addCategory();}} placeholder="Yeni kategori adı"/><button className="le-btn" onClick={addCategory}>Ekle</button></div>
          {cats.map(name=><div className="le-cat-row" key={name} draggable onDragStart={()=>setDragged(name)} onDragOver={e=>e.preventDefault()} onDrop={()=>reorder(name)} onDragEnd={()=>setDragged(null)} style={{opacity:dragged===name?0.45:1}}><span style={{color:"#94a096",cursor:"grab"}}>⠿</span><b style={{flex:1,minWidth:0,fontSize:11,color:"#26342a"}}>{name}</b><button className="le-action" onClick={()=>renameCategory(name)}>Düzenle</button><button className="le-action" style={{color:"#c64c45"}} onClick={()=>deleteCategory(name)}>Sil</button></div>)}
        </div>:<div style={{display:"grid",gap:9,marginTop:14}}>{cats.map((name,i)=><div key={name} style={{display:"flex",alignItems:"center",gap:8,fontSize:11,color:"#536056"}}><i className="le-dot" style={{background:COLORS[i%COLORS.length]}}/><span style={{flex:1}}>{name}</span><b style={{color:"#89958b"}}>{rows.filter(x=>x.category===name).length}</b></div>)}</div>}
      </section>
    </div>
    <section className="le-card"><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,flexWrap:"wrap"}}><div><h2 className="le-section-title">Harcama geçmişi</h2><div className="le-muted">{filtered.length} kayıt listeleniyor</div></div><button className="le-btn alt" onClick={()=>setManage(true)}>Kategori yönetimi</button></div>
      <div className="le-controls"><input className="le-control" style={{flex:"1 1 180px"}} value={query} onChange={e=>setQuery(e.target.value)} placeholder="Açıklama veya firma ara..."/><select className="le-control" value={categoryFilter} onChange={e=>setCategoryFilter(e.target.value)}><option value="all">Tüm kategoriler</option>{cats.map(x=><option key={x}>{x}</option>)}</select><select className="le-control" value={sort} onChange={e=>setSort(e.target.value)}><option value="newest">En yeni</option><option value="oldest">En eski</option><option value="highest">Tutar: yüksekten düşüğe</option><option value="lowest">Tutar: düşükten yükseğe</option></select></div>
      <div className="le-table-wrap"><table className="le-table"><thead><tr><th>Tarih</th><th>Kategori</th><th>Açıklama</th><th>Tutar</th><th style={{textAlign:"right"}}>İşlemler</th></tr></thead><tbody>
        {filtered.map(x=><tr key={x.id}><td style={{whiteSpace:"nowrap"}}>{dateLabel(x.date)}</td><td><span style={{padding:"4px 7px",borderRadius:6,background:"#eff5ef",color:"#3d6645",fontSize:10,fontWeight:800}}>{x.category}</span></td><td><b>{x.description||"—"}</b></td><td style={{fontWeight:850,whiteSpace:"nowrap"}}>{money(x.amount)}</td><td style={{textAlign:"right",whiteSpace:"nowrap"}}><button className="le-action" onClick={()=>openEdit(x)}>Düzenle</button><button className="le-action" style={{color:"#c64c45"}} onClick={()=>removeExpense(x)}>Sil</button></td></tr>)}
        {!filtered.length&&<tr><td colSpan="5"><div className="le-empty">Bu dönemde eşleşen harcama bulunamadı.</div></td></tr>}
      </tbody></table></div>
    </section>
    {modal&&<div className="le-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setModal(false);}}><form className="le-modal" onSubmit={submit}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:15}}><div><div className="le-eyebrow">LURK / EXPENSE ENTRY</div><h2 className="le-section-title" style={{fontSize:19,margin:0}}>{editing?"Harcamayı düzenle":"Yeni harcama"}</h2></div><button type="button" className="le-action" onClick={()=>setModal(false)}>Kapat ✕</button></div>
      <div className="le-field"><label>Tarih</label><input type="date" value={form.date} onChange={e=>setForm(v=>({...v,date:e.target.value}))} required/></div>
      <div className="le-field"><label>Kategori</label><select value={form.category} onChange={e=>setForm(v=>({...v,category:e.target.value}))} required>{cats.map(x=><option key={x}>{x}</option>)}</select></div>
      <div className="le-field"><label>Firma / Satıcı adı</label><input value={form.vendor} onChange={e=>setForm(v=>({...v,vendor:e.target.value}))} placeholder="Örn. tedarikçi adı"/></div>
      <div className="le-field"><label>Açıklama</label><textarea value={form.description} onChange={e=>setForm(v=>({...v,description:e.target.value}))} placeholder="Harcama detayı..."/></div>
      <div className="le-field"><label>Tutar (TL)</label><input type="number" min="0.01" step="0.01" inputMode="decimal" value={form.amount} onChange={e=>setForm(v=>({...v,amount:e.target.value}))} placeholder="0,00" required/></div>
      {error&&<div style={{fontSize:11,color:"#c64c45",marginBottom:10}}>{error}</div>}
      <div style={{display:"flex",gap:8,marginTop:14}}><button type="button" className="le-btn alt" style={{flex:1}} onClick={()=>setModal(false)}>Vazgeç</button><button type="submit" className="le-btn" style={{flex:1}}>{editing?"Değişiklikleri kaydet":"Harcamayı kaydet"}</button></div>
    </form></div>}
  </div>;
}
