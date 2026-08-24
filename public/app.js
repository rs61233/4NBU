const $=s=>document.querySelector(s);
let ws=null, roomId="", myId="", myName="", localStream=null, peers=new Map(), audioOn=true;

function connect(){
  const proto=location.protocol==="https:"?"wss":"ws";
  ws=new WebSocket(`${proto}://${location.host}`);
  ws.onopen=()=>{ ws.send(JSON.stringify({type:"join",room:roomId,name:myName})); };
  ws.onclose=()=>{$("#status").textContent="● Desconectado";};
  ws.onmessage=async e=>{
    const m=JSON.parse(e.data);
    if(m.type==="joined"){myId=m.id;$("#status").textContent="● Online";$("#code").textContent=roomId;$("#roomTitle").textContent="Sala "+roomId;$("#roomCard").textContent=roomId; addPerson(myId,myName+" (você)");}
    if(m.type==="user-joined"){addPerson(m.id,m.name); await createOffer(m.id);}
    if(m.type==="user-left"){removePerson(m.id); if(peers.has(m.id)){peers.get(m.id).close();peers.delete(m.id);}}
    if(m.type==="signal") await handleSignal(m.from,m.data);
    if(m.type==="chat") addMessage(m.name,m.text);
  };
}

function addPerson(id,name){if(document.getElementById("p-"+id))return;const d=document.createElement("div");d.id="p-"+id;d.className="person";d.textContent="🎧 "+name;$("#participants").appendChild(d)}
function removePerson(id){document.getElementById("p-"+id)?.remove()}
function signal(to,data){ws.send(JSON.stringify({type:"signal",to,data}))}

function makePeer(id){
  const pc=new RTCPeerConnection({iceServers:[{urls:"stun:stun.l.google.com:19302"}]});
  pc.onicecandidate=e=>{if(e.candidate)signal(id,{candidate:e.candidate})};
  pc.ontrack=e=>{const v=$("#screenVideo");v.srcObject=e.streams[0];v.style.display="block";$("#screenPlaceholder").style.display="none"};
  peers.set(id,pc); return pc;
}
async function createOffer(id){
  const pc=makePeer(id);
  if(localStream) localStream.getTracks().forEach(t=>pc.addTrack(t,localStream));
  const offer=await pc.createOffer(); await pc.setLocalDescription(offer); signal(id,{sdp:pc.localDescription});
}
async function handleSignal(id,data){
  let pc=peers.get(id);
  if(!pc) pc=makePeer(id);
  if(data.sdp){
    await pc.setRemoteDescription(data.sdp);
    if(data.sdp.type==="offer"){
      if(localStream) localStream.getTracks().forEach(t=>pc.addTrack(t,localStream));
      const answer=await pc.createAnswer();await pc.setLocalDescription(answer);signal(id,{sdp:pc.localDescription});
    }
  } else if(data.candidate){try{await pc.addIceCandidate(data.candidate)}catch{}}
}

$("#createBtn").onclick=()=>{
  roomId=Math.random().toString(36).slice(2,8).toUpperCase();
  $("#room").value=roomId; $("#name").value=$("#name").value||"4NBU";
  $("#joinBtn").click();
};
$("#joinBtn").onclick=()=>{
  myName=($("#name").value||"Convidado").trim();
  roomId=($("#room").value||"").trim().toUpperCase();
  if(!roomId)return alert("Digite ou crie um código de sala.");
  $("#welcome").classList.add("hidden");$("#call").classList.remove("hidden");connect();
};
$("#copyBtn").onclick=async()=>{await navigator.clipboard?.writeText(location.href+"?room="+roomId);alert("Convite copiado! Envie o código "+roomId+" para seus amigos.")};
$("#micBtn").onclick=()=>{
  audioOn=!audioOn;if(localStream)localStream.getAudioTracks().forEach(t=>t.enabled=audioOn);
  $("#micBtn").textContent=audioOn?"🎙️ Microfone":"🔇 Microfone desligado";
};
$("#screenBtn").onclick=async()=>{
  try{
    localStream=await navigator.mediaDevices.getDisplayMedia({video:true,audio:true});
    for(const [id,pc] of peers){localStream.getTracks().forEach(t=>pc.addTrack(t,localStream));}
    $("#screenVideo").srcObject=localStream;$("#screenVideo").style.display="block";$("#screenPlaceholder").style.display="none";
    localStream.getVideoTracks()[0].onended=()=>{localStream=null;$("#screenVideo").srcObject=null;$("#screenVideo").style.display="none";$("#screenPlaceholder").style.display="grid"};
  }catch(e){alert("O compartilhamento de tela foi cancelado ou não está disponível neste navegador.")}
};
$("#leaveBtn").onclick=()=>location.reload();
$("#sendBtn").onclick=sendChat;
$("#chatInput").onkeydown=e=>{if(e.key==="Enter")sendChat()};
function sendChat(){const text=$("#chatInput").value.trim();if(!text||!ws)return;ws.send(JSON.stringify({type:"chat",text}));$("#chatInput").value=""}
function addMessage(name,text){const d=document.createElement("div");d.className="msg";d.innerHTML=`<b>${escapeHtml(name)}:</b> ${escapeHtml(text)}`;$("#messages").appendChild(d);$("#messages").scrollTop=99999}
function escapeHtml(s){return s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[c]))}

const params=new URLSearchParams(location.search); if(params.get("room")){$("#room").value=params.get("room").toUpperCase();}
