import assert from 'node:assert/strict';
import {bindMapPointers,zoomCamera} from '../dist/map-gestures.js';

globalThis.window=new EventTarget();
const canvas=new EventTarget();
const camera={x:24,y:-20,s:2};
const captures=[],taps=[],hovers=[];
const left=13,top=49;
canvas.getBoundingClientRect=()=>({left,top});
canvas.setPointerCapture=id=>captures.push(id);
bindMapPointers(canvas,{
  getCamera:()=>camera,draw:()=>{},tap:(x,y)=>taps.push([x,y]),
  hover:(x,y)=>hovers.push([x,y]),clearHover:()=>{}
});
function send(type,id,x,y,kind='touch',button=0){
  const event=Object.assign(new Event(type,{cancelable:true}),{pointerId:id,pointerType:kind,button,clientX:x+left,clientY:y+top});
  canvas.dispatchEvent(event);
  return event;
}
const down=(...args)=>send('pointerdown',...args);
const move=(...args)=>send('pointermove',...args);
const up=(...args)=>send('pointerup',...args);
const snapshot=()=>({...camera});
const world=(x,y)=>[(x-camera.x)/camera.s,(y-camera.y)/camera.s];

const initial=snapshot();
assert.ok(down(8,70,100).defaultPrevented,'touch must not synthesize a mouse press that steals district focus');
down(3,170,100);
const anchor=world(120,100);
move(3,270,120);move(8,70,120);
assert.equal(camera.s,4);
assert.deepEqual(world(170,120),anchor,'initial world point follows the moving midpoint');
down(7,350,250);
const beforeThird=snapshot();
move(7,370,270);
assert.deepEqual(camera,beforeThird,'a third finger does not move the active pair');
up(8,70,120);
assert.deepEqual(camera,beforeThird,'changing the active pair must not jump');
send('pointercancel',7,0,0);
move(3,275,130);up(3,275,130);
assert.deepEqual(camera,{x:beforeThird.x+5,y:beforeThird.y+10,s:4});
assert.deepEqual(taps,[],'lifting after zoom must not open a place');

// A regular tap works immediately after a pinch, even with a little finger jitter.
down(9,110,130);move(9,112,132);up(9,112,132);
assert.deepEqual(taps,[[112,132]]);
Object.assign(camera,initial);
down(1,0,0);down(2,100,0);
move(2,50,0);
assert.equal(camera.s,1,'pinch in');
move(2,3,0);assert.equal(camera.s,0.5);
move(2,3000,0);assert.equal(camera.s,21);
const limited=snapshot();
send('lostpointercapture',1,0,0);
move(2,3009,7);
assert.deepEqual(camera,{x:limited.x+9,y:limited.y+7,s:21});
up(2,3009,7);
send('lostpointercapture',2,0,0);
assert.equal(taps.length,1);

// No motion at all with two fingers is still a gesture, and overlapping fingers stay finite.
Object.assign(camera,initial);
down(4,20,20);down(5,20,20);
move(5,30,20);move(5,40,20);assert.equal(camera.s,4);
up(5,40,20);up(4,20,20);
down(4,20,20);down(5,80,20);up(4,20,20);up(5,80,20);
assert.equal(taps.length,1);
down(4,10,10);window.dispatchEvent(new Event('blur'));up(4,10,10);
assert.equal(taps.length,1);

// Mouse hover, tap, drag and the wheel/button zoom transform share the production code.
Object.assign(camera,initial);
move(1,9,12,'mouse');assert.deepEqual(hovers,[[9,12]]);
assert.equal(down(1,10,15,'mouse').defaultPrevented,false);
up(1,10,15,'mouse');
assert.deepEqual(taps.at(-1),[10,15]);
down(1,10,15,'mouse');up(1,35,42,'mouse');
assert.deepEqual(camera,{x:49,y:7,s:2});
assert.equal(taps.length,2);
const fixed=world(45,75);
zoomCamera(camera,camera,{x:45,y:75},{x:45,y:75},1.3);
assert.equal(camera.s,2.6);
assert.ok(world(45,75).every((coordinate,i)=>Math.abs(coordinate-fixed[i])<1e-9));
assert.deepEqual(captures.slice(0,3),[8,3,7]);
console.log('Verified pinch anchoring, both zoom limits, finger handoff, cancellation, taps and mouse navigation.');
