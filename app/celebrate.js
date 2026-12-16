const prop=k=>({a:0,k})
const motion=(...frames)=>({a:1,k:frames.map(([t,...s],i)=>({t,s,...(i===frames.length-1?{}:{i:{x:[.35],y:[1]},o:{x:[.2],y:[0]}})}))})
const red=[.8,.055,.16,1],white=[1,1,1,1]
const fill=c=>({ty:'fl',c:prop(c),o:prop(100),r:1})
function layer(ind,shapes,ks={}){
 return {ind,ty:4,ip:0,op:66,st:0,sr:1,ks:{p:prop([100,100,0]),a:prop([0,0,0]),s:prop([100,100,100]),o:prop(100),r:prop(0),...ks},shapes}
}
const circle=layer(1,[{ty:'el',p:prop([0,0]),s:prop([104,104]),d:1},fill(red)],{s:motion([0,0,0,100],[13,114,114,100],[21,100,100,100])})
const zero=[[0,0],[0,0],[0,0]]
const tick=layer(2,[{ty:'sh',ks:prop({i:zero,o:zero,v:[[-23,0],[-6,17],[25,-17]],c:false})},{ty:'st',o:prop(100),c:prop(white),w:prop(9),lc:2,lj:2},{ty:'tm',s:prop(0),e:motion([12,0],[29,100]),o:prop(0),m:1}])
const sparks=Array.from({length:14},(_,i)=>{
 const angle=i*Math.PI/7,d=80+i%3*6,t=10+i%4*2
 return layer(i+3,[{ty:'rc',p:prop([0,0]),s:prop([6,13]),r:prop(3),d:1},fill([red,[1,.55,.16,1],[1,.38,.48,1]][i%3])],{p:motion([t,100,100,0],[t+31,100+d*Math.cos(angle),100+d*Math.sin(angle),0]),o:motion([t,100],[t+19,100],[t+34,0]),r:motion([t,0],[t+30,130+i*26])})
})
export default {v:'5.10.0',fr:30,ip:0,op:65,w:200,h:200,assets:[],layers:[tick,circle,...sparks]}
