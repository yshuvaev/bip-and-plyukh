const base=import.meta.env.BASE_URL;
export class Sound{
 constructor(onSpeaking){this.enabled=false;this.ctx=null;this.onSpeaking=onSpeaking;this.track='calm';this.suppressed=false;this.voice=null;this.step=0;this.nextNote=0;this.interval=null;this.voiceToken=0;this.lessonEnd=null;}
 async enable(){this.enabled=true;if(!this.ctx){this.ctx=new (window.AudioContext||window.webkitAudioContext)();this.master=this.ctx.createGain();this.master.gain.value=.18;this.master.connect(this.ctx.destination);this.nextNote=this.ctx.currentTime;this.interval=setInterval(()=>this.schedule(),80);}await this.ctx.resume();}
 toggle(){if(this.enabled){this.enabled=false;this.stopVoice();this.master?.gain.setTargetAtTime(0,this.ctx.currentTime,.12);}else this.enable();return this.enabled;}
 schedule(){if(!this.ctx)return;const now=this.ctx.currentTime;if(this.lessonEnd!==null&&now>=this.lessonEnd){this.track='silent';this.lessonEnd=null;}if(this.nextNote<now-.2)this.nextNote=now;while(this.nextNote<now+.15){if(this.enabled&&!this.suppressed&&this.track!=='silent'&&(this.lessonEnd===null||this.nextNote<this.lessonEnd))this.noteAt(this.nextNote,this.step++);this.nextNote+=['dance','lesson'].includes(this.track)?.25:.46;}const upbeat=['dance','lesson'].includes(this.track);this.master.gain.setTargetAtTime(this.enabled&&!this.suppressed?(this.voice?.paused===false?(upbeat?.10:.035):(upbeat?.28:.14)):0,now,.08);}
 note(freq,time,duration,volume,type='sine'){const o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(0,time);g.gain.linearRampToValueAtTime(volume,time+.015);g.gain.exponentialRampToValueAtTime(.001,time+duration);o.connect(g);g.connect(this.master);o.start(time);o.stop(time+duration+.03);}
 noteAt(time,n){if(['dance','lesson'].includes(this.track)){this.danceNote(time,n);return;}const calm=[72,0,76,0,79,0,76,0,74,0,77,0,81,0,77,0];const midi=calm[n%16];if(midi)this.note(440*2**((midi-69)/12),time,.85,.25,'sine');if(n%4===0)this.note(130.81*([1,1,1.1225,1.1225][Math.floor(n/8)%4]),time,.6,.35,'triangle');}
 startLessonMusic(elapsed=0){if(!this.ctx)return;this.track='lesson';this.step=Math.floor(elapsed/.25);this.nextNote=this.ctx.currentTime;this.lessonEnd=this.ctx.currentTime+Math.max(0,72-elapsed);}
 pauseLessonMusic(){this.track='silent';this.lessonEnd=null;}
 stopLessonMusic(){this.track='calm';this.lessonEnd=null;}
 countBeat(){if(this.enabled&&this.ctx)this.note(880,this.ctx.currentTime,.12,.35);}
 noise(time,duration,volume,frequency){if(!this.noiseBuffer){this.noiseBuffer=this.ctx.createBuffer(1,this.ctx.sampleRate,this.ctx.sampleRate);const data=this.noiseBuffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;}const source=this.ctx.createBufferSource(),filter=this.ctx.createBiquadFilter(),gain=this.ctx.createGain();source.buffer=this.noiseBuffer;filter.type='highpass';filter.frequency.value=frequency;gain.gain.setValueAtTime(volume,time);gain.gain.exponentialRampToValueAtTime(.001,time+duration);source.connect(filter);filter.connect(gain);gain.connect(this.master);source.start(time);source.stop(time+duration+.01);}
 kick(time){const osc=this.ctx.createOscillator(),gain=this.ctx.createGain();osc.frequency.setValueAtTime(145,time);osc.frequency.exponentialRampToValueAtTime(45,time+.13);gain.gain.setValueAtTime(.75,time);gain.gain.exponentialRampToValueAtTime(.001,time+.22);osc.connect(gain);gain.connect(this.master);osc.start(time);osc.stop(time+.23);}
 danceNote(time,n){
  const bar=Math.floor(n/8),eighth=n%8,section=Math.floor(bar/8)%4;
  const chords=[[48,52,55],[45,48,52],[41,45,48],[43,47,50]],chord=chords[Math.floor(bar/2)%4];
  // Four-on-the-floor, offbeat hats, backbeat claps and a rounded synth bass.
  if(n%2===0)this.kick(time);if(n%4===2){this.noise(time,.14,.24,900);this.noise(time+.018,.09,.13,1300);}if(n%2===1)this.noise(time,.07,.15,6500);
  if(n%2===0)this.note(440*2**((chord[0]-12+(eighth===6?12:0)-69)/12),time,.27,.5,'triangle');
  if(n%4===1)chord.forEach(m=>this.note(440*2**((m+12-69)/12),time,.35,.10,'triangle'));
  const motifs=[[72,76,79,0,76,74,72,0],[69,72,76,0,79,76,72,0],[69,72,77,0,76,72,69,0],[67,71,74,79,77,74,71,0]];
  let midi=motifs[Math.floor(bar/2)%4][eighth];if(section===2&&eighth%2===0&&midi)midi+=12;
  if(this.track==='lesson'&&bar>=34){midi=[72,0,76,0,79,0,84,0][eighth];}
  if(midi){const freq=440*2**((midi-69)/12);this.note(freq,time,.32,.30,'sine');this.note(freq*2,time,.16,.07,'sine');}
  if(bar%4===3&&eighth===7)this.noise(time,.08,.17,2500);
 }
 chime(){if(this.enabled&&this.ctx){[523.25,659.25,783.99].forEach((f,i)=>this.note(f,this.ctx.currentTime+i*.1,.6,.7));}}
 stopVoice(){this.voiceToken++;if(this.voice){this.voice.pause();this.voice=null;}window.speechSynthesis?.cancel();this.onSpeaking(null);}
 async speak(id,text,who='plyukh'){this.stopVoice();if(!this.enabled)return;const token=this.voiceToken;this.onSpeaking(who);const audio=new Audio(`${base}audio/${id}.mp3`);audio.volume=.9;this.voice=audio;const finish=()=>{if(token===this.voiceToken){this.voice=null;this.onSpeaking(null);}};audio.onended=finish;audio.onerror=()=>{if(token!==this.voiceToken)return;const u=new SpeechSynthesisUtterance(text);u.lang='ru-RU';u.rate=.9;u.pitch=who==='bip'?1.2:1.1;u.onend=finish;u.onerror=finish;window.speechSynthesis?.speak(u);};try{await audio.play();}catch(e){if(token===this.voiceToken)finish();}}
}
