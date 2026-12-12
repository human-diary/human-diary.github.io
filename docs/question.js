const items=Array.from(document.querySelectorAll('.choice')),topic=document.querySelector('select'),line=document.querySelector('#question'),answer=document.querySelector('#answer')
let pool=[],last=-1
function draw(){
 if(!pool.length){
  pool=items.map((_,n)=>n).filter(n=>topic.value==='all'||Math.floor(n/10)===Number(topic.value))
  for(let n=pool.length-1;n>0;n--){const j=Math.floor(Math.random()*(n+1));[pool[n],pool[j]]=[pool[j],pool[n]]}
  if(pool[pool.length-1]===last)pool.reverse()
 }
 last=pool.pop();line.textContent=items[last].textContent;answer.href=items[last].href
}
topic.onchange=()=>{pool=[];draw()};document.querySelector('#next').onclick=draw;draw()
