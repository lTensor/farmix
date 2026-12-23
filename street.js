function draw(stage,shop,entering){
  let art=''
  function box(x,y,w,h,color){
    art+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="#'+color+'"/>'
  }
  const dark='302b40'
  const leftEdge=-1512
  const rightEdge=2112
  box(leftEdge,0,rightEdge-leftEdge,264,'9fdcff')
  for(let x=leftEdge+30;x<rightEdge;x+=215){
    box(x,36,82,10,'fffce9')
    box(x+18,24,44,12,'fffce9')
    box(x+28,17,20,7,'fffce9')
  }
  for(let x=leftEdge;x<rightEdge;x+=84){
    const y=68+Math.abs(x)%39
    box(x,y,82,150,x%8?'f5c2a6':'ffdda9')
    for(let j=0;j<3;j++)for(let k=0;k<3;k++)box(x+9+j*24,y+12+k*34,14,21,'99aab9')
  }
  box(leftEdge,201,rightEdge-leftEdge,63,'e5ccba')
  for(let x=leftEdge;x<rightEdge;x+=80)box(x,238,76,3,'ccad9c')
  for(const x of [45,536]){
    box(x,130,14,88,'82503d')
    for(const [a,b,c] of [[-42,108,96],[-30,84,72],[-15,71,42]]){
      box(x+a,b,c,54,'39856b')
      box(x+a,b,c-11,37,'85c963')
      box(x+a,b,17,16,'bddd6b')
    }
  }
  const l=stage?108:157,w=600-2*l
  box(l-8,216,w+24,12,'aa887b')
  box(l,60,w,161,dark)
  box(l+5,65,w-10,151,'ffc45c')
  box(l+22,97,w-44,86,dark)
  box(l+27,98,w-54,80,'744b4c')
  for(let i=0;i<2;i++){
    for(let j=0;j<5;j++){
      box(l+34+j*14,110+i*34,10,19,['f98457','9ee0c3','ffe390'][j%3])
      box(l+36+j*14,106+i*34,6,5,'fff7db')
    }
    box(l+26,129+i*34,90,5,'df9660')
  }
  function person(x,y,c){
    box(x-13,y-36,10,36,dark);box(x+4,y-36,10,36,dark)
    box(x-18,y-53,36,35,dark);box(x-14,y-50,28,28,c)
    box(x-16,y-81,32,31,dark);box(x-12,y-72,25,19,'ffc49a')
    box(x-6,y-68,4,6,dark);box(x+6,y-68,4,6,dark)
    box(x-11,y-85,22,6,dark)
  }
  person(302,202,'fb7760')
  box(l+6,179,w-12,36,'ea8b49')
  box(l-5,171,w+10,10,dark);box(l,171,w,6,'fff1c1')
  for(let i=0;i<5;i++)box(w+l-112+i*16,155-i%2*6,15,16,i%2?'f86850':'a9cc58')
  box(l-12,63,w+24,40,dark)
  for(let i=0;i<12;i++){
    let width=(w+16)/12
    box(l-8+i*width,67,width+.5,32,i%2?'fff5d5':'ef5350')
    box(l-8+i*width,89,width+.5,10,i%2?'f4cd9d':'bd3b41')
  }
  if(shop.customer){
    const colors=['a894f9','6ad2be','ffa332','ff898e','62b8ff']
    const index=shop.served
    if(index+1<(stage?36:16))person(551,235,colors[(index+1)%colors.length])
    art+='<g id="guest" class="'+(entering?'arriving':'')+'">'
    person(416,253,colors[index%colors.length])
    if(index%2)box(396,166,35,7,'e45b43')
    if(index%3===2)box(429,223,14,18,'cf8853')
    art+='</g>'
  }
  document.querySelector('#street').innerHTML=art
}

const street=document.querySelector('#street')
new ResizeObserver(([entry])=>{
  const {width,height}=entry.contentRect
  if(height===0)return
  const viewWidth=Math.max(600,264*width/height)
  street.setAttribute('viewBox',`${(600-viewWidth)/2} 0 ${viewWidth} 264`)
}).observe(street)
