'use strict';
const $=id=>document.getElementById(id);
const screenEl=$('screen'), msg=$('message');
function show(html){
  screenEl.innerHTML=html;
  msg.textContent='';
  window.scrollTo(0,0);
}
function shuffle(a){
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
let sid,order,swap;
function startSession(){
  sid='S'+Array.from(crypto.getRandomValues(new Uint8Array(5)),x=>x.toString(16).padStart(2,'0')).join('');
  order=[...shuffle(items.filter(q=>q.id.startsWith('B'))),
    ...items.filter(q=>q.id.startsWith('P')),
    ...shuffle(items.filter(q=>q.id.startsWith('M')))];
  swap=shuffle([0,0,1,1]);
  $('exit').hidden=false;
  begin();
}
function resetSession(){
  stop();
  records.length=0;
  sid=rec=order=swap=started=ctx=null;
  pos=0;
  $('progress').textContent='';
  $('exit').hidden=true;
  intro();
}
$('exit').onclick=()=>{
  if(confirm('退出测试并丢弃本次记录？'))resetSession();
};
const records=[];
let pos=0,rec,started,players=[],ctx;
function download(){
  if(pos!==25||records.length!==25)return;
  const head='编号,顺序,题号,状态,动作,数量,描述,物品,费力程度,A音轨,B音轨,偏好,强度,播放次数A,播放次数B,用时毫秒';
  const csv=[head,...records.map(r=>[sid,r.num,r.id,r.status,...r.choices,r.effort,...r.tracks,r.pref,r.strength,...r.plays,r.ms].join(','))].join('\r\n');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));
  a.download='听辨_'+sid+'_'+records.length+'.csv';
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}

