import { createRenderer } from './engine/renderer.js';
import { ambientConversations } from './data/ambient-conversations.mjs';
import { historicalConversationChoices as getHistoricalConversationChoices } from './data/historical-conversation-choices.mjs';
import { decorateCardsWithEraProfiles } from './engine/era-profiles.mjs';
import { objectIsPresent, questPrerequisitesMet, isActionableInteraction } from './engine/world-presentation.mjs';
import { questChoices, continuationQuest, fixedEventWaitForWitness, europeNewsWaitForReaders, resolveObjectQuest, retainProgressionAction, formatStoryActionGuidanceKo } from './engine/quest-presentation.mjs';
import { questOutcomeSummary } from './engine/quest-outcome-summary.mjs';
import { nextGuidedWalkStep, formatMissionActionKo, guideToMapObject, guideToResident, questRosterTargetHostId, resolveGuidedPossessionInteraction, resolveQuestGuidance } from './engine/quest-guidance.mjs';
import { ownsKeyboardInput, observationText } from './engine/player-presentation.mjs';
import { availableDiscussionQuests, discussionBoardView, discussionFollowUpAfterTurn, discussionPromptsForHost, discussionQuestInstruction, discussionReflectionPromptsForHost, discussionReplyAction, discussionReplyChoices, formatDiscussionQuestTaskKo, formatQueuedDiscussionTaskKo, nextDiscussionInstructionForQuest, resolveQueuedDiscussionPrompt, shouldOpenDiscussionBoard, shouldShowQuestTracker } from './engine/discussion-quests.mjs';
import { dialogueSessionNeedsReconnect, dialogueSpeakerLabel, mayOfferDiscussionPrompt, selectDialogueTurn } from './engine/dialogue-response.mjs';
import { dialogueSceneContext } from './engine/dialogue-context.mjs';
import { attachCityServiceCounters, cityCounterOffers, cityDayJobStatus, performCityDayJobStep, purchaseCityCounterOffer, residentServiceAnswer, residentServiceTopics } from './engine/city-services.mjs';
import { advanceHistoricalSessionTime, beginHistoricalSession, canConcludeHistoricalSession, exitHistoricalSession, historicalParticipantGuide, historicalReplyText, historicalSessionProgressLabelKo, performHistoricalAction, recordHistoricalChoice } from './engine/historical-session.mjs';
import { buildHistoricalSceneLayout } from './engine/historical-scene-layout.mjs';
import { appendApiDiagnostic, clearApiDiagnostics, readApiDiagnostics } from './engine/api-diagnostics.mjs';
import { CITY_PRODUCTS, NEWSPAPER_STORIES, newspaperAssignment, purchaseCityProduct, publishNewspaperIssue, shareSourceWithEditor, readNewspaperIssue, circulateNewspaperIssue, commitSuspiciousAct, resolvePoliceCustody, publishedIssueLabel } from './engine/civic-life.mjs';
import { contextualOpening } from './ai/authored-dialogue.mjs';
import { attachV47StoryObjects, v47StoryQuests } from './data/v47-main-stories.mjs';
import { createMain01PrintworkState, main01PrintworkStage, migrateMain01DistributionState, resolveMain01Printwork } from './engine/v47-printwork.mjs';
import { createMain01TimelineState, main01TimelineSources, main01TimelineStage, resolveMain01Timeline } from './engine/v47-main01-timeline.mjs';
import { campaignForV47StoryProgress, resolveV47StoryEntry, resolveV47StoryMenuEntries, startV47StoryEntry } from './engine/v47-story-entry.mjs';
import { main01PursuitReturnScene, attachMain01PursuitObjects, createMain01PursuitState, MAIN01_PURSUIT_CHECKPOINTS, MAIN01_PURSUIT_LIMIT, reachMain01PursuitCheckpoint, startMain01Pursuit } from './engine/v47-main01-pursuit.mjs';
import { attachMain01StorageShelves, createMain01StorageState, MAIN01_STORAGE_PACKETS, MAIN01_STORAGE_SHELVES, placeMain01StoragePacket } from './engine/v47-main01-storage.mjs';
import { attachV47StoryBeatObjects, toV47StoryQuests } from './data/v47-story-beats.mjs';
import { advanceMain01StoryDialogue, attachMain01ReturnDoors, canReturnToMain01Driver, main01ReturnDoor, main01StoryDialogueAllowsAi, main01StoryDialogueStage, main01StoryDialogueTrack } from './engine/v47-story-dialogue.mjs';
import { v47RoleProfiles } from './data/v47-character-roles.mjs';
import { sourceAvailableOn } from './engine/source-availability.mjs';
import { formatCivicReaction, formatObservedNpcReactions, recentJournalEntries } from './engine/world-reaction-presentation.mjs';
import { advanceStudy, beginExam, buildLifeTimeline, chooseCirclePath, completeLearning, getExamQuestions, selectExamAnswer, submitExam } from './engine/learning-life.mjs';
import './engine/v47-main-stories.js';
import './engine/game-state.js';
const { createInitialState, moveActor, possessHost, possessHostFromRoster, releaseHost, transitionMap, performQuestAction, payRent, saveGame, loadGame, nearTile, knowledgeForHost, recordSourceRead, recordEvidenceRead, captureDialogueStartContext, recordDialogueTurn, recordDiscussionPosition, enterLiteraryRealm, leaveLiteraryRealm, advanceChapter, advanceCampaignDate, advanceWorldTime, resolveEnding, describeHostMoney } = globalThis.V33GameState;

async function fetchRecord(path) {
  const response=await fetch(path);
  if(!response.ok)throw new Error('Missing RPG record '+path);
  return response.json();
}
const packLink=document.querySelector('link[rel="preload"][href="rpg/startup.json"]');
let startupRecords=packLink?await fetchRecord(packLink.href).catch(()=>null):null;
const readJson = async path => startupRecords?.[path] ?? fetchRecord(path);
const [street, shop, chancery, courtyard, marketMap, literaryMap, overcoatMap, policeMap, firstQuest, marketPersonalQuests, source, firstIssue, historicalSources, literarySource, overcoatSource, campaign, publicQuest, europeNewsQuest, circleQuest, letterQuest, literaryQuest, overcoatQuest, sceneObservations, aiScenes, learningExam, learningSourceData, lifeTemplates] = await Promise.all([readJson('./rpg/maps/nevsky.json'), readJson('./rpg/maps/printshop.json'), readJson('./rpg/maps/chancery.json'), readJson('./rpg/maps/courtyard.json'), readJson('./rpg/maps/market-quay.json'), readJson('./rpg/maps/dead-souls.json'), readJson('./rpg/maps/overcoat.json'), readJson('./rpg/maps/police-station.json'), readJson('./rpg/quests/printshop-article.json'), Promise.all(['yard-ledger-1847','laundry-wages-1847','bakery-flour-1847','market-prices-1847','porter-load-1847','coach-fare-1847','warehouse-injury-1847','pavel-missing-parcel-1847','household-privacy-1847','midwife-care-cost-1847','apothecary-limits-1847','apprentice-authorship-1847','bookbinder-damage-1847','scribal-copy-1847','inn-debt-rumor-1847','student-circle-risk-1847','teacher-access-cost-1847','household-tutor-offer-1847','market-theft-1847','noble-status-debt-1847','landlady-rent-commons-1847','water-access-queue-1847','fish-storage-time-1847','warehouse-loss-record-1847','servant-private-warning-1847','guard-entry-bribe-1847','carter-delivery-delay-1847','street-vendor-weather-1847','typesetter-speed-censorship-1847','lodging-reading-income-1847','clerk-alexei-life-1-1847','clerk-alexei-life-2-1847','clerk-alexei-life-3-1847','courier-pavel-life-1-1847','courier-pavel-life-2-1847','courier-pavel-life-3-1847','seamstress-anna-life-1-1847','seamstress-anna-life-2-1847','seamstress-anna-life-3-1847','bookseller-lev-life-1-1847','bookseller-lev-life-2-1847','bookseller-lev-life-3-1847'].map(id => readJson(`./rpg/quests/${id}.json`))), readJson('./rpg/data/khor-kalynych-source.json'), readJson('./rpg/data/sovremennik-1847-issue.json'), readJson('./rpg/data/historical-source-packets.json'), readJson('./rpg/data/dead-souls-source.json'), readJson('./rpg/data/overcoat-source.json'), readJson('./rpg/quests/campaign.json'), readJson('./rpg/quests/public-discourse-1848.json'), readJson('./rpg/quests/europe-news-1848.json'), readJson('./rpg/quests/circle-investigation-1849.json'), readJson('./rpg/quests/circle-letter-1849-may.json'), readJson('./rpg/quests/literary-dead-souls.json'), readJson('./rpg/quests/literary-overcoat.json'), readJson('./rpg/data/scene-observations.json'), readJson('./rpg/ai/scenes.json'), readJson('./rpg/data/learning-exam.json'), readJson('./rpg/data/learning-sources.json'), readJson('./rpg/data/life-simulation.json')]);
const [sourceReaderIndex, caseContextData, discussionQuestData, districtRegistry] = await Promise.all([readJson('./rpg/data/source-reader-index.json'), readJson('./rpg/data/case-contexts.json'), readJson('./rpg/data/discussion-quests.json'), readJson('./rpg/data/city-districts-v36.json')]);
const historicalEvents = (await readJson('./rpg/data/v38-historical-events.json')).events;
const historicalPlay = (await readJson('./rpg/data/historical-scene-play.json')).events;
const historicalConversationChoiceData = await readJson('./rpg/data/historical-conversation-choices.json');
const historicalConversationChoices = (eventId, objectiveId) => getHistoricalConversationChoices(historicalConversationChoiceData, eventId, objectiveId);
const [dostoevskyExecutionQuest, historicalSceneMaps] = await Promise.all([readJson('./rpg/quests/dostoevsky-execution-1849.json'), Promise.all(['fortress-cell','semenovsky-square'].map(async id => [id, await readJson(`./rpg/maps/${id}.json`)]))]);
const [rawCards, eraCharacterRegistry] = await Promise.all([Promise.all(['clerk_alexei','printer_ekaterina','courier_pavel','seamstress_anna','tenant_mikhail','bookseller_lev','senior_clerk_konstantin','reader_darya','editor_sofia','police_sergeant_ivan','yardkeeper_semyon','laundress_mariya','baker_fyodor','market_nadezhda','porter_gavrila','coachman_timofey','housemaid_olga','midwife_avdotya','apothecary_yakov','print_apprentice_stepan','bookbinder_elizaveta','scribal_yuri','innkeeper_irina','student_vasily','teacher_lyubov','minor_noble_andrei','landlady_polina','watercarrier_luka','fishseller_klavdiya','warehouse_pyotr','servant_varvara','junior_guard_sergey','carter_roman','street_vendor_matryona','street_musician_ivan','typesetter_nikita','lodging_tatyana','nekrasov_reconstruction','dostoevsky_1849','literary_chichikov','literary_akaky','literary_petrovich'].map(id => readJson(`./rpg/characters/${id}.json`))), readJson('./data/era_character_registry.json')]);
const raskolnikovMap = await readJson('./rpg/maps/raskolnikov-tavern.json');
const raskolnikovSource = await readJson('./rpg/data/raskolnikov-source.json');
const raskolnikovQuest = await readJson('./rpg/quests/literary-raskolnikov.json');
const [raskolnikovCard, marmeladovCard] = await Promise.all([readJson('./rpg/characters/literary_raskolnikov.json'), readJson('./rpg/characters/literary_marmeladov.json')]);
const v47StoryBeatQuests = toV47StoryQuests();
globalThis.V47MainStories.registerStoryBeats(v47StoryBeatQuests);
const [alyoshaMap, alyoshaSource, alyoshaQuest] = await Promise.all([readJson('./rpg/maps/alyosha-snegiryov-room.json'), readJson('./rpg/data/alyosha-source.json'), readJson('./rpg/quests/literary-alyosha-1879.json')]);
const alyoshaCards = await Promise.all(['literary_alyosha','literary_ilyusha','literary_kolya','literary_snegiryov'].map(id => readJson(`./rpg/characters/${id}.json`)));
const v47ExtraCards = await Promise.all(['panaev_1848','panaeva_1848','sofiya_salon_1848','petrashevsky_1849','antonelli_1849','liprandi_1849','doctor_mikhail_1848'].map(id => readJson(`./rpg/characters/${id}.json`)));
const cards = decorateCardsWithEraProfiles([...rawCards, ...v47ExtraCards, raskolnikovCard, marmeladovCard, ...alyoshaCards], { ...eraCharacterRegistry, runtime_profiles: { ...eraCharacterRegistry.runtime_profiles, ...v47RoleProfiles } });
const expansionMapIds = ['bookshop-lane','canal-road','workyard','bookshop-interior','bakery-interior','inn-interior','sewing-room','communal-room','morskaya-intersection','sofiya-salon'];
const expansionMaps = Object.fromEntries(await Promise.all(expansionMapIds.map(async id => [id, await readJson(`./rpg/maps/${id}.json`)])));
const cityServices = await readJson('./rpg/data/city-services.json');
const maps = { nevsky: street, printshop: shop, chancery, courtyard, 'market-quay': marketMap, 'dead-souls': literaryMap, overcoat: overcoatMap, 'raskolnikov-tavern': raskolnikovMap, 'alyosha-snegiryov-room': alyoshaMap, 'police-station': policeMap, ...expansionMaps, ...Object.fromEntries(historicalSceneMaps) }, hostCards = cards;
attachCityServiceCounters(maps, cityServices);
globalThis.V47MainStories.registerV47Maps(maps);
attachV47StoryObjects(maps);
attachV47StoryBeatObjects(maps, v47StoryBeatQuests);
attachMain01PursuitObjects(maps);
attachMain01StorageShelves(maps);
attachMain01ReturnDoors(maps.nevsky);
const historicalScenes = new Map();
const copy = value => structuredClone(value);
for (const scene of historicalPlay) {
  const event = historicalEvents.find(item => item.id === scene.eventId);
  if (!event) continue;
  const layout = buildHistoricalSceneLayout(scene, event, maps);
  Object.assign(maps, layout.maps);
  scene.mapIds = layout.mapIds;
  historicalScenes.set(event.id, scene);
}
const residentQuestBatchTwo = ['market-nadezhda-life-extra-1-1847','market-nadezhda-life-extra-2-1847','market-nadezhda-life-extra-3-1847','porter-gavrila-life-extra-1-1847','porter-gavrila-life-extra-2-1847','porter-gavrila-life-extra-3-1847','warehouse-pyotr-life-extra-1-1847','warehouse-pyotr-life-extra-2-1847','warehouse-pyotr-life-extra-3-1847','baker-fyodor-life-extra-1-1847','baker-fyodor-life-extra-2-1847','baker-fyodor-life-extra-3-1847','landlady-polina-life-extra-1-1847','landlady-polina-life-extra-2-1847','landlady-polina-life-extra-3-1847','carter-roman-life-extra-1-1847','carter-roman-life-extra-2-1847','carter-roman-life-extra-3-1847'];
const addedPersonalQuests = await Promise.all(['editor-publication-record-1847','police-testimony-record-1849','reader-source-and-rumor-1847','senior-clerk-review-and-signature-1847','tenant-rent-and-firewood-1847','cold-wave-firewood-1847','censored-page-1847','courtyard-dispute-1847','market-price-dispute-1847','market-rumor-1847','inn-guest-1847','late-meal-1847','charity-day-1847','apprentice-literacy-1847','sick-lodger-1847','apothecary-order-1847','missing-record-1847','apprentice-fatigue-1847','newspaper-release-1847','police-document-check-1847','rent-notice-1847','courtyard-fire-1847','funeral-costs-1847','funeral-debt-repayment-1847','market-day-work-1847','roof-leak-repair-1847',
  'editor-sofia-chain-1-stage-1-1847','editor-sofia-chain-1-stage-2-1847','editor-sofia-chain-1-stage-3-1847',
  'police-sergeant-ivan-chain-2-stage-1-1847','police-sergeant-ivan-chain-2-stage-2-1847','police-sergeant-ivan-chain-2-stage-3-1847',
  'reader-darya-chain-3-stage-1-1847','reader-darya-chain-3-stage-2-1847','reader-darya-chain-3-stage-3-1847',
  'housemaid-olga-chain-4-stage-1-1847','housemaid-olga-chain-4-stage-2-1847','housemaid-olga-chain-4-stage-3-1847',
  'midwife-avdotya-chain-5-stage-1-1847','midwife-avdotya-chain-5-stage-2-1847','midwife-avdotya-chain-5-stage-3-1847',
  'junior-guard-sergey-chain-6-stage-1-1847','junior-guard-sergey-chain-6-stage-2-1847','junior-guard-sergey-chain-6-stage-3-1847',...residentQuestBatchTwo].map(id => readJson(`./rpg/quests/${id}.json`)));
const v36PersonalQuestFiles = ["bookseller_lev-v36-life-stage-1-1847","bookseller_lev-v36-life-stage-2-1847","bookseller_lev-v36-life-stage-3-1847","clerk_alexei-v36-life-stage-1-1847","clerk_alexei-v36-life-stage-2-1847","clerk_alexei-v36-life-stage-3-1847","coachman_timofey-v36-life-stage-1-1847","coachman_timofey-v36-life-stage-2-1847","coachman_timofey-v36-life-stage-3-1847","editor_sofia-v36-life-stage-1-1847","editor_sofia-v36-life-stage-2-1847","editor_sofia-v36-life-stage-3-1847","housemaid_olga-v36-life-stage-1-1847","housemaid_olga-v36-life-stage-2-1847","housemaid_olga-v36-life-stage-3-1847","junior_guard_sergey-v36-life-stage-1-1847","junior_guard_sergey-v36-life-stage-2-1847","junior_guard_sergey-v36-life-stage-3-1847","lodging_tatyana-v36-life-stage-1-1847","lodging_tatyana-v36-life-stage-2-1847","lodging_tatyana-v36-life-stage-3-1847","midwife_avdotya-v36-life-stage-1-1847","midwife_avdotya-v36-life-stage-2-1847","midwife_avdotya-v36-life-stage-3-1847","printer_ekaterina-v36-life-stage-1-1847","printer_ekaterina-v36-life-stage-2-1847","printer_ekaterina-v36-life-stage-3-1847","senior_clerk_konstantin-v36-life-stage-1-1847","senior_clerk_konstantin-v36-life-stage-2-1847","senior_clerk_konstantin-v36-life-stage-3-1847","tenant_mikhail-v36-life-stage-1-1847","tenant_mikhail-v36-life-stage-2-1847","tenant_mikhail-v36-life-stage-3-1847","yardkeeper_semyon-v36-life-stage-1-1847","yardkeeper_semyon-v36-life-stage-2-1847","yardkeeper_semyon-v36-life-stage-3-1847","baker_fyodor-v36-life-stage-1-1847","baker_fyodor-v36-life-stage-2-1847","baker_fyodor-v36-life-stage-3-1847","carter_roman-v36-life-stage-1-1847","carter_roman-v36-life-stage-2-1847","carter_roman-v36-life-stage-3-1847","landlady_polina-v36-life-stage-1-1847","landlady_polina-v36-life-stage-2-1847","landlady_polina-v36-life-stage-3-1847","porter_gavrila-v36-life-stage-1-1847","porter_gavrila-v36-life-stage-2-1847","porter_gavrila-v36-life-stage-3-1847"].map(id => readJson(`./rpg/quests/${id}.json`));
const socialQuestFiles = ['baker-fyodor-life-extra-1-1847','baker-fyodor-life-extra-2-1847','baker-fyodor-life-extra-3-1847','bookseller-lev-life-1-1847','bookseller-lev-life-2-1847','bookseller-lev-life-3-1847','carter-roman-life-extra-1-1847','carter-roman-life-extra-2-1847','carter-roman-life-extra-3-1847','clerk-alexei-life-1-1847','clerk-alexei-life-2-1847','clerk-alexei-life-3-1847','editor-sofia-chain-1-stage-1-1847','editor-sofia-chain-1-stage-2-1847','editor-sofia-chain-1-stage-3-1847','housemaid-olga-chain-4-stage-1-1847','housemaid-olga-chain-4-stage-2-1847','housemaid-olga-chain-4-stage-3-1847','junior-guard-sergey-chain-6-stage-1-1847','junior-guard-sergey-chain-6-stage-2-1847','junior-guard-sergey-chain-6-stage-3-1847','landlady-polina-life-extra-1-1847','landlady-polina-life-extra-2-1847','landlady-polina-life-extra-3-1847','midwife-avdotya-chain-5-stage-1-1847','midwife-avdotya-chain-5-stage-2-1847','midwife-avdotya-chain-5-stage-3-1847','porter-gavrila-life-extra-1-1847','porter-gavrila-life-extra-2-1847','porter-gavrila-life-extra-3-1847'].map(id => readJson(`./rpg/quests/${id}.json`));
const manuscriptOfferQuest = await readJson('./rpg/quests/v37-manuscript-offer-1847.json');
const serfdomReadingQuest = await readJson('./rpg/quests/v37-serfdom-reading-1847.json');
const salonDebateQuest = await readJson('./rpg/quests/v37-salon-debate-1847.json');
const salonInvitationQuest = await readJson('./rpg/quests/v37-salon-invitation-1847.json');
const streetMusicQuest = await readJson('./rpg/quests/street-music-1847.json');
const physiologyReadingQuest = await readJson('./rpg/quests/v37-physiology-reading-1847.json');
const pushkinObituaryQuest = await readJson('./rpg/quests/v37-pushkin-obituary-1847.json');
const belinskyLetterQuest = await readJson('./rpg/quests/v37-belinsky-letter-1848.json');
const smuggledEditionQuest = await readJson('./rpg/quests/smuggled-edition-1847.json');
const canalTrafficResponseQuest = await readJson('./rpg/quests/canal-traffic-response-1847.json');
const laundrySaleChoiceQuest = await readJson('./rpg/quests/laundry-sale-choice-1847.json');
const bookbindingOrderChoiceQuest = await readJson('./rpg/quests/bookbinding-order-choice-1847.json');
const officialProcessionQuest = await readJson('./rpg/quests/v37-official-procession-1847.json');
const residentArcBundle = await readJson('./rpg/quests/resident-arcs-v36.json');
startupRecords=null;
const questList = [...new Map([firstQuest, publicQuest, europeNewsQuest, circleQuest, letterQuest, dostoevskyExecutionQuest, literaryQuest, overcoatQuest, raskolnikovQuest, alyoshaQuest, ...marketPersonalQuests, ...addedPersonalQuests, manuscriptOfferQuest, serfdomReadingQuest, salonDebateQuest, salonInvitationQuest, streetMusicQuest, physiologyReadingQuest, pushkinObituaryQuest, belinskyLetterQuest, officialProcessionQuest, smuggledEditionQuest, canalTrafficResponseQuest, laundrySaleChoiceQuest, bookbindingOrderChoiceQuest, ...v36PersonalQuestFiles, ...socialQuestFiles, ...residentArcBundle.quests, ...v47StoryQuests, ...v47StoryBeatQuests].map(quest => [quest.id, quest])).values()];
const questsById = new Map(questList.map(item => [item.id, item]));
const relationHintValues = new Map();
for (const quest of questList) for (const action of quest.actions ?? []) {
  for (const [group, relation] of Object.entries(action.effects?.relations ?? {})) {
    if (!relationHintValues.has(group)) relationHintValues.set(group, new Set());
    relationHintValues.get(group).add(relation);
  }
}
relationHintValues.set('reading_circle', new Set(['초대에 응해 독서 모임에 다녀왔다.', '모임에 참석해 책 제목만 수첩에 남겼다.', '독서 모임 초대를 사양했다.']));
relationHintValues.set('examPreparation', new Set(['시험 대신 함께 공부했다']));
relationHintValues.set('market_nadezhda', new Set(['빵값을 치른 거래 이웃']));
relationHintValues.set('baker_fyodor', new Set(['빵을 산 거래 이웃']));
function relationshipHintsFor(hostId) {
  const relations = state.hosts[hostId]?.relations ?? {};
  return Object.fromEntries(Object.entries(relations).filter(([group, value]) => relationHintValues.get(group)?.has(value)));
}
function playerActionHintsFor(hostId) {
  return state.ledger.filter(entry => entry.hostId === hostId && ['HISTORICAL_ACTION', 'LITERARY_ACTION'].includes(entry.eventType))
    .slice(-12).map(({ questId, actionId }) => ({ questId, actionId }));
}
const sourceRecords = new Map([source, firstIssue, ...historicalSources.records, literarySource, overcoatSource, raskolnikovSource, alyoshaSource].map(record => [record.sourceId, record]));
const sourceReaderRecords = new Map(sourceReaderIndex.records.map(record => [record.sourceId, record]));
const caseContextsByQuest = new Map(caseContextData.cases.map(item => [item.questId, item]));
const discussionQuestById = new Map(discussionQuestData.quests.map(item => [item.id, item]));
const districtById = new Map(districtRegistry.districts.map(item => [item.id, item]));
function discussionSituationKo(quest) {
  if (!quest) return '';
  const linked = quest.contextQuestId ? questsById.get(quest.contextQuestId) : null;
  if (linked?.premiseKo) return linked.premiseKo;
  if (linked?.titleKo) return `「${linked.titleKo}」에서 생긴 일과 이어지는 쟁점입니다.`;
  const sourceTitles = (quest.sourceIds ?? []).map(id => sourceRecords.get(id)?.titleKo).filter(Boolean);
  if (sourceTitles.length && quest.stakesKo) return `「${sourceTitles[0]}」의 내용과 ${quest.stakesKo}`;
  return quest.stakesKo ?? '';
}
const currentDiscussionQuests = () => {
  if (state.world.activeRealm) return [];
  return availableDiscussionQuests(state, discussionQuestData).flatMap(quest => {
    // Keep event-linked questions out of the board until the player has
    // actually reached that case. Reading a related title alone must not
    // launch a free-floating ethics prompt before the scene exists.
    if (quest.contextQuestId) {
      const contextReached = missionGuidance?.questId === quest.contextQuestId || quest.perspectiveHostIds.length > 0
        || state.player.dialogueGrowth?.trackedDiscussion?.questId === quest.id
        || (state.ledger ?? []).some(entry => entry.questId === quest.contextQuestId);
      if (!contextReached) return [];
    }
    if (quest.storyId) {
      const evidenceRead = (quest.sourceIds ?? []).some(id => state.player.observedEvidenceIds?.includes(id));
      if (!evidenceRead && !quest.perspectiveHostIds.length) return [];
      // The two authored scene participants can discuss the text they encountered there.
      const hosts = Object.fromEntries(Object.entries(quest.hosts).filter(([id]) => state.hosts[id]?.historicalAliveAndPresent));
      return [{ ...quest, hosts, situationKo: quest.situationKo }];
    }
    const hosts = Object.fromEntries(Object.entries(quest.hosts ?? {}).filter(([hostId]) => {
      const host = state.hosts[hostId];
      const knownSources = new Set([...(knowledgeForHost(state, hostId) ?? []), ...(host?.heardEventReports ?? []).flatMap(report => report.sourceIds ?? [])]);
      return (quest.sourceIds ?? []).some(sourceId => knownSources.has(sourceId));
    }));
    return Object.keys(hosts).length ? [{ ...quest, hosts, situationKo: discussionSituationKo(quest) }] : [];
  });
};
const initial = () => createInitialState({ maps, hostCards, quests: questList });
let state;
try { state = localStorage.getItem('v33-rpg-save') ? loadGame(localStorage.getItem('v33-rpg-save'), { maps, hostCards, quests: questList, learningExam }) : initial(); }
catch (error) { console.warn('저장 기록을 불러오지 못했습니다.', error); state = initial(); }
const preMigrationState = state;
state = migrateMain01DistributionState(state);
if (state !== preMigrationState && state) localStorage.setItem('v33-rpg-save', saveGame(state));
const canvas = document.querySelector('#world'), renderer = createRenderer(canvas, { hostCards, quests: questList, ambientConversations });
const $ = selector => document.querySelector(selector);
const caseContextButton = document.createElement('button');
caseContextButton.id = 'case-context-open'; caseContextButton.type = 'button'; caseContextButton.hidden = true; caseContextButton.textContent = '사건 맥락 보기';
caseContextButton.addEventListener('click', () => {
  const hostId = state.player.embodiment, context = caseContextsByQuest.get(missionGuidance?.questId), role = context?.roles?.[hostId];
  if (!context || !role) return;
  const questions = role.discussionQuestions.map(question => `· ${question}`).join('\n');
  const text = `${role.entrySituationKo}\n\n${context.playerFacing.premiseKo}\n\n${role.personalStakesKo}\n\n${context.playerFacing.decisionQuestionKo}\n\n이 인물이 던질 질문\n${questions}`;
  const sourceActions = context.sourceIds.map(id => sourceRecords.get(id)).filter(Boolean).map(record => ({
    label: `관련 자료 · ${record.titleKo}`,
    subcopy: `${record.sourceId} · ${sourceReaderRecords.get(record.sourceId)?.pageLocator ?? record.range ?? record.witness?.range ?? ''}`,
    run: () => {
      const physical = currentNearby().some(item => item.type === 'source' && mapObjectProperties(item).sourceId === record.sourceId);
      if (physical) sourceRead(record.sourceId);
      else sourceRead(record.sourceId, context.sourceIds, 'PLAYER_ARCHIVE');
    },
  }));
  say(context.playerFacing.sceneTitleKo, text, sourceActions);
});
$('.mission-controls').append(caseContextButton);
$('#roster-open').addEventListener('click', openCharacterList);
let lastMoveAt = 0, renderFrame = null, renderTimer = null, activeDialogueHost = null, activeDialogueKey = null, activeDialogueController = null, dialogueGeneration = 0, dialogueRequestPending = false;
const dialogueSessions = new Map(), dialogueTranscripts = new Map(), dialogueOrdinaryExchanges = new Map();
const dialogueOpeningContexts = new Map();
const historicalDialogueChoicesByKey = new Map();
const dialogueCurrentLines = new Map();
const dialogueFailedQuestions = new Map();
const hasLiveDialogue = key => !dialogueSessionNeedsReconnect(dialogueSessions.get(key));
const dialogueKey = (actorHostId, speakerHostId) => `${actorHostId}::${speakerHostId}`;
const dialogueStorageKey = key => `v33-rpg-session:${key}`;
const aiBaseUrl = '';
function saveApiError(entry) { appendApiDiagnostic(localStorage, entry); }
function recordApiFailure(endpoint, error) {
  if (error?.apiCode && error.apiCode !== 'BLOCKED_NO_KEY') saveApiError({ endpoint, kind: 'client_error', code: error.apiCode });
  else if (!error?.status) saveApiError({ endpoint, kind: error?.name === 'SyntaxError' ? 'client_error' : 'network_error', code: error?.name === 'AbortError' ? 'timeout' : error?.name === 'SyntaxError' ? 'invalid_response_json' : 'network_error' });
}
function dialogueApiFailure(error) {
  if (error?.status === 400 && error?.apiCode === 'invalid_relationship_context') return '대화 관계 정보를 읽지 못했습니다. 빈 관계 정보로 다시 연결해도 진행할 수 있습니다.';
  if (error?.apiCode === 'invalid_scene_context') return '현재 목표 문맥을 확인하지 못했습니다. 질문은 기록되지 않았으니 다시 시도해 주세요.';
  if (error?.apiCode === 'client_response_invalid') return 'API가 응답했지만 대화 형식 검증에 실패했습니다. 설정의 오류 기록과 Vercel Function 로그를 확인해 주세요.';
  if (error?.apiCode === 'invalid_response_json' || error?.name === 'SyntaxError') return 'API 응답을 JSON으로 읽지 못했습니다. 설정의 오류 기록과 Vercel Function 로그를 확인해 주세요.';
  if (error?.apiCode === 'BLOCKED_NO_KEY') return 'Vercel에 OPENAI_API_KEY가 설정되지 않았습니다.';
  if (error?.apiCode === 'ai_not_configured') return 'Vercel에 OPENAI_API_KEY가 설정되지 않았습니다.';
  if (error?.status === 502 && error?.apiCode) return `AI 답변 생성 실패 · ${providerFailureLabel(error.apiCode)}. 같은 질문을 다시 보낼 수 있습니다.`;
  if (error?.status === 404) return location.hostname.endsWith('.github.io')
    ? 'GitHub Pages에는 서버 API가 없습니다. Vercel에 배포된 같은 게임 주소를 열어야 AI 대화를 사용할 수 있습니다.'
    : '이 배포에는 대화 API가 없습니다. Vercel master 최신 배포를 열어 주세요.';
  if (error?.status === 403) return '게임 주소와 API 주소가 다릅니다. 같은 Vercel 도메인에서 열어 주세요.';
  if (error?.status === 401) return '대화 세션이 만료되었습니다. 새 연결로 다시 시도합니다.';
  if (error?.status === 429) return '대화 요청 한도에 도달했습니다. 잠시 뒤 다시 시도해 주세요.';
  if (error?.status === 503) return 'Vercel 대화 기능이 준비되지 않았습니다. 환경 변수와 Function 로그를 확인해 주세요.';
  if (error?.status === 500) return 'Vercel 대화 Function 내부 오류입니다. Function 로그를 확인해 주세요.';
  if (error?.status) return `대화 세션을 열지 못했습니다 · HTTP ${error.status}${error.apiCode ? ` (${error.apiCode})` : ''}`;
  return '대화 API에 연결하지 못했습니다. Vercel 배포 주소와 네트워크를 확인해 주세요.';
}
function providerFailureLabel(code) {
  const known = {
    network_error: 'OpenAI 연결 실패', timeout: 'OpenAI 응답 시간 초과', http_401: 'OpenAI API 키 인증 실패',
    http_403: 'OpenAI 키 권한 또는 프로젝트 접근 거부', http_429: 'OpenAI 사용량 한도 또는 속도 제한',
    http_500: 'OpenAI 서버 오류', http_502: 'OpenAI 게이트웨이 오류', http_503: 'OpenAI 일시 중단',
    incomplete_response: '모델 응답 미완료', incomplete_max_output_tokens: '응답 토큰 한도 부족', incomplete_content_filter: '모델 응답 안전 필터 중단', missing_output: '모델 응답 본문 없음', malformed_json: '모델 구조화 응답 해석 실패',
    response_schema_invalid: '모델 응답 형식 검증 실패', unsupported_historical_year: '역사 연도 근거 검증 실패',
    uncited_historical_person: '인물 근거 검증 실패', undisclosed_player_context: '비공개 맥락 보호 검증 실패',
    provider_response_validation: '모델 응답 검증 실패',
  };
  return known[code] ?? `응답 생성 실패 (${String(code || 'unknown').slice(0, 40)})`;
}
async function openDialogueSession(card, actorCard, signal) {
  const response = await fetch(`${aiBaseUrl}/api/rpg/session/start`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ hostId: card.id, actorHostId: actorCard.id }), signal });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    saveApiError({ endpoint: '/api/rpg/session/start', kind: 'http_error', status: response.status, code: body.error || 'session_start_failed' });
    throw Object.assign(new Error('dialogue_session_unavailable'), { status: response.status, apiCode: body.error });
  }
  const result = await response.json().catch(error => { error.apiCode = 'invalid_response_json'; throw error; });
  if (result.mode === 'BLOCKED_NO_KEY') { saveApiError({ endpoint: '/api/rpg/session/start', kind: 'provider_not_configured', status: response.status, code: 'blocked_no_key' }); throw Object.assign(new Error('dialogue_provider_not_configured'), { apiCode: 'BLOCKED_NO_KEY' }); }
  if (!result.sessionToken || result.mode !== 'AI') { saveApiError({ endpoint: '/api/rpg/session/start', kind: 'http_error', status: response.status, code: result.mode || 'invalid_session' }); throw Object.assign(new Error('dialogue_session_invalid'), { apiCode: result.mode || 'invalid_session' }); }
  return { token: result.sessionToken, mode: 'AI' };
}
let missionGuidance = null, destinationPinned = localStorage.getItem('v47-destination-pin') === 'on'
  || (localStorage.getItem('v47-destination-pin') !== 'off' && Boolean(state.world.v47?.focusStoryId)), journalReturnFocus = null, sourceDrawerOpen = false;
