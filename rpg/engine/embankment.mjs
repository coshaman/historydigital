// Original decorative pixel scenery. The collision / door grid remains the authored game map.
const streets = ['nevsky','morskaya-intersection','market-quay'];
export function paintStreet(c,map) {
  if(map.mapId==='raskolnikov-tavern')return tavern(c);
  if (!streets.includes(map.mapId)||map.width!==30||map.height!==20) return;
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
  let seed=876;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const quay=['market-quay','canal-road'].includes(map.mapId);
  const deep='#223545', light='#fae1b5', iron='#253641', roof='#44606a';
  const pavement=['#877e76','#928981','#a89b8e','#968f89','#a49b90','#857f7d'];
  rect(0,0,480,320,'#665f5e');
  for(let y=110;y<304;y+=4)for(let x=-(y%8);x<480;x+=8){
    rect(x,y,7,3,pavement[Math.floor(random()*6)]);
    rect(x+1,y,5,1,'#ffe9bf37');
    rect(x+2,y+2,5,1,'#33344326');
  }
  for(const y of [128,272]){
    for(let x=0;x<480;x+=16){
      rect(x,y,15,16,'#baab99');rect(x,y,15,1,'#e5d2b3');rect(x+1,y+3,14,12,'#b4a698');
    }
    rect(0,y+16,480,2,'#625957');rect(0,y+18,480,4,'#13243730');
  }
  for(let y of [164,177]){rect(0,y,480,2,'#312b3233');rect(0,y+2,480,1,'#ffdca930');}
  for(let i=0;i<46;i++){
    let x=Math.floor(random()*480),y=150+Math.floor(random()*114);
    rect(x,y,12,2,'#42546535');rect(x+4,y,6,1,'#e6e4c570');
  }
  rect(0,0,480,114,'#a5bec4');
  for(let i=0;i<34;i++){
    let x=Math.floor(random()*480),y=9+Math.floor(random()*18);
    rect(x,y,15,50,'#798e96');rect(x+4,y-7,5,9,'#798e96');
  }
  for(const x of [83,326,378]){
    rect(x-2,3,5,28,'#5f7782');rect(x,0,1,9,light);
    for(let i=0;i<8;i++)rect(x-i,8+i*2,1+i*2,2,'#c69955');
    rect(x-11,23,23,2,'#425f65');
  }
  const blocks=quay?[[0,160],[160,128],[288,192]]:[[0,144],[144,80],[224,96],[320,80],[400,80]];
  const colors=['#a7b9a9','#ce906d','#c6ab72','#8cabb3','#c99480'];
  for(const [j,[x,w]] of blocks.entries()){
    const top=32+(j%2)*9+(quay?11:0),wall=colors[(j+streets.indexOf(map.mapId))%5];
    rect(x,top,w,128-top,wall);
    for(let i=0;i<10;i++)rect(x+i,top-i,w-2*i,1,i%2?roof:'#506a72');
    for(let i=14;i<w-2;i+=29){rect(x+i,top-16,5,12,'#805d51');rect(x+i-1,top-16,7,2,deep);}
    for(const y of [top,91,120]){
      rect(x,y,w,4,light);rect(x,y+4,w,3,'#3a36364f');rect(x,y+1,w,1,'#fff0cf');
    }
    for(let dx=1;dx<w;dx+=16){
      rect(x+dx,top+4,2,86-top,light);
      rect(x+dx+2,top+4,1,86-top,'#0002');
      for(const y of [top+11,70,100]){
        const a=x+dx+5;
        rect(a-1,y-1,10,17,light);rect(a,y,8,15,deep);
        rect(a+1,y+2,6,12,random()>.73?'#f8bd69':'#415660');
        rect(a+1,y+2,6,3,'#fff4bd50');rect(a+4,y+1,1,14,'#262e39');rect(a,y+6,8,1,'#182b33');
        rect(a-2,y+15,12,2,light);rect(a-1,y+17,11,1,'#4c384b77');
      }
      if(dx%32===17){
        rect(x+dx+2,80,14,1,iron);rect(x+dx+2,86,14,1,iron);
        for(let i=2;i<=15;i+=2)rect(x+dx+i,81,1,5,iron);
      }
    }
    rect(x,top+6,3,120-top,'#fff2c6');rect(x+w-3,top+6,3,120-top,light);
  }
  const doors=map.layers.find(l=>l.name==='Interactions').objects.filter(o=>o.type==='map-exit'&&o.y===128);
  for(const door of doors){
    const x=door.x+8;
    rect(x-11,99,22,31,light);rect(x-8,101,16,29,deep);rect(x-6,104,12,26,'#683e2a');
    rect(x,104,1,26,deep);rect(x+2,117,2,2,'#ffe4a3');
    rect(x-11,129,22,3,'#6f6561');rect(x-13,132,26,2,'#e4cfac');
    const label=door.name.includes('인쇄')?'ПЕЧАТЬ':door.name.includes('관청')?'КОНТОРА':door.name.includes('경찰')?'ПОЛИЦІЯ':'ДВОРЪ';
    rect(x-14,91,28,9,iron);c.fillStyle=light;c.font='bold 5px Georgia';c.textAlign='center';c.fillText(label,x,97,26);
  }
  for(let x of [26,145,299,438]){
    rect(x-3,146,8,2,deep);rect(x,119,2,27,iron);rect(x-2,111,6,11,iron);rect(x-1,112,4,8,'#ffe59c');
    rect(x-3,110,8,2,deep);rect(x,107,2,3,deep);
    const glow=c.createRadialGradient(x,116,1,x,116,17);glow.addColorStop(0,'#ffd68b99');glow.addColorStop(1,'#ffd68b00');rect(x-17,99,34,34,glow);
  }
  rect(0,135,480,16,'#18264224');
  rect(0,304,480,16,'#315568');
  for(let x=0;x<480;x+=12){rect(x,297,2,11,iron);rect(x,296,3,2,light);rect(x+2,310,8,1,'#7da2a3')}
  rect(0,300,480,1,iron);rect(0,306,480,2,iron);
}
function tavern(c){
  const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  box(0,0,384,288,'#261b20');
  for(let y=88;y<278;y+=7)for(let x=-(y%4)*13;x<384;x+=63){
    box(x,y,62,6,(x+y)%3?'#654436':'#76503b');
    box(x+2,y,58,1,'#cf835c55');box(x+4,y+3,25,1,'#43282261');
    box(x+1,y+2,1,1,'#2b1c1b');
  }
  box(0,0,384,88,'#584133');
  for(let x=0;x<384;x+=6){box(x,0,1,88,'#362627');box(x+1,0,1,88,'#88604b');}
  for(const x of [34,308]){
    box(x,13,42,54,'#291f24');box(x+2,15,38,49,'#a16b49');
    for(let i=0;i<3;i++)for(let j=0;j<3;j++){
      box(x+4+i*12,17+j*16,10,14,'#6c8283');box(x+4+i*12,17+j*16,10,5,'#3d5362');
    }
    box(x-3,65,49,4,'#321f1a');
    box(x+2,16,5,51,'#7f3730');box(x+34,15,5,51,'#7f3730');
  }
  for(const y of [27,51]){
    box(104,y,172,4,'#251b19');box(104,y,172,1,'#996139');
    for(let x=108;x<269;x+=9){
      const color=['#273a2e','#824324','#345048','#3c2826'][Math.floor(x/9)%4];
      box(x,y-9,6,9,color);box(x+2,y-14,2,6,color);box(x+1,y-7,4,4,'#d6b574');
    }
  }
  for(const [x,y,w,h] of [[88,66,206,31],[54,144,46,20],[247,194,66,24],[102,233,48,20]]){
    box(x+3,y+9,w,h+8,'#17182080');
    box(x+3,y+10,4,h+4,'#271f1f');box(x+w-8,y+10,4,h+4,'#271f1f');
    box(x,y,w,h+5,'#3c231d');box(x,y,w,h,'#ae7246');
    for(let i=1;i<h;i+=5)box(x,y+i,w,1,'#8e5336');
    for(let a=x+9;a<x+w;a+=23){box(a,y+6,6,7,'#ddd1a9');box(a+1,y+8,5,5,'#bb8239');box(a+5,y+7,3,4,'#efe2b7');}
    box(x+19,y+3,4,9,'#213730');box(x+20,y-2,2,6,'#213730');
  }
  for(const x of [23,94,290,360]){
    box(x,0,1,46,'#281d1c');box(x-4,45,9,14,'#332626');box(x-3,47,7,9,'#ffd18b');
    const glow=c.createRadialGradient(x,51,2,x,51,78);
    glow.addColorStop(0,'#ffcc6fb5');glow.addColorStop(1,'#ff8f2700');box(x-78,0,156,129,glow);
  }
  for(const x of [0,370])box(x,0,14,288,'#2f2122');
}
export function waymark(ctx,x,y,text,color='#ffe1a0'){
  ctx.save();ctx.font='bold 13px sans-serif';ctx.textAlign='center';
  const width=ctx.measureText(text).width+18;
  ctx.fillStyle='#0c1d29e8';ctx.fillRect(x-width/2,y-18,width,24);
  ctx.fillStyle=color;ctx.fillText(text,x,y-1);ctx.restore();
}

