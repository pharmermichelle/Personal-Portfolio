'use strict';
// World coordinates use the same fixed scale at every viewport width.
class Slope {
  constructor(random=Math.random){
    this.random=random;
    this.x=this.target=180;
    this.travel=0;
    this.rows=[];
    this.next=178;
    this.chaseAt=180;
    this.trail=[];
    this.lastMark=0;
    this.populate();
  }
  get metres(){return Math.floor(this.travel/9);}
  populate(){
    while(this.next<this.travel+520){
      const x=38+this.random()*284;
      const row={x,at:this.next,rock:this.random()<.32};
      this.rows.push(row);
      // A single obstacle per band, with over a second of sight at top speed.
      this.next+=Math.max(148,218-this.metres*.1)+this.random()*55;
    }
  }
  step(dt,key=0){
    if(this.over)return;
    const speed=Math.min(310,146+this.metres*.23);
    if(key)this.target=this.x+key*225*dt;
    this.target=Math.max(17,Math.min(343,this.target));
    const dx=Math.max(-225*dt,Math.min(225*dt,this.target-this.x));
    this.x+=dx;
    this.lean=dx/(225*dt);
    this.travel+=speed*dt;
    if(this.travel-this.lastMark>=5){
      this.trail.push({at:this.travel,x:this.x});
      this.lastMark=this.travel;
      if(this.trail.length>64)this.trail.shift();
    }
    this.populate();
    while(this.rows[0].at<this.travel-280)this.rows.shift();
    for(const row of this.rows){
      const dy=row.at-this.travel;
      if(((row.x-this.x)/(row.rock?18:14))**2+(dy/13)**2<1){
        this.over=row.rock?'Rocky landing!':'Pine tumble!';
        return;
      }
    }
    if(!this.beast && this.metres>=this.chaseAt)this.beast={x:this.x,gap:130,time:0};
    const b=this.beast;
    if(!b)return;
    b.time+=dt;
    b.x+=Math.max(-79*dt,Math.min(79*dt,this.x-b.x));
    b.gap=Math.max(20,Math.min(139,b.gap+(Math.abs(this.x-b.x)>34?60:-29)*dt));
    if(b.gap<=21 && Math.abs(this.x-b.x)<22)this.over='Bear hug!';
    else if(b.time>=9){this.beast=null;this.chaseAt=this.metres+230;}
  }
}
if(typeof module!=='undefined')module.exports=Slope;
if (typeof window === "undefined") globalThis.Slope = Slope;
