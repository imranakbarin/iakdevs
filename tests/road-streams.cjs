// Run with node tests/road-streams.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const traffic = vm.runInNewContext(['scene-motion','road-traffic']
  .map(name => fs.readFileSync(path.join(__dirname,'../assets',name+'.js'),'utf8'))
  .join('\n')+'\nRoadTraffic');
for (const speed of [21,42,84]) {
  let passes=0, peak=0;
  for (let seed=1; seed<=8; seed++) {
    traffic.reset(0,seed);
    const motion={x:1,v:0};
    let camera=0, last='', parked=false;
    for (let i=0; i<9000; i++) {
      const prev=camera;
      camera=traffic.drive(1/30,camera,parked?0:speed,true,motion,parked?speed:0);
      if (parked) assert.equal(camera,prev);
      const t=traffic.snapshot(camera);
      if (i>=8500 && t.state==='follow') parked=true;
      if (t.state==='passing' && last!==t.state) passes++;
      last=t.state;
      peak=Math.max(peak,t.cars.length);
      for (const c of t.cars) {
        if (Math.abs(c.lane-t.lane)<.51) assert.ok(Math.abs(c.distance-36/.905)>12);
        for (const b of t.cars) {
          if (c.id!==b.id && b.front===c.front) assert.ok(Math.abs(c.s-b.s)>160);
        }
      }
    }
    assert.ok(parked);
  }
  assert.ok(passes>0 && peak>=3 && peak<=6);
  console.log({speed,passes,peak});
}
traffic.reset(0,1);
traffic.drive(1,0,0,true,{x:0,v:0},42);
const before=traffic.snapshot(0).cars[0];
traffic.drive(1,0,0,true,{x:0,v:0},42);
assert.ok(traffic.snapshot(0).cars.find(c=>c.id===before.id).s>before.s);
