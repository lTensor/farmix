const el=id=>document.getElementById(id)
const key='lavka-v1'
let s=initial(), b=0, tab=0, offset=0
try { s=JSON.parse(localStorage.getItem(key))||s }
catch { el('message').textContent='Сохранение недоступно' }
restoreQueues(s)
const rub=n=>n.toLocaleString('ru')+' ₽'
const sprite=name=>`<img class="sprite" src="assets/icons/${name}.png" alt="">`
const signedRub=n=>(n>0?'+':'')+rub(n)
const options=list=>list.map(x=>`<option>${x}</option>`).join('')
const table=(heads,rows)=>`<div class="scroll"><table><thead><tr>${heads.map(x=>'<th>'+x+'</th>').join('')}</tr></thead><tbody>${rows||'<tr><td colspan="9">Записей пока нет</td></tr>'}</tbody></table></div>`
const row=cells=>'<tr>'+cells.map(c=>'<td>'+c+'</td>').join('')+'</tr>'
function numberField(id, label, value, min, max){
  return `<span class="number-field">
    <input id="${id}" type="number" aria-label="${label}" value="${value}" min="${min}" ${max?`max="${max}"`:''} required>
    <span class="number-arrows">
      <button type="button" class="step-up" aria-label="Увеличить: ${label}"></button>
      <button type="button" class="step-down" aria-label="Уменьшить: ${label}"></button>
    </span>
  </span>`
}
document.addEventListener('click',event=>{
  const arrow=event.target.closest('.number-arrows button')
  if(!arrow)return
  const input=arrow.closest('.number-field').querySelector('input')
  if(arrow.classList.contains('step-up'))input.stepUp()
  else input.stepDown()
  input.dispatchEvent(new Event('input',{bubbles:true}))
})
el('supplyNumber').innerHTML=numberField('units','Партия, шт.',6,1,999)
const maxSimulationDays=28
el('simulationNumber').innerHTML=numberField('simulationDays','Количество дней',7,1,maxSimulationDays)
document.addEventListener('invalid',event=>{
  const input=event.target
  if(!input.matches('#purchase input, #autoRule input, #simulationDays'))return
  event.preventDefault()
  if(input!==input.form.querySelector('input:invalid'))return
  const hint=input.id==='simulationDays'
    ? `Укажи целое число в диапазоне ${input.min}–${input.max}.`
    : `Укажи целое число от ${input.min} до ${input.max}.`
  const output={purchase:'bill',autoRule:'ruleError',simulationForm:'simulationError'}
  el(output[input.form.id]).textContent=hint
  input.focus()
},true)

