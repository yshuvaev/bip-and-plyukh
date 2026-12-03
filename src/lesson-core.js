export const LESSON_SEQUENCE = ['up','side','down','up','down','side','up','side','down','side','up','down','side','up','down','up','side','down'];
export const STEP_MS=4000, COUNTDOWN_MS=5000, TRAINING_STEPS=12, LESSON_MS=LESSON_SEQUENCE.length*STEP_MS;
const keys=['up','side','down'];
const emptyCounts=()=>Object.fromEntries(keys.map(k=>[k,0]));
export function nearestPose(features,examples){
 if(!features||features.length!==4||!features.every(Number.isFinite))return null;
 const scores=Object.entries(examples).filter(([,v])=>v?.features).map(([label,v])=>({label,score:Math.sqrt(v.features.reduce((s,n,i)=>s+(n-features[i])**2,0)/4)})).sort((a,b)=>a.score-b.score);
 return scores.length===3&&scores[0].score<.65&&scores[1].score-scores[0].score>.15?scores[0].label:null;
}
// The clock and evidence are independent: elapsed music never awards a pose.
export class LessonRound{
 constructor(events={}){this.events=events;this.reset();}
 reset(){this.state='ready';this.mode='camera';this.elapsed=0;this.stepIndex=-1;this.count=5;this.samples=Object.fromEntries(keys.map(k=>[k,[]]));this.trainCounts=emptyCounts();this.verifyCounts=emptyCounts();this.examples={};this.acceptedSteps=new Set();this.holdStart=null;this.lastObservation=null;this.holdRatio=0;this.result=null;}
 start(now,mode='camera'){this.reset();this.mode=mode;this.started=now;this.state='countdown';this.events.countdown?.(5);}
 tick(now){
  if(this.state==='paused'||this.state==='ready'||this.state==='complete')return;
  const total=now-this.started;
  if(total<COUNTDOWN_MS){const n=Math.max(1,Math.ceil((COUNTDOWN_MS-total)/1000));if(n!==this.count){this.count=n;this.events.countdown?.(n);}return;}
  this.state='running';this.elapsed=Math.min(LESSON_MS,total-COUNTDOWN_MS);
  if(this.elapsed>=LESSON_MS){this.state='complete';const passed=this.mode==='camera'&&keys.every(k=>this.trainCounts[k]>=2&&this.verifyCounts[k]>=2);this.result={passed,mode:this.mode,train:{...this.trainCounts},verify:{...this.verifyCounts},examples:this.examples};this.events.finish?.(this.result);return;}
  const i=Math.floor(this.elapsed/STEP_MS);if(i!==this.stepIndex){this.stepIndex=i;this.holdStart=null;this.lastObservation=null;this.holdRatio=0;this.events.step?.({index:i,pose:LESSON_SEQUENCE[i],verify:i>=TRAINING_STEPS,elapsed:this.elapsed});}
 }
 observe(data,now){
  this.tick(now);if(this.state!=='running'||this.mode!=='camera'||this.acceptedSteps.has(this.stepIndex))return false;
  const target=LESSON_SEQUENCE[this.stepIndex],verify=this.stepIndex>=TRAINING_STEPS;
  const label=verify?nearestPose(data?.features,this.examples):data?.label;
  const valid=data?.angles?.length===2&&data.angles.every(Number.isFinite)&&data?.features?.length===4&&data.features.every(Number.isFinite);
  if(!valid||label!==target||this.elapsed%STEP_MS<1000){this.holdStart=null;this.lastObservation=now;this.holdRatio=0;return false;}
  if(this.holdStart===null||this.lastObservation===null||now-this.lastObservation>350)this.holdStart=now;
  this.lastObservation=now;this.holdRatio=Math.min(1,(now-this.holdStart)/600);if(this.holdRatio<1)return false;
  this.acceptedSteps.add(this.stepIndex);
  if(verify)this.verifyCounts[target]++;else{
   this.samples[target].push({angles:[...data.angles],features:[...data.features]});this.trainCounts[target]++;
   const list=this.samples[target],average=field=>list[0][field].map((_,j)=>list.reduce((s,v)=>s+v[field][j],0)/list.length);
   this.examples[target]={angles:average('angles'),features:average('features'),source:'camera',count:list.length};
  }
  this.events.accepted?.({pose:target,verify});return true;
 }
 pause(now){if(!['running','countdown'].includes(this.state))return;this.beforePause=this.state;this.pausedAt=now;this.state='paused';this.holdStart=null;this.holdRatio=0;}
 resume(now){if(this.state!=='paused')return;this.started+=now-this.pausedAt;this.state=this.beforePause;this.lastObservation=null;}
 cancel(){this.state='ready';this.holdStart=null;}
}
