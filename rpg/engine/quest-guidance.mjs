import { questPrerequisitesMet } from './world-presentation.mjs';
import { createMain01PrintworkState, main01PrintworkStage } from './v47-printwork.mjs';
import { MAIN01_PURSUIT_CHECKPOINTS, MAIN01_PURSUIT_LIMIT } from './v47-main01-pursuit.mjs';

const propsOf = object => Object.fromEntries((object?.properties ?? []).map(item => [item.name, item.value]));
const tileOf = object => ({ x: Math.floor(object.x / 16), y: Math.floor(object.y / 16) });
const distance = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export function questRosterTargetHostId(guidance) {
  return guidance?.requiredHostId ?? (guidance?.target?.kind === 'npc' ? guidance.target.npcId ?? null
    : ['POSSESS', 'SWITCH'].includes(guidance?.taskType) ? guidance.hostId ?? null : null);
}
export function resolveGuidedPossessionInteraction(guidance, nearby = []) {
  if (!['POSSESS', 'SWITCH'].includes(guidance?.taskType))
    return { applicable: false, targetHostId: null, target: null, waiting: false };
  const targetHostId = questRosterTargetHostId(guidance);
  if (!targetHostId) return { applicable: false, targetHostId: null, target: null, waiting: false };
  const target = nearby.find(item => item.type === 'npc' && propsOf(item).hostId === targetHostId) ?? null;
  return { applicable: true, targetHostId, target, waiting: !target };
}
const questLabel = quest => quest?.socialChain ? `이웃 연쇄 · ${quest.titleKo}` : quest?.titleKo;
const DIRECTIONS = [{ id: 'left', dx: -1, dy: 0, ko: '왼쪽' }, { id: 'right', dx: 1, dy: 0, ko: '오른쪽' }, { id: 'up', dx: 0, dy: -1, ko: '위' }, { id: 'down', dx: 0, dy: 1, ko: '아래' }];

function walkPath(state, map, target, { radius = 1, targetHostId = null, ignoreResidents = false } = {}) {
  if (!map || !target) return null;
  const actor = state.player.embodiment ? state.hosts[state.player.embodiment] : state.player;
  const start = actor?.position;
  if (!start) return null;
  const collision = map.layers?.find(layer => layer.name === 'Collision');
  if (distance(start, target) <= radius) return [];
  if(!collision?.data)return null;
  const {width,height}=map, count=width*height;
  // Store a single incoming direction per cell, then reconstruct only the winning path.
  const via=new Uint8Array(count), queue=new Int32Array(count);
  if(!ignoreResidents)for(const person of Object.values(state.hosts)){
    if(person.historicalAliveAndPresent && person.mapId===map.mapId && person.id!==state.player.embodiment && person.id!==targetHostId)
      via[person.position.y*width+person.position.x]=255;
  }
  const origin=start.y*width+start.x;
  queue[0]=origin;via[origin]=255;
  for(let head=0,tail=1;head<tail;head++){
    const at=queue[head], x=at%width,y=Math.floor(at/width);
    if(Math.abs(x-target.x)+Math.abs(y-target.y)<=radius){
      const path=[];
      for(let cursor=at;cursor!==origin;){
        const d=DIRECTIONS[via[cursor]-1];
        path.push(d);cursor-=d.dy*width+d.dx;
      }
      return path.reverse();
    }
    for(let i=0;i<DIRECTIONS.length;i++){
      const nx=x+DIRECTIONS[i].dx,ny=y+DIRECTIONS[i].dy,idx=ny*width+nx;
      if(nx<0||ny<0||nx>=width||ny>=height||via[idx]||collision.data[idx]!==0)continue;
      via[idx]=i+1;queue[tail++]=idx;
    }
  }
  if (ignoreResidents) return null;
  const crowdFallback = walkPath(state, map, target, { radius, targetHostId, ignoreResidents: true });
  if (crowdFallback) crowdFallback.crowdFallback = true;
  return crowdFallback;
}
// Movement assistance uses the same collision-aware route as the notebook.
// It returns one real step; the caller must re-plan after the world advances.
export function nextGuidedWalkStep(state, map, target) {
  if (!target || target.mapId !== map?.mapId || state.world.currentMapId !== map.mapId)
    return { status: 'UNAVAILABLE', direction: null };
  const path = walkPath(state, map, target, {
    radius: target.kind === 'npc' ? 2 : target.kind==='ground'?0:1, targetHostId: target.npcId ?? null,
  });
  if (!path) return { status: 'BLOCKED', direction: null };
  return path.length ? { status: 'WALKING', direction: path[0].id }
    : { status: 'ARRIVED', direction: null };
}
function pathKo(path) {
  if (!path?.length) return '목적지 곁에 있습니다.';
  const groups = [];
  for (const direction of path) {
    const last = groups.at(-1);
    if (last?.id === direction.id) last.count++;
    else groups.push({ id: direction.id, ko: direction.ko, count: 1 });
  }
  return `${groups.map(item => `${item.ko} ${item.count}칸`).join(' → ')} 이동한 뒤 E를 누르세요.${path.crowdFallback ? ' 사람이 길을 막으면 한 번 더 이동해 길을 비켜 주세요.' : ''}`;
}