function intro(){
  show(`<div class="intro"><h1>听两个人说话</h1>
    <p>请戴上耳机，调好音量。先比较两段录音，选择更容易听懂的一段。</p>
    <ol><li>比较两段录音　4 题</li><li>练习选词和评分　3 题</li><li>正式听辨与费力评分　18 题</li></ol>
    <p>完成后，答题记录会下载到这台电脑。</p>
    <div class="row"><button id="tone">▷　试听音量</button><button class="primary" id="start">开始比较</button></div></div>`);
  $('tone').onclick=async()=>{
    try{
      ctx=ctx||new AudioContext();await ctx.resume();
      const osc=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;
      osc.frequency.value=500;osc.connect(g);g.connect(ctx.destination);
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.045,t+.06);
      g.gain.setValueAtTime(.045,t+.7);g.gain.linearRampToValueAtTime(0,t+.8);
      osc.start();osc.stop(t+.81);$('tone').disabled=true;
      osc.onended=()=>{if($('tone'))$('tone').disabled=false};
    }catch{msg.textContent='无法播放，请检查浏览器声音设置。'}
  };
  $('start').onclick=()=>{if(ctx)ctx.close();startSession()};
}
function stop(){
  for(const a of players){a.onended=null;a.pause()}
  players=[];
}
function playButton(btn,idx,label,after,once=false){
  const a=new Audio('audio/'+rec.id+rec.tracks[idx]+'.wav');
  players.push(a);
  btn.onclick=async()=>{
    msg.textContent='';
    players.forEach(p=>p.pause());
    screenEl.querySelectorAll('.play').forEach(b=>b.disabled=true);
    const reset=()=>screenEl.querySelectorAll('.play').forEach(b=>b.disabled=false);
    btn.textContent='播放中…';
    function fail(){
      if(!players.includes(a))return;
      reset();btn.textContent=label;msg.textContent='播放失败，请检查声音和网络后重试。';
    }
    a.onended=()=>{
      reset();btn.textContent=once?'已播放':label;btn.disabled=once;
      rec.plays[idx]++;after();
    };
    a.onerror=fail;
    try{a.currentTime=0;await a.play()}catch{fail()}
  };
}
function begin(){
  stop();
  const q=order[pos],pair=q.id.startsWith('B'),practice=q.id.startsWith('P');
  const first=pair?swap[pos]^Number(['B09','B15'].includes(q.id)):0;
  rec={id:q.id,num:pos+1,choices:['','','',''],effort:'',tracks:[first,pair?1-first:''],pref:'',strength:'',plays:[0,0]};
  started=Date.now();
  $('progress').textContent=pair?'比较 '+(pos+1)+' / 4':practice?'练习 '+(pos-3)+' / 3':'听辨 '+(pos-6)+' / 18';
  if(pair){compare(q);return}
  const label=practice?'▷　播放（可重听）':'▷　播放一次';
  show(`<div class="row"><h1>请听以「<strong>${q.cue}</strong>」开头的句子</h1><button class="play primary" id="play">${label}</button></div>
    <div id="choose"><p>听完后，从每列选一个词。</p></div>
    <div class="row nav"><button class="link" id="skip">跳过本题</button><button class="primary" id="lock" disabled>确认选词</button></div>`);
  $('skip').onclick=skip;
  playButton($('play'),0,label,()=>{
    if(rec.plays[0]>1){$('lock').disabled=rec.choices.includes('');return}
    $('choose').innerHTML='<div class="matrix">'+q.options.map((col,j)=>
      '<div class="col"><span>'+['动作','数量','描述','物品'][j]+'</span>'+col.map(w=>'<button aria-pressed="false">'+w+'</button>').join('')+'</div>').join('')+'</div>';
    screenEl.querySelectorAll('.col').forEach((col,j)=>col.onclick=e=>{
      if(e.target.tagName!=='BUTTON')return;
      col.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b===e.target));
      rec.choices[j]=e.target.textContent;
      $('lock').disabled=rec.choices.includes('');
    });
  },!practice);
  $('lock').onclick=()=>{stop();effort()};
}
function effort(){
  show(`<h1>听懂刚才那句话有多费力？</h1>
  <p>1 表示完全不费力，13 表示极其费力。</p>
  <div class="scale">${Array.from({length:13},(_,i)=>'<button data-v="'+(i+1)+'">'+(i+1)+'</button>').join('')}</div>
  <button data-v="听不到目标">听不到目标，无法评价</button>
  <div class="row nav"><button class="link" id="omit">跳过评分</button><button class="primary" disabled id="next">${pos===24?"完成并下载":"下一步"}</button></div>`);
  const bs=screenEl.querySelectorAll('[data-v]');
  bs.forEach(b=>b.onclick=()=>{
    bs.forEach(x=>x.setAttribute('aria-pressed',b===x));
    rec.effort=b.dataset.v;$('next').disabled=false;
  });
  $('omit').onclick=()=>{rec.effort='';finish('未评分')};
  $('next').onclick=()=>finish('完成');
}
function compare(q){
  show(`<h1>请听以「<strong>${q.cue}</strong>」开头的话</h1>
    <p>哪一段更容易听懂？两段都可以重听。</p>
    <div class="pair"><button class="play" id="pa">▷　播放 A</button><button class="play" id="pb">▷　播放 B</button></div>
    <div class="pair">${['A','B'].map(l=>'<section>'+['稍微容易','明显容易','容易很多'].map((s,i)=>'<button disabled data-p="'+l+'" data-v="'+(i+1)+'">'+l+' '+s+'</button>').join('')+'</section>').join('')}</div>
    <div class="row nav"><button class="link" id="skip">跳过本题</button><button disabled class="primary" id="next">下一题</button></div>`);
  const bs=screenEl.querySelectorAll('[data-p]');
  ['A','B'].forEach((l,i)=>playButton($(i?'pb':'pa'),i,'▷　播放 '+l,()=>{
    if(rec.plays.every(Boolean))bs.forEach(b=>b.disabled=false);
  }));
  bs.forEach(b=>b.onclick=()=>{
    bs.forEach(x=>x.setAttribute('aria-pressed',x===b));
    rec.pref=b.dataset.p;rec.strength=b.dataset.v;$('next').disabled=false;
  });
  $('next').onclick=()=>finish('完成');$('skip').onclick=skip;
}
function skip(){
  if(confirm('跳过这道题？')){rec.choices.fill('');rec.pref=rec.strength='';finish('跳过')}
}
function finish(status){
  stop();rec.status=status;rec.ms=Date.now()-started;records.push(rec);pos++;
  $('exit').hidden=pos===25;
  if(pos===25){
    $('progress').textContent='25 / 25';
    show('<div class="intro"><h1>测试完成，谢谢参与。</h1><p>记录编号　'+sid+'</p><p>请将下载的记录文件交给研究人员。</p><div class="row"><button id="again">重新下载记录</button><button class="primary" id="restart">下一位开始</button></div></div>');
    $('restart').onclick=resetSession;
    $('again').onclick=download;download();return;
  }
  if(pos===4||pos===7){
    $('progress').textContent='';
    show('<div class="intro"><h1>'+(pos===7?'正式听辨':'选词与评分练习')+'</h1><p>'+(pos===7?'共 18 题。每题只能播放一次。每列四选一，选完后，再评价聆听费力程度。':'共 3 题。听以指定姓名开头的句子，每列选一个词，再评价听懂这句话有多费力。练习可以重听。')+'</p><button class="primary" id="go">开始</button></div>');
    $('go').onclick=begin;
  }else begin();
}
window.addEventListener('beforeunload',e=>{if(rec&&pos<25){e.preventDefault();e.returnValue=true}});
intro();
