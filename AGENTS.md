# Hearthvale AI Agent Rules

These instructions apply to every AI assistant, coding agent, contributor, and automated tool working in this repository. Read this file before making any change. The game owner expects these rules to be followed on every update.

## 1. Mandatory workflow before editing

1. Inspect the current repository state first. Read the relevant files from the current `main` branch before changing anything.
2. Inspect `index.html` and the script loading order whenever adding, removing, or integrating a game system.
3. Search the entire repository for an existing feature, function, UI panel, data set, event, storage key, or mechanic before creating another one.
4. Trace how the existing feature works, where it is mounted, what APIs it calls, and what data it saves. Do not rely only on filenames or old chat summaries.
5. Make the smallest safe change that fully delivers the request. Reuse and extend existing systems where possible.
6. If a requested feature already exists, improve or repair that implementation instead of making a duplicate.
7. Do not ask the owner to repeat information already present in this file or repository. Ask only when a genuinely essential decision cannot be safely inferred.
8. After editing, inspect the final diff and verify that unrelated files and features were not changed.

Never edit first and inspect later.

## 2. No duplicate features

- Do not add a second version of an existing building, resource, crafting system, journal, archive, seasonal system, trade system, administration system, progression system, or UI panel unless the owner explicitly requests a separate version.
- Search existing IDs, selectors, functions, global APIs, localStorage keys, data catalogs, and script tags before adding new ones.
- Prefer adding content to an existing engine or catalog over creating another overlapping engine.
- Keep one authoritative source of truth for each game mechanic and resource.
- Do not create duplicate buttons, tabs, navigation items, timers, event listeners, save loops, or progression counters.
- If two systems overlap, consolidate carefully without breaking saves or existing behavior.
- Keep a short explanation in the commit summary of which existing systems were reused.

## 3. Protect the existing game

- Hearthvale is an offline-friendly settlement and kingdom building game. Preserve its identity and existing gameplay.
- Do not turn it into a different genre or add multiplayer, accounts, servers, online dependencies, or mandatory sign-in unless the owner explicitly asks.
- Preserve all existing working features, content, progression, and player choices during updates.
- Never reset, overwrite, migrate destructively, or silently discard player saves.
- Do not change balance, resource prices, production rates, timers, difficulty, or progression rules unless the request calls for it.
- Do not remove a feature just because a new implementation seems easier.
- Keep old saves compatible. If a save migration is necessary, make it versioned, validated, backward-compatible, and non-destructive.
- Reset controls must remain deliberate and clearly labeled. Never trigger a reset as part of an update.

## 4. Current project map

This is a reference map, not permission to assume every feature is bug-free. Re-open files and verify current behavior before editing.

- `index.html`: Main game shell, core settlement state, base UI, local save handling, resource APIs, and script loading.
- `expansion.js`: Expansion content and systems.
- `living-world.js`: Living-world content and interactions.
- `village-life.js`: Village and settler-life systems.
- `mobile-ui.js`: Mobile navigation and layout helpers.
- `auto-player.js`: Optional automatic play helpers.
- `year-progression.js`: Long-term year and seasonal progression.
- `chronicle-library.js`: Chronicle, story, chapter, and choice-history content.
- `royal-administration.js`: Provinces, decrees, great works, artifacts, and commissions.
- `caravan-trade.js`: Caravan and trade content.
- `naturalist-atlas.js`: Naturalist records, habitats, restoration, and field journal.
- `crafting-patterns-a.js` through `crafting-patterns-d.js`: Crafting pattern data.
- `crafting-guild-engine.js`: Crafting Guild interface and mechanics.
- `civic-records-a.js` through `civic-records-d.js`: Civic/community record data.
- `civic-almanac-engine.js`: Civic Almanac, Learning Hall, and Community Archive interface and mechanics.

The main game exposes `window.HearthvaleGame`, including `getState()`, `spend(cost)`, `earn(reward)`, `transact(costs, rewards)`, and `save()`. Verify the current implementation before depending on any method.

Known integration chain in the current project has included Naturalist Atlas, Crafting Guild, and Civic Almanac. Inspect their actual mount selectors and insertion order before changing integration. Do not assume a host element exists merely because another script is loaded.

## 5. Game design and update preferences

- Build meaningful gameplay, not just giant menus, decorative counters, empty buttons, or lists that do nothing.
- The owner prefers substantial updates that improve the whole game, not updates that focus on one small area while ignoring everything else.
- When the owner says "massive update", treat it as a request for a meaningful, broad game update. Inspect first, then spend effort on useful systems, content, interactions, polish, and reliability.
- If the owner gives a code-size target, treat it as a scope/effort request, not a reason to add filler, repeated text, useless comments, fake data, or bloated code. Never claim an exact size unless measured from the committed files.
- New features should have a real gameplay loop: clear purpose, player action, valid costs/rewards, feedback, progression, and persistence where appropriate.
- Make difficulty and economy coherent. Avoid free infinite rewards, exploits, runaway passive production, or systems that make the rest of the game irrelevant.
- Random events and generated content should be varied, sensible, and connected to the world.
- Keep the world feeling alive through useful choices, consequences, long-term goals, and believable settlement activity.
- Keep content readable and organized. Large catalogs should have working pagination, category filtering, and search across the full data set, not only the first rendered batch.
- Avoid making pets, helpers, automation, or passive systems so powerful that they remove the need to play.
- Do not add a huge "cheat menu" or an excessive collection of unrelated toggles.

