// Curated journeys describe named stops in a cited passage, not surveyed ancient paths.
export const journeys = Object.freeze([
 {id:'abram',book:1,chapter:12,start:4,end:6,ref:'Genesis 12:4–6',en:'Abram travels from Haran toward Canaan and reaches Shechem.',es:'Abram sale de Harán hacia Canaán y llega a Siquem.',stops:['a6d9af3','adf74d4']},
 {id:'jacob',book:1,chapter:28,start:10,end:10,ref:'Genesis 28:10',en:'Jacob leaves Beersheba toward Haran; the destination is stated as his direction of travel.',es:'Jacob sale de Beerseba en dirección a Harán; el destino indica la dirección del viaje.',stops:['ad2f6c2','a6d9af3']},
 {id:'exodus',book:2,chapter:12,start:37,end:37,ref:'Exodus 12:37',en:'The Israelites journey from Rameses to Succoth. The identification of Succoth is uncertain.',es:'Los israelitas viajan de Ramsés a Sucot. La identificación de Sucot es incierta.',stops:['a079b21','aa28709']},
 {id:'nativity',book:42,chapter:2,start:4,end:5,ref:'Luke 2:4–5',en:'Joseph and Mary travel from Nazareth to Bethlehem.',es:'José y María viajan de Nazaret a Belén.',stops:['af5884f','a112427']},
 {id:'emmaus',book:42,chapter:24,start:13,end:13,ref:'Luke 24:13',en:'Two disciples travel from Jerusalem toward Emmaus.',es:'Dos discípulos viajan de Jerusalén hacia Emaús.',stops:['a15257a','ae7274b']},
 {id:'nazareth-capernaum',book:40,chapter:4,start:13,end:13,ref:'Matthew 4:13',en:'Jesus leaves Nazareth and settles in Capernaum.',es:'Jesús sale de Nazaret y se establece en Capernaúm.',stops:['af5884f','af2161c']},
 {id:'philip',book:44,chapter:8,start:40,end:40,ref:'Acts 8:40',en:'Philip travels from Azotus (Ashdod) through the towns to Caesarea.',es:'Felipe viaja desde Azoto (Asdod) por las ciudades hasta Cesarea.',stops:['a30c937','a58735e']},
 {id:'damascus',book:44,chapter:9,start:1,end:3,ref:'Acts 9:1–3',en:'Saul travels toward Damascus; the Jerusalem departure is inferred from the surrounding narrative.',es:'Saulo viaja hacia Damasco; la salida de Jerusalén se infiere del contexto del relato.',stops:['a15257a','a69c1d4']},
 {id:'peter-caesarea',book:44,chapter:10,start:23,end:24,ref:'Acts 10:23–24',en:'Peter and his companions travel from Joppa to Caesarea.',es:'Pedro y sus acompañantes viajan de Jope a Cesarea.',stops:['ae023a9','a58735e']},
 {id:'cyprus',book:44,chapter:13,start:4,end:5,ref:'Acts 13:4–5',en:'The travelers depart from Seleucia for Cyprus and reach Salamis.',es:'Los viajeros salen de Seleucia hacia Chipre y llegan a Salamina.',stops:['a6d306d','afa863b']},
 {id:'paphos-perga',book:44,chapter:13,start:13,end:13,ref:'Acts 13:13',en:'Paul and his companions sail from Paphos to Perga.',es:'Pablo y sus acompañantes parten de Pafos y llegan a Perge.',stops:['a314765','aff04b8']},
 {id:'pisidian-antioch',book:44,chapter:13,start:14,end:14,ref:'Acts 13:14',en:'The travelers go from Perga to Antioch in Pisidia.',es:'Los viajeros van de Perge a Antioquía de Pisidia.',stops:['aff04b8','a6c704a']},
 {id:'derbe',book:44,chapter:14,start:20,end:20,ref:'Acts 14:20',en:'Paul and Barnabas leave Lystra for Derbe; Lystra is named in the surrounding passage.',es:'Pablo y Bernabé salen de Listra hacia Derbe; Listra se nombra en el contexto.',stops:['af0719d','aa401a9']},
 {id:'philippi',book:44,chapter:16,start:11,end:12,ref:'Acts 16:11–12',en:'The journey goes from Troas through Samothrace and Neapolis to Philippi.',es:'El viaje va de Troas por Samotracia y Neápolis hasta Filipos.',stops:['a91c509','a68750d','a6a7150','a49e1d0']},
 {id:'thessalonica',book:44,chapter:17,start:1,end:1,ref:'Acts 17:1',en:'The travelers pass through Amphipolis and Apollonia and arrive at Thessalonica.',es:'Los viajeros pasan por Anfípolis y Apolonia y llegan a Tesalónica.',stops:['a4bdea7','ab20df9','afa9d8e']},
 {id:'athens-corinth',book:44,chapter:18,start:1,end:1,ref:'Acts 18:1',en:'Paul leaves Athens and comes to Corinth.',es:'Pablo sale de Atenas y llega a Corinto.',stops:['a1fe6e7','a6f437a']},
 {id:'assos-mitylene',book:44,chapter:20,start:14,end:14,ref:'Acts 20:14',en:'The travelers take Paul aboard at Assos and go to Mitylene.',es:'Los viajeros recogen a Pablo en Asón y llegan a Mitilene.',stops:['a0a2ca7','a33910d']},
 {id:'cos-patara',book:44,chapter:21,start:1,end:1,ref:'Acts 21:1',en:'The voyage visits Cos and Rhodes, then reaches Patara.',es:'El viaje pasa por Cos y Rodas y llega a Pátara.',stops:['a398e5d','a4218ee','ade301b']},
 {id:'syracuse-puteoli',book:44,chapter:28,start:11,end:14,ref:'Acts 28:11–14',en:'The ship leaves Malta and visits Syracuse, Rhegium and Puteoli.',es:'El barco sale de Malta y pasa por Siracusa, Regio y Puteoli.',stops:['a57835d','a1e3697','a63bb26','a4488e9']}
]);
const namesEs={Jerusalem:'Jerusalén',Nazareth:'Nazaret','Bethlehem 1':'Belén (Judea)','Bethlehem 2':'Belén (Zabulón)',Damascus:'Damasco',Capernaum:'Capernaúm',Haran:'Harán',Shechem:'Siquem','Beersheba 1':'Beerseba',Seleucia:'Seleucia',Salamis:'Salamina',Paphos:'Pafos',Perga:'Perge',Troas:'Troas',Samothrace:'Samotracia',Neapolis:'Neápolis',Philippi:'Filipos',Athens:'Atenas',Corinth:'Corinto',Egypt:'Egipto',Galilee:'Galilea',Jordan:'Jordán',Judea:'Judea',Rameses:'Ramsés','Succoth 2':'Sucot',Emmaus:'Emaús',Ashdod:'Asdod',Caesarea:'Cesarea',Joppa:'Jope','Antioch 2':'Antioquía de Pisidia',Lystra:'Listra',Derbe:'Derbe',Amphipolis:'Anfípolis',Apollonia:'Apolonia',Thessalonica:'Tesalónica',Assos:'Asón',Mitylene:'Mitilene',Cos:'Cos','Rhodes 1':'Rodas',Patara:'Pátara',Malta:'Malta',Syracuse:'Siracusa',Rhegium:'Regio',Puteoli:'Puteoli'};
const namesEn={'Bethlehem 1':'Bethlehem (Judea)','Bethlehem 2':'Bethlehem (Zebulun)','Antioch 2':'Antioch (Pisidia)','Succoth 2':'Succoth','Rhodes 1':'Rhodes'};
export function placeName(place,language){return language==='es'?(namesEs[place.name]||place.name):(namesEn[place.name]||place.name)}
export function buildMapContext(data,ref,translation){
 const verse=ref.join('.'),journey=journeys.find(j=>j.book===ref[0]&&j.chapter===ref[1]&&ref[2]>=j.start&&ref[2]<=j.end)||null;
 const route=journey?.stops.every(id=>data.places[id])?journey:null;
 const linked=(translation==='KJV'?data.kjv:data.verses)[verse]||[],ids=[...new Set([...(route?.stops||[]),...linked])].filter(id=>data.places[id]).slice(0,12);
 const points=ids.map((id,index)=>({...data.places[id],letter:String.fromCharCode(65+index),linked:linked.includes(id)}));
 const path=route?route.stops.map(id=>ids.indexOf(id)).filter(i=>i>=0):[];
 return {points,path:path.length===route?.stops.length?path:[],journey:route};
}
export function schematicPoints(points,width=720,height=400){
 if(!points.length)return[];const latMid=points.reduce((sum,p)=>sum+p.lat,0)/points.length,cos=Math.max(.3,Math.cos(latMid*Math.PI/180));
 const xs=points.map(p=>p.lon*cos),ys=points.map(p=>p.lat),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
 const spanX=Math.max(maxX-minX,1.5*cos),spanY=Math.max(maxY-minY,1.5),scale=Math.min((width-100)/spanX,(height-90)/spanY),cx=(minX+maxX)/2,cy=(minY+maxY)/2;
 return points.map((p,i)=>({...p,x:width/2+(xs[i]-cx)*scale,y:height/2-(ys[i]-cy)*scale}));
}
// Move only the letter badges when nearby coordinates would overlap; retain the true
// projected coordinates for the route and connect displaced badges with fine leaders.
export function labelPositions(points,width=720,height=400){
 const placed=[],gap=42,edge=21;
 for(const point of points){
  const candidates=[{x:point.x,y:point.y}];
  for(let radius=42;radius<=210;radius+=42)for(let angle=0;angle<12;angle++){
   const radians=angle*Math.PI/6;candidates.push({x:Math.max(edge,Math.min(width-edge,point.x+radius*Math.cos(radians))),y:Math.max(edge,Math.min(height-edge,point.y+radius*Math.sin(radians)))});
  }
  const chosen=candidates.find(candidate=>placed.every(other=>Math.hypot(other.labelX-candidate.x,other.labelY-candidate.y)>=gap))||candidates.at(-1);
  placed.push({...point,labelX:chosen.x,labelY:chosen.y});
 }
 return placed;
}
export function googlePlaceUrl(point){const url=new URL('https://www.google.com/maps/search/');url.searchParams.set('api','1');url.searchParams.set('query',`${point.lat},${point.lon}`);return url.href}
export function googleJourneyUrl(points,path){if(path.length<2)return '';const url=new URL('https://www.google.com/maps/dir/'),at=i=>`${points[i].lat},${points[i].lon}`;url.searchParams.set('api','1');url.searchParams.set('origin',at(path[0]));url.searchParams.set('destination',at(path.at(-1)));if(path.length>2)url.searchParams.set('waypoints',path.slice(1,-1).map(at).join('|'));return url.href}