function mapAccessFailure(map, host, date) {
  if (!host) return null;
  const access = map?.metadata?.access;
  if (access) {
    const explicitlyAllowed = Array.isArray(access.allowedCharacterIds) && access.allowedCharacterIds.includes(host.id);
    if (Array.isArray(access.allowedCharacterIds) && !explicitlyAllowed) return 'host_lacks_access';
    if (Array.isArray(access.allowedEstates) && !access.allowedEstates.includes(host.socialEstate) && !explicitlyAllowed) return 'host_lacks_access';
  }
  if (date && ((map.metadata?.validFrom && date < map.metadata.validFrom)
    || (map.metadata?.validTo && date > map.metadata.validTo))) return 'map_out_of_date';
  return null;
}

function openingHint(map, state) {
  const access = map?.metadata?.access;
  if (!Number.isInteger(access?.opensMinute) || !Number.isInteger(access?.closesMinute)) return null;
  const now = ((state.world.clockMinutes % 1440) + 1440) % 1440;
  const open = access.opensMinute <= access.closesMinute
    ? now >= access.opensMinute && now < access.closesMinute
    : now >= access.opensMinute || now < access.closesMinute;
  if (open) return null;
  const hour = String(Math.floor(access.opensMinute / 60)).padStart(2, '0');
  const minute = String(access.opensMinute % 60).padStart(2, '0');
  return `문은 닫혀 있습니다. 출구에 도착해 E를 누르면 ${hour}:${minute}까지 기다릴 수 있습니다.`;
}

function routeFrom(startMapId, targetMapId, host, maps, date) {
  if (startMapId === targetMapId) return [];
  const queue = [[startMapId, []]], visited = new Set([startMapId]);
  while (queue.length) {
    const [mapId, path] = queue.shift(), map = maps[mapId];
    for (const exit of map?.layers?.find(layer => layer.name === 'Interactions')?.objects ?? []) {
      if (exit.type !== 'map-exit') continue;
      const props = propsOf(exit), nextId = props.targetMapId;
      if (!maps[nextId] || visited.has(nextId) || (host && (!host.allowedMaps.includes(nextId)
        || mapAccessFailure(maps[nextId], host, date)))) continue;
      if (props.requiredHostId && (!host || props.requiredHostId !== host.id)) continue;
      if (!host && props.publicAccess === false) continue;
      const nextPath = [...path, { mapId, objectId: exit.id, name: exit.name, x: tileOf(exit).x, y: tileOf(exit).y, targetMapId: nextId }];
      if (nextId === targetMapId) return nextPath;
      visited.add(nextId); queue.push([nextId, nextPath]);
    }
  }
  return null;
}

function findSource(sourceId, host, maps, currentMapId) {
  const found = [];
  for (const [mapId, map] of Object.entries(maps)) {
    if (host && !host.allowedMaps.includes(mapId)) continue;
    for (const object of map.layers?.find(layer => layer.name === 'Interactions')?.objects ?? []) {
      const props = propsOf(object);
      if (props.sourceId !== sourceId) continue;
      found.push({ mapId, objectId: object.id, name: object.name, x: tileOf(object).x, y: tileOf(object).y,
        availableChapterId: props.availableChapterId ?? null, availableDate: props.availableDate ?? null });
    }
  }
  return found.sort((a, b) => Number(b.mapId === currentMapId) - Number(a.mapId === currentMapId))[0] ?? null;
}

function destination({ state, maps, host, target }) {
  if (!target) return { target: null, route: [], blocked: true, blockedReasonKo: '목적지 기록을 찾지 못했습니다.' };
  const targetMap = maps[target.mapId];
  const accessFailure = mapAccessFailure(targetMap, host, state.world.date);
  if (accessFailure) return { target: null, route: [], blocked: true,
    blockedReasonKo: accessFailure === 'map_out_of_date' ? '이 장소는 현재 날짜에 열려 있지 않습니다.' : `현재 인물은 ${targetMap?.metadata.displayNameKo ?? target.mapId}에 들어갈 수 없습니다. 수첩에서 가능한 인물을 확인하세요.` };
  const path = routeFrom(state.world.currentMapId, target.mapId, host, maps, state.world.date);
  if (path === null) return { target: null, route: [], blocked: true, blockedReasonKo: `현재 인물은 ${maps[target.mapId]?.metadata.displayNameKo ?? target.mapId}에 갈 수 없습니다. 몸을 놓아주고 출입할 수 있는 인물을 찾아보세요.` };
  if (path.length) {
    const exitTarget = path[0], exitMap = maps[exitTarget.mapId];
    const directions = walkPath(state, exitMap, exitTarget, { radius: 1 });
    if (!directions) return { target: null, route: path, blocked: true, blockedReasonKo: '출구까지 갈 수 있는 길을 찾지 못했습니다.' };
    return { target: { ...exitTarget, kind: 'exit', finalMapId: target.mapId }, route: path, walkDirections: directions, blocked: false,
      placeKo: maps[target.mapId]?.metadata.displayNameKo ?? target.mapId, openingHint: openingHint(targetMap, state) };
  }
  const objectMap = maps[target.mapId], directions = walkPath(state, objectMap, target, { radius: target.kind === 'npc' ? 2 : 1, targetHostId: target.npcId });
  if (!directions) return { target: null, route: [], blocked: true, blockedReasonKo: '목적지까지 이어지는 걸을 수 있는 길이 없습니다.' };
  return { target: { ...target, kind: target.kind ?? 'object' }, route: [], walkDirections: directions, blocked: false,
    placeKo: maps[target.mapId]?.metadata.displayNameKo ?? target.mapId, openingHint: openingHint(targetMap, state) };
}

