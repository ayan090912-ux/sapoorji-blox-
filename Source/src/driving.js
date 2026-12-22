// Positive travel follows local +Z. Steering reverses when backing up.
export function accelerate(state,dt,throttle,steer,max,handbrake){
 const opposite=throttle*state.speed<0;
 const target=handbrake?0:throttle*(throttle<0?max*.3:max);
 const rate=handbrake?26:opposite?18:throttle?9.8:4.3;
 state.speed+=Math.sign(target-state.speed)*Math.min(Math.abs(target-state.speed),rate*dt);
 state.steer+=(steer-state.steer)*(1-Math.exp(-dt*9));
 const pace=Math.abs(state.speed);
 const angular=-state.steer*Math.sign(state.speed)*Math.min(1,pace/4)*(2.13-1.06*pace/max);
 state.angle+=angular*dt;
 state.braking=opposite||handbrake;
 return {x:Math.sin(state.angle)*state.speed,z:Math.cos(state.angle)*state.speed};
}

export const startLine={x:1010,z:432};
export const course=[[957,432],[885,427],[812,434],[749,427],[678,434],[610,428],[537,435],[446,428],[365,432]];
export function crossed(prev,p,[x,z]){
 if(prev.x<x||p.x>x||prev.x===p.x)return null;
 const f=(prev.x-x)/(prev.x-p.x);
 return Math.abs(prev.z+(p.z-prev.z)*f-z)<=3.25;
}