let training=false
function saveGame(message){
  if(!training){
    try{localStorage.setItem(key,JSON.stringify(s))}
    catch{message+=' · Не удалось сохранить игру. Проверь место в браузере.'}
  }
  el('message').textContent=message
}
function update(message){
  saveGame(message)
  render()
  if(!training)announceAchievements()
}
function restart(){
  try{localStorage.removeItem(key)}
  catch{
    el('resetError').textContent='Не удалось удалить сохранение. Проверь доступ к хранилищу браузера.'
    return
  }
  el('resetError').textContent=''
  el('resetGame').close()
  el('playerProfile').close()
  el('stagePanel').open=false
  s=initial()
  earnedIds.clear()
  b=0
  page(0)
  el('message').textContent='Прогресс сброшен. Закажи первую партию товаров.'
}
function shopName(state=s){
  return state.name||'Своя лавка'
}
function renderShopName(){
  const name=shopName()
  for(const id of ['brandName','shopSign','profileTitle'])el(id).textContent=name
  el('shopSign').title=name+' · профиль игрока'
}
const earnedIds=new Set(achievementProgress(s).filter(item=>item.earned).map(item=>item.id))
function openProfile(){
  renderShopName()
  const stats=tradingStats(s)
  const recordDay=stats.bestDay.day===null?'Пока нет записей':'День '+stats.bestDay.day
  const lines=[
    ['Рекорд продаж за день',stats.bestDay.value,recordDay],
    ['Продаж за всё время',stats.sales],
    ['Автопоставок',stats.deliveries]
  ]
  renderWallet()
  el('withdrawResult').textContent=''
  el('profileStats').innerHTML=lines.map(([label,value,note])=>
    `<div><dt>${label}</dt><dd>${value}</dd>${note?`<dd class="record-day">${note}</dd>`:''}</div>`).join('')
  el('progressProfile').hidden=training
  el('playerProfile').querySelector('.profile-actions').hidden=training
  el('playerProfile').showModal()
  if(training)el('editName').focus()
}
function openRename(){
  el('shopName').value=s.name||''
  el('nameError').textContent=''
  el('renameDialog').showModal()
}
function openAchievementList(){
  const entries=achievementProgress(s)
  const unlocked=entries.filter(item=>item.earned).length
  el('achievementCount').textContent='Получено '+unlocked+' из '+entries.length
  el('achievements').innerHTML=entries.map(item=>{
    const value=Math.min(item.value,item.goal)
    const count=item.money?rub(value)+' из '+rub(item.goal):value+' из '+item.goal
    return `<li class="achievement ${item.earned?'earned':''}">
      <div class="achievement-heading">${sprite(item.icon)}<strong>${item.title}</strong></div>
      <p>${item.hint}</p>
      ${item.goal>1?`<progress value="${value}" max="${item.goal}" aria-label="${item.title}"></progress><span class="achievement-status">${count}</span>`:''}
      ${item.earned?'<span class="achievement-status">Получено</span>':''}
    </li>`
  }).join('')
  el('achievementDialog').showModal()
}
function announceAchievements(){
  const unlocked=achievementProgress(s).filter(item=>item.earned&&!earnedIds.has(item.id))
  if(!unlocked.length)return
  for(const item of unlocked)earnedIds.add(item.id)
  el('celebrationLabel').textContent=unlocked.length===1?'Новое достижение':'Новые достижения'
  el('celebrationTitle').textContent=unlocked.length===1?unlocked[0].title:'Лавка растёт!'
  el('celebrationList').innerHTML=unlocked.map(item=>
    `<li>${sprite(item.icon)}<span>${unlocked.length===1?item.hint:item.title}</span></li>`).join('')
  el('confetti').innerHTML=Array.from({length:36},(_,i)=>
    `<i style="--x:${(i*31)%100}%;--delay:${i%7*75}ms"></i>`).join('')
  el('celebration').showModal()
}
function renameShop(event){
  event.preventDefault()
  const name=el('shopName').value.trim().replace(/\s+/g,' ')
  if(!name||name.length>24){
    el('nameError').textContent='Укажи название длиной от 1 до 24 символов.'
    el('shopName').focus()
    return
  }
  const realGame=training?saved.s:s
  try{localStorage.setItem(key,JSON.stringify({...realGame,name}))}
  catch{
    el('nameError').textContent='Не удалось сохранить название. Проверь доступ к хранилищу браузера.'
    return
  }
  realGame.name=name
  s.name=name
  renderShopName()
  el('renameDialog').close()
  if(training){
    el('playerProfile').close()
    nextLesson()
  }else el('message').textContent='Новое название лавки сохранено.'
}
function order(i){
  const n=el('qty'+i).valueAsNumber
  update(buy(s,b,i,n)||`${goods[i][0]} · принято ${n} шт. за ${rub(n*goods[i][1])}`)
}
function supply(i){
  const [name,cost,,icon]=goods[i]
  el('supplyTitle').innerHTML=sprite(icon)+' '+name+' · '+rub(cost)+' за шт.'
  const input=el('units')
  input.value=6
  input.oninput=()=>{
    const price=input.valueAsNumber*cost
    el('bill').textContent=input.validity.valid?'Итого '+rub(price)+(price>s.cash?' · не хватает '+rub(price-s.cash):''):'От 1 до 999 шт.'
  }
  input.oninput()
  el('purchase').onsubmit=event=>{
    event.preventDefault()
    const n=input.valueAsNumber
    const error=buy(s,b,i,n)
    if(training&&error){
      el('bill').textContent=error
      return
    }
    el('supply').close()
    update(error||name+' · принято '+n+' шт. за '+rub(n*cost))
    if(training)nextLesson()
  }
  el('supply').showModal()
}
let lastCustomer
function counter(){
  const p=s.shops[b]
  const ticket=p.customer
  const entering=ticket!==lastCustomer&&!training
  lastCustomer=ticket
  draw(s.stage,p,entering)
  el('shelf').innerHTML=goods.slice(0,s.stage?6:4).map(([name,,,icon],i)=>
    `<button onclick="supply(${i})" data-tooltip="Заказать: ${name}" aria-label="Заказать: ${name}, в наличии ${p.stock[i]}">${sprite(icon)} ${p.stock[i]} <span>+</span></button>`).join('')
  const dailyLimit=capacity(s)
  const remaining=Math.max(0,dailyLimit-p.served)
  const queue=`<div class="queue"><strong>${sprite('shoppers')} Гостей за день: ${dailyLimit}</strong><span>Осталось: ${remaining}</span></div>`
  if(!ticket){
    el('counter').innerHTML=queue+'<strong class="closed">Все гости ушли. Можно завершить день.</strong>'
    return
  }
  const i=ticket.item
  const [name,,price,icon]=goods[i]
  const available=p.stock[i]>0
  el('counter').innerHTML=queue+`<button id="wish" class="${available?'ready':''}">${sprite(icon)} ${name}<span>${available?'Продать · +'+rub(price):'Нет товара · отпустить'}</span></button>`
  function serve(){
    const start=s.log.length
    const guest=el('guest')
    if(!visit(s,b,ticket))return
    update(name+' · '+(available?'продано за '+rub(price):'нет в наличии, покупатель ушёл')+summary(start))
    if(training)return
    guest.removeAttribute('id')
    guest.setAttribute('class','departing')
    el('street').append(guest)
    const receipt=document.createElement('span')
    receipt.className='receipt'
    receipt.textContent=available?'+'+rub(price):'Без покупки'
    el('marketControls').append(receipt)
    setTimeout(()=>{guest.remove();receipt.remove()},900)
  }
  const wish=el('wish')
  wish.onclick=serve
  if(entering){
    wish.disabled=true
    setTimeout(()=>wish.disabled=false,550)
  }
}
function summary(start){
  const rows=s.log.slice(start)
  const auto=rows.filter(r=>r.type==='Поставка')
  const failed=rows.filter(r=>r.type==='Отказ').length
  return (auto.length?' · Автопоставок '+auto.length:'')+
    (failed?' · Недостаточно денег, отказов '+failed:'')
}
const finishDay=el('finishDay')
const dayHoldMs=5000
let dayHoldTimer, dayPointer, dayKey, ignoreDayClick=false

