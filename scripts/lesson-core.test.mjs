import assert from 'node:assert/strict';
import {LessonRound,LESSON_SEQUENCE,COUNTDOWN_MS,LESSON_MS} from '../src/lesson-core.js';
const fixtures={up:{label:'up',angles:[2.8,-2.8],features:[.6,-1.7,-.6,-1.7]},side:{label:'side',angles:[1.57,-1.57],features:[1.7,0,-1.7,0]},down:{label:'down',angles:[.1,-.1],features:[.15,1.7,-.15,1.7]}};
function run(mode,observation){const r=new LessonRound();r.start(0,mode);for(let t=0;t<=COUNTDOWN_MS+LESSON_MS;t+=100){r.tick(t);if(r.state==='running')r.observe(observation(r,t),t);}return r;}
const perfect=run('camera',r=>fixtures[LESSON_SEQUENCE[r.stepIndex]]);
assert.equal(perfect.result.passed,true);assert.deepEqual(perfect.trainCounts,{up:4,side:4,down:4});assert.deepEqual(perfect.verifyCounts,{up:2,side:2,down:2});
const absent=run('camera',()=>null);assert.equal(absent.result.passed,false);assert.deepEqual(absent.trainCounts,{up:0,side:0,down:0});
const staticPose=run('camera',()=>fixtures.side);assert.equal(staticPose.result.passed,false);assert.equal(staticPose.trainCounts.up,0);
const demo=run('demo',r=>fixtures[LESSON_SEQUENCE[r.stepIndex]]);assert.equal(demo.result.passed,false);assert.deepEqual(demo.trainCounts,{up:0,side:0,down:0});
const wrongValidation=run('camera',r=>r.stepIndex<12?fixtures[LESSON_SEQUENCE[r.stepIndex]]:fixtures.up);assert.equal(wrongValidation.result.passed,false);assert.deepEqual(wrongValidation.verifyCounts,{up:2,side:0,down:0});
const frozen=run('camera',r=>r.stepIndex<12?fixtures[LESSON_SEQUENCE[r.stepIndex]]:{label:LESSON_SEQUENCE[r.stepIndex],angles:[0,0],features:[8,8,8,8]});assert.equal(frozen.result.passed,false);assert.deepEqual(frozen.verifyCounts,{up:0,side:0,down:0});
const pause=new LessonRound();pause.start(0);pause.tick(6000);pause.pause(6000);pause.tick(90000);assert.equal(pause.elapsed,1000);assert.equal(pause.state,'paused');pause.resume(90000);pause.tick(91000);assert.equal(pause.elapsed,2000);assert.equal(pause.stepIndex,0);
const skipped=new LessonRound();skipped.start(0);skipped.tick(100000);assert.equal(skipped.result.passed,false);
console.log('PASS: independent validation, missing/wrong/stale poses, demonstration, pause and skipped time.');
