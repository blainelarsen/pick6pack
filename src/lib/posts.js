import {minutes,prettyDate} from './format.mjs';
const files = import.meta.glob('../posts/*.json',{eager:true,import:'default'});
export const posts=Object.entries(files).map(([path,p])=>{
  const slug=path.split('/').pop().slice(0,-5);
  return {...p,slug,url:'/blog/'+slug+'/',published:prettyDate(p.date),minutes:minutes(p.body)}
}).sort((a,b)=>b.date.localeCompare(a.date)||Number(!!a.archive)-Number(!!b.archive)||(b.created||'').localeCompare(a.created||'')||a.slug.localeCompare(b.slug));

export const headlines=new Map([
 ['Projecting the Packers’ 2025 Roster: Who’s In, Who’s Out, and Key Battles to Watch','Who makes the Packers’ 2025 roster?'],
 ['Aaron Rodgers Free Agency: Giants, Vikings, Seahawks, and Steelers in Bidding War for Star QB','Four possible landing spots for Aaron Rodgers'],
 ['Breaking Down NFL Week 18: Playoff Scenarios And Key Matchups','NFL Week 18: Who’s in, who’s out and what’s at stake'],
 ['NFL Power Rankings - Week 18','Week 18 power rankings: All 32 teams']
]);