export function drawStreetSign(ctx,x,y,scale,object){
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
  const box=(a,b,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(a,b,w,h)};
  if(object.type==='map-exit'){
    box(5,13,8,2,'#1e182655');box(7,-9,2,23,'#4f3926');box(8,-8,1,22,'#986e43');
    box(6,-10,4,3,'#f9d599');
    const left=object.x<160;
    box(0,-6,16,8,'#112f39');box(0,-6,16,1,'#f2cd92');box(0,1,16,1,'#d6b47d');
    box(3,-3,10,2,'#ffe7b8');
    for(let i=0;i<3;i++)box(left?3+i:11-i,-3-i,2,2+i*2,'#ffe7b8');
  }else{
    box(-3,10,23,5,'#392b2877');box(0,-3,16,16,'#694130');
    box(-1,5,18,7,'#936041');box(1,7,14,4,'#664331');
    box(1,-5,14,9,'#39272a');box(2,-3,6,7,'#f4dbab');box(9,-2,5,6,'#e3c595');
    for(let i=0;i<3;i++)box(3,-2+2*i,4,1,'#917755');
    for(let i=0;i<5;i++){
      const color=i%2?'#ebcd94':'#a54d39';box(-2+i*4,-10,4,5,color);box(-2+i*4,-5,4,2,i%2?'#caa873':'#753323');
    }
  }
  ctx.restore();
}