let characterListOpen = false, characterListReturnView = null;
let lastDialogActions = [], lastDialogOptions = {};
let queuedDiscussionInquiry = null, showAllDiscussionQuestions = false;
let guidedWalk = null;
import { createRiverHud } from './river-hud.mjs';
import { riverPlay } from './engine/river-play.mjs';
const hud = createRiverHud({
  cards,
  close() {
    if (activeDialogueHost) finishConversation(activeDialogueHost);
    else if (characterListOpen) {
      const previous=characterListReturnView;
      restoreCharacterListView();
      if(previous?.actions.length)return;
    }
    sourceDrawerOpen = false;
    hud.hide();
  },
});
const lightGraphics = $('#light-graphics');
lightGraphics.checked = localStorage.getItem('rpg-light-graphics') === 'on';
renderer.setLightweight(lightGraphics.checked);
lightGraphics.addEventListener('change', () => {
  localStorage.setItem('rpg-light-graphics', lightGraphics.checked ? 'on' : 'off');
  renderer.setLightweight(lightGraphics.checked);
  requestRender();
});
// Use one repeat clock for keyboard and touch in both the city and literary scenes.
// A slow simulation step must never queue up a burst of additional steps.
const directions = { arrowup:'up', w:'up', arrowdown:'down', s:'down', arrowleft:'left', a:'left', arrowright:'right', d:'right' };
let heldMove = null;
function stopHeldMove() {
  clearTimeout(heldMove?.timer);
  heldMove = null;
}
function startHeldMove(button, source) {
  stopHeldMove();
  const hold = heldMove = { source };
  function step() {
    if (hold !== heldMove) return;
    if (document.hidden || activeDialogueHost || state.endingId || $('dialog[open]') || !$('#learning-screen').hidden ||
        (hud.open && (river.active() || hold.timer))) return stopHeldMove();
    const start = performance.now();
    button.click();
    hold.timer = setTimeout(step, Math.max(55, (hold.timer ? 145 : 245) - (performance.now() - start)));
  }
  step();
}
window.addEventListener('keydown', event => {
  if (ownsKeyboardInput(event) || $('dialog[open]')) return;
  const direction = directions[event.key.toLowerCase()];
  if (!direction) { stopHeldMove(); return; }
  if (activeDialogueHost) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  if (!event.repeat) startHeldMove($('[data-move="' + direction + '"]'), event.code);
}, true);
window.addEventListener('keyup', e => { if (e.code === heldMove?.source) stopHeldMove(); });
window.addEventListener('blur', stopHeldMove);
document.addEventListener('visibilitychange', stopHeldMove);
window.addEventListener('pointerdown', event => {
  stopHeldMove();
  const button = event.target.closest?.('[data-move]');
  if (!button || event.button !== 0) return;
  button.setPointerCapture(event.pointerId);
  startHeldMove(button, event.pointerId);
}, true);
for (const type of ['pointerup','pointercancel','lostpointercapture']) {
  window.addEventListener(type, e => { if (heldMove?.source === e.pointerId) stopHeldMove(); }, true);
}
window.addEventListener('click', event => {
  // Pointer presses already moved on pointerdown. Keep keyboard and synthetic clicks.
  if (event.detail && event.target.closest?.('[data-move]')) event.stopImmediatePropagation();
}, true);
const river=riverPlay({getState:()=>state,maps,cards,renderer,hud,requestRender,
  save(){localStorage.setItem('v33-rpg-save',saveGame(state));$('#load').disabled=false;},
  refresh(){updateHud();requestRender();},
  readSource(){openSourceReader(raskolnikovSource);},
});
$('#trails').onclick=()=>{if(!activeDialogueHost)river.board();};
$('#dock').insertAdjacentHTML('afterbegin','<button type="button" id="nearby-job" hidden></button>');
const tutorialStorageKey = 'v34-tutorial-stage';
let tutorialStage = localStorage.getItem(tutorialStorageKey) ?? '0';
const tutorialCopy = [
  '방향키로 걷거나 지도 위를 눌러 보세요.',
  '사람 곁에서 E를 눌러 말을 거세요.',
  '이름을 골라 그 사람의 하루를 시작하세요.',
  '수첩을 열어 첫 임무를 확인하세요.',
  '수첩을 닫고 거리로 돌아가세요.',
  '금빛 표식까지 걸어가서 E로 살펴보세요.',
  '이웃 곁에서 말 걸기를 눌러 보세요.',
  '답을 고르거나 직접 한마디 건네세요.',
];
function updateTutorial() {
  const card = $('#tutorial-card');
  const active = !state.world.activeRealm && !state.world.v47?.focusStoryId
    && tutorialStage !== 'done' && Number(tutorialStage) < tutorialCopy.length;
  card.hidden = !active;
  if (active) { $('#tutorial-step').textContent = `처음 안내 · ${Number(tutorialStage) + 1} / ${tutorialCopy.length} · ${tutorialCopy[Number(tutorialStage)]}`; $('#tutorial-skip').textContent = '건너뛰기'; }
}
function tutorialAdvance(eventName) {
  if (tutorialStage === 'done') return;
  const stage = Number(tutorialStage);
  const advances = { move: [[0,1]], inspect: [[0,2],[1,2]], possess: [[0,3],[1,3],[2,3]], journalOpen: [[3,4]], journalClose: [[4,5]], target: [[5,6]], talk: [[6,7]], finish: [[7,8]] };
  const nextStage = advances[eventName]?.find(([from]) => from === stage)?.[1];
  if (nextStage !== undefined) {
    tutorialStage = String(nextStage);
    if (Number(tutorialStage) >= tutorialCopy.length) tutorialStage = 'done';
    localStorage.setItem(tutorialStorageKey, tutorialStage); updateTutorial();
  }
}
function learningActionButton(label, run, subcopy = '') {
  const button = document.createElement('button'); button.type = 'button'; button.textContent = label;
  if (subcopy) { const note = document.createElement('small'); note.textContent = subcopy; button.append(note); }
  button.addEventListener('click', run); return button;
}
function writeLearningProgress(progress, eventType = null, details = {}) {
  if (!progress || progress === state.learning) return;
  const next = structuredClone(state); next.learning = progress;
  if (eventType) next.ledger.push({ eventId: `LEARNING_${next.ledger.length + 1}`, eventType, date: next.world.date, ...details });
  setState(next);
  localStorage.setItem('v33-rpg-save', saveGame(next));
  $('#load').disabled = false;
}
function chooseCircle(choice) {
  const nextProgress = chooseCirclePath(state.learning, choice);
  if (nextProgress === state.learning) return;
  const next = structuredClone(state); next.learning = nextProgress;
  const pavel = next.hosts.courier_pavel;
  pavel.relations ??= {};
  pavel.situationNotes ??= [];
  const notes = {
    attended: ['초대에 응해 독서 모임에 다녀왔다.', '모임에서 함께 책을 읽었다.'],
    'attended-notes': ['모임에 참석해 책 제목만 수첩에 남겼다.', '책 제목만 적고 참석자의 말을 기록하지 않았다.'],
    declined: ['독서 모임 초대를 사양했다.', '초대를 사양했지만 공개 교재로 시험 내용을 공부할 수 있다.'],
  }[choice];
  pavel.relations.reading_circle = notes[0];
  pavel.situationNotes.push(notes[1]);
  next.ledger.push({ eventId: `LEARNING_${next.ledger.length + 1}`, eventType: 'CIRCLE_LEARNING_CHOICE', date: next.world.date, choice, sourceIds: [] });
  setState(next); localStorage.setItem('v33-rpg-save', saveGame(next)); $('#load').disabled = false; renderLearning();
}
function hideLearningScreen() {
  $('#learning-screen').hidden = true; document.body.classList.remove('learning-active');
  say('학습을 잠시 멈췄다', '여기까지의 진행과 선택한 답은 저장됐다. 마지막 자료를 다시 살펴보면 이어서 열 수 있다.', [{ label: '학습을 이어간다', run: showLearningHub }]);
}
function showLearningHub() {
  if (state.learning.phase === 'complete') { showEndingChoices(); return; }
  renderLearning(true);
}
function renderLearning(focus = false) {
  const screen = $('#learning-screen'), content = $('#learning-content'), controls = $('#learning-controls'), learning = state.learning;
  screen.hidden = false; document.body.classList.add('learning-active'); content.replaceChildren(); controls.replaceChildren();
  $('#learning-leave').onclick = hideLearningScreen;
  $('#learning-save').onclick = () => { localStorage.setItem('v33-rpg-save', saveGame(state)); $('#learning-save-state').textContent = '현재 단계와 답을 저장했습니다.'; $('#load').disabled = false; };
  const addButton = (label, run, note = '') => controls.append(learningActionButton(label, run, note));
  const persist = (progress, eventType, details) => { writeLearningProgress(progress, eventType, details); renderLearning(); };
  if (learning.phase === 'circle-choice') {
    $('#learning-stage').textContent = '독서 모임 · 초대장'; $('#learning-title').textContent = '파벨이 저녁 모임을 권했다';
    $('#learning-intro').textContent = '모임에 갈지, 책 제목만 적을지, 초대를 사양할지 정할 수 있다. 참석 기록은 공식 장부에 들어가지 않는다.';
    const choices = [
      ['모임에 참석한다', 'attended', '창고의 독서방에서 책과 사료를 읽고 이야기를 듣는다 · 공식 장부에는 남지 않는다 · 참석자에게 얼굴이 알려진다'],
      ['참석해 책 제목만 적는다', 'attended-notes', '독서방에는 가되 발언은 옮기지 않는다 · 수첩에는 책 제목만 남긴다 · 수첩을 잃으면 노출될 수 있다'],
      ['초대를 사양한다', 'declined', '모임에는 가지 않는다 · 같은 시험 범위는 공개 교재로 공부할 수 있다 · 파벨과 거리가 생길 수 있다'],
    ];
    for (const [label, value, note] of choices) addButton(label, () => chooseCircle(value), note);
  } else if (learning.phase === 'learning' || learning.phase === 'public-prep') {
    const unit = learningExam.learningUnits[learning.lessonIndex];
    if (!unit) { persist({ ...learning, phase: 'exam-choice' }); return; }
    const attendee = learning.phase === 'learning';
    $('#learning-stage').textContent = attendee ? `독서방 · ${learning.lessonIndex + 1} / ${learningExam.learningUnits.length}` : `공개 교재 · ${learning.lessonIndex + 1} / ${learningExam.publicPrepUnitIds.length}`;
    $('#learning-title').textContent = unit.title;
    $('#learning-intro').textContent = attendee ? '창고 독서방에서 문서를 읽고 동료들과 의견을 나눈다.' : '공개 교재로 같은 다섯 문항과 정답 기준을 미리 공부할 수 있다.';
    const body = document.createElement('p'); body.className = 'learning-unit-body'; body.textContent = unit.bodyKo; content.append(body);
    if (attendee && learning.circleLearning === 'attended') for (const line of unit.speakerLines ?? []) {
      const voice = document.createElement('p'); voice.className = 'learning-voice'; voice.textContent = `${({ alexei: '알렉세이', ekaterina: '예카테리나', pavel: '파벨', protagonist: '서기' })[line.speaker] ?? line.speaker} · “${line.text}”`; content.append(voice);
    }
    if (unit.provenance?.quotedRussian) {
      const excerpt = document.createElement('blockquote'); excerpt.className = 'learning-excerpt'; excerpt.textContent = unit.provenance.quotedRussian; content.append(excerpt);
      if (unit.provenance.projectTranslationKo) { const translation = document.createElement('p'); translation.className = 'learning-translation'; translation.textContent = unit.provenance.projectTranslationKo; content.append(translation); }
    }
    if (unit.provenance?.contextNoteKo) { const context = document.createElement('p'); context.className = 'learning-context'; context.textContent = unit.provenance.contextNoteKo; content.append(context); }
    const source = learningSourceData.sources.find(item => item.sourceId === unit.provenance?.sourceId);
    if (source) {
      const citation = document.createElement('p'); citation.className = 'learning-citation'; citation.textContent = `${source.sourceId} · ${source.authorOrIssuer} · ${source.edition}\n확인 범위: ${unit.provenance.startLocator} → ${unit.provenance.endLocator}`; content.append(citation);
      const link = document.createElement('a'); link.href = source.sourceUrl; link.target = '_blank'; link.rel = 'noopener noreferrer'; link.textContent = '원문·자료 설명 열기'; link.className = 'learning-source-link'; content.append(link);
    }
    if (learning.lessonIndex > 0) addButton('이전 자료', () => persist({ ...learning, lessonIndex: learning.lessonIndex - 1 }, null));
    addButton(learning.lessonIndex + 1 >= learningExam.learningUnits.length ? '시험 선택으로' : '다음 자료', () => {
      const nextProgress = advanceStudy(learning, learningExam);
      const eventType = unit.sourceIds?.length ? 'LEARNING_UNIT_READ' : null;
      persist(nextProgress, eventType, { learningUnitId: unit.id, sourceIds: [...(unit.sourceIds ?? [])], publicPreparation: learning.phase === 'public-prep' });
    }, `문항에 쓰이는 자료 · ${unit.sourceIds.join(', ')}`);
  } else if (learning.phase === 'exam-choice') {
    $('#learning-stage').textContent = '진급 시험 · 선택'; $('#learning-title').textContent = '이번 회차를 어떻게 할까';
    $('#learning-intro').textContent = '시험에 응시하거나, 미루거나, 파벨과 함께 공부할 수 있다. 모임에 갔는지는 문항과 합격 기준을 바꾸지 않는다.';
    const note = document.createElement('p'); note.className = 'learning-result-note'; note.textContent = '응시하면 사실 확인 문항 5개를 풀고 3개 이상 맞힐 때 이번 회차 진급 자격을 얻는다. 미루기와 동료 돕기는 점수 없이 기록된다.'; content.append(note);
    const takeExamAction = (action, eventType) => {
      const progress = beginExam(state.learning, action), next = structuredClone(state); next.learning = progress;
      if (action === 'help-peer') {
        const pavel = next.hosts.courier_pavel; pavel.situationNotes ??= []; pavel.relations ??= {};
        pavel.situationNotes.push('서기와 진급 시험 조항을 함께 공부했다.');
        pavel.relations.examPreparation = '시험 대신 함께 공부했다';
      }
      next.ledger.push({ eventId: `LEARNING_${next.ledger.length + 1}`, eventType, date: next.world.date, partnerHostId: action === 'help-peer' ? 'courier_pavel' : undefined, score: null });
      setState(next); localStorage.setItem('v33-rpg-save', saveGame(next)); renderLearning();
    };
    addButton('시험에 응시한다', () => takeExamAction('sit', 'EXAM_STARTED'), '모임 참석 여부와 무관하게 같은 다섯 문항에 답한다');
    addButton('이번 회차를 미룬다', () => takeExamAction('defer', 'EXAM_DEFERRED'), '점수와 승패를 기록하지 않는다 · 승진은 보류된다');
    addButton('파벨과 함께 공부한다', () => takeExamAction('help-peer', 'EXAM_HELPED_PEER'), '시험은 보지 않는다 · 파벨과의 공부 기록을 남긴다');
    addButton('자료를 다시 읽는다', () => persist({ ...learning, phase: learning.circleLearning === 'declined' ? 'public-prep' : 'learning', lessonIndex: 0 }, null));
  } else if (learning.phase === 'exam') {
    $('#learning-stage').textContent = `진급 시험 · ${Object.keys(learning.examAnswers ?? {}).length} / ${learningExam.questionCount} 답`; $('#learning-title').textContent = '문서에서 확인한 사실';
    $('#learning-intro').textContent = '정답은 앞서 읽은 자료에 적힌 사실로 정한다. 다섯 문항 중 세 문항 이상을 맞히면 이번 회차에 진급 자격을 얻는다.';
    for (const [index, question] of learningExam.questions.entries()) {
      const fieldset = document.createElement('fieldset'); fieldset.className = 'exam-question';
      const legend = document.createElement('legend'); legend.textContent = `${index + 1}. ${question.prompt}`; fieldset.append(legend);
      for (const option of question.options) {
        const label = document.createElement('label'); label.className = 'exam-option';
        const radio = document.createElement('input'); radio.type = 'radio'; radio.name = question.id; radio.value = option.id; radio.checked = learning.examAnswers?.[question.id] === option.id;
        radio.addEventListener('change', () => {
          const next = selectExamAnswer(state.learning, question.id, option.id, learningExam);
          writeLearningProgress(next);
          const count = Object.keys(next.examAnswers).length;
          $('#learning-stage').textContent = `진급 시험 · ${count} / ${learningExam.questionCount} 답`;
          const submit = $('#learning-controls [data-submit-exam]'); if (submit) submit.disabled = count !== learningExam.questionCount;
        });
        const text = document.createElement('span'); text.textContent = option.text; label.append(radio, text); fieldset.append(label);
      }
      const citation = document.createElement('small'); citation.className = 'exam-source'; citation.textContent = `확인할 자료 · ${question.sourceIds.join(', ')}`; fieldset.append(citation); content.append(fieldset);
    }
    const submit = learningActionButton('답안을 제출한다', () => {
      const result = submitExam(state.learning, state.learning.examAnswers, learningExam);
      persist(result, 'EXAM_SUBMITTED', { correctCount: result.examCorrectCount, outcome: result.examOutcome });
    }, '제출 뒤에는 이번 회차 점수와 승진 자격을 확인할 수 있다');
    submit.dataset.submitExam = 'true'; submit.disabled = Object.keys(learning.examAnswers ?? {}).length !== learningExam.questionCount; controls.append(submit);
  } else if (learning.phase === 'result') {
    $('#learning-stage').textContent = '진급 시험 · 결과';
    const resultText = {
      passed: ['이번 회차는 통과했다', `${learning.examCorrectCount} / ${learningExam.questionCount}개 정답. 이번 회차 진급 자격을 얻었다.`],
      failed: ['이번 회차는 통과하지 못했다', `${learning.examCorrectCount} / ${learningExam.questionCount}개 정답. 이번 회차 진급은 이뤄지지 않는다. 답안은 기록에 남는다.`],
      deferred: ['이번 회차를 미뤘다', '점수는 기록하지 않았다. 진급 여부도 보류 상태로 남는다.'],
      'helped-peer': ['파벨과 함께 공부했다', '시험 점수는 없다. 파벨과 조항을 함께 살펴본 일이 서기의 이후 삶에 남는다.'],
    }[learning.examOutcome] ?? ['결과를 확인할 수 없다', '학습 화면을 다시 열어 진행을 확인하자.'];
    $('#learning-title').textContent = resultText[0]; $('#learning-intro').textContent = resultText[1];
    const record = document.createElement('p'); record.className = 'learning-result-note'; record.textContent = `점수 · ${learning.examCorrectCount == null ? '미기록' : `${learning.examCorrectCount} / ${learningExam.questionCount}`}　진급 · ${{ promoted: '이번 회차 자격 획득', 'not-promoted': '이번 회차에는 해당 없음', pending: '보류' }[learning.promotionStatus]}`; content.append(record);
    addButton('마지막 기록으로 이어간다', () => {
      const progress = completeLearning(state.learning);
      writeLearningProgress(progress, 'LEARNING_ARC_COMPLETED', { circleLearning: progress.circleLearning, examOutcome: progress.examOutcome, promotionStatus: progress.promotionStatus });
      $('#learning-screen').hidden = true; document.body.classList.remove('learning-active'); showEndingChoices();
    }, '다섯 결말은 앞서 한 역사적 행동으로 결정된다');
  } else {
    $('#learning-stage').textContent = '독서 모임'; $('#learning-title').textContent = '다음 장으로 이어진다';
    $('#learning-intro').textContent = '선택한 공부 방식과 시험 결과가 이후 삶의 연표에 반영된다.';
    addButton('마지막 기록으로 이어간다', showEndingChoices);
  }
  $('#learning-save-state').textContent = '진행 단계와 답안은 선택할 때마다 이 기기에 저장됩니다.';
  if (focus) requestAnimationFrame(() => $('#learning-title').focus());
}
function classifyTypedResponse(input) {
  const text = String(input).toLocaleLowerCase('ko-KR');
  if (/출처|사료|원문|자료|문서|근거/.test(text)) return 'SOURCE_REQUEST';
  if (/누가|보여|공개|들키|위험|문책|비밀|기밀/.test(text)) return 'RISK_QUESTION';
  if (/해\s*줘|보내|전달|옮기|적어|기록하|보류|멈추|도와/.test(text)) return 'ACTION_REQUEST';
  if (/왜|어떻|느끼|가족|좋아|싫어|걱정|이름/.test(text)) return 'PERSONAL_QUESTION';
  return 'GENERAL_CONVERSATION';
}

