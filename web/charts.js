function drawRisk(days=7) {
  const canvas=document.getElementById("riskChart");
  const rect=canvas.getBoundingClientRect();
  if(rect.width===0 || rect.height===0)return;
  const dpi=window.devicePixelRatio||1;
  canvas.width=rect.width*dpi;canvas.height=rect.height*dpi;
  const ctx=canvas.getContext("2d");ctx.scale(dpi,dpi);
  const w=rect.width,h=rect.height, left=35,right=w-8,top=9,bottom=h-24;
  const values=series[days],max=125;
  const x=i=>left+(right-left)*i/(values.length-1);
  const y=v=>bottom-v/max*(bottom-top);
  ctx.clearRect(0,0,w,h);ctx.font="10px Segoe UI";ctx.textBaseline="middle";
  for(let v=0;v<=125;v+=25){
    const yy=y(v);ctx.beginPath();ctx.strokeStyle="#26364b";ctx.setLineDash([4,5]);ctx.moveTo(left,yy);ctx.lineTo(right,yy);ctx.stroke();ctx.fillStyle="#8294ab";ctx.fillText(v===0?"0":v+"0",1,yy);
  }
  ctx.setLineDash([]);
  const points=values.map((v,i)=>[x(i),y(v)]);
  function path(pts){ctx.moveTo(...pts[0]);for(let i=1;i<pts.length;i++){const mid=(pts[i-1][0]+pts[i][0])/2;ctx.bezierCurveTo(mid,pts[i-1][1],mid,pts[i][1],...pts[i]);}}
  const grad=ctx.createLinearGradient(0,top,0,bottom);grad.addColorStop(0,"#44e1c044");grad.addColorStop(1,"#44e1c002");
  ctx.beginPath();path(points);ctx.lineTo(right,bottom);ctx.lineTo(left,bottom);ctx.closePath();ctx.fillStyle=grad;ctx.fill();
  ctx.beginPath();path(points);ctx.strokeStyle="#44e1c0";ctx.lineWidth=2.4;ctx.stroke();
  const risk=values.map((v,i)=>[x(i),y(Math.max(5,v*.23+(i%3===0?9:0)))]);
  ctx.beginPath();path(risk);ctx.strokeStyle="#fbb95f";ctx.lineWidth=1.8;ctx.stroke();
  const step=days===7?1:Math.ceil(values.length/7);
  for(let i=0;i<values.length;i+=step){let label=days===7?["Mon","Tue","Wed","Thu","Fri","Sat","Sun"][i]:"Day "+(i+1);ctx.fillStyle="#8395ad";ctx.textAlign=i===0?"left":i===values.length-1?"right":"center";ctx.fillText(label,x(i),h-8);}
  ctx.textAlign="left";
}
