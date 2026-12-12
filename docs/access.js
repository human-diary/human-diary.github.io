let db, currentUID
async function startDiary(){
 const cfg=window.diaryConfig
 if(!cfg.url||!cfg.key)throw Error(ui('Заполните docs/config.js','Complete docs/config.js'))
 db=window.supabase.createClient(cfg.url,cfg.key,{auth:{storageKey:'humandiary-'+new URL(cfg.url).hostname,flowType:'pkce'}})
 let {data:{session},error}=await db.auth.getSession()
 if(error)throw error
 if(!session){
  const res=await db.auth.signInAnonymously()
  if(res.error)throw res.error
  session=res.data.session
 }
 currentUID=session.user.id
 db.auth.onAuthStateChange((event,s)=>{if(s&&s.user.id!==currentUID||event==='SIGNED_OUT')location.reload()})
 profile={...await rpc({action:'profile'}),name:currentUID,guest:session.user.is_anonymous}
 accountBar()
}
async function rpc(p){
 const {data,error}=await db.rpc('humandiary',{p})
 if(error)throw Error(error.code==='23505'?ui('Такая запись за сегодня уже есть.','You already saved this kind of entry today.'):error.message)
 return data
}
async function api(p={}){await loaded;if(!profile.name)throw Error(ui('Нет подключения','Offline'));return rpc(p)}
function auth(){location.hash='mine'}
function accountBar(){
 const guest=profile.guest
 $('journalTools').innerHTML='<small style="flex-basis:100%">'+(guest?ui('Доступ хранится в этом браузере. Сохраните его до очистки данных.','Access is stored in this browser. Back it up before clearing data.'):ui('Дневник привязан к аккаунту','Diary linked to your account'))+'</small>'+
 '<button onclick="accessPanel(false)">'+ui('Сохранить доступ','Save access')+'</button>'+
 (guest?'<button onclick="accessPanel(true)">'+ui('Вернуть доступ','Recover access')+'</button>':'<button onclick="db.auth.signOut({scope:\'local\'})">'+tr('Выйти')+'</button>')+
 '<button onclick="downloadDiary()">'+tr('Скачать дневник')+'</button>'+(profile.admin?'<button onclick="queue()">'+tr('Жалобы')+'</button>':'')
}
function accessPanel(recover){
 const title=recover?ui('Вернуть доступ','Recover access'):ui('Сохранить доступ','Save access')
 const cfg=window.diaryConfig
 const alternatives=profile.guest&& (cfg.google||cfg.email)
 show(title,'<p>'+ (recover?ui('Одноразовый код перенесёт записи в этот пустой дневник. Старый дневник останется без записей.','A one-time code moves entries into this empty diary. The old diary will be empty.'):ui('Храните код в секрете. С ним можно забрать все записи. Новый код отменяет предыдущий.','Keep the code secret. It can transfer all entries. A new code invalidates the old one.'))+'</p>'+
 (recover?'<input id=secretInput autocomplete=off placeholder="'+ui('Резервный код','Recovery code')+'">':'')+
 '<button id=doCode class=primary>'+ (recover?ui('Перенести записи','Move entries'):ui('Создать код','Create code'))+'</button>'+
 (alternatives?'<p>'+ (recover?ui('Или войдите в ранее привязанный аккаунт.','Or sign into a linked account.'):ui('Или привяжите новый адрес или Google. Для почты откройте ссылку в этом браузере.','Or link a new email or Google account. Open email links in this browser.'))+'</p>'+
 (cfg.google?'<button id=useGoogle>Google</button>':'')+(cfg.email?'<p><input type=email id=mail placeholder="Email"><button id=useMail>'+ui('Отправить ссылку','Send link')+'</button></p>':''):'')+
 '<p id=accessInfo role=status style="overflow-wrap:anywhere;user-select:all"></p>')
 const redirectTo=location.origin+location.pathname
 function bind(id,fn){if($(id))$(id).onclick=async e=>{
 const b=e.currentTarget,info=$('accessInfo');b.disabled=true
 try{
 if(recover&&(await api({mine:true})).length)throw Error(ui('Откройте в пустом профиле браузера, чтобы сохранить текущий дневник.','Use an empty browser profile to keep this diary.'))
 const r=await fn()
 if(r?.error)throw r.error
 }catch(err){info.textContent=err.message}finally{b.disabled=false}
 }}
 bind('doCode',async()=>{
 if(recover){await api({action:'recover',code:$('secretInput').value.trim()});location.reload()}
 else $('accessInfo').textContent=await api({action:'backup'})
 })
 bind('useGoogle',()=>db.auth[recover?'signInWithOAuth':'linkIdentity']({provider:'google',options:{redirectTo}}))
 bind('useMail',async()=>{
 const email=$('mail').value.trim()
 const r=recover?await db.auth.signInWithOtp({email,options:{shouldCreateUser:false,emailRedirectTo:redirectTo}}):await db.auth.updateUser({email},{emailRedirectTo:redirectTo})
 if(r.error)throw r.error
 $('accessInfo').textContent=ui('Проверьте почту. Откройте ссылку в этом браузере.','Check your inbox. Open the link in this browser.')
 })
}
function editStory(id){
 const o=own.find(x=>x.id===id)
 show(ui('Изменить запись','Edit entry'),'<textarea id=edited maxlength=3000 style="width:100%;height:35vh;overflow:auto"></textarea><button class=primary id=saveEdit>'+ui('Сохранить','Save')+'</button><small id=editError></small>')
 $('edited').value=o.s
 $('saveEdit').onclick=async()=>{
 const s=$('edited').value.trim()
 if(!s)return
 try{await api({action:'edit',id,s});o.s=s;data.forEach(x=>{if(x.id===id)x.s=s});$('modal').close();render()}catch(e){$('editError').textContent=e.message}
 }
}
