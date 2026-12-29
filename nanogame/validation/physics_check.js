// Bit Dash: physics check of the macrospin model used in the game.
// Run with:  node physics_check.js
// Uses the same equations and parameters as bit-dash/index.html.
const qe=1.602176634e-19,hbar=1.054571817e-34,kB=1.380649e-23;
const P={gamma:1.7609e11,alpha:0.02,BK:0.5,Delta:43,T:300,TMR:1.24};
P.eta=Math.sqrt(P.TMR/(2+P.TMR));                       // TMR = 2η²/(1−η²)
const Ic=4*qe/hbar*P.alpha/P.eta*P.Delta*kB*P.T;        // critical current
const tau0=1/(P.gamma*P.BK), a=P.alpha, k=1/(1+a*a);
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const gauss=()=>{let u=0;while(!u)u=rnd();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*rnd())};
function d(m,h,s,o){const hz=m[2]+h[2],hx=h[0],hy=h[1];
 const cx=m[1]*hz-m[2]*hy,cy=m[2]*hx-m[0]*hz,cz=m[0]*hy-m[1]*hx;
 const dx=m[1]*cz-m[2]*cy,dy=m[2]*cx-m[0]*cz,dz=m[0]*cy-m[1]*cx;
 const ex=m[2]*m[0],ey=m[2]*m[1],ez=-(m[0]*m[0]+m[1]*m[1]);
 o[0]=-k*(cx+a*dx+s*ex);o[1]=-k*(cy+a*dy+s*ey);o[2]=-k*(cz+a*dz+s*ez)}
function step(m,i,h,T=true){const s=a*i,sg=T?Math.sqrt(a/(P.Delta*h)):0,th=[sg*gauss(),sg*gauss(),sg*gauss()],d1=[0,0,0],d2=[0,0,0];
 d(m,th,s,d1);const mp=m.map((v,j)=>v+h*d1[j]);d(mp,th,s,d2);for(let j=0;j<3;j++)m[j]+=.5*h*(d1[j]+d2[j]);
 const n=Math.hypot(...m);for(let j=0;j<3;j++)m[j]/=n}
const start=()=>{const s=Math.sqrt(1/(2*P.Delta));const m=[s*gauss(),s*gauss(),-1];const n=Math.hypot(...m);return m.map(v=>v/n)};
console.log("Parameters: alpha=%s, B_K=%s T, Delta=%s, T=%s K, TMR=%s%% -> eta=%s",P.alpha,P.BK,P.Delta,P.T,P.TMR*100,P.eta.toFixed(3));
console.log("\n1) Critical current  I_c = (4e/hbar)(alpha/eta) Delta kB T = %s uA   (measured on a 40 nm CoFeB/MgO junction: 49 uA)",(Ic*1e6).toFixed(1));
// 2) precession frequency, no damping effect on period, no noise
{let m=[0.1,0,Math.sqrt(.99)],h=.01,T=0,prev=0,cr=[];for(let n=0;n<20000;n++){step(m,0,h,false);T+=h;if(prev<0&&m[1]>=0)cr.push(T);prev=m[1]}
 const f=1/((cr[cr.length-1]-cr[0])/(cr.length-1)*tau0);
 console.log("2) Precession frequency (simulated) = %s GHz;  analytic gamma*B_K*cos(theta)/2pi = %s GHz",(f/1e9).toFixed(2),(P.gamma*P.BK*Math.sqrt(.99)/2/Math.PI/1e9).toFixed(2))}
// 3) switching threshold and time vs current
console.log("3) Switching from state 1 (AP) to 0 (P): median of 200 runs with thermal noise at 300 K");
console.log("   I/I_c   simulated     zero-T analytic  tau = ln(pi/2theta0)/[alpha gamma B_K (I/I_c-1)]");
const th0=Math.sqrt(1/(2*P.Delta));
for(const i of[0.5,0.9,1.5,2,2.5,3]){const ts=[];for(let r=0;r<200;r++){const m=start();let T=0;while(m[2]<0&&T<3000){step(m,i,.05);T+=.05}ts.push(T)}
 ts.sort((x,y)=>x-y);const med=ts[100],sim=med>=2999?"no switch in 34 ns":(med*tau0*1e9).toFixed(2)+" ns";
 const an=i>1?((1+a*a)/a*Math.log(Math.PI/(2*th0))/(i-1)*tau0*1e9).toFixed(2)+" ns":"no switch (I < I_c)";
 console.log("   %s     %s   %s",i.toFixed(1).padStart(4),sim.padEnd(18),an)}