export function guideToResident({ state, maps, hostCards, targetHostId }) {
  const person = state?.hosts?.[targetHostId];
  const actorCard = hostCards.find(card => card.id === state?.player?.embodiment) ?? null;
  if (!person?.historicalAliveAndPresent || !maps?.[person.mapId]) return { target: null, route: [], blocked: true, blockedReasonKo: '질문할 인물의 위치를 확인할 수 없습니다.' };
  const target = { mapId: person.mapId, kind: 'npc', npcId: person.id, x: person.position.x, y: person.position.y };
  const place = destination({ state, maps, host: actorCard, target });
  if (place.blocked && actorCard) {
    const publicPlace = destination({ state, maps, host: null, target });
    if (!publicPlace.blocked) return { ...publicPlace, target: null, requiresRelease: true, blocked: false,
      howKo: `현재 몸으로는 이 인물에게 갈 수 없습니다. 몸을 놓아준 뒤 관찰자의 길을 이용해 이동하세요. ${publicPlace.howKo ?? pathKo(publicPlace.walkDirections)}` };
  }
  if (place.blocked) return place;
  return { ...place, howKo: `${pathKo(place.walkDirections)}${place.target?.kind === 'exit' ? ' 출구를 지나 표시된 구역으로 가세요.' : ' 인물 곁에서 말을 거세요.'}` };
}

export function guideToMapObject({ state, maps, host, mapId, object }) {
  const target = { mapId, objectId: object.id, name: object.name, ...tileOf(object), kind: 'object' };
  const place = destination({ state, maps, host, target });
  return { ...place, howKo: place.blocked ? place.blockedReasonKo
    : `${pathKo(place.walkDirections)} ${place.target.kind === 'exit' ? '표시된 출구로 나가세요.' : '문 곁에서 E를 누르거나 살펴보기를 누르세요.'}`.trim() };
}

export function formatMissionActionKo(guidance, fallback = '') {
  const action = guidance?.actionKo ?? fallback;
  const place = guidance?.placeKo?.trim();
  return place && !action.includes(place) ? `${action} · ${place}` : action;
}

export function questChoiceProgress(quest, ledger = []) {
  const completed = ledger.filter(entry => entry.questId === quest.id
    && ['HISTORICAL_ACTION', 'LITERARY_ACTION'].includes(entry.eventType)).length;
  const totalSteps = quest.actions?.length ? 1 : 0;
  return { completedSteps: Math.min(completed, totalSteps), totalSteps: Math.max(1, totalSteps) };
}

