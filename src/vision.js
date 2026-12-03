import { POSES } from './world.js';
export const poseNames={up:'Руки вверх',side:'Руки в стороны',down:'Руки вниз'};
export function extractPose(lm){
 if(!lm||[11,12,15,16].some(i=>!lm[i]||(lm[i].visibility??1)<.6))return null;
 const a=lm[11],b=lm[12],w1=lm[15],w2=lm[16];const size=Math.hypot(a.x-b.x,a.y-b.y);if(size<.07)return null;
 // Mirror the person: anatomical left is the character's screen-right arm.
 const angles=[Math.atan2(w1.x-a.x,w1.y-a.y),Math.atan2(w2.x-b.x,w2.y-b.y)];
 const features=[(w1.x-a.x)/size,(w1.y-a.y)/size,(w2.x-b.x)/size,(w2.y-b.y)/size];
 let label=null;if(w1.y<a.y-.2*size&&w2.y<b.y-.2*size)label='up';else if(w1.y>a.y+.65*size&&w2.y>b.y+.65*size)label='down';else if(Math.abs(w1.y-a.y)<.55*size&&Math.abs(w2.y-b.y)<.55*size&&Math.abs(w1.x-a.x)>.6*size&&Math.abs(w2.x-b.x)>.6*size)label='side';
 return {angles,features,label};
}
export function matchExample(pose,examples){const choices=Object.entries(examples).filter(([,v])=>v?.features);if(!choices.length)return pose.label;const scores=choices.map(([label,ex])=>({label,score:Math.sqrt(ex.features.reduce((s,v,i)=>s+(v-pose.features[i])**2,0)/4)})).sort((a,b)=>a.score-b.score);return scores[0].score<.7?scores[0].label:pose.label;}
export class Vision{
 constructor(video,canvas,onPose,onStatus){this.video=video;this.canvas=canvas;this.onPose=onPose;this.onStatus=onStatus;this.stream=null;this.detector=null;this.lastVideo=-1;this.lastRun=0;this.active=false;this.token=0;}
 async start(){if(this.active)return;const token=++this.token;this.onStatus('Запрашиваю камеру…');if(!navigator.mediaDevices?.getUserMedia)throw new Error('В этом браузере камера недоступна');
  const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}},audio:false});if(token!==this.token){stream.getTracks().forEach(t=>t.stop());return;}this.stream=stream;this.video.srcObject=stream;await this.video.play();this.onStatus('Загружаю распознавание…');
  try{if(!this.detector){const {FilesetResolver,PoseLandmarker}=await import('@mediapipe/tasks-vision');const base=import.meta.env.BASE_URL;const vision=await FilesetResolver.forVisionTasks(`${base}wasm`);this.detector=await PoseLandmarker.createFromOptions(vision,{baseOptions:{modelAssetPath:`${base}models/pose_landmarker_lite.task`,delegate:'CPU'},runningMode:'VIDEO',numPoses:1,minPoseDetectionConfidence:.5,minPosePresenceConfidence:.5,minTrackingConfidence:.5});}if(token!==this.token)return;this.active=true;this.onStatus('Встаньте в центре кадра');this.loop();}catch(error){this.stop();throw error;}
 }
 loop(){if(!this.active)return;this.raf=requestAnimationFrame(()=>this.loop());const now=performance.now();if(now-this.lastRun<100||this.video.readyState<2||this.video.currentTime===this.lastVideo)return;this.lastRun=now;this.lastVideo=this.video.currentTime;
  try{const result=this.detector.detectForVideo(this.video,now);const lm=result.landmarks[0];this.draw(lm);const pose=extractPose(lm);this.onPose(pose);if(!pose)this.onStatus('Покажите руки и плечи');}catch(error){this.onStatus('Не удалось распознать позу');this.onPose(null);}
 }
 draw(lm){const c=this.canvas,x=c.getContext('2d');c.width=this.video.videoWidth||640;c.height=this.video.videoHeight||480;x.clearRect(0,0,c.width,c.height);if(!lm)return;x.strokeStyle='#b9ffb6';x.lineWidth=5;for(const [a,b]of [[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24]]){x.beginPath();x.moveTo(lm[a].x*c.width,lm[a].y*c.height);x.lineTo(lm[b].x*c.width,lm[b].y*c.height);x.stroke();}for(const i of [11,12,13,14,15,16]){x.beginPath();x.arc(lm[i].x*c.width,lm[i].y*c.height,7,0,Math.PI*2);x.fillStyle='#ffbc91';x.fill();}}
 stop(){this.token++;this.active=false;cancelAnimationFrame(this.raf);this.stream?.getTracks().forEach(t=>t.stop());this.stream=null;this.video.srcObject=null;this.onPose(null);}
}
export class Claps{
 constructor(onClap){this.onClap=onClap;this.active=false;this.lastClap=0;this.average=.01;this.token=0;}
 async start(){const token=++this.token;const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:false,autoGainControl:false},video:false});if(token!==this.token){stream.getTracks().forEach(t=>t.stop());return;}this.stream=stream;this.ctx=new (window.AudioContext||window.webkitAudioContext)();await this.ctx.resume();this.source=this.ctx.createMediaStreamSource(this.stream);this.analyser=this.ctx.createAnalyser();this.analyser.fftSize=1024;this.source.connect(this.analyser);this.data=new Float32Array(1024);this.active=true;this.started=performance.now();this.loop();}
 loop(){if(!this.active)return;this.raf=requestAnimationFrame(()=>this.loop());this.analyser.getFloatTimeDomainData(this.data);let sum=0;for(const v of this.data)sum+=v*v;const rms=Math.sqrt(sum/this.data.length),now=performance.now();if(now-this.started>900&&rms>Math.max(.055,this.average*3.4)&&now-this.lastClap>600){this.lastClap=now;this.onClap();}this.average=this.average*.94+rms*.06;}
 stop(){this.token++;this.active=false;cancelAnimationFrame(this.raf);this.stream?.getTracks().forEach(t=>t.stop());this.stream=null;this.ctx?.close().catch(()=>{});}
}
