# Quality iteration — 2026-11-29

Goal remains active: improve content, scenario implementation, dialogue, assets/design and quest usability; obtain independent playtest feedback, revise and reassess against the same rubric, then push the final version to master.

No initial or final score has yet been established. Do not assign a desired score on the reviewer's behalf.

Independent reviewer: Plato, agent 01a225dd-47c8-7710-a84a-055567dbd93e. Baseline requested against c7f7a3a. Rubric: progression clarity 25, content/choices 25, dialogue/historical immersion 20, UI 20, stability 10. Report requested at artifacts/v47/QUALITY_ITERATION/BASELINE_REVIEW.md. Review must include real browser play, concrete reproduction and later reassessment.

First implementation while the review runs:
- Preserve the required next role separately from the currently embodied role in quest guidance, including travel/release and alternate-source cases.
- Use that identity when prioritizing/highlighting the roster.
- Add a named role-selection shortcut to the mission tracker.
- Regression: different-map required role must be the roster target. Story entry and mission formatting tests: 30/30 pass. Static build and UI lint pass.
- Added a six-turn fictional printshop exchange before the first typesetting task: Stepan asks about the pen name and taking a page home; Sofiya brings the bookstore's request; Ekaterina raises paper shortages and overtime. A one-time introduction flag prevents repetition. Existing saves with printwork progress bypass the new introduction. This was connected to the actual inspect path, not merely stored as unused dialogue data.
- Dialogue/story-entry tests: 30/30 pass. V47 physical quest wiring, date gates, autonomous simulation and save/load script passed. Static syntax/JSON integrity passed after the inspect-path change. New introductory scene still needs actual browser verification in the next iteration.

Pending: baseline findings, content/scenario/dialogue/asset changes informed by play, actual browser validation of shortcut, subsequent independent reassessment, full completion audit and final master push. The first usability patch alone does not satisfy the goal.

Baseline interim report received: reviewer actually clicked through February, all March printwork, April refund and May source/reading scene; July continuation visible. No score yet, no observed hard blocker. Full report: artifacts/v47/QUALITY_ITERATION/BASELINE_REVIEW.md. Reviewer requested to continue from July to the aftermath.

Implemented from that review:
- April Anna refund genuinely had unrelated Darya receipt/trust/move effects in the authored action. Corrected receipt, trust and rumor to Anna; removed Darya move. New regression asserts the refund does not contain Darya effects.
- Typesetter rack now groups glyphs in Russian alphabetical order instead of reproducing the model answer left-to-right. Save IDs unchanged.
- Twelve fictional NPC reactions to printing choices now appear in result UI instead of only a generic next-stage notice.
- Parent actual CUA clicks on port 4182 verified named role shortcut, correct first roster highlight, possession, walking to workstation, new introduction and continuation to typesetter. Initial long introduction caused excessive scroll; split into two-turn pages (needs recheck).
- Feedback regression tests: 31/31 pass, static integrity passes. New result reactions/refund and revised introduction/rack need browser recheck. No completion or final score claimed.
- Added visible paper/ink/waste stock to the workshop, using real resolver inventory. Added metal sort faces and recessed wooden rack styling with CSS.
- Actual CUA clicks on port 4182 reverified role switch shortcut, all three two-turn introduction pages, continuation into the alphabetically sorted rack, and displayed stock (4 dry, 4 damp, 8 ink, 0 wasted). At 1280x720 the rack board required excessive journal scrolling (564px content / 250px viewport). Added desktop split layout (model/stock left, rack right) and hid redundant workshop heading. This last layout refinement needs visual recheck. Latest static build and lint pass.
- Rechecked desktop split layout via actual CUA: content height reduced from 564 to 338px in a 250px journal. Composed all 21 glyphs by clicking the new alphabetic rack; proof and next choice worked. Selected rechecking proof; Ekaterina's response appeared. Next material stage showed dry paper 4->3 and ink 8->7. Further shortened hints/composition and hid redundant workshop footer controls to improve first-screen fit; recheck this final compacting on desktop/mobile.
- Existing browser replay scripts updated to click through the real introduction pages before expecting the typesetter. They do not skip state or mark the introduction complete by injection. Full npm run check in progress (session 80800).
- Reviewer's subsequent real play reached July wage decision, September source/review objection, November ban/copy and lodging settlement, then November 6 parcel-chase entry. Details appended in baseline report. Unfinished old discussion boards were expanding across these scenes. Changed the board to collapse on scene change and only auto-open for actively tracked inquiry or conversation; notebook records retained. Related entry/discussion command passed (27 tests).
- Main-story entry now enables destination highlighting. Removed unconditional unpin on each possession/quest change, so a player can follow the next destination without repeatedly toggling it. Manual pin-off remains respected. Static integrity and lint pass; this latest UI behavior needs actual browser verification.
- Renderer reduces non-target interaction outlines while an objective is pinned, retaining their visibility. Actual CUA on 4182 verified bright objective diamond vs muted other objects, then switching Ekaterina->Stepan kept the objective pinned. World-presentation tests 8/8 pass.
- Found outdated courier-template legal mobility/literacy and generic responsibility-question introductions in Stepan's card. Corrected to apprentice access/reading limits, concrete wages/family objective, fear of replacement, and three fictional speech examples. Register and voice audits pass. The UI introduction and AI context should now use the same workshop character; needs runtime recheck.
- Full npm run check session 80800 finished exit 0. Some later UI/card refinements were made while it ran; targeted world-presentation and voice/register checks passed afterward. Do not treat that run as a final immutable-release audit. Latest build:v33 also exited 0.
- Baseline reviewer finished MAIN01 through the driver kitchen-door aftermath: 75/100 (clarity17, content18, dialogue17, UI14, stability9). New independent reassessment of the working tree requested; do not add assumed improvement points to 75.
- Fixed unconnected work time: printwork resolver workMinutes deltas now advance the actual world clock/NPC simulation on both composition retry and work choice paths. Zero-cost tile selection does not advance time. Needs actual UI verification of timing.
- Fixed replaying pre-chase dialogue after return. A08 now presents distinct recovered-parcel or empty-handed return scenes for COMPLETE/MISSED, keeping the departure scene for other statuses. Pursuit/printwork/entry tests 36/36 pass; static integrity and lint pass. Reassessment should verify the actual return presentation.
