import { useMemo, useState } from "react";

const DEFAULT_CATEGORIES = ["TAKE AWAY / AMBALAJ","COFFEE BEANS","STUFFS","MATCHA","BILLS","MILK","ADS","MARKET"];
const COLORS = ["#16528d","#6b8aa9","#9bb2c9","#D6A64A","#6B8E9E","#9A7BB5","#D17C68","#8a929a","#C1A5A0","#5f6a74"];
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
  const [anchor,setAnchor]=useState(today),[chartMonth,setChartMonth]=useState(today.slice(0,7));
  const [query,setQuery]=useState(""),[categoryFilter,setCategoryFilter]=useState("all"),[sort,setSort]=useState("newest");
  const [analysisOpen,setAnalysisOpen]=useState(true),[filtersOpen,setFiltersOpen]=useState(false),[categoriesOpen,setCategoriesOpen]=useState(false),[expandedExpense,setExpandedExpense]=useState(null);
  const [modal,setModal]=useState(false),[editing,setEditing]=useState(null),[manage,setManage]=useState(false),[newCategory,setNewCategory]=useState(""),[dragged,setDragged]=useState(null);
  const [form,setForm]=useState({date:today,category:cats[0],vendor:"",description:"",amount:""}),[error,setError]=useState("");
  const [from,to]=bounds("monthly",anchor);
  const selectedYear=Number(anchor.slice(0,4));
  const inPeriod=useMemo(()=>rows.filter(x=>x.date>=from&&x.date<=to),[rows,from,to]);
  const inYear=useMemo(()=>rows.filter(x=>String(x.date||"").slice(0,4)===String(selectedYear)),[rows,selectedYear]);
  const yearTotal=inYear.reduce((s,x)=>s+(Number(x.amount)||0),0);
  const filtered=useMemo(()=>inPeriod.filter(x=>(categoryFilter==="all"||x.category===categoryFilter)&&(!query.trim()||[x.description,x.category,x.vendor].some(v=>String(v||"").toLocaleLowerCase("tr-TR").includes(query.trim().toLocaleLowerCase("tr-TR"))))).sort((a,b)=>sort==="oldest"?String(a.date).localeCompare(String(b.date)):sort==="highest"?Number(b.amount)-Number(a.amount):sort==="lowest"?Number(a.amount)-Number(b.amount):String(b.date).localeCompare(String(a.date))||Number(b.createdAt||0)-Number(a.createdAt||0)),[inPeriod,categoryFilter,query,sort]);
  const total=inPeriod.reduce((s,x)=>s+(Number(x.amount)||0),0), average=inPeriod.length?total/inPeriod.length:0;
  const totals={};inPeriod.forEach(x=>{totals[x.category]=(totals[x.category]||0)+(Number(x.amount)||0);});
  const top=Object.entries(totals).sort((a,b)=>b[1]-a[1])[0];
  const chartTotals={};inPeriod.forEach(x=>{chartTotals[x.category]=(chartTotals[x.category]||0)+(Number(x.amount)||0);});
  const chartRows=Object.entries(chartTotals).sort((a,b)=>b[1]-a[1]),chartTotal=chartRows.reduce((s,x)=>s+x[1],0);
  let cursor=0;const stops=chartRows.map(([name,amount],i)=>{const start=cursor;cursor+=chartTotal?amount/chartTotal*100:0;return COLORS[i%COLORS.length]+" "+start+"% "+cursor+"%";});
  const pie=chartTotal?"conic-gradient("+stops.join(",")+")":"#e8ebee";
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
      .le-head{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:20px}.le-eyebrow{font-size:10px;font-weight:850;letter-spacing:1.7px;color:#7b8289;margin-bottom:6px}.le-title{font-size:27px;font-weight:850;letter-spacing:-.8px;color:#171c20;margin:0}
      .le-btn{border:1px solid #16528d;border-radius:9px;background:#16528d;color:#fff;padding:10px 14px;font-size:12px;font-weight:800;cursor:pointer;white-space:nowrap}.le-btn.alt{background:#fff;color:#262d34;border-color:#dfe3e7}
      .le-card{background:#fff;border:1px solid #e3e6ea;border-radius:13px;padding:15px;box-shadow:0 4px 16px #171c2008;min-width:0}.le-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:11px;margin:14px 0}.le-label{font-size:10px;font-weight:800;letter-spacing:1px;color:#787f85;text-transform:uppercase}.le-value{font-size:clamp(17px,2vw,24px);font-weight:850;color:#171c20;margin-top:9px;overflow-wrap:anywhere}.le-note,.le-muted{font-size:10px;color:#898f95;margin-top:5px;line-height:1.5}
      .le-analysis{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(260px,.8fr);gap:13px;margin-bottom:14px}.le-section-title{font-size:14px;font-weight:850;color:#171c20;margin:0 0 4px}.le-controls{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:13px 0}.le-control{min-width:0;padding:10px;border:1px solid #dfe3e7;border-radius:9px;background:#fff;color:#171c20;font-size:12px}
      .le-pie-wrap{display:flex;align-items:center;gap:17px;margin-top:15px}.le-pie{width:145px;height:145px;flex:0 0 145px;border-radius:50%;position:relative}.le-pie:after{content:"";position:absolute;inset:27px;border-radius:50%;background:#fff}.le-legend{display:grid;gap:8px;flex:1;min-width:0}.le-legend-row{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:11px;color:#535a60}.le-dot{width:9px;height:9px;border-radius:3px;display:inline-block;flex:0 0 9px;margin-right:7px}
      .le-table-wrap{overflow-x:auto;border:1px solid #e3e6ea;border-radius:11px;background:#fff}.le-table{width:100%;border-collapse:collapse;min-width:600px;text-align:left}.le-table th{font-size:10px;letter-spacing:.8px;text-transform:uppercase;color:#787f85;background:#f5f7f8;padding:12px}.le-table td{padding:12px;border-top:1px solid #edeff1;font-size:12px;color:#262d34}.le-action{border:1px solid #e1e5e9;background:#fff;color:#525a61;border-radius:7px;padding:6px 8px;font-size:10px;font-weight:750;cursor:pointer;margin-left:4px}.le-empty{padding:28px 14px;text-align:center;color:#898f95;font-size:12px}
      .le-overlay{position:fixed;inset:0;z-index:120;background:#0f18177a;display:flex;align-items:center;justify-content:center;padding:14px}.le-modal{width:min(100%,510px);max-height:calc(100dvh - 28px);overflow-y:auto;background:#fff;border:1px solid #e3e6ea;border-radius:15px;padding:19px;box-shadow:0 20px 70px #0d141b40}.le-field{display:grid;gap:5px;margin-bottom:11px}.le-field label{font-size:11px;font-weight:750;color:#686f75}.le-field input,.le-field select,.le-field textarea{width:100%;padding:10px 11px;border:1px solid #dfe3e7;border-radius:9px;background:#fff;color:#171c20;font:inherit;font-size:13px;box-sizing:border-box}.le-field textarea{min-height:70px;resize:vertical}.le-cat-row{display:flex;align-items:center;gap:7px;padding:9px 0;border-bottom:1px solid #edeff1}

      .lurk-app[data-theme="dark"] .lurk-expenses-screen .le-title,.lurk-app[data-theme="dark"] .lurk-expenses-screen .le-section-title{color:#e8ecf0!important}
      .lurk-app[data-theme="dark"] .lurk-expenses-screen .le-card,.lurk-app[data-theme="dark"] .lurk-expenses-screen .le-table-wrap{background:#171d23!important;border:1px solid #303b46!important;color:#e8ecf0!important;box-shadow:none!important}
      .lurk-app[data-theme="dark"] .lurk-expenses-screen .le-label,.lurk-app[data-theme="dark"] .lurk-expenses-screen .le-note,.lurk-app[data-theme="dark"] .lurk-expenses-screen .le-muted{color:#a7afb7!important}
      .lurk-app[data-theme="dark"] .lurk-expenses-screen .le-value,.lurk-app[data-theme="dark"] .lurk-expenses-screen .le-table td{color:#e8ecf0!important}
      .lurk-app[data-theme="dark"] .lurk-expenses-screen .le-control,.lurk-app[data-theme="dark"] .lurk-expenses-screen .le-field input,.lurk-app[data-theme="dark"] .lurk-expenses-screen .le-field select,.lurk-app[data-theme="dark"] .lurk-expenses-screen .le-field textarea{background:#10151a!important;color:#e8ecf0!important;border:1px solid #3a4651!important;color-scheme:dark}
      .lurk-app[data-theme="dark"] .lurk-expenses-screen .le-btn.alt,.lurk-app[data-theme="dark"] .lurk-expenses-screen .le-action{background:#202931!important;color:#dce3e9!important;border-color:#3a4651!important}
      .lurk-app[data-theme="dark"] .lurk-expenses-screen .le-table th{background:#202931!important;color:#afb8c1!important}
      .lurk-app[data-theme="dark"] .lurk-expenses-screen .le-table td{background:#171d23!important;border-color:#2b343c!important}
      .lurk-app[data-theme="dark"] .lurk-expenses-screen .le-modal{background:#171d23!important;border-color:#303b46!important;color:#e8ecf0!important}
      .lurk-app[data-theme="dark"] .lurk-expenses-screen .le-field label{color:#b6bec5!important}
      .lurk-app[data-theme="dark"] .lurk-expenses-screen .le-cat-row{border-color:#2b343c!important}

      @media(max-width:850px){.le-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.le-analysis{grid-template-columns:1fr}}
      @media(max-width:560px){.lurk-expenses-screen{padding:18px 12px 100px!important}.le-title{font-size:23px}.le-card{padding:12px}.le-pie-wrap{gap:11px;align-items:flex-start}.le-pie{width:108px;height:108px;flex-basis:108px}.le-pie:after{inset:21px}.le-legend{gap:6px}.le-legend-row{font-size:10px}}

      /* Expenses visual language aligned with Personal Finance */
      .lurk-app .lurk-expenses-screen{color:#edf1f4!important}
      .lurk-app .lurk-expenses-screen .le-eyebrow{color:#9ca6af!important}
      .lurk-app .lurk-expenses-screen .le-title{color:#f1f3f6!important}
      .lurk-app .lurk-expenses-screen .le-card,
      .lurk-app .lurk-expenses-screen .le-table-wrap{
        background:linear-gradient(110deg,#181e23,#11161a)!important;
        border:1px solid rgba(255,255,255,.10)!important;
        border-radius:14px!important;box-shadow:none!important;color:#edf1f4!important
      }
      .lurk-app .lurk-expenses-screen .le-label{color:#a9b1b9!important}
      .lurk-app .lurk-expenses-screen .le-value{color:#f1f4f7!important}
      .lurk-app .lurk-expenses-screen .le-note,.lurk-app .lurk-expenses-screen .le-muted{color:#9aa3ab!important}
      .lurk-app .lurk-expenses-screen .le-section-title{color:#eef2f5!important}
      .lurk-app .lurk-expenses-screen .le-btn{background:#28527b!important;border:1px solid #3b6996!important;color:#f4faff!important;border-radius:9px!important}
      .lurk-app .lurk-expenses-screen .le-btn.alt,
      .lurk-app .lurk-expenses-screen .le-action{background:#202931!important;color:#dce3e9!important;border:1px solid #404c57!important}
      .lurk-app .lurk-expenses-screen .le-control,
      .lurk-app .lurk-expenses-screen .le-field input,
      .lurk-app .lurk-expenses-screen .le-field select,
      .lurk-app .lurk-expenses-screen .le-field textarea{
        background:#10151a!important;color:#edf1f4!important;border:1px solid #404c57!important;color-scheme:dark
      }
      .lurk-app .lurk-expenses-screen .le-table-wrap{overflow:visible!important;padding:8px!important}
      .lurk-app .lurk-expenses-screen .le-table{width:100%!important;min-width:0!important;border-collapse:separate!important;border-spacing:0 8px!important}
      .lurk-app .lurk-expenses-screen .le-table thead th{background:transparent!important;color:#9ea7af!important;border:0!important}
      .lurk-app .lurk-expenses-screen .le-table tbody tr{background:linear-gradient(110deg,#1a222a,#141a20)!important;outline:1px solid rgba(255,255,255,.08)!important}
      .lurk-app .lurk-expenses-screen .le-table tbody td{background:transparent!important;color:#e6ebef!important;border-top:0!important;padding:13px 11px!important}
      .lurk-app .lurk-expenses-screen .le-table tbody td b{color:#f1f3f6!important}
      .lurk-app .lurk-expenses-screen .le-table tbody td:nth-child(2) span{background:#26323d!important;color:#bcd3e9!important}
      .lurk-app .lurk-expenses-screen .le-pie:after{background:#181f25!important}
      .lurk-app .lurk-expenses-screen .le-legend-row{color:#dce2e8!important}
      .lurk-app .lurk-expenses-screen .le-empty{color:#a7b0b8!important}
      .lurk-app .lurk-expenses-screen .le-modal{background:#171e25!important;border:1px solid #404c57!important;color:#edf1f4!important}
      .lurk-app .lurk-expenses-screen .le-field label{color:#c3cbd2!important}
      .lurk-app .lurk-expenses-screen .le-cat-row{border-color:#303b45!important}
      .lurk-app .lurk-expenses-screen .le-cat-row b{color:#e4e9ee!important}
      @media(max-width:700px){
        .lurk-app .lurk-expenses-screen .le-table thead{display:none!important}
        .lurk-app .lurk-expenses-screen .le-table,
        .lurk-app .lurk-expenses-screen .le-table tbody{display:block!important;width:100%!important}
        .lurk-app .lurk-expenses-screen .le-table tbody tr{display:grid!important;grid-template-columns:1fr 1fr!important;gap:0 10px!important;padding:8px 10px!important;border-radius:11px!important;margin-bottom:9px!important}
        .lurk-app .lurk-expenses-screen .le-table tbody td{display:block!important;padding:7px 2px!important;white-space:normal!important;min-width:0!important;overflow-wrap:anywhere!important}
        .lurk-app .lurk-expenses-screen .le-table tbody td:nth-child(1):before{content:"TARİH";display:block;color:#8f99a3;font-size:8px;font-weight:850;letter-spacing:.7px;margin-bottom:4px}
        .lurk-app .lurk-expenses-screen .le-table tbody td:nth-child(2):before{content:"KATEGORİ";display:block;color:#8f99a3;font-size:8px;font-weight:850;letter-spacing:.7px;margin-bottom:4px}
        .lurk-app .lurk-expenses-screen .le-table tbody td:nth-child(3){grid-column:1/-1}
        .lurk-app .lurk-expenses-screen .le-table tbody td:nth-child(3):before{content:"AÇIKLAMA";display:block;color:#8f99a3;font-size:8px;font-weight:850;letter-spacing:.7px;margin-bottom:4px}
        .lurk-app .lurk-expenses-screen .le-table tbody td:nth-child(4):before{content:"TUTAR";display:block;color:#8f99a3;font-size:8px;font-weight:850;letter-spacing:.7px;margin-bottom:4px}
        .lurk-app .lurk-expenses-screen .le-table tbody td:nth-child(5){grid-column:1/-1;text-align:left!important}
        .lurk-app .lurk-expenses-screen .le-table tbody td:nth-child(5):before{content:"İŞLEMLER";display:block;color:#8f99a3;font-size:8px;font-weight:850;letter-spacing:.7px;margin-bottom:5px}
      }

      .le-period-panel{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:0 0 14px;padding:11px 13px;border:1px solid rgba(255,255,255,.1);border-radius:14px;background:linear-gradient(110deg,#181e23,#11161a)}
      .le-period-date{display:flex;align-items:center;gap:6px}.le-period-date button{width:32px;height:32px;border-radius:8px;border:1px solid #404c57;background:#202931;color:#e6ecf1;font-size:20px;cursor:pointer}.le-period-date .le-control{padding:8px 9px}
      .le-kpi-main{background:radial-gradient(circle at 100% 0%,rgba(95,176,92,.18),transparent 60%),linear-gradient(110deg,#1c2630,#11161a)!important;border-color:rgba(105,190,111,.25)!important}.le-kpi-main .le-value{color:#a8c6e4!important}
      .le-accordion,.le-history-section{border:1px solid rgba(255,255,255,.1);border-radius:15px;background:linear-gradient(110deg,#181e23,#11161a);overflow:hidden;margin:0 0 14px}
      .le-accordion-head{width:100%;display:flex;justify-content:space-between;align-items:center;padding:16px 17px;background:transparent;border:0;color:#eef2f5;text-align:left;cursor:pointer}.le-accordion-head span{display:grid;gap:4px}.le-accordion-head b{font-size:13px}.le-accordion-head small{font-size:10px;color:#99a3ac}.le-accordion-head i{font-style:normal;color:#a8c6e4;font-size:21px;font-weight:700}
      .le-accordion-body{padding:0 12px 12px;margin:0!important}.le-accordion-body>.le-card{background:#11161b!important}.le-analysis-title{display:flex;justify-content:space-between;align-items:center;gap:9px;flex-wrap:wrap}
      .le-grand-total{border-top:1px solid #343e48;padding-top:8px;font-weight:850;color:#eef2f5!important}
      .le-category-chips{display:flex;gap:7px;flex-wrap:wrap;margin-top:14px}.le-category-chips>span{display:flex;align-items:center;gap:5px;padding:7px 9px;border-radius:8px;background:#1c242b;color:#dce2e8;font-size:9px}.le-category-chips b{color:#9faab4;margin-left:3px}
      .le-category-manage{margin-top:13px}.le-add-category{display:flex;gap:7px;margin-bottom:9px}.le-add-category .le-control{flex:1;min-width:0}.le-cat-row{border-color:#303b45!important}.le-cat-row b{flex:1;min-width:0;font-size:11px;color:#e4e9ee}.le-drag-handle{color:#919ba5;cursor:grab}.le-delete-action{color:#ffaaa0!important;border-color:#78423c!important}
      .le-history-section{padding:15px}.le-history-heading{display:flex;justify-content:space-between;align-items:center;gap:10px}.le-filter-panel{display:grid;grid-template-columns:minmax(0,1.5fr) repeat(2,minmax(0,1fr));gap:8px;padding:12px 0}.le-filter-panel .le-control{width:100%}
      .le-expense-list{display:grid;gap:8px;margin-top:13px}.le-expense-item{border:1px solid rgba(255,255,255,.09);border-radius:11px;background:linear-gradient(110deg,#1a222a,#141a20);overflow:hidden}
      .le-expense-summary{width:100%;display:grid;grid-template-columns:92px minmax(0,1fr) auto 24px;align-items:center;gap:12px;padding:14px;background:transparent;border:0;text-align:left;color:#edf1f4;cursor:pointer}
      .le-expense-date{font-size:10px;color:#a1aab2;white-space:nowrap}.le-expense-main{display:grid;gap:4px;min-width:0}.le-expense-main b{font-size:12px;color:#f0f3f6;overflow-wrap:anywhere}.le-expense-main small{font-size:10px;color:#9ca6af}.le-expense-summary>strong{font-size:12px;color:#b9d1e8;white-space:nowrap;font-variant-numeric:tabular-nums}.le-expense-chevron{font-style:normal;color:#8e9dab;font-size:17px;text-align:center}
      .le-expense-detail{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;padding:13px 14px 14px;border-top:1px solid rgba(255,255,255,.08);background:#11161b}.le-expense-detail>div{display:grid;gap:5px;min-width:0}.le-expense-detail small{font-size:8px;color:#828d98;font-weight:850;letter-spacing:.7px}.le-expense-detail b{font-size:10px;color:#e5eaee;overflow-wrap:anywhere}.le-expense-actions{grid-column:1/-1;display:flex!important;justify-content:flex-end;gap:7px}.le-no-expenses{padding:28px}
      @media(max-width:700px){.le-filter-panel{grid-template-columns:1fr}.le-expense-summary{grid-template-columns:1fr auto 22px;gap:8px;padding:12px}.le-expense-date{grid-column:1/-1;font-size:9px}.le-expense-main b{font-size:11px}.le-expense-summary>strong{font-size:11px}.le-expense-detail{grid-template-columns:1fr 1fr;gap:11px}.le-period-panel{align-items:center}.le-period-date{flex:1}.le-period-date .le-control{flex:1;width:100%}}
    `}</style>
    <div className="le-head"><div><div className="le-eyebrow">LURK / OPERATIONS</div><h1 className="le-title">Expenses</h1><div className="le-muted">Harcamalarını tek ekrandan takip et.</div></div><button className="le-btn" onClick={openNew}>＋ Harcama Ekle</button></div>
    <section className="le-period-panel">
      <div className="le-period-date"><button aria-label="Önceki ay" onClick={()=>{const d=new Date(anchor+"T12:00:00");d.setMonth(d.getMonth()-1);setAnchor(d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-01");}}>‹</button><input className="le-control" type="month" value={anchor.slice(0,7)} onChange={e=>setAnchor(e.target.value+"-01")}/><button aria-label="Sonraki ay" onClick={()=>{const d=new Date(anchor+"T12:00:00");d.setMonth(d.getMonth()+1);setAnchor(d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-01");}}>›</button></div>
      <span className="le-muted">{dateLabel(from)} – {dateLabel(to)}</span>
    </section>
    <section className="le-analysis">
      <section className="le-card">
        {chartTotal?<div className="le-pie-wrap"><div className="le-pie" style={{background:pie}}/><div className="le-legend">{chartRows.map(([name,amount],i)=><div className="le-legend-row" key={name}><span style={{display:"flex",alignItems:"center",minWidth:0}}><i className="le-dot" style={{background:COLORS[i%COLORS.length]}}/>{name}</span><b>{money(amount)}</b></div>)}<div className="le-legend-row le-grand-total"><span>TOPLAM</span><span>{money(chartTotal)}</span></div></div></div>:<div className="le-empty">Bu ay için henüz harcama kaydı yok.</div>}
      </section>
    </section>
    <section className="le-history-section">
      <div className="le-history-heading"><div><h2 className="le-section-title">Harcama geçmişi</h2><div className="le-muted">{filtered.length} kayıt · {money(total)}</div></div><button className="le-btn alt le-filter-toggle" onClick={()=>setFiltersOpen(v=>!v)}>{filtersOpen?"Filtreleri gizle":"⌕ Filtrele"}{(query||categoryFilter!=="all"||sort!=="newest")?" •":""}</button></div>
      {filtersOpen&&<div className="le-filter-panel"><input className="le-control" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Açıklama veya firma ara..."/><select className="le-control" value={categoryFilter} onChange={e=>setCategoryFilter(e.target.value)}><option value="all">Tüm kategoriler</option>{cats.map(x=><option key={x}>{x}</option>)}</select><select className="le-control" value={sort} onChange={e=>setSort(e.target.value)}><option value="newest">En yeni</option><option value="oldest">En eski</option><option value="highest">Tutar: yüksekten düşüğe</option><option value="lowest">Tutar: düşükten yükseğe</option></select></div>}
      <div className="le-expense-list">{filtered.map(x=><article className={"le-expense-item "+(expandedExpense===x.id?"is-expanded":"")} key={x.id}>
        <button className="le-expense-summary" onClick={()=>setExpandedExpense(v=>v===x.id?null:x.id)}><span className="le-expense-date">{dateLabel(x.date)}</span><span className="le-expense-main"><b>{x.description||x.vendor||"Harcama kaydı"}</b><small>{x.category}{x.vendor&&x.description?" · "+x.vendor:""}</small></span><strong>{money(x.amount)}</strong><i className="le-expense-chevron">{expandedExpense===x.id?"−":"＋"}</i></button>
        {expandedExpense===x.id&&<div className="le-expense-detail"><div><small>TARİH</small><b>{dateLabel(x.date)}</b></div><div><small>KATEGORİ</small><b>{x.category}</b></div><div><small>FİRMA / SATICI</small><b>{x.vendor||"—"}</b></div><div><small>AÇIKLAMA</small><b>{x.description||"—"}</b></div><div className="le-expense-actions"><button className="le-action" onClick={()=>openEdit(x)}>Düzenle</button><button className="le-action le-delete-action" onClick={()=>removeExpense(x)}>Sil</button></div></div>}
      </article>)}{!filtered.length&&<div className="le-empty le-no-expenses">Bu dönemde eşleşen harcama bulunamadı.</div>}</div>
    </section>
    <div className="le-kpis" style={{gridTemplateColumns:"repeat(2,minmax(0,1fr))",marginTop:18}}>
      <div className="le-card le-kpi-main"><div className="le-label">AYLIK TOPLAM</div><div className="le-value">{money(total)}</div><div className="le-note">Seçili ayın harcaması</div></div>
      <div className="le-card le-kpi-main"><div className="le-label">{selectedYear} YILI TOPLAMI</div><div className="le-value">{money(yearTotal)}</div><div className="le-note">{selectedYear} yılı toplam harcaması</div></div>
    </div>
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


/* Expenses mobile: compact month/date selector panel. */
@media(max-width:700px){
  .lurk-expenses-screen .le-period-panel{
    display:flex!important;
    flex-wrap:nowrap!important;
    align-items:center!important;
    gap:7px!important;
    min-height:0!important;
    padding:8px 9px!important;
    margin-bottom:10px!important;
    border-radius:12px!important;
  }
  .lurk-expenses-screen .le-period-date{
    flex:0 1 auto!important;
    gap:4px!important;
    min-width:0!important;
  }
  .lurk-expenses-screen .le-period-date button{
    flex:0 0 28px!important;
    width:28px!important;
    height:28px!important;
    font-size:17px!important;
  }
  .lurk-expenses-screen .le-period-date .le-control{
    width:145px!important;
    min-width:0!important;
    height:34px!important;
    padding:5px 7px!important;
    font-size:13px!important;
  }
  .lurk-expenses-screen .le-period-panel>.le-muted{
    flex:1 1 auto!important;
    min-width:0!important;
    font-size:9px!important;
    line-height:1.2!important;
    text-align:right!important;
    white-space:normal!important;
  }
}
