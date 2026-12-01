const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const port = Number(process.env.PORT || 3000);
const key = process.env.ADMIN_KEY || crypto.randomBytes(18).toString('hex');
if (key.length < 16) throw new Error('ADMIN_KEY: minimum 16 characters');
const clients = new Set();
let last = 0;
const files = {'/':['index.html','text/html'], '/admin':['admin.html','text/html'], '/style.css':['style.css','text/css'], '/player.js':['player.js','text/javascript'], '/admin.js':['admin.js','text/javascript']};
function json(res, code, body) {res.writeHead(code, {'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(body));}
function authorized(req) {const a=Buffer.from(req.headers.authorization || '');const b=Buffer.from('Bearer '+key);return a.length===b.length && crypto.timingSafeEqual(a,b);}
function send(client, msg) {if(client.destroyed || client.writableEnded) {clients.delete(client);return false;}if(!client.write(msg)){clients.delete(client);client.destroy();return false;}return true;}
const server = http.createServer((req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
  const url = new URL(req.url,'http://localhost');
  const route=url.pathname;
  if(req.method==='GET' && Object.hasOwn(files,route)) {const [file,type]=files[route];res.setHeader('Content-Type',type+'; charset=utf-8');return res.end(fs.readFileSync(path.join(__dirname,'public',file)));}
  if(req.method==='GET' && route==='/events') {
    if(clients.size>=200)return json(res,503,{error:'Room is full'});
    res.writeHead(200,{'Content-Type':'text/event-stream; charset=utf-8','Connection':'keep-alive','X-Accel-Buffering':'no'});
    res.flushHeaders();clients.add(res);send(res,'event: ready\ndata: {}\n\n');res.on('close',()=>clients.delete(res));return;
  }
  if(route==='/api/status' || route==='/api/trigger') {
    if(!authorized(req))return json(res,401,{error:'Неверный ключ'});
    if(req.method==='GET' && route==='/api/status')return json(res,200,{online:clients.size});
    if(req.method==='POST' && route==='/api/trigger'){
      if(Date.now()-last<5000)return json(res,429,{error:'Подожди 5 секунд между запусками'});
      if(!clients.size)return json(res,409,{error:'Нет подключённых участников'});
      last=Date.now();let sent=0;for(const c of clients){if(send(c,'event: scare\ndata: {}\n\n'))sent++;}return json(res,200,{sent});
    }
  }
  return json(res,404,{error:'Not found'});
});
const timer=setInterval(()=>{for(const c of clients)send(c,': heartbeat\n\n');},15000);timer.unref();
server.listen(port,'0.0.0.0',()=>{console.log('Participant: http://localhost:'+port+'/');console.log('Admin: http://localhost:'+port+'/admin');if(!process.env.ADMIN_KEY) console.log('Temporary admin key: '+key);});
