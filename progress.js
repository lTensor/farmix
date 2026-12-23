function tradingStats(state){
  const days=new Map()
  let sales=0, deliveries=0, peakBalance=state.cash
  for(const entry of state.log){
    if(Number.isFinite(entry.cash))peakBalance=Math.max(peakBalance,entry.cash)
    if(entry.type==='Продажа'){
      sales++
      days.set(entry.day,(days.get(entry.day)||0)+1)
    }
    if(entry.type==='Поставка'&&entry.note.startsWith('Авто'))deliveries++
  }
  let bestDay={value:0,day:null}
  for(const [day,value] of days){
    if(value>bestDay.value)bestDay={value,day}
  }
  return {sales,deliveries,peakBalance,bestDay}
}

function achievementProgress(state, stats=tradingStats(state)){
  return [
    {id:'first-sale', title:'Первый покупатель', hint:'Проведи первую продажу', icon:'apple', value:stats.sales, goal:1},
    {id:'daily-sales', title:'День с очередью', hint:'Проведи 16 продаж за один день', icon:'shoppers', value:stats.bestDay.value, goal:16},
    {id:'sales', title:'У прилавка', hint:'Проведи 100 продаж за всё время', icon:'bread', value:stats.sales, goal:100},
    {id:'balance', title:'Полная касса', hint:'Доведи баланс лавки до 10 000 ₽', icon:'coin', value:stats.peakBalance, goal:10000, money:true},
    {id:'delivery', title:'Поставки по плану', hint:'Прими 10 автоматических поставок', icon:'milk', value:stats.deliveries, goal:10},
    {id:'shop', title:'Свой магазин', hint:'Увеличь ларёк до магазина', icon:'kiosk', value:state.stage, goal:1},
    {id:'network', title:'Вторая точка', hint:'Открой торговую сеть', icon:'kiosk', value:Number(state.stage===2), goal:1},
    {id:'withdrawal', title:'Первый вывод', hint:'Забери деньги из кассы', icon:'cheese', value:Number(state.pocket>0), goal:1}
  ].map(item=>({...item,earned:item.value>=item.goal}))
}