export function resolveQuestGuidance({ state, quests, maps, hostCards }) {
  if (state.endingId) return { taskType: 'COMPLETE', actionKo: '기록을 읽고 새로 시작하세요', reasonKo: '이번 기록은 끝났습니다.', howKo: '새 기록 시작을 누르세요.', target: null, progress: { completedSteps: 1, totalSteps: 1 }, known: true, blocked: false };
  const mapId = state.world.currentMapId, map = maps[mapId];
  const embodied = state.player.embodiment ? state.hosts[state.player.embodiment] : null;
  const host = embodied ? hostCards.find(card => card.id === embodied.id) : null;
  if (!host) {
    const availableQuests = quests.filter(item => item.chapterId === state.world.chapterId && (!item.date || item.date <= state.world.date)
      && (!item.requiresLivingEventId || state.world.livingEventStates?.[item.requiresLivingEventId]?.status === 'ACTIVE')
      && state.quests[item.id]?.status !== 'resolved' && questPrerequisitesMet(state, item)).sort((a,b)=>(a.date??'').localeCompare(b.date??''));
    const observerQuest = availableQuests.find(item => item.entry?.mapId === mapId) ?? availableQuests[0];
    const eligibleIds = observerQuest ? new Set(observerQuest.actions.flatMap(action => action.hostIds)) : null;
    const people=Object.values(state.hosts).filter(person=>person.historicalAliveAndPresent&&(!eligibleIds||eligibleIds.has(person.id)));
    const routes=new Map(), exits=new Map();
    let next, best=Infinity;
    // A reachable local resident always outranks a trip through another district.
    for(const local of [true,false]){
      if(!local&&best<1000)break;
      for(const person of people){
        if((person.mapId===mapId)!==local)continue;
        const card=hostCards.find(item=>item.id===person.id);
        if(!card)continue;
        if(!routes.has(person.mapId))routes.set(person.mapId,routeFrom(mapId,person.mapId,null,maps,state.world.date));
        const route=routes.get(person.mapId);
        if(!route||route.length*1000>=best)continue;
        if(local&&distance(person.position,state.player.position)-2>=best)continue;
        if(!local&&!exits.has(route[0].objectId))exits.set(route[0].objectId,walkPath(state,map,route[0],{radius:1}));
        const walkDirections=local?walkPath(state,map,person.position,{radius:2,targetHostId:person.id}):exits.get(route[0].objectId);
        if(!walkDirections)continue;
        const cost=route.length*1000+walkDirections.length;
        if(cost<best){next={person,card,route,walkDirections};best=cost;}
      }
    }
    const traveling = Boolean(next?.route.length);
    const immediate = traveling ? { ...next.route[0], kind: 'exit' } : next ? { mapId, kind: 'npc', npcId: next.person.id, x: next.person.position.x, y: next.person.position.y } : null;
    const walkDirections = next?.walkDirections ?? null;
    const targetPlace = traveling ? maps[next.person.mapId]?.metadata.displayNameKo : map.metadata.displayNameKo;
    return { questId: observerQuest?.id ?? null, phaseId: 'choose-host', hostId: next?.person.id ?? null, taskType: traveling ? 'TRAVEL' : next ? 'POSSESS' : 'TRAVEL',
      questTitleKo: questLabel(observerQuest) ?? '먼저 한 사람의 시야로', actionKo: !next ? '가까운 사람을 찾아보세요' : traveling ? `${next.route[0].name}으로 가서 ${next.card.displayNameKo}를 만나세요` : `${next.card.displayNameKo}에게 다가가 살펴보세요`,
      reasonKo: next ? observerQuest ? `${observerQuest.titleKo}은(는) ${next.card.displayNameKo}가 맡을 수 있습니다.` : `${next.card.displayNameKo}의 일과 아는 것을 직접 확인할 수 있습니다.` : '이 거리에서 만날 수 있는 사람을 찾고 있습니다.',
      howKo: traveling ? `${pathKo(walkDirections)} 관찰자는 공개된 길을 이용할 수 있습니다.` : pathKo(walkDirections),
      placeKo: targetPlace, target: immediate,
      progress: { completedSteps: 0, totalSteps: 1 }, known: Boolean(next), blocked: !next, blockedReasonKo: next ? null : '지금 만날 수 있는 인물이 없습니다.' };
  }

  const candidates = quests.filter(quest => (quest.realmId || quest.chapterId?.startsWith('LITERARY_'))
    ? state.world.activeRealm?.id === (quest.realmId ?? quest.chapterId)
    : quest.chapterId === state.world.chapterId)
    .sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''));
  const playableCandidates = candidates.filter(item => (!item.date || item.date <= state.world.date)
    && (!item.requiresLivingEventId || state.world.livingEventStates?.[item.requiresLivingEventId]?.status === 'ACTIVE')
    && state.quests[item.id]?.status !== 'resolved' && questPrerequisitesMet(state, item));
  const linkedLifeStage = playableCandidates.find(item => item.lifeChain
    && item.actions?.some(action => action.hostIds.includes(host.id))
    && (state.world.lifeChains?.[item.lifeChain.id]
      || (item.lifeChain.previousQuestId && state.quests[item.lifeChain.previousQuestId]?.status === 'resolved')
      || candidates.some(anchor => !anchor.lifeChain && anchor.entry?.mapId === item.entry?.mapId
        && anchor.entry?.objectId === item.entry?.objectId && state.quests[anchor.id]?.status === 'resolved')));
  // A resident who belongs to a later stage of a personal chain should be
  // directed to the next stage owner, instead of receiving an unrelated
  // fallback campaign objective that makes the chain look broken.
  const lockedChain = candidates.find(item => item.lifeChain
    && item.actions?.some(action => action.hostIds.includes(host.id))
    && state.quests[item.id]?.status !== 'resolved'
    && (!item.date || item.date <= state.world.date)
    && !questPrerequisitesMet(state, item));
  if (lockedChain) {
    const chain = candidates.filter(item => item.lifeChain?.id === lockedChain.lifeChain.id);
    const nextStage = chain.find(item => state.quests[item.id]?.status !== 'resolved' && questPrerequisitesMet(state, item))
      ?? chain.find(item => state.quests[item.id]?.status !== 'resolved');
    const ownerId = nextStage?.actions?.flatMap(action => action.hostIds).find(id => id !== host.id);
    const owner = ownerId ? state.hosts[ownerId] : null;
    const ownerCard = hostCards.find(item => item.id === ownerId);
    if (owner && ownerCard && owner.historicalAliveAndPresent) {
      const route = routeFrom(mapId, owner.mapId, embodied, maps, state.world.date);
      if (route?.length) {
        const exit = route[0], exitMap = maps[exit.mapId];
        const directions = walkPath(state, exitMap, exit, { radius: 1 });
        if (directions) return { questId: nextStage.id, phaseId: 'life-chain-switch', hostId: owner.id,
          questTitleKo: `${nextStage.socialChain ? '이웃 연쇄 · ' : ''}${lockedChain.lifeChain.titleKo} · ${nextStage.lifeChain.stage}/${nextStage.lifeChain.stageCount}`,
          taskType: 'TRAVEL', actionKo: `${ownerCard.displayNameKo}가 있는 ${maps[owner.mapId]?.metadata.displayNameKo}로 가세요`,
          reasonKo: `이 연속 퀘스트는 ${ownerCard.displayNameKo}의 선택에서 시작합니다. 앞 단계를 마치면 다음 사람의 일이 열립니다.`,
          howKo: `${pathKo(directions)} 현재 몸이 통과할 수 있는 길입니다.`, placeKo: `${maps[owner.mapId]?.metadata.displayNameKo}로 가는 길`,
          target: { ...exit, kind: 'exit', finalMapId: owner.mapId }, route, progress: { completedSteps: 0, totalSteps: chain.length }, known: true, blocked: false };
      }
      if (owner.mapId === mapId) {
        const directions = walkPath(state, map, owner.position, { radius: 2, targetHostId: owner.id });
        if (directions) return { questId: nextStage.id, phaseId: 'life-chain-switch', hostId: owner.id,
          questTitleKo: `${nextStage.socialChain ? '이웃 연쇄 · ' : ''}${lockedChain.lifeChain.titleKo} · ${nextStage.lifeChain.stage}/${nextStage.lifeChain.stageCount}`,
          taskType: 'SWITCH', actionKo: `${ownerCard.displayNameKo}에게 몸을 맡기세요`,
          reasonKo: `이 연속 퀘스트는 ${ownerCard.displayNameKo}의 선택에서 시작합니다. 앞 단계를 마치면 다음 사람의 일이 열립니다.`,
          howKo: `${pathKo(directions)} 가까이서 E를 눌러 살펴보세요.`, placeKo: maps[mapId].metadata.displayNameKo,
          target: { mapId, kind: 'npc', npcId: owner.id, ...owner.position }, progress: { completedSteps: 0, totalSteps: chain.length }, known: true, blocked: false };
      }
    }
  }
  const canHostQuest = item => item.actions?.some(action => action.hostIds.includes(host.id));
  const quest = linkedLifeStage ?? playableCandidates.find(item => item.entry?.mapId === mapId && canHostQuest(item))
    ?? playableCandidates.find(canHostQuest) ?? playableCandidates[0];
  if (!quest) {
    const nextDateQuest = candidates.find(item => item.date > state.world.date && state.quests[item.id]?.status !== 'resolved');
    return { questId: null, hostId: host.id, questTitleKo: '오늘 맡은 일', taskType: nextDateQuest ? 'WAIT' : 'COMPLETE',
      actionKo: nextDateQuest ? `${Number(nextDateQuest.date.slice(5,7))}월 ${Number(nextDateQuest.date.slice(8,10))}일 자료가 올 때까지 기다리세요` : '오늘 맡은 기록을 마쳤습니다 · 남은 관점 질문을 골라 보세요',
      reasonKo: nextDateQuest ? '아직 도착하지 않은 자료는 미리 열 수 없습니다.' : `${host.displayNameKo}가 맡은 기록은 끝났습니다. 사건·이념 임무에서 질문을 고르면 다음에 만날 사람과 물을 내용이 표시됩니다.`,
      howKo: nextDateQuest ? '거리와 작업장을 둘러보거나 연표를 이어가세요.' : '질문을 담고 표시된 인물에게 가세요. 가까이서 E를 눌러 빙의한 다음 말 걸기를 누르면 됩니다. 다른 인물의 관점도 들으면 수첩에 비교 메모가 남습니다.', placeKo: map.metadata.displayNameKo,
      target: null, progress: { completedSteps: 0, totalSteps: 0 }, known: true, blocked: false };
  }

  const allowed = (quest.actions ?? []).filter(action => action.hostIds.includes(host.id));
  const entryMapId = quest.entry?.mapId, entryMap = maps[entryMapId];
  const entryObject = entryMap?.layers?.find(layer => layer.name === 'Interactions')?.objects.find(item => item.id === quest.entry?.objectId);
  const entryTarget = entryObject ? { mapId: entryMapId, objectId: entryObject.id, name: entryObject.name, ...tileOf(entryObject), kind: 'object' } : null;
  const progress = questChoiceProgress(quest, state.ledger);
  const chain = quest.lifeChain;
  const chainPrefix = quest.socialChain ? '이웃 연쇄 · ' : '';
  const chainTitle = chain && quest.titleKo.includes(chain.titleKo)
    ? `${chainPrefix}${chain.titleKo} · ${chain.stage}/${chain.stageCount}`
    : chain ? `${chainPrefix}${chain.titleKo} · ${chain.stage}/${chain.stageCount} — ${quest.titleKo}` : questLabel(quest);
  const base = { questId: quest.id, phaseId: state.quests[quest.id]?.status ?? 'open', hostId: host.id, questTitleKo: chainTitle,
    progress, known: true };

  const pursuit = state.world.v47?.main01Pursuit;
  if (quest.id === 'V47_MAIN01_A08' && pursuit?.status === 'ACTIVE') {
    const checkpoint = MAIN01_PURSUIT_CHECKPOINTS[pursuit.nextCheckpoint];
    const checkpointObject = checkpoint && maps['bookshop-lane']?.layers?.find(layer => layer.name === 'Interactions')?.objects
      .find(object => propsOf(object).v47PursuitCheckpoint === checkpoint.id);
    const target = checkpointObject ? { mapId: 'bookshop-lane', objectId: checkpointObject.id,
      name: checkpointObject.name, ...tileOf(checkpointObject), kind: 'object' } : null;
    if (host.id !== 'courier_pavel') return { ...base, hostId: 'courier_pavel', taskType: 'SWITCH',
      actionKo: '파벨의 몸으로 추격을 이어가세요', reasonKo: '소포를 쫓는 동안에는 파벨이 직접 흔적을 찾아야 합니다.',
      howKo: '인물 목록에서 파벨을 선택하세요. 다음 흔적은 ' + (checkpoint?.labelKo ?? '운하 골목') + '에 있습니다.',
      placeKo: maps['bookshop-lane']?.metadata.displayNameKo ?? '책방 골목', target: null, blocked: false };
    if (target) {
      const place = destination({ state, maps, host: embodied, target });
      return { ...base, taskType: place.target?.kind === 'exit' ? 'TRAVEL' : 'INSPECT',
        actionKo: `추격 · ${checkpoint.labelKo}의 흔적 찾기`,
        reasonKo: `남은 시간 ${Math.max(0, MAIN01_PURSUIT_LIMIT - (state.world.clockMinutes - pursuit.startedAtMinute))}분 · ${checkpoint.labelKo}`,
        howKo: `${pathKo(place.walkDirections)} ${place.target?.kind === 'exit' ? '책방 골목으로 들어가세요.' : '금빛 흔적 곁에서 E를 누르세요. 찾으면 다음 장소가 표시됩니다.'}`,
        placeKo: place.placeKo, target: place.target, blocked: place.blocked, blockedReasonKo: place.blockedReasonKo };
    }
  }

  if (!allowed.length) {
    const requiredIds = [...new Set((quest.actions ?? []).flatMap(action => action.hostIds))];
    const questMap = maps[quest.entry?.mapId];
    const accessibleIds = requiredIds.filter(id => {
      const card = hostCards.find(item => item.id === id);
      return card && (!questMap || !mapAccessFailure(questMap, card, state.world.date));
    });
    const recommendedIds = accessibleIds.length ? accessibleIds : requiredIds;
    const available = recommendedIds.map(id => {
      const person = state.hosts[id], directions = person?.mapId === mapId ? walkPath(state, map, person.position, { radius: 2, targetHostId: id }) : null;
      return { person, card: hostCards.find(item => item.id === id), walkDirections: directions };
    })
      .filter(item => item.person?.historicalAliveAndPresent && item.card && item.person.mapId === mapId && item.walkDirections !== null)
      .sort((a,b)=>a.walkDirections.length-b.walkDirections.length)[0];
    const reachableHosts = recommendedIds.map(id => ({ person: state.hosts[id], card: hostCards.find(item => item.id === id) }))
      .filter(item => item.person && item.card && item.person.historicalAliveAndPresent)
      .map(item => {
        const route = routeFrom(mapId,item.person.mapId,embodied,maps,state.world.date), publicRoute = routeFrom(mapId,item.person.mapId,null,maps,state.world.date);
        const walkDirections = route?.length ? walkPath(state, map, route[0], { radius: 1 }) : route ? walkPath(state, map, item.person.position, { radius: 2, targetHostId: item.person.id }) : null;
        return { ...item, route, publicRoute, walkDirections };
      })
      .filter(item => item.route === null || item.walkDirections !== null)
      .sort((a,b)=>((a.route?.length ?? Infinity)*1000+(a.walkDirections?.length ?? Infinity))-((b.route?.length ?? Infinity)*1000+(b.walkDirections?.length ?? Infinity)));
    const futureHost = reachableHosts.find(item => item.route !== null) ?? reachableHosts[0];
    const targetHost = available ?? futureHost;
    const targetAction = targetHost && quest.actions?.find(action => action.hostIds.includes(targetHost.person.id));
    const targetActionLabel = targetAction?.labelKo ?? quest.objectiveKo ?? quest.titleKo;
    const completionGuide = quest.id === 'V47_MAIN01_PERMISSION'
      ? `인쇄소 작업대에서 7단계를 끝낸 뒤 ‘${targetActionLabel}’를 선택하면 이 목표가 완료됩니다.`
      : `도착해 ‘${targetActionLabel}’를 실행하면 이 목표가 완료됩니다.`;
    if (targetHost && available) return { ...base, requiredHostId: targetHost.person.id, taskType: 'SWITCH', actionKo: `${targetHost.card.displayNameKo}에게 빙의하세요`, reasonKo: `다음에 맡길 일 · ${targetActionLabel}`, howKo: `${pathKo(available.walkDirections)} E로 살펴본 뒤 ‘${targetHost.card.displayNameKo}에게 빙의하기’를 고르세요. ${completionGuide}`, placeKo: map.metadata.displayNameKo, target: { mapId, kind: 'npc', npcId: targetHost.person.id, x: targetHost.person.position.x, y: targetHost.person.position.y }, blocked: false };
    if (targetHost?.person && targetHost.person.mapId !== mapId) {
      const route = targetHost.route ?? routeFrom(mapId, targetHost.person.mapId, embodied, maps, state.world.date);
      if (route?.length && targetHost.walkDirections) return { ...base, requiredHostId: targetHost.person.id, taskType: 'TRAVEL', actionKo: `${targetHost.card.displayNameKo}에게 가세요 · 표시된 출구로 이동하세요`, reasonKo: `다음에 맡길 일 · ${targetActionLabel}`, howKo: `${pathKo(targetHost.walkDirections)} 인물 목록에서 ${targetHost.card.displayNameKo}에게 바로 빙의할 수도 있습니다. 그다음 ${completionGuide}`, placeKo: maps[targetHost.person.mapId]?.metadata.displayNameKo, target: { ...route[0], kind: 'exit', finalMapId: targetHost.person.mapId }, route, blocked: false };
      const publicRoute = targetHost.publicRoute ?? routeFrom(mapId, targetHost.person.mapId, null, maps, state.world.date);
      if (publicRoute?.length) return { ...base, requiredHostId: targetHost.person.id, taskType: 'RELEASE', actionKo: `현재 몸을 놓아주세요`, reasonKo: `다음에 맡길 일 · ${targetActionLabel}`, howKo: `화면의 놓아주기를 누르세요. 관찰자가 되면 공개된 길로 ${targetHost.card.displayNameKo}를 찾아가 몸을 맡기세요. ${completionGuide}`, placeKo: maps[targetHost.person.mapId]?.metadata.displayNameKo, target: null, blocked: false };
    }
    return { ...base, requiredHostId: targetHost?.person?.id ?? null, taskType: 'SWITCH', actionKo: `${targetHost?.card.displayNameKo ?? requiredIds.map(id=>hostCards.find(c=>c.id===id)?.displayNameKo).filter(Boolean).join(' 또는 ')}의 시야로 바꾸세요`, reasonKo: `이 단계는 현재 몸으로 처리할 수 없습니다.`, howKo: '몸을 놓아준 뒤 해당 인물을 찾아가세요. 수첩의 목적지는 허용된 길만 표시합니다.', placeKo: targetHost?.person ? maps[targetHost.person.mapId]?.metadata.displayNameKo : map.metadata.displayNameKo, target: null, blocked: true, blockedReasonKo: '이 인물은 이 기록을 처리할 권한이 없습니다.' };
  }

  const known = new Set([...(embodied.privateKnowledgeIds ?? []), ...(embodied.knownEvidenceIds ?? [])]);
  const requiredSources = action => [...new Set([...(action.requiredKnowledgeIds ?? []), ...(action.requiredKnowledgeId ? [action.requiredKnowledgeId] : [])])];
  const sourceActions = allowed.flatMap(action => requiredSources(action).filter(id => !known.has(id)).map(id => ({ action, id })));
  const feasibleAction = allowed.find(action => requiredSources(action).every(id => known.has(id)));
  if (!feasibleAction && sourceActions.length) {
    const missingSourceId = sourceActions[0].id;
    const source = findSource(missingSourceId, host, maps, mapId);
    if (source) {
      const place = destination({ state, maps, host: embodied, target: source });
      return { ...base, taskType: place.target?.kind === 'exit' ? 'TRAVEL' : 'READ', actionKo: place.target?.kind === 'exit' ? `자료가 있는 ${place.placeKo}로 가세요` : `${source.name}에서 자료를 읽으세요`,
        reasonKo: '이 자료를 읽어야 다음 선택지를 판단할 수 있습니다.', howKo: `${pathKo(place.walkDirections)}${place.target?.kind === 'exit' ? ' 문서를 살펴보세요.' : ' E를 누른 뒤 열린 문서에서 읽기를 선택하세요.'}${place.openingHint ? ` ${place.openingHint}` : ''}`,
        placeKo: place.placeKo, target: place.target, blocked: place.blocked, blockedReasonKo: place.blockedReasonKo, requiredKnowledgeId: missingSourceId };
    }
    const sourceAnywhere = findSource(missingSourceId, null, maps, mapId);
    const alternate = sourceAnywhere && [...new Set(quest.actions.flatMap(action => action.hostIds))]
      .filter(hostId => hostId !== host.id)
      .map(hostId => ({ hostId, person: state.hosts[hostId], card: hostCards.find(item => item.id === hostId),
        action: quest.actions.find(action => action.hostIds.includes(hostId)
          && requiredSources(action).includes(missingSourceId)) }))
      .find(item => item.person?.historicalAliveAndPresent && item.card
        && findSource(missingSourceId, item.card, maps, mapId));
    if (alternate) return { ...base, requiredHostId: alternate.hostId, taskType: 'SWITCH', actionKo: `${alternate.card.displayNameKo}에게 몸을 맡기세요`,
      reasonKo: `${sourceAnywhere.name}을 읽은 뒤 「${alternate.action.labelKo}」를 선택할 수 있습니다.`,
      howKo: `인물 목록에서 ${alternate.card.displayNameKo}를 고른 다음 ${sourceAnywhere.name}이 있는 곳으로 가세요. 자료를 읽고 이 목표로 돌아오면 됩니다.`,
      placeKo: maps[sourceAnywhere.mapId]?.metadata.displayNameKo ?? sourceAnywhere.mapId, target: null, blocked: false };
    return { ...base, taskType: 'READ', actionKo: '필요한 자료를 찾을 수 없습니다',
      reasonKo: '이 선택에 필요한 문서가 지도에 연결되어 있지 않습니다.',
      howKo: '역사 현장에서 다른 목표를 확인할 수 있습니다.', placeKo: map.metadata.displayNameKo,
      target: null, blocked: true, blockedReasonKo: '필요한 자료를 현재 지도에서 찾을 수 없습니다.' };
  }
  if (!entryTarget) return { ...base, taskType: 'COMPLETE', actionKo: '이 사건 자료를 열 수 없습니다', reasonKo: '목표 문서가 지도에 연결되지 않았습니다.', howKo: '수첩에서 다른 인물의 일을 확인하세요.', placeKo: map.metadata.displayNameKo, target: null, blocked: true };
  const place = destination({ state, maps, host: embodied, target: entryTarget });
  if (place.blocked && allowed.length) {
    const alternate = [...new Set(allowed.flatMap(action => action.hostIds))]
      .filter(id => id !== host.id)
      .map(id => ({ id, person: state.hosts[id], card: hostCards.find(item => item.id === id) }))
      .filter(item => item.person?.historicalAliveAndPresent && item.card
        && routeFrom(mapId, item.person.mapId, item.card, maps, state.world.date) !== null
        && !mapAccessFailure(maps[quest.entry.mapId], item.card, state.world.date))
      .sort((a, b) => Number(b.person.mapId === quest.entry.mapId) - Number(a.person.mapId === quest.entry.mapId)
        || a.person.id.localeCompare(b.person.id))[0];
    if (alternate) {
      const action = quest.actions.find(item => item.hostIds.includes(alternate.id));
      return { ...base, hostId: alternate.id, taskType: 'SWITCH',
        actionKo: `${alternate.card.displayNameKo}의 몸으로 진행하세요`,
        reasonKo: `현재 인물은 이 장소에 들어갈 수 없습니다. 이 목표는 ${alternate.card.displayNameKo}도 맡을 수 있습니다.`,
        howKo: `인물 목록에서 ${alternate.card.displayNameKo}를 선택하세요. ${maps[quest.entry.mapId]?.metadata.displayNameKo ?? quest.entry.mapId}에 가서 「${action?.labelKo ?? quest.objectiveKo ?? quest.titleKo}」를 실행하면 이 단계가 끝납니다.`,
        placeKo: maps[quest.entry.mapId]?.metadata.displayNameKo ?? quest.entry.mapId,
        target: null, blocked: false, blockedReasonKo: null };
    }
  }
  const stepAction = place.target?.kind === 'exit' ? '표시된 출구로 이동하세요' : `「${entryTarget.name}」 곁에서 E를 눌러 살펴보세요`;
  if (quest.id === 'V47_MAIN01_PERMISSION' && propsOf(entryObject).v47PuzzleId === 'MAIN01_PRINTWORK') {
    const savedPrintwork = state.world.v47?.printwork;
    const printwork = savedPrintwork?.schemaVersion === 'V47_PRINTWORK_V2' ? savedPrintwork : createMain01PrintworkState();
    const stage = main01PrintworkStage(printwork);
    if (stage) return { ...base, taskType: place.target?.kind === 'exit' ? 'TRAVEL' : 'INSPECT',
      actionKo: `인쇄 작업 ${printwork.step + 1}/7 · ${stage.title}`,
      reasonKo: stage.prompt,
      howKo: `${pathKo(place.walkDirections)} 7단계를 모두 끝낸 뒤 「${feasibleAction.labelKo}」를 선택해 이 목표를 완료하세요.${place.openingHint ? ` ${place.openingHint}` : ''}`,
      placeKo: place.placeKo, target: place.target, blocked: place.blocked, blockedReasonKo: place.blockedReasonKo, actionId: feasibleAction.id };
    return { ...base, taskType: place.target?.kind === 'exit' ? 'TRAVEL' : 'INSPECT',
      actionKo: `${feasibleAction.labelKo} · 인쇄 작업 완료`,
      reasonKo: '인쇄 작업 일곱 단계를 모두 마쳤습니다.',
      howKo: `${pathKo(place.walkDirections)} 「${feasibleAction.labelKo}」를 선택하면 이 목표가 완료됩니다.`,
      placeKo: place.placeKo, target: place.target, blocked: place.blocked, blockedReasonKo: place.blockedReasonKo, actionId: feasibleAction.id };
  }
  return { ...base, taskType: place.target?.kind === 'exit' ? 'TRAVEL' : 'INSPECT', actionKo: stepAction,
    reasonKo: '이 자료를 확인해야 이 사건에서 할 수 있는 선택을 알 수 있습니다.',
    howKo: `${place.target?.kind === 'exit' ? `${pathKo(place.walkDirections)} 인물이 갈 수 있는 곳만 이동합니다.` : pathKo(place.walkDirections)}${place.openingHint ? ` ${place.openingHint}` : ''}`,
    placeKo: place.placeKo, target: place.target, blocked: place.blocked, blockedReasonKo: place.blockedReasonKo, actionId: feasibleAction.id };
}
