const express=require('express');
const http=require('http');
const {Server}=require('socket.io');
const path=require('path');
const app=express(),server=http.createServer(app),io=new Server(server);
app.use(express.static(path.join(__dirname,'public')));
const rooms=new Map();
function safeName(v){return String(v||'بازیکن').replace(/[<>]/g,'').trim().slice(0,18)||'بازیکن'}
function snapshot(code){const r=rooms.get(code);return {code,players:[...r.players.values()]}}
io.on('connection',socket=>{
 socket.on('createRoom',data=>{
  let code;do{code=String(Math.floor(100000+Math.random()*900000))}while(rooms.has(code));
  rooms.set(code,{name:String(data.roomName||'اتاق').slice(0,32),players:new Map()});
  join(code,data.name);socket.emit('roomCreated',snapshot(code));
 });
 function join(code,name){
  const room=rooms.get(String(code));if(!room){socket.emit('roomError','اتاق پیدا نشد.');return}
  for(const [c,r] of rooms){if(r.players.has(socket.id)){r.players.delete(socket.id);io.to(c).emit('roomUpdate',snapshot(c))}}
  socket.join(String(code));room.players.set(socket.id,{id:socket.id,name:safeName(name)});io.to(String(code)).emit('roomUpdate',snapshot(String(code)));
 }
 socket.on('joinRoom',d=>join(d.code,d.name));
 socket.on('reaction',d=>{const room=rooms.get(String(d.code));if(!room||!room.players.has(socket.id))return;const emoji=['😂','❤️','🔥','👏','😮'].includes(d.emoji)?d.emoji:'👏';io.to(String(d.code)).emit('reaction',{name:room.players.get(socket.id).name,emoji})});
 socket.on('disconnect',()=>{for(const [code,room] of rooms){if(room.players.delete(socket.id)){io.to(code).emit('roomUpdate',snapshot(code));if(room.players.size===0)rooms.delete(code)}}});
});
const port=process.env.PORT||3000;server.listen(port,()=>console.log('Chaleshino running on port '+port));