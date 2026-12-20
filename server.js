// Сайт + сервер комнат BARKHAN STRIKE: раздаёт игру и пересылает сообщения между игроками одной комнаты.
const http=require('http'),fs=require('fs'),path=require('path'),{WebSocketServer}=require('ws');
const PORT=process.env.PORT||3000,rooms=new Map(),MAX=12;
const page=()=>fs.readFileSync(path.join(__dirname,'public','index.html'));
const srv=http.createServer((req,res)=>{
 if(req.url=='/healthz'){res.end('ok');return}
 if(req.url=='/'||req.url.startsWith('/?')||req.url=='/index.html'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache'});res.end(page());return}
 res.writeHead(404);res.end('not found')});
const wss=new WebSocketServer({server:srv,path:'/ws',maxPayload:64*1024});
wss.on('connection',(ws,req)=>{
 const u=new URL(req.url,'http://x'),code=(u.searchParams.get('room')||'').toUpperCase(),create=u.searchParams.get('create')=='1';
 if(!/^[A-Z0-9]{5}$/.test(code)){ws.close(4400,'bad code');return}
 let room=rooms.get(code);
 if(create){if(room&&room.size){ws.close(4409,'exists');return}room=new Set();rooms.set(code,room)}
 else if(!room||!room.size){ws.close(4404,'no room');return}
 if(room.size>=MAX){ws.close(4429,'full');return}
 room.add(ws);ws.alive=true;ws.on('pong',()=>ws.alive=true);
 ws.on('message',d=>{const s=d.toString();let m;try{m=JSON.parse(s)}catch(e){return}if(!m||typeof m.t!='string')return;if(m.t=='s')ws.pid=m.id;
  for(const c of room)if(c!==ws&&c.readyState==1)c.send(s)});
 ws.on('close',()=>{room.delete(ws);if(!room.size)rooms.delete(code);else if(ws.pid){const b=JSON.stringify({t:'bye',id:ws.pid});for(const c of room)if(c.readyState==1)c.send(b)}})});
setInterval(()=>{for(const ws of wss.clients){if(!ws.alive){ws.terminate();continue}ws.alive=false;ws.ping()}},25000);
srv.listen(PORT,()=>console.log('BARKHAN STRIKE: http://localhost:'+PORT));