const relationLabels = { editorial_office: '편집부', workshop: '작업장 동료', source_readers: '출처를 확인하는 독자', postal_route: '우편 경로', local_readers: '가게의 독자들', office_supervisor: '상급자', archive_keeper: '문서 담당자', market_nadezhda: '나데즈다와', baker_fyodor: '표도르와', landlady_polina: '폴리나와' };
function render(now) {
  renderFrame = null;
  if(document.hidden || state.endingId || !$('#learning-screen').hidden)return;
  const map = river.active()?maps[river.current().map]:currentMap();
  if(river.active())river.draw(now);
  else renderer.draw(state, map, now, lastMoveAt, { ...missionGuidance, pinned: destinationPinned, marks:river.offers(), dialogueActive: Boolean(activeDialogueHost) });
  if(renderer.moving())requestRender();
  else if(renderer.needsAmbientFrames(map))renderTimer=window.setTimeout(()=>{
    renderTimer=null;requestRender();
  },hud.open||document.querySelector('dialog[open]')?180:lightGraphics.checked?110:32);
}
function requestRender() {
  if (renderTimer !== null) { window.clearTimeout(renderTimer); renderTimer = null; }
  if (renderFrame === null) renderFrame = requestAnimationFrame(render);
}
window.addEventListener('resize', requestRender, { passive: true });
document.addEventListener('visibilitychange', requestRender);
window.matchMedia?.('(prefers-reduced-motion: reduce)').addEventListener?.('change', requestRender);
function say(title, text, actions = [], { keepMissionContext = false } = {}) {
  characterListOpen = false;
  characterListReturnView = null;
  lastDialogActions = actions;
  lastDialogOptions = { keepMissionContext };
  $('#headline').textContent = title;
  $('#journal-text').textContent = text;
  const readyQuest = fixedEventWaitForWitness(state, dostoevskyExecutionQuest) ? null : continuationQuest(state, campaign, questList);
  const visibleActions = retainProgressionAction(actions, readyQuest ? continuationFor(readyQuest) : []);
  const storyOverview = /^(금지된 삽화 연감|혁명의 소식과 마지막 금요일|콜레라가 도는 도시) ·/.test(title);
  const showMissionContext = Boolean(keepMissionContext || activeDialogueHost || storyOverview);
  $('.lower').classList.toggle('has-actions', visibleActions.length > 0);
  $('.lower').classList.toggle('story-overview', storyOverview);
  $('.lower').classList.toggle('show-mission-context', showMissionContext);
  $('.lower').classList.remove('has-typesetter', 'has-proof');
  $('.actions').classList.remove('roster-options', 'type-setter-active', 'timeline-puzzle-active', 'history-event-options');
  $('#mission-tracker').hidden = !!(state.endingId||state.world.activeRealm);
  $('#actions').replaceChildren(...visibleActions.map(({ label, subcopy, run, disabled = false, className = '' }) => {
    const button = document.createElement('button');
    button.type = 'button'; button.disabled = disabled; if (className) button.className = className;
    const heading = document.createElement('span'); heading.textContent = label; button.append(heading);
    if (subcopy) { const detail = document.createElement('small'); detail.textContent = subcopy; button.append(detail); }
    button.addEventListener('click', run);
    return button;
  }));
  $('.journal').scrollTop = 0;
  $('#journal-text').scrollTop = 0;
  hud.present(title, text);
  requestRender();
}
const setState = candidate => {
  const next = migrateMain01DistributionState(candidate);
  if (next?.historicalSession && next.world.currentMapId !== state?.world?.currentMapId) {
    next.historicalSession.visitedMapIds ??= [];
    if (!next.historicalSession.visitedMapIds.includes(next.world.currentMapId)) next.historicalSession.visitedMapIds.push(next.world.currentMapId);
  }
  state = next;
  const currentActor = state.player.embodiment ? state.hosts[state.player.embodiment] : state.player;
  document.body.dataset.worldMap = state.world.currentMapId;
  document.body.dataset.playerX = String(currentActor.position.x);
  document.body.dataset.playerY = String(currentActor.position.y);
  document.body.classList.toggle('historical-event-active', Boolean(state.historicalSession)); updateHud();
  requestRender();
};
function currentMap() { return maps[state.world.currentMapId]; }
function actor() { return state.player.embodiment ? state.hosts[state.player.embodiment] : state.player; }
function mapObjectProperties(object) { return Object.fromEntries((object?.properties ?? []).map(property => [property.name, property.value])); }
function mapWithSource(sourceId) {
  const candidates = Object.values(maps).filter(map => map.layers?.find(layer => layer.name === 'Interactions')?.objects.some(object => mapObjectProperties(object).sourceId === sourceId));
  return candidates.find(map => map.mapId === state.world.currentMapId) ?? candidates[0] ?? null;
}
function nearbyConversationPartner(preferredHostId = null) {
  const actorId = state.player.embodiment;
  if (!actorId) return null;
  const position = state.hosts[actorId].position;
  const spokenHistoricalActors = new Set(state.historicalSession?.spokenActorIds ?? []);
  return Object.values(state.hosts).map(person => ({ person, card: cards.find(card => card.id === person.id) })).filter(({ person, card }) => {
    return card && (!preferredHostId || card.id === preferredHostId) && person.historicalAliveAndPresent && card.id !== actorId && person.mapId === state.world.currentMapId && Math.abs(person.position.x - position.x) + Math.abs(person.position.y - position.y) <= 2;
  }).sort((a, b) => {
    const aPosition = a.person.position, bPosition = b.person.position;
    if (state.historicalSession) {
      const aSpoken = spokenHistoricalActors.has(a.card.id.split(':').at(-1));
      const bSpoken = spokenHistoricalActors.has(b.card.id.split(':').at(-1));
      if (aSpoken !== bSpoken) return Number(aSpoken) - Number(bSpoken);
    }
    return Math.abs(aPosition.x - position.x) + Math.abs(aPosition.y - position.y) - Math.abs(bPosition.x - position.x) - Math.abs(bPosition.y - position.y);
  })[0]?.card ?? null;
}
function guidedConversationPartner() {
  const targetId = queuedDiscussionInquiry?.hostId;
  return (targetId && nearbyConversationPartner(targetId)) || nearbyConversationPartner();
}
function updateHud() {
  const map = currentMap(), host = state.player.embodiment ? cards.find(card => card.id === state.player.embodiment) : null;
  $('#place').textContent = districtById.get(map.metadata.districtId)?.nameKo ?? map.metadata.displayNameKo; $('#mapname').textContent = map.metadata.displayNameKo;
  document.body.classList.toggle('literary-world', Boolean(state.world.activeRealm));
  document.body.classList.toggle('has-focused-story', Boolean(state.world.v47?.focusStoryId));
  const [year, month, day] = state.world.date.split('-').map(Number);
  const yearOnlyRealm = state.world.activeRealm && currentMap().metadata.datePrecision === 'YEAR';
  $('#world-date').textContent = yearOnlyRealm ? currentMap().metadata.dateDisplayKo : `${year}년 ${month}월`;
  $('#calendar-date').textContent = yearOnlyRealm ? currentMap().metadata.dateDisplayKo : `${year}년 ${month}월 ${day}일`;
  const dayMinute = ((state.world.clockMinutes ?? 540) % 1440 + 1440) % 1440;
  $('#clock').textContent = `${String(Math.floor(dayMinute / 60)).padStart(2, '0')}:${String(dayMinute % 60).padStart(2, '0')}`;
  $('#bodyname').textContent = state.player.civic?.custody?.active ? `경찰 접수실 · 조사 대기 · ${cards.find(card => card.id === state.player.civic.custody.hostId)?.displayNameKo ?? '당사자'}` : host ? `몸을 빌림 · ${host.displayNameKo}` : '바깥에서 바라보는 중';
  $('#coins').textContent = host ? (state.hosts[host.id].money.amount == null ? '자금 기록 없음' : `${state.hosts[host.id].money.amount} 코페이카`) : '몸을 빌리면 주머니를 확인할 수 있습니다';
  $('#release').disabled = !host || Boolean(activeDialogueHost);
  document.querySelectorAll('.touch-pad button').forEach(button => { button.disabled = Boolean(activeDialogueHost && !button.hasAttribute('data-move')); });
  $('#load').disabled = !localStorage.getItem('v33-rpg-save');
  const inLiteraryScene = Boolean(state.world.activeRealm);
  const activeHistoricalGuide = host && state.historicalSession
    ? historicalParticipantGuide(historicalSceneForState(), host.id.split(':').at(-1), state.historicalSession) : null;
  missionGuidance = state.historicalSession
    ? { questTitleKo: activeHistoricalGuide?.objectiveTitleKo ?? state.historicalSession.eventTitleKo,
        actionKo: activeHistoricalGuide?.completed ? '완료 · 다른 인물의 부탁을 맡자.' : activeHistoricalGuide?.actionKo ?? '사람들과 이야기하고 현장의 일을 직접 처리한다',
        placeKo: activeHistoricalGuide?.placeKo ?? map.metadata.displayNameKo,
        reasonKo: (() => { const scene = historicalSceneForState(), req = scene?.conclusionRequirements ?? { spokenActors: 8, completedObjectives: 5, requiredRoleActions: 3 };
          const firstContact = activeHistoricalGuide?.talkToNamesKo[0];
          if (activeHistoricalGuide?.completed) return '다음 인물 · 목록에서 골라 맡는다';
          return firstContact ? `먼저 말 걸기 · ${firstContact}` : `이 구역에서 사람을 찾아 말을 건다 · 대화 ${Math.min(state.historicalSession.spokenActorIds?.length ?? 0, req.spokenActors)}/${req.spokenActors}`; })(),
        howKo: activeHistoricalGuide ? activeHistoricalGuide.completed
          ? '인물 목록을 열고 아직 맡지 않은 부탁을 고른다.'
          : `갈 곳 · ${activeHistoricalGuide.placeKo}\n${activeHistoricalGuide.conversationComplete ? `완료 · ${activeHistoricalGuide.talkToNamesKo[0] ?? '지정 인물'}에게 질문하고 답변에 반응을 골랐습니다.` : `말 걸기 · ${activeHistoricalGuide.talkToNamesKo[0] ?? '현장 인물'}에게 “${activeHistoricalGuide.conversationPromptKo.slice(1, -1)}”라고 물으세요. 답변 뒤 대화 선택지 하나를 고르면 대화가 기록됩니다.`}\n${activeHistoricalGuide.currentStepKo}${activeHistoricalGuide.requiredActorNameKo && activeHistoricalGuide.requiredActorNameKo !== host.displayNameKo ? `\n인물 바꾸기 · ${activeHistoricalGuide.requiredActorNameKo}의 몸을 빌리세요.` : ''}\n완료 조건 · 위 현장 행동을 실행하면 ‘${activeHistoricalGuide.objectiveTitleKo}’ 퀘스트가 끝납니다.\n현장 전체 진행 · ${historicalSessionProgressLabelKo(historicalSceneForState(), state.historicalSession)}. 조건을 모두 채우면 마지막 선택이 열립니다.`
          : '가까이 가서 말 걸기 · 인물 목록에서 시야 바꾸기 · 출구를 따라 다음 구역으로 걷기', target: null,
        progress: { completedSteps: state.historicalSession.completedObjectives?.length ?? 0, totalSteps: historicalSceneForState()?.conclusionRequirements?.completedObjectives ?? 5 }, blocked: false }
    : inLiteraryScene
    ? { questTitleKo: '', actionKo: '', placeKo: '', reasonKo: '', howKo: '', target: null, progress: { completedSteps: 0, totalSteps: 0 }, blocked: false }
    : resolveQuestGuidance({ state, quests: questList, maps, hostCards: cards });
  const tracker = $('#mission-tracker'); tracker.hidden = !shouldShowQuestTracker({ ending: Boolean(state.endingId), literaryScene: inLiteraryScene,
    hasActions: false, storyOverview: false, activeDialogue: Boolean(activeDialogueHost),
    keepVisible: Boolean(state.historicalSession || state.player.dialogueGrowth?.trackedDiscussion || missionGuidance.questId) });
  $('#mission-identity').textContent = host ? `현재 빙의: ${host.displayNameKo} · ${host.occupation}` : '현재 인물: 관찰자';
  $('#mission-title').textContent = missionGuidance.questTitleKo ?? '지금 할 일';
  $('#mission-action').textContent = `${missionGuidance.actionKo}${missionGuidance.placeKo ? ` · ${missionGuidance.placeKo}` : ''}`;
  $('#mission-reason').textContent = missionGuidance.reasonKo ?? '';
  $('#mission-method').textContent = missionGuidance.blocked ? `막힘 · ${missionGuidance.blockedReasonKo ?? '조건을 확인하세요.'}` : missionGuidance.howKo ?? '';
  if (state.historicalSession) {
    $('#mission-title').textContent = missionGuidance.questTitleKo;
    $('#mission-action').textContent = missionGuidance.actionKo;
    $('#mission-reason').textContent = missionGuidance.reasonKo;
    $('#mission-method').textContent = missionGuidance.howKo;
  } else if (state.player.civic?.custody?.active) {
    $('#mission-title').textContent = '경찰 접수실에서 진술하기';
    $('#mission-action').textContent = `접수 사유 · ${state.player.civic.custody.reasonKo}`;
    $('#mission-reason').textContent = '진술서를 쓰거나 8코페이카를 내야 거리로 돌아갈 수 있습니다.';
    $('#mission-method').textContent = '접수 창구에 다가가 살펴보세요.';
  } else if (host) {
    const press = newspaperAssignment(state, host.id, maps);
    if (press) {
      $('#mission-title').textContent = press.titleKo;
      $('#mission-action').textContent = `${press.actionKo} · ${press.placeKo}`;
      $('#mission-reason').textContent = press.reasonKo;
      $('#mission-method').textContent = press.howKo;
    }
  }
  const focusedV47Quest = globalThis.V47MainStories?.getV47MissionQuest(state, questList);
  const activeStoryId = state.world.v47?.focusStoryId ?? 'MAIN01';
  document.querySelectorAll('[data-v47-story]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.v47Story === state.world.v47?.focusStoryId));
  });
  const storyEntry = activeStoryId ? resolveV47StoryEntry(state, activeStoryId, questList, campaign) : null;
  if (focusedV47Quest && !questIsAvailable(focusedV47Quest) && storyEntry?.status === 'WAITING_FOR_CAMPAIGN'
    && !inLiteraryScene && !state.player.civic?.custody?.active) {
    const gateQuest = questList.find(quest => quest.id === storyEntry.currentQuestId);
    const gateGuide = gateQuest ? resolveQuestGuidance({ state, quests: [gateQuest], maps, hostCards: cards }) : null;
    if (gateGuide) {
      missionGuidance = { ...gateGuide, questId: gateQuest.id, phaseId: 'v47-story-entry',
        questTitleKo: `${storyEntry.titleKo} · 도입 퀘스트`,
        actionKo: `먼저 할 퀘스트 · ${storyEntry.currentTitleKo}`,
        reasonKo: storyEntry.currentContextKo || storyEntry.currentTaskKo,
        howKo: gateGuide.howKo };
      $('#mission-title').textContent = missionGuidance.questTitleKo;
      $('#mission-action').textContent = missionGuidance.actionKo;
      $('#mission-reason').textContent = missionGuidance.reasonKo;
      $('#mission-method').textContent = missionGuidance.howKo;
      $('#mission-progress').textContent = '도입 퀘스트';
      $('#mission-pin').disabled = !missionGuidance.target;
    }
  } else if (focusedV47Quest && !questIsAvailable(focusedV47Quest) && storyEntry?.status === 'WAITING_FOR_DATE'
    && !inLiteraryScene && !state.player.civic?.custody?.active) {
    missionGuidance = { questId: storyEntry.storyQuestId, phaseId: 'v47-story-date', questTitleKo: storyEntry.titleKo,
      actionKo: `다음 장면 · ${storyEntry.currentTitleKo}`, reasonKo: storyEntry.currentTaskKo ?? storyEntry.introKo,
      howKo: `${focusedV47Quest.date}에 ${storyEntry.currentMapId ? maps[storyEntry.currentMapId]?.metadata?.displayNameKo ?? '현장' : '현장'}에서 이어집니다.`,
      placeKo: maps[storyEntry.currentMapId]?.metadata.displayNameKo ?? '', target: null, blocked: false };
    $('#mission-title').textContent = missionGuidance.questTitleKo;
    $('#mission-action').textContent = missionGuidance.actionKo;
    $('#mission-reason').textContent = missionGuidance.reasonKo;
    $('#mission-method').textContent = missionGuidance.howKo;
    $('#mission-progress').textContent = '날짜를 기다리는 중';
    $('#mission-pin').disabled = true;
  } else if (focusedV47Quest && !inLiteraryScene && !state.player.civic?.custody?.active) {
    missionGuidance = resolveQuestGuidance({ state, quests: [focusedV47Quest], maps, hostCards: cards });
    if (missionGuidance.taskType === 'COMPLETE' && storyEntry?.status === 'READY' &&
        storyEntry.currentQuestId === focusedV47Quest.id && state.quests[focusedV47Quest.id]?.status !== 'resolved') {
      // No task for the current resident does not mean the whole episode is over.
      missionGuidance = { ...missionGuidance, questTitleKo: focusedV47Quest.titleKo,
        actionKo: '‘역사 현장’에서 이 이야기를 열고 참여할 인물을 고르세요.',
        reasonKo: focusedV47Quest.objectiveKo ?? '', howKo: '다른 일을 하려면 위쪽의 ‘의뢰’를 누르세요.', placeKo: '' };
    }
    if (missionGuidance.taskType === 'WAIT' && focusedV47Quest.date > state.world.date) {
      const [year, month, day] = focusedV47Quest.date.split('-').map(Number);
      const dateLabel = year !== Number(state.world.date.slice(0, 4)) ? `${year}년 ${month}월 ${day}일` : `${month}월 ${day}일`;
      missionGuidance = { ...missionGuidance,
        actionKo: `${dateLabel}에 다음 장면이 열립니다`,
        reasonKo: `‘${focusedV47Quest.titleKo}’ 장면이 시작됩니다.`,
        howKo: `화면 아래 ‘${dateLabel} 자료로 이어가기’를 누르세요.`,
      };
    }
    if (storyEntry?.status === 'READY' && storyEntry.currentQuestId === focusedV47Quest.id) {
      const isOpeningQuest = /_(?:A01|P01)$/.test(focusedV47Quest.id);
      const phaseLabel = isOpeningQuest ? '도입 퀘스트 · ' : '';
      missionGuidance = { ...missionGuidance,
        questTitleKo: `${storyEntry.titleKo} · ${phaseLabel}${missionGuidance.questTitleKo ?? focusedV47Quest.titleKo}` };
    }
    $('#mission-title').textContent = missionGuidance.questTitleKo ?? focusedV47Quest.titleKo;
    $('#mission-action').textContent = formatMissionActionKo(missionGuidance, focusedV47Quest.objectiveKo);
    $('#mission-reason').textContent = missionGuidance.reasonKo ?? focusedV47Quest.sourceContextKo ?? '';
    $('#mission-method').textContent = missionGuidance.blocked ? `막힘 · ${missionGuidance.blockedReasonKo ?? '조건을 확인하세요.'}` : missionGuidance.howKo ?? '';
  } else if (!inLiteraryScene && !state.player.civic?.custody?.active) {
    const completedStory = globalThis.V47MainStories?.getV47CompletionGuidance(state, questList);
    if (completedStory) {
      missionGuidance = completedStory;
      $('#mission-title').textContent = completedStory.questTitleKo;
      $('#mission-action').textContent = completedStory.actionKo;
      $('#mission-reason').textContent = completedStory.reasonKo;
      $('#mission-method').textContent = completedStory.howKo;
    }
  }
  const discussionQuests = currentDiscussionQuests();
  const questHostNames = Object.fromEntries(cards.map(card => [card.id, card.displayNameKo]));
  const trackedDiscussion = state.player.dialogueGrowth?.trackedDiscussion;
  const focusedInquiry = !inLiteraryScene && !state.historicalSession && !state.endingId && !state.player.civic?.custody?.active
    ? discussionQuests.find(quest => quest.id === trackedDiscussion?.questId && !quest.completed) : null;
  const dialogueOptions = { actorHostId: host?.id, preferredHostId: trackedDiscussion?.hostId };
  const inquiryInstruction = discussionQuestInstruction(focusedInquiry, questHostNames, dialogueOptions);
  queuedDiscussionInquiry = discussionFollowUpAfterTurn(focusedInquiry, questHostNames, dialogueOptions)?.queuedInquiry ?? null;
  const conversationPartner = guidedConversationPartner();
  $('#talk').textContent = conversationPartner ? `말 걸기 · ${conversationPartner.displayNameKo}` : '가까이서 말하기';
  $('#talk').disabled = !host || !conversationPartner || Boolean(activeDialogueHost);
  if (queuedDiscussionInquiry) {
    const targetHost = state.hosts[queuedDiscussionInquiry.hostId];
    const isOwnBody = host?.id === queuedDiscussionInquiry.hostId;
    const targetGuide = host && targetHost && !isOwnBody
      ? guideToResident({ state, maps, hostCards: cards, targetHostId: targetHost.id }) : null;
    const nextAction = !host ? '먼저 다른 주민에게 빙의하세요'
      : isOwnBody ? '인물 목록에서 다른 주민에게 빙의하세요. 자기 자신에게는 말을 걸 수 없습니다'
        : targetGuide?.target ? `표시된 길을 따라 ${queuedDiscussionInquiry.hostNameKo}에게 다가가 말 걸기를 누르세요`
          : `${queuedDiscussionInquiry.hostNameKo}에게 말 걸기를 누르세요`;
    missionGuidance = {
      ...missionGuidance,
      questId: queuedDiscussionInquiry.questId,
      phaseId: 'opinion-inquiry',
      hostId: queuedDiscussionInquiry.hostId,
      taskType: isOwnBody ? 'TALK' : host ? 'TRAVEL' : 'POSSESS',
      questTitleKo: queuedDiscussionInquiry.titleKo,
      actionKo: `${queuedDiscussionInquiry.hostNameKo}에게 물어보기 · ${queuedDiscussionInquiry.progressKo}`,
      reasonKo: queuedDiscussionInquiry.stakesKo,
      howKo: [
        `이동 · ${nextAction}${targetGuide?.howKo ? ` · ${targetGuide.howKo}` : ''}`,
        formatQueuedDiscussionTaskKo(focusedInquiry, {
          hostNameKo: queuedDiscussionInquiry.hostNameKo,
          placeKo: targetHost ? maps[targetHost.mapId]?.metadata.displayNameKo : '',
          promptKo: queuedDiscussionInquiry.promptKo,
          nextHostNameKo: inquiryInstruction?.nextHostNameKo ?? '',
          nextPromptKo: inquiryInstruction?.nextPromptKo ?? '',
        }),
      ].filter(Boolean).join('\n'),
      placeKo: targetGuide?.placeKo ?? (targetHost ? maps[targetHost.mapId]?.metadata.displayNameKo : '위치를 확인할 수 없음'),
      target: targetGuide?.target ?? null,
      progress: { completedSteps: queuedDiscussionInquiry.completedPerspectives, totalSteps: queuedDiscussionInquiry.requiredPerspectives },
      known: true,
      blocked: !targetHost || Boolean(targetGuide?.blocked),
    };
    $('#mission-title').textContent = missionGuidance.questTitleKo;
    $('#mission-action').textContent = missionGuidance.actionKo;
    $('#mission-reason').textContent = missionGuidance.reasonKo;
    $('#mission-method').textContent = missionGuidance.howKo;
    $('#mission-progress').textContent = `${missionGuidance.progress.completedSteps} / ${missionGuidance.progress.totalSteps} 관점`;
    $('#mission-pin').disabled = !missionGuidance.target;
    $('#mission-pin').setAttribute('aria-pressed', String(destinationPinned && Boolean(missionGuidance.target)));
    $('#mission-pin').textContent = destinationPinned && missionGuidance.target ? '목적지 표시 중' : '목적지 표시';
    $('#pin-legend').hidden = !(destinationPinned && missionGuidance.target);
  }
  const returnDoor = !inLiteraryScene && !state.historicalSession && !state.player.civic?.custody?.active
    ? main01ReturnDoor(state) : null;
  if (returnDoor) {
    const place = host ? guideToMapObject({ state, maps, host, mapId: 'nevsky', object: returnDoor }) : null;
    missionGuidance = { questId: 'V47_MAIN01_DRIVER_RETURN', questTitleKo: '마부에게 돌아가다',
      actionKo: returnDoor.step === 'front' ? '바실리 댁 정문에서 두 형제를 만난다' : '담장 끝 부엌문에서 마부를 부른다',
      howKo: place?.howKo ?? '인물 목록에서 거리에 나갈 수 있는 인물을 빌리세요.', placeKo: '네프스키 거리',
      target: place?.target ?? null, blocked: Boolean(place?.blocked) };
    $('#mission-title').textContent = missionGuidance.questTitleKo;
    $('#mission-action').textContent = missionGuidance.actionKo;
    $('#mission-reason').textContent = '';
    $('#mission-method').textContent = missionGuidance.howKo;
  }
  const caseContext = host ? caseContextsByQuest.get(missionGuidance.questId) : null;
  caseContextButton.hidden = !caseContext?.roles?.[host.id] || Boolean(state.endingId);
  const activeMissionQuest = questList.find(quest => quest.id === missionGuidance.questId);
  const questNext = $('#mission-quest-next');
  const actionDetails = $('#mission-action-details');
  actionDetails.hidden = true;
  if (actionDetails.dataset.questId !== activeMissionQuest?.id) {
    actionDetails.open = false;
    actionDetails.dataset.questId = activeMissionQuest?.id ?? '';
  }
  questNext.hidden = true;
  questNext.textContent = '';
  const missionDiscussion = !focusedInquiry
    ? nextDiscussionInstructionForQuest(missionGuidance.questId, discussionQuests, questHostNames, activeMissionQuest?.sourceIds ?? [], { actorHostId: host?.id })
    : null;
  const missionDiscussionButton = $('#mission-queue-discussion');
  const journalDiscussionButton = $('#journal-queue-discussion');
  for (const button of [missionDiscussionButton, journalDiscussionButton]) {
    if (focusedInquiry) {
      button.hidden = false;
      button.textContent = '메인 목표로 돌아가기';
      button.removeAttribute('aria-label');
      continue;
    }
    button.hidden = !missionDiscussion || missionDiscussion.phase !== 'ASK';
    if (!button.hidden) {
      button.textContent = `대화 목표 · ${missionDiscussion.hostNameKo}: “${missionDiscussion.promptKo}”`;
      button.setAttribute('aria-label', `${missionDiscussion.hostNameKo}에게 물을 질문을 목표로 선택: ${missionDiscussion.promptKo}. 서로 다른 ${missionDiscussion.quest.requiredPerspectiveCount}명의 답을 듣고 수첩에서 입장을 기록하면 끝납니다.`);
    }
  }
  if (missionDiscussion?.phase === 'ASK' && !queuedDiscussionInquiry && !inLiteraryScene && !state.endingId) {
    const target = state.hosts[missionDiscussion.hostId];
    const targetGuide = target ? guideToResident({ state, maps, hostCards: cards, targetHostId: target.id }) : null;
    const task = formatDiscussionQuestTaskKo(missionDiscussion, {
      placeKo: target ? maps[target.mapId]?.metadata.displayNameKo ?? '' : '',
      travelHowKo: host?.id === missionDiscussion.hostId
        ? '현재 빌린 몸이 질문 대상입니다. 다른 인물의 몸을 빌린 뒤 말을 거세요.'
        : targetGuide?.howKo ?? '',
    });
    missionGuidance = { ...missionGuidance, howKo: [missionGuidance.howKo, task ? `선택 대화 · ${task}` : ''].filter(Boolean).join('\n\n') };
    $('#mission-method').textContent = missionGuidance.howKo;
    $('#journal-goal-how').textContent = missionGuidance.howKo;
  }
  if (activeMissionQuest && host && missionGuidance.actionId && !queuedDiscussionInquiry
    && !missionDiscussion && !inLiteraryScene && !state.endingId) {
    const embodied = state.hosts[host.id];
    const known = new Set([...(embodied?.privateKnowledgeIds ?? []), ...(embodied?.knownEvidenceIds ?? [])]);
    const actionChoices = activeMissionQuest.actions.filter(action => action.hostIds.includes(host.id)
      && [...new Set([...(action.requiredKnowledgeIds ?? []), ...(action.requiredKnowledgeId ? [action.requiredKnowledgeId] : [])])].every(id => known.has(id)));
    const targetMap = maps[activeMissionQuest.entry?.mapId];
    const targetObject = targetMap?.layers?.find(layer => layer.name === 'Interactions')?.objects
      .find(object => object.id === activeMissionQuest.entry?.objectId);
    if (actionChoices.length) {
      questNext.hidden = false;
      actionDetails.hidden = false;
      const choiceCopy = actionChoices.map(action => {
        const requiredPeople = (action.requiredPresentHostIds ?? [])
          .map(id => cards.find(card => card.id === id)?.displayNameKo).filter(Boolean);
        return `“${action.labelKo}”${requiredPeople.length ? ` · 함께 있어야 함: ${requiredPeople.join(' · ')}` : ''}`;
      });
      questNext.textContent = formatStoryActionGuidanceKo({
        hostNameKo: host.displayNameKo,
        placeKo: targetObject?.name ?? targetMap?.metadata?.displayNameKo ?? '표시된 장소',
        actions: choiceCopy,
      });
    }
  }
  const discussionBoard = $('#discussion-quest-board');
  const discussionHost = (activeDialogueHost && cards.find(card => card.id === activeDialogueHost)) || conversationPartner;
  const reflectionPrompts = discussionHost ? discussionReflectionPromptsForHost(discussionHost.id, state, discussionQuests) : [];
  const discussionView = discussionBoardView(discussionQuests, discussionHost?.id ?? null,
    questHostNames, discussionQuestData.quests.length, host?.id);
  discussionBoard.hidden = (!discussionView.visible && !reflectionPrompts.length)
    || Boolean(state.endingId) || inLiteraryScene;
  const boardSceneId = activeMissionQuest?.id ?? '';
  if (discussionBoard.dataset.sceneId !== boardSceneId) {
    discussionBoard.open = false;
    discussionBoard.dataset.sceneId = boardSceneId;
  }
  // Old unfinished topics remain in the notebook, without reopening over
  // every later scene. Explicitly tracked conversations retain their guide.
  if (shouldOpenDiscussionBoard({ queuedInquiry: Boolean(queuedDiscussionInquiry),
    positionPending: Boolean(focusedInquiry && discussionView.positionPrompts?.length),
    activeDialogue: Boolean(activeDialogueHost) })) discussionBoard.open = true;
  $('#discussion-quest-progress').textContent = discussionView.progressKo;
  $('#discussion-quest-guidance').textContent = queuedDiscussionInquiry
    ? formatQueuedDiscussionTaskKo(focusedInquiry, {
      hostNameKo: queuedDiscussionInquiry.hostNameKo,
      placeKo: maps[state.hosts[queuedDiscussionInquiry.hostId]?.mapId]?.metadata.displayNameKo ?? '',
      promptKo: queuedDiscussionInquiry.promptKo,
      nextHostNameKo: inquiryInstruction?.nextHostNameKo ?? '',
      nextPromptKo: inquiryInstruction?.nextPromptKo ?? '',
    })
    : discussionView.guidanceKo;
  if (focusedInquiry?.positionPending) {
    const perspectiveCount = focusedInquiry.requiredPerspectiveCount ?? 2;
    missionGuidance = { ...missionGuidance, questId: focusedInquiry.id, taskType: 'RECORD_POSITION',
      questTitleKo: focusedInquiry.titleKo, actionKo: '수첩에서 내 입장을 고르면 토론이 끝납니다.',
      reasonKo: '', howKo: '', placeKo: null, target: null,
      progress: { completedSteps: perspectiveCount, totalSteps: perspectiveCount + 1 }, blocked: false };
    for (const [selector, value] of [['#mission-title', missionGuidance.questTitleKo], ['#mission-action', missionGuidance.actionKo],
      ['#mission-reason', missionGuidance.reasonKo], ['#mission-method', missionGuidance.howKo],
      ['#journal-quest-title', missionGuidance.questTitleKo], ['#journal-goal-action', missionGuidance.actionKo],
      ['#journal-goal-reason', missionGuidance.reasonKo], ['#journal-goal-how', missionGuidance.howKo]]) $(selector).textContent = value;
    $('#mission-progress').textContent = `${perspectiveCount} / ${perspectiveCount + 1} · 입장 기록`;
    $('#journal-completed').textContent = `${perspectiveCount} / ${perspectiveCount + 1} · 입장 기록`;
    $('#mission-pin').disabled = true;
  }
  const discussionSteps = $('#discussion-quest-steps');
  discussionSteps.replaceChildren(...(discussionView.steps ?? []).map(step => {
    const item = document.createElement('li');
    item.textContent = `${step.done ? '완료 · ' : ''}${step.textKo}`;
    if (step.done) item.setAttribute('aria-label', `완료: ${step.textKo}`);
    return item;
  }));
  const inquiryRows = discussionView.recommendations ?? [];
  const followUpRows = reflectionPrompts.slice(0, 2).map(prompt => `비교 메모 후속 대화 · ${discussionHost.displayNameKo}에게: “${prompt.promptKo}”`);
  const inquiryList = $('#discussion-quest-items');
  const visibleInquiries = showAllDiscussionQuestions ? inquiryRows : inquiryRows.slice(0, 8);
  const positionPrompts = focusedInquiry?.positionPending
    ? discussionView.positionPrompts.filter(prompt => prompt.questId === focusedInquiry.id)
    : discussionView.positionPrompts;
  const positionRows = positionPrompts.flatMap(prompt => prompt.choices.map(choice => {
    const li = document.createElement('li');
    const detail = document.createElement('span');
    detail.textContent = focusedInquiry?.id === prompt.questId ? choice.stanceKo : `${prompt.titleKo} · ${choice.stanceKo}`;
    const choose = document.createElement('button');
    choose.type = 'button';
    choose.className = 'discussion-position-select';
    choose.textContent = choice.labelKo;
    choose.addEventListener('click', () => {
      const result = recordDiscussionPosition(state, { discussionId: prompt.questId, positionId: choice.id }, discussionQuestData);
      if (!result.ok) { sayRecord(result.reason === 'position_already_recorded' ? '이 쟁점에 대한 내 입장은 이미 수첩에 남아 있습니다.' : '두 인물의 관점을 먼저 모아야 내 입장을 기록할 수 있습니다.'); return; }
      if (trackedDiscussion?.questId === prompt.questId) delete result.state.player.dialogueGrowth.trackedDiscussion;
      setState(result.state);
      localStorage.setItem('v33-rpg-save', saveGame(state));
      $('#load').disabled = false;
      destinationPinned = false;
      sayRecord(`내 입장을 수첩에 남겼습니다 · ${choice.labelKo}`);
    });
    li.append(detail, choose);
    return li;
  }));
  let journalChoices = $('#journal-discussion-positions');
  if (!journalChoices) {
    journalChoices = document.createElement('ul');
    journalChoices.id = 'journal-discussion-positions';
    $('#journal-completed').after(journalChoices);
  }
  journalChoices.hidden = !positionRows.length;
  journalChoices.replaceChildren(...positionRows);
  const journalLink = document.createElement('button');
  journalLink.type = 'button';
  journalLink.textContent = '수첩에서 내 입장 고르기';
  journalLink.addEventListener('click', openJournal);
  const journalLinkRow = document.createElement('li');
  journalLinkRow.append(journalLink);
  inquiryList.replaceChildren(...(positionRows.length || visibleInquiries.length || followUpRows.length
    ? [
      ...(positionRows.length ? [journalLinkRow] : []),
      ...visibleInquiries.map(item => {
        const li = document.createElement('li');
        const detail = document.createElement('div');
        detail.className = 'discussion-inquiry-copy';
        const targetState = state.hosts[item.hostId];
        const targetPlaceKo = maps[targetState?.mapId]?.metadata.displayNameKo ?? '위치 확인 중';
        const evidenceTitles = (discussionQuestById.get(item.questId)?.sourceIds ?? []).map(id => sourceRecords.get(id)?.titleKo).filter(Boolean);
        const title = document.createElement('strong');
        title.className = 'discussion-inquiry-title';
        title.textContent = `${item.titleKo} · ${item.progressKo}`;
        const situation = document.createElement('span');
        situation.className = 'discussion-inquiry-situation';
        situation.textContent = `상황 · ${item.situationKo || discussionSituationKo(discussionQuestById.get(item.questId)) || '관련 자료와 현재 사건의 쟁점을 놓고 이야기합니다.'}`;
        const target = document.createElement('span');
        target.className = 'discussion-inquiry-target';
        target.textContent = `먼저 물을 사람 · ${item.hostNameKo} / ${targetPlaceKo}`;
        const question = document.createElement('span');
        question.className = 'discussion-inquiry-question';
        question.textContent = `물어볼 것 · “${item.promptKo}”`;
        const completion = document.createElement('span');
        completion.className = 'discussion-inquiry-completion';
        completion.textContent = `끝내기 · 서로 다른 ${item.requiredPerspectives}명의 답을 받은 뒤 수첩에서 내 입장을 선택`;
        detail.append(title, situation, target, question, completion);
        if (item.stakesKo) {
          const stakes = document.createElement('small');
          stakes.className = 'discussion-inquiry-stakes';
          stakes.textContent = item.stakesKo;
          detail.append(stakes);
        }
        if (evidenceTitles.length) {
          const evidence = document.createElement('small');
          evidence.className = 'discussion-inquiry-evidence';
          evidence.textContent = `관련 자료 · ${evidenceTitles.join(', ')}`;
          detail.append(evidence);
        }
        const choose = document.createElement('button');
        choose.type = 'button'; choose.className = 'discussion-inquiry-select';
        choose.textContent = queuedDiscussionInquiry?.questId === item.questId && queuedDiscussionInquiry?.hostId === item.hostId ? '선택됨' : '대화 목표로 선택';
        choose.setAttribute('aria-pressed', String(queuedDiscussionInquiry?.questId === item.questId && queuedDiscussionInquiry?.hostId === item.hostId));
        choose.addEventListener('click', () => {
          setDiscussionFocus({ questId: item.questId, hostId: item.hostId });
          discussionBoard.open = true;
          const target = state.hosts[queuedDiscussionInquiry?.hostId];
          const place = maps[target?.mapId]?.metadata.displayNameKo ?? '현재 위치';
          if (queuedDiscussionInquiry) sayRecord(`${place}에 있는 ${queuedDiscussionInquiry.hostNameKo}에게 물어보세요.`);
        });
        li.append(detail, choose);
        return li;
      }),
      ...followUpRows.map(text => Object.assign(document.createElement('li'), { textContent: text })),
    ]
    : positionRows.length ? positionRows : [Object.assign(document.createElement('li'), { textContent: discussionHost ? '이 인물에게 남은 관점 질문이 없습니다. 다른 사람에게 같은 쟁점을 묻거나 수첩의 관점 노트를 살펴보세요.' : '생각·이념·역사 사건을 살피려면 질문을 담고, 표시된 인물에게 다가가 말을 거세요.' })]));
  const moreQuestions = $('#discussion-quest-more');
  moreQuestions.hidden = inquiryRows.length <= 8;
  moreQuestions.textContent = showAllDiscussionQuestions ? '질문 접기' : '질문 더 보기';
  moreQuestions.onclick = () => { showAllDiscussionQuestions = !showAllDiscussionQuestions; updateHud(); };
  $('#mission-progress').textContent = state.historicalSession
    ? historicalSessionProgressLabelKo(historicalSceneForState(), state.historicalSession)
    : missionGuidance.progress?.totalSteps ? `${missionGuidance.progress.completedSteps} / ${missionGuidance.progress.totalSteps}` : '';
  const requiredRoleId = questRosterTargetHostId(missionGuidance);
  let roleButton = $('#mission-role');
  if (!roleButton) {
    roleButton = document.createElement('button');
    roleButton.id = 'mission-role'; roleButton.type = 'button';
    roleButton.addEventListener('click', openCharacterList);
    $('#mission-pin').parentElement.append(roleButton);
  }
  const requiredRole = cards.find(card => card.id === requiredRoleId);
  roleButton.hidden = !requiredRole || requiredRoleId === state.player.embodiment;
  if (requiredRole) roleButton.textContent = `${requiredRole.displayNameKo} 찾아 빙의하기`;
  let walkButton = $('#mission-walk');
  if (!walkButton) {
    walkButton = document.createElement('button'); walkButton.id = 'mission-walk'; walkButton.type = 'button';
    walkButton.addEventListener('click', toggleGuidedWalk);
    $('#mission-pin').parentElement.append(walkButton);
  }
  const walkingStep = nextGuidedWalkStep(state, map, missionGuidance.target);
  walkButton.hidden = !guidedWalk && walkingStep.status !== 'WALKING';
  walkButton.textContent = guidedWalk ? '걷기 멈추기' : missionGuidance.target?.kind === 'exit' ? '표시된 출구까지 걷기' : '목표 근처까지 걷기';
  $('#mission-pin').disabled = !missionGuidance.target;
  $('#mission-pin').setAttribute('aria-pressed', String(destinationPinned && Boolean(missionGuidance.target)));
  $('#mission-pin').textContent = destinationPinned && missionGuidance.target ? '목적지 표시 중' : '목적지 표시';
  $('#pin-legend').hidden = !(destinationPinned && missionGuidance.target);
  const readyQuest = continuationQuest(state, campaign, questList);
  const squareWait = fixedEventWaitForWitness(state, dostoevskyExecutionQuest) ?? europeNewsWaitForReaders(state);
  const storyDateWait = focusedV47Quest && missionGuidance.taskType === 'WAIT'
    && focusedV47Quest.date > state.world.date && state.quests[focusedV47Quest.id]?.status !== 'resolved'
    ? continuationFor(focusedV47Quest)[0] : null;
  const routeButton = $('#route-continue');
  routeButton.hidden = !(squareWait || storyDateWait || readyQuest) || Boolean(activeDialogueHost);
  routeButton.toggleAttribute('data-square-wait', Boolean(squareWait && !activeDialogueHost));
  if (squareWait || storyDateWait || readyQuest) routeButton.textContent = squareWait?.label ?? storyDateWait?.label ?? continuationFor(readyQuest)[0].label;
  $('#host-notebook').hidden = true;
  const oldFacts = $('#host-facts'); if (oldFacts) oldFacts.replaceChildren();
  $('#journal-host-name').textContent = host ? `${host.displayNameKo} · ${host.occupation}` : '관찰자';
  $('#journal-title').textContent = host ? `${host.displayNameKo}의 수첩` : '현장 수첩';
  $('#journal-quest-title').textContent = missionGuidance.questTitleKo ?? '지금 할 일';
  $('#journal-goal-action').textContent = missionGuidance.actionKo ?? '';
  $('#journal-goal-reason').textContent = missionGuidance.reasonKo ?? '';
  $('#journal-goal-how').textContent = missionGuidance.howKo ?? '';
  const goalPlace = $('#journal-goal-place');
  goalPlace.hidden = missionGuidance.taskType === 'RECORD_POSITION';
  goalPlace.textContent = goalPlace.hidden ? '' : `장소 · ${missionGuidance.placeKo ?? map.metadata.displayNameKo}`;
  $('#journal-completed').textContent = missionGuidance.progress?.totalSteps ? `이 사건 진행 · ${missionGuidance.progress.completedSteps} / ${missionGuidance.progress.totalSteps} 완료` : '';
  $('#journal-pin').disabled = !missionGuidance.target;
  $('#journal-pin').textContent = destinationPinned ? '목적지 표시 중' : '목적지 표시';
  if ($('#quest-journal').open) updateJournalLists();
  function updateJournalLists() {
    const fill = (selector, rows, tag = 'li') => { const list = $(selector); list.replaceChildren(...rows.map(value => { const item = document.createElement(tag); item.textContent = value; return item; })); };
    for (const selector of ['#journal-inventory','#journal-skills','#journal-relations','#journal-sources','#journal-memory','#journal-history','#journal-perspective-notes','#journal-today-goals']) $(selector).replaceChildren();
    if (host) {
      const live = state.hosts[host.id], known = host.secretKnowledge.filter(item => live.privateKnowledgeIds.includes(item.id)).map(item => item.summaryKo);
      const goalList = $('#journal-today-goals');
      for (const goal of host.todayGoals ?? []) {
        const item = document.createElement('li'), title = document.createElement('strong'), body = document.createElement('span');
        title.textContent = `${goal.titleKo} · `; body.textContent = goal.textKo; item.append(title, body); goalList.append(item);
      }
      for (const goal of live.personalGoals ?? []) {
        const item=document.createElement('li'),title=document.createElement('strong'),body=document.createElement('span'),progress=live.personalGoalProgress?.[goal.id]?.status==='SATISFIED'?'확인됨':'이어가는 중';
        title.textContent=`${goal.kind==='STORY'?'개인 임무':'삶의 방향'} · ${goal.titleKo} · ${progress} · `;body.textContent=goal.descriptionKo;item.append(title,body);
        if(progress!=='확인됨'&&goal.fallbackKo){const fallback=document.createElement('small');fallback.textContent=` ${goal.fallbackKo}`;item.append(fallback);}
        goalList.append(item);
      }
      const v47Stories = state.world.v47?.stories ?? {};
      for (const [storyId, story] of Object.entries(v47Stories)) {
        if (!story.currentEventId || !['ACTIVE', 'AFTERMATH'].includes(story.status)) continue;
        const event = state.world.v47?.events?.[story.currentEventId];
        if (!event || event.status !== 'ACTIVE') continue;
        const item = document.createElement('li'), title = document.createElement('strong'), body = document.createElement('span');
        title.textContent = `${event.titleKo ?? story.titleKo} · `;
        const location = event.mapId ? maps[event.mapId]?.metadata?.displayNameKo : null;
        body.textContent = ({
          MAIN01_PERMISSION: '인쇄 허가가 난 연감의 다음 작업을 확인한다.',
          MAIN01_DISTRIBUTION_BAN: '배포를 멈추고 인쇄소와 서점의 사람들을 살핀다.',
          MAIN01_SUBSCRIBER_REPLY: '편집부의 구독자 답신을 읽을 수 있다.',
          MAIN03_BELINSKY_LETTER_READING: '모임에서 편지를 읽은 사람들의 이야기를 듣는다.',
          MAIN03_PETRASHEVSKY_ARREST: '새벽의 체포 작전이 시작됐다. 가까운 사람과 현장을 확인한다.',
          MAIN03_SEMENOVSKY_CONCLUSION: '광장에 선 사람들의 마지막 순간을 확인한다.',
          MAIN05_CHOLERA_SCENE_OPEN: '여관과 시장에서 환자와 급수 사정을 살핀다.',
        })[event.id] ?? event.objectiveKo ?? '현장의 변화를 살핀다.';
        if (location) body.textContent = `${body.textContent} · ${location}`;
        item.append(title, body); goalList.append(item);
      }
      if (live.knownEvidenceIds.includes(source.sourceId)) known.push('투르게네프 「호리와 칼리니치」 원문');
      for (const record of historicalSources.records) if (live.knownEvidenceIds.includes(record.sourceId)) known.push(`${record.documentDate} · ${record.titleKo}`);
      for (const id of live.knownEvidenceIds) {
        const clue = sceneObservations.entries[id];
        if (clue) known.push(clue.titleKo);
      }
      const visibleInventory = live.inventory.map(item => publishedIssueLabel(state, item) ?? CITY_PRODUCTS.find(product => product.id === item)?.titleKo ?? item);
      $('#journal-inventory').append(...(visibleInventory.length ? visibleInventory : ['따로 기록된 물건이 없습니다.']).map(value => { const li=document.createElement('li');li.textContent=value;return li; }));
      const skillLabels = { basicReading: '기초 읽기' };
      const visibleSkills = Object.entries(live.skills ?? {}).map(([id, level]) => `${skillLabels[id] ?? id} · ${level} / 5`);
      $('#journal-skills').append(...(visibleSkills.length ? visibleSkills : ['따로 기록된 기술이 없습니다.']).map(value => { const li=document.createElement('li');li.textContent=value;return li; }));
      renderJournalRelations();
      fill('#journal-sources', known.length ? known : ['이 몸으로 확인한 자료와 단서가 없습니다.']);
    }
    if (!host) fill('#journal-inventory', ['따로 기록된 물건이 없습니다.']);
    const remembered = [];
    for (const memory of state.player.observerMemory ?? []) {
      const name = cards.find(item => item.id === memory.hostId)?.displayNameKo ?? '한 사람';
      for (const id of memory.evidenceIds ?? []) {
        const record = sourceRecords.get(id), clue = sceneObservations.entries[id];
        remembered.push(`${memory.date} · ${name} · ${record?.titleKo ?? clue?.titleKo ?? id}`);
      }
      for (const rumor of memory.rumors ?? []) remembered.push(`${memory.date} · ${name} · 시장 소문 · ${({ UNVERIFIED: '확인 전', CHECKED: '확인함', CORRECTED: '바로잡음' })[rumor.status] ?? rumor.status}`);
      for (const report of memory.eventReports ?? []) remembered.push(`${report.date} · ${name} · ${report.summaryKo}`);
    }
    fill('#journal-memory', remembered.length ? remembered : ['아직 기억해 둔 자료가 없습니다.']);
    const dialogueGrowth = state.player.dialogueGrowth ?? { insight: 0, aiReplies: 0, perspectiveNotes: [] };
    const reflectionRows = (dialogueGrowth.perspectiveNotes ?? []).map(note => {
      const quest = discussionQuestById.get(note.discussionId), hostCard = cards.find(item => item.id === note.hostId);
      return `${note.date} · ${quest?.titleKo ?? '대화에서 얻은 관점'} · ${hostCard?.displayNameKo ?? '대화 상대'}${note.answerKo ? `: ${note.answerKo}` : '의 시각'}`;
    });
    for (const note of dialogueGrowth.comparisonNotes ?? []) {
      const quest = discussionQuestById.get(note.discussionId);
      const names = note.hostIds.map(id => cards.find(item => item.id === id)?.displayNameKo).filter(Boolean);
      reflectionRows.push(`${note.date} · 대조 메모: ${note.titleKo} · ${names.join(' ↔ ')}`);
    }
    for (const note of dialogueGrowth.playerPositions ?? []) reflectionRows.push(`${note.date} · 내 입장: ${note.titleKo} · ${note.labelKo}`);
    fill('#journal-perspective-notes', reflectionRows.length ? reflectionRows : ['사건이나 생각에 관한 질문을 AI와 나누면 이곳에 관점 메모와 통찰이 쌓입니다.']);
    const logs = recentJournalEntries(state.ledger).map(entry => {
      if (entry.eventType === 'V47_WORLD_EVENT') {
        const storyName = ({ MAIN01: '금지된 삽화 연감', MAIN03: '금요일의 문이 닫히는 날', MAIN05: '물을 마시는 도시' })[entry.storyId] ?? '도시의 사건';
        const stageName = ({ PERMISSION_RECORDED: '인쇄 허가', NEWS_REACHES_CITY: '유럽 소식이 도착함', WATER_NOTICE: '여관에서 환자가 생김',
          DISTRIBUTION_BANNED: '배포 금지 명령', SUBSCRIBER_REPLY_AVAILABLE: '구독자 답신 도착', LETTER_IN_CIRCULATION: '편지 낭독',
          ARREST_OPERATION: '체포 작전', SENTENCE_COMMUTED: '광장의 선고와 감형' })[entry.stage] ?? '새 소식';
        return `${entry.date} · ${storyName} · ${stageName}`;
      }
      if (entry.eventType === 'DIALOGUE_TURN') return `${entry.date} · ${entry.discussionId ? `견해 질문 · ${discussionQuestById.get(entry.discussionId)?.titleKo ?? '주제 대화'}` : `${cards.find(item=>item.id===entry.hostId)?.displayNameKo ?? '대화'}와 이야기함`}`;
      if (entry.eventType === 'HISTORICAL_ACTION' || entry.eventType === 'LITERARY_ACTION') { const q=questsById.get(entry.questId), a=q?.actions.find(item=>item.id===entry.actionId); const fare=entry.livingEvents?.find(event=>event.catalogIdSpace==='V37_EVENT_CATALOG_45'&&event.catalogEventId==='E10'); const fareLabel=({FARE_ACCEPTED_WITH_INSPECTION:'마차 운임 · 점검 뒤 제한 운행',FARE_ACCEPTED_WITH_RISK_DISCLOSED:'마차 운임 · 위험을 알리고 운행',FARE_DECLINED_FOR_REPAIR:'마차 운임 · 수리를 위해 운행 연기'})[fare?.stage]; return `${entry.date} · ${fareLabel ? `${fareLabel} · ` : ''}${a?.labelKo ?? '문서에 선택을 남김'}`; }
      if (entry.eventType === 'READ_SOURCE') return `${entry.date} · 자료를 읽음`;
      if (entry.eventType === 'OBSERVE_EVIDENCE') return `${entry.date} · 현장의 흔적을 살펴봄`;
      const civicReaction = formatCivicReaction(entry, {
        productName: productId => CITY_PRODUCTS.find(product => product.id === productId)?.titleKo ?? '물건',
        storyName: storyId => NEWSPAPER_STORIES.find(story => story.id === storyId)?.titleKo ?? storyId,
        residentName: hostId => cards.find(item => item.id === hostId)?.displayNameKo ?? '주민',
      });
      if (civicReaction) return civicReaction;
      if (entry.eventType === 'SUSPICIOUS_ACT' || entry.eventType === 'POLICE_CUSTODY' || entry.eventType === 'POLICE_RELEASE') return `${entry.date} · ${entry.eventType === 'SUSPICIOUS_ACT' ? '수상한 행동 기록' : entry.eventType === 'POLICE_CUSTODY' ? '경찰 접수·연행' : '경찰 접수실 석방'}`;
      return null;
    }).filter(Boolean);
    const cityReactions = formatObservedNpcReactions(state.ledger, cards).slice(-12).reverse();
    logs.unshift(...cityReactions);
    fill('#journal-history', logs.length ? logs : ['아직 남긴 기록이 없습니다.'], 'li');
  }
  updateTutorial();
  const job=river.offers().find(j=>nearTile(actor().position,j,2));
  $('#nearby-job').hidden=!job;
  if(job){
    $('#nearby-job').textContent='! '+job.name;
    $('#nearby-job').onclick=()=>river.start(job.id);
  }
  $('#mission-title').textContent=$('#mission-title').textContent.replace(' · 도입 퀘스트','');
  $('#journal-quest-title').textContent=$('#mission-title').textContent;
  if(missionGuidance?.target&&walkingStep.status==='ARRIVED'&&focusedV47Quest){
    $('#mission-action').textContent=focusedV47Quest.objectiveKo||missionGuidance.actionKo;
    $('#use').textContent='살펴보기';
  }
  if (!guidedWalk) walkButton.textContent='길 따라 걷기';
  if(requiredRole)roleButton.textContent=requiredRole.displayNameKo+' 선택';
  if(river.active())river.sync();
}
function setJournalTab(name) {
  document.querySelectorAll('[data-journal-tab]').forEach(button => button.setAttribute('aria-selected', String(button.dataset.journalTab === name)));
  document.querySelectorAll('[data-journal-panel]').forEach(panel => { panel.hidden = panel.dataset.journalPanel !== name; });
  $('#journal-title').textContent = ({ goal: '해야 할 일', inventory: '지금 가진 것', people: '인물과 관계', sources: '읽은 자료와 기억', reflections: '관점 노트', history: '지난 기록' })[name] ?? '해야 할 일';
  if (name === 'people') renderJournalRelations();
}
function renderJournalRelations() {
  const list = $('#journal-relations');
  const hostId = state.player.embodiment;
  const card = cards.find(item => item.id === hostId);
  const live = state.hosts[hostId];
  if (!card || !live) { list.replaceChildren(); return; }
  const edges = (live.relationshipEdges ?? []).filter(edge => edge.knownByHostIds?.includes(hostId));
  const rentalPartners = new Set(edges.filter(edge => edge.kind === 'RENTAL_OBLIGATION')
    .map(edge => edge.fromHostId === hostId ? edge.toHostId : edge.fromHostId));
  const placeName = place => maps[place?.mapId]?.metadata?.displayNameKo ?? place?.mapId ?? '위치 미상';
  const placeRows = [];
  if (live.places?.homeLocationStatus === 'FICTIONAL_HOMELESSNESS_DESIGN') {
    placeRows.push(`거처 · 정해진 방 없음 · ${live.residence?.unitLabelKo ?? '거리에서 잠을 청함'}`);
  } else if (live.housing?.kind === 'RENT') placeRows.push(`거처 · 세를 내는 방 · ${placeName(live.places?.homeLocation)}`);
  else if (live.places?.homeLocation?.householdId) placeRows.push(`거처 · ${live.places.homeLocation.unitLabelKo} · ${placeName(live.places.homeLocation)}`);
  else if (live.places?.homeLocation) placeRows.push(`거처 · ${live.places.homeLocation.unitLabelKo ?? live.places.residenceKind ?? '생활 공간'} · ${placeName(live.places.homeLocation)}`);
  else placeRows.push('거처 · 현재 주민 기록에 없음 (노숙 여부는 확인되지 않음)');
  const workplaces = [...new Set((live.places?.workLocations ?? []).map(placeName))];
  placeRows.push(workplaces.length ? `일하는 곳 · ${workplaces.join(' · ')}` : '일하는 곳 · 일정에 기록 없음');
  const sleepPlaces = [...new Set((live.places?.sleepLocations ?? []).map(placeName))];
  placeRows.push(sleepPlaces.length ? `잠시 쉬거나 잠드는 곳 · ${sleepPlaces.join(' · ')}` : '수면 장소 · 일정에 기록 없음');
  const rows = [...placeRows, ...edges.map(edge => {
    const otherId = edge.fromHostId === hostId ? edge.toHostId : edge.fromHostId;
    const otherName = cards.find(person => person.id === otherId)?.displayNameKo ?? '관계 당사자';
    if (edge.kind !== 'RENTAL_OBLIGATION') {
      const memory = live.relationshipMemory?.[otherId];
      const history = memory ? ` · ${memory.familiarity} · ${memory.meetingCount}회 만남 · 최근 ${memory.lastMetDate}` : '';
      return `${otherName} · ${edge.descriptionKo}${history}`;
    }
    const contract = state.hosts[edge.contractOwnerHostId]?.housing;
    if (!contract) return `${otherName} · 임대차 당사자`;
    const currentDay = Math.floor(state.world.clockMinutes / 1440);
    const remaining = contract.dueDayIndex === currentDay && contract.amountDueRemaining > 0 ? ` · 이번 정산 잔액 ${contract.amountDueRemaining} ${contract.unit}` : '';
    const arrears = contract.arrears > 0 ? ` · 지난 체납 ${contract.arrears} ${contract.unit}` : '';
    const relationStatus = live.relations?.[otherId] !== card.relations?.[otherId] ? ` · ${live.relations[otherId]}` : '';
    return `${otherName} · 방세 ${contract.amount} ${contract.unit}${remaining}${arrears}${relationStatus}`;
  })];
  rows.push(...Object.entries(live.relations ?? {}).filter(([group, status]) => card.relations?.[group] !== status && !rentalPartners.has(group))
    .map(([group, status]) => `${relationLabels[group] ?? group} · ${status}`));
  rows.push(...(live.situationNotes ?? []));
  list.replaceChildren(...(rows.length ? rows : ['아직 기록된 관계 변화가 없습니다.']).map(value => {
    const item = document.createElement('li'); item.textContent = value; return item;
  }));
}
function openJournal() {
  journalReturnFocus = document.activeElement;
  $('#quest-journal').showModal(); updateHud(); setJournalTab('goal'); $('#journal-close').focus();
  tutorialAdvance('journalOpen');
}
function closeJournal() {
  const dialog = $('#quest-journal'); if (dialog.open) dialog.close();
  tutorialAdvance('journalClose');
  if (journalReturnFocus?.isConnected) journalReturnFocus.focus();
}
function toggleDestinationPin() {
  if (!missionGuidance?.target) return;
  destinationPinned = !destinationPinned;
  localStorage.setItem('v47-destination-pin', destinationPinned ? 'on' : 'off');
  updateHud(); requestRender();
}
function setDiscussionFocus(target) {
  const next = copy(state);
  if (target) next.player.dialogueGrowth.trackedDiscussion = target;
  else delete next.player.dialogueGrowth.trackedDiscussion;
  setState(next);
  localStorage.setItem('v33-rpg-save', saveGame(state));
  $('#load').disabled = false;
  destinationPinned = Boolean(target && missionGuidance.target);
  updateHud();
  requestRender();
}
function queueActiveMissionDiscussion() {
  const discussionQuests = currentDiscussionQuests();
  const trackedId = state.player.dialogueGrowth?.trackedDiscussion?.questId;
  if (discussionQuests.some(quest => quest.id === trackedId && !quest.completed)) {
    setDiscussionFocus(null);
    return;
  }
  const activeMissionQuest = questList.find(quest => quest.id === missionGuidance.questId);
  const instruction = nextDiscussionInstructionForQuest(missionGuidance.questId, discussionQuests,
    Object.fromEntries(cards.map(card => [card.id, card.displayNameKo])), activeMissionQuest?.sourceIds ?? [],
    { actorHostId: state.player.embodiment });
  if (!instruction || instruction.phase !== 'ASK') return;
  setDiscussionFocus({ questId: instruction.quest.id, hostId: instruction.hostId });
  sayRecord(`${instruction.hostNameKo}에게 물을 질문을 담았습니다. 질문에 답을 받은 다음 수첩에서 다음 인물과 완료 조건을 확인하세요.`);
}
function renderApiDiagnostics() {
  const rows = readApiDiagnostics(localStorage);
  const list = $('#api-diagnostics-list');
  list.replaceChildren(...(rows.length ? rows : [{ at: '', endpoint: '', kind: '', status: null, code: '' }]).map(entry => {
    const item = document.createElement('li');
    item.textContent = entry.at
      ? `${new Date(entry.at).toLocaleString('ko-KR')} · ${entry.endpoint} · ${entry.kind} · HTTP ${entry.status ?? '—'} · ${entry.code}`
      : '이 브라우저에 저장된 API 오류가 없습니다.';
    return item;
  }));
}
async function checkApiHealth() {
  const stateText = $('#api-health-state'), detail = $('#api-health-detail'), checked = $('#api-health-checked');
  const button = $('#api-health-refresh'); button.disabled = true; stateText.textContent = '확인 중…'; detail.textContent = '모델 생성은 요청하지 않습니다.';
  const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch('/api/rpg/health', { cache: 'no-store', signal: controller.signal });
    const body = await response.json().catch(() => ({}));
    checked.textContent = `마지막 확인 · ${new Date().toLocaleString('ko-KR')}`;
    if (!response.ok || body.status !== 'ok') {
      saveApiError({ endpoint: '/api/rpg/health', kind: 'health_error', status: response.status, code: body.error || 'health_unavailable' });
      stateText.textContent = `API 확인 실패 · HTTP ${response.status}`;
      detail.textContent = response.status === 404 && location.hostname.endsWith('.github.io')
        ? 'GitHub Pages는 정적 파일만 제공합니다. AI 대화는 Vercel의 master 배포 주소에서 사용하세요.'
        : response.status === 404 ? '이 배포에서 /api/rpg/health 경로를 찾지 못했습니다. Vercel의 master Production 배포를 확인하세요.' : 'Vercel Function 응답과 배포 로그를 확인하세요.';
    } else if (body.ai === 'configured') {
      stateText.textContent = '서버 키 확인됨 · 모델 응답은 미검증';
      detail.textContent = '여기서는 Vercel Function과 OPENAI_API_KEY 설정만 확인했습니다. 실제 모델 답변은 아래의 답변 시험이나 인물 대화로 확인하세요. 생성에 실패하면 고정 대사로 대신하지 않고 오류와 재시도 버튼을 표시합니다.';
    } else {
      stateText.textContent = '대화 API 응답 · 서버 키 미설정';
      detail.textContent = '대화 API 경로는 응답하지만 Vercel에 OPENAI_API_KEY가 설정되지 않아 실제 모델 대화는 생성할 수 없습니다.';
    }
  } catch (error) {
    const code = error?.name === 'AbortError' ? 'timeout' : 'network_error';
    saveApiError({ endpoint: '/api/rpg/health', kind: 'health_error', code });
    stateText.textContent = 'API 확인 실패';
    detail.textContent = code === 'timeout' ? '8초 안에 응답하지 않았습니다. 네트워크 또는 Vercel Function 로그를 확인하세요.' : '네트워크에 연결하지 못했습니다. 배포 주소와 브라우저 연결을 확인하세요.';
    checked.textContent = `마지막 확인 · ${new Date().toLocaleString('ko-KR')}`;
  } finally {
    clearTimeout(timer); button.disabled = false; renderApiDiagnostics();
  }
}
async function probeApiGeneration() {
  const button = $('#api-generation-probe'), result = $('#api-generation-probe-result');
  button.disabled = true;
  result.textContent = '실제 AI 답변을 요청하는 중…';
  const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 26000);
  try {
    const headers = { 'content-type': 'application/json' };
    const startResponse = await fetch('/api/rpg/session/start', { method: 'POST', headers, body: JSON.stringify({ hostId: 'printer_ekaterina', actorHostId: 'clerk_alexei' }), cache: 'no-store', signal: controller.signal });
    const session = await startResponse.json().catch(() => ({}));
    if (!startResponse.ok || !session.sessionToken || session.mode !== 'AI') {
      const code = session.mode === 'BLOCKED_NO_KEY' ? 'BLOCKED_NO_KEY' : session.error || 'session_start_failed';
      result.textContent = `AI 답변 시험 실패 · ${dialogueApiFailure({ apiCode: code, status: startResponse.status })}`;
      saveApiError({ endpoint: '/api/rpg/session/start', kind: code === 'BLOCKED_NO_KEY' ? 'provider_not_configured' : 'client_error', status: code === 'BLOCKED_NO_KEY' ? null : startResponse.status, code: code.toLowerCase() });
      return;
    }
    const response = await fetch('/api/rpg/dialogue', { method: 'POST', headers, cache: 'no-store', signal: controller.signal, body: JSON.stringify({
      sessionToken: session.sessionToken, requestId: crypto.randomUUID(),
      playerInput: '인쇄된 문장의 책임은 글을 쓴 사람과 활자를 다룬 사람에게 어떻게 나뉜다고 생각하나요?',
    }) });
    const data = await response.json().catch(() => ({}));
    const selection = selectDialogueTurn(data);
    if (!response.ok || selection.kind !== 'generated') {
      const code = data.providerErrorCode || response.headers.get('x-v33-provider-result') || data.error || `http_${response.status}`;
      result.textContent = `AI 답변 시험 실패 · ${providerFailureLabel(code)}`;
      saveApiError({ endpoint: '/api/rpg/dialogue', kind: 'provider_error', status: response.status, code });
      return;
    }
    result.textContent = `AI 생성 성공 · ${data.turn.beats.map(beat => beat.textKo).join(' ')}`;
  } catch (error) {
    const code = error?.name === 'AbortError' ? 'timeout' : 'network_error';
    result.textContent = `AI 답변 시험 실패 · ${dialogueApiFailure({ apiCode: code })}`;
    saveApiError({ endpoint: '/api/rpg/dialogue', kind: 'network_error', code });
  } finally {
    clearTimeout(timer); button.disabled = false; renderApiDiagnostics();
  }
}
function sayRecord(text) { $('#record').textContent = text; hud.notice(text); }
function currentNearby() {
  const at = actor().position;
  const people = Object.values(state.hosts).filter(host => host.historicalAliveAndPresent && host.mapId === currentMap().mapId).map(host => ({
    type: 'npc', x: host.position.x * 16, y: host.position.y * 16,
    properties: [{ name: 'hostId', value: host.id }],
  }));
  const interactables = [...currentMap().layers.find(layer => layer.name === 'Interactions').objects, ...people];
  return interactables.filter(object => {
    if (!objectIsPresent(object, state, questList)) return false;
    const props = Object.fromEntries((object.properties ?? []).map(p => [p.name, p.value]));
    const host = object.type === 'npc' ? state.hosts[props.hostId] : null;
    if (object.type === 'npc' && (!host || host.mapId !== currentMap().mapId)) return false;
    if (object.type === 'npc' && props.hostId === state.player.embodiment) return false;
    const position = object.type === 'npc' ? host.position : { x: Math.floor(object.x / 16), y: Math.floor(object.y / 16) };
    return nearTile(at, position, object.type === 'npc' ? 2 : 1);
  });
}
function questIsAvailable(activeQuest) {
  const literary = Boolean(activeQuest?.realmId || activeQuest?.chapterId?.startsWith('LITERARY_'));
  const requiredEvent = activeQuest?.requiresLivingEventId
    ? state.world.livingEventStates?.[activeQuest.requiresLivingEventId] : null;
  const requiredDebtStatuses = activeQuest?.requiresLivingEventDebtStatus
    ? [].concat(activeQuest.requiresLivingEventDebtStatus) : null;
  const eventConditionMet = !activeQuest?.requiresLivingEventId || (requiredDebtStatuses
    ? requiredDebtStatuses.includes(requiredEvent?.debt?.status)
    : requiredEvent?.status === 'ACTIVE');
  return Boolean(activeQuest && questPrerequisitesMet(state, activeQuest)
    && eventConditionMet
    && (literary ? state.world.activeRealm?.id === (activeQuest.realmId ?? activeQuest.chapterId) : activeQuest.chapterId === state.world.chapterId)
    && (!activeQuest.date || activeQuest.date <= state.world.date || literary));
}
let pendingSourceRead = null;
let pendingQuestReadRefresh = null;
let sourceReaderMode = ['bilingual', 'ko', 'ru'].includes(localStorage.getItem('v35-source-reader-mode')) ? localStorage.getItem('v35-source-reader-mode') : 'bilingual';
function applySourceReaderMode(mode) {
  if (!['bilingual', 'ko', 'ru'].includes(mode)) return;
  sourceReaderMode = mode; localStorage.setItem('v35-source-reader-mode', mode);
  const dialog = $('#source-reader'); dialog.dataset.readingMode = mode;
  dialog.querySelectorAll('[data-reading-mode]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.readingMode === mode)));
}
$('#source-reader').querySelectorAll('[data-reading-mode]').forEach(button => button.addEventListener('click', () => applySourceReaderMode(button.dataset.readingMode)));
function sourceRead(sourceId, archiveSourceIds = [], readingMode = 'PHYSICAL_COPY') {
  const record = sourceRecords.get(sourceId);
  if (!record) { sayRecord('자료 목록에서 확인되지 않는 문서다.'); return; }
  const prepared = recordSourceRead(state, sourceId, maps, archiveSourceIds, readingMode);
  if (!prepared.ok) { pendingQuestReadRefresh = null; sayRecord(prepared.reason === 'source_not_present' ? '이 장소나 시점에는 아직 열람할 수 없는 자료다.' : '이 자료를 지금은 읽을 수 없다.'); return; }
  openSourceReader(record, { nextState: prepared.state, readingMode });
}
function leaveCurrentLiteraryScene() {
  const result = leaveLiteraryRealm(state, maps);
  if (!result.ok) return;
  setState(result.state);
  say('거리로 돌아왔다', `${result.state.world.date.slice(0, 4)}년의 거리다.`, []);
}
function openSourceReader(record, { nextState = null, readingMode = null } = {}) {
  const dialog = $('#source-reader'), index = sourceReaderRecords.get(record.sourceId), isTurgenev = record.sourceId === source.sourceId;
  if (!index) { sayRecord('이 자료의 서지 표시 정보를 찾지 못했다.'); return; }
  const context = isTurgenev ? index.contextKo : index.contextKo ?? record.contextKo;
  const originalLanguage = index.originalLanguage ?? 'ru';
  const originalLanguageLabel = index.originalSourceLanguageNameKo ?? (originalLanguage === 'en' ? '영어' : '러시아어');
  const provenance = [
    record.creator ?? record.author ?? '',
    record.edition ?? '',
    index.pageLocator ?? record.range ?? record.witness?.range ?? '',
  ].filter(Boolean).join('\n');
  const url = isTurgenev ? record.witness.stableRevisionUrl : record.sourceUrl;
  pendingSourceRead = nextState ? { nextState, readingMode, record } : null;
  dialog.className = `source-reader source-reader--${index.layout}`;
  const layoutLabel = index.readerLabelKo ?? ({ catalog: '서지 자료', book: '책 원문', periodical: '잡지 자료', official: '관청 문서', letter: '편지' })[index.layout] ?? '사료';
  const sourceYear = String(index.documentDate ?? index.creationDate ?? index.publicationDate ?? record.documentDate ?? '연도 미상').slice(0, 4);
  const sourceRealm = Object.values(maps).find(map => map.metadata?.mapClass === 'LITERARY_REALM' && map.metadata.sourceIds?.includes(record.sourceId));
  const sceneDate = sourceRealm?.metadata.datePrecision === 'YEAR'
    ? sourceRealm.metadata.dateDisplayKo
    : state.world.activeRealm?.sourceIds?.includes(record.sourceId) ? state.world.date : sourceRealm?.metadata.date ?? state.world.date;
  $('#source-reader-meta').textContent = `${sourceYear}년 · ${layoutLabel}`;
  $('#source-reader-title').textContent = record.titleKo;
  $('#source-reader-title-ru').lang = originalLanguage;
  $('#source-reader-title-ru').textContent = record.titleRu ?? '';
  $('#source-reader-context').textContent = context;
  $('#source-reader-provenance-text').textContent = provenance;
  $('#source-reader-ids').textContent = '';
  $('#source-reader-ids').hidden = true;
  $('#source-reader-dates').textContent = `${index.dateLabelKo ?? '문서 날짜'}: ${index.documentDate ?? index.creationDate ?? record.documentDate ?? record.dateCreated ?? '날짜 미상'} · 장면 날짜: ${sceneDate}${index.dateNoteKo ? ` · ${index.dateNoteKo}` : ''}`;
  const artworkItems = [...(index.artworks ?? []), ...(index.artwork ? [index.artwork] : [])]
    .filter(artwork => sourceAvailableOn({ accessibleToPlayerAt: artwork.availableToPlayerAt }, record, null, state.world.date));
  const artworkShelf = $('#source-reader-artworks');
  artworkShelf.hidden = artworkItems.length === 0;
  artworkShelf.replaceChildren(...artworkItems.map(artwork => {
    const figure = document.createElement('figure'); figure.className = 'source-reader-artwork';
    const image = document.createElement('img'); image.src = artwork.path; image.alt = artwork.altKo;
    const caption = document.createElement('figcaption'); caption.textContent = artwork.captionKo;
    figure.append(image, caption); return figure;
  }));
  $('#source-reader-passages').replaceChildren(...record.paragraphs.map((paragraph, index) => {
    const section = document.createElement('section'); section.className = 'source-passage';
    const label = document.createElement('h3'); label.textContent = `문단 ${index + 1} · ${originalLanguageLabel} 원문과 번역`;
    const ru = document.createElement('p'); ru.className = 'source-passage-ru'; ru.lang = originalLanguage;
    ru.textContent = paragraph.originalText ?? paragraph[originalLanguage] ?? paragraph.ru ?? '';
    const ko = document.createElement('p'); ko.className = 'source-passage-ko'; ko.lang = 'ko'; ko.textContent = paragraph.ko;
    section.append(label, ru, ko); return section;
  }));
  const links = [
    { label: `확인한 ${originalLanguageLabel} 원문 열기`, href: url, detail: index.pageLocator ?? record.range ?? record.witness?.range },
    ...(index.catalogLinks ?? []),
    ...(isTurgenev ? [{ label: '첫 간행 기록', href: record.firstPublicationSourceUrl }, { label: '잡지 서지', href: record.catalogUrl }] : []),
  ].filter(item => item.href);
  $('#source-reader-links').replaceChildren(...links.map(item => { const a = document.createElement('a'); a.href = item.href; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = item.detail ? `${item.label} · ${item.detail}` : item.label; return a; }));
  $('#source-reader-status').textContent = pendingSourceRead ? '원문과 번역을 읽은 뒤 수첩에 남기세요.' : '이미 읽은 자료입니다.';
  $('#source-reader-complete').hidden = !pendingSourceRead;
  applySourceReaderMode(sourceReaderMode);
  if (dialog.open) dialog.close();
  dialog.showModal();
  const readerScroll = dialog.querySelector('.source-reader-scroll');
  readerScroll.scrollTop = 0;
  requestAnimationFrame(() => { if (dialog.open) readerScroll.scrollTop = 0; });
}
$('#source-reader-close').addEventListener('click', () => $('#source-reader').close());
$('#source-reader-complete').addEventListener('click', () => {
  if (!pendingSourceRead) return;
  const { nextState, readingMode, record } = pendingSourceRead;
  const refreshQuestId = pendingQuestReadRefresh;
  pendingQuestReadRefresh = null;
  setState(nextState); pendingSourceRead = null; $('#source-reader').close();
  tutorialAdvance('target');
  if (refreshQuestId) {
    const questObject = currentNearby().find(item => item.type === 'quest-object' && mapObjectProperties(item).questId === refreshQuestId);
    if (questObject) inspect(questObject);
  }
  sayRecord(readingMode === 'PHYSICAL_COPY'
    ? `현장에서 읽음 · ${record.creator ?? record.author} · 현재 몸의 자료 기록에 남겼다`
    : `자료철에서 살펴봄 · ${record.creator ?? record.author} · 기록의 손님 메모에 남겼다`);
});
$('#source-reader').addEventListener('close', () => { pendingSourceRead = null; pendingQuestReadRefresh = null; });
function showSourceSummary(record = source) {
  openSourceReader(record);
}
function openSourceDrawer() {
  sourceDrawerOpen = true;
  const available = state.world.activeRealm
    ? [...(state.world.activeRealm.sourceIds ?? [])]
    : [...campaign.arcs.filter(arc => arc.id === state.world.chapterId || state.world.completedChapterIds?.includes(arc.id)).flatMap(arc => arc.sources), ...campaign.literaryRealms.map(realm => realm.sourceId)];
  const unlocked = [...new Set(available)].filter(id => {
    if (!sourceRecords.has(id)) return false;
    const sourceObject = Object.values(maps).flatMap(map => map.layers.find(layer => layer.name === 'Interactions')?.objects ?? []).find(object => object.properties?.some(property => property.name === 'sourceId' && property.value === id));
    return sourceAvailableOn(sourceReaderRecords.get(id), sourceRecords.get(id), sourceObject, state.world.date);
  });
  const sourceKindLabel = record => {
    if (record.realmClass === 'LITERARY_REALM' || record.sourceId.startsWith('LIT-')) return '문학 원문';
    return ({ catalog: '서지 자료', book: '원문', periodical: '신문·잡지', official: '공문서', letter: '편지' })[sourceReaderRecords.get(record.sourceId)?.layout] ?? '자료';
  };
  const sourceButtons = unlocked.map(id => sourceRecords.get(id)).map(record => ({ label: record.titleKo, subcopy: `${record.documentDate ?? record.date ?? '1847'} · ${sourceKindLabel(record)} · ${sourceReaderRecords.get(record.sourceId)?.pageLocator ?? record.range ?? record.witness?.range ?? ''}`, run: () => sourceRead(record.sourceId, unlocked, 'PLAYER_ARCHIVE') }));
  const realmActions = state.world.activeRealm
    ? [{ label: '장면에서 나가기', subcopy: '거리로 돌아갑니다', run: leaveCurrentLiteraryScene }]
    : campaign.literaryRealms.map(realm => ({ label: realm.entryLabelKo, subcopy: `${realm.date.slice(0, 4)}년 · 원문을 읽고 입장`, run: () => { sourceDrawerOpen = false; const card = cards.find(item => item.id === realm.hostId); const result = enterLiteraryRealm(state, maps[realm.mapId], card); if (result.ok) { setState(result.state); say(realm.titleKo, realm.introKo ?? `${card.displayNameKo}가 장면 안에 있다.`, [{ label: '자료철 열기', run: openSourceDrawer }]); } else sayRecord(result.reason === 'literary_source_unread' ? '자료철에서 해당 작품의 원문을 먼저 읽어야 한다.' : '먼저 빌린 몸을 놓아주고 다시 시도하자.'); } }));
  say(state.world.activeRealm ? '주변 자료' : '지금까지 열린 자료', state.world.activeRealm
    ? '읽은 자료가 현재 인물의 기록에 남는다.'
    : '읽은 자료가 기록에 남는다.', [...sourceButtons, ...realmActions]);
}
const eventButton = $('#history-events-open');
function selectV47Story(storyId) {
  if (state.historicalSession) { sayRecord('먼저 지금 진행 중인 현장을 나가야 다른 이야기를 고를 수 있습니다.'); return; }
  const entry = resolveV47StoryMenuEntries(state, questList, campaign).find(item => item.id === storyId);
  const guide = resolveV47StoryEntry(state, storyId, questList, campaign);
  if (!entry || !guide) return;
  let next = copy(state);
  const enteringStory = state.world.v47?.focusStoryId !== storyId;
  if (enteringStory && guide.status !== 'COMPLETE' && (storyId === 'MAIN01' || storyId === 'MAIN03')) {
    const started = startV47StoryEntry(state, storyId, questList, campaign, maps);
    if (!started.ok) { sayRecord('이 이야기를 시작할 수 없습니다.'); return; }
    next = started.state;
    if (storyId === 'MAIN03') next = advanceWorldTime(next, 1, maps);
  }
  next.world.v47 = { ...globalThis.V47MainStories.createV47State(), ...(next.world.v47 ?? {}) };
  next.world.v47.focusStoryId = storyId;
  if (enteringStory) delete next.player.dialogueGrowth.trackedDiscussion;
  setState(next);
  if (enteringStory && guide.status !== 'COMPLETE') {
    destinationPinned = localStorage.getItem('v47-destination-pin') !== 'off';
    updateHud(); requestRender();
  }
  localStorage.setItem('v33-rpg-save', saveGame(next));
  if (guide.status === 'COMPLETE') {
    say(`${entry.titleKo} · ${entry.statusLabelKo}`, entry.introKo, [
      ...(storyId === 'MAIN01' ? main01DriverReturnOption() : []),
      { label: '후일담 다시 보기', run: openJournal },
      { label: '다른 현장 고르기', run: openHistoricalEventMenu },
    ]);
    return;
  }
  const nextActions = [
    ...(missionGuidance?.target ? [{ label: '현재 목적지까지 걷기', run: () => {
      say('지금 할 일', guide.currentTaskKo, [], { keepMissionContext: true });
      updateHud(); toggleGuidedWalk();
    } }] : []),
    { label: '직접 걷기',run:()=>{destinationPinned=true;hud.hide();updateHud();requestRender();} },
    { label: '인물 고르기', run: openCharacterList },
    { label: '다른 현장 고르기', run: openHistoricalEventMenu },
  ];
  say(entry.titleKo, guide.currentTaskKo, nextActions);
}
function openHistoricalEventMenu() {
  eventButton.textContent = '역사 현장';
  if(activeDialogueHost)return;
  const storyActions = resolveV47StoryMenuEntries(state, questList, campaign).filter(entry=>entry.id!=='MAIN05').map(entry => ({
    label: `${entry.titleKo} · ${entry.statusLabelKo}`,
    subcopy: entry.id==='MAIN01'?'배포가 금지된 책 한 권이 서점에 도착했다.':'파리에서 온 신문 한 장이 금요일 모임을 뒤흔든다.',
    run: () => selectV47Story(entry.id),
  }));
  // Retain the old session readers for existing saves, but do not offer the
  // retired 1825/1836/1861 prototypes alongside the authored 1848 stories.
  const run=state.player.river?.runs.crime;
  storyActions.push({label:'죄와 벌 · '+(run?.done?'다시 시작':run?'이어서':'지금 시작'),subcopy:'라스콜리니코프의 눈으로 걷는 한여름의 페테르부르크.',run:()=>river.start('crime')});
  say('역사 현장', '', storyActions);
  $('.actions').classList.add('history-event-options');
}
function beginHistoricalEvent(event) {
  const scene = historicalScenes.get(event.id);
  if (!scene) { sayRecord('이 현장을 지금 열 수 없습니다.'); return; }
  const result = beginHistoricalSession(state, { ...scene, id: scene.eventId, entryMapId: scene.maps[0], date: event.date }, maps, cards);
  if (!result.ok) { say('현장을 열 수 없다', `준비가 끝나지 않은 인물이나 장소가 있습니다 · ${result.reason}`, [{ label: '다시 고르기', run: openHistoricalEventMenu }]); return; }
  const knownCardIds = new Set(cards.map(card => card.id));
  for (const card of result.cards) {
    if (knownCardIds.has(card.id)) continue;
    cards.push(card);
    knownCardIds.add(card.id);
  }
  result.session.world.chapterId = 'V33_1847_PRINT';
  result.session.historicalSession.visitedMapIds = [scene.maps[0]];
  result.session.historicalSession.spokenActorIds = [];
  result.session.historicalSession.completedObjectives = [];
  result.session.historicalSession.eventTitleKo = event.titleKo;
  setState(result.session);
  $('#history-events-open').textContent = `현장 · ${event.alertKo}`;
  say(event.titleKo, `${scene.introKo ?? event.openingKo}\n\n사람들을 만나고 각 구역의 일을 맡으세요. 몇몇 일은 그곳 사람의 몸으로 들어가야 처리할 수 있습니다.`, [
    { label: '인물 목록 · 바로 빙의', subcopy: '현장에 있는 사람을 골라 그 사람의 시야로 걷습니다', run: openCharacterList },
    { label: '현장을 나간다', subcopy: '원래 캠페인으로 돌아갑니다', run: () => leaveHistoricalSession(false) },
  ]);
}
function finishHistoricalEvent(event, interventions, finalReaction) {
  const key = 'v38-historical-event-records';
  let records = {};
  try { records = JSON.parse(localStorage.getItem(key) ?? '{}'); } catch { /* ignore malformed local progress */ }
  records[event.id] = { date: event.date, interventions, completedAt: new Date().toISOString() };
  localStorage.setItem(key, JSON.stringify(records));
  $('#history-events-open').textContent = '역사 현장';
  const sourceActions = [{ label: '사료 원문 열기', subcopy: `${event.sourceLabelKo} · ${event.sourceRangeKo}`, run: () => window.open(event.sourceUrl, '_blank', 'noopener,noreferrer') }];
  if (event.secondarySourceUrl) sourceActions.push({ label: '초연 기록 열기', subcopy: '고골의 집 연구 자료 · 알렉산드린스키 극장 초연', run: () => window.open(event.secondarySourceUrl, '_blank', 'noopener,noreferrer') });
  sourceActions.unshift({ label: '다른 현장 보기', subcopy: '새로운 장면을 고릅니다', run: openHistoricalEventMenu });
  say('그날 뒤에 남은 것', `당신이 남긴 기록\n${interventions.map(item => `· ${item}`).join('\n')}\n\n${finalReaction}\n\n${event.historyKo}\n\n${event.sourceLabelKo}\n${event.sourceRangeKo}`, sourceActions);
}
eventButton.addEventListener('click', openHistoricalEventMenu);
function historicalSceneForState() { return historicalScenes.get(state.historicalSession?.eventId) ?? null; }
function historicalClimaxText(scene) {
  return scene?.climaxKo ?? '세 구역을 돌고 여러 사람의 부탁을 맡았다. 이제 오늘 현장에서 무엇을 먼저 할지 고를 수 있다.';
}
function readPlayerHistoricalChoices() {
  try {
    const records = JSON.parse(localStorage.getItem('v38-historical-event-records') ?? '{}');
    return Object.entries(records).map(([eventId, record]) => {
      const scene = historicalPlay.find(event => event.eventId === eventId);
      const allowedChoiceIds = new Set([...(scene?.choices.map(choice => choice.id) ?? []),
        ...(scene?.fieldActions ?? []).flatMap(action => action.options.map(option => `${action.id}:${option.id}`)),
        ...(scene?.objectives ?? []).flatMap(objective => [...historicalConversationChoices(eventId, objective.id).map(option => `${objective.id}:${option.id}`), `${objective.id}:defer`])]);
      return { eventId, record, allowedChoiceIds, scene };
    })
      .filter(({ record, allowedChoiceIds }) => record?.completedAt && allowedChoiceIds.size
        && (record.choices ?? []).some(choice => allowedChoiceIds.has(choice.id)))
      .sort((a, b) => String(b.record.completedAt).localeCompare(String(a.record.completedAt))).slice(0, 3)
      .map(({ eventId, record, allowedChoiceIds, scene }) => ({ eventId,
        choices: [...new Set((record.choices ?? []).filter(choice => allowedChoiceIds.has(choice.id)).map(choice => choice.id))].slice(-12),
        groupGatherings: (record.groupGatherings ?? []).flatMap(gathering => {
          const action = scene?.fieldActions.find(item => item.id === gathering?.actionId && Array.isArray(item.gatherActorIds));
          if (!action || !Array.isArray(gathering.actorIds)) return [];
          const actorIds = [...new Set(gathering.actorIds)].filter(id => action.gatherActorIds.includes(id));
          return actorIds.length ? [{ actionId: action.id, actorIds }] : [];
        }).slice(-4) }));
  } catch { return []; }
}
function leaveHistoricalSession(record = true) {
  const session = state.historicalSession, event = historicalEvents.find(item => item.id === session?.eventId);
  if (!session || !event) return;
  if (record) {
    let records = {};
    try { records = JSON.parse(localStorage.getItem('v38-historical-event-records') ?? '{}'); } catch { /* ignore malformed local progress */ }
    records[event.id] = { date: event.date, choices: session.choices, actionOutcomes: session.actionOutcomes ?? {},
      elapsedMinutes: session.elapsedMinutes ?? 0, groupGatherings: session.groupGatherings ?? [], physicalMoves: session.physicalMoves ?? [],
      effects: state.world.historicalEventEffects?.[event.id] ?? {}, visitedMapIds: session.visitedMapIds ?? [],
      spokenActorIds: session.spokenActorIds ?? [], completedObjectives: session.completedObjectives ?? [], completedAt: new Date().toISOString() };
    localStorage.setItem('v38-historical-event-records', JSON.stringify(records));
  }
  setState(exitHistoricalSession(state));
  $('#history-events-open').textContent = '역사 현장';
  if (!record) { say('거리로 돌아왔다', '현장을 나와 원래 자리로 돌아왔습니다.', []); return; }
  const sources = [{ label: '사료 원문 열기', subcopy: `${event.sourceLabelKo} · ${event.sourceRangeKo}`, run: () => window.open(event.sourceUrl, '_blank', 'noopener,noreferrer') }];
  if (event.secondarySourceUrl) sources.push({ label: '초연 자료 열기', run: () => window.open(event.secondarySourceUrl, '_blank', 'noopener,noreferrer') });
  sources.unshift({ label: '다른 현장 보기', subcopy: '새로운 장소로 들어갑니다', run: openHistoricalEventMenu });
  const finalChoice = [...(session.choices ?? [])].reverse().map(choice => event.choices?.find(item => item.id === choice.id)).find(Boolean);
  const personalAftermath = finalChoice?.aftermathKo ? `\n\n${finalChoice.aftermathKo}` : '';
  say('그날의 선택', `${event.titleKo}\n\n${session.choices.map(choice => `· ${choice.textKo}`).join('\n')}${personalAftermath}\n\n${historicalScenes.get(event.id)?.closingKo ?? event.historyKo}\n\n${event.sourceLabelKo} · ${event.sourceRangeKo}`, sources);
}
function startHistoricalConversation(card) {
  const scene = historicalSceneForState(), session = state.historicalSession;
  const actorId = card.id.split(':').at(-1), person = scene?.actors.find(item => item.id === actorId);
  if (!scene || !person) { sayRecord('지금은 그 사람과 이야기할 수 없습니다.'); return; }
  const speakerKey = dialogueKey(state.player.embodiment, card.id); ++dialogueGeneration;
  activeDialogueHost = card.id; activeDialogueKey = speakerKey; dialogueRequestPending = false; updateHud();
  tutorialAdvance('talk');
  const alreadySpoken = (session.spokenActorIds ?? []).includes(person.id);
  let line = person.lines[alreadySpoken ? Math.min(1, person.lines.length - 1) : 0];
  const playerPosition = state.player.position;
  const joiningVoices = scene.actors.filter(other => other.id !== person.id && other.mapId === state.world.currentMapId)
    .map(other => ({ other, host: state.hosts[`historical:${scene.eventId}:${other.id}`] }))
    .filter(({ host }) => Boolean(host))
    .sort((a, b) => Math.abs(a.host.position.x - playerPosition.x) + Math.abs(a.host.position.y - playerPosition.y)
      - Math.abs(b.host.position.x - playerPosition.x) - Math.abs(b.host.position.y - playerPosition.y))
    .slice(0, 4).map(({ other }) => `${other.nameKo}  ${other.lines[0]}`);
  if (joiningVoices.length) line += `\n\n${joiningVoices.join('\n')}`;
  dialogueCurrentLines.set(speakerKey, line);
  const topicGuide = person.sceneTopicsKo?.length ? ` 물어볼 내용 · ${person.sceneTopicsKo.join(' · ')}.` : '';
  const guide = historicalParticipantGuide(scene, person.id, session, state.player.embodiment?.split(':').at(-1));
  showConversation(card, line, [guide?.conversationPromptKo ?? person.sceneTopicsKo?.[0] ?? '지금 현장에서 벌어진 일을 묻는다'],
    `퀘스트 대화 · ${guide?.talkToNamesKo[0] ?? person.nameKo}에게 이 질문을 하세요. 답변 뒤 반응을 선택해야 대화가 기록됩니다.${guide?.afterConversationKo ? ` 다음 할 일 · ${guide.afterConversationKo}` : ''}${topicGuide}`);
}
function resolveHistoricalConversation(scene, person, response) {
  let next = advanceHistoricalSessionTime(state, response.stance === 'defer' ? 1 : 2, maps, advanceWorldTime);
  if (!(next.historicalSession.spokenActorIds ?? []).includes(person.id)) {
    next = copy(next); next.historicalSession.spokenActorIds.push(person.id);
  }
  if (response.stance && !['defer', 'wait', 'close'].includes(response.stance)) {
    next.historicalSession.pledgedActorIds ??= [];
    if (!next.historicalSession.pledgedActorIds.includes(person.id)) next.historicalSession.pledgedActorIds.push(person.id);
  }
  next = copy(next);
  next.historicalSession.conversationOutcomes ??= {};
  next.historicalSession.conversationOutcomes[person.id] = { choiceId: response.id,
    stance: response.stance ?? 'defer', objectiveId: person.objectiveId };
  const dialogueChoiceId = `${person.objectiveId}:${response.id}`;
  next = recordHistoricalChoice(next, { id: dialogueChoiceId, textKo: `${person.nameKo}에게 “${response.labelKo}”라고 답했다` });
  setState(next);
  const completed = new Set(next.historicalSession.completedObjectives), visited = new Set(next.historicalSession.visitedMapIds ?? []);
  const unlocked = canConcludeHistoricalSession(next, scene);
  const actions = unlocked ? scene.choices.map(choice => ({ label: choice.label, run: () => {
    setState(recordHistoricalChoice(state, { id: choice.id, textKo: choice.textKo })); leaveHistoricalSession(true);
  } })) : [
    { label: '현장 인물 목록', subcopy: historicalSessionProgressLabelKo(scene, next.historicalSession), run: openCharacterList },
    { label: '현장을 나간다', subcopy: '원래 자리로 돌아갑니다', run: () => leaveHistoricalSession(false) },
  ];
  const participantGuide = historicalParticipantGuide(scene, person.id, next.historicalSession, next.player.embodiment?.split(':').at(-1));
  const reaction = historicalReplyText(person, response) || '그 사람은 고개를 끄덕이고 현장으로 돌아갔다.';
  const nextHint = participantGuide?.afterConversationKo ?? '대화 답변을 기록했습니다. 현장 인물 목록에서 다음 부탁을 확인하세요.';
  say(person.nameKo, `${reaction}\n\n${nextHint}\n\n${historicalSessionProgressLabelKo(scene, next.historicalSession)}${unlocked ? `\n\n${historicalClimaxText(scene)}` : ''}`, actions);
}
function startHistoricalAction(scene, action) {
  const event = historicalEvents.find(item => item.id === scene.eventId);
  const selected = state.historicalSession.actionOutcomes?.[action.id];
  if (selected) {
    const priorChoice = action.options.find(option => option.id === selected);
    say(action.propKo, priorChoice?.textKo ?? '이미 이 일은 처리했다.', []);
    return;
  }
  const requiredActor = scene.actors.find(person => person.id === action.requiredActorId);
  if (requiredActor && state.player.embodiment !== `historical:${scene.eventId}:${requiredActor.id}`) {
    say(action.propKo, `${action.promptKo}\n\n${requiredActor.nameKo}의 몸으로 현장에 들어가야 이 일을 맡을 수 있습니다.`, [
      { label: `${requiredActor.nameKo}로 전환`, subcopy: '현장 인물 목록에서 몸을 바꿉니다', run: openCharacterList },
      { label: '현장을 계속 걷는다', subcopy: '이 결정은 보류됩니다', run: () => say(event.titleKo, '사람들과 이야기를 나누고 현장을 계속 살펴보자.', []) },
    ]);
    return;
  }
  const priorEffects = state.world.historicalEventEffects?.[scene.eventId] ?? {};
  const availableOptions = action.options.filter(option => !option.requiresEffects
    || Object.entries(option.requiresEffects).every(([key, value]) => priorEffects[key] === value));
  say(action.propKo, action.promptKo, availableOptions.map(option => ({ label: option.labelKo, run: () => {
    const result = performHistoricalAction(state, scene, action.id, option.id);
    if (!result.ok) { sayRecord(result.reason === 'wrong_historical_area' ? '먼저 그 장소로 걸어가야 합니다.' : result.reason === 'wrong_historical_actor' ? `${requiredActor?.nameKo ?? '현장 인물'}의 몸으로 바꿔야 합니다.` : '이 일은 이미 처리했거나 지금 선택할 수 없습니다.'); return; }
    const next = advanceHistoricalSessionTime(result.state, action.durationMinutes ?? 3, maps, advanceWorldTime);
    const responderIds = new Set([...scene.actors.filter(person => person.mapId === action.mapId && person.objectiveId === action.objectiveId).map(person => person.id), ...(action.gatherActorIds ?? [])]);
    const responders = scene.actors.filter(person => person.mapId === action.mapId && responderIds.has(person.id))
      .map(person => ({ person, host: next.hosts[`historical:${scene.eventId}:${person.id}`] })).filter(({ host }) => host);
    const movingActorIds = new Set((option.sceneMoves ?? []).map(move => move.actorId));
    const gatheringMinute = next.world.clockMinutes ?? 0;
    for (const { person, host } of responders) {
      if (movingActorIds.has(person.id) || host.id === next.player.embodiment) continue;
      const stagingPosition = action.gatherPositions?.find(item => item.actorId === person.id)?.position ?? action.position;
      host.currentActivityKo = `${action.propKo} 쪽으로 걸어간다`;
      host.activeGoal = null;
      host.plannedPath = { key: null, tiles: [] };
      host.mapRoutePlan = { key: null, route: null };
      host.schedule = [1, 31, 61].map(offset => ({ atMinute: gatheringMinute + offset, mapId: action.mapId,
        position: { ...stagingPosition }, activityKo: `${action.propKo}에서 사람들과 의논한다` }));
    }
    setState(next);
    const completed = next.historicalSession.completedObjectives.length;
    const nextAction = scene.fieldActions.find(item => item.objectiveId !== action.objectiveId && !next.historicalSession.actionOutcomes?.[item.id]);
    const unlocked = canConcludeHistoricalSession(next, scene);
    const followups = unlocked ? scene.choices.map(choice => ({ label: choice.label, run: () => {
      setState(recordHistoricalChoice(state, { id: choice.id, textKo: choice.textKo })); leaveHistoricalSession(true);
    } })) : [
      { label: '현장 인물 목록', subcopy: '다른 사람의 시야로 바꾸어 직접 움직입니다', run: openCharacterList },
      { label: '계속 걷기', subcopy: '주변 사람과 다른 현장 물건을 살펴봅니다', run: () => say(event.titleKo, '사람들과 이야기를 나누고 현장을 계속 살펴보자.', []) },
    ];
    const requirements = scene.conclusionRequirements ?? { spokenActors: 8, completedObjectives: 5, requiredRoleActions: 3 };
    const roleCount = scene.fieldActions.filter(item => item.requiredActorId && next.historicalSession.actionOutcomes?.[item.id]).length;
    const groupReaction = option.groupReactionKo ? `\n\n${option.groupReactionKo}` : '';
    say(action.propKo, `${option.textKo}.${responders.length ? ` ${responders.map(item => item.person.nameKo).join('과 ')}는 ${action.propKo} 쪽으로 발걸음을 옮긴다.` : ''}${groupReaction}\n\n현장에 ${next.historicalSession.elapsedMinutes}분이 흘렀다. 사람들은 다음 자리로 움직이고 있다.\n현장 일 ${Math.min(completed, requirements.completedObjectives)}/${requirements.completedObjectives} · 맡은 역할 ${Math.min(roleCount, requirements.requiredRoleActions)}/${requirements.requiredRoleActions}${nextAction && !unlocked ? ` · 다음에는 ${nextAction.propKo} 쪽을 살펴볼 수 있다.` : ''}${unlocked ? `\n\n${historicalClimaxText(scene)}` : ''}`, followups);
  } })));
}
function continuationFor(activeQuest) {
  if (activeQuest.realmId || activeQuest.chapterId?.startsWith('LITERARY_')) return [{ label: '장면에서 나가기', run: leaveCurrentLiteraryScene }, { label: '자료철 열기', run: openSourceDrawer }];
  const progressionCampaign = campaignForV47StoryProgress(campaign, state.world.v47?.focusStoryId,
    state.world.chapterId, questList);
  const arcIndex = progressionCampaign.arcs.findIndex(arc => arc.id === state.world.chapterId), arc = progressionCampaign.arcs[arcIndex];
  const questIndex = arc?.questIds.indexOf(activeQuest.id) ?? -1;
  const returnToCurrentGoal = () => {
    destinationPinned = Boolean(missionGuidance.target);
    updateHud();
    say(missionGuidance.questTitleKo ?? activeQuest.titleKo, `${missionGuidance.actionKo ?? ''}${missionGuidance.placeKo ? ` · ${missionGuidance.placeKo}` : ''}\n${missionGuidance.howKo ?? ''}`, []);
  };
  if (state.quests[activeQuest.id]?.status !== 'resolved') {
    if (activeQuest.date > state.world.date) {
      const [nextYear, nextMonth, nextDay] = activeQuest.date.split('-').map(Number);
      const dateLabel = nextYear !== Number(state.world.date.slice(0, 4)) ? `${nextYear}년 ${nextMonth}월 ${nextDay}일` : `${nextMonth}월 ${nextDay}일`;
      return [{ label: `${dateLabel} 자료로 이어가기`, subcopy: `연표 ${state.world.date} → ${activeQuest.date} · 다음 문서가 만들어진 뒤로 진행합니다`, run: () => {
        const advanced = advanceCampaignDate(state, activeQuest.date, progressionCampaign, questList);
        if (!advanced.ok) { sayRecord(`날짜를 진행할 수 없음 · ${advanced.reason}`); return; }
        setState(advanced.state);
        localStorage.setItem('v33-rpg-save', saveGame(advanced.state));
        say(activeQuest.titleKo, activeQuest.premiseKo, [{ label: '열람 가능한 자료 확인', run: openSourceDrawer }], { keepMissionContext: true });
      } }];
    }
    return [{ label: '현재 목표로 돌아가기', subcopy: '표시된 장소와 다음 행동을 다시 확인합니다 · 연표 날짜는 그대로 둡니다', run: returnToCurrentGoal }];
  }
  if (questIndex < 0) {
    const nextLifeStage = activeQuest.lifeChain && questList.find(quest => quest.lifeChain?.id === activeQuest.lifeChain.id
      && quest.lifeChain.stage === activeQuest.lifeChain.stage + 1);
    if (nextLifeStage && state.quests[nextLifeStage.id]?.status !== 'resolved') {
      const nextMapName = maps[nextLifeStage.entry?.mapId]?.metadata.displayNameKo ?? '다음 장소';
      return [{ label: `다음 막으로 이어가기 · ${nextLifeStage.lifeChain.stage}/${nextLifeStage.lifeChain.stageCount}`,
        subcopy: `${nextLifeStage.premiseKo} · ${nextMapName} · 같은 날짜의 생활 기록이며 연표는 이동하지 않습니다`,
        run: () => {
          destinationPinned = true;
          updateHud();
          say(nextLifeStage.titleKo, `${nextLifeStage.premiseKo}\n\n${missionGuidance.actionKo} · ${missionGuidance.placeKo}\n${missionGuidance.howKo}`, []);
        } }];
    }
    return [{ label: '현재 인물의 다음 목표 확인하기', subcopy: '이 사람의 생활 기록은 역사 연표와 별도로 이어집니다', run: returnToCurrentGoal }];
  }
  const optionalQuestIds = (arc?.optionalQuestIds ?? []).filter(id => {
    const quest = questsById.get(id);
    return quest && (quest.prerequisiteQuestIds ?? []).every(id => state.quests[id]?.status === 'resolved');
  });
  const laterQuest = [...(arc?.questIds.slice(questIndex + 1) ?? []), ...optionalQuestIds]
    .map(id => questsById.get(id)).find(quest => quest && state.quests[quest.id]?.status !== 'resolved');
  if (laterQuest) { const [nextYear, nextMonth, nextDay] = laterQuest.date.split('-').map(Number);
    const dateLabel = nextYear !== Number(state.world.date.slice(0, 4)) ? `${nextYear}년 ${nextMonth}월 ${nextDay}일` : `${nextMonth}월 ${nextDay}일`;
    return [{ label: laterQuest.date > state.world.date ? `${dateLabel} 자료로 이어가기` : '같은 날의 다음 기록 열기', subcopy: `연표 ${state.world.date} → ${laterQuest.date} · 다음 문서가 만들어진 뒤로 진행합니다`, run: () => {
    if (laterQuest.date > state.world.date) {
      const advanced = advanceCampaignDate(state, laterQuest.date, progressionCampaign, questList);
      if (!advanced.ok) { sayRecord(`날짜를 진행할 수 없음 · ${advanced.reason}`); return; }
      setState(advanced.state);
      localStorage.setItem('v33-rpg-save', saveGame(advanced.state));
    }
    say(laterQuest.titleKo, laterQuest.premiseKo, [{ label: '열람 가능한 자료 확인', run: openSourceDrawer }], { keepMissionContext: true });
  } }]; }
  const nextArc = arcIndex >= 0 ? campaign.arcs[arcIndex + 1] : null;
  if (nextArc && arc?.questIds.every(id => state.quests[id]?.status === 'resolved')) return [{ label: `${nextArc.date.slice(0, 4)}년으로 이어가기`, subcopy: '다음 장을 시작합니다 · 역사 연표가 앞으로 이동합니다', run: () => {
    const advanced = advanceChapter(state, nextArc.id, progressionCampaign, maps);
    if (!advanced.ok) { sayRecord(`다음 장을 열 수 없음 · ${advanced.reason}`); return; }
    setState(advanced.state);
    localStorage.setItem('v33-rpg-save', saveGame(advanced.state));
    say(nextArc.titleKo, `기록은 다음 연도로 이어졌다. ${nextArc.date.slice(0, 4)}년의 거리에서 새 사건을 살펴보자.`, [{ label: '자료철 열기', run: openSourceDrawer }], { keepMissionContext: true });
  } }];
  if (nextArc) return [{ label: '현재 장의 남은 목표 확인하기', subcopy: '이 장의 기록을 마친 뒤에만 다음 해로 이동합니다', run: returnToCurrentGoal }];
  return [{ label: '마지막 기록을 정리한다', subcopy: '독서 모임 선택과 진급 시험을 마친 뒤 다섯 결말을 확인합니다', run: showLearningHub }];
}

function main01DriverReturnOption() {
  const flags = state.world.worldFlags ?? {};
  if (!state.player.embodiment || !canReturnToMain01Driver(state) || flags.V47_A11_RETURN_STARTED) return [];
  return [{ label: '마부에게 돌아간다', run: () => {
    const next = copy(state);
    next.world.worldFlags.V47_A11_RETURN_STARTED = true;
    setState(next);
    localStorage.setItem('v33-rpg-save', saveGame(state));
    destinationPinned = true;
    updateHud();
    say('마부에게 돌아가다', '스테판 · 어머니가 보내신 빵이에요. 제 몫은 제가 가져갈게요. 형님도 오시겠어요?\n\n알렉세이는 장갑을 집어 들었다.', [], { keepMissionContext: true });
  } }];
}

function inspectMain01ReturnDoor(door) {
  if (!state.player.embodiment || main01ReturnDoor(state)?.step !== door || currentMap().mapId !== 'nevsky'
    || !currentNearby().some(object => mapObjectProperties(object).v47DriverDoor === door)) return;
  if (door === 'front') {
    const next = copy(state);
    next.world.worldFlags.V47_A11_FRONT_DOOR_SEEN = true;
    setState(next);
    localStorage.setItem('v33-rpg-save', saveGame(state));
    say('바실리 댁 정문', '알렉세이가 정문을 두드리려다 손을 내렸다.\n\n알렉세이 · 이쪽으로 오너라. 부엌문은 담 끝에 있다.', [], { keepMissionContext: true });
    return;
  }
  say('담장 끝 부엌문', '문틈에 불빛이 비쳤다. 안에서 무거운 짐을 끄는 소리가 났다.', [
    { label: '문을 두드리고 마부를 기다린다', run: () => {
      if (main01ReturnDoor(state)?.step !== door || !currentNearby().some(object => mapObjectProperties(object).v47DriverDoor === door)) return;
      const next = copy(state);
      next.world.worldFlags.V47_A11_DRIVER_MET = true;
      next.ledger.push({ eventType: 'V47_MAIN01_DRIVER_VISIT', questId: 'V47_MAIN01_A11', actionId: 'V47_A11_KNOCK_KITCHEN_DOOR',
        actorHostId: next.player.embodiment, mapId: 'nevsky', date: next.world.date });
      setState(next);
      localStorage.setItem('v33-rpg-save', saveGame(state));
      say('담장 끝 부엌문', '알렉세이가 제 이름을 대고 나서 한참 뒤에 빗장이 풀렸다. 문 옆에 이불이 묶여 있었다.\n\n마부 · 이 방을 아침까지 비우랍니다.\n알렉세이 · 주인께 다시 가 보겠네.\n마부 · 벌써 주무십니다, 나리.\n\n마부는 스테판이 내민 빵을 반으로 갈라 한쪽을 도로 쌌다.', continuationFor(questsById.get('V47_MAIN01_A11')));
    } },
  ], { keepMissionContext: true });
}
function civicWitnesses(object, offenderId) {
  const tile = { x: Math.floor(object.x / 16), y: Math.floor(object.y / 16) };
  return Object.values(state.hosts).filter(person => person.id !== offenderId && person.historicalAliveAndPresent && person.mapId === state.world.currentMapId
    && Math.abs(person.position.x - tile.x) + Math.abs(person.position.y - tile.y) <= 4).map(person => person.id);
}
function requireCivicHost(serviceName) {
  const hostId = state.player.embodiment;
  if (!hostId) { say(serviceName, '돈을 내거나 장부에 이름을 남기려면 먼저 이곳을 드나드는 사람의 몸을 빌려야 합니다.', []); return null; }
  return hostId;
}
function buyCityProduct(product, hostId) {
  const result = purchaseCityProduct(state, { hostId, productId: product.id });
  if (!result.ok) {
    const reason = { insufficient_funds: '주머니에 든 돈이 모자랍니다.', money_not_established: '이 인물의 소지금은 기록에 없어 거래할 수 없습니다.' }[result.reason] ?? '지금은 거래할 수 없습니다.';
    sayRecord(reason); return;
  }
  setState(result.state);
  const readingChoices = product.id === 'newspaper_1847_01' ? [
    { label: '구입한 호를 읽는다', run: () => sourceRead(source.sourceId, [source.sourceId], 'PLAYER_ARCHIVE') },
    { label: '권호 정보 보기', run: () => sourceRead(product.sourceId, [product.sourceId], 'PLAYER_ARCHIVE') },
  ] : [];
  say('가판대에서 물건을 샀다', `${product.titleKo} · ${product.priceKopeks}코페이카`, readingChoices);
  sayRecord(`${product.titleKo} 구입 · ${product.priceKopeks} 코페이카`);
}
function openBooksellerCounter() {
  const hostId = requireCivicHost('레프의 가판');
  const products = CITY_PRODUCTS.map(product => ({ label: `${product.titleKo} · ${product.priceKopeks} 코페이카`, subcopy: product.kind === 'periodical' ? '출판된 호를 소장합니다 · 구매 내역이 장부에 남습니다.' : '신문 제작이나 발송에 쓰입니다 · 소지품에 추가됩니다.', disabled: !hostId || hostId === 'bookseller_lev' || !Number.isFinite(state.hosts[hostId]?.money?.amount) || state.hosts[hostId].money.amount < product.priceKopeks, run: () => hostId && buyCityProduct(product, hostId) }));
  if (hostId) products.push({ label: '신문 한 부를 값을 치르지 않고 가져간다', subcopy: '레프와 거리의 목격자가 볼 수 있습니다 · 발각되면 경찰 접수실로 연행되고 신문은 압수됩니다.', run: () => performSuspiciousAct('TAKE_UNPAID_NEWSPAPER', hostId, currentNearby().find(item => item.type === 'shop-counter')) });
  say('레프의 서적·신문 가판', `물품값은 게임 진행을 위한 설정 금액입니다. 현재 소지금 · ${describeHostMoney(hostId ? state.hosts[hostId].money : { amount: null })}`, products);
}
function showPrintedIssue(issue, hostId) {
  const read = readNewspaperIssue(state, { hostId, issueId: issue.id });
  if (!read.ok) { sayRecord('그 호를 가진 사람만 펼쳐 볼 수 있습니다.'); return; }
  if (!read.alreadyRead) setState(read.state);
  const marketInterview = issue.eventId === 'E23';
  const provenance = marketInterview ? `취재원 · ${cards.find(card => card.id === 'street_vendor_matryona')?.displayNameKo ?? '마트료나'} · 발행일 ${issue.publishedDate}`
    : `자료 · ${issue.sourceId} · 발행일 ${issue.publishedDate}`;
  const actions = marketInterview ? [] : [
    { label: '근거 원문을 함께 읽는다', subcopy: '인쇄한 기사의 바탕이 된 자료를 엽니다.', run: () => sourceRead(issue.sourceId, [issue.sourceId], 'PLAYER_ARCHIVE') },
  ];
  say(issue.titleKo, `${issue.editorialKo}\n\n${issue.bodyKo}\n\n${provenance}`, actions);
  $('#mission-tracker').hidden = true;
  if (marketInterview) {
    const journal = $('.journal'), article = $('#journal-text');
    const overflow = article.getBoundingClientRect().bottom - journal.getBoundingClientRect().bottom;
    if (overflow > 0) journal.scrollTop += overflow;
  }
  sayRecord(read.alreadyRead ? '이미 읽은 호입니다.' : marketInterview ? '신문을 읽었다 · 마트료나의 전언을 알게 됐다.' : '신문을 읽었다 · 근거 자료가 수첩에 기록됐다.');
}
function circulateIssue(hostId, issueId, route) {
  const result = circulateNewspaperIssue(state, { hostId, issueId, route });
  if (!result.ok) { sayRecord(({ envelope_missing: '먼저 발송용 봉투를 사세요.', insufficient_postage: '우편료 4코페이카가 부족합니다.', issue_not_owned: '그 신문은 지금 소지품에 없습니다.' })[result.reason] ?? '이 경로로 보낼 수 없습니다.'); return; }
  setState(result.state);
  const resultText = route === 'postal' ? '한 부를 봉투에 넣어 지방행 묶음에 맡겼습니다. 도착 여부는 아직 알 수 없습니다.' : '한 부를 가판에 놓아 거리 독자에게 건넸습니다.';
  say('호외를 배포했다', resultText, []);
  sayRecord(route === 'postal' ? '발송료 4 코페이카 · 봉투 1개 사용' : '거리 배포 기록 · 신문 1부 사용');
}
function openNewsstand() {
  const hostId = requireCivicHost('신문 가판');
  if (!hostId) return;
  const civic = state.player.civic ?? { publishedIssues: [] };
  const host = state.hosts[hostId];
  const issues = civic.publishedIssues.filter(issue => host.inventory.includes(`newspaper_issue:${issue.id}`) || civic.circulatedIssues.some(entry => entry.issueId === issue.id && entry.route === 'street'));
  const actions = issues.flatMap(issue => {
    const ownsIssue = host.inventory.includes(`newspaper_issue:${issue.id}`);
    const read = { label: `${ownsIssue ? '소장한 호 읽기' : '거리 독자가 놓고 간 호 읽기'} · ${issue.titleKo}`, subcopy: issue.eventId === 'E23'
      ? '마트료나가 전한 말을 실었습니다 · 읽으면 이 인물이 소문을 듣습니다.'
      : '기사의 바탕이 된 자료를 함께 확인할 수 있습니다 · 읽은 자료가 수첩에 남습니다.', run: () => showPrintedIssue(issue, hostId) };
    if (!ownsIssue) return [read];
    return [read,
      { label: `거리 독자에게 나눈다 · ${issue.titleKo}`, subcopy: '가판에 공개합니다 · 이 거리의 다른 인물이 읽고 근거를 확인할 수 있습니다.', run: () => circulateIssue(hostId, issue.id, 'street') },
      { label: `지방행 우편으로 보낸다 · ${issue.titleKo}`, subcopy: '발송 장부에 남습니다 · 봉투 1개와 우편료 4코페이카를 씁니다.', disabled: !host.inventory.includes('envelope_bundle') || host.money.amount < 4, run: () => circulateIssue(hostId, issue.id, 'postal') },
    ];
  });
  if (!issues.length) actions.push({ label: '아직 배포할 호외가 없다', subcopy: '인쇄소 편집대에서 자료를 확인하고 신문용 종이와 잉크로 한 부를 만들어 오세요.', disabled: true, run() {} });
  say('거리 신문 가판', `${issues.length ? `소장하거나 거리 독자가 놓고 간 호외 ${issues.length}부가 있습니다.` : '이 가판은 신문이 독자에게 닿는 곳입니다.'}\n\n《현대인》 1847년 제1호의 출판 자료는 레프에게서 구입할 수 있습니다.`, actions);
}
function printIssue(story, hostId) {
  const result = publishNewspaperIssue(state, { hostId, storyId: story.id });
  if (!result.ok) {
    const missing = result.reason === 'source_not_read_by_editor' ? '이 편집자가 먼저 근거 자료를 읽어야 합니다.' : result.reason === 'printing_supplies_missing' ? '신문용 종이 한 묶음과 인쇄용 잉크가 필요합니다.' : result.reason === 'not_newsroom_staff' ? '교정·편집을 맡은 사람의 몸이 필요합니다.' : '지금은 이 호를 인쇄할 수 없습니다.';
    sayRecord(missing); return;
  }
  setState(result.state);
  const printRecord = story.id === 'MARKET_RUMOR_NOTE_E23' ? '마트료나의 전언과 인쇄 날짜를 남겼습니다.' : '확인한 자료와 인쇄 날짜를 함께 남겼습니다.';
  say('거리 신문을 인쇄했다', `${story.titleKo} · 종이와 잉크를 사용했습니다. ${printRecord}`, [{ label: '새 호를 읽는다', subcopy: '인쇄한 문장을 펼쳐 봅니다.', run: () => showPrintedIssue(result.issue, hostId) }]);
  sayRecord(`신문 발행 · ${story.titleKo}`);
}
function shareEditorialSource(story, hostId) {
  const result = shareSourceWithEditor(state, { hostId, sourceId: story.sourceId });
  if (!result.ok) { sayRecord(result.reason === 'source_not_read_by_player' ? '먼저 원문을 읽고 자료철에 남기세요.' : '편집대에서 자료를 전달할 수 없습니다.'); return; }
  if (!result.alreadyKnown) setState(result.state);
  say('근거를 편집자에게 건넸다', `「${story.sourceId}」를 확인한 기록과 함께 ${cards.find(card => card.id === hostId)?.displayNameKo}의 편집 수첩에 옮겼습니다.`, []);
  sayRecord('자료 전달 · 원문 확인과 편집자 인계가 장부에 남았다.');
}
function openNewsroomDesk() {
  const hostId = requireCivicHost('거리 신문 편집대');
  if (!hostId) return;
  const host = state.hosts[hostId], stories = NEWSPAPER_STORIES.filter(story => story.date <= state.world.date
    && (story.id !== 'MARKET_RUMOR_NOTE_E23' || (state.world.livingEventStates?.E23?.stage === 'EDITORIAL_NOTE_TAKEN'
      && state.world.livingEventStates.E23.editorialNote?.editorHostId === hostId)));
  const actions = stories.map(story => {
    const hasSource = story.id === 'MARKET_RUMOR_NOTE_E23' ? host.inventory.includes('editorial-note:E23')
      : host.knownEvidenceIds.includes(story.sourceId);
    const hasSupplies = host.inventory.includes('newsprint_sheet') && host.inventory.includes('printing_ink');
    const allowedEditor = ['printer_ekaterina', 'editor_sofia', 'nekrasov_reconstruction'].includes(hostId);
    const sourceContext = story.id === 'MARKET_RUMOR_NOTE_E23' ? '마트료나에게 직접 들은 말입니다 · 신문 한 부와 종이, 잉크를 씁니다.'
      : `${story.sourceId}에 근거한 기사 · 신문 1부와 종이, 잉크를 씁니다.`;
    return { label: `호외 인쇄 · ${story.titleKo}`, subcopy: !allowedEditor ? '교정·편집을 맡은 사람과 함께 오세요.' : !hasSource ? `먼저 편집자가 근거를 읽어야 합니다 · ${story.sourceId}` : !hasSupplies ? '신문용 종이 한 묶음과 인쇄용 잉크가 필요합니다.' : sourceContext, disabled: !allowedEditor || !hasSource || !hasSupplies, run: () => printIssue(story, hostId) };
  });
  const remoteSources = stories.filter(item => !host.knownEvidenceIds.includes(item.sourceId)).filter(story => {
    if (state.player.observedEvidenceIds?.includes(story.sourceId)) return false;
    const map = mapWithSource(story.sourceId);
    return map && map.mapId !== state.world.currentMapId;
  });
  for (const story of stories.filter(item => !host.knownEvidenceIds.includes(item.sourceId))) {
    if (state.player.observedEvidenceIds?.includes(story.sourceId)) {
      actions.push({ label: `확인한 자료 전달 · ${story.titleKo}`, subcopy: `${story.sourceId} · 편집자에게 원문을 확인한 기록을 넘깁니다.`, run: () => shareEditorialSource(story, hostId) });
      continue;
    }
    const sourceMap = mapWithSource(story.sourceId);
    if (sourceMap?.mapId === state.world.currentMapId) actions.push({ label: `근거 자료 읽기 · ${story.titleKo}`, subcopy: `${story.sourceId} · 이 편집자가 인쇄소에서 원문을 읽고 수첩에 기록합니다.`, run: () => sourceRead(story.sourceId) });
  }
  const sealed = currentNearby().find(item => mapObjectProperties(item).serviceId === 'sealed-dispatch');
  if (sealed) actions.push({ label: '봉인된 발송 묶음을 허락 없이 연다', subcopy: '편집자와 배달원이 알 수 있습니다 · 발각되면 경찰 접수실로 연행됩니다.', run: () => performSuspiciousAct('OPEN_SEALED_DISPATCH', hostId, sealed) });
  const remoteNote = remoteSources.length ? `\n\n다음 원문은 ${remoteSources.map(story => `${mapWithSource(story.sourceId)?.metadata.displayNameKo ?? '다른 장소'}에서 직접 읽으세요.`).join(' ')}` : '';
  say('거리 신문 편집대', `자료를 읽고 종이와 잉크를 준비하면 호외를 인쇄할 수 있습니다.${remoteNote}\n\n현재 가진 종이 ${host.inventory.filter(item => item === 'newsprint_sheet').length}묶음 · 잉크 ${host.inventory.filter(item => item === 'printing_ink').length}병`, actions);
}
function performSuspiciousAct(actId, hostId, object) {
  if (!object) { sayRecord('현장을 찾지 못했습니다.'); return; }
  const result = commitSuspiciousAct(state, { hostId, actId, witnessIds: civicWitnesses(object, hostId), maps });
  if (!result.ok) { sayRecord('지금은 그 행동을 할 수 없습니다.'); return; }
  setState(result.state);
  if (result.arrested) {
    const names = result.witnessed.map(id => cards.find(card => card.id === id)?.displayNameKo).filter(Boolean);
    say('경찰 접수실로 연행됐다', `${result.act.titleKo}. ${names.length ? `${names.join(', ')}이(가) 현장을 보았습니다. ` : ''}가져간 물건은 확인 뒤 돌려줘야 합니다. 접수 창구에서 진술하거나 8코페이카를 내고 풀려날 수 있습니다.`, []);
    sayRecord('목격자 진술로 경찰이 현장에 출동했다.');
  } else {
    say('수상한 행동이 장부에 남았다', `${result.act.titleKo}. 이번에는 본 사람이 없었습니다. 다시 수상한 일을 하면 발각될 수 있습니다.`, []);
    sayRecord(`주의 수준 ${result.state.player.civic.suspicion} / 3`);
  }
}
function releaseFromCustody(resolution) {
  const result = resolvePoliceCustody(state, { resolution });
  if (!result.ok) { sayRecord(result.reason === 'insufficient_funds' ? '8코페이카가 부족합니다. 진술서를 쓸 수 있습니다.' : '석방 절차를 처리하지 못했습니다.'); return; }
  setState(result.state);
  say('접수실을 나설 수 있다', resolution === 'pay_fine' ? '벌금 8코페이카를 납부했습니다. 압수된 물건을 돌려주고 기록을 정리했습니다.' : '진술서가 장부에 들어갔습니다. 압수된 물건을 돌려주고 기록을 정리했습니다.', []);
  sayRecord('석방 처리 · 네프스키 거리로 나가는 문이 열렸다.');
}
function openPoliceDesk() {
  const custody = state.player.civic?.custody;
  if (!custody?.active) { say('경찰 접수 창구', '신고자의 말과 직접 본 일, 아직 확인되지 않은 추정을 장부의 다른 칸에 적는다.', []); return; }
  const host = state.hosts[custody.hostId], canPay = Number.isFinite(host.money?.amount) && host.money.amount >= 8;
  say('진술과 석방 절차', `접수 사유 · ${custody.reasonKo}\n압수 대상 · ${custody.stolenItemId ? '신문 1부' : '없음'}\n\n벌금을 내면 소지금에서 8코페이카가 빠집니다. 진술서를 쓰면 돈은 들지 않지만 사건 경위가 장부에 남습니다. 어느 쪽이든 압수된 물건은 돌려줘야 합니다.`, [
    { label: '8코페이카를 내고 석방된다', subcopy: '경찰 접수 장부에 벌금 납부가 남습니다.', disabled: !canPay, run: () => releaseFromCustody('pay_fine') },
    { label: '진술서를 쓰고 석방된다', subcopy: '돈은 들지 않습니다 · 사건 경위와 본인의 설명이 공식 기록으로 남습니다.', run: () => releaseFromCustody('give_statement') },
  ]);
}
const cityCounterReasonKo = {
  counter_unavailable: '다른 인물로 작업대 곁에 서서 다시 살펴보세요.',
  sold_out: '오늘 남은 것이 없다', already_owned: '이미 가지고 있다',
  recently_ate: '조금 전에 먹었다', insufficient_funds: '돈이 모자란다',
};
function openCityCounter(counter) {
  if (!requireCivicHost(counter.counterKo)) return;
  const { reason, offers } = cityCounterOffers(state, counter);
  if (reason) { say(counter.counterKo, reason === 'counter_closed' ? counter.closedKo : cityCounterReasonKo[reason], []); return; }
  const buyer = state.hosts[state.player.embodiment];
  const actions = offers.map(offer => ({
    label: `${offer.labelKo} ${offer.kind === 'clothes' ? '사기' : '주문하기'} · ${offer.price}코페이카`,
    subcopy: cityCounterReasonKo[offer.reason], disabled: Boolean(offer.reason), run: () => {
      const purchase = purchaseCityCounterOffer(state, counter, offer.id);
      if (!purchase.ok) { openCityCounter(counter); return; }
      setState(purchase.state);
      localStorage.setItem('v33-rpg-save', saveGame(state));
      $('#load').disabled = false;
      const seller = cards.find(card => card.id === counter.sellerId);
      const followups = [{ label: '다시 살펴보기', run: () => openCityCounter(counter) }];
      if (seller && nearbyConversationPartner(seller.id)) followups.unshift({ label: `${seller.displayNameKo}에게 말 걸기`, run: () => startConversation(seller) });
      say(counter.counterKo, purchase.product.resultKo, followups);
      sayRecord(`${offer.labelKo} · ${offer.price}코페이카`);
    },
  }));
  say(counter.counterKo, `${counter.greetingKo}\n\n${buyer.money.amount}코페이카`, actions);
}
function openCityDayJob(step) {
  const job = cityServices.dayJob, site = job[step];
  const status = cityDayJobStatus(state, job, step);
  const moveCue = '장터 오른편 강변 하역대에 상자를 내려놓으면 품삯을 받는다.';
  const messages = { unavailable: '일을 맡을 주민의 몸으로 가까이 다가가자.', no_cargo: '먼저 입구 쪽 창고 일감판에서 상자를 맡아 오자.',
    carrying: moveCue, done_today: '오늘 품삯은 이미 받았다.', no_work: '표트르가 창고로 돌아오면 일감을 다시 물어보자.' };
  if (status !== 'accept' && status !== 'deliver') { say(site.name, messages[status], []); return; }
  const accepting = status === 'accept';
  say(site.name, accepting ? moveCue : '인수표를 맞추면 맡겨 둔 품삯을 받을 수 있다.', [{
    label: accepting ? `상자를 맡는다 · 품삯 ${job.pay}코페이카` : `상자를 내려놓고 ${job.pay}코페이카를 받는다`,
    run: () => {
      const outcome = performCityDayJobStep(state, job, step);
      if (!outcome.ok) { openCityDayJob(step); return; }
      setState(outcome.state);
      localStorage.setItem('v33-rpg-save', saveGame(state));
      $('#load').disabled = false;
      say(site.name, accepting ? moveCue : '인수표를 확인하고 품삯을 받았다. 팔이 묵직하다.', []);
      sayRecord(accepting ? job.cargoKo : `품삯 ${job.pay}코페이카`);
    },
  }]);
}
function openCivicService(serviceId, object) {
  if (cityServices.counters[serviceId]) return openCityCounter(cityServices.counters[serviceId]);
  if (serviceId === 'day-job-board') return openCityDayJob('board');
  if (serviceId === 'day-job-delivery') return openCityDayJob('delivery');
  if (serviceId === 'bookseller-counter') return openBooksellerCounter();
  if (serviceId === 'newsstand') return openNewsstand();
  if (serviceId === 'newsroom-desk') return openNewsroomDesk();
  if (serviceId === 'police-desk' || serviceId === 'police-ledger') return openPoliceDesk();
  if (serviceId === 'sealed-dispatch' || serviceId === 'circulation-register') {
    const hostId = requireCivicHost(object.name); if (!hostId) return;
    const actId = serviceId === 'sealed-dispatch' ? 'OPEN_SEALED_DISPATCH' : 'ALTER_CIRCULATION_REGISTER';
    say(object.name, serviceId === 'sealed-dispatch' ? '발송을 기다리는 봉투가 봉인되어 있습니다. 열람 권한은 주어지지 않았습니다.' : '접수표와 발송 기록이 묶여 있습니다. 고치면 원본과 장부의 번호가 달라집니다.', [
      { label: '장부와 봉인을 그대로 둔다', subcopy: '아무 기록도 바뀌지 않습니다.', run() {} },
      { label: serviceId === 'sealed-dispatch' ? '봉인을 몰래 연다' : '기록을 몰래 고친다', subcopy: '주변 사람이 볼 수 있습니다 · 발각되면 경찰에 연행되고 공식 기록이 남습니다.', run: () => performSuspiciousAct(actId, hostId, object) },
    ]);
    return;
  }
  say(object.name || '시청할 기록', '이곳의 문서와 흔적을 살펴볼 수 있습니다.', []);
}
function startMain01ParcelPursuit() {
  if (state.player.embodiment !== 'courier_pavel') { sayRecord('파벨의 몸으로만 소포를 쫓을 수 있다.'); return; }
  const next = copy(state);
  next.world.v47 ??= globalThis.V47MainStories.createV47State();
  const previous = next.world.v47.main01Pursuit ?? createMain01PursuitState();
  const result = startMain01Pursuit(previous, next.world.clockMinutes);
  if (!result.accepted) { sayRecord('이 추격은 이미 끝났다.'); return; }
  next.world.v47.main01Pursuit = result.state;
  next.ledger.push({ eventType: 'V47_MAIN01_PURSUIT_STARTED', questId: 'V47_MAIN01_A08', hostId: 'courier_pavel', date: next.world.date, clockMinutes: next.world.clockMinutes });
  setState(next); localStorage.setItem('v33-rpg-save', saveGame(next));
  say('수레를 쫓다', `첫 흔적 · ${result.checkpoint.labelKo}\n\n${MAIN01_PURSUIT_LIMIT}분 안에 수레를 찾아 꾸러미를 챙기고 안뜰 대문으로 빠져나가세요.`, []);
}
function inspectMain01PursuitCheckpoint(object, checkpointId) {
  if (state.player.embodiment !== 'courier_pavel') { sayRecord('파벨이 직접 따라가야 할 흔적이다.'); return; }
  const next = copy(state), previous = next.world.v47.main01Pursuit ?? createMain01PursuitState();
  const result = reachMain01PursuitCheckpoint(previous, checkpointId, next.world.clockMinutes);
  next.world.v47.main01Pursuit = result.state;
  if (result.accepted && result.state.status === 'COMPLETE' && !next.hosts.courier_pavel.inventory.includes('반송된 소포')) {
    next.hosts.courier_pavel.inventory.push('반송된 소포');
  }
  next.ledger.push({ eventType: 'V47_MAIN01_PURSUIT_CHECKPOINT', questId: 'V47_MAIN01_A08', hostId: 'courier_pavel', checkpointId, accepted: result.accepted, date: next.world.date, clockMinutes: next.world.clockMinutes });
  setState(next); localStorage.setItem('v33-rpg-save', saveGame(next));
  if (result.state.status === 'MISSED') {
    say('흔적을 놓치다', '사람들과 수레에 막혀 자취를 놓쳤다. 시작 지점으로 돌아가 다시 쫓을 수 있다.', []);
  } else if (result.state.status === 'COMPLETE') {
    say('안뜰로 빠져나오다', '등불이 골목 어귀에 남았다. 파벨은 품에서 젖은 꾸러미를 꺼낸다. 봉인은 그대로다. 이제 레프에게 돌아가자.', []);
  } else if (result.accepted) {
    say(object.name, `${MAIN01_PURSUIT_CHECKPOINTS[result.state.nextCheckpoint - 1].promptKo}\n\n다음 · ${result.checkpoint.labelKo}`, []);
  } else say('잘못 든 골목', '운송표에 적힌 방향과 다르다. 먼저 표시된 흔적을 찾아가자.', []);
}

function inspectMain01StorageShelf(shelfId) {
  if (!state.player.embodiment) {
    say('선반을 살피다', '인쇄소에서 일하는 사람의 몸으로 들어와야 묶음을 옮길 수 있다.', [
      { label: '인물 목록 열기', run: openCharacterList },
    ]);
    return;
  }
  if (state.quests?.V47_MAIN01_DISTRIBUTION_BAN?.status !== 'resolved') {
    say('창고 선반', '배포 중지 뒤 남은 인쇄 묶음을 먼저 확인해야 한다.', []);
    return;
  }
  const shelf = MAIN01_STORAGE_SHELVES.find(item => item.id === shelfId);
  if (!shelf) return;
  const current = state.world.v47?.main01Storage?.schemaVersion === 'V47_MAIN01_STORAGE_V1'
    ? state.world.v47.main01Storage : createMain01StorageState();
  if (current.status === 'COMPLETE') {
    say('창고 정리를 마쳤다', `네 선반의 기록을 맞췄다. 분류표는 ${cards.find(card => card.id === current.completedBy)?.displayNameKo ?? '작업자'}의 수첩에 있다.`, []);
    return;
  }
  const placedCount = Object.keys(current.placements).length;
  say(shelf.labelKo, `${shelf.promptKo}\n\n정리한 묶음 · ${placedCount}/${MAIN01_STORAGE_PACKETS.length}`, MAIN01_STORAGE_PACKETS.map(packet => ({
    label: packet.labelKo,
    subcopy: current.placements[packet.id]?.shelfId === shelfId ? '이 선반에 놓여 있다' : '이 묶음을 이 선반에 둔다',
    run: () => {
      const next = copy(state);
      next.world.v47.main01Storage = next.world.v47?.main01Storage?.schemaVersion === 'V47_MAIN01_STORAGE_V1'
        ? next.world.v47.main01Storage : createMain01StorageState();
      const before = next.world.v47.main01Storage;
      const result = placeMain01StoragePacket(before, shelfId, packet.id, next.player.embodiment, next.world.date);
      if (!result.accepted) { sayRecord(`창고 분류 실패 · ${result.reason}`); return; }
      next.world.v47.main01Storage = result.state;
      if (result.effects.item) next.hosts[result.effects.item.hostId].inventory.push(result.effects.item.itemKo);
      next.world.v47.stories.MAIN01.consequences.push({ actionId: 'V47_MAIN01_STORAGE_PLACE',
        actorHostId: next.player.embodiment, packetId: packet.id, shelfId, correct: result.correct,
        risk: result.state.risk, date: next.world.date, mapId: next.world.currentMapId });
      next.world.v47.worldChanges ??= [];
      next.world.v47.worldChanges.push({ questId: 'V47_MAIN01_DISTRIBUTION_BAN', actionId: 'V47_MAIN01_STORAGE_PLACE',
        actorHostId: next.player.embodiment, packetId: packet.id, shelfId, correct: result.correct,
        riskDelta: result.effects.riskDelta, date: next.world.date, mapId: next.world.currentMapId });
      next.ledger.push({ eventType: 'V47_MAIN01_STORAGE_PLACE', questId: 'V47_MAIN01_DISTRIBUTION_BAN',
        actorHostId: next.player.embodiment, packetId: packet.id, shelfId, correct: result.correct,
        risk: result.state.risk, status: result.state.status, date: next.world.date, clockMinutes: next.world.clockMinutes });
      setState(next); localStorage.setItem('v33-rpg-save', saveGame(next)); $('#load').disabled = false;
      if (result.complete) {
        say('창고 분류를 마쳤다', '묶음마다 돌아갈 자리를 정했다. 분류표에는 네가 놓은 순서와 확인한 날짜가 남는다.', []);
        sayRecord('창고 분류 완료 · 분류표를 수첩에 넣었다.');
      } else if (!result.correct) {
        say('묶음을 잘못 놓았다', '잘못 놓인 묶음이 그대로 남고, 그 자리를 본 사람도 있다. 선반을 다시 살펴 옮겨 놓을 수 있다.', []);
        sayRecord(`잘못 놓인 묶음 · ${packet.labelKo}`);
      } else {
        const remainingShelf = MAIN01_STORAGE_SHELVES.find(item => !Object.values(result.state.placements).some(placement =>
          placement.shelfId === item.id && placement.correct));
        say('묶음을 선반에 놓았다', remainingShelf
          ? `다음에는 ${remainingShelf.labelKo}로 가서 남은 묶음을 정리하자.`
          : '선반에 놓인 묶음을 다시 확인하자.', []);
        sayRecord(`창고 분류 · ${packet.labelKo}`);
      }
    },
  })));
}
function inspect(object) {
  const props = Object.fromEntries((object.properties ?? []).map(p => [p.name, p.value]));
  if (props.v47DriverDoor) { inspectMain01ReturnDoor(props.v47DriverDoor); return; }
  if (props.v47StorageShelf) { inspectMain01StorageShelf(props.v47StorageShelf); return; }
  if (props.v47PursuitCheckpoint) { inspectMain01PursuitCheckpoint(object, props.v47PursuitCheckpoint); return; }
  if (props.serviceId) { openCivicService(props.serviceId, object); return; }
  if (props.v47PuzzleId === 'MAIN01_TIMELINE') {
    if (state.quests?.V47_MAIN01_A11?.status !== 'resolved') {
      say('연감 날짜 대조판', '마지막 인쇄 묶음과 품삯을 정리한 뒤 돌아오세요.', []); return;
    }
    if (state.world.date < '1848-11-29') {
      say('아직 도착하지 않은 편지', '구독자에게서 답장이 오면 날짜를 맞출 수 있다.', []); return;
    }
    const timeline = state.world.v47?.main01Timeline?.schemaVersion === 'V47_MAIN01_TIMELINE_V1'
      ? state.world.v47.main01Timeline : createMain01TimelineState();
    const stage = main01TimelineStage(timeline);
    if (!stage) {
      say('연감 날짜 대조판', '정리한 대조표는 소피아의 편집 장부에 남아 있다.', [
        { label: '확인', run: () => say('마감 기록', '연감의 날짜를 맞춘 대조표가 편집 장부에 들어갔다.', []) },
      ]); return;
    }
    const runTimelineAction = actionId => {
      const next = copy(state), prior = next.world.v47.main01Timeline?.schemaVersion === 'V47_MAIN01_TIMELINE_V1'
        ? next.world.v47.main01Timeline : createMain01TimelineState();
      const result = resolveMain01Timeline(prior, actionId);
      next.world.v47.main01Timeline = result.state;
      if (result.effects?.item) next.hosts[result.effects.item.hostId].inventory.push(result.effects.item.itemKo);
      next.ledger.push({ eventType: 'V47_MAIN01_TIMELINE_STEP', questId: 'V47_MAIN01_A11', actorHostId: next.player.embodiment,
        actionId, accepted: result.accepted, reason: result.reason ?? null, orderedSourceIds: result.state.order
          .map(id => main01TimelineSources.find(card => card.id === id)?.sourceId).filter(Boolean),
        date: next.world.date, effects: result.effects ?? null });
      setState(next); localStorage.setItem('v33-rpg-save', saveGame(next)); $('#load').disabled = false;
      if (!result.accepted) say('날짜를 다시 살피다', result.reason === 'dates_out_of_order'
        ? '앞선 기록이 뒤에 놓였다. 날짜를 다시 맞춰 보자.' : '남은 기록을 모두 놓은 뒤 확인할 수 있다.',
      [{ label: '날짜표를 다시 맞춘다', run: () => inspect(object) }]);
      else inspect(object);
    };
    const panel = document.createElement('div'); panel.className = 'timeline-puzzle-board';
    const placed = document.createElement('ol'); placed.className = 'timeline-puzzle-placed';
    for (const [index, card] of stage.placed.entries()) {
      const row = document.createElement('li'); row.textContent = `${index + 1}. ${card.dateJulian} · ${card.titleKo} · ${card.sourceKindKo}`; placed.append(row);
    }
    for (let index = stage.placed.length; index < 4; index += 1) {
      const row = document.createElement('li'); row.textContent = `${index + 1}. 빈 칸`; placed.append(row);
    }
    const available = document.createElement('div'); available.className = 'timeline-puzzle-cards';
    for (const card of stage.cards) {
      const button = document.createElement('button'); button.type = 'button'; button.className = 'timeline-date-card';
      const heading = document.createElement('span'); heading.textContent = `${card.dateJulian} · ${card.titleKo}`;
      const detail = document.createElement('small'); detail.textContent = `${card.dateGregorian} · ${card.sourceKindKo}`;
      button.append(heading, detail); button.addEventListener('click', () => runTimelineAction(`V47_TIMELINE_PLACE:${card.id}`));
      available.append(button);
    }
    panel.append(placed, available);
    say(stage.title, stage.prompt, [
      { label: '마지막 기록을 빼기', disabled: stage.order.length === 0, run: () => runTimelineAction('V47_TIMELINE_UNDO') },
      { label: '처음부터 놓기', disabled: stage.order.length === 0, run: () => runTimelineAction('V47_TIMELINE_RESET') },
      { label: '순서 확인', disabled: !stage.canConfirm, run: () => runTimelineAction('V47_TIMELINE_CHECK') },
    ]);
    $('.lower').classList.add('has-typesetter'); $('.actions').classList.add('timeline-puzzle-active'); $('#actions').append(panel);
    return;
  }
  if (props.v47PuzzleId === 'MAIN01_PRINTWORK') {
    const savedPrintwork = state.world.v47?.printwork;
    if (!savedPrintwork && !state.world.v47?.printworkIntroductionRead) {
      const opening = questList.find(quest => quest.id === 'V47_MAIN01_PERMISSION');
      const turns = opening?.dialogue ?? [];
      const showOpening = (offset = 0) => say('인쇄소의 아침', turns.slice(offset, offset + 2).map(turn => `${turn.speakerKo} · ${turn.lineKo}`).join('\n\n'), [
        { label: offset + 2 < turns.length ? '이야기를 듣는다' : '활자함 앞에 앉는다', run: () => {
          if (offset + 2 < turns.length) { showOpening(offset + 2); return; }
          const next = copy(state); next.world.v47 ??= {};
          next.world.v47.printworkIntroductionRead = true;
          setState(next); inspect(object);
        } },
      ]);
      showOpening();
      return;
    }
    const printwork = savedPrintwork?.schemaVersion === 'V47_PRINTWORK_V2' ? savedPrintwork : createMain01PrintworkState();
    const stage = main01PrintworkStage(printwork);
    const stockLabel = `마른 종이 ${printwork.inventory.dryPaper}장 · 젖은 종이 ${printwork.inventory.dampPaper}장 · 잉크 ${printwork.inventory.ink}회분 · 버린 종이 ${printwork.spoiledSheets}장`;
    if (!stage) {
      const questObject = { ...object, properties: object.properties.filter(item => item.name !== 'v47PuzzleId') };
      inspect(questObject); return;
    }
    if (stage.typeSetter) {
      const runTypeAction = actionId => {
        const journalScrollTop = $('.journal').scrollTop;
        const actionScrollTop = $('#actions').scrollTop;
        let next = copy(state);
        const previous = next.world.v47.printwork?.schemaVersion === 'V47_PRINTWORK_V2'
          ? next.world.v47.printwork : createMain01PrintworkState();
        const result = resolveMain01Printwork(previous, actionId);
        next.world.v47.printwork = result.state;
        const elapsedMinutes = result.state.workMinutes - previous.workMinutes;
        if (elapsedMinutes > 0) next = advanceWorldTime(next, elapsedMinutes, maps);
        next.ledger.push({ eventType: 'V47_PRINTWORK_STEP', questId: 'V47_MAIN01_PERMISSION', actorHostId: next.player.embodiment,
          actionId, stage: previous.step, accepted: result.accepted, reason: result.reason ?? null,
          effects: result.effects ?? null, clockMinutes: next.world.clockMinutes, date: next.world.date });
        setState(next); localStorage.setItem('v33-rpg-save', saveGame(next)); $('#load').disabled = false;
        if (!result.accepted) {
          const errorText = result.reason === 'title_mismatch'
            ? result.proofSheetReserved
              ? '표제가 맞지 않았어요. 마지막 마른 종이는 교정쇄용으로 남겼습니다. 활자판을 비웠으니 견본대로 다시 놓아 주세요.'
              : '표제와 다른 활자가 있어 인쇄가 취소됐어요. 종이 한 장을 버렸고 활자판은 비웠습니다. 견본을 보고 다시 맞춰 주세요.'
            : result.reason === 'incomplete_typesetting'
              ? '표제 칸을 모두 채운 뒤 교정 인쇄를 눌러 주세요.'
              : '활자를 놓을 수 없습니다. 다시 살펴보고 놓아 주세요.';
          say('교정쇄를 다시 보다', errorText,
            [{ label: '활자판 다시 열기', run: () => inspect(object) }]);
        } else {
          inspect(object);
          requestAnimationFrame(() => {
            if (!$('.lower').classList.contains('has-typesetter')) return;
            $('.journal').scrollTop = journalScrollTop;
            $('#actions').scrollTop = actionScrollTop;
          });
        }
      };
      const slots = [...stage.typeSetter.composition];
      const empty = stage.typeSetter.targetLength - slots.length;
      const diagram = document.createElement('div'); diagram.className = 'type-setter-board';
      const model = document.createElement('div'); model.className = 'type-setter-model';
      model.innerHTML = `<span>표제 견본</span><strong lang="ru">${stage.typeSetter.modelTitle}</strong><small>견본대로 글자와 간격을 놓으세요. 틀리면 한 활자씩 되돌릴 수 있습니다. Tab 이동 · Enter 선택.</small>`;
      const composed = document.createElement('div'); composed.className = 'type-setter-composition';
      composed.setAttribute('aria-label', `표제 활자 ${slots.length}/${stage.typeSetter.targetLength}개`);
      composed.textContent = `${slots.map(glyph => glyph === ' ' ? '　' : glyph).join('')}${'□'.repeat(Math.max(0, empty))}`;
      const caption = document.createElement('div'); caption.className = 'type-setter-caption';
      caption.textContent = `활자대 · ${slots.length}/${stage.typeSetter.targetLength}`;
      const rack = document.createElement('div'); rack.className = 'type-setter-rack';
      for (const tile of stage.typeSetter.rack) {
        const button = document.createElement('button'); button.type = 'button'; button.className = 'type-tile';
        button.textContent = tile.glyph === ' ' ? '간격' : tile.glyph;
        button.setAttribute('aria-label', tile.glyph === ' ' ? '띄어쓰기 활자' : `활자 ${tile.glyph}`);
        button.addEventListener('click', () => runTypeAction(`V47_PRINT_TYPE_TILE:${tile.id}`)); rack.append(button);
      }
      const stock = document.createElement('div'); stock.className = 'printwork-stock';
      stock.textContent = stockLabel;
      diagram.append(model, stock, caption, composed, rack);
      say(stage.title, stage.prompt, [
        { label: '한 활자 되돌리기', run: () => runTypeAction('V47_PRINT_TYPE_UNDO') },
        { label: '활자대를 비우기', run: () => runTypeAction('V47_PRINT_TYPE_RESET') },
        { label: '교정 인쇄', disabled: !stage.typeSetter.canImpress, run: () => runTypeAction('V47_PRINT_IMPRESS_TITLE') },
      ]);
      $('.lower').classList.add('has-typesetter'); $('.actions').classList.add('type-setter-active'); $('#actions').prepend(diagram);
      return;
    }
    say(stage.title, `${stage.prompt}\n\n${stockLabel}`, stage.choices.map(choice => ({
      label: choice.label, subcopy: choice.detail,
      disabled: (['V47_PRINT_CHECK_PROOF', 'V47_PRINT_RUSH_PROOF', 'V47_PRINT_USE_DRY_STOCK'].includes(choice.id)
        && (printwork.inventory.dryPaper < 1 || printwork.inventory.ink < 1))
        || (choice.id === 'V47_PRINT_USE_DAMP_STOCK' && (printwork.inventory.dampPaper < 1 || printwork.inventory.ink < 2)),
      run: () => {
      let next = copy(state);
      const saved = next.world.v47.printwork;
      const priorPrintwork = saved?.schemaVersion === 'V47_PRINTWORK_V2' ? saved : createMain01PrintworkState();
      const result = resolveMain01Printwork(priorPrintwork, choice.id);
      next.world.v47.printwork = result.state;
      const elapsedMinutes = result.state.workMinutes - priorPrintwork.workMinutes;
      if (elapsedMinutes > 0) next = advanceWorldTime(next, elapsedMinutes, maps);
      if (result.accepted) {
        for (const item of result.effects.items) next.hosts[item.hostId].inventory.push(item.itemKo);
        for (const transfer of result.effects.money) {
          next.hosts[transfer.fromHostId].money.amount -= transfer.amount;
          next.hosts[transfer.toHostId].money.amount += transfer.amount;
        }
        next.world.v47.relationships ??= {};
        for (const edge of result.effects.relationships) {
          const relationId = `${edge.fromHostId}::${edge.toHostId}`;
          const relation = next.world.v47.relationships[relationId] ??= { fromHostId: edge.fromHostId, toHostId: edge.toHostId, trust: 0 };
          relation.trust = Math.max(-100, Math.min(100, relation.trust + edge.trustDelta));
        }
        for (const move of result.effects.moves) {
          const host = next.hosts[move.hostId], playerControlled = next.player.embodiment === move.hostId;
          host.v47TravelGoal = { status: playerControlled ? 'PLAYER_TRAVEL_REQUIRED' : 'EN_ROUTE', targetMapId: move.mapId,
            targetPosition: { x: move.x, y: move.y }, storyId: 'MAIN01', questId: 'V47_MAIN01_PERMISSION',
            actionId: choice.id, taskId: `V47:TRAVEL:V47_MAIN01_PERMISSION:${choice.id}:${move.hostId}`,
            activityKo: move.activityKo, startedDate: next.world.date };
          delete host.plannedPath; delete host.mapRoutePlan;
        }
        next.world.v47.worldChanges ??= [];
        next.world.v47.worldChanges.push({ questId: 'V47_MAIN01_PERMISSION', actionId: choice.id, date: next.world.date,
          mapId: next.world.currentMapId, items: result.effects.items, money: result.effects.money, moves: result.effects.moves,
          wastedSheets: result.effects.wasteDelta, riskDelta: result.effects.riskDelta });
        next.world.v47.stories.MAIN01.consequences.push({ actionId: choice.id, actorHostId: next.player.embodiment,
          date: next.world.date, itemRecipients: result.effects.items.map(item => item.hostId),
          money: result.effects.money, risk: result.state.risk, wastedSheets: result.effects.wasteDelta });
      }
      next.ledger.push({ eventType: 'V47_PRINTWORK_STEP', questId: 'V47_MAIN01_PERMISSION', actorHostId: next.player.embodiment,
        actionId: choice.id, stage: priorPrintwork.step, accepted: result.accepted, reason: result.reason ?? null,
        effects: result.effects ?? null, clockMinutes: next.world.clockMinutes, date: next.world.date });
      setState(next); localStorage.setItem('v33-rpg-save', saveGame(next)); $('#load').disabled = false;
      if (!result.accepted) {
        say(stage.title, result.reason === 'title_mismatch'
          ? '활자 한 곳이 다르다. 종이를 한 장 버리고 처음부터 제목을 다시 맞춘다.'
          : '이 재료는 남아 있지 않다. 다른 방법을 골라야 한다.',
        [{ label: '활자와 재료를 다시 본다', run: () => inspect(object) }]);
      } else if (result.state.status === 'COMPLETE') {
        const recipients = result.state.outgoingItems.map(item => item.itemKo).join(' · ');
        say('인쇄 작업을 마쳤다', `${choice.reactionKo ? `${choice.reactionKo}\n\n` : ''}작업을 끝냈다. 남은 것: ${recipients}`,
          [{ label: '연감 작업을 계속한다', run: () => inspect({ ...object, properties: object.properties.filter(item => item.name !== 'v47PuzzleId') }) }]);
      } else {
        say('작업을 이어간다', `${choice.reactionKo ? `${choice.reactionKo}\n\n` : ''}다음 · ${main01PrintworkStage(result.state).title}`,
          [{ label: '다음 작업', run: () => inspect(object) }]);
      }
      sayRecord(`인쇄 작업 · ${choice.label}`);
    } })));
    if (stage.proofComparison) {
      $('.lower').classList.add('has-proof');
      const proof = stage.proofComparison;
      const board = document.createElement('section'); board.className = 'proof-comparison';
      board.setAttribute('aria-label', '견본과 시험 인쇄 대조');
      for (const [label, text] of [['표제 견본', proof.model], ['시험 인쇄', proof.proof]]) {
        const row = document.createElement('p');
        const caption = document.createElement('span'); caption.textContent = label;
        const wording = document.createElement('strong'); wording.lang = 'ru'; wording.textContent = text;
        row.append(caption, wording); board.append(row);
      }
      const prompt = document.createElement('p');
      prompt.textContent = proof.feedbackKo || '어디가 달라졌나요? 오식을 먼저 찾으면 재교정을 5분 줄일 수 있습니다.';
      board.append(prompt);
      if (!proof.located) for (const option of proof.options) {
        const button = document.createElement('button'); button.textContent = option.labelKo;
        button.addEventListener('click', () => {
          let next = copy(state);
          const previous = next.world.v47.printwork ?? createMain01PrintworkState();
          const result = resolveMain01Printwork(previous, `V47_PRINT_MARK:${option.id}`);
          if (!result.accepted) return;
          next.world.v47.printwork = result.state;
          const elapsed = result.state.workMinutes - previous.workMinutes;
          if (elapsed > 0) next = advanceWorldTime(next, elapsed, maps);
          setState(next); localStorage.setItem('v33-rpg-save', saveGame(next)); inspect(object);
        });
        board.append(button);
      }
      $('#actions').prepend(board);
    }
    return;
  }
  if (object.type === 'npc') {
    tutorialAdvance('inspect');
    const card = cards.find(item => item.id === props.hostId), host = state.hosts[props.hostId];
    if (state.player.embodiment && card.id !== state.player.embodiment) {
      const tenant = state.hosts[state.player.embodiment], contract = tenant.housing;
      if (contract?.kind === 'RENT' && contract.landlordHostId === card.id) {
        const dayIndex = Math.floor(state.world.clockMinutes / 1440);
        const amountDue = contract.dueDayIndex === dayIndex && Number.isInteger(contract.amountDueRemaining)
          ? contract.amountDueRemaining : contract.amount + (contract.arrears ?? 0);
        const canPay = Number.isFinite(tenant.money?.amount) && tenant.money.amount > 0 && amountDue > 0;
        const payment = Math.min(tenant.money?.amount ?? 0, amountDue), remainder = Math.max(0, amountDue - payment);
        const unitLabel = contract.unit === 'kopeks' ? '코페이카' : contract.unit;
        const amountLine = `${card.displayNameKo}와 마주 서 있습니다. 지금 건네면 ${payment} ${unitLabel}가 주머니에서 빠집니다.${remainder ? ` 남은 ${remainder} ${unitLabel}는 체납으로 남습니다.` : ''}`;
        say('방세를 정산하다', `${amountLine}\n\n정산에는 5분이 들고, 거래는 이 몸의 수첩과 세계 기록에 남습니다.`, [
          { label: `지금 ${payment} ${unitLabel}를 건넨다`, subcopy: '집주인에게 직접 지급 · 돈과 남은 방세가 즉시 바뀝니다.', disabled: !canPay || contract.lastSettledDayIndex === dayIndex, run: () => {
            const result = payRent(state, { tenantHostId: tenant.id }, maps);
            if (!result.ok) { sayRecord(result.reason === 'insufficient_funds' ? '건넬 수 있는 돈이 없습니다. 오늘은 납부하지 못했습니다.' : '지금은 정산할 수 없습니다. 가까이에서 다시 확인하세요.'); return; }
            setState(result.state);
            const remainingText = result.amountDueRemaining > 0 ? ` 남은 ${result.amountDueRemaining} ${unitLabel}는 체납으로 남습니다.` : ' 오늘 낼 방세를 모두 정산했습니다.';
            say('방세를 건넸다', `${card.displayNameKo}에게 ${result.paidAmount} ${unitLabel}를 전했습니다.${remainingText} 거래 기록이 수첩에 남았습니다.`, []);
          } },
          { label: `${card.displayNameKo}에게 사정을 말한다`, subcopy: '돈은 움직이지 않습니다 · 방세 사정을 직접 이야기합니다.', run: () => startConversation(card) },
        ]);
        return;
      }
      say(card.displayNameKo, `${card.occupation}. ${card.personalObjective}`, [{ label: `${card.displayNameKo}에게 말 걸기`, run: () => startConversation(card) }]);
    } else if (state.player.embodiment === card.id) {
      say(card.displayNameKo, `지금 빌린 몸이다. ${card.personalObjective} · ${describeHostMoney(host.money)}`, [{ label: '이 몸의 수첩 보기', run: openJournal }]);
    } else {
      const context = caseContextsByQuest.get(missionGuidance?.questId), role = context?.roles?.[card.id];
      const intro = role ? `${role.entrySituationKo}\n\n${context.playerFacing.stakesKo}` : `${card.occupation}. ${card.personalObjective}`;
      const options = [{ label: '몸을 빌린다', subcopy: role?.goalKo, run: () => {
        const result = possessHost(state, card.id, currentMap());
        if (result.ok) {
          setState(result.state); tutorialAdvance('possess');
          if (role) say(context.playerFacing.sceneTitleKo, role.entrySituationKo, [
            {label:'수첩 보기',run:openJournal},{label:'사건의 배경',run:()=>caseContextButton.click()}
          ]);
          else {hud.hide();$('#resume').hidden=true;sayRecord(card.displayNameKo+' · '+describeHostMoney(host.money));}
        } else sayRecord(result.reason === 'already_embodied' ? '먼저 현재 몸을 놓아주자.' : '한두 걸음 더 가까이 가 보자.');
      } }];
      if (role) options.push({ label: '이 사건의 맥락을 먼저 읽는다', subcopy: context.playerFacing.decisionQuestionKo, run: () => caseContextButton.click() });
      say(card.displayNameKo, intro, options);
    }
  } else if (object.type === 'map-exit') {
    const result = transitionMap(state, props.exitId, maps);
    if (result.ok) { setState(result.state);hud.hide();$('#resume').hidden=true;sayRecord(currentMap().metadata.displayNameKo); }
    else if (result.reason === 'host_lacks_access') { say('이 몸으로는 들어갈 수 없다', '맡은 일과 신분에 따라 드나들 수 있는 곳이 다르다. 다른 공개 길을 찾아보자.', []); sayRecord('현재 인물에게 이 장소의 출입 권한이 없다.'); }
    else if (result.reason === 'closed_hours') {
      const access = maps[props.targetMapId]?.metadata?.access, now = ((state.world.clockMinutes % 1440) + 1440) % 1440;
      const minutesUntilOpen = access?.opensMinute == null ? 0 : (access.opensMinute - now + 1440) % 1440 || 1440;
      const hours = Math.floor(minutesUntilOpen / 60), minutes = minutesUntilOpen % 60;
      say('문이 잠겨 있다', '아직 문을 열기 전이다. 바깥에서 기다렸다가 다시 들어갈 수 있다.', minutesUntilOpen ? [{
        label: '문 열릴 때까지 기다린다', subcopy: `${hours ? `${hours}시간 ` : ''}${minutes ? `${minutes}분` : ''}이 흐릅니다.`, run: () => {
          const waited = advanceWorldTime(state, minutesUntilOpen, maps);
          setState(waited); say('문이 열렸다', `${maps[props.targetMapId]?.metadata?.displayNameKo ?? '안쪽'}에 들어갈 수 있다.`, []);
          sayRecord('문이 열릴 때까지 거리에서 기다렸다.');
        },
      }] : []); sayRecord('이 장소의 영업시간이 끝났다.');
    }
    else if (result.reason === 'person_required') { say('사람을 통해서만 들어갈 수 있다', '이 문은 관찰자 혼자 통과할 수 없다. 이곳을 오갈 수 있는 사람을 찾아보자.', []); sayRecord('이 출입문은 특정 인물의 권한이 필요하다.'); }
    else { say('문까지 아직 남았다', '문이 보이지만 가까이 가야 한다. 길을 따라 걸어가 보자.', []); sayRecord('출구와 한 타일 거리까지 이동해야 한다.'); }
  } else if (object.type === 'source') {
    pendingQuestReadRefresh = props.questId ?? null;
    sourceRead(props.sourceId);
  }
  else if (props.evidenceId) {
    const clue = sceneObservations.entries[props.evidenceId];
    const recorded = recordEvidenceRead(state, props.evidenceId, maps);
    if (!clue || !recorded.ok) { say('아직 손이 닿지 않는다', '한 걸음 가까이 가서 살펴보자.', []); return; }
    setState(recorded.state);
    const hostLine = state.player.embodiment ? clue.hostLines[state.player.embodiment] : null;
    say(clue.titleKo, observationText(clue, state.player.embodiment), []);
    sayRecord(`조사 · ${clue.titleKo} · ${state.player.embodiment ? '현재 몸의 수첩에 기록' : '관찰 기록에 저장'}`);
  }
  else if (props.historicalActionId && state.historicalSession) {
    const scene = historicalSceneForState(), action = scene?.fieldActions.find(item => item.id === props.historicalActionId);
    if (action) startHistoricalAction(scene, action);
  }
  else if (props.storyTextKo && !props.questId) { say(object.name || '주변의 물건', props.storyTextKo, []); sayRecord(`살펴봄 · ${object.name || '주변의 물건'}`); }
  else if (props.questId) {
    const activeQuest = resolveObjectQuest(props.questId, state, questList);
    if (!questIsAvailable(activeQuest)) { say('아직 시작할 때가 아니다', '이 장의 사건이 열리면 여기서 이어진다.', []); return; }
    if (state.quests[activeQuest.id]?.status === 'resolved') {
      const returnOptions = activeQuest.id === 'V47_MAIN01_A11' ? main01DriverReturnOption() : [];
      say(activeQuest.titleKo, '이 장의 선택은 이미 기록되어 있다. 다음으로 이어갈 수 있다.', [...returnOptions, ...continuationFor(activeQuest)]);
      return;
    }
    const choiceStates = questChoices(activeQuest, state.player.embodiment, knowledgeForHost(state, state.player.embodiment), state);
    const opts = choiceStates.map(({ action, missingSourceId }) => ({ label: action.labelKo, disabled: Boolean(missingSourceId),
      subcopy: [missingSourceId ? `먼저 이 몸으로 「${sourceRecords.get(missingSourceId)?.titleKo ?? '관련 자료'}」을 현장에서 읽어야 합니다.` : '', action.subcopyKo].filter(Boolean).join('\n'), run: () => {
      const result = performQuestAction(state, { questId: activeQuest.id, hostId: state.player.embodiment, actionId: action.id, objectId: object.id }, { quests: questList, maps });
      if (!result.ok) { sayRecord(result.reason === 'social_partner_not_present' || result.reason === 'required_participant_not_present' ? '이 선택은 이름이 적힌 사람과 직접 확인해야 합니다. 그 사람이 같은 장소 가까이에 있을 때 다시 해 보세요.' : `처리할 수 없음 · ${result.reason}`); return; }
      setState(result.state);
      localStorage.setItem('v33-rpg-save', saveGame(result.state));
      $('#load').disabled = false;
      tutorialAdvance('target');
      const awaitingFixedOutcome = activeQuest.fixedEvent && state.world.livingEventStates?.[activeQuest.fixedEvent.id]?.status === 'ACTIVE';
      const returnOptions = activeQuest.id === 'V47_MAIN01_A11' ? main01DriverReturnOption() : [];
      const actions = awaitingFixedOutcome ? [] : [...returnOptions, ...continuationFor(activeQuest)];
      const followup = !awaitingFixedOutcome && action.followupKo ? `\n\n${action.followupKo}` : '';
      const chain = activeQuest.lifeChain, chainProgress = chain ? result.state.world.lifeChains?.[chain.id] : null;
      const changedMetrics = chainProgress ? Object.entries(chainProgress.metrics).filter(([, value]) => value !== 0).map(([key, value]) => `${chain.metricsKo?.[key] ?? key} ${value > 0 ? '+' : ''}${value}`).join(' · ') : '';
      const chainNote = chain ? `\n\n${chain.titleKo} · ${chainProgress.stage}/${chain.stageCount}${changedMetrics ? `\n이어진 장부: ${changedMetrics}` : ''}` : '';
      say(chain ? activeQuest.titleKo : action.followupTitleKo ?? activeQuest.titleKo,
        `${action.resultKo}${followup}${questOutcomeSummary(action, {
          hostNames: new Map(cards.map(card => [card.id, card.displayNameKo])),
          mapNames: new Map(Object.entries(maps).map(([id, map]) => [id, map.metadata?.displayNameKo ?? id])),
        })}${chainNote}`, actions);
      sayRecord(activeQuest.id.startsWith('V47_MAIN01_') ? '다음 할 일은 수첩에서 확인할 수 있습니다.' : '현장 행동을 장부에 기록했다.');
    } }));
    if (activeQuest.id === 'V47_MAIN01_A08' && state.player.embodiment === 'courier_pavel'
      && state.world.v47?.main01Pursuit?.status !== 'COMPLETE') {
      const pursuit = state.world.v47?.main01Pursuit;
      const nextCheckpoint = pursuit?.status === 'ACTIVE' ? MAIN01_PURSUIT_CHECKPOINTS[pursuit.nextCheckpoint] : null;
      opts.unshift({ label: pursuit?.status === 'ACTIVE' ? '추격 계속하기' : '파벨로 소포를 쫓는다',
        subcopy: nextCheckpoint ? `다음 · ${nextCheckpoint.labelKo}` : `수레를 따라가 꾸러미를 찾고 안뜰 대문으로 빠져나갑니다 · ${MAIN01_PURSUIT_LIMIT}분 제한`,
        run: startMain01ParcelPursuit });
    }
    let guidance = '';
    if (!choiceStates.length) {
      const names = [...new Set(activeQuest.actions.flatMap(action => action.hostIds))].map(id => cards.find(card => card.id === id)?.displayNameKo).filter(Boolean);
      guidance = `\n\n이 일은 ${names.join(', ')}의 몸으로 할 수 있다. ${state.player.embodiment ? '지금 몸을 놓아준 뒤 그 사람을 찾아가자.' : '그 사람 곁에서 살펴보기를 눌러 몸을 빌리자.'}`;
    }
    const missingIds = [...new Set(choiceStates.map(choice => choice.missingSourceId).filter(Boolean))];
    for (const id of missingIds) {
      const record = sourceRecords.get(id);
      const physical = currentNearby().find(item => item.type === 'source' && mapObjectProperties(item).sourceId === id);
      if (physical) opts.push({ label: `자료 읽기 · ${record.titleKo}`, subcopy: '바로 곁의 자료를 현재 인물의 시야로 읽습니다.', run: () => { pendingQuestReadRefresh = activeQuest.id; sourceRead(id); } });
      else {
        const location = Object.values(maps).find(map => map.layers.find(layer => layer.name === 'Interactions')?.objects.some(item => item.type === 'source' && mapObjectProperties(item).sourceId === id));
        guidance += `\n\n「${record?.titleKo ?? '관련 자료'}」은 ${location?.metadata.displayNameKo ?? '현장'}에 있다. 종이 모양의 자료 곁으로 가서 살펴보자.`;
      }
    }
    const chain = activeQuest.lifeChain;
    const progress = chain ? state.world.lifeChains?.[chain.id] : null;
    const priorEntry = chain && chain.stage > 1 ? progress?.history?.at(-1) : null;
    const priorQuest = priorEntry ? questsById.get(priorEntry.questId) : null;
    const priorAction = priorEntry ? priorQuest?.actions.find(item => item.id === priorEntry.actionId) : null;
    const chainContext = priorAction ? `\n\n앞선 일 · ${priorAction.resultKo}` : '';
    const title = chain ? `${chain.titleKo} · ${chain.stage}/${chain.stageCount}` : activeQuest.titleKo;
    const pursuitReturn = activeQuest.id === 'V47_MAIN01_A08'
      ? main01PursuitReturnScene(state.world.v47?.main01Pursuit?.status) : null;
    const scenePremise = pursuitReturn?.premiseKo ?? activeQuest.premiseKo ?? activeQuest.objectiveKo ?? '';
    const turns = pursuitReturn?.dialogue ?? activeQuest.dialogue ?? [];
    const formatTurns = lines => lines.map(line => `${line.speakerKo} · ${line.lineKo}`).join('\n');
    if (activeQuest.id === 'V47_MAIN01_A10' && choiceStates.length) {
      const almanacChased = state.world.v47?.main01Pursuit?.status === 'COMPLETE';
      const sideGate = almanacChased
        ? '\n\n파벨 · 그날 수레 쫓다가 이 집 옆 대문을 봤어요. 나갈 때는 거기로 갑시다. 큰길 어귀는 아직 막혀 있습니다.'
        : '';
      const showChoice = () => say(title, formatTurns(turns.slice(10)) + sideGate + guidance, opts);
      const hearVasily = () => say(title, formatTurns(turns.slice(5, 10)), [
        { label: '마부에게 내일 일을 묻는다', run: showChoice },
      ]);
      const hearMarfa = () => say(title, formatTurns(turns.slice(2, 5)), [
        { label: '마부를 문 안으로 부른다', run: hearVasily },
      ]);
      say(title, `${activeQuest.premiseKo}\n\n${formatTurns(turns.slice(0, 2))}`, [
        { label: '마르파에게 무엇이 필요한지 묻는다', run: hearMarfa },
      ]);
      return;
    }
    const flags = state.world.worldFlags ?? {};
    const decisionInAbsence = flags.V47_A10_SOFIYA_DECIDED
      ? '예카테리나 · 소피야가 뒤뜰에서 마차를 잡았어. 알렉세이는 마부한테 바실리 댁으로 함께 가 주마 했지.\n'
      : '';
    const carriageFollowup = activeQuest.id === 'V47_MAIN01_A11'
      ? flags.V47_A10_INJURED_RIDES
        ? decisionInAbsence + '스테판 · 센나야에서 마르파 언니를 찾아 병원에 갔습니다. 아직 눈을 못 떴더군요. 형님은 어느 문으로 가셨습니까?\n알렉세이 · 정문으로 갔다. 주인이 차를 권하더구나.\n스테판 · 마부는요?\n알렉세이 · 복도에서 보았다. 나를 보더니 모자를 벗더군. 나는 모른 체했다. 차를 한 잔 더 청했다. 그 복도를 다시 지나기가 싫어서.'
        : flags.V47_A10_BOOK_RIDES
          ? '스테판 · 이리나가 외투를 맡아 두고 로만에게 삯을 냈어요. 로만이 마르파를 데려갔고요. 산파님은 어젯밤 우리 이불을 둘러쓰고 산모 집에 가셨어요.\n예카테리나 · 뒤에 내 외투 있지. 소매가 다 닳았어도 그걸 갖다 드려. 바실리는 어디 있니?\n스테판 · 파벨이 책은 받았대요. 바실리는 그 뒤로 못 봤고요.'
          : flags.V47_A10_COPY_STORED
            ? '다리야 · 그날은 소피야의 장롱에 책을 두고 왔어요. 여기서 일하는 사람들은 그 뒤로 이 책을 구경도 못 했지요.'
            : '스테판 · 소피야네 모임에 오던 사람들이 또 왔어요. 책이 안 나온다는 걸 알면서도 오늘은 함께 읽을 자리를 물어보러 왔대요.'
      : '';
    const authoredExchange = [carriageFollowup, formatTurns(turns)].filter(Boolean).map(line => `\n\n${line}`).join('');
    say(title, `${scenePremise}${authoredExchange}${chainContext}${guidance}`, opts);
  } else {
    const title = object.name || '작업장';
    say(title, '종이와 활자에 손이 닿은 흔적이 남아 있다. 여기서 보이는 물건은 한 사람이 확인한 만큼만 기록할 수 있다.', []);
    sayRecord('살펴본 물건을 현장 기록에 남겼다.');
  }
}
function showEndingChoices() {
  if (state.learning?.phase !== 'complete') { showLearningHub(); return; }
  const options = campaign.endings.filter(ending => resolveEnding(state, ending.id, campaign).ok).map(ending => ({ label: ending.titleKo, subcopy: ending.choiceSubcopyKo, run: () => {
    const result = resolveEnding(state, ending.id, campaign);
    if (!result.ok) { sayRecord(`이 결말을 기록하려면 아직 확인할 자료가 있다 · ${result.reason}`); return; }
    setState(result.state);
    localStorage.setItem('v33-rpg-save', saveGame(result.state));
    renderEnding(ending);
  } }));
  if (!options.length) { say('아직 기록을 닫을 수 없다', '세 시기의 선택과 자료를 확인한 뒤 다시 정리하자.', []); return; }
  say('마지막 기록을 정리하다', '남겨 둔 행동과 읽은 문서를 살펴보고, 그중 하나를 기록의 끝에 둔다.', options);
}
function renderLifeTimeline() {
  const episodes = buildLifeTimeline(state, lifeTemplates), index = Math.min(state.learning.timelineIndex, episodes.length - 1), episode = episodes[index];
  const card = $('#ending-life-episode'); card.replaceChildren();
  if (!episode) { card.textContent = '이후 삶의 연표 자료를 찾을 수 없다.'; return; }
  $('#ending-life-progress').textContent = `${episode.periodLabel} · ${index + 1} / ${episodes.length}`;
  const title = document.createElement('h4'); title.textContent = episode.title;
  const text = document.createElement('p'); text.textContent = episode.textKo;
  card.append(title, text);
  $('#ending-life-previous').disabled = index === 0;
  $('#ending-life-next').disabled = index === episodes.length - 1;
  $('#ending-life-previous').onclick = () => moveLifeTimeline(-1);
  $('#ending-life-next').onclick = () => moveLifeTimeline(1);
  $('#ending-life-replay').onclick = () => {
    const next = structuredClone(state); next.learning.timelineIndex = 0; state = next;
    localStorage.setItem('v33-rpg-save', saveGame(next)); renderLifeTimeline(); $('#ending-life-replay').focus();
  };
}
function moveLifeTimeline(delta) {
  const count = buildLifeTimeline(state, lifeTemplates).length;
  const next = structuredClone(state); next.learning.timelineIndex = Math.max(0, Math.min(count - 1, next.learning.timelineIndex + delta)); state = next;
  localStorage.setItem('v33-rpg-save', saveGame(next)); renderLifeTimeline(); $(`#ending-life-${delta < 0 ? 'previous' : 'next'}`).focus();
}
function renderEnding(ending) {
  $('#learning-screen').hidden = true; document.body.classList.remove('learning-active');
  $('#ending-date').textContent = `${state.world.date.replaceAll('-', '.')} · 보존 기록`;
  $('#ending-title').textContent = ending.titleKo;
  $('#ending-epilogue').textContent = ending.epilogueKo;
  const storySection = $('#ending-story-section'), storyList = $('#ending-story-choices');
  storyList.replaceChildren();
  const storyTitles = { MAIN01: '삽화 연감', MAIN03: '페트라솁스키 모임', MAIN05: '콜레라가 돈 도시' };
  for (const story of state.endingStoryConsequences ?? []) for (const choice of story.choices) {
    const item = document.createElement('li');
    const actor = cards.find(card => card.id === choice.hostId)?.displayNameKo;
    item.textContent = `${storyTitles[story.storyId] ?? story.storyId} · ${actor ? `${actor}: ` : ''}${choice.resultKo ?? choice.actionId}`;
    storyList.append(item);
  }
  storySection.hidden = storyList.childElementCount === 0;
  const actionLines = state.ledger.filter(item => item.actionId).map(item => {
    const quest = questsById.get(item.questId), action = quest?.actions.find(entry => entry.id === item.actionId);
    const card = cards.find(entry => entry.id === item.hostId);
    return { text: `${card?.displayNameKo ?? '이름 없는 인물'} · ${action?.resultKo ?? item.actionId}` };
  });
  const journey = $('#ending-journey'); journey.replaceChildren();
  for (const line of actionLines) { const item = document.createElement('li'); item.textContent = line.text; journey.append(item); }
  const hostList = $('#ending-hosts'); hostList.replaceChildren(); hostList.classList.add('ending-host-list');
  const witnessedHosts = [...new Set(state.world.possessionHistory.map(item => item.hostId))].map(id => cards.find(card => card.id === id)).filter(card => card && card.kind !== 'LITERARY');
  for (const card of witnessedHosts) { const item = document.createElement('li'); item.textContent = `${card.displayNameKo} · ${card.occupation}`; hostList.append(item); }
  const sourceList = $('#ending-sources'); sourceList.replaceChildren();
  const readIds = [...new Set(state.ledger.flatMap(item => item.sourceIds ?? (item.sourceId ? [item.sourceId] : [])))];
  for (const id of readIds) {
    const record = sourceRecords.get(id), url = record?.sourceUrl ?? record?.witness?.stableRevisionUrl;
    if (!record || !url) continue;
    const item = document.createElement('li'), link = document.createElement('a');
    link.href = url; link.target = '_blank'; link.rel = 'noopener noreferrer'; link.textContent = `${record.titleKo} · ${record.documentDate ?? '문학 원문'}`;
    item.append(link); sourceList.append(item);
  }
  for (const id of readIds) {
    const record = learningSourceData.sources.find(item => item.sourceId === id);
    if (!record) continue;
    const item = document.createElement('li'), link = document.createElement('a');
    link.href = record.sourceUrl; link.target = '_blank'; link.rel = 'noopener noreferrer'; link.textContent = `${record.titleKo} · ${record.sourceId} · ${record.range}`;
    item.append(link); sourceList.append(item);
  }
  renderLifeTimeline();
  document.body.classList.add('ending-active');
  $('#ending-screen').hidden = false;
  $('#ending-restart').focus();
}
function interact() {
  if (activeDialogueHost || state.endingId || !$('#learning-screen').hidden) return;
  const near = currentNearby();
  if (!near.length) { say('아직 손이 닿지 않는다', '주변을 조금 더 걸어 가까이 가 보자. 사람에게 다가가면 그 사람의 자리에서 도시를 볼 수 있다.', []); return; }
  const returnDoor = near.find(object => mapObjectProperties(object).v47DriverDoor);
  if (returnDoor) { inspect(returnDoor); return; }
  const pursuit = state.world.v47?.main01Pursuit;
  if (state.player.embodiment === 'courier_pavel' && state.quests.V47_MAIN01_A08?.status === 'open'
    && pursuit?.status === 'ACTIVE') {
    const checkpoint = MAIN01_PURSUIT_CHECKPOINTS[pursuit.nextCheckpoint];
    const marker = checkpoint && near.find(item => mapObjectProperties(item).v47PursuitCheckpoint === checkpoint.id);
    if (marker) { inspectMain01PursuitCheckpoint(marker, checkpoint.id); return; }
  }
  const guidedPossession = resolveGuidedPossessionInteraction(missionGuidance, near);
  const targetId = guidedPossession.targetHostId;
  const target = guidedPossession.target;
  if (guidedPossession.waiting && near.every(item => item.type === 'npc')) {
    const card = cards.find(item => item.id === targetId);
    say(`${card?.displayNameKo ?? '지정한 인물'}에게 가까이 가세요`, '수첩이 가리키는 인물이 아직 손 닿는 곳에 없습니다. 그 사람에게 다가가 E를 누르거나 인물 목록에서 바로 선택하세요.', []);
    return;
  }
  if (target) {
    if (!state.player.embodiment) { inspect(target); return; }
    const card = cards.find(item => item.id === targetId);
    say(card.displayNameKo, card.occupation, [{
      label: `${card.displayNameKo}에게 빙의하기`,
      run: () => {
        if (!nearbyConversationPartner(card.id)) { sayRecord('그 사람에게 다시 다가가세요.'); return; }
        switchToRosterCharacter(card);
      },
    }]);
    return;
  }
  const civicService = near.find(item => mapObjectProperties(item).serviceId);
  const nearbyPeople = near.filter(item => item.type === 'npc');
  const actionableNearby = near.filter(item => ['source', 'map-exit', 'quest-object', 'inspectable'].includes(item.type)
    || Boolean(mapObjectProperties(item).serviceId));
  const hasCompetingInteractables = Boolean(state.player.embodiment) && actionableNearby.length > 1;
  if ((!state.player.embodiment && nearbyPeople.length > 0 && (nearbyPeople.length > 1 || Boolean(civicService) || near.some(item => ['source', 'map-exit', 'quest-object','inspectable'].includes(item.type))))
    || hasCompetingInteractables) {
    const peopleChoices = nearbyPeople.map(item => {
      const hostId = mapObjectProperties(item).hostId, card = cards.find(character => character.id === hostId), person = state.hosts[hostId];
      const routineStateKo = ({ TRAVELLING: '이동 중', WORKING: '일하는 중', TRADING: '거래 중', RESTING: '쉬는 중', SOCIALIZING: '사람들과 이야기하는 중', DELIVERING: '물건을 전하는 중', POSSESSED: '다른 이의 시야에 들어와 있음' })[person.routineState?.state] ?? '자기 일과를 보내는 중';
      const goalKo = ({ FOLLOW_RECIPIENT: '받을 사람을 찾아가는 중', FOLLOW_TRADE_PARTNER: '거래 상대를 찾아가는 중', COLLECT_WAGE: '밀린 품삯을 받으러 가는 중', HOUSING_RENT: '방세를 내려고 집주인을 찾아가는 중', PERSONAL_RELATIONSHIP: `${cards.find(item=>item.id===person.activeGoal?.targetHostId)?.displayNameKo ?? '이웃'}를 만나러 가는 중`, NEED_MEAL: '허기를 채우러 가는 중', NEED_REST: '피로를 풀 곳으로 가는 중' })[person.activeGoal?.type] ?? person.currentActivityKo ?? card.personalObjective;
      const hungerKo = (person.needs?.hunger ?? 0) >= 65 ? '끼니가 급함' : (person.needs?.hunger ?? 0) >= 45 ? '허기를 느끼는 중' : '허기 낮음';
      return { label: `${card.displayNameKo} 살펴보기`, subcopy: `${card.occupation} · ${routineStateKo} · ${goalKo} · ${hungerKo}`, run: () => inspect(item) };
    });
    const nearbyObjects = near.filter(item => ['source', 'map-exit', 'quest-object','inspectable'].includes(item.type) || Boolean(mapObjectProperties(item).serviceId)).map(item => {
      const props = mapObjectProperties(item);
      if (props.serviceId) return { label: `${item.name} 이용`, subcopy: '이 장소의 물건이나 기록을 살펴봅니다.', run: () => inspect(item) };
      if (item.type === 'inspectable') return { label: `살펴보기 · ${item.name}`, subcopy: props.storyTextKo ?? '', run: () => inspect(item) };
      if (item.type === 'source') {
        const record = sourceRecords.get(props.sourceId);
        return { label: `자료 읽기 · ${record?.titleKo ?? '문서'}`, subcopy: record?.range ?? record?.witness?.range ?? '가까이에 놓인 자료', run: () => inspect(item) };
      }
      if (item.type === 'map-exit') {
        const destination = maps[props.targetMapId]?.metadata?.displayNameKo ?? '다음 장소';
        return { label: `문을 지나 ${destination}로`, subcopy: '실제 출입문을 통해 장소를 옮깁니다.', run: () => inspect(item) };
      }
      const quest = questsById.get(props.questId);
      const participantIds = [...new Set([quest?.socialChain?.partnerHostId, ...(quest?.actions ?? []).flatMap(action => action.requiredPresentHostIds ?? [])].filter(Boolean))];
      const participants = participantIds.map(id => cards.find(person => person.id === id)?.displayNameKo).filter(Boolean);
      const participantNote = participants.length ? ` · ${participants.join('·')}가 같은 장소 가까이에 있어야 하는 선택이 있습니다.` : '';
      return { label: `사건 살펴보기 · ${quest?.titleKo ?? '현장 기록'}`, subcopy: `${quest?.premiseKo ?? ''}${participantNote}`, run: () => inspect(item) };
    });
    say('가까이에 사람과 문서가 있다', '살펴볼 사람이나 주변의 문서·출입문을 고르세요.', [...peopleChoices, ...nearbyObjects]);
    return;
  }
  const activeQuestObject = near.find(item => {
      if (!['quest-object', 'inspectable'].includes(item.type)) return false;
      const questId = Object.fromEntries((item.properties ?? []).map(property => [property.name, property.value])).questId;
      const quest = resolveObjectQuest(questId, state, questList);
      return questIsAvailable(quest) && state.quests[quest.id]?.status !== 'resolved'
        && (!state.player.embodiment || quest.actions.some(action => action.hostIds.includes(state.player.embodiment)));
    });
  const requiredSourceObject = missionGuidance?.requiredKnowledgeId
    ? near.find(item => item.type === 'source'
      && mapObjectProperties(item).sourceId === missionGuidance.requiredKnowledgeId) : null;
  if (!activeQuestObject && state.player.embodiment && civicService) { inspect(civicService); return; }
  if (!activeQuestObject && !state.player.embodiment && civicService && !nearbyPeople.length) { inspect(civicService); return; }
  const object = requiredSourceObject
    ?? activeQuestObject
    ?? near.find(item => item.type === 'source')
    ?? (state.historicalSession ? near.find(item => item.type === 'inspectable' && mapObjectProperties(item).historicalActionId) : null)
    ?? (state.player.embodiment ? near.find(item => item.type === 'map-exit') : null)
    ?? near.find(item => item.type === 'npc' && mapObjectProperties(item).hostId !== state.player.embodiment)
    ?? near.find(item => item.type === 'map-exit')
    ?? near.find(item => item.type === 'inspectable')
    ?? near.find(item => item.type === 'quest-object' && questIsAvailable(resolveObjectQuest(mapObjectProperties(item).questId, state, questList)))
    ?? near[0];
  inspect(object);
}
function switchToRosterCharacter(card) {
  const result = possessHostFromRoster(state, card.id, maps);
  if (!result.ok) {
    sayRecord(result.reason === 'era_layer_mismatch' ? '지금은 그 시기의 사람이 아니다.' : '지금은 그 사람의 몸으로 들어갈 수 없다.');
    return;
  }
  setState(result.state);
  tutorialAdvance('possess');
  characterListOpen=false;characterListReturnView=null;
  hud.hide();$('#resume').hidden=true;
  sayRecord(card.displayNameKo+' · '+card.occupation);
}
function openCharacterList() {
  if(activeDialogueHost)return;
  const returnView = characterListOpen ? characterListReturnView : {
    title: $('#headline').textContent,
    text: $('#journal-text').textContent,
    actions: lastDialogActions,
    options: lastDialogOptions,
  };
  characterListOpen = false;
  characterListReturnView = null;
  const questTargetHostId = questRosterTargetHostId(missionGuidance);
  const entries = cards.filter(card => {
    const host = state.hosts[card.id];
    if (!host?.historicalAliveAndPresent || !maps[host.mapId]) return false;
    if (state.historicalSession && !card.id.startsWith(`historical:${state.historicalSession.eventId}:`)) return false;
    if (state.historicalSession && card.id.startsWith(`historical:${state.historicalSession.eventId}:`)) {
      const eventActor = historicalSceneForState()?.actors.find(person => card.id.endsWith(`:${person.id}`));
      if (!eventActor) return false;
    }
    if (card.kind === 'LITERARY') return Boolean(state.world.activeRealm?.id && host.eraProfile?.realmId === state.world.activeRealm.id);
    const era = host.eraProfile;
    return !state.world.activeRealm && (!era || era.allowedChapterIds.includes(state.world.chapterId))
      && (!host.presenceWindow || state.world.date >= host.presenceWindow.startDate && state.world.date <= host.presenceWindow.endDate);
  });
  entries.sort((a, b) => {
    const aHost = state.hosts[a.id], bHost = state.hosts[b.id];
    return Number(b.id === questTargetHostId) - Number(a.id === questTargetHostId)
      || Number(bHost.mapId === state.world.currentMapId) - Number(aHost.mapId === state.world.currentMapId)
      || a.displayNameKo.localeCompare(b.displayNameKo, 'ko');
  });
  const options = entries.map(card => {
    const host = state.hosts[card.id];
    const activity = host.currentActivityKo || host.activeGoal?.descriptionKo || card.personalObjective;
    const guide = state.historicalSession
      ? historicalParticipantGuide(historicalSceneForState(), card.id.split(':').at(-1), state.historicalSession) : null;
    return { card, host, activity, guide, run: () => switchToRosterCharacter(card) };
  });
  say('누구의 하루로 들어갈까요?', '이름을 누르면 곧바로 그 인물로 시작합니다.', []);
  characterListOpen = true;
  characterListReturnView = returnView;
  $('.actions').classList.add('roster-options');
  $('#mission-tracker').hidden = true;
  const rosterButtons = options.map(({ card, host, activity, guide, run }) => {
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'roster-card'; button.addEventListener('click', run);
    const isQuestTarget = card.id === questTargetHostId;
    if (isQuestTarget) {
      button.classList.add('is-quest-target');
      button.dataset.questTarget = 'true';
      button.setAttribute('aria-label', `${card.displayNameKo} · 현재 퀘스트 대상 · ${card.occupation}`);
    }
    const portrait = document.createElement('img');
    portrait.src = `./rpg/${card.portrait.file}`; portrait.alt = ''; portrait.loading = 'lazy';
    const copy = document.createElement('span'); copy.className = 'roster-card-copy';
    const name = document.createElement('strong'); name.textContent = card.displayNameKo;
    const occupation = document.createElement('span'); occupation.textContent = card.occupation;
    const introduction = document.createElement('span'); introduction.className = 'roster-card-intro';
    introduction.textContent = guide ? `${guide.completed ? '완료' : '의뢰'} · ${guide.objectiveTitleKo}` : card.personalObjective;
    const targetLabel = isQuestTarget ? document.createElement('small') : null;
    if (targetLabel) { targetLabel.className = 'roster-card-quest-target'; targetLabel.textContent = '지금 찾아갈 사람'; }
    const current = document.createElement('small'); current.textContent = guide
      ? guide.completed ? '완료' : `먼저 말 걸기 · ${guide.talkToNamesKo.join(' · ') || '주변 인물'}` : `지금 · ${activity}`;
    const task = document.createElement('ol'); task.className = 'roster-card-task';
    if (guide?.completed) {
      const item = document.createElement('li');
      const key = document.createElement('b'); key.textContent = '진행';
      const value = document.createElement('span'); value.textContent = '이 부탁은 끝났습니다';
      item.append(key, value); task.append(item);
    } else if (guide) for (const step of guide.questStepsKo ?? []) {
      const item = document.createElement('li');
      const [label, ...detail] = step.split(' · ');
      const key = document.createElement('b'); key.textContent = label;
      const value = document.createElement('span'); value.textContent = detail.join(' · ');
      item.append(key, value); task.append(item);
    }
    if (guide?.requiredActorNameKo) {
      const role = document.createElement('small'); role.className = 'roster-card-role';
      role.textContent = `직접 맡을 인물 · ${guide.requiredActorNameKo}`; task.append(role);
    }
    const place = document.createElement('small'); place.className = 'roster-card-place';
    place.textContent = maps[host.mapId].metadata.displayNameKo;
    copy.append(name, occupation);
    if (targetLabel) copy.append(targetLabel);
    copy.append(introduction, current);
    if (guide) copy.append(task); else copy.append(place);
    button.append(portrait, copy); return button;
  });
  if (state.historicalSession) {
    const leaveButton = document.createElement('button');
    leaveButton.type = 'button'; leaveButton.textContent = '현장을 나간다';
    leaveButton.addEventListener('click', () => leaveHistoricalSession(false));
    rosterButtons.push(leaveButton);
  }
  $('.actions').replaceChildren(...rosterButtons);
}
function restoreCharacterListView() {
  const previous = characterListReturnView;
  characterListOpen = false;
  characterListReturnView = null;
  if (previous) say(previous.title, previous.text, previous.actions, previous.options);
  else sayRecord('인물 목록을 닫았다.');
}
function stopGuidedWalk() {
  if (!guidedWalk) return;
  clearTimeout(guidedWalk.timer); guidedWalk = null;
  const button = $('#mission-walk'); if (button) button.textContent = '목표 근처까지 걷기';
}
const hoverLabel=document.createElement('div');
hoverLabel.id='hover-label';hoverLabel.hidden=true;$('.playfield').append(hoverLabel);
canvas.addEventListener('pointermove',event=>{
  hoverLabel.hidden=true;
  if(river.active()||event.pointerType==='touch'||hud.open)return;
  const tile=renderer.tileAt(event.offsetX,event.offsetY);if(!tile)return;
  const person=Object.values(state.hosts).find(h=>h.historicalAliveAndPresent&&h.mapId===state.world.currentMapId&&h.position.x===tile.x&&[tile.y,tile.y+1].includes(h.position.y));
  const object=currentMap().layers.find(l=>l.name==='Interactions').objects.find(o=>o.x===tile.x*16&&o.y===tile.y*16&&objectIsPresent(o,state,questList)&&isActionableInteraction(o,state,currentMap(),questList));
  if(person&&(nearTile(actor().position,person.position,2)||missionGuidance?.target?.npcId===person.id))return;
  const label=person?cards.find(c=>c.id===person.id)?.displayNameKo:object?.name;
  if(!label)return;
  hoverLabel.textContent=label;hoverLabel.hidden=false;
  hoverLabel.style.left=Math.max(6,Math.min(event.offsetX+12,innerWidth-hoverLabel.offsetWidth-6))+'px';
  hoverLabel.style.top=Math.max(6,event.offsetY-hoverLabel.offsetHeight-12)+'px';
});
canvas.addEventListener('pointerleave',()=>{hoverLabel.hidden=true;});
canvas.addEventListener('click',event=>{
  hoverLabel.hidden=true;
  if(activeDialogueHost || state.endingId)return;
  const pos=renderer.tileAt(event.offsetX,event.offsetY);
  if(!pos)return;
  const job=river.offers().find(j=>j.x===pos.x&&(j.y===pos.y||j.y-1===pos.y));
  if(job){river.start(job.id);return;}
  const map=currentMap();
  const person=Object.values(state.hosts).find(h=>h.historicalAliveAndPresent&&h.id!==state.player.embodiment&&h.mapId===map.mapId&&h.position.x===pos.x&&[pos.y,pos.y+1].includes(h.position.y));
  const object=map.layers.find(l=>l.name==='Interactions').objects.find(o=>o.x===pos.x*16&&o.y===pos.y*16&&isActionableInteraction(o,state,map,questList));
  if(person)pos.y=person.position.y;
  toggleGuidedWalk({...pos,mapId:map.mapId,kind:person?'npc':object?'object':'ground',npcId:person?.id},()=>{
    if(person){
      const npc=currentNearby().find(o=>o.type==='npc'&&mapObjectProperties(o).hostId===person.id);
      if(npc)inspect(npc);
    } else if(object && currentNearby().includes(object))inspect(object);
  });
});
function toggleGuidedWalk(point=null,arrive=null) {
  if(point instanceof Event) point=null;
  hud.hide();
  if (guidedWalk) { stopGuidedWalk(); updateHud(); return; }
  guidedWalk = { mapId: state.world.currentMapId, hostId: state.player.embodiment, questId: missionGuidance?.questId, steps: 0, timer: null };
  destinationPinned = true;
  const step = () => {
    const walk = guidedWalk;
    if (!walk) return;
    if (document.hidden || activeDialogueHost || state.endingId || document.querySelector('dialog[open]')
      || !$('#learning-screen').hidden || walk.mapId !== state.world.currentMapId
      || walk.hostId !== state.player.embodiment || walk.questId !== missionGuidance?.questId || walk.steps >= 200) {
      stopGuidedWalk(); updateHud(); return;
    }
    const route = nextGuidedWalkStep(state, currentMap(), point??missionGuidance?.target);
    if (route.status !== 'WALKING') {
      stopGuidedWalk(); updateHud();
      if(point&&route.status==='ARRIVED'){arrive?.();return;}
      sayRecord(route.status === 'ARRIVED' ? '도착했습니다. E 또는 살펴보기를 누르세요.' : '여기서 멈췄습니다. 목표와 주변 길을 확인하세요.');
      return;
    }
    const started=performance.now();
    const result = moveActor(state, route.direction, currentMap(), maps);
    if (!result.moved) { stopGuidedWalk(); updateHud(); sayRecord('길이 막혀 멈췄습니다. 주변을 살펴보세요.'); return; }
    walk.steps++; setState(result.state); tutorialAdvance('move'); lastMoveAt = performance.now();
    walk.timer = setTimeout(step, Math.max(45,142-(performance.now()-started)));
  };
  step();
}
// Any manual interaction cancels assistance; it never selects an action or crosses a door.
document.addEventListener('pointerdown', event => { if (!event.target.closest?.('#mission-walk')) stopGuidedWalk(); }, true);
document.addEventListener('keydown', () => stopGuidedWalk(), true);
function move(direction) {
  stopGuidedWalk();
  if (activeDialogueHost) finishConversation(activeDialogueHost);
  hud.hide();
  if (state.endingId || !$('#learning-screen').hidden) return;
  const result = moveActor(state, direction, currentMap(), maps);
  if (result.moved) { $('#resume').hidden=true;setState(result.state); tutorialAdvance('move'); lastMoveAt = performance.now(); }
  else {
    updateHud(); requestRender();
    sayRecord(missionGuidance?.target
      ? `길이 막혔습니다. 다시 확인한 경로 · ${missionGuidance.howKo}`
      : '벽이나 가구가 길을 막고 있습니다.');
  }
}
function finishConversation(hostId) {
  const key = activeDialogueKey;
  const interruptedTurn = dialogueRequestPending;
  dialogueGeneration += 1; dialogueRequestPending = false;
  activeDialogueController?.abort(); activeDialogueController = null; activeDialogueHost = null; activeDialogueKey = null; updateHud();
  $('.lower').classList.remove('is-talking');
  $('#dialogue-speaker').hidden = true;
  $('#dialogue-history').hidden = true;
  $('#dialogue-history').open = false;
  if (key) historicalDialogueChoicesByKey.delete(key);
  if (key && interruptedTurn) { dialogueSessions.delete(key); sessionStorage.removeItem(dialogueStorageKey(key)); }
  if (key && dialogueSessions.get(key)?.mode === 'BLOCKED_LIMIT') { dialogueSessions.delete(key); sessionStorage.removeItem(dialogueStorageKey(key)); }
  if (key) dialogueOpeningContexts.delete(key);
  const card = cards.find(item => item.id === hostId);
  tutorialAdvance('finish');
  hud.hide();$('#resume').hidden=true;
  $('#actions').replaceChildren();lastDialogActions=[];
}
function clearHistoricalDialogue() {
  const key = activeDialogueKey;
  dialogueGeneration += 1; dialogueRequestPending = false;
  activeDialogueController?.abort(); activeDialogueController = null;
  if (key) { dialogueSessions.delete(key); dialogueOpeningContexts.delete(key); historicalDialogueChoicesByKey.delete(key); }
  activeDialogueHost = null; activeDialogueKey = null;
  $('.lower').classList.remove('is-talking'); $('#dialogue-speaker').hidden = true; updateHud();
}
function main01FixedDialogue(cardId) {
  const track = main01StoryDialogueTrack({ storyId: state.world.v47?.focusStoryId,
    questId: missionGuidance?.questId, hostId: cardId });
  if (!track) return null;
  const progress = state.world.v47?.storyDialogueProgress?.[track.id] ?? { step: 0 };
  return { track, progress, stage: main01StoryDialogueStage(track, progress), locked: !main01StoryDialogueAllowsAi(progress) };
}
function chooseMain01StoryDialogue(card, track, option) {
  const next = copy(state), allProgress = { ...(next.world.v47?.storyDialogueProgress ?? {}) };
  const progress = advanceMain01StoryDialogue(allProgress[track.id] ?? { step: 0 }, option);
  allProgress[track.id] = progress;
  next.world.v47.storyDialogueProgress = allProgress;
  setState(next); localStorage.setItem('v33-rpg-save', saveGame(next)); $('#load').disabled = false;
  const actor = cards.find(item => item.id === next.player.embodiment);
  const lines = dialogueTranscripts.get(activeDialogueKey) ?? [];
  lines.push({ speaker: actor?.displayNameKo ?? '나', text: option.labelKo }, { speaker: card.displayNameKo, text: option.replyKo });
  dialogueTranscripts.set(activeDialogueKey, lines.slice(-24));
  dialogueCurrentLines.set(activeDialogueKey, option.replyKo);
  const nextStage = main01StoryDialogueStage(track, progress);
  showConversation(card, option.replyKo, nextStage.options.map(row => row.labelKo), progress.completed
    ? '이야기의 핵심을 짚었습니다. 이제 직접 묻거나 대화를 마칠 수 있습니다.'
    : '장면에 맞는 이야기를 이어가세요.');
}
function showConversation(card, promptText, replies, statusText = '') {
  $('.lower').classList.add('is-talking');
  $('#dialogue-portrait').src = `./rpg/${card.portrait.file}`;
  $('#dialogue-portrait').alt = `${card.displayNameKo} 초상`;
  $('#dialogue-speaker-name').textContent = card.displayNameKo;
  $('#dialogue-speaker').hidden = false;
  $('#host-notebook').open = false; $('#host-notebook').hidden = true;
  const lines = dialogueTranscripts.get(activeDialogueKey) ?? [];
  const storyDialogue = main01FixedDialogue(card.id);
  const history = $('#dialogue-history'), historyLines = $('#dialogue-history-lines');
  history.hidden = !lines.length; historyLines.replaceChildren(...lines.slice(-12).map(line => { const li=document.createElement('li'); li.textContent=`${line.speaker} · ${line.text}`; return li; }));
  const historicalChoices = historicalDialogueChoicesByKey.get(activeDialogueKey);
  const replyActions = storyDialogue?.locked
    ? storyDialogue.stage.options.map(option => ({ label: option.labelKo, className: 'quest-dialogue-choice',
      run: () => chooseMain01StoryDialogue(card, storyDialogue.track, option) }))
    : historicalChoices
    ? historicalChoices.map(option => ({ label: option.labelKo, run: () => {
      const scene = historicalSceneForState(), actor = scene?.actors.find(item => card.id.endsWith(`:${item.id}`));
      historicalDialogueChoicesByKey.delete(activeDialogueKey);
      clearHistoricalDialogue();
      if (scene && actor) resolveHistoricalConversation(scene, actor, option);
    } }))
    : replies.slice(0, 3).map((label, index) => {
      const queuedPrompt = queuedDiscussionInquiry?.hostId === card.id ? queuedDiscussionInquiry.promptKo : null;
      const presentation = discussionReplyAction(label, queuedPrompt);
      return { ...presentation, className: presentation.questQuestion ? 'quest-dialogue-choice' : '',
        run: () => sendConversation(card, label, `R${index + 1}`) };
    });
  replyActions.push({ label: '대화 마치기', run: () => finishConversation(card.id) });
  say('대화 중', storyDialogue?.locked ? `${promptText || dialogueCurrentLines.get(activeDialogueKey) || ''}\n\n${storyDialogue.stage.promptKo}`
    : promptText || dialogueCurrentLines.get(activeDialogueKey) || '', replyActions);
  if (dialogueRequestPending) $('#actions').querySelectorAll('.dialogue-input button').forEach(button => { button.disabled = true; });
  if (!storyDialogue?.locked) {
  const form = document.createElement('form'); form.className = 'dialogue-input';
  const input = document.createElement('input'); input.type = 'text'; input.maxLength = 800; input.autocomplete = 'off'; input.placeholder = '직접 하고 싶은 말을 적어보세요'; input.setAttribute('aria-label', '대사 입력, 최대 800자'); input.disabled = dialogueRequestPending;
  const counter = document.createElement('span'); counter.className = 'dialogue-char-count'; counter.setAttribute('aria-live','polite'); counter.textContent = `${input.value.length} / 800자`;
  const submit = document.createElement('button'); submit.type = 'submit'; submit.textContent = dialogueRequestPending ? '답을 기다리는 중' : '직접 말하기'; submit.disabled = dialogueRequestPending;
  input.addEventListener('input',()=>{counter.textContent=`${input.value.length} / 800자`;});
  input.addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.isComposing){event.preventDefault();form.requestSubmit();}});
  form.append(input, counter, submit); form.addEventListener('submit', event => { event.preventDefault(); const value = input.value.trim(); if (value && !event.isComposing) sendConversation(card, value); });
  $('#actions').append(form);
  }
  if (statusText.startsWith('AI 연결 실패') || statusText.startsWith('AI 응답 생성 실패')) {
    const retry = document.createElement('button'); retry.type = 'button'; retry.textContent = 'AI 다시 연결';
    retry.addEventListener('click', async () => {
      const key = activeDialogueKey;
      const retryText = dialogueFailedQuestions.get(key) ?? null;
      if (key) { dialogueSessions.delete(key); sessionStorage.removeItem(dialogueStorageKey(key)); }
      finishConversation(card.id);
      await startConversation(card);
      if (retryText && activeDialogueHost === card.id && activeDialogueKey === key) sendConversation(card, retryText);
    });
    $('#actions').append(retry);
  }
  $('.journal').scrollTop = 0;
  sayRecord(statusText || (hasLiveDialogue(activeDialogueKey) ? '직접 말하거나 준비된 대답을 고르세요.' : 'AI 연결이 필요합니다. 설정에서 연결 상태를 확인하세요.'));
}
// A player may send a line while the opening handshake is still in flight.
// Share that request, and never let a late result mutate a reopened dialogue.
let openingSession;
function connectDialogue(key, generation, card, actorCard) {
  if (openingSession?.generation === generation && openingSession.key === key) return openingSession.ready;
  const controller = new AbortController();
  activeDialogueController = controller;
  const timer = setTimeout(() => controller.abort(), 8000);
  const ready = openDialogueSession(card, actorCard, controller.signal).then(session => {
    if (generation === dialogueGeneration && key === activeDialogueKey) {
      dialogueSessions.set(key, session);
      sessionStorage.setItem(dialogueStorageKey(key), session.token);
    }
    return session;
  }).finally(() => {
    clearTimeout(timer);
    if (activeDialogueController === controller) activeDialogueController = null;
    if (openingSession?.ready === ready) openingSession = null;
  });
  openingSession = { generation, key, ready };
  return ready;
}
async function startConversation(card) {
  const actorCard = cards.find(item => item.id === state.player.embodiment);
  if (!actorCard || !nearbyConversationPartner(card.id) || activeDialogueHost) { sayRecord('말을 건넬 사람이 가까이 있지 않다.'); return; }
  if (state.historicalSession && card.id.startsWith(`historical:${state.historicalSession.eventId}:`)) {
    startHistoricalConversation(card); return;
  }
  const key = dialogueKey(actorCard.id, card.id);
  const openingContext = captureDialogueStartContext(state, card.id, actorCard.id, maps);
  if (!openingContext) { sayRecord('말을 건넬 사람이 가까이 있지 않다.'); return; }
  dialogueOpeningContexts.set(key, openingContext);
  const generation = ++dialogueGeneration;
  dialogueOrdinaryExchanges.set(key, 0);
  dialogueRequestPending = false;
  activeDialogueHost = card.id; activeDialogueKey = key; updateHud();
  tutorialAdvance('talk');
  let session = dialogueSessions.get(key);
  if (session && dialogueSessionNeedsReconnect(session)) {
    dialogueSessions.delete(key);
    sessionStorage.removeItem(dialogueStorageKey(key));
    session = null;
  }
  // Let the player hear about the resident's day before offering abstract
  // questions. The authored issue prompts appear after the first AI exchange.
  const remaining = ['오늘은 무슨 일로 바쁘세요?', '요새 이 근처에 무슨 소식 없습니까?', '잠깐 이야기 나눠도 될까요?'];
  const queuedPrompt = queuedDiscussionInquiry?.hostId === card.id ? queuedDiscussionInquiry.promptKo : null;
  const localTopics = residentServiceTopics(cityServices, card.id, state.world.date).map(topic => topic.questionKo);
  const openingReply = {
    street_vendor_matryona: '아, 미안합니다. 이쪽에 서면 되겠습니까?',
    bookseller_lev: '오늘 들어온 책 중에 권할 만한 게 있습니까?',
    seamstress_anna: '바느질은 계속하세요. 오늘 안에 다 마치셔야 합니까?',
  }[card.id];
  const starterReplies = [...new Set([queuedPrompt, openingReply, ...localTopics.slice(0, 2), ...remaining].filter(Boolean))].slice(0, 3);
  dialogueCurrentLines.set(key, contextualOpening(card.id, actorCard.id, state.world.date));
  const fixedStoryDialogue = main01FixedDialogue(card.id);
  if (fixedStoryDialogue?.locked) {
    dialogueCurrentLines.set(key, fixedStoryDialogue.track.openingKo);
    showConversation(card, fixedStoryDialogue.track.openingKo, fixedStoryDialogue.stage.options.map(option => option.labelKo),
      '이 장면의 세 가지 대화를 먼저 이어가세요.');
    return;
  }
  showConversation(card, dialogueCurrentLines.get(key), starterReplies, queuedPrompt ? '첫 번째 질문으로 의뢰를 이어갈 수 있습니다.' : '');
  if (session) return;
  const saved = sessionStorage.getItem(dialogueStorageKey(key));
  if (saved) { dialogueSessions.set(key, { token: saved, mode: 'AI' }); return; }
  try { await connectDialogue(key, generation, card, actorCard); }
  catch (error) {
    if (dialogueGeneration !== generation || activeDialogueKey !== key || dialogueRequestPending) return;
    recordApiFailure('/api/rpg/session/start', error);
    hud.notice('연결 지연 · 말을 보내면 다시 연결합니다.');
  }
}
async function sendHistoricalConversation(card, playerText) {
  const key = activeDialogueKey, scene = historicalSceneForState(), actorId = card.id.split(':').at(-1);
  const person = scene?.actors.find(item => item.id === actorId);
  const playerActorId = state.player.embodiment?.split(':').at(-1);
  if (!key || !scene || !person || !playerActorId || playerActorId === actorId || dialogueRequestPending) return;
  const generation = dialogueGeneration, actorCard = cards.find(item => item.id === state.player.embodiment);
  const lines = dialogueTranscripts.get(key) ?? [];
  lines.push({ speaker: actorCard?.displayNameKo ?? '나', text: playerText });
  dialogueTranscripts.set(key, lines.slice(-24)); dialogueFailedQuestions.set(key, playerText);
  dialogueRequestPending = true; dialogueCurrentLines.set(key, '잠시 생각하고 있어요.');
  showConversation(card, dialogueCurrentLines.get(key), [], '답변을 기다리는 중');
  const controller = new AbortController(); activeDialogueController = controller;
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    let session = dialogueSessions.get(key);
    if (!session?.token) {
      const startResponse = await fetch(`${aiBaseUrl}/api/rpg/session/start`, { method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ hostId: person.templateId, historicalEventId: scene.eventId, historicalActorId: person.id, historicalPlayerActorId: playerActorId }),
        cache: 'no-store', signal: controller.signal });
      const startData = await startResponse.json().catch(() => ({}));
      if (!startResponse.ok || startData.mode !== 'AI' || !startData.sessionToken) {
        const code = startData.error || (startData.mode === 'BLOCKED_NO_KEY' ? 'BLOCKED_NO_KEY' : 'historical_session_start_failed');
        throw Object.assign(new Error('historical dialogue session failed'), { status: startResponse.status, apiCode: code });
      }
      session = { token: startData.sessionToken, mode: 'AI' }; dialogueSessions.set(key, session);
    }
    const requestTurn = current => fetch(`${aiBaseUrl}/api/rpg/dialogue`, { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ sessionToken: current.token, requestId: crypto.randomUUID(), playerInput: playerText, actorRelations: {}, actorActions: [] }),
      cache: 'no-store', signal: controller.signal });
    let response = await requestTurn(session);
    if (response.status === 401) {
      dialogueSessions.delete(key);
      const startResponse = await fetch(`${aiBaseUrl}/api/rpg/session/start`, { method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ hostId: person.templateId, historicalEventId: scene.eventId, historicalActorId: person.id, historicalPlayerActorId: playerActorId }),
        cache: 'no-store', signal: controller.signal });
      const startData = await startResponse.json().catch(() => ({}));
      if (!startResponse.ok || startData.mode !== 'AI' || !startData.sessionToken)
        throw Object.assign(new Error('historical dialogue session failed'), { status: startResponse.status, apiCode: startData.error || 'historical_session_start_failed' });
      session = { token: startData.sessionToken, mode: 'AI' }; dialogueSessions.set(key, session);
      response = await requestTurn(session);
    }
    const result = await response.json().catch(() => ({}));
    if (activeDialogueHost !== card.id || activeDialogueKey !== key || dialogueGeneration !== generation) return;
    if (!response.ok) throw Object.assign(new Error('historical dialogue request failed'), { status: response.status,
      apiCode: result.providerErrorCode || result.error || 'historical_dialogue_failed' });
    const expectedSceneId = `V38_HISTORICAL_${scene.eventId}_${person.id}`;
    const beats = result.turn?.beats;
    if (result.turn?.sceneId !== expectedSceneId || !Array.isArray(beats) || !beats.length
      || beats.some(beat => !beat || ![person.templateId, 'NARRATION'].includes(beat.speakerId) || typeof beat.textKo !== 'string' || !beat.textKo.trim() || beat.textKo.length > 420))
      throw Object.assign(new Error('invalid historical dialogue response'), { apiCode: 'client_response_invalid' });
    const answer = beats.map(beat => beat.textKo.trim()).join('\n\n');
    lines.push({ speaker: card.displayNameKo, text: answer }); dialogueTranscripts.set(key, lines.slice(-24));
    const options = historicalConversationChoices(scene.eventId, person.objectiveId);
    historicalDialogueChoicesByKey.set(key, [...options, { id: 'defer', labelKo: '일단 더 알아본다', stance: 'defer', reactionKo: '그 사람은 자리를 뜨기 전, 아직 답하지 못한 일을 다시 살폈다.' }]);
    dialogueCurrentLines.set(key, answer);
    dialogueRequestPending = false;
    showConversation(card, answer, [], '');
  } catch (error) {
    if (activeDialogueHost !== card.id || activeDialogueKey !== key || dialogueGeneration !== generation) return;
    recordApiFailure('/api/rpg/dialogue', error);
    const label = error?.apiCode ? providerFailureLabel(error.apiCode) : dialogueApiFailure(error);
    dialogueCurrentLines.set(key, '답을 받지 못했습니다. ‘AI 다시 연결’을 누르면 같은 말을 다시 보냅니다.');
    dialogueRequestPending = false;
    showConversation(card, dialogueCurrentLines.get(key), [], `AI 응답 생성 실패 · ${label}`);
  } finally {
    clearTimeout(timer);
    if (activeDialogueController === controller) activeDialogueController = null;
    if (dialogueGeneration === generation) dialogueRequestPending = false;
  }
}
async function sendConversation(card, playerText, replyId = null) {
  if (state.historicalSession && card.id.startsWith(`historical:${state.historicalSession.eventId}:`))
    return sendHistoricalConversation(card, playerText);
  const key = activeDialogueKey;
  if (main01FixedDialogue(card.id)?.locked) return;
  const generation = dialogueGeneration;
  // Proximity is checked when the conversation opens. Keep the opened turn
  // usable if a resident's ambient movement carries them a tile away.
  if (activeDialogueHost !== card.id || !key || dialogueRequestPending || state.player.embodiment === card.id) return;
  const intentClass = classifyTypedResponse(playerText);
  const actorCard = cards.find(item => item.id === state.player.embodiment);
  const liveDiscussionQuests = currentDiscussionQuests();
  const queuedPromptQuest = resolveQueuedDiscussionPrompt(queuedDiscussionInquiry, liveDiscussionQuests, card.id, playerText);
  const discussionPrompt = queuedPromptQuest
    ? queuedPromptQuest
    : discussionPromptsForHost(card.id, liveDiscussionQuests).find(item => item.promptKo === playerText);
  const reflectionPrompt = discussionReflectionPromptsForHost(card.id, state, liveDiscussionQuests).find(item => item.promptKo === playerText);
  const lines = dialogueTranscripts.get(key) ?? [];
  if (lines.at(-1)?.speaker !== actorCard.displayNameKo || lines.at(-1)?.text !== playerText) lines.push({ speaker: actorCard.displayNameKo, text: playerText });
  dialogueFailedQuestions.set(key, playerText);
  dialogueTranscripts.set(key, lines.slice(-24));
  let session = dialogueSessions.get(key); const hadExistingSession = hasLiveDialogue(key); let turn = null, generationFailure = '';
  dialogueRequestPending = true;
  dialogueCurrentLines.set(key, '…');
  showConversation(card, '…', [], '');
  if (!hasLiveDialogue(key)) {
    try {
      session = await connectDialogue(key, generation, card, actorCard);
    } catch (error) {
      if (dialogueGeneration !== generation) return;
      recordApiFailure('/api/rpg/session/start', error);
      generationFailure = `AI 연결 실패 · ${dialogueApiFailure(error)}`;
      dialogueRequestPending = false;
    }
    if (activeDialogueHost !== card.id || activeDialogueKey !== key || dialogueGeneration !== generation) return;
  }
  if (hasLiveDialogue(key)) {
    const sessionStorageKey = dialogueStorageKey(key);
    const controller = new AbortController(); activeDialogueController = controller;
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const inquiry = discussionPrompt && discussionQuestById.get(discussionPrompt.discussionId);
      const linkedContextQuest = inquiry?.contextQuestId ? questsById.get(inquiry.contextQuestId) : null;
      const inquiryQuest = linkedContextQuest?.actions?.some(action => action.hostIds.includes(card.id))
        && questIsAvailable(linkedContextQuest) ? linkedContextQuest
        : inquiry && questList.find(quest => (quest.sourceIds ?? []).some(id => (inquiry.sourceIds ?? []).includes(id))
          && quest.actions?.some(action => action.hostIds.includes(card.id)) && questIsAvailable(quest)
          && state.quests[quest.id]?.status !== 'resolved');
      const inquiryQuestId = discussionPrompt ? inquiryQuest?.id ?? null : null;
      const missionQuest = questsById.get(missionGuidance?.questId);
      const sceneQuestId = discussionPrompt ? inquiryQuestId : missionQuest && (!missionQuest.date || missionQuest.date <= state.world.date) ? missionQuest.id : null;
      const requestDialogue = (currentSession, relationshipHints) => fetch(`${aiBaseUrl}/api/rpg/dialogue`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sessionToken: currentSession.token, requestId: crypto.randomUUID(), playerInput: playerText, actorRelations: relationshipHints, actorActions: playerActionHintsFor(actorCard.id), sceneContext: dialogueSceneContext(card, state.hosts[card.id], state.world.date, state.world.currentMapId, sceneQuestId, readPlayerHistoricalChoices(), state.hosts[actorCard.id], discussionPrompt?.discussionId ?? null) }), signal: controller.signal });
      let response = await requestDialogue(session, relationshipHintsFor(actorCard.id));
      let refreshSession = response.status === 401;
      if (!refreshSession && hadExistingSession && response.status === 400) {
        const firstFailure = await response.clone().json().catch(() => ({}));
        refreshSession = firstFailure.error === 'unsupported_host';
      }
      if (refreshSession) {
        sessionStorage.removeItem(sessionStorageKey); dialogueSessions.delete(key);
        session = await openDialogueSession(card, actorCard, controller.signal);
        dialogueSessions.set(key, session); sessionStorage.setItem(sessionStorageKey, session.token);
        response = await requestDialogue(session, relationshipHintsFor(actorCard.id));
      }
      if (response.status === 400) {
        const firstFailure = await response.clone().json().catch(() => ({}));
        if (firstFailure.error === 'invalid_relationship_context') {
          // Relationship notes are optional tone hints. Drop stale local
          // vocabulary and retry the same player turn once without them.
          response = await requestDialogue(session, {});
        }
      }
      if (!response.ok) {
        if (response.status === 429) {
          session.mode = 'BLOCKED_LIMIT'; dialogueSessions.set(key, session); sessionStorage.removeItem(dialogueStorageKey(key));
        }
        const failure = await response.json().catch(() => ({}));
        const code = failure.providerErrorCode || failure.error || 'dialogue_request_failed';
        saveApiError({ endpoint: '/api/rpg/dialogue', kind: 'http_error', status: response.status, code });
        throw Object.assign(new Error('dialogue_unavailable'), { status: response.status, apiCode: code });
      }
      const data = await response.json(), candidate = data.turn;
      if (candidate?.sceneId !== aiScenes.sessions[card.id].sceneId || !Array.isArray(candidate.beats) || candidate.beats.length < 1 || candidate.beats.length > 2 || !candidate.beats.every(beat => beat && [card.id, 'NARRATION'].includes(beat.speakerId) && typeof beat.textKo === 'string' && beat.textKo.length <= 420) || !Array.isArray(candidate.suggestedReplies) || candidate.suggestedReplies.length < 2 || candidate.suggestedReplies.length > 3 || !candidate.suggestedReplies.every(reply => reply && typeof reply.textKo === 'string' && reply.textKo.length <= 80)) throw Object.assign(new Error('invalid dialogue response'), { apiCode: 'client_response_invalid' });
      if (data.sessionToken) {
        session.token = data.sessionToken;
        sessionStorage.setItem(dialogueStorageKey(key), session.token);
      }
      const selection = selectDialogueTurn(data);
      turn = selection.kind === 'generated' ? selection.turn : null;
      generationFailure = selection.kind === 'unavailable' ? `AI 응답 생성 실패 · ${providerFailureLabel(selection.providerErrorCode || response.headers.get('x-v33-provider-result'))}. 생성된 답변이 없어 이번 질문은 기록하지 않았습니다. ‘AI 다시 연결’로 같은 질문을 재시도할 수 있습니다.` : '';
      if (selection.kind === 'unavailable' && data.mode !== 'BLOCKED_NO_KEY') saveApiError({ endpoint: '/api/rpg/dialogue', kind: 'provider_error', status: response.status, code: selection.providerErrorCode || 'provider_response_validation' });
    } catch (error) {
      recordApiFailure('/api/rpg/dialogue', error);
      generationFailure ||= `AI 연결 실패 · ${dialogueApiFailure(error)}`;
    }
    finally {
      clearTimeout(timer);
      if (activeDialogueController === controller) activeDialogueController = null;
      if (dialogueGeneration === generation) dialogueRequestPending = false;
    }
    if (activeDialogueHost !== card.id || activeDialogueKey !== key || dialogueGeneration !== generation) return;
  }
  const local = aiScenes.sessions[card.id];
  const aiGenerated = Boolean(turn);
  const authoredAnswer = discussionQuestById.get(discussionPrompt?.discussionId)?.hosts?.[card.id]?.answerKo;
  if (!turn && authoredAnswer) {
    turn = { beats: [{ speakerId: card.id, textKo: authoredAnswer }], suggestedReplies: [] };
    generationFailure = '';
  }
  const localService = !turn && !discussionPrompt && !reflectionPrompt
    ? residentServiceAnswer(cityServices, card.id, state.world.date, playerText) : null;
  if (localService) {
    turn = { beats: [{ speakerId: card.id, textKo: localService.replyKo }],
      suggestedReplies: residentServiceTopics(cityServices, card.id, state.world.date)
        .filter(topic => topic.topicId !== localService.topicId).map(topic => ({ textKo: topic.questionKo })) };
    generationFailure = '';
  }
  if (!turn && generationFailure) {
    dialogueCurrentLines.set(key, '답을 받지 못했습니다. ‘AI 다시 연결’을 누르면 같은 말을 다시 보냅니다.');
    const preparedQuestion = queuedDiscussionInquiry?.hostId === card.id ? [queuedDiscussionInquiry.promptKo] : [];
    showConversation(card, dialogueCurrentLines.get(key), preparedQuestion, generationFailure);
    return;
  }
  if (!turn) return;
  dialogueFailedQuestions.delete(key);
  for (const beat of turn.beats) lines.push({ speaker: dialogueSpeakerLabel(beat.speakerId, card.displayNameKo), text: beat.textKo });
  dialogueTranscripts.set(key, lines.slice(-24));
  dialogueCurrentLines.set(key, turn.beats.map(beat => beat.textKo).join('\n'));
  const discussionAnswerKo = discussionPrompt ? turn.beats.filter(beat => beat.speakerId === card.id).map(beat => beat.textKo).join('\n') : '';
  const recorded = recordDialogueTurn(state, { hostId: card.id, actorHostId: actorCard.id, sceneId: local.sceneId, intentClass, discussionId: discussionPrompt?.discussionId ?? null, discussionTitleKo: discussionPrompt?.questTitleKo, discussionAnswerKo, reflectionId: reflectionPrompt?.reflectionId ?? null, aiGenerated, dialogueStartContext: dialogueOpeningContexts.get(key) }, maps);
  if (recorded.ok) {
    if (discussionPrompt) recorded.state.player.dialogueGrowth.trackedDiscussion ??= { questId: discussionPrompt.discussionId };
    setState(recorded.state);
  }
  let discussionProgressStatus = '';
  if (recorded.ok && discussionPrompt) {
    localStorage.setItem('v33-rpg-save', saveGame(state));
    $('#load').disabled = false;
    const inquiryId = discussionPrompt.discussionId;
    const nextInquiry = currentDiscussionQuests().find(item => item.id === inquiryId);
    const followUp = discussionFollowUpAfterTurn(nextInquiry, Object.fromEntries(cards.map(item => [item.id, item.displayNameKo])),
      { actorHostId: actorCard.id });
    discussionProgressStatus = followUp?.statusKo ?? '';
  }
  let replies = (turn.suggestedReplies ?? []).slice(0, 3);
  let ordinaryExchangeCount = dialogueOrdinaryExchanges.get(key) ?? 0;
  if (!discussionPrompt && !reflectionPrompt) dialogueOrdinaryExchanges.set(key, ordinaryExchangeCount += 1);
  if (!discussionPrompt && !reflectionPrompt && mayOfferDiscussionPrompt(ordinaryExchangeCount)) {
    const contextualQuestion = queuedDiscussionInquiry?.hostId === card.id
      ? queuedDiscussionInquiry
      : discussionPromptsForHost(card.id, currentDiscussionQuests(), {
        contextQuestId: missionGuidance?.questId,
        requireContext: true,
      })[0];
    if (contextualQuestion) replies = discussionReplyChoices(contextualQuestion.promptKo, replies);
  }
  updateHud();
  const reward = recorded.ok ? recorded.state.ledger.at(-1)?.dialogueReward : null;
  const rewardStatus = reward === 'COMPARISON_NOTE' ? ' · 관점 대조 메모 획득 · 다른 인물에게 후속 질문 가능' : reward === 'PERSPECTIVE_NOTE' ? ' · 관점 메모와 통찰 +1' : '';
  const recordFailure = recorded.ok ? '' : `대화 기록 실패 · ${recorded.reason}`;
  const conversationStatus = [generationFailure, recordFailure].filter(Boolean).join(' · ')
    || (localService ? '다른 일을 물어보거나 대화를 마치세요.' : [aiGenerated ? `AI 생성 답변 · ${card.displayNameKo}${rewardStatus}` : '', discussionProgressStatus].filter(Boolean).join(' · '));
  showConversation(card, dialogueCurrentLines.get(key), replies.map(reply => reply.textKo), conversationStatus);
}
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !event.isComposing && $('#quest-journal').open) { event.preventDefault(); closeJournal(); return; }
  if (event.key === 'Escape' && !event.isComposing && $('#source-reader').open) return;
  if (event.key === 'Escape' && !event.isComposing && sourceDrawerOpen) { event.preventDefault(); sourceDrawerOpen = false; sayRecord('자료 목록을 닫았다.'); return; }
  if (event.key === 'Escape' && !event.isComposing && characterListOpen) { event.preventDefault(); restoreCharacterListView(); return; }
  if (event.key === 'Escape' && activeDialogueHost && !event.isComposing) { event.preventDefault(); finishConversation(activeDialogueHost); return; }
  if (ownsKeyboardInput(event) || state.endingId || ($('dialog[open]') && !$('#quest-journal').open)) return;
  if (!$('#learning-screen').hidden) {
    if (event.key === 'Escape') { event.preventDefault(); hideLearningScreen(); }
    return;
  }
  if (event.repeat) return;
  if (!activeDialogueHost && (event.key === 'j' || event.key === 'J')) { event.preventDefault(); if ($('#quest-journal').open) closeJournal(); else openJournal(); return; }
  if ($('#quest-journal').open) return;
  if (!activeDialogueHost && (event.key === 'e' || event.key === 'E' || event.key === 'Enter')) { event.preventDefault(); interact(); }
  if (!activeDialogueHost && (event.key === 'h' || event.key === 'H')) { event.preventDefault(); openSourceDrawer(); }
  if (event.key === 'Escape' && state.player.embodiment) { const released = releaseHost(state, currentMap()); if (released.ok) { setState(released.state); say('몸을 놓아주다', '그 사람은 자기 자리에서 계속 살아간다. 네가 본 것과 그 사람이 아는 것은 섞이지 않는다.', []); } }
});
document.querySelectorAll('[data-move]').forEach(button => button.addEventListener('click', () => move(button.dataset.move)));
$('#use').addEventListener('click', interact);
$('#talk').addEventListener('click', () => { const partner = guidedConversationPartner(); if (partner) startConversation(partner); else sayRecord('먼저 다른 사람 곁으로 다가가자.'); });
$('#release').addEventListener('click', () => { const result = releaseHost(state, currentMap()); if (result.ok) { setState(result.state); say('몸을 놓아주다', '그 사람은 자기 자리에서 계속 살아간다. 네가 본 것과 그 사람이 아는 것은 섞이지 않는다.', []); } });
$('#save').addEventListener('click', () => { localStorage.setItem('v33-rpg-save', saveGame(state)); $('#load').disabled = false; sayRecord('기록을 저장했다.'); });
$('#load').addEventListener('click', () => {
  const saved = localStorage.getItem('v33-rpg-save');
  if (!saved) return;
  try {
    $('#learning-screen').hidden = true; document.body.classList.remove('learning-active');
    hud.hide(); setState(loadGame(saved, { maps, hostCards, quests: questList, learningExam })); restoreJournal();
    if (state.endingId) renderEnding(campaign.endings.find(item => item.id === state.endingId));
    else if (['learning', 'public-prep', 'exam-choice', 'exam', 'result'].includes(state.learning.phase)) showLearningHub();
    else if (state.learning.phase === 'complete') showEndingChoices();
    sayRecord('저장한 현장으로 돌아왔다.');
  }
  catch { sayRecord('저장 기록을 읽지 못했다. 새 기록으로 시작해 주세요.'); }
});
$('#ending-restart').addEventListener('click', () => { localStorage.removeItem('v33-rpg-save'); location.reload(); });
document.querySelectorAll('[data-v47-story]').forEach(button => {
  button.addEventListener('click', () => selectV47Story(button.dataset.v47Story));
});
$('#mission-pin').addEventListener('click', toggleDestinationPin);
$('#journal-pin').addEventListener('click', toggleDestinationPin);
$('#mission-queue-discussion').addEventListener('click', queueActiveMissionDiscussion);
$('#journal-queue-discussion').addEventListener('click', queueActiveMissionDiscussion);
$('#journal-open').addEventListener('click', openJournal);
$('#journal-close').addEventListener('click', closeJournal);
$('#quest-journal').addEventListener('click', event => { if (event.target === $('#quest-journal')) closeJournal(); });
document.querySelectorAll('[data-journal-tab]').forEach(button => button.addEventListener('click', () => setJournalTab(button.dataset.journalTab)));
$('#tutorial-skip').addEventListener('click', () => { tutorialStage = 'done'; localStorage.setItem(tutorialStorageKey, tutorialStage); updateTutorial(); sayRecord('도움말을 건너뛰었습니다. 수첩은 언제든 J로 열 수 있습니다.'); });
$('#tutorial-replay').addEventListener('click', () => { tutorialStage = '0'; localStorage.setItem(tutorialStorageKey, tutorialStage); updateTutorial(); sayRecord('도움말을 처음부터 다시 시작합니다.'); });
function restoreJournal() {
  if(river.active())return;
  const latest = state.ledger.at(-1);
  if (latest?.questId && latest.actionId) {
    const quest = questsById.get(latest.questId), action = quest?.actions.find(item => item.id === latest.actionId);
    if (action) { say('교정쇄에 남긴 결정', action.resultKo, state.quests[latest.questId]?.status === 'resolved' ? continuationFor(quest) : []); return; }
  }
  if (latest?.evidenceId) {
    const clue = sceneObservations.entries[latest.evidenceId];
    if (clue) {
      const hostLine = latest.hostId ? clue.hostLines[latest.hostId] : null;
      say(clue.titleKo, observationText(clue, latest.hostId), []);
      sayRecord('관찰 기록을 불러왔다.');
      return;
    }
  }
  if (latest?.sourceId) showSourceSummary(sourceRecords.get(latest.sourceId) ?? source);
}
restoreJournal();
updateHud();
requestRender();
if (state.endingId) renderEnding(campaign.endings.find(item => item.id === state.endingId));
else if (['learning', 'public-prep', 'exam-choice', 'exam', 'result'].includes(state.learning.phase)) showLearningHub();
else if (state.learning.phase === 'complete') showEndingChoices();
$('#settings-open').addEventListener('click', () => { renderApiDiagnostics(); $('#api-settings').showModal(); checkApiHealth(); });
$('#api-settings-close').addEventListener('click', () => $('#api-settings').close());
$('#api-health-refresh').addEventListener('click', checkApiHealth);
$('#api-generation-probe').addEventListener('click', probeApiGeneration);
$('#api-settings').addEventListener('click', event => { if (event.target === $('#api-settings')) $('#api-settings').close(); });
$('#api-diagnostics-clear').addEventListener('click', () => { clearApiDiagnostics(localStorage); renderApiDiagnostics(); });
$('#api-diagnostics-copy').addEventListener('click', async () => {
  const report = JSON.stringify(readApiDiagnostics(localStorage), null, 2);
  try { await navigator.clipboard.writeText(report); sayRecord('민감한 대화 내용 없이 API 오류 기록을 복사했습니다.'); }
  catch { sayRecord('클립보드 접근을 허용하지 않았습니다.'); }
});
$('#source-drawer-open').addEventListener('click', openSourceDrawer);
$('#route-continue').addEventListener('click', () => {
  if (activeDialogueHost) return;
  const squareWait = fixedEventWaitForWitness(state, dostoevskyExecutionQuest) ?? europeNewsWaitForReaders(state);
  if (squareWait) {
    const next = advanceWorldTime(state, squareWait.minutes, maps);
    setState(next);
    localStorage.setItem('v33-rpg-save', saveGame(state));
    $('#load').disabled = false;
    const eventId = squareWait.eventId ?? 'E41';
    const event = state.world.livingEventStates[eventId];
    const ready = eventId === 'E42' ? event?.stage === 'READING_READY' && event.status === 'ACTIVE'
      : event?.status === 'RESOLVED';
    if (eventId === 'E42') {
      const nearbySource = currentNearby().find(object => mapObjectProperties(object).sourceId === 'OBJ-NICHOLAS-MANIFESTO-1848');
      if (ready && nearbySource) { inspect(nearbySource); return; }
      say('인쇄소', ready
        ? '사람들이 모였다. 선언문을 읽고, 곁의 탁자에서 기록을 남기세요.'
        : '사람들이 인쇄소로 오고 있다. 잠시 더 기다릴 수 있습니다.', []);
      return;
    }
    const nearbyScene = currentNearby().find(object => mapObjectProperties(object).questId === dostoevskyExecutionQuest.id);
    if (ready && nearbyScene) { inspect(nearbyScene); return; }
    say('세묘노프스키 열병장', ready
      ? '감형 소식이 광장에 전해졌다. 수첩에서 다음 할 일을 확인하세요.'
      : '선고가 곧 시작됩니다. 광장에서 E를 눌러 살펴보세요.', []);
    return;
  }
  const focusedStoryQuest = globalThis.V47MainStories?.getV47MissionQuest(state, questList);
  if (focusedStoryQuest && focusedStoryQuest.date > state.world.date
    && state.quests[focusedStoryQuest.id]?.status !== 'resolved') {
    const guide = resolveQuestGuidance({ state, quests: [focusedStoryQuest], maps, hostCards: cards });
    if (guide.taskType === 'WAIT') {
      continuationFor(focusedStoryQuest)[0].run();
      return;
    }
  }
  const quest = continuationQuest(state, campaign, questList);
  if (quest) continuationFor(quest)[0].run();
});
$('#roster-open').disabled = false;
document.documentElement.dataset.gameReady = 'true';
