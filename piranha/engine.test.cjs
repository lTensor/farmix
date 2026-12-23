const {test}=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const {initial,buy,visit,withdraw,advance,expand,resetForecast,balanceChange,operationTotals,restoreQueues}=vm.runInNewContext(
  fs.readFileSync(__dirname+'/engine.js','utf8')+
  '\n;({initial,buy,visit,withdraw,advance,expand,resetForecast,balanceChange,operationTotals,restoreQueues})')
test('Пустой склад, отказ в поставке, продажа и вывод',()=>{
  const s=initial()
  visit(s,0,s.shops[0].customer)
  assert.ok(buy(s,0,0,151))
  assert.equal(s.cash,3000)
  assert.equal(s.shops[0].stock[0],0)
  s.shops[0].customer={item:0}
  buy(s,0,0,1)
  visit(s,0,s.shops[0].customer)
  assert.equal(s.cash,3025)
  assert.ok(withdraw(s,0,26))
  withdraw(s,0,25)
  assert.equal(s.pocket,25)
  assert.equal(s.cash,3000)
})
test('Спрос сдвигает порог закупки, сброс сохраняет журнал',()=>{
  const s=initial(), p=s.shops[0]
  for(let j=0;j<16;j++){
    p.customer={item:0}
    visit(s,0,p.customer)
  }
  advance(s,1)
  p.auto=true
  p.batch=1
  buy(s,0,0,4)
  p.customer={item:0}
  visit(s,0,s.shops[0].customer)
  assert.equal(p.stock[0],4)
  assert.equal(s.log.at(-1).qty,1)
  const history=JSON.stringify(s.log)
  resetForecast(p)
  assert.equal(p.forecast[0],2)
  assert.equal(JSON.stringify(s.log),history)
})
test('Сверка каждой строки сети за 30 дней',()=>{
  const s=initial()
  expand(s)
  expand(s)
  assert.equal(s.stage,1)
  for(const p of s.shops)p.auto=true
  advance(s,10)
  expand(s)
  assert.equal(s.stage,2)
  advance(s,30)
  const stock=s.shops.map(p=>p.stock.map(()=>0))
  let cash=3000
  for(const r of s.log){
    cash+=r.sum
    assert.equal(cash,r.cash)
    assert.ok(cash>=0)
    if(r.i===null)continue
    stock[r.b][r.i]+=r.qty
    assert.equal(stock[r.b][r.i],r.left)
    assert.ok(r.left>=0)
  }
  assert.equal(cash,s.cash)
  assert.equal(cash,3000+balanceChange(s.log))
  assert.deepEqual(stock,s.shops.map(p=>p.stock))
})
test('Один гость — один заказ. Сыр нельзя продать вместо яблока',()=>{
  const s=initial(),p=s.shops[0]
  expand(s)
  buy(s,0,4,10)
  const ticket=p.customer
  assert.equal(visit(s,0,{item:4}),false)
  assert.equal(visit(s,0,ticket),true)
  assert.equal(visit(s,0,ticket),false)
  assert.equal(p.stock[4],10)
  assert.equal(s.cash,700)
  advance(s,1)
  assert.equal(p.last.requests.reduce((a,n)=>a+n),36)
})
test('Сброс прогноза и перезагрузка не добавляют посетителей',()=>{
  const s=initial(),p=s.shops[0]
  for(let j=0;j<16;j++)assert.ok(visit(s,0,p.customer))
  resetForecast(p)
  const loaded=JSON.parse(JSON.stringify(s))
  assert.equal(visit(loaded,0,loaded.shops[0].customer),false)
  advance(loaded,1)
  assert.equal(loaded.log.length,16)
  assert.ok(loaded.shops[0].customer)
})
test('Старое сохранение учитывает сегодняшние визиты. У точек разные очереди',()=>{
  const s=initial()
  for(const p of s.shops){
    delete p.customer
    delete p.requests
    delete p.served
  }
  s.shops[0].seen[0]=15
  restoreQueues(s)
  visit(s,0,s.shops[0].customer)
  assert.equal(s.shops[0].customer,null)
  s.cash=6000
  expand(s)
  expand(s)
  assert.equal(visit(s,1,s.shops[0].customer),false)
  assert.equal(visit(s,1,s.shops[1].customer),true)
  advance(s,1)
  for(const p of s.shops)assert.equal(p.last.requests.reduce((a,n)=>a+n),36)
})

test('Автозаказ применяет порог и размер партии отдельного товара',()=>{
  const s=initial(), shop=s.shops[0]
  Object.assign(shop,{auto:false,autoEnabled:{0:true},autoBatch:{0:9},rules:{0:{threshold:3,batch:6}}})
  buy(s,0,0,4)
  visit(s,0,shop.customer)
  assert.equal(shop.stock[0],12)
  assert.equal(s.log.at(-1).note,'Авто · остаток 3 ≤ 3')
  buy(s,0,1,2)
  shop.customer={item:1}
  visit(s,0,shop.customer)
  assert.equal(shop.stock[1],1)
})

test('Рекорды считают продажи обеих точек и исторический баланс',()=>{
  const {tradingStats,achievementProgress}=vm.runInNewContext(
    fs.readFileSync(__dirname+'/progress.js','utf8')+'\n;({tradingStats,achievementProgress})')
  const s=initial()
  s.log=[
    {day:1,b:0,type:'Продажа',sum:45,cash:3045},
    {day:1,b:1,type:'Продажа',sum:140,cash:3185},
    {day:1,b:1,type:'Поставка',sum:-160,note:'Авто · остаток 0 ≤ 2'},
    {day:2,b:0,type:'Продажа',sum:80},
    {day:2,b:0,type:'Вывод',sum:-50,cash:3150}
  ]
  const stats=tradingStats(s)
  assert.equal(stats.bestDay.value,2)
  assert.equal(stats.bestDay.day,1)
  assert.equal(stats.peakBalance,3185)
  assert.equal(stats.deliveries,1)
  const awards=achievementProgress(s,stats)
  assert.equal(awards.find(item=>item.id==='first-sale').earned,true)
  assert.equal(awards.find(item=>item.id==='sales').value,3)
  assert.equal(awards.find(item=>item.id==='sales').earned,false)
})

test('Личные деньги не оплачивают поставки или расширение',()=>{
  const s=initial()
  s.cash=100
  s.pocket=12000
  assert.ok(buy(s,0,0,6))
  expand(s)
  assert.equal(s.cash,100)
  assert.equal(s.pocket,12000)
  assert.equal(s.stage,0)
  assert.ok(withdraw(s,0,101))
  assert.equal(s.cash,100)
})

test('Итоги операций отделяют личный перевод от результата периода',()=>{
  const rows=[
    {type:'Продажа',sum:120},
    {type:'Поставка',sum:-30},
    {type:'Развитие',sum:-40},
    {type:'Вывод',sum:-25},
    {type:'Отказ',sum:0},
    {type:'Нет товара',sum:0}
  ]
  const {revenue,expenses,result,transferred}=operationTotals(rows)
  assert.deepEqual([revenue,expenses,result,transferred],[120,70,50,25])
  assert.equal(balanceChange(rows),result-transferred)
})
