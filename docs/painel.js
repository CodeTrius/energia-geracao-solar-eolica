const el = id => document.getElementById(id);
const names = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
const num = n => !Number.isFinite(n) ? "—" : n.toLocaleString("pt-BR",{maximumFractionDigits:1});
function chart(rows, ceiling){
  const canvas=el("grafico"), w=canvas.clientWidth, h=canvas.clientHeight, ratio=devicePixelRatio||1;
  canvas.width=w*ratio; canvas.height=h*ratio;
  const ctx=canvas.getContext("2d");ctx.scale(ratio,ratio);ctx.font="12px system-ui";
  const x=i=>62+(w-79)*i/23, y=v=>h-32-(h-50)*v/ceiling;
  ctx.textAlign="right";
  for(let i=0;i<=4;i++){
    const v=ceiling*i/4;ctx.fillStyle="#485a5b";ctx.fillText(num(v),54,y(v)+4);
    ctx.strokeStyle="#d8dfd9";ctx.beginPath();ctx.moveTo(x(0),y(v));ctx.lineTo(x(23),y(v));ctx.stroke();
  }
  ctx.textAlign="center";
  for(const hour of [0,4,8,12,16,20,23])ctx.fillText(hour+"h",x(hour),h-8);
  for(const [key,color,dash] of [["solar","#ae701a",[]],["vento","#21626c",[7,3]]]){
    ctx.strokeStyle=color;ctx.lineWidth=3;ctx.setLineDash(dash);ctx.beginPath();
    let active=false;
    rows.forEach((row,i)=>{if(!Number.isFinite(row[key])){active=false;return;}if(!active){ctx.moveTo(x(i),y(row[key]));active=true;}else ctx.lineTo(x(i),y(row[key]));});ctx.stroke();
  }
}
function addRow(body, values){
  const tr=body.insertRow();for(const v of values)tr.insertCell().textContent=v;return tr;
}
async function start(){
  const r=await fetch("dados.json");if(!r.ok)throw Error("dados");const data=await r.json();
  const keys=Object.keys(data).sort();
  const ceiling=Math.max(4000,Math.ceil(Math.max(0,...keys.flatMap(k=>data[k].curva.flatMap(r=>[r.vento,r.solar])).filter(Number.isFinite))/4000)*4000);
  const select=el("mes");
  for(const k of keys)select.add(new Option(names[Number(k)-1],k));
  function draw(){
    const key=select.value, rows=data[key].curva;chart(rows,ceiling);
    el("horas").replaceChildren();for(const row of rows)addRow(el("horas"),[row.hora+"h",num(row.solar),num(row.vento)]);
    el("leitura").textContent="Das 16h às 20h, a média eólica passou de "+num(rows[16].vento)+" para "+num(rows[20].vento)+" MW. A solar passou de "+num(rows[16].solar)+" para "+num(rows[20].solar)+" MW. Cobertura do mês: "+data[key].horas_validas+" de "+data[key].horas_previstas+" horas com as duas fontes.";
    el("meses").replaceChildren();
    for(const k of keys){
      const days=data[k].dias;
      const tr=addRow(el("meses"),[names[Number(k)-1],days.length,days.filter(d=>d.subiu).length,days.filter(d=>d.caiu).length,days.filter(d=>d.subiu&&d.caiu).length]);
      if(k===key)tr.className="selecionado";
    }
  }
  select.onchange=draw; new ResizeObserver(()=>chart(data[select.value].curva,ceiling)).observe(el("grafico"));draw();
}
start().catch(()=>{el("erro").textContent="Falha ao carregar os dados. Atualize a página.";});