## 6. Mobile-first and performance requirements

- The game must remain comfortable to play on Android phones and small screens.
- Keep buttons large enough to tap, text readable, layouts responsive, and navigation usable without a mouse.
- Avoid horizontal page overflow, stretched cards, tiny controls, overlapping panels, and interfaces that require desktop-sized screens.
- Preserve the existing visual identity unless the owner asks for a redesign.
- Be careful with large JavaScript data files. Avoid loading unnecessary data, duplicating catalogs in memory, or doing expensive work on every render.
- Use lazy rendering, pagination, efficient search, and event delegation for large collections where suitable.
- Avoid excessive intervals, timers, observers, repeated DOM rebuilds, and memory leaks.
- Respect `prefers-reduced-motion` and avoid animation-heavy effects that hurt low-end devices.
- Keep the game playable when offline. Do not add remote fonts, CDNs, APIs, images, analytics, or other network dependencies without explicit approval.

## 7. Code quality and integration rules

- Follow the repository's existing JavaScript style and architecture unless there is a clear reason to improve it.
- Use clear names, small functions, defensive checks, and comments for non-obvious behavior.
- Avoid unsafe global variables. If a global API is needed, use a clearly named namespace and check whether it already exists.
- Avoid `eval`, dynamic code execution, and unsafe HTML injection. Escape or safely construct user-controlled text before rendering it.
- Validate all costs, rewards, IDs, save values, and external inputs. Reject invalid or negative resource values.
- Resource transactions must be atomic: either the full cost is paid and reward applied, or nothing changes.
- Prevent double rewards from repeated clicks, duplicate event listeners, and repeated initialization.
- Use unique, namespaced localStorage keys. Handle unavailable, malformed, or full browser storage gracefully.
- Never store secrets, access tokens, passwords, or private credentials in the repository.
- Do not add dependencies or build tooling without checking whether the project needs them and whether offline use is affected.
- Preserve script dependency order. A script must not run before the API, data, or DOM host it depends on is ready.
- Avoid breaking the single-page/offline-friendly structure without explicit approval.

## 8. Testing required before calling an update complete

Run the checks that are practical for the change and report exactly what passed or was not tested.

At minimum, where applicable:

1. Check JavaScript syntax for every changed JavaScript file.
2. Check HTML structure and script paths after changing `index.html`.
3. Verify that every new script is loaded exactly once and in the correct order.
4. Verify that every mount selector exists and that each module initializes once.
5. Verify feature actions, resource costs/rewards, save/load behavior, and error states.
6. Verify that search and filters cover the full data set.
7. Check for duplicate IDs, duplicate buttons, duplicate localStorage keys, and duplicate mechanics.
8. Test mobile layout and narrow screen behavior when browser testing is available.
9. Test offline behavior when network dependencies or loading behavior change.
10. Check the final diff for accidental deletions, unrelated edits, or save-breaking changes.

Syntax validation alone is not gameplay testing. Do not claim a feature works in-browser unless it was actually exercised. Clearly separate "syntax checked", "automated test passed", and "manually tested".

## 9. GitHub and deployment rules

- Work in the existing repository and current default branch unless the owner requests otherwise.
- Fetch the latest file and its current SHA before updating an existing file.
- Do not overwrite a file using an old SHA or stale content.
- Keep commits focused and use clear commit messages.
- Do not delete or rename files unless the request requires it and all references have been checked.
- Do not deploy until the repository changes are committed.
- After a deployment request, verify the production deployment reached READY and corresponds to the intended commit before sharing the link.
- Never claim a commit, push, test, or deployment succeeded unless the tool result confirms it.
- If deployment fails, report the failure and relevant details instead of sharing an outdated link as the new build.

## 10. Communication with the owner

- Be direct and concise.
- The owner prefers implementation over long planning discussions and does not want repeated unnecessary questions.
- Explain what changed, which existing files/systems were reused, what checks were performed, and what remains untested.
- Mention any important limitation or risk honestly.
- Do not promise a specific amount of code, feature count, or performance improvement unless it was measured.
- Do not say "everything works" when only syntax or static checks were run.

## 11. Priority order when instructions conflict

Follow this order:

1. Preserve player data and prevent destructive changes.
2. Follow the owner's latest explicit request.
3. Preserve existing working gameplay and avoid duplicate features.
4. Maintain offline support, mobile usability, and performance.
5. Follow the repository's established architecture and coding conventions.
6. Prefer the smallest reliable implementation over unnecessary complexity.
