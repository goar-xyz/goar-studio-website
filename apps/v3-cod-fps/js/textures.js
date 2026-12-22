window.GameTextures=(function(){
  'use strict';
  function make(w,h,fn){
    var c=document.createElement('canvas');c.width=w;c.height=h;
    var g=c.getContext('2d');fn(g,c,w,h);
    var t=new THREE.CanvasTexture(c);
    t.wrapS=THREE.RepeatWrapping;t.wrapT=THREE.RepeatWrapping;
    t.needsUpdate=true;return t;
  }
  var tex={};
  tex.sand=make(512,512,function(g,c,w,h){
    g.fillStyle='#e3d4b2';g.fillRect(0,0,w,h);
    for(var i=0;i<2000;i++){
      g.fillStyle='rgba(0,0,0,'+(0.02+Math.random()*0.05)+')';
      g.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*2,1);
    }
    g.fillStyle='rgba(255,255,255,0.10)';
    for(var i=0;i<500;i++){g.fillRect(Math.random()*w,Math.random()*h,1,1);}
  });
  tex.concrete=make(512,512,function(g,c,w,h){
    var grad=g.createLinearGradient(0,0,0,h);
    grad.addColorStop(0,'#b9b9b9');grad.addColorStop(1,'#8f8f8f');
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    for(var i=0;i<700;i++){
      g.fillStyle='rgba(0,0,0,'+(0.03+Math.random()*0.07)+')';
      g.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*3,1+Math.random()*3);
    }
    g.strokeStyle='rgba(0,0,0,0.12)';g.lineWidth=2;
    for(var i=0;i<12;i++){
      g.beginPath();g.moveTo(0,Math.random()*h);g.lineTo(w,Math.random()*h);g.stroke();
    }
  });
  tex.sandbag=make(512,512,function(g,c,w,h){
    g.fillStyle='#8c7d66';g.fillRect(0,0,w,h);
    for(var i=0;i<44;i++){
      var x=Math.random()*w,y=Math.random()*h;
      g.fillStyle='rgba(0,0,0,0.20)';
      g.beginPath();g.ellipse(x,y,16+Math.random()*12,10+Math.random()*7,0,0,Math.PI*2);g.fill();
      g.strokeStyle='rgba(0,0,0,0.35)';g.lineWidth=1.5;g.stroke();
    }
    g.fillStyle='rgba(255,255,255,0.10)';
    for(var i=0;i<70;i++){g.fillRect(Math.random()*w,Math.random()*h,2,1);}
  });
  tex.wood=make(512,512,function(g,c,w,h){
    g.fillStyle='#8b5a2b';g.fillRect(0,0,w,h);
    g.strokeStyle='#5e3a1a';g.lineWidth=3;
    for(var i=0;i<18;i++){
      g.beginPath();g.moveTo(0,Math.random()*h);g.lineTo(w,Math.random()*h);g.stroke();
    }
    g.fillStyle='rgba(0,0,0,0.15)';
    for(var i=0;i<120;i++){g.fillRect(Math.random()*w,Math.random()*h,1,2);}
  });
  tex.metal=make(512,512,function(g,c,w,h){
    var grad=g.createLinearGradient(0,0,0,h);
    grad.addColorStop(0,'#6e7470');grad.addColorStop(1,'#424844');
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    g.strokeStyle='rgba(255,255,255,0.10)';g.lineWidth=2;
    for(var i=0;i<w;i+=22){g.beginPath();g.moveTo(i,0);g.lineTo(i,h);g.stroke();}
    g.strokeStyle='rgba(0,0,0,0.25)';
    for(var i=0;i<300;i++){
      g.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*2,1);
    }
  });
  tex.sky=make(512,512,function(g,c,w,h){
    var grad=g.createLinearGradient(0,0,0,h);
    grad.addColorStop(0,'#7aa7c7');grad.addColorStop(0.45,'#c9dde8');grad.addColorStop(1,'#f4e8c2');
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    g.fillStyle='rgba(255,255,255,0.35)';
    g.beginPath();g.arc(w*0.75,h*0.22,26,0,Math.PI*2);g.fill();
  });
  return tex;
})();
