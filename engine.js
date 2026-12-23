const goods = [
  ['Яблоки', 20, 45, 'apple'], ['Молоко', 45, 80, 'milk'],
  ['Хлеб', 25, 50, 'bread'], ['Сок', 40, 75, 'juice'],
  ['Сыр', 80, 140, 'cheese'], ['Кофе', 65, 120, 'coffee']
]
const stages = ['Ларёк', 'Магазин', 'Сеть']
const costs = [1500, 4000]
const branches = ['Садовая', 'Морская']
const startingBalance=3000
const initial = () => ({
  cash: startingBalance, pocket: 0, day: 1, stage: 0, log: [],
  shops: branches.map(() => ({served:0, customer:{item:0}, requests:dailyRequests(0), stock: goods.map(()=>0), forecast: goods.map(()=>2),
    seen: goods.map(()=>0), auto:false, threshold:2, batch:6, samples:0}))
})
function record(s,b,type,i,qty,sum,note=''){
  const shop=s.shops[b]
  s.cash+=sum
  if(i!==null) shop.stock[i]+=qty
  if(type==='Вывод') s.pocket-=sum
  s.log.push({day:s.day,b,type,i,qty,sum,cash:s.cash,left:shop.stock[i],note})
}
function buy(s,b,i,n,auto=false){
  const price=n*goods[i][1]
  if(!Number.isSafeInteger(n)||n<1||n>999) return 'Укажи от 1 до 999 штук'
  const note=auto?'Авто · остаток '+s.shops[b].stock[i]+' ≤ '+orderRule(s.shops[b],i).threshold:'Вручную'
  if(price>s.cash){
    record(s,b,'Отказ',i,0,0,note+' · нужно '+price+' ₽ за '+n+' шт.')
    return 'Не хватает '+(price-s.cash)+' ₽. Партия не принята'
  }
  record(s,b,'Поставка',i,n,-price,note)
}
function orderRule(shop,i){
  const legacy=shop.rules?.[i]
  return {
    enabled:shop.autoEnabled?.[i]??shop.auto,
    batch:shop.autoBatch?.[i]??legacy?.batch??shop.batch,
    threshold:Math.max(legacy?.threshold??shop.threshold,Math.ceil(shop.forecast[i]/2))
  }
}
function replenish(s,b,i){
  const p=s.shops[b]
  const {enabled,threshold,batch}=orderRule(p,i)
  if(enabled && p.stock[i]<=threshold)
    buy(s,b,i,batch,true)
}
function capacity(s){
  return s.stage?36:16
}
function dailyRequests(stage){
  return Array.from({length:stage?36:16},()=>Math.floor(Math.random()*(stage?6:4)))
}
function arrival(s,p){
  p.customer=p.served<capacity(s)?{item:p.requests[p.served]}:null
}
function restoreQueues(s){
  for(const p of s.shops){
    if(p.requests)continue
    p.requests=dailyRequests(s.stage)
    p.served=p.seen.reduce((a,n)=>a+n,0)
    arrival(s,p)
  }
}
// A customer's ticket is valid once, only at the counter that issued it.
function visit(s,b,ticket){
  const p=s.shops[b]
  if(!ticket||p.customer!==ticket||(b===1&&s.stage!==2)||p.served>=capacity(s))return false
  const i=ticket.item
  p.seen[i]++
  p.served++
  if(!p.stock[i]){
    record(s,b,'Нет товара',i,0,0,'Покупатель ушёл')
  }else record(s,b,'Продажа',i,-1,goods[i][2])
  replenish(s,b,i)
  arrival(s,p)
  return true
}
function resetForecast(p){
  p.forecast.fill(2)
  p.seen.fill(0)
  p.samples=0
  delete p.last
}
function advance(s,days){
  for(let d=0;d<days;d++){
    for(let b=0;b<=(s.stage===2?1:0);b++){
      const p=s.shops[b]
      const count=s.stage?6:4
      for(let i=0;i<count;i++) replenish(s,b,i)
      while(p.customer)visit(s,b,p.customer)
      p.last={before:p.forecast,requests:p.seen}
      p.forecast=p.forecast.map((x,i)=>i<count?0.6*x+0.4*p.seen[i]:x)
      p.requests=dailyRequests(s.stage)
      p.served=0
      arrival(s,p)
      p.samples++
      p.seen=goods.map(()=>0)
    }
    s.day++
  }
}
function expand(s){
  if(s.stage>=2||s.cash<costs[s.stage]) return
  record(s,s.stage,'Развитие',null,0,-costs[s.stage],stages[s.stage+1])
  s.stage++
  const shop=s.shops[s.stage-1]
  shop.requests=dailyRequests(s.stage)
  if(s.stage===2||!shop.customer)arrival(s,shop)
}
function balanceChange(rows){
  return rows.reduce((amount,row)=>amount+row.sum,0)
}
function operationTotals(rows){
  let revenue=0, expenses=0, transferred=0
  for(const row of rows){
    if(row.type==='Продажа')revenue+=row.sum
    if(row.type==='Поставка'||row.type==='Развитие')expenses-=row.sum
    if(row.type==='Вывод')transferred-=row.sum
  }
  return {revenue,expenses,result:revenue-expenses,transferred}
}
function availableToWithdraw(s){
  return Math.max(0,s.cash-startingBalance)
}
function withdraw(s,b,n){
  if(!Number.isSafeInteger(n)||n<1||n>availableToWithdraw(s))
    return 'Укажи сумму в пределах доступного заработка'
  record(s,b,'Вывод',null,0,-n)
}
