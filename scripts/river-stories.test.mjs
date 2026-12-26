import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {riverStories,riverSources} from '../rpg/data/river-stories.mjs';
import {advanceRun,setStage,episodeMaps,freshRun,conclusion} from '../rpg/engine/river-play.mjs';
import {nextGuidedWalkStep} from '../rpg/engine/quest-guidance.mjs';

const ids = new Set(Object.values(riverStories).flatMap(s=>s.steps.map(scene=>scene.map)));
const maps = episodeMaps(Object.fromEntries([...ids].map(id=>[id,JSON.parse(readFileSync(new URL('../rpg/maps/'+id+'.json',import.meta.url)))])));

for (const [id,story] of Object.entries(riverStories)){
  test(id+' · both routes have reachable stops and different conclusions',()=>{
    const results=[];
    for(const branch of [0,-1]){
      let run=freshRun(id,maps);
      for(const [i,scene] of story.steps.entries()){
        assert.ok(riverSources[scene.source]);
        if(scene.chapter)assert.ok(riverSources.crime.chapters[scene.chapter]);
        run.step=i; setStage(run,maps);
        run=JSON.parse(JSON.stringify(run));
        const map=maps[scene.map];
        let steps=0;
        while(true){
          const target={...run.target,mapId:scene.map};
          const result=nextGuidedWalkStep({world:{currentMapId:scene.map},hosts:{},player:{position:run.pos}},map,target);
          if(result.status==='ARRIVED')break;
          assert.ok(++steps<60,scene.task);
          assert.equal(advanceRun(run,map,result.direction),'walk',scene.task);
        }
        Object.assign(run.flags,scene.choices.at(branch).flags);
      }
      results.push(conclusion(run));
    }
    assert.notEqual(...results);
  });
}
test('the patrol can catch a player and reset the chase',()=>{
  const r=freshRun('tune',maps); r.step=1;setStage(r,maps);
  r.guard={...r.pos,x:r.pos.x+2};
  assert.equal(advanceRun(r,maps[r.map],'right'),'caught');
  assert.deepEqual(r.pos,r.origin);assert.equal(r.caught,1);
});
