import {minutes,prettyDate} from './format.mjs';
const files = import.meta.glob('../posts/*.json',{eager:true,import:'default'});
export const posts=Object.entries(files).map(([path,p])=>{
  const slug=path.split('/').pop().slice(0,-5);
  return {...p,slug,url:'/blog/'+slug+'/',published:prettyDate(p.date),minutes:minutes(p.body)}
}).sort((a,b)=>b.date.localeCompare(a.date)||Number(!!a.archive)-Number(!!b.archive)||(b.created||'').localeCompare(a.created||'')||a.slug.localeCompare(b.slug));
