'use strict';
const $=id=>document.getElementById(id);let key='', timer=null;
$('share').value=location.origin+'/';
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('share').value);$('message').textContent='Ссылка скопирована.';}catch{$('share').select();$('message').textContent='Скопируй выделенную ссылку вручную.';}};
async function api(url, method='GET'){const res=await fetch(url,{method,headers:{Authorization:'Bearer '+key},cache:'no-store'});const body=await res.json();if(!res.ok)throw Error(body.error||'Ошибка сервера');return body;}
async function status(){try{const data=await api('/api/status');$('online').textContent='Участники: '+data.online;$('trigger').disabled=data.online===0;return true;}catch(e){$('online').textContent=e.message;$('trigger').disabled=true;return false;}}
$('connect').onclick=async()=>{clearInterval(timer);key=$('key').value.trim();$('message').textContent='';if(await status()){timer=setInterval(status,2000);$('message').textContent='Пульт подключён.';}};
$('trigger').onclick=async()=>{try{const data=await api('/api/trigger','POST');$('message').textContent='Сигнал отправлен: '+data.sent;}catch(e){$('message').textContent=e.message;}};
