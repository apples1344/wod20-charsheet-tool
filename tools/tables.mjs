// What a character of each game has and the ready rolls of each game, from the site's own files.
// Used by tools/avrae/build.mjs and tools/owlbear/build.mjs.
const B=new URL('../',import.meta.url).href;
const {commonRolls}=await import(B+'assets/js/common-rolls.js');const {blank,traitsOf}=await import(B+'tests/sheet-helper.mjs');
export const G={mortal:'h',vampire:'v',werewolf:'w',mage:'m',changeling:'c',wraith:'r'};
export const known={},sk={},lo={},rolls={},columns={},ready={},extra={h:['Conscience','Self-Control','Courage','Willpower','Humanity','True Faith'],v:['Conscience','Self-Control','Courage','Willpower','Humanity'],w:['Willpower','Rage','Gnosis'],m:['Correspondence','Entropy','Forces','Life','Matter','Mind','Prime','Spirit','Time','Willpower','Arete'],c:['Actor','Fae','Nature','Prop','Scene','Time','Willpower','Glamour','Banality'],r:['Willpower','Corpus']};
export const N=x=>x.toLowerCase().replace(/[ \-'’/.,()]/g,'');
for(const [sp,g] of Object.entries(G)){
  const t=traitsOf(blank(sp)),col=[[],[],[]];
  for(const x of t){const m=x.id.match(/_abi_(\d)_/);if(m)col[m[1]].push(x.name.replace('Animal-Ken','Animal Ken'))}
  columns[g]=col;known[g]=[...col.flat(),...extra[g]];sk[g]=col[1].map(N);lo[g]=col[2].map(N);
  const ids=new Set(t.map(x=>x.id)),name=(id)=>t.find(x=>x.id===id).name.replace(/-/g,' ');
  ready[g]=[];
  rolls[g]=commonRolls(sp,id=>ids.has(id)).map(r=>{
    let a=r.advice.replace(/ ?Rule from [VWMC]20\./,x=>x).replace(/\|/g,'/');
    const m=a.match(/(?:Difficulty|Usually difficulty|usually difficulty|usually at|usually) (\d+)/);
    // no number in the advice but words about it: ask instead of guessing. No advice at all: the books' usual 6
    let d=m?m[1]:(a||g==='r'?'':'6');
    if(/^(From|Depends|The difficulty is|For questioning|An opening line|After the opening|A riddle|Against other|Harder|Both sides|Then Dex)/.test(a))d='';
    if(/^(Survival fits|In a city|Occult or|Streetwise, Eti|For a stunt|Rule from|Roll once|Any Social)/.test(a)&&!m)d='6';
    if(!m&&/Any Social trait|1 harder than|To fast|can reduce/.test(a))d='';
    const dm=r.damage?`S${(r.damage.match(/[+-]\d+/)||['+0'])[0].replace('+','')}${r.damage.slice(-1)}`:'';
    const expr=r.attr.slice(-3)+(r.ability?'+'+name(r.ability).toLowerCase():'')+(r.mod?`+${r.mod}`:'');
    if(g==='w'&&r.name==='Bite'){a='Difficulty 5.';d='5';}
    ready[g].push({name:r.name,group:r.group,heading:r.heading,attr:r.attr.slice(-3),ability:r.ability?name(r.ability):'',column:r.column,mod:r.mod,d:Number(d)||0,damage:r.damage,advice:a});
    return [r.name,expr,d,dm,a,r.group==='Fight'&&r.heading!=='Defend'?'1':''].join('|');
  });
}