function stopDayHold(){
  clearTimeout(dayHoldTimer)
  finishDay.classList.remove('holding')
}
function startDayHold(){
  ignoreDayClick=false
  if(training)return
  finishDay.classList.add('holding')
  dayHoldTimer=setTimeout(()=>{
    ignoreDayClick=true
    stopDayHold()
    el('simulationError').textContent=''
    el('daySimulation').showModal()
    el('simulationDays').focus()
    el('simulationDays').select()
  },dayHoldMs)
}
function cancelDayHold(){
  stopDayHold()
  ignoreDayClick=true
}
finishDay.addEventListener('pointerdown',event=>{
  if(!event.isPrimary||event.button!==0||dayKey)return
  dayPointer=event.pointerId
  finishDay.setPointerCapture(dayPointer)
  startDayHold()
})
finishDay.addEventListener('pointermove',event=>{
  if(event.pointerId!==dayPointer)return
  const {left,right,top,bottom}=finishDay.getBoundingClientRect()
  if(event.clientX<left||event.clientX>right||event.clientY<top||event.clientY>bottom)
    cancelDayHold()
})
finishDay.addEventListener('pointerup',event=>{
  if(event.pointerId!==dayPointer)return
  dayPointer=null
  stopDayHold()
})
for(const type of ['pointercancel','lostpointercapture']){
  finishDay.addEventListener(type,event=>{
    if(event.pointerId!==dayPointer)return
    dayPointer=null
    cancelDayHold()
  })
}
finishDay.addEventListener('contextmenu',event=>event.preventDefault())
finishDay.addEventListener('keydown',event=>{
  if(event.key!=='Enter'&&event.key!==' ')return
  event.preventDefault()
  if(event.repeat||dayKey||dayPointer!=null)return
  dayKey=event.key
  startDayHold()
})
// Repeated Enter after opening the window must not submit the form.
document.addEventListener('keydown',event=>{
  if(dayKey===event.key&&event.repeat)event.preventDefault()
},true)
document.addEventListener('keyup',event=>{
  if(event.key!==dayKey)return
  event.preventDefault()
  dayKey=null
  stopDayHold()
  if(document.activeElement===finishDay&&!ignoreDayClick)finishDay.click()
},true)
window.addEventListener('blur',()=>{
  dayKey=dayPointer=null
  cancelDayHold()
})
finishDay.addEventListener('blur',()=>{
  if(dayKey)cancelDayHold()
})
finishDay.addEventListener('click',()=>{
  if(ignoreDayClick){
    ignoreDayClick=false
    return
  }
  run(1)
})
function simulateDays(event){
  event.preventDefault()
  const n=el('simulationDays').valueAsNumber
  if(!Number.isInteger(n)||n<1||n>maxSimulationDays)return
  el('daySimulation').close()
  run(n)
}
function run(n){
  const firstDay=s.day
  const start=s.log.length
  advance(s,n)
  const rows=s.log.slice(start)
  const sales=rows.filter(row=>row.type==='Продажа').length
  const missed=rows.filter(row=>row.type==='Нет товара').length
  const refused=rows.filter(row=>row.type==='Отказ').length
  const change=balanceChange(rows)
  const label=n===1?`День ${firstDay} завершён`:`Симуляция · дни ${firstDay}–${s.day-1}`
  update(`${label}. Продаж — ${sales}, гостей ушло без товара — ${missed}. Изменение баланса: ${signedRub(change)}.`+(refused?` Отклонено автозаказов из-за нехватки денег — ${refused}.`:''))
}
function grow(){
  expand(s)
  b=s.stage===2?1:0
  page(0)
  update(b?'Открыта Морская. Закажи первую партию.':'Теперь доступны сыр и кофе. Покупателей стало больше!')
}
function render(){
  renderShopName()
  el('day').textContent='День '+s.day
  el('balanceAmount').textContent=rub(s.cash)
  counter()
  renderDemand()
  renderGrowth()
  results()
}
function renderGrowth(){
  const next=costs[s.stage]
  el('stageCurrent').textContent=stages[s.stage]+' · '+branches[b]
  const descriptions=['4 товара · 16 гостей за день','6 товаров · 36 гостей за день','2 точки · 36 гостей в каждой']
  el('growth').innerHTML=`<ol class="stage-track">
    ${stages.map((name,i)=>`<li ${i===s.stage?'aria-current="step"':''}>
      <strong>${name}</strong>
      <span>${descriptions[i]}</span>
      <small>${i===s.stage?'Текущий этап':i<s.stage?'Пройден':rub(costs[i-1])}</small>
    </li>`).join('')}
  </ol>
  <div class="growth-actions">
    ${next?`<div class="growth-upgrade">
      <button class="yellow" onclick="grow()" ${s.cash<next?'disabled':''}>${s.stage===0?'Открыть магазин':'Открыть вторую точку'} · ${rub(next)}</button>
      ${s.cash<next?`<span>До расширения не хватает ${rub(next-s.cash)}</span>`:''}
    </div>`:`<button onclick="b=1-b;page(0)">Перейти на ${b?'Садовую':'Морскую'}</button>`}
  </div>`
}
function renderWallet(){
  const free=availableToWithdraw(s)
  el('personalBalance').textContent=rub(s.pocket)
  el('withdrawLimit').textContent='Можно перевести с баланса лавки · '+rub(free)
  el('withdrawControls').innerHTML=free
    ? numberField('amount','Сумма перевода',Math.min(free,500),1,free)+' <button type="submit">Перевести себе</button>'
    : ''
}
function take(event){
  event.preventDefault()
  const n=el('amount').valueAsNumber
  const error=withdraw(s,b,n)
  if(error){
    el('withdrawResult').textContent=error
    return
  }
  const message='В личные деньги переведено '+rub(n)
  update(message)
  renderWallet()
  el('withdrawResult').textContent=message
}
function page(n){
  tab=n
  offset=0
  document.querySelectorAll('nav button').forEach((btn,i)=>btn.classList.toggle('active',n===i))
  el('filters').innerHTML=`<input type="search" placeholder="Поиск по товару" aria-label="Поиск по товару" id="query">
    <select aria-label="Фильтр" id="kind">${options(n?['Все операции','Продажа','Поставка','Нет товара','Отказ','Развитие','Вывод','Авто']:['Все товары','В наличии','Нет в наличии'])}</select>
    ${n?`<select aria-label="Точка" id="branch">${options(['Все точки',...branches.slice(0,s.stage===2?2:1)])}</select>
    <select aria-label="Период" id="period">${options(['Все дни','Сегодня','Последние 7 дней','Последние 30 дней'])}</select>`:'<button type="button" id="openAuto" aria-haspopup="dialog" onclick="openAutoOrder()">Настроить автозаказ</button>'}`
  el('filters').oninput=()=>{offset=0;results()}
  render()
}
function results(){
  el("results").classList.toggle("products",tab===0)
  const p=s.shops[b]
  const list=goods.slice(0,s.stage?6:4)
  const match=name=>name.toLowerCase().includes(el('query').value.trim().toLowerCase())
  const k=el('kind').selectedIndex
  if(!tab){
    el('results').innerHTML=table(['Товар','Остаток','Закупка','Продажа','Партия, шт.','Автозаказ'],list.map(([name,cost,price,icon],i)=>{
      if(!match(name)||k===1&&!p.stock[i]||k===2&&p.stock[i])return ''
      return row([sprite(icon)+' '+name,p.stock[i]||'—',rub(cost),rub(price),
        `<div class="purchase-controls">${numberField('qty'+i,'Партия '+name,6,1,999)}<button id="order${i}" onclick="order(${i})">Заказать</button></div>`,
        `<label class="stock-auto"><input type="checkbox" id="stockAuto${i}" aria-label="Автозаказ: ${name}"
          ${orderRule(p,i).enabled?'checked':''} onchange="toggleAutoOrder(${i},this.checked)"><span>Автозаказ</span></label>`])
    }).join(''))
    return
  }
  const shop=el('branch').selectedIndex-1
  const days=[Infinity,1,7,30][el('period').selectedIndex]
  const rows=s.log.filter(r=>(shop<0||r.b===shop)&&s.day-r.day<days&&match(goods[r.i]?.[0]||'')&&
    (!k||(k===7?r.note.startsWith('Авто'):r.type===el('kind').value)))
  const balance=startingBalance+balanceChange(s.log)
  const signed=n=>(n>0?'+':'')+n
  const {revenue,expenses,result,transferred}=operationTotals(rows)
  el('results').innerHTML=`<section class="operation-summary" aria-labelledby="operationTotalsTitle">
      <h2 id="operationTotalsTitle">Итоги по фильтру</h2>
      <dl>
        <div><dt>Выручка</dt><dd>${rub(revenue)}</dd></div>
        <div><dt>Расходы</dt><dd>${rub(expenses)}</dd></div>
        <div><dt>Результат</dt><dd>${signedRub(result)}</dd></div>
        <div><dt>Переведено себе</dt><dd>${rub(transferred)}</dd></div>
      </dl>
      <p>Результат — это выручка за вычетом закупок и расширения. После личных переводов изменение баланса по этим операциям составило <strong>${signedRub(balanceChange(rows))}</strong>.</p>
    </section>
    <p id="balanceCheck">Сверка баланса всей сети · ${rub(balance)} ${balance===s.cash?'✓ Баланс сходится':'Ошибка учёта'}</p>
    <button class="pager pager-prev" aria-label="Предыдущая страница" onclick="offset-=25;results()" ${offset?'':'disabled'}></button> ${rows.length?offset+1:0}–${Math.min(offset+25,rows.length)} из ${rows.length}
    <button class="pager pager-next" aria-label="Следующая страница" onclick="offset+=25;results()" ${offset+25>=rows.length?'disabled':''}></button>`+
    table(['День','Точка','Тип','Товар','Шт. → склад','Сумма','Баланс после','Детали'],rows.reverse().slice(offset,offset+25).map(r=>row([r.day,branches[r.b],r.type,goods[r.i]?.[0]||'—',r.i===null?'—':signed(r.qty)+' → '+r.left,signedRub(r.sum),rub(r.cash),r.note])).join(''))
}
function toggleAutoOrder(i,enabled){
  const p=s.shops[b]
  p.autoEnabled??={}
  p.autoEnabled[i]=enabled
  saveGame('Автозаказ · '+goods[i][0]+(enabled?' включён':' выключен'))
}
function openAutoOrder(){
  const p=s.shops[b]
  const list=goods.slice(0,s.stage?6:4)
  el('autoBranch').textContent=branches[b]
  el('autoRule').innerHTML=`
    <p class="auto-help">Укажи, сколько штук закупать за раз. Автозаказ для каждого товара включается галочкой на складе.</p>
    <div class="auto-list">
      ${list.map(([name,,,icon],i)=>`<div class="auto-product">
        <label for="autoQty${i}">${sprite(icon)} ${name}</label>
        ${numberField('autoQty'+i,'Партия автозаказа: '+name,orderRule(p,i).batch,1,999)}
      </div>`).join('')}
    </div>
    <p id="ruleError" role="alert"></p>
    <div class="auto-actions">
      <button type="button" onclick="el('autoOrder').close()">Отмена</button>
      <button class="yellow" type="submit">Сохранить</button>
    </div>`
  el('autoOrder').showModal()
}
function saveRule(event){
  event.preventDefault()
  const p=s.shops[b]
  p.autoBatch??={}
  goods.forEach((_,i)=>{
    const quantity=el('autoQty'+i)
    if(quantity)p.autoBatch[i]=quantity.valueAsNumber
  })
  el('autoOrder').close()
  saveGame('Размеры партий сохранены · '+branches[b])
  if(training)nextLesson()
}
function renderDemand(){
  const p=s.shops[b]
  const wasOpen=el('demand').querySelector('details')?.open
  el('demand').innerHTML=tab?'':`<details class="demand-details" ${wasOpen?'open':''}>
    <summary>Прогноз спроса · дней наблюдений: ${p.samples}</summary>
    <p>Лавка проверяет остатки утром и после каждого покупателя. При высоком спросе она заказывает товар раньше.</p>
    ${table(['Товар','Прогноз до','Спрос за день','Прогноз сейчас','Порог заказа'],
      goods.slice(0,s.stage?6:4).map(([name],i)=>row([
        name,p.last?.before[i].toFixed(2)??'—',p.last?.requests[i]??'—',
        p.forecast[i].toFixed(2),orderRule(p,i).threshold
      ])).join(''))}
    <button onclick="resetForecast(s.shops[b]);update('Прогноз сброшен · '+branches[b])">Сбросить прогноз</button>
  </details>`
}
page(0)
