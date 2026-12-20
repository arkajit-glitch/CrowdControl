/* CrowdCompass frontend prototype.
   Real browser geolocation, orientation and vibration are supported where available.
   Demo locations and local group/alert actions are simulations, not cross-device realtime. */
(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const loginScreen = document.getElementById('loginScreen');
  const appShell = document.getElementById('appShell');
  function enterApp(profileName = 'Alex Morgan'){ 
    setCurrentUser(profileName);
    loginScreen.classList.add('hidden'); appShell.classList.remove('app-locked'); 
    appShell.style.visibility='visible'; appShell.style.opacity='1'; appShell.style.pointerEvents='auto';
  }
  const currentUser = { name: 'Alex Morgan', initials: 'AM', avatar: '' };
  function initialsFor(name){
    const parts = String(name || 'Alex Morgan').trim().split(/[\s._-]+/).filter(Boolean);
    return (parts.length > 1 ? parts[0][0] + parts[parts.length-1][0] : parts[0].slice(0,2)).toUpperCase();
  }
  function setCurrentUser(name, avatarData = currentUser.avatar){
    currentUser.name = (name || 'Alex Morgan').trim() || 'Alex Morgan';
    currentUser.initials = initialsFor(currentUser.name);
    currentUser.avatar = avatarData || '';
    const nameEl = document.getElementById('topUserName');
    if(nameEl) nameEl.textContent = currentUser.name;
    ['topUserAvatar','radarSelfAvatar'].forEach(id=>{
      const el=document.getElementById(id); if(!el) return;
      el.textContent=currentUser.initials;
      el.style.backgroundImage=currentUser.avatar ? `url("${currentUser.avatar}")` : '';
      el.classList.toggle('has-photo', !!currentUser.avatar);
    });
    const radarName=document.getElementById('radarSelfName');
    if(radarName) radarName.textContent=`YOU · ${currentUser.name.split(/\s+/)[0].toUpperCase()}`;
    const ownMember = state?.members?.find(m=>m.you);
    if(ownMember){ownMember.name=currentUser.name;ownMember.initial=currentUser.initials;renderMembers?.();}
  }
  document.getElementById('googleSignIn').addEventListener('click',()=>toast('<b>Google sign-in UI is ready.</b> To enable real Google authentication, configure a Google OAuth Client ID and backend callback.'));
  document.getElementById('loginForm').addEventListener('submit',e=>{e.preventDefault();const email=document.getElementById('loginEmail').value.trim();if(!email)return;const raw=email.split('@')[0].replace(/[._-]+/g,' ').replace(/\d+/g,'').trim();const name=raw?raw.split(/\s+/).map(w=>w.charAt(0).toUpperCase()+w.slice(1)).join(' '):'Alex Morgan';enterApp(name);toast(`<b>Welcome, ${name}!</b> Your radar identity is ready. This is a local prototype session.`);});
  document.getElementById('guestDemo').addEventListener('click',()=>{enterApp('Alex Morgan');toast('<b>Demo mode ready.</b> Friend locations are simulated demo data.');});
  document.getElementById('createAccount').addEventListener('click',()=>toast('Account creation needs an authentication backend. Try Explore demo mode to preview the app.'));
  document.getElementById('forgotPassword').addEventListener('click',()=>toast('Password reset becomes available after connecting your authentication provider.'));
  document.getElementById('togglePassword').addEventListener('click',()=>{const input=document.getElementById('loginPassword');input.type=input.type==='password'?'text':'password';});
  const state = {
    demo: true, sharing: false, vibration: false, orientation: false, heading: 0,
    user: {lat: 40.7580, lng: -73.9855, accuracy: 12}, friend: {lat: 40.75834, lng: -73.98498, accuracy: 15},
    previousDistance: 55, distance: 48, trend: 'HOT', watchId: null,
    group: {name:'Neon Nights Crew', code:'NITE-48X'},
    members: [{name:'Alex Morgan',initial:'AM',distance:'You',status:'Sharing off',you:true},{name:'Sarah',initial:'S',distance:'48 m away',status:'Sharing live'},{name:'Aarav',initial:'R',distance:'72 m away',status:'Sharing live'}],
    meeting: {name:'Main Stage',desc:'Central event landmark',lat:40.75825,lng:-73.9851}, alerts: []
  };
  const fmt = n => n < 1000 ? `${Math.round(n)} m` : `${(n/1000).toFixed(2)} km`;
  const rad = n => n*Math.PI/180;
  function haversine(a,b){const R=6371000,dLat=rad(b.lat-a.lat),dLon=rad(b.lng-a.lng),x=Math.sin(dLat/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dLon/2)**2;return 2*R*Math.asin(Math.sqrt(x));}
  function bearing(a,b){const p1=rad(a.lat),p2=rad(b.lat),dl=rad(b.lng-a.lng);const y=Math.sin(dl)*Math.cos(p2),x=Math.cos(p1)*Math.sin(p2)-Math.sin(p1)*Math.cos(p2)*Math.cos(dl);return (Math.atan2(y,x)*180/Math.PI+360)%360;}
  const compassWord = d => ['North','North-east','East','South-east','South','South-west','West','North-west'][Math.round(d/45)%8];
  function toast(msg){const el=document.createElement('div');el.className='toast';el.innerHTML=msg;$('#toastStack').append(el);setTimeout(()=>el.remove(),3500);}
  function setPage(name){$$('.page').forEach(p=>p.classList.toggle('active',p.id===`page-${name}`));$$('.nav-link').forEach(a=>a.classList.toggle('active',a.dataset.page===name));$('#sidebar').classList.remove('open');if(name==='navigation'||name==='meeting')setTimeout(()=>maps[name]?.invalidateSize(),150);location.hash=name;}
  const maps={}; const markers={};
  function initMap(id, key){
    if(!window.L || !document.getElementById(id)) return;
    const map=L.map(id,{zoomControl:true,scrollWheelZoom:false}).setView([state.user.lat,state.user.lng],17);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap'}).addTo(map);
    const me=L.circleMarker([state.user.lat,state.user.lng],{radius:8,color:'#07172b',weight:3,fillColor:'#37a8ff',fillOpacity:1}).addTo(map).bindPopup('<b>You</b><br>Current device location');
    const friend=L.circleMarker([state.friend.lat,state.friend.lng],{radius:9,color:'#101b27',weight:3,fillColor:'#baff36',fillOpacity:1}).addTo(map).bindPopup('<b>Sarah</b><br>Demo friend location');
    const meeting=L.marker([state.meeting.lat,state.meeting.lng]).addTo(map).bindPopup(`<b>${state.meeting.name}</b><br>Shared meeting point`);
    maps[key]=map;markers[key]={me,friend,meeting};
  }
  function updateMaps(){Object.keys(markers).forEach(k=>{markers[k].me.setLatLng([state.user.lat,state.user.lng]);markers[k].friend.setLatLng([state.friend.lat,state.friend.lng]);markers[k].meeting.setLatLng([state.meeting.lat,state.meeting.lng]);});}
  function updateUI(){
    const dist=haversine(state.user,state.friend);state.distance=dist;
    const br=bearing(state.user,state.friend);
    const d=fmt(dist);
    ['#distanceMain','#radarDistance','#compassDistance','#navDistance'].forEach(s=>{const el=$(s);if(el)el.textContent=d;});
    $('#radarBearing').textContent=`↗ ${Math.round(br)}°`;
    $('#needle').style.transform=`translate(-50%,-50%) rotate(${br-state.heading}deg)`;
    $('#navNeedle').style.transform=`translate(-50%,-50%) rotate(${br-state.heading}deg)`;
    $('#directionText').textContent=`↗ Heading ${compassWord(br).toLowerCase()}`;
    $('#navDirection').textContent=compassWord(br);
    const near=dist<50, label=near?'NEAR':dist<200?'CLOSE':'FAR';
    $('#proximityWord').textContent=label;$('#proximitySub').textContent=near?'Less than 50 m':`About ${d} away`;
    const tag=$('#trendTag'), hot=$('#hotMessage');
    tag.textContent=`● ${state.trend}`;tag.style.color=state.trend==='HOT'?'#ff8b46':state.trend==='COLD'?'#63aaff':'#b9c6df';
    hot.innerHTML=`<b>${state.trend==='HOT'?'🔥 HOT':state.trend==='COLD'?'❄ COLD':'◌ STABLE'}</b><span>${state.trend==='HOT'?'Getting<br>closer!':state.trend==='COLD'?'Moving<br>farther.':'No clear<br>change.'}</span>`;
    $('#trendCopy').innerHTML=state.trend==='HOT'?'Friend is getting closer <b>›</b>':state.trend==='COLD'?'Friend is getting farther <b>›</b>':'Movement is stable <b>›</b>';
    $('#friendRadar').style.left=`${Math.max(18,Math.min(78,50+Math.sin(rad(br))*29))}%`;
    $('#friendRadar').style.top=`${Math.max(18,Math.min(78,50-Math.cos(rad(br))*29))}%`;
    $('#radarSub').textContent=state.demo?'Demo friend is moving nearby…':'Distance based on latest available locations';
    $('#accuracyNote').textContent=state.demo?'DEMO DATA · simulated positions':`GPS estimate · your accuracy ±${Math.round(state.user.accuracy||0)} m`;
    $('#meetingName').textContent=state.meeting.name;$('#meetingHeroName').textContent=state.meeting.name;$('#meetingHeroDesc').textContent=state.meeting.desc;
    $('#meetingDistance').textContent=`≈ ${fmt(haversine(state.user,state.meeting))} away`;
    $('#meetingNote').textContent='A clear landmark to reunite safely.';
    $('#onlineCount').textContent=state.members.length;
    $('#sharingLabel').textContent=state.sharing?'Location sharing active':'Location sharing off';
    $('#modeLabel').textContent=state.demo?'DEMO MODE':'REAL GPS';
    $('#shareToggle').checked=state.sharing;$('#shareToggleSide').checked=state.sharing;$('#demoToggle').checked=state.demo;$('#vibrateToggle').checked=state.vibration;
    const selfName=$('#radarSelfName');if(selfName)selfName.textContent=`YOU · ${currentUser.name.split(/\s+/)[0].toUpperCase()}`;renderMembers();renderMeetingChoices();updateMaps();
  }
  function renderMembers(){
    const markup=state.members.map(m=>`<div class="member-row"><div class="member-avatar">${m.initial}</div><div class="member-info"><b>${m.name}</b><small>${m.you?(state.sharing?'Sharing live':'Location sharing off'):m.status}</small></div>${m.you?'<span class="member-state">YOU</span>':`<span class="member-distance">${m.distance}</span><span class="tiny-bars">▂▅▇</span>`}</div>`).join('');
    $('#memberList').innerHTML=markup;$('#groupMembersFull').innerHTML=markup;
  }
  const meetingOptions=[['Main Stage','Central event landmark'],['East Gate','Official entrance landmark'],['Information Desk','Event support & help point'],['Food Court','Open public gathering area']];
  function renderMeetingChoices(){$('#meetingChoices').innerHTML=meetingOptions.map(([n,d])=>`<button class="choice ${state.meeting.name===n?'selected':''}" data-meet="${n}"><span>⚑ ${n}<small style="display:block;color:#8995b3;margin:3px 0 0 19px">${d}</small></span><b>${state.meeting.name===n?'✓':'›'}</b></button>`).join('');$$('[data-meet]').forEach(b=>b.onclick=()=>chooseMeeting(b.dataset.meet));}
  function chooseMeeting(name){const idx=meetingOptions.findIndex(x=>x[0]===name);state.meeting.name=name;state.meeting.desc=idx>=0?meetingOptions[idx][1]:'Custom landmark';const offsets=[[.00025,.0004],[-.0004,.0003],[.0001,-.0005],[-.0003,-.0004]];const o=offsets[idx]||[.0002,.0002];state.meeting.lat=state.user.lat+o[0];state.meeting.lng=state.user.lng+o[1];updateUI();toast(`<b>Meeting point updated.</b> ${name} is now shared in this demo.`);}
  function setSharing(on){state.sharing=on;if(on&&!state.demo&&!navigator.geolocation){toast('Geolocation is not supported in this browser.');state.sharing=false;}if(on&&!state.demo)startGPS();if(!on)stopGPS();updateUI();toast(on?'Location sharing enabled on this device.':'Location sharing stopped.');}
  function startGPS(){if(!navigator.geolocation){toast('Geolocation is unavailable.');return;}state.watchId=navigator.geolocation.watchPosition(pos=>{state.user={lat:pos.coords.latitude,lng:pos.coords.longitude,accuracy:pos.coords.accuracy};updateUI();},err=>{toast(`<b>Location error:</b> ${err.message}`);setSharing(false);},{enableHighAccuracy:true,maximumAge:5000,timeout:15000});}
  function stopGPS(){if(state.watchId!==null){navigator.geolocation.clearWatch(state.watchId);state.watchId=null;}}
  function useLocation(){if(!navigator.geolocation){toast('This browser does not support geolocation.');return;}navigator.geolocation.getCurrentPosition(p=>{state.user={lat:p.coords.latitude,lng:p.coords.longitude,accuracy:p.coords.accuracy};state.demo=false;updateUI();Object.values(maps).forEach(m=>m.setView([state.user.lat,state.user.lng],17));toast(`<b>Location received.</b> Accuracy ±${Math.round(p.coords.accuracy)} m.`);},e=>toast(`<b>Could not get location:</b> ${e.message}`),{enableHighAccuracy:true,timeout:15000});}
  function sendAlert(){const alert={from:currentUser.name,time:new Date().toLocaleTimeString(),location:{...state.user},demo:state.demo};state.alerts.unshift(alert);$('#alertCount').textContent=state.alerts.length+2;$('#alertModal').classList.add('hidden');toast(`<b>I'm HERE alert sent!</b> ${state.demo?'Demo alert added locally.':'Alert prepared locally.'}`);if(state.vibration&&navigator.vibrate)navigator.vibrate([100,60,100]);}
  function tickDemo(){if(!state.demo)return;state.previousDistance=state.distance;const t=Date.now()/1000;state.friend.lat=40.75834+Math.sin(t/13)*.00008;state.friend.lng= -73.98498+Math.cos(t/15)*.00009;const next=haversine(state.user,state.friend);const diff=next-state.previousDistance;state.trend=diff<-.7?'HOT':diff>.7?'COLD':'STABLE';updateUI();if(state.vibration&&navigator.vibrate&&Math.abs(diff)>1)navigator.vibrate(state.trend==='HOT'?[45]:[30,80,30]);}
  function enableOrientation(){const req=window.DeviceOrientationEvent?.requestPermission;if(typeof req==='function'){req().then(r=>{if(r==='granted')listenOrientation();else toast('Compass permission was not granted.');}).catch(()=>toast('Device orientation is unavailable.'));}else listenOrientation();}
  function listenOrientation(){if(!window.DeviceOrientationEvent){toast('Device orientation is not supported.');return;}window.addEventListener('deviceorientation',e=>{if(e.webkitCompassHeading!=null)state.heading=e.webkitCompassHeading;else if(e.alpha!=null)state.heading=360-e.alpha;updateUI();});state.orientation=true;toast('<b>Device compass enabled.</b> Orientation may vary by device.');}
  $$('.nav-link').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();setPage(a.dataset.page);}));
  $$('[data-go]').forEach(b=>b.addEventListener('click',()=>setPage(b.dataset.go)));
  $('#menuBtn').onclick=()=>$('#sidebar').classList.toggle('open');
  $('#shareToggle').onchange=e=>setSharing(e.target.checked);$('#shareToggleSide').onchange=e=>setSharing(e.target.checked);
  $('#demoToggle').onchange=e=>{state.demo=e.target.checked;if(state.demo){stopGPS();state.sharing=false;state.user={lat:40.7580,lng:-73.9855,accuracy:12};state.friend={lat:40.75834,lng:-73.98498,accuracy:15};toast('Demo data enabled. Simulated positions are labelled.');}else{toast('Demo mode off. Enable location sharing or request your location.');}updateUI();};
  $('#vibrateToggle').onchange=e=>{state.vibration=e.target.checked;toast(state.vibration?'Haptic feedback enabled where supported.':'Haptic feedback disabled.');};
  $('#locateBtn').onclick=useLocation;$('#orientationBtn').onclick=enableOrientation;
  $('#hereBtn').onclick=$('#quickAlert').onclick=$('#navHereBtn').onclick=()=>$('#alertModal').classList.remove('hidden');
  $('#sendAlertBtn').onclick=sendAlert;$('#notificationsBtn').onclick=()=>toast(state.alerts.length?`<b>${state.alerts.length} new local alert(s).</b>`:'No new alerts. Your demo crew is all caught up.');
  $$('[data-close]').forEach(b=>b.onclick=()=>b.closest('.modal-backdrop').classList.add('hidden'));
  $('#createGroupBtn').onclick=()=>{const name=prompt('Name your new private group:','Weekend Crew');if(!name?.trim())return;state.group={name:name.trim(),code:'CC-'+Math.random().toString(36).slice(2,7).toUpperCase()};$('#groupName').textContent=state.group.name;$('#groupCode').textContent=state.group.code;toast(`<b>Group created.</b> Invite code: ${state.group.code}`);};
  $('#copyCodeBtn').onclick=()=>{navigator.clipboard?.writeText(state.group.code).then(()=>toast('<b>Invite code copied.</b>')).catch(()=>toast(`Invite code: <b>${state.group.code}</b>`));};
  $('#joinGroupBtn').onclick=()=>{const c=$('#joinCode').value.trim().toUpperCase();if(!c){toast('Enter a group invite code first.');return;}state.group={name:'Joined Crew',code:c};$('#groupName').textContent=state.group.name;$('#groupCode').textContent=c;toast('<b>Joined demo group.</b> This action is local to this browser.');};
  $('#leaveGroupBtn').onclick=()=>{if(confirm('Leave this local demo group?')){state.group={name:'No active group',code:'—'};$('#groupName').textContent=state.group.name;$('#groupCode').textContent='—';toast('You left the local demo group.');}};
  $('#addMeetingBtn').onclick=()=>{const n=$('#customMeeting').value.trim();if(!n){toast('Enter a landmark name.');return;}chooseMeeting(n);$('#customMeeting').value='';};
  $('#centerMapBtn').onclick=()=>Object.values(maps).forEach(m=>m.setView([state.user.lat,state.user.lng],17));
  const avatarInput=$('#avatarUpload');
  $('#profileButton').onclick=()=>avatarInput?.click();
  avatarInput?.addEventListener('change',e=>{
    const file=e.target.files?.[0]; if(!file)return;
    if(!file.type.startsWith('image/')){toast('Please choose an image file.');return;}
    const reader=new FileReader();
    reader.onload=()=>{setCurrentUser(currentUser.name,String(reader.result));toast('<b>Avatar updated.</b> Your photo now appears on the radar and profile.');};
    reader.readAsDataURL(file);
  });
  $('#map')&&initMap('map','dashboard');initMap('navMap','navigation');initMap('meetingMap','meeting');
  updateUI();setInterval(tickDemo,2500);
  if(location.hash){const p=location.hash.slice(1);if(['dashboard','navigation','groups','meeting','settings'].includes(p))setPage(p);}
  window.addEventListener('beforeunload',stopGPS);
})();