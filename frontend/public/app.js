const $ = s => document.querySelector(s);
const form = $('form'), fields = $('#fields'), alertBox = $('[role=alert]');
const shapes = {
  rectangle: ['Прямоугольник','Длина','Ширина'],
  square: ['Квадрат','Сторона'],
  circle: ['Круг','Радиус']
};
const kind = () => form.elements.shape.value;
const fmt = x => x.toLocaleString('ru-RU',{maximumFractionDigits:5});
const buttons = $('.btn-success');
const submitLabel = buttons.innerHTML;
let busy = false;

function read(input) {
  const s = input.value.trim().replace(',','.');
  if (/^\d+(\.\d+)?$/.test(s) && +s >= .01 && +s <= 10000) return +s;
}
function draw() {
  const [a,b] = [...document.querySelectorAll('.form-control')].map(read);
  const circle = kind()==='circle', rect = kind()==='rectangle';
  const ratio = rect ? a && b ? Math.min(5,Math.max(.25,a/b)) : 1.8 : 1;
  const w=Math.min(270,148*ratio), h=w/ratio;
  const x=220-w/2, y=132-h/2;
  const label = (v,key) => v ? fmt(v)+' см' : key;
  const svg=$('#drawing');
  svg.setAttribute('aria-label',shapes[kind()][0]+' · схематический чертёж');
  svg.innerHTML = '<g stroke="#c6ff8c" stroke-width="2.5" fill="#80dfaa35">'+
    (circle ? '<circle cx="220" cy="132" r="80"/><path d="M220 132h80"/><circle cx="220" cy="132" r="3" fill="white"/>' :
    `<rect x="${x}" y="${y}" width="${w}" height="${h}"/><path d="M${x} ${y-12}v-10m0 5h${w}m0 -5v10" stroke-width="1.5"/>`)+
    '</g>'+ (circle ? `<text x="260" y="115">${label(a,'r')}</text>` :
    `<text x="220" y="${y-26}">${label(a,'a')}</text>`+
    (rect ? `<text transform="translate(${x-16} 132) rotate(-90)">${label(b,'b')}</text>` : ''));
}
function resetResult(){
  alertBox.textContent='';
  $('#area').textContent=$('#length').textContent='—';
  buttons.innerHTML=submitLabel;
  draw();
}
function selectShape(){
  $('#inputs').innerHTML=shapes[kind()].slice(1).map((name,i)=>`
    <div><label class="form-label" for="v${i}">${name}</label>
    <div class="input-group"><input class="form-control" id="v${i}" required inputmode="decimal"
    aria-describedby="error${i}" maxlength="14" placeholder="0"><span class="input-group-text">см</span></div>
    <div class="invalid-feedback d-block" id="error${i}"></div></div>`).join('');
  $('#per').firstChild.nodeValue=kind()==='circle'?'Длина окружности':'Периметр';
  resetResult();
}
$('.shapes').onchange=selectShape;
$('#inputs').oninput=e=>{
  e.target.removeAttribute('aria-invalid');
  $('#'+e.target.getAttribute('aria-describedby')).textContent='';
  resetResult();
};
$('#clear').onclick=()=>{
  $('#rows').replaceChildren();
  $('#empty').hidden=false;
  $('#clear').hidden=true;
  buttons.focus();
};
form.onsubmit=async e=>{
  e.preventDefault();
  if (busy) return;
  resetResult();
  const inputs=[...document.querySelectorAll('.form-control')];
  const values=inputs.map(read);
  inputs.forEach((el,i)=>{
    if(!values[i]){
      el.setAttribute('aria-invalid','true');
      $('#error'+i).textContent=el.value.trim()?'Введите число от 0,01 до 10 000.':'Заполните поле.';
    }
  });
  const invalid=$('[aria-invalid=true]');
  if(invalid) return invalid.focus();
  busy=true;
  fields.disabled=true;
  buttons.innerHTML='<span class="spinner-border spinner-border-sm me-2"></span>Вычисляем…';
  const shape=kind();
  try{
    const response=await fetch('/api/calculate',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({shape,values}),signal:AbortSignal.timeout(10000)});
    if(!response.ok) throw Error();
    const data=response.status===204?null:await response.json();
    if(data===null){
      alertBox.textContent='Нет данных для расчёта. Попробуйте ещё раз.';
      return;
    }
    if(![data.area,data.perimeter].every(x=>Number.isFinite(x)&&x>0)) throw Error();
    $('#area').textContent=fmt(data.area)+' см²';
    $('#length').textContent=fmt(data.perimeter)+' см';
    const row=document.createElement('li');
    row.className='list-group-item';
    for(const text of [shapes[shape][0]+' · '+(shape==='circle'?'r = ':'')+values.map(fmt).join(' × ')+' см',
      'S = '+$('#area').textContent,(shape==='circle'?'C':'P')+' = '+$('#length').textContent]){
      const cell=document.createElement(row.childElementCount?'span':'b');
      cell.textContent=text;
      row.append(cell);
    }
    $('#rows').prepend(row);
    $('#empty').hidden=true;
    $('#clear').hidden=false;
  }catch{
    alertBox.textContent='Не удалось получить результат. Проверьте соединение и повторите расчёт.';
  }finally{
    busy=false;
    fields.disabled=false;
    buttons.innerHTML=alertBox.textContent?'Повторить':submitLabel;
    buttons.focus({preventScroll:true});
  }
};
selectShape();
