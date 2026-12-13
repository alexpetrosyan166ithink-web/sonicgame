const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
// Local body coordinates. Each mark retains its own contact centre and width.
export function deformPoint(x,y,z,dents,length) {
  let dx=0,dy=0,dz=0,wear=0
  for(const [panel,data] of Object.entries(dents||{})) {
    const end=panel==='front'||panel==='rear',sign=panel==='front'||panel==='left'?-1:1
    const depth=end?length/2-z*sign:1.065-x*sign
    if(depth<-.24)continue
    const edge=clamp(1-depth/(end?1.38:.72),0,1)
    if(!edge)continue
    for(const mark of data.marks||[{...data,radius:1}]) {
      const along=(end?x:z)-mark.center
      const q=clamp(1-(along/(mark.radius+.11))**2,0,1)
      const vertical=mark.bullet?Math.exp(-(((y-mark.y)/.13)**2)):clamp((1.95-y)*1.3,0,1)*clamp((y-.05)*7,0,1)
      const force=mark.amount*edge*q*q*vertical
      const crease=Math.sin(depth*13+along*5)*Math.sin(along*8+y*3)
      if(end)dz-=sign*force*(.69+.09*crease)
      else dx-=sign*force*(.41+.047*crease)
      dy+=force*(y<.51?-.09:.13+.23*Math.sin(depth*9)+.042*crease)
      wear=Math.max(wear,force*(mark.bullet?4:1))
    }
  }
  return {x:x+clamp(dx,-.62,.62),y:Math.max(.11,y+clamp(dy,-.23,.37)),
    z:z+clamp(dz,-.86,.86),wear}
}
