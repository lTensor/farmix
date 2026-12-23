const guideKey='lavka-guide-v2'
const guide=el('guide')
const coach=el('coach')
let saved, step, target

const checkpoints=[]
const lessons=[
  ['#shopBalance','Добро пожаловать!', 'На балансе лавки 3 000 ₽. С него оплачиваются закупки и расширение, а деньги от продаж возвращаются на баланс. Попробуем это в учебной смене?', 'info'],
  ['#openProfile','Как назовём лавку?', 'Иконка и название открывают профиль. В профиле хранятся статистика, обучение и сброс. Открой профиль, нажми «Изменить название» и сохрани его. Оно появится на вывеске твоей лавки.', 'dialog'],
  ['#shelf button:first-child','Первая партия', 'Под витриной видны остатки товаров. Кнопка с яблоком откроет окно закупки. Попробуй заказать 6 штук за 120 ₽.', 'dialog'],
  ['#wish','Первый покупатель', 'В облачке видно, чего хочет покупатель. Если товар есть, нажатие продаст одну штуку. Если товара нет, гость уйдёт без покупки. Первый гость просит яблоко и заплатит 45 ₽.'],
  ['nav button:first-child','Что есть на складе?', 'На складе можно найти товар, узнать его цены и заказать партию. Фильтр «Все товары» помогает быстро увидеть, какие позиции закончились.'],
  ['#openAuto','Размер автопоставки', 'В окне «Настроить автозаказ» выбираешь, сколько штук закупать за раз. Открой его, оставь для яблок 6 штук и сохрани.', 'dialog'],
  ['#stockAuto0','Автозаказ яблок','Галочка в правой колонке включает автопоставки конкретного товара. Когда запас яблок снизится, лавка закажет партию указанного размера.'],
  ['#actions button','Как проходит день?', '«Завершить день» обслужит оставшихся гостей и откроет новую смену.'],
  ['nav button:nth-child(2)','Куда ушли деньги?', 'В «Операциях» собраны продажи, поставки и другие движения денег. Отфильтруй записи по типу, точке или периоду, чтобы увидеть выручку, расходы и результат по этим операциям.'],
  ['#stageTitle','От ларька до сети', 'Панель над лавкой показывает текущий этап. После обучения раскрой её, чтобы узнать, как открыть магазин и вторую точку.', 'info'],
  ['#openAchievements','Цели для лавки', 'В правом верхнем углу собраны достижения. У целей вроде 100 продаж есть шкала прогресса. Когда цель выполнена, игра покажет награду.', 'info'],
  ['#balanceCheck','Первая смена позади', 'Сверка в журнале показывает, сходится ли баланс с операциями. В профиле можно перевести заработок с баланса лавки в личные деньги.', 'info']
]
function startGuide(){
  if(training)return
  saved={s,b,tab,stagesOpen:el('stagePanel').open,message:el('message').textContent,y:scrollY}
  training=true
  el('stagePanel').open=false
  s=initial()
  s.name=saved.s.name
  b=0
  step=0
  page(0)
  el('message').textContent='Учебная партия · действия не сохраняются'
  guide.hidden=false
  document.documentElement.classList.add('training')
  showLesson()
}
function nextLesson(){
  clearLesson()
  step++
  showLesson()
}
function previousLesson(){
  if(!training||step===0)return
  clearLesson()
  const previous=checkpoints[--step]
  s={...previous.state,name:saved.s.name}
  page(previous.tab)
  el('message').textContent=previous.message
  showLesson()
}
function showLesson(){
  checkpoints[step]={
    state:structuredClone(s),tab,message:el('message').textContent
  }
  const [selector,title,hint,mode]=lessons[step]
  target=document.querySelector(selector)
  const last=step===lessons.length-1
  el('step').textContent='ОБУЧЕНИЕ   '+(step+1)+' / '+lessons.length
  el('progress').innerHTML=lessons.map((_,i)=>i<=step?'<i class="lit"></i>':'<i></i>').join('')
  el('leave').hidden=last
  el('begin').hidden=mode!=='info'||last
  el('begin').textContent=step===0?'Попробовать':'Дальше'
  el('back').hidden=step===0
  el('done').hidden=!last
  el('lesson').textContent=title
  el('hint').textContent=typeof hint==='function'?hint():hint
  const area=target.closest('label')||target
  document.querySelectorAll('header button,main button,main input,main select,main summary').forEach(node=>{
    node.inert=node!==target
  })
  area.classList.add('focus-area')

  positionGuide()
  const control=last?el('done'):mode==='info'?el('begin'):target
  control.setAttribute('aria-describedby','lesson hint')
  control.focus({preventScroll:true})
}
function positionGuide(){
  if(!training)return
  const area=document.querySelector('.focus-area')
  area.scrollIntoView({block:'center',inline:'nearest'})
  let rect=area.getBoundingClientRect()
  const gap=58
  // Near the end of the page, scrolling may not free enough space below.
  const spaceBelow=document.documentElement.scrollHeight-scrollY-rect.bottom
  const above=rect.top+scrollY>=coach.offsetHeight+gap+16 &&
    (rect.top>=innerHeight-rect.bottom||spaceBelow<coach.offsetHeight+gap+16)
  const room=above?rect.top:innerHeight-rect.bottom
  const missing=coach.offsetHeight+gap+16-room
  if(missing>0){
    window.scrollBy(0,above?-missing:missing)
    rect=area.getBoundingClientRect()
  }
  coach.style.top=(above?rect.top-gap-coach.offsetHeight:rect.bottom+gap)+'px'
  const center=rect.left+rect.width/2
  const left=Math.max(10,Math.min(center-coach.offsetWidth/2,innerWidth-coach.offsetWidth-10))
  coach.style.left=left+'px'
  coach.classList.toggle('above',above)
  coach.style.setProperty('--tip',(center-left)+'px')
  Object.assign(el('spot').style,{
    left:rect.left-5+'px',top:rect.top-5+'px',
    width:rect.width+10+'px',height:rect.height+12+'px'
  })
}
function clearLesson(){
  document.querySelector('.focus-area')?.classList.remove('focus-area')
  document.querySelector('[aria-describedby="lesson hint"]')?.removeAttribute('aria-describedby')
  target=null
}
document.addEventListener('click',event=>{
  if(!training||lessons[step][3]||!target?.contains(event.target))return
  const clicked=target
  // Wait for checkbox activation and form submission before finding the next control.
  setTimeout(()=>{
    if(clicked!==target)return
    nextLesson()
  },0)
})
window.addEventListener('resize',positionGuide)
document.addEventListener('keydown',event=>{
  if(training&&event.key==='Escape'&&!document.querySelector('dialog[open]'))finishGuide()
})
function finishGuide(){
  clearLesson()
  guide.hidden=true
  document.documentElement.classList.remove('training')
  document.querySelectorAll('header button,main button,main input,main select,main summary').forEach(node=>node.inert=false)
  training=false
  s=saved.s
  b=saved.b
  page(saved.tab)
  el('stagePanel').open=saved.stagesOpen
  el('message').textContent=saved.message
  scrollTo(0,saved.y)
  checkpoints.length=0
  saved=null
  try{localStorage.setItem(guideKey,'done')}catch{}
}
const stageGuideKey='lavka-stage-guide-v1'
let stageGuideSeen=false
try{stageGuideSeen=localStorage.getItem(stageGuideKey)==='seen'}catch{}
let stageLesson=0
const stageLessons=[
  ['Ларёк · старт', 'Начинаешь с 3 000 ₽, четырёх товаров и 16 гостей в день. Закупай небольшие партии и оставляй деньги на пополнение склада.'],
  ['Магазин · '+rub(costs[0]), 'Когда в кассе хватит денег, кнопка расширения станет доступна. Магазин открывает сыр и кофе, а гостей становится 36 в день. Стоимость расширения спишется из кассы.'],
  ['Сеть · '+rub(costs[1]), 'Открой вторую точку на Морской. У каждой лавки будет свой склад, очередь и автозаказ. Касса одна на обе точки, поэтому оставляй запас денег для обеих.']
]
function openTraining(){
  if(stageGuideSeen){
    el('trainingMenu').showModal()
  }else{
    el('playerProfile').close()
    startGuide()
  }
}
function openStageGuide(){
  if(!stageGuideSeen||el('stageGuide').open)return
  showStageLesson(0)
  el('stageGuide').showModal()
}
function showStageLesson(index){
  stageLesson=index
  const [title,hint]=stageLessons[index]
  el('stageLessonStep').textContent='Этап '+(index+1)+' из '+stageLessons.length
  el('stageLessonTitle').textContent=title
  el('stageLessonHint').textContent=hint
  el('stageLessonBack').disabled=index===0
  el('stageLessonNext').textContent=index===stageLessons.length-1?'Готово':'Дальше'
  el('stageLessonProgress').innerHTML=stageLessons.map((_,i)=>`<i class="${i<=index?'lit':''}"></i>`).join('')
}
function advanceStageLesson(){
  if(stageLesson===stageLessons.length-1)el('stageGuide').close()
  else showStageLesson(stageLesson+1)
}
el('stagePanel').addEventListener('toggle',()=>{
  if(!el('stagePanel').open||training||stageGuideSeen)return
  stageGuideSeen=true
  try{localStorage.setItem(stageGuideKey,'seen')}catch{}
  openStageGuide()
})
let guideSeen=false
try{guideSeen=localStorage.getItem(guideKey)==='done'}catch{}
if(!guideSeen)startGuide()
