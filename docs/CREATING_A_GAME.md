# Creating a Game for The Star Games

Every game is a trusted Godot module inside `Games`. The launcher discovers direct child folders and their declared mode subfolders at startup and whenever the host selects **Scan for Games**. Modules present in the local project are compiled into each release; scanning does not install files onto an already-built app.

The public repository includes `Games/_Template` and shared framework code, but no playable games. Other module folders, game-specific source media/menu icons, and module-dependent test suites stay local under the [publishing policy](GITHUB_SYNC.md#public-repository-scope). References to existing games and their tests throughout this guide describe the local development installation. Use the template's hidden host/controller examples for the reusable patterns available in a fresh clone.

## 1. Create the folder

Copy `Games/_Template` to `Games/<game-id>`. Use a stable ID made only from lowercase ASCII letters, digits, and hyphens. Do not begin the folder name with `_`; underscore-prefixed folders are intentionally ignored.

Keep the standard layout:

```text
Games/<game-id>/
  game.json
  thumbnail.svg
  host/
    main.tscn
    main.gd
  controller/
    index.html
    controller.js
    style.css
  theme-slots.json
  themes/default/theme.json
```

Additional assets and scripts may live anywhere inside the game folder. Shared launcher code must not be changed unless the game contract itself is being deliberately revised.

## 2. Complete `game.json`

```json
{
  "schema_version": 1,
  "id": "cosmic-quiz",
  "title": "Cosmic Quiz",
  "description": "Answer strange questions from across the galaxy.",
  "version": "0.1.0",
  "thumbnail": "thumbnail.svg",
  "background": "art/background",
  "host_scene": "host/main.tscn",
  "controller_entry": "controller/index.html",
  "min_players": 1,
  "max_players": 8,
  "modes": ["singleplayer", "multiplayer"]
}
```

Required rules:

- `schema_version` is currently `1`.
- `id` must match the ID used by the controller JavaScript and remain stable after release.
- All paths are forward-slash, relative paths contained inside the game folder. Absolute paths, `..`, and backslashes are rejected.
- Player counts must satisfy `1 <= min_players <= max_players <= 16`.
- `modes` contains one or both of `singleplayer` and `multiplayer`.
- Every referenced file must exist, including the thumbnail, host scene, and controller entry page.
- `background` is an extensionless, safe relative filename stem. New games use it
  for interchangeable image/video scenery; older manifests without it still load.
  For example, `art/background` accepts `art/background.png` or
  `art/background.mp4`. A missing background uses the shared fallback color.
- Optional `private_paths` lists up to 32 safe module-relative files or folders
  that must never be served to browsers, for example `"private_paths": ["host"]`.
  The template protects its complete `host/` folder. Keep unrevealed answer banks,
  rule secrets and other host-only JSON there; the host can still read those files
  normally. Matching includes complete directory descendants, normalized dot
  segments, case variants and controller-relative asset aliases. Protected paths must not hide the controller
  entry, thumbnail or background. Existing manifests without this field retain
  their previous asset routing. This controls LAN delivery, not access to files on
  the host machine or inside its exported package. Do not send secret contents in
  public snapshots even when their source files are protected.
- Optional `background_variants` maps stable names to safe extensionless stems,
  for example `{"day": "art/day-background"}`. It requires `background` and uses
  the same resolver, offline raw assets and video-format rules.

Invalid modules are skipped. The host lobby lists each rejected folder and the exact validation error.

### Optional game collections

A collection keeps its separately packaged modes in direct subfolders matching
the game's menu organization. Declare each mode's stable ID, visible title and
folder in the parent's `game.json`:

```json
"game_choices": [
  {"id": "my-game-classic", "title": "Classic", "folder": "classic"},
  {"id": "my-game-variant", "title": "Variant", "folder": "variant"}
]
```

Each child contains its own ordinary `game.json`, `host/`, and `controller/`.
Its manifest ID must match the declaration; folder names may differ from IDs.
Collection controls display the parent's declared mode title for both installed
and unavailable modes.
Folders must be distinct safe direct subfolders, without slashes, traversal or
an underscore prefix. Only declared folders are discovered below a parent;
artwork, archives, themes and arbitrary nested manifests are never scanned as
games. Put code/media shared by several modes in the parent (for example,
`shared/`), so deleting any one mode cannot break the others. Declare the
parent's stable ID in a child's trusted skin `asset_sources` for borrowed media.

Removing or invalidating a child disables only that declared choice after a
restart or **Scan for Games**. `GameCatalog.choices_for(parent)` retains its ID
and title with `available: false`; it is absent from `GameCatalog.games` and has
no LAN route. The shared Settings dropdown and chooser buttons retain disabled
choices. A parent with no eligible installed modes stays listed under Show All
and cannot launch. Restoring the folder and scanning re-enables it. A missing
remembered mode falls back to the first installed eligible mode without changing
the saved preference. Keep declarations when removing optional modes.

Legacy `game_choices: ["child-one", "child-two"]` remains supported for existing
flat installations. Choices must be distinct safe game IDs and must not
reference the collection itself. Collections inside collections are rejected;
nesting standalone modes in a collection's folder is supported.
`GameCatalog.menu_games()` hides those child tiles in the menu while retaining
every child in `GameCatalog.games` for LAN routes, validation and stable settings.
Both list and icon views use that same presented catalog.

The launcher provides declared child metadata, availability and eligibility through
`GameSessionContext.game_choices`. A host chooser emits the additive
`BaseGame.game_selected(game_id)` signal; only a declared, eligible child can
launch. Never rewrite a child's ID, manifest, sockets, saved settings or profile
records to create a collection. Each actual game keeps its own session game ID.
The launcher retains the admitted party across child/chooser navigation and
routes phones directly through the SDK's authoritative screen messages. An
offline member must reconnect before another variant is selected. A chooser's
ordinary return signal leaves for game selection; a child's return opens its
parent chooser. `Games/monopoly` is the reference implementation.

Resolve physical module paths with `GameCatalog.module_folder(game_id)` (pass a
custom games root for fixtures). Never build a resource path from a stable ID.
Use `GameCatalog.controller_asset_url(resource_path)` for a native resource's
stable-ID browser URL, or `controller_resources(value)` for nested public
illustration descriptors. Controller URLs remain `/game/<id>/` regardless of
folder nesting. Parent URLs cannot access child folders or bypass child
`private_paths`. Skin definitions, immutable pack media, editor discovery,
backgrounds and private session-media roots follow the actual module folder.

`GameChoiceCard` is a shared native illustrated button with an optional texture
or semantic card-face preview, a caption and accent, keyboard focus, and a finite
entrance independent of container positions. Pointer/focus highlights breathe;
`reduced_motion` freezes the highlight. The template includes a hidden example.
Do not add hover descriptions or tooltips.

A collection can opt into `"settings_variants": true` alongside `game_choices`
to present its modes inside host Settings instead of a separate chooser. The
launcher opens the parent's accepted `gamemode` preference directly, falling
back to the first eligible mode without overwriting an unavailable saved choice.
Back returns directly to Games. Existing collections retain their chooser flow.
Each mode keeps its stable ID, settings, standings, pinned skin and SDK route;
switching shuts down the old mode and initializes the new one, including scenery,
rules and controller navigation, without interrupting game music.

Create an ordinary `screen.add_choice_control(settings, "GAME MODE", [])`, then
call `configure_game_mode_choice(choice, settings_button)` after initializing
module state and before `start_game`. The optional second argument is the shared
Settings toggle. On a settings-variant transition, the launcher sets the transient
`context.open_game_settings` flag; the helper opens the destination Settings before
play can begin. Initial entry from Games keeps Settings closed. Modules must apply
their normal pause policy when the toggle opens.
The shared BaseGame helper supplies validated `context.game_choices`, selects the
active mode, hides the row outside this flow and emits the existing `game_selected`
signal. The launcher validates the party and requires every admitted phone to be
connected before saving or switching. Disable the control while any admitted
phone is offline. The template includes a hidden settings example.

`screen.add_corner_details` accepts an optional final `close_only` boolean,
defaulting to false. With modal Settings and this option enabled, only the visible
Close action dismisses the form: backdrop clicks and Escape do not close it, and
the shared Back control is disabled until Close restores it. Checkers uses this
option across its modes. Existing disclosures retain their dismissal behavior.

`context.collection_state` is an optional transient dictionary shared between
these modes until exit. Modules may retain completed summaries there, restoring
wins by identity while starting a fresh board. It is never persisted or sent to
controllers by the framework; preferences still use the normal settings API.

## 3. Implement the host scene

The root of `host/main.tscn` must extend `BaseGame`. Override only the lifecycle callbacks your game needs:

```gdscript
extends BaseGame

func initialize_session(context: GameSessionContext) -> void:
    super.initialize_session(context)
    # context.game_id, context.players, context.solo_profile, context.is_party_game

func start_game() -> void:
    pass

func shutdown_game() -> void:
    pass

func player_joined(player: Dictionary) -> void:
    pass

func player_disconnected(player_id: String) -> void:
    pass

func player_reconnected(player: Dictionary) -> void:
    pass

func handle_controller_message(player_id: String, message: Dictionary) -> void:
    pass
```

Use `award_points(profile_id, amount)` to change lifetime points. The launcher records the award under the current game ID. Use `return_to_lobby()` when the game ends or the host chooses to leave.

Call `report_result(profile_id, won)` once per player per completed game (`true` for a win, `false` for a loss). Omit draws and abandoned games. Results persist as overall wins and losses on lobby cards; points do not imply results. W/L is wins divided by losses, with infinity for wins without losses and a dash for no results.

Do not read or write the launcher profile JSON, create a second profile database, mutate the lobby roster, stop the LAN server, or navigate directly to launcher scenes.

### Autoplay testing

Keep the template's `host/debug.gd` and adapt its `GameDebugAdapter` to your real
rules. It supplies supported test-player counts, preparation, a public progress
token, legal decisions and a completion predicate. The shared runner owns fake
identities, pacing, pause/step/restart/stop and stuck-run detection. Open
**Host Settings > Debug** to run autoplay without phones. See
[Autoplay Debug](DEBUG_AUTOPLAY.md) for the complete contract and checks.

`GameSessionContext.debug_mode` marks these isolated sessions. `BaseGame` uses
in-memory preferences and suppresses saved points/results; the launcher keeps fake
players and snapshots separate from the LAN roster and real controllers. Replace
any module-owned session/editor stores during adapter preparation too. Use each
actor's own permitted view and the ordinary validated input/host handlers; never
force scores/winners or reveal secrets to another bot. All new games should ship
an adapter and verify completion at their supported player counts. The template's
finite sample must be replaced when implementing the real rules.

## 4. Implement the browser controller

The shared HTTP server frames join/game documents in a scalable phone viewport:
390 by 844 logical CSS pixels, always in portrait (9:19.5 width to height). The
output resolution is unrestricted; wide and maximized windows keep the tall
phone layout centered with side gutters. Rotating the outer window never switches
controllers to a landscape or host layout. Native hosts retain the project's 16:9 canvas. This
applies equally to LAN and forwarded internet URLs. Keep using ordinary SDK
navigation, same-origin identity storage, and shared fitters inside the document;
modules must not add another frame or their own aspect-ratio enforcement.

The shared join/lobby page fits its heading, avatar, all sixteen color choices,
and the roster inside this viewport without page scrolling. Larger parties use
a denser roster with wrapped names; color choices retain 44-pixel touch targets.
Keep spacing changes scoped to the lobby rather than clipping overflow in game
readers or required decisions.

Include `/controller-sdk.js` before the game script. The SDK owns connection, saved identity, heartbeat-compatible reconnection, and return-to-lobby routing.

```js
const controller = new StarGamesController("cosmic-quiz", {
  connected: player => console.log(player),
  disconnected: () => console.log("reconnecting"),
  message: payload => render(payload),
  error: error => showError(error.message)
});

controller.connect();
controller.send({ action: "answer", choice: 2 });
```

Messages sent by the page arrive at `handle_controller_message`. Keep payloads JSON-compatible, small, and scoped to player input. Never trust controller-supplied scores or profile IDs; the host game decides results and awards.

All controller URLs are served over the trusted local network. Do not load remote scripts, fonts, analytics, advertisements, or APIs—the game must work fully offline.

## 5. Validation and acceptance checklist

Run the project and select **Scan for Games**, then confirm:

- The game appears once with the correct image, description, modes, and player limits.
- Launch is disabled until an allowed player arrangement is ready.
- Solo and party sessions receive the correct profiles.
- All controller views work in portrait and landscape.
- Refreshing a controller reconnects the same player.
- Disconnecting a player does not crash or deadlock a round.
- Invalid or unexpected controller payloads are ignored safely.
- Points are awarded only by host-authoritative results.
- Ending and aborting both return cleanly to the existing lobby.
- The game functions without internet access.
- Godot headless tests and a Windows/macOS/Android smoke test pass.

Common scan diagnostics are self-explanatory: missing fields/files, unsafe paths, invalid IDs, duplicate IDs, unsupported schemas or modes, and player limits outside 1–16. Fix the reported `Games/<folder>/game.json` or referenced file and scan again.


### Player colors

Each player in `GameSessionContext.players` has a `color` HTML hex string. Use
`session.player_color(player_id)`
for that player's avatar, UI accents and game pieces. Solo profiles also carry
`color`. The browser SDK sets `--accent` and `--player-color` on connection and
passes `color` to the `connected(player)` callback. Colors are selected in the
lobby and locked for the game session. Returning from a game opens the game menu;
the host must choose Back to Lobby to admit new players.

### Solo sessions and avatar poses

Solo sessions receive a local host identity in `solo_profile` (using the host display name), an empty `players` array, and `is_party_game == false`. No profile selection is required. The launcher ignores points and results from solo sessions; keep any solo score in game state. Party scoring is unchanged. Public player dictionaries also include `pose` (0?5), chosen by the host on join and changed on successful color changes. Reconnects preserve the pose. Shared avatar assets are `/avatar-0.svg` through `/avatar-5.svg`.

### Shared game screens and state snapshots

Use `GameScreen` (`scripts/game_screen.gd`) for host game chrome. Add it to your
BaseGame root, call `configure(title)`, connect `exit_requested` to
`return_to_lobby`, and place the playfield in `screen.content`. Update
`screen.scores` and `screen.status` for common feedback. It inherits the launcher
theme; keep game rules in a separate module script. The template uses this pattern.
Browser pages use `.game-controller` from `/styles.css`; module CSS contains only
playfield-specific layout. Shared styles start controller content near the top,
respect safe-area insets, and support landscape and reduced motion. Omit
below-board instruction notes; preserve player identity, connection and turn status.
Game content is centered in the overall screen when it fits. Board games call
`screen.center_board(board_frame, replay_button)` after building the playfield:
the board itself is vertically centered, with space reserved for replay even
while the button is hidden. Size cells from `screen.board_height_limit()` minus
the frame/grid spacing and connect `screen.board_space_changed` to the resizing
callback. The shared heading scales on shorter screens. Supplementary panels
may scroll when they do not fit. Shared navigation stays outside the content.
Omit simplified instructions below titles; keep turn/status
feedback and explicit help/options. The legacy second `configure` argument is
accepted but no longer displayed.
Use `screen.available_size()` when sizing a module's board; container minimums
can temporarily exceed the host bounds during wrapping. The shared layout also
reserves space for its vertical scrollbar.
Its balanced, reserved gutter keeps that center fixed when supplementary panels expand.

For a board that should use spare space below an asymmetric heading, call
`screen.fit_board_to_space()` after `center_board`. It fits and centers within
the area between the measured heading and reserved actions, retaining the same
width limits, sidebars and replay reservation. Continue sizing from
`board_height_limit()` and `board_width_limit()`; do not add local offsets.
Existing games keep screen-midpoint centering unless they opt in. Browser
`game-board-fill-space` alongside `game-board-centered` selects the matching
SDK behavior, including measured bottom stats and short-landscape side controls.
The template documents both opt-ins. Classic Chess, Chess960 and Free for All
use this composition; Crazyhouse and Bughouse keep their established layout.

Card tables with a private hand below the public field can opt into centering the
heading and complete table together with
`screen.center_board(table, replay_button, null, 0.5, false, true)`. The sixth
argument, `center_heading`, uses shared heading measurements for both placement
and `board_height_limit()`, keeping balanced top/bottom space and reserving replay
without moving the table when a game ends. The default still centers the board
itself. Use this shared option rather than local vertical offsets; the template
shows both call patterns.

For a persistent table action row containing Settings, Results and the single
replay Button, pass `embedded_replay=true` as the eighth `center_board` argument.
Keep the button in the auxiliary toolbar, use `reserve_auxiliary=true`, and keep
the toolbar's height stable. The shared layer reserves its space without placing
an overlapping replay button above it. `wide_auxiliary=true` still gives the row
viewport width. Other callers retain the existing separate replay slot. Poker
demonstrates the opt-in and the template documents the complete call.
An embedded replay button may instead live inside the fitted board/table itself.
The same flag then removes the separate replay height reservation, since that
action's space is already part of the board. UNO uses this for its solo bottom
toolbar; public hosts and other callers keep their existing footer reservation.
For a persistent bottom panel, the ninth argument `bottom_auxiliary=true` pins
that wide toolbar 16px above the viewport bottom. It requires `wide_auxiliary`;
give the auxiliary a stable responsive minimum height. The shared fitter reserves
its height plus an eight-pixel gap, then interprets `center_ratio` within the
remaining area between header and toolbar (`0.5` centers the board there).
This keeps the dock independent of board size, result text and window resizing.
Use an existing theme surface such as `GameLook.casino_sheet()` inside it. Poker's
solo view demonstrates the dock, and other callers retain their existing layout.

Call `BaseGame.broadcast_state(payload)` to send an authoritative snapshot through
the launcher-owned server. Controllers request `{action: "sync"}` in their SDK
`connected` callback so refresh restores state after identity acknowledgement.
The server routes reconnects to `player_joined`; games may delegate that callback
to `player_reconnected`. Never put reconnect tokens in snapshots. Validate sender,
action, value type, bounds, turn, and a state revision before accepting moves.

Joining closes on entering game selection. Only admitted identities may reconnect.
Single-player fallback is available only with zero connected browser players;
nonempty rosters must satisfy the game's party limits. Tic Tac Toe demonstrates
one browser player versus AI or the local host, and two browser players versus
each other. It pauses
on disconnect, preserves seats, and allows the host to abandon through Back to
Games. Returning to games keeps joining locked; Back to Lobby reopens joining.
Its starters alternate after every board, including draws. Every decisive board
immediately counts as one win. Two-browser-player rounds record results once and
award one point to the winner; AI and local-host rounds do not alter saved standings.

The server resolves sibling assets such as `style.css` and `controller.js` relative
to `controller_entry` when they are requested from `/game/<id>/`. Explicit paths
inside the module remain supported. Use only local assets.

### Private state for hidden-information games

`BaseGame.send_state(player_id, payload)` sends an authoritative per-player
snapshot using `controller_private_state_updated` and the existing launcher LAN
server. The SDK receives it through its normal `message` callback. This additive
hook preserves `broadcast_state` for public games. The template documents both.
Only connected admitted identities receive targeted game messages. Validate the
sender and build the private view on the host; never broadcast all secret hands,
ships, profile IDs or reconnect tokens and ask a controller to hide them.

Battleship keeps rules in `host/rules.gd`. `view_for(seat)` exports the owner's
ships, public shots and sunk wrecks; `view_for(0)` is the shared host view. Its
optional Sonar reveals one tile only to the activating captain; the opposing
ship's identity and remaining cells stay private. Fleets reveal only after the battle
ends. Refresh and reconnect use the same per-player view and revision validation.

### Quoridor example

`Games/quoridor` extends the template's session lifecycle to two or four seats and shared garden
board presentation. `host/rules.gd` validates orthogonal moves, straight/side
jumps over at most one pawn, ten walls per seat with two players or five with four,
overlaps, crossings and BFS reachability for every player's opposite goal edge.
Four-seat order is south, west, north, east (clockwise). Path validation ignores
temporary pawn occupancy, while movement rejects occupied destinations and chain jumps.
One goal is one win; replay rotates starters, restores stocks and retains session
totals/history. Saved points/results apply only when every seat is phone-controlled.

Host-only Total Players (2 or 4), Computer Players, Host Plays and AI Difficulty
use shared staged controls and Apply. Human seats use the host first when enabled,
then phones in lobby order; remaining seats use distinct module-owned AI identities.
Extra phones are spectators and can sync but cannot move or replay; their disconnects
do not pause play. Settings enforce at least one human and enough available identities.
Apply abandons the board without results, clears session totals/history, advances
revision and cancels outstanding motion/AI. It is disabled until edits differ,
and settings freeze while a seated human is disconnected. Replay retains the lineup.

Wall previews are presentation-only: host snapshots expose legal anchors and
orientations. Phones rotate their own starting edge to the bottom, rotating wall
geometry too without rotating authoritative indexes or orientations.
Public hosts offer **Rotate Board**, an animated clockwise quarter-turn with
upright pawns. Reduced motion switches immediately. Phones keep their own view;
canonical wall anchors, moves and session state remain unchanged.
Holding a wall junction for 450 ms rotates its preview without placing it.
A separate tap previews a wall; Rotate and keyboard R remain alternatives.
Dragging, cancellation, page hiding, reconnects and changed turns cancel holds.
Explicit Place submits an integer anchor and `h`/`v` orientation through
the normal SDK, with admitted identity, revision, turn and movement validation.
Disconnects preserve seats and cancel stale worker replies. Reduced motion settles
pieces immediately; other moves lock host/controller input until motion settles.
AI evaluates copied public positions on a bounded two-ply worker, comparing the
nearest opponent's route and the next opponent's best reply. Consecutive computer
turns follow the same movement lock and worker ticket/revision checks.

`game-action-compact` on a shared `game-action-row` uses content-sized buttons,
a small gap and 44px touch targets for board decisions. The template documents
this optional hook. It keeps Move/Wall/Rotate/Place reachable on small phones
without local overrides of shared controls or board fitting. Quoridor also opts
into `game-status-reserved` to retain two status lines across turn/result changes.
Other callers retain existing layouts. Host-only Settings opens beside music in a
centered popup over the shared dim backdrop; the History button is omitted.
Its compact heading reserves a fixed
two-line status height, including during human-to-computer messages; layout
must remain stable on every rendered frame, not just after it settles.
Carved icon controls and ornate laurel/wall counters use the shared garden hooks
below. Unavailable Wall actions and icons are grey; blocked anchors use grey dots.
Raised walls are wider than board grooves. A fixed auxiliary footer reserves
confirmation and replay space so the board stays still across modes and results.
The background stem is `art/courtyard` and generated originals remain in `asset/`.

Checks: `tests/quoridor.gd`, `tests/quoridor_network.gd`,
`node tests/quoridor_controller.mjs`, and rendered `tests/quoridor_visual.gd`
and `tests/quoridor_layout.gd`. The latter uses real mouse input across host
viewport/scaling modes, checking movement frames and content insets.

### CATAN example

The local `Games/catan` combines a public hex board with private resource and
development-card views. It uses the shared admiral presentation, compact table
header with a turn-order strip, centered board, compact inspectable player rows, readers,
dialogs, card movement, signed resource feedback and toolbar relocation. Phones
tap direct road/building slots, review owned/required material quantities, and
confirm with a green check; missing materials are grey. Houses themselves open
city progress previews even between turns. Setup places directly. Turn rolls
use a lightly dimmed phase prompt, with older playable development cards still
reachable before rolling. The host is public in multiplayer and owns a private
hand only in solo play.
The manifest admits one human for computer-filled arrangements, while the rules
always create three to six total seats. Five/six seats use current paired turns.

Rules and geometry stay separate from presentation. Private entropy is separate
from the public board seed, including after JSON checkpoint recovery. Discard
tickets and stable offer IDs let independent recipients respond without rejecting
unchanged decisions after an unrelated response. Public movement uses backs for
private draws, steals and direct trades. Direct proposals are addressed to one
player and visible only to their participants; the public market stays public.
Both directions of an agreed trade animate together; input remains locked through
the last flight. Disconnects and Settings pause
decisions, clocks, AI and effects, with no computer takeover. Protected Default
and named skins replace media and labels without changing rule identities.
Its module-owned artwork map keeps canonical host/controller paths aligned with
stable skin slot IDs when Default media changes format. Generated originals and
earlier 4K masters stay in the local source-media folder, with smaller runtime exports
for phone memory use. A solid ocean fills the screen through the shared
background player using extensionless `art/ocean`. Detailed water surrounds the
island and docks for at least a tile's width, fading through a cached native
mesh or SVG mask into that exact solid color. The map paints behind the UI
across the whole viewport, retaining its initial fit through shared anchors.
Localized waves approach the island, break into foam and recede around rocks.
The native coastline caches beaches/rocks and animates a bounded wave mesh with an explicitly paused shader phase; terrain drawing is cached independently of moving pieces. All layers remain in board coordinates; browser
SVG groups use finite cached geometry and local transform/opacity animations.
Camera navigation carries the beach, foam and rocks together. Pause, reduced
motion and page exit freeze or clear water effects. No full-screen animation
or terrain redraw is needed for the coastline. Detailed
vector buildings retain their identity colors with untinted ivory details,
including for black pieces. Roads keep dark edges and soft shadows. The current
Default pairs detailed terrain with sand bevels, coastal rocks, and a deep teal
ocean. Transparent resource symbols are cropped and centered after resizing;
docks and activity share those symbols. Activity uses the square shared route
glyph and preserves building aspect ratios. History names use each roster's
readable identity color through literal text parts. Harbor badges lie on each
coastal edge's outward perpendicular bisector, making equal links to both
building sites. Solo hosts and wide controllers put a private inventory
panel below Recent Activity. Its Resources heading has a trailing flip icon that
switches to Development, reusing the same five slot bounds and count anchors.
Both quickviews open their complete private UI, including an empty development
hand. A flip icon in those dialogs switches between the two complete views.
Both inventory dialogs share a responsive 540px width limit and fit their
contents, wrapping long production lists inside the same scrollable body.
Compact views keep the same toggle in their action area. Resources open a per-resource summary with held counts,
the board's numbered probability discs/pips, combined cards per roll, explicit
robber blocking and owned port rates, without settlement IDs. Private
quantities are omitted from player-stat inspectors. Compact views keep the same
inventory reachable with their actions. Computer seat colors avoid similar
human and computer colors, including when restoring older saves.
Ports use scalable resource symbols and 2:1/3:1 badges instead of boats. A development deck
and two bonus cards stay separate from the public market and costs/overview
reference. Wide hosts put larger navy player cards in a Players section on the
left and Recent Activity with private direct offers on the right. The Players
header left-aligns Players beside an icon-only star/target (10 by default, staged in Settings). A unique
leader has a gold avatar crown; tied leaders all have silver crowns. Activity
keeps six separated entries and opens the full feed when clicked; resources,
buildings and dice use icons. Supply/Ports is the default in the unified trade
recipient selector, with resource symbols and anchor indicators for owned ports.
Receive excludes Give; the exchange button shows held/required resources, with
the default rate crossed out when a port improves it. Pending private offers
remain in the sidebar. Zero resources dim and production flights share the same
colored inventory cards.
Build previews offer an explicit atomic supply/port exchange using only surplus
resources when it can complete the selected build. Unfunded connected roads
retain invisible inspection targets. The footer omits Market, Roll and Build
buttons. End Turn is labelled with text. VP has a separate top-right star,
with six icon-only counters below: resources, development cards, route, Knights,
settlements and cities. Session wins move into the public inspector header.
An identity-colored outline marks the active player. Gold route/army icon
outlines mark bonus holders; VP cards appear separately as `5 +1`, including in
the enlarged inspector. Narrow hosts and phones use compact rows above the island. Simple star, resource-card,
development-card, route, helmet and trophy icons identify public counters.
Clicking a row opens public counters, building totals, bonuses and only that
player's activity, bolding its latest entry. Names align left with session wins opposite. New games clear
activity while retaining session wins; secrets stay out of public logs. Multiplayer hosts omit Help; solo hosts
and phones open a two-sided build-cost/turn-overview card in the shared reversible
reader. History keeps a visible caption when opened from a utility button.
Hosts and phones drag the map and
scroll/pinch to zoom directly; camera changes never submit game actions.
Host signed feedback uses the live amount's font beside each affected resource or
public counter; VP feedback remains outside the roster card. Phones omit these
floating deltas and keep Players first, with resources and the four
History/Trade/Development/Help actions in a shared bottom dock. End Turn appears
outside the controls panel above resources after rolling. Base-game phones omit quick
instruction/status captions; expansion games place their current instruction above controls and use it to reopen dismissed choices; the optional turn clock shares the End Turn row.
Compact inventory headers use smaller titles/icons and dense card spacing, with
44px touch targets and the same card/count positions on both sides. Solo hosts place End Turn
above their other actions too. Build previews use CANCEL/BUILD; development
purchases use compact cost chips and a deck-count/BUY control beside a reference
button opening a six-slot grid of the five possible types with short rules,
without count/probability footers. BUY includes material costs and remaining/
original stock, switching to Sold Out at zero. Its narrower private hand packs
owned groups from the left in receipt order, followed by blank slots. Positive
badges count copies; grouped inspection prefers a playable copy. Development
faces use shared symbol cards with instructions below artwork. Trade remains visible and disables between turns.
AI offers to humans retain their full response window. All card transfers use
the same intermediate pace. Build hammers/clouds
and temporary thrown dice use public
accepted event IDs, pause with play, and do not replay on reconnect. Solid dice bounce and hold
the host's result for two seconds after landing; reduced motion keeps immediate,
static feedback. Production flights retain each source hex and use host-owned
card-slide audio. Top action captions clear after a player's turn; End Turn is
omitted from activity. The saved, instant Roll potential toggle defaults off and
shows only new legal road endpoints when road materials alone are held;
settlement materials unlock production forecasts across empty island sites.
Layered currents, caustics and shore foam remain cosmetic. Public supply views contain only public inventory.

Its module README documents official rule sources, timers, scoring, autosave and
profile-matched resume. Local checks include `tests/catan_rules.gd`,
`catan_transactions.gd`, `catan_direct_trades.gd`, `catan_session.gd`, `catan_network.gd`,
`catan_persistence.gd`, `catan_settings.gd`, `catan_ai.gd`, rendered `catan_visual.gd` and
`catan_motion.gd`, `catan_presentation.gd`, then `node tests/catan_controller.mjs`. Debug autoplay exercises
one to six temporary human seats through ordinary validated handlers. These
module files and tests remain local under the publishing policy.

### Board setup controls

`screen.center_board(board, replay, setup_controls)` optionally reparents a
deployment toolbar into the shared reserved action slot. Its visible height is
included in `board_height_limit`; existing two-argument callers retain their
layout. Keep the toolbar container responsive. Replay and setup controls should
be visible in their respective phases, with the same centered board foundation.

Browser setup controls go inside `.game-playfield` and use `.game-board-controls`.
The SDK observes their height, reserves room, and sizes the primary `#board`.
Keep `#replay` inside that same playfield. The template documents this pattern.
The shared browser fitter reads the board's CSS `aspect-ratio`. Board controllers
may opt into `game-status-reserved` on their `.game-status` paragraph to reserve
two text lines across turns, previews and results. The template demonstrates it.
This keeps a shorter winning status from shifting the board on small phones;
keep longer rules in the explicit help/options view.
Framed boards may include a taller casing while their input cells remain square. Existing
square boards retain the same sizing. Size Godot framed boards using their
artwork ratio and `board_height_limit`, rather than stretching the cell grid.
Small artwork panels can opt into `GameLook.compact_control(button, enabled)`
and browser `.game-compact-control`. The shared helper preserves the themed
palette while reducing padding and text size; disable the variant when controls
wrap onto touch layouts. The template demonstrates the optional hook.
Native browser selectors use `.game-choice`; icon-free score cards add
`.game-text-score` to `.game-score-card`. These hooks and the wood/scroll variants
remain shared; module styles contain board geometry and game-specific motion.

Battleship uses five ships (5/4/3/3/2) on a 10×10 board, permits touching, rejects
overlap and row wrapping, locks ready fleets, and alternates shots after hits
and misses. One completed battle counts as one win. Replay alternates starters
and preserves session totals. Only two-phone battles update saved standings.
During setup, Ready changes to Unready until the opposing captain is ready.
Unready preserves deployed ships, restores editing and advances the authoritative
revision; stale requests and requests after battle begins cannot unlock a fleet.
Its `animating` snapshot field locks firing until the host's complete 1.25-second
shot effect finishes; controllers additionally wait for their own effect to end.
Duplicate snapshots preserve active effects; initial sync, refresh and reconnect
restore settled markers without replay. Reduced motion uses immediate placement
and impact while preserving an active authoritative lock from another device.
AI accepts only public shots and remaining lengths. All art and audio remain
local. The extensionless background stem is `art/ship-bridge`.
Battleship's module-owned bridge monitors show known damage and public wrecks,
never secret enemy ship positions or damage assignments. They align with the
covered background when visible and wrap into readable panels otherwise.
Setup groups ship selection, Auto Place, then Clear and READY side by side in
the player monitor. The host's enemy monitor remains visible, with AI Difficulty editable
only during zero-phone solo setup. Changing difficulty preserves deployed ships
and session totals; battle and finished phases reject edits. One-phone opponent
selection also lives in the enemy monitor before deployment. Compact layouts
return the host deployment group to the shared reserved action slot. Phones use
the shared compact `game-board-controller` header and put fleet monitors first
inside the measured `.game-board-controls`, directly below the board and above
deployment/replay actions. Only the player's monitor appears during setup.
Connected phones omit the connection caption. Both screens omit visible routine
status captions below the logo, including setup, ready-waiting, hit/miss and turn
text. Placement feedback uses the shared reserved board footer. Disconnects dim
only the missing captain's board through the shared canvas overlay, labelled
`Disconnected`, without a footer pause caption;
phones retain turn status for screen readers. During deployment, the same overlay
dims a ready captain's board and says `Ready`; Unready clears it, and disconnect
feedback takes precedence. Both fleets becoming ready clears the overlays and
plays one original ship's-bell alarm on the host Effects bus. Sync/reconnect never
replays it. A loaded cannonball marks the active
fleet on the public host and the owner's turn in the phone's visible single-board
view. Both host and local movement locks, awaiting input, pause/disconnect and
results clear it. The active cannon has a soft breathing gold glow; the cannon,
loaded ball and input targets stay fixed. Duplicate snapshots retain the glow
phase. Reduced motion keeps the glow static, and reconnect restores the current
authoritative turn.
Fleet monitor rows have right-aligned names, no colored circle indicators, and
matching ship/name dimming for public wrecks. Smaller native monitors leave room
for larger fitted boards. Native board/monitor headings use literal captain names.
Both native boards use the same neutral-grey casing. Host and phone titles opt
into the existing prominent sizing. Ordinary native/browser cannon shots reuse the loaded
cannonball artwork at its loaded size, originating at the visible cannon muzzle.
Two visible boards aim inward and carry one foreground flight between shooter
and target; a single-board view launches from its visible cannon. Live geometry
keeps launches/targets attached after resize. Flight still lasts 0.48 seconds,
with the full 1.25-second authoritative/local movement locks retained.
Natural ocean-surface artwork animates through native UV displacement and gentle
browser surface drift, independently of boards and click targets. The same offline
image is registered as the module's water-art theme slot. Host title and boards
use the shared `center_heading` composition to fit more of the available area,
with native side monitors capped at 220 pixels. Short landscape deployment
controls share one compact row to retain board space. Player one's host cannon
sits on the right header edge; player two's stays on the left. Muzzle/load/flight
geometry follows these placements, including after resize. A distinct 2.2-second steel
break and rushing-water cue plays once per confirmed sinking impact on the host
Effects bus; repeated sync/impact callbacks do not restart it.
Ambient motion never locks gameplay; pause/disconnect,
page hiding and reduced motion freeze it, and exit cancels it. Reduced motion
skips flight while retaining static impact/turn feedback. Secret ships never
enter public movement or water artwork.
The shared fitter reserves the entire footer, and a stable replay slot keeps the
board fitted through battle/results without page scrolling. Direct short landscape views use
the existing SDK side-control relocation. Host Settings docks beside music and
contains its live Skin selector and Special Powers rule. Session & History
and standalone How to Play buttons are omitted; authoritative session
wins and private reconnect snapshots are retained. The 424×456 casing encloses the square grid and its coordinates.
Press and hold for 450 ms rotates the preview without placing an unplaced ship;
a separate tap deploys it. Press a placed ship and drag to pick it up with an
outline; release over a legal position to relocate it, preserving the grabbed
segment. Invalid or canceled drops preserve the original fleet. Short taps do
not select placed ships. After relocation or rotation, deployment resumes with
the next unplaced ship when one remains; a stationary hold still rotates once.
Existing ships rotate around their original start without adding a ship. The host validates the `rotate`
action from its own fleet. Cancelled touches, scrolling, reconnection and locked fleets
cannot trigger a delayed placement. Invalid rotations preserve the ship.
Keyboard R is available without a direction toggle. Recorded CC0 cannon, water
and steel effects use the shared Effects bus; raw archives remain in `asset/`.
Invalid rotations leave the fleet and footer unchanged. Five module-owned
top-down ship SVGs distinguish a flight-deck Carrier, gun-heavy Battleship,
Cruiser, rounded Submarine and compact Destroyer on host and phones. Separate
skin slots preserve their identities. One saved **Special Powers** house-rule
toggle defaults off and remains editable in every phase, including disconnects.
Setup changes preserve fleets/readiness; battle changes restart fleet setup,
cancel old movement/AI/private decisions, and advance the round identity and
revision without awarding results. Completed session wins/history and the current
starter remain. Unchanged choices do not restart; changes after results apply to
the next replay. Individual power switches and payment modes are omitted.
All five ship SVGs have transparent surroundings. Incoming damage produces a
subtle full-screen red glow only for the affected phone or playing host, with
static reduced-motion feedback and no replay on duplicate sync/reconnect.
Each missed attack, including a special attack, earns one point, capped at five.
Every power costs points and can be used
once per battle, with one activation per turn. A sunk owning ship forfeits its
unused power. Used powers retain `Used` after their ship sinks; only a power
forfeited before use becomes `Ship lost`. Submarine Sonar (3) chooses uniformly
among surviving enemy ships, then reveals one random unhit tile privately.
Its single private contact remains
authoritative. Destroyer Torpedo (4)
travels along a chosen row/column from either edge, skips known damage and stops
at the first unhit segment, revealing only travelled water and that contact.
Cruiser Missile Salvo (3) arms two separately aimed missile attacks instead of
one cannon shot, accepting the second tap while the first missile is still flying.
Its host-issued activation ticket permits that specific in-turn follow-up across
fire revisions; receipts and the phone's pending-target budget reject extra taps.
Carrier Airstrike (5) bombs three distinct host-chosen untried tiles with
plane/bomb artwork, replacing the normal cannon attack. The next
captain can act after all three passes settle. Battleship's **Barrage** (4) uses
placement-style hold-to-rotate and double-click/tap-to-launch controls, launching
its three line shots 0.3 seconds apart. Independent overlapping flights and impacts share an
authoritative timeline. Opponent input retains the complete movement lock;
snapshots restore remaining missiles and the used-ability latch after refresh.
The rules validate costs, ship survival and complete targets before spending,
and public effects expose no hidden
ship identities. Sonar contacts remain in per-player snapshots.
Each fleet has a Special Powers panel below its status. Host ship icons sit left
and power names right; phones use five compact square name tiles in one row.
Host powers frames match their fleet monitors' widths, fit their actual contents,
and end just below Torpedo. Their compact headings retain centered, clickable
titles with 44px targets and
remaining-missile feedback without forcing panels wider or adding an empty footer.
Each power's tiny cost circles fill as points accrue, without a separate bank
meter. Used powers clear their progress; lost powers retain host-recorded
progress at sinking across reconnects. Affordable unused powers light up;
used/lost powers dim and cannot activate. Players click their own power directly.
Torpedo also uses hold-to-rotate and double-click/tap-to-launch, alternating
horizontal/vertical entry directions. Single taps aim without spending points.
Phone board titles toggle fleet views, replacing separate navigation buttons;
compact monitors and powers fit together without a nested scrollbar. The
clickable Special Powers title opens the shared scrolling guide, with distinct power
titles, ship/cost subtitles, body text and one static SVG example per power;
examples contain no live fleet information. Settings and the host guide
pause input, AI, shot timelines and effects. The module README defines the
merged limits, torpedo, missile and random-bomb policies and local power checks.
The Settings powers section contains only its house-rule toggle; detailed help
stays in the fleet guide. A completed battle opens a dimmed shared results dialog with two
responsive player cards with matching header and stat-row heights, one gold
winner crown, duration, shots, hits, misses,
accuracy, ships sunk and ordered power history. The statistics body scrolls on
short screens while Play Again stays in the fixed action area. Results appear
after all impacts settle and restore on refresh without a Fleet Sunk banner.
`tests/battleship_rapid_results.gd` covers the local timing and results contract.

Run rendered `tests/board_controls_update.gd` for the local board-game popup,
ship-reselection, hold-cancellation and delayed-AI regressions across host sizes.
Run `tests/battleship.gd` for placement, rules, AI, privacy, replay and scoring;
`tests/battleship_motion.gd` for animation locks, hold gestures and cancellation;
`tests/battleship_network.gd` for actual sockets, private routing, refresh and
return navigation; and `node tests/battleship_controller.mjs` for browser fixtures.
`tests/battleship_visual.gd` renders the actual app when run without `--headless`.

Run `godot --headless --path . --script res://tests/tic_tac_toe.gd` for the first
module's rules, exhaustive AI, input validation, scoring, and launch-limit tests.

### Optional session sidebar

`GameScreen.add_sidebar_layout()` returns `playfield` and `sidebar` containers.
Place game controls in the playfield; use `add_sidebar_text(sidebar, text)` and
`add_history_log(sidebar)` for theme-inheriting scores and a scrollable plain-text
log. The layout wraps below the board on narrow windows. The template demonstrates
these helpers. Browser equivalents are `.game-with-sidebar`, `.game-playfield`,
`.game-sidebar`, and `.game-history` in shared `/styles.css`; they stack on phones.
Send session totals and history in authoritative snapshots to restore reconnects.
A game may keep detailed Session/History panels on the host only while retaining
player identity and win cards on controllers. Omit unused panel markup and its
rendering code from the controller instead of leaving empty hidden sections.
Keep these values in module state so leaving the game clears them.

`add_session_score(parent, formatted_name, true)` stacks a session score below
its player name for compact wrapping identity ribbons, as used by Spyfall.
Omitting the third argument retains the existing inline layout.

Tic Tac Toe uses red X and blue O marks independently of identity colors. Completed
boards, including draws, offer one Play Again control on the host and controllers.
Replay preserves session wins, ties, and history, alternates starters, resets the
board, and advances the revision to reject stale input. Each decisive
two-browser-player board reports results once. Score cards show `session_wins`;
the legacy `wins`, `match_wins`, and `champion` snapshot fields remain available.
Move, win, and tie effects are bundled locally and play on the host's Effects bus.

For a horizontally centered board flanked by two panels, use
`GameScreen.add_centered_layout()`: `left_sidebar`, `playfield`, and `sidebar`.
Compact layouts may pass a third `maximum_width` argument (default 940, 0 for
available width) and a fourth `minimum_playfield_width` (default 316). Use
`screen.board_width_limit()` and `board_height_limit()` to fit module artwork;
the shared helper accounts for equal sidebar minimums before deciding to wrap.
Do not position or center sidebars independently in a module.
`center_board(board, replay, auxiliary, center_ratio)` optionally raises the
shared vertical focus with a ratio from 0.3 to 0.5 (default 0.5). Header space,
board limits and replay reservation all use this same focus. Social games
may instead use `add_social_layout` for a wide public area and permanent history;
keep layout positioning inside the shared helper.
Equal side columns preserve the board's center; narrow screens stack playfield,
scoreboard, then history. The template demonstrates this layout.
Tic Tac Toe, Connect Four, Chess, regular Checkers, Chinese Checkers and
Quoridor omit Session/History buttons while retaining their authoritative totals.
Their host Settings uses `add_corner_details(["SETTINGS"], Callable(), false,
false, false, true, true)` to dock beside music and open a centered popup above
the shared dim backdrop. Close, Escape and outside clicks dismiss it without
moving the board. Modules retain their existing preference and Apply policies.
Controllers add
`.game-centered-layout` and `.game-left-sidebar` to the existing shared classes.
Shared `scores` and `status` are now fit-content RichTextLabels; `.text` assignment
remains supported. `add_formatted_text` and `set_text_parts` support colored runs
without interpreting player names as markup. Pass plain strings or dictionaries
with `text` and optional `color` and `strikethrough` keys. Plain names remain
literal, including brackets. `add_session_score(parent, true)` opts into a
formatted RichTextLabel name; the default retains its Label. The template shows
an eliminated-name example. Browser names use `.game-player-eliminated`.
For identity-colored text on a themed panel, use
`GameLook.readable_text_color(identity, screen.get_theme_color("panel", "GamePalette"))`.
It preserves readable colors and lightens or darkens other colors until they
meet the default 4.5 contrast ratio; the optional third argument sets the ratio.
Use the returned color for name text only, preserving the roster's identity
color for avatars. The template demonstrates this shared helper.
Tic Tac Toe colors every mark label red for X and blue for O. Its ordinary
turn plaque is hidden on host and phones. The active stats card instead has a
shared breathing glow; reduced motion retains a static highlight. Pause and
result feedback stays visible in the player cards.

### Host settings and local-versus-phone play

Use `GameScreen.add_choice_control(parent, title, choices)` for labeled host
selectors that inherit the shared theme. It returns an `OptionButton`; connect
`item_selected` to a validated host callback. Hide its parent group when the
setting is unavailable. The template demonstrates this helper. Keep settings in
module state, and lock them when changing them would invalidate an active match.

Host preferences must also survive leaving a game and exiting the app. Use
`BaseGame.load_game_settings(defaults)` during `initialize_session`, then restore
the rules and controls without emitting edit signals (`select` and
`set_pressed_no_signal` / `set_value_no_signal`). The shared `GameSettingsStore`
keeps each stable game ID in `user://game_settings/<game-id>.json`, separate from
profiles. Missing/invalid values use typed defaults; validate enum membership,
numeric bounds and roster-dependent choices in the module before using them.
Adapt unavailable choices for the current roster without overwriting saved intent.

Call `save_game_settings({"option": accepted_value})` immediately after a validated
instant change, or save the complete applied preferences in the existing Apply/Save
callback. Partial writes preserve unrelated keys. Do not save uncommitted edits,
boards, remaining time, scores/history, identity or secrets. Writes use a temporary
file and recoverable backup, so shutdown needs no additional save hook. Check the
returned boolean when a setting must not apply unless saving succeeds. Spyfall's
existing location/timer store remains compatible. The template wires choice,
toggle and decimal-number examples to the shared API.

Tests can inject `host.settings_store` (or the launcher's `game_settings_store`)
with `tests/game_settings_fixture.gd` for isolated preferences. The persistence
regression `tests/game_settings.gd` restores every module in a separate Godot
process and checks staged changes and roster adaptation.

Pass `true` as the fourth argument of `add_choice_control` to put the label and
selector on one row. For short forms, place shared toggles inside a two-column
`GridContainer` and use `GameLook.compact_control` for consistent sizing. Pass
`true` as the fourth argument of `add_corner_details` to size its first settings
sheet to these contents with no scrollbar; the second history sheet still scrolls.
If the available placement area is too short, the settings sheet opens centered
over a dim backdrop with Close, Escape and outside-click dismissal. The two
disclosure buttons hide until dismissal so they cannot cover settings inputs.
Keep the form small enough to fit the viewport. The template documents these
optional hooks; existing callers retain the original layout and scrolling.

For grouped settings, create a modal disclosure with the seventh
`add_corner_details` argument set to `true`, then pass its first body to
`screen.add_settings_form(body, "Game settings")`. The returned shared
`GameSettingsForm` supplies `add_section(caption)`, `add_choice(section, caption,
choices)`, `add_toggle(section, caption, enabled)` and `add_number(section,
caption, minimum, maximum, step, value, suffix)`. These return the normal
`OptionButton`, `Button` and `SpinBox` controls. `add_action(caption, callback)`
puts an Apply button below the scrolling fields. The title, Close and actions
stay reachable on short screens; aligned fields, matte surfaces, readable focus
outlines and 44px controls come from `GameLook`. Existing disclosure callers keep
their current presentation. The hidden template example shows this opt-in form.

The module still owns staged values, validation, visibility, pause behavior and
Apply. Hide a returned field's parent row when unavailable, or hide its section.
Set `GameSettingsForm.compact=true` before adding sections for tighter vertical
spacing with unchanged 44px controls. The template demonstrates this option.
Restore values without signals as above; after restoring a toggle, call
`GameLook.settings_toggle(button, enabled)` to refresh its explicit On/Off pill.
Do not save staged edits or start a new game when opening or closing the form.
`GameSettingsForm.add_control(section, caption, existing_control)` mounts an
existing shared control in the same aligned, accessible 44px field layout while
preserving its node, callbacks and behavior. Configure a `GameSkinSelector` with
the BaseGame during `initialize_session`, then mount it as a Skin field instead
of adding a corner selector. Its persistence, pack refresh and `skin_changed`
callback still apply. The hidden template shows custom-field mounting;
Battleship uses it for its live skin choice in Settings.
`tests/table_inventory.gd` checks this presentation in desktop, portrait and short
landscape layouts, including silent restoration and reachable actions.

`GameLook.toggle_state(button, enabled)` optionally colors a shared rule toggle
green for ON and red for OFF while preserving its padding, size and focus ring.
Call after `compact_control`, on `toggled`, and after `set_pressed_no_signal`
when restoring settings. Disabled toggles retain their state color; disabled
actions such as Apply retain the shared grey style. The template demonstrates
this opt-in hook; UNO uses it for every staged rule.

`GameScreen.add_toggle_control(parent, title, enabled)` returns a themed toggle
button with an explicit ON/OFF label. Connect `toggled` to a validated host
callback. Use `set_pressed_no_signal` when restoring authoritative settings, and
include the setting in controller snapshots. The template demonstrates both
selectors and toggles. After applying shared button styles, call
`GameLook.equal_control_sizes(buttons)` for equal dimensions that reserve both
ON/OFF labels. The shared toggle helper supplies those label states, keeping a
settings grid and its fitted sheet static as rules change; other controls can
provide a `game_control_labels` metadata array for their own alternate labels.

Tic Tac Toe shows Easy, Medium (default), and Hard difficulty only when
`session.players` is empty. Easy picks a random legal move 75% of the time;
Medium does so 25% of the time; otherwise they use perfect play. Hard always uses
perfect play with randomized ties between equally strong moves. Changing solo
difficulty at any time immediately resets the board, session wins, ties, and
history. The host starts at round 1; the state
revision advances to invalidate stale input. Selecting the current difficulty
leaves the game unchanged. Play Again still preserves session totals and history.
For host-only solo play, the computer waits 0.35 seconds before each move,
including its opening move after replay. Repeated syncs do not restart the delay;
difficulty resets and shutdown cancel a pending reply. Phone-versus-computer
play retains its existing response behavior.
A disconnected browser player still occupies their seat and never enables solo
difficulty or an AI replacement.

With one browser player, the host can select Player vs Computer (always Hard) or
Host vs Player before the first move. Opponents stay locked for the session,
including replays; returning to game selection allows a new choice. The launcher
already supplies the local host identity in `session.solo_profile`, including
party sessions. Host vs Player uses it as X and the admitted browser player as O,
without changing the launcher roster. Controller authorization checks the admitted
roster first, then maps the sender to their current seat rather than their roster
index. Changing opponents advances the revision to reject queued input; normal
snapshots restore seats, turns, and scores after reconnecting. Host-versus-phone
matches keep session totals only; saved standings still require two browser players.

Run `godot --headless --path . --script res://tests/tic_tac_toe_modes.gd` for
difficulty, host-versus-phone input, reconnect, replay, and scoring checks.

### Shared background music

The launcher plays a shuffled host playlist from `asset/music` during all game
sessions, including template-based games, and restores `asset/lobby_songs` music
on return to the menus. Crossing from the menus into a game or back starts a fresh
song at the beginning from the destination's shuffled queue. In-game settings,
replays, and collection variant changes preserve the current game song and
playback position. Songs do not repeat until the queue is exhausted, and the next
shuffle avoids the last song when more than one is available. A one-song library
restarts that song at each menu/game boundary; manual pause is preserved across
navigation. Games need no music player or lifecycle hooks. Shared Master/Music
volume and music controls apply; keep game sound effects on the Effects bus.
The expanded shared music player renders above adjacent game Settings controls
and retains pointer input when their rectangles overlap.
An empty music folder is supported.

The menu playlist from `asset/lobby_songs` follows the same shuffle and pause
rules. The title screen, lobby, and game selection are one music session: moving
between them or opening and closing Host Settings preserves the current song and
playback position. Redrawing the current screen, refreshing the roster/catalog,
and switching List/Icons also do not skip tracks.


### Shared playful presentation

Social games can opt into shared paper styling with
`use_playful_style(background_stem, "noir" | "dossier")`. Noir uses serif
type and warm dark controls; dossier uses teal controls and ivory paper.
Browser pages add `game-story` and `game-noir` or `game-dossier` alongside
their existing shared classes. Common colors, paper artwork, controls,
typography and focus states remain in GameLook and /styles.css.

`screen.add_social_layout(primary_ratio)` returns `primary`, `history`,
`footer`, `body` and `root`. It centers the complete composition, gives
the primary column 50–75% of the width, and stacks history below it on narrow
hosts. Populate the footer with existing utility controls. This is an additive
alternative for conversation games; board games keep `center_board`.
Use `add_history_log(add_card(layout.history))` for always-open history;
`add_card(layout.history, "clipboard")` adds the shared clipboard and metal
clip. `set_history_text(log, text)` preserves scrolling on unchanged syncs
and returns to the newest entry when content changes. No History toggle is
needed. Browser equivalents are `game-social-layout`, `game-paper` and
`game-clipboard`. The template includes hidden examples of both surfaces.

Paper surfaces use the bundled `ui/playful/paper-fill.png` texture. The optional
`add_card(parent, "stacked")` variant layers the same paper behind the content;
browser cards use `game-paper-stacked`. `add_section_heading(parent, caption)`
adds decorative rules beside a normal label (`game-section-caption` in browsers).
Clipboard cards nest textured paper inside the shared wood backing; a returned
card column's `outer_panel` metadata identifies the outer panel for layout.
`set_history_entries(log, [{"heading": "Round 1: Team wins", "detail": "Public result"}])`
formats larger bold headings and separators, preserving scroll on identical
updates and treating player names as literal text. Dossier clocks can use the
shared `GameTimerLabel` theme variation. Browser `game-clock-dark` selects the
matching dark clock surface; `game-card-portrait` and `game-card-title` size
decorative private-card art and text. The template includes paper examples.

The sixth optional argument of `set_team_reveal` enables a public assembly
roster that reflows after resizing, keeping every seat and eliminated tombstone
visible. Living seats use shared rounded bust artwork with neutral outlines and
highlights so even black identities remain legible. The centered group caps each
seat's width rather than spreading a small roster across the screen. Browser
rosters add `game-team-assembly` alongside `game-team-compact` and
`game-avatar-bust` to living `.avatar` elements. Identity colors remain unchanged;
add `game-assembly-dense` for rosters over eight seats to fit short phone screens.
Lobby poses remain the default on other surfaces. It changes presentation only.
Mafia uses a 70/30 voting/history split;
Spyfall uses a left timer and a right clipboard with the roster below.

The template demonstrates the opt-in `GameScreen.use_playful_style(background)`
with a module-owned extensionless filename stem. Without artwork it uses a blue backdrop.
Call it after `configure`; `add_wordmark(words, colors)` replaces the plain title.
`GameLook` owns palette, typography, rounded surfaces, tile styling, and action
buttons; nine-slice textures are in `ui/playful`. Reuse `GameLook.tile(button)`,
`GameLook.action(button, primary)`, `screen.add_card(parent)`, and
`screen.add_score_card(parent, icon)` instead of copying local chrome. The score
helper returns `player`, `score`, and `panel`. `add_centered_layout(true)` limits
wide layouts to a centered 940-pixel area while retaining the narrow stacked mode.

Browser counterparts live in `/styles.css`: `playful-game` on body,
`game-wordmark` with colored spans, `game-status`, `game-arena`, `game-score-card`,
`game-primary`, `game-secondary`, and `game-details`. The controller SDK discovers
background media through the manifest; do not set a fixed image extension in
module CSS. Artwork and board geometry belong in the module; common
colors, panels, typography, responsive chrome, focus rings and motion belong in
the shared styles. All artwork must be offline, and shared motion is opt-in and honors reduced-motion preferences.

`add_wordmark(words, colors, true)` opts into a larger responsive text heading;
browser headings use `.game-wordmark-prominent`. For a compact public avatar
row, use `set_team_reveal(lineup, public_players, "", true)` or browser
`.game-team-reveal.game-team-compact`. The template documents these additive
options; existing headings, lineups and board centering retain their defaults.

`set_team_reveal(lineup, roster, tone, compact, true)` optionally keeps eliminated
seats as shared tombstones with crossed-out names when their public `alive` flag
is false. Other calls retain ordinary avatars. Optional presentation-only
`name_color` values color lineup names after authoritative public results.
Browser figures add `.game-team-eliminated` and an OUT
caption; shared styles load `/ui/playful/tombstone.svg` offline. The template
documents both hooks. Mafia uses this for its complete public player row.

Browser buttons can opt into `.game-danger` for red actions, `.game-success`
for green actions, and
`.game-danger-text` for red role/status text. These shared hooks preserve control
geometry, focus, compact sizing and reduced motion. The template's example action
demonstrates the red palette; `.game-primary` retains the green action palette.

For naval artwork, pass `"naval"` as the optional second argument of
`use_playful_style`; controllers add `game-naval` to the `playful-game` body.
The shared palette supplies navy/steel buttons, selectors, status surfaces and
panels, including compact controls and cyan primary actions. Other games retain
their existing palette. Do not replace shared chrome in module styles.

For midnight/steel chrome with cyan accents, pass `"covert"` to
`use_playful_style`; browser pages add `game-covert`. It themes cards, controls,
selectors and text inputs without module-local color overrides. For team results,
`set_phase_dialog_tone(dialog, "danger" | "success")` supplies dark red or teal
surfaces. An empty tone restores the usual dialog on replay. `add_team_reveal`
returns a wrapping avatar lineup; `set_team_reveal(lineup, roster, tone)` uses
public names, identity colors and poses. Call only after the host reveals results.
Browser equivalents are `.game-result` (teal) with optional `.game-result-danger`,
and `.game-team-reveal` containing `figure.game-team-member`, an aria-hidden
`.avatar` and plain-text `figcaption`. Set `--avatar-color` and `--avatar-pose`
using the validated public roster. `.game-result-screen` on body applies the
full-screen result backdrop; remove it and clear the lineup on replay. The
template demonstrates these additive hooks; dialog scrolling and navigation
remain shared. Browser team halos use a separate fading layer outside the
masked avatar, reaching full transparency at every edge even in compact rows.
`screen.add_session_score(parent)` returns `player`, `score`, `content`, and
`underline` for plain inline names and win totals; update the underline through
`set_score_card_active`. Browser equivalents use `.game-session-score` with a
name and `output`, optionally followed by a supplementary text row.
After `center_board`, `screen.add_board_details(["SETTINGS", "SESSION & HISTORY"])`
returns two themed content columns. Their equal-width buttons sit side by side
with a compact gap. Buttons and expanded sheets each size to their own columns
and stay centered together even when another action needs a wider row.
Play Again uses its own centered row below the buttons;
deployment actions stay above them on compact hosts. Replay height remains
reserved while hidden, without separating the panels horizontally. Expanded
sheets align beneath the actions, use equal heights when both are open, and
remain reachable through shared scrolling without changing replay sizing. The board stays centered
and Play Again remains above the expanded sheets. The template shows these hooks.

For compact corner disclosures, `screen.add_corner_details(["SETTINGS",
"SESSION & HISTORY"])` returns two themed, scrollable content columns. The
buttons stay in the bottom-left and bottom-right screen corners, outside the
board layout. Sheets open upward without moving the board or replay control.
Narrow windows wrap the captions and open one sheet at a time. This optional
shared hook is also shown in the template; games populate its returned columns
with the existing shared controls and history log.
An optional second argument is a placement `Callable` returning a free `Rect2`
in host-root coordinates. In that area, buttons appear above one downward-opening
sheet; a zero rectangle restores corner placement. The helper follows resizing
and uses shared compact controls in short areas without moving the board.
Use `add_history_log(body, true)` when the parent sheet owns scrolling. The
fit-content log then uses the entire sheet, avoiding nested scrollbars and a
fixed-height log above unused space. Existing one-argument callers retain their
original log behavior. The template documents both optional hooks.
Pass `true` as the third argument of `add_corner_details(captions, placement, true)`
for compact shared buttons, smaller text and capped sheet dimensions. This keeps
the same palette, scrolling, placement and navigation; existing callers retain
their original size. UNO opts into this variant and the template documents it.

Tic Tac Toe demonstrates these hooks. Session score cards always reflect host state;
Play Again uses validated host actions; `next` is retained as a replay alias. The scenery,
X/O pieces and sun have no faces. Raw PNG files used by browser pages must also
be included in export filters, in addition to Godot's imported texture resources.
The enabled `addons/raw_media` export plugin bundles original media alongside
Godot's imported resources for offline controllers, previews and backups. Keep
it enabled when exporting; include filters alone do not preserve imported source
bytes. The presets also include supported image/video/audio extensions.

Connect Four bundles its generated scenery and illustrated titles through the
raw media export plugin. `GameScreen.add_title_art(texture, height)` is an optional
illustrated heading with the existing Back to Games button kept at top left.
It returns the `TextureRect` so live skins can replace its texture. The optional
fifth argument, `top_aligned=true`, places the visual near the screen top while
retaining its measured heading slot and the board's existing fit and position.
The fourth argument remains `compact`. The template documents this opt-in.
Use it instead of `add_wordmark`. Browser pages use `img.game-title-art` alongside
an accessible `h1.sr-only`. For a larger title, pass `true` as the third argument
of `add_title_art(texture, height, prominent)` and add `.game-title-prominent` on
the browser image. This shared variant reserves more heading space on wide
screens and caps its height by the artwork's fitted width on narrow ones. Other
headings retain their existing sizing. Fitted `game-board-controller` pages also
honor `game-title-prominent`, reserving the larger measured title above the board
and reducing it on short screens. Short landscape places the logo, connection
and turn status beside each other to retain board space. Spyfall uses compact
offline SVG stencil lettering through this hook. `add_score_card(parent, icon, accent)` optionally makes
a hanging colored score plate; omitting accent preserves the original style.
The browser equivalent is `.game-score-card.game-hanging` with `--score-color`.
Hanging plates include a highlighted suspension cord up to the screen edge on
wide layouts, and a short anchored suspension on stacked layouts to avoid
crossing the playfield. The host decoration is input-transparent and follows
the shared layout during resizing and scrolling.

Connect Four snapshots include `animating` while any authoritative disc effect
is active. The host rejects moves and controllers disable placement until both
that flag and local movement clear. This includes computer drops, spins, releases,
and power effects. Refresh restores settled discs while honoring the host lock.
Reduced motion skips local animation. The collection uses `settings_variants`
and keeps Classic's stable `four-in-a-row` ID. Each mode owns its scenery,
illustrated reference and protected Default skin.

`add_score_card(parent, icon, accent, "scroll")` selects the shared parchment
surface and ink colors. Its browser counterpart is `.game-score-card.game-scroll`
with `--score-color` for the player-name border. Both use the shared
`ui/playful/score-scroll.svg`, which the LAN server serves offline. This optional
variant preserves the existing score-card content and leaves other styles intact.
Names and scores use real `PanelContainer` children so their backgrounds and
padding remain inside the card. Add additional rows to the returned `content`
container; style `name_panel` or `score_panel` instead of a label's `normal`
stylebox. Scrolls reserve margins around the rolls and parchment edges. Browser
scroll arenas stack the cards above the board on phones and tablets, retaining
side columns in compact landscape views.

Call `screen.set_score_card_active(card, active)` to underline the player's name
without shifting the card. Browser names use the shared `.is-active-player`
class. Restore this flag from the authoritative turn on every snapshot; hide it
while paused or after a result. The template and board games use this pattern.
For personal turn feedback, browser identity boxes can opt into
`.game-turn-glow`; `.has-reduced-motion` or the device preference keeps its glow
static. Canvas playfields use `GameLook.draw_turn_glow(canvas, rect, accent, pulse)`.
Apply these to the owning player's active identity, or to eligible name targets
on the hand-swap chooser's view. Hide highlights on pause/disconnect or after a
winner; other viewers never receive another player's choice highlights. The template documents the pattern.
`screen.set_score_card_turn_glow(card, active, reduced_motion)` adds whole-card
breathing feedback without changing layout or input targets. Clear it on pause,
results and exit; reduced motion keeps its static rim. Browser stats can use the
existing `game-turn-glow` class on the complete card, plus `has-reduced-motion`
when the host requests it. Keep disconnect/result text in `game-score-feedback`.
`screen.set_score_card_seat(card, number, identity_color)` adds a reusable numbered
color token beside the literal name. Browser equivalents are `game-score-identity`
containing a `game-seat-token` with `--seat-token-color` and the name. Native and
browser template examples are hidden; `tests/board_feedback.gd` is a synthetic
framework regression that requires no playable modules.

Game controls omit Godot `tooltip_text` and browser `title` attributes. Keep
browser `aria-label` descriptions and visible context instead of hover popups.
`add_details(parent, caption)` returns an initially collapsed content container
for shared settings/history controls, analogous to browser `details` elements.
Pass `false` as the fourth argument to retain the caption without a +/- suffix.
The returned body's `toggle_button` metadata exposes the button; style it with
`GameLook.action` and use `GameLook.equal_control_sizes` with neighboring actions.
The template demonstrates these optional components; existing game styles remain
unchanged unless they opt in.

For a persistent paper panel, `add_sticky_note(parent, caption)` returns `panel`,
`content`, `heading` and `text`. It uses shared yellow artwork, dark readable ink,
plain wrapped text and the parent's responsive column. It has no disclosure or
automatic hiding; the template demonstrates a hidden example to opt into.
Adjacent browser decision rows can use `.game-action-stack` around shared
`.game-action-row` groups; hide unavailable rows to avoid empty gaps.

`add_score_card(parent, icon, accent, "wood")` selects the shared wooden slab
with two iron chains. The browser equivalent is `.game-score-card.game-wood`;
use `.game-stat-clock` for clock text. Both use `ui/playful/score-wood.svg` and
`iron-chain.svg`, served offline by the launcher. Host content reserves 24 pixels
on each side and 34 at top/bottom for the slab's frame and metal fittings.
Place counters inside the returned `content`; the returned `text_color` supplies
the appropriate contrast color. Names wrap, and large browser win totals may
wrap between the number and WINS. Keep all text and icons inside these margins.

`add_details(parent, caption, "scroll")` returns the same content container as
the standard details helper, with a rolled scroll when closed and an opened
parchment sheet when expanded. Add controls directly to this returned container.
The shared sheet reserves 54 pixels on each side for the
parchment border, rolls and content padding. Keep controls within this safe area;
long text wraps and history scrolls inside its own log, rather than over the art.
The centered layout updates its equal side widths when details expand or close,
so longer controls do not push the board off center.
The browser equivalent is `details.game-sidebar.game-scroll-details` with its
normal `summary`; native keyboard and expanded-state semantics are preserved.
The shared assets are `scroll-closed.svg` and `score-scroll.svg`. The template
demonstrates wood score cards and scroll details on host and controller views.

`add_number_control(parent, title, minimum, maximum, step, value, suffix)` returns
a theme-inheriting `SpinBox` for custom numeric settings. It uses the same labeled
layout as choice controls and a decimal virtual keyboard. Connect `value_changed`
to validated host logic and lock editing if changes would invalidate an active
game. The template demonstrates this helper; Chess uses it for custom clocks.
Browser choices can use a `dialog.game-dialog` with an accessible heading and
explicit choice/cancel buttons. Buttons inside a dialog can use
`.game-compact-control` to inherit the same compact sizing and palette as
playfield controls; the template demonstrates this on its Close action. The shared styles own its surface and backdrop;
the template demonstrates opening and closing it.

The controller SDK automatically applies `StarGamesBoardLayout` when both
`#board` and `#replay` exist inside `.game-controller`. The shared component sizes
the board within the available viewport and reserves replay space even while
the button is hidden. Keep the board's normal responsive width and centered
margin; do not override the shared maximum width or replay positioning in module
CSS. The fitter settles centered sizing within one frame so subsequent snapshots
do not shift the board. Additional options/history, when exposed to controllers,
can scroll below it. Heading and playfield size
changes trigger resizing; the `gameboardresize` window event lets module-owned
movement settle against the new geometry. Checkers, Connect Four and Chess use
this event. The template and all board games inherit the sizing automatically.
Shared hanging scores scale text to the card width rather than splitting words.


### Inspectable player rows and map cameras

`GamePlayerRow` is a shared native Button with a literal public name, identity
avatar, active-turn outline and icon/count pairs. Call
`set_player(public_identity, [{texture, value, label}, ...], active)` and connect
`pressed` to an explicit public inspector. `compact=true` plus `_layout()` fits
three counters in a 54px phone row; other counters stay in its accessible name
and inspector. Browser `new StarGamesPlayerRow(onSelect)` exposes `element` and
`update(public_identity, [{icon, value, label}, ...], active)`. Add `is-compact`
for the same small row. Update existing rows so focused targets survive syncs.
Never supply secret resource types or development-card identities for opponents.
Native `detailed=true` lays out six public counters in a larger, labelled
three-column card; `compact` reduces its height while retaining those counters.
`show_labels=true` labels ordinary rows too. Browser equivalents are `is-detailed`
and `has-stat-labels`; optional metric `caption` supplies a short visible label
while `label` retains its complete accessible meaning. Short landscape layouts
can add `is-dense` to compact browser rows to omit supplementary captions.
All counters remain described in the accessible name and explicit inspector.

Use `GameStatGrid.set_metrics([{texture,value,label},...])` for a content-sized
public inspector. `StarGamesStatGrid.update([{icon,value,label},...])` supplies the
same responsive icon/value/label tiles through its `element`. Both update existing
labels and use shared paper styling; callers filter private values. Browser
dialogs can add `game-player-stats-dialog` to cap their width. Offline semantic
art is shared at `/ui/playful/stat-{victory,resources,development,route,knights,trophy}.svg`.
`control-help.svg` depicts a reference card; `game-labelled-utility` keeps an icon
and visible caption together in a 44px browser action. The template demonstrates
the row and stat grid in both views.

For icon-only roster cards, set native `grid_counters=true` and pass an optional
fourth `set_player` argument `{texture,value,label}` for a top-right headline
counter. `compact` retains all six counters, and `dense` fits short landscape rows.
The browser uses `has-headline` plus the optional fourth `update` argument
`{icon,value,label}`. The independent name/headline slots prevent overlap; ordinary
rows and existing labelled variants retain their layouts. Native inspector grids
can set `maximum_columns=4` for eight public counters on a wide sheet.

`screen.set_phase_dialog_header(dialog, name, {texture,value,label})` aligns a
literal player name left with an independent right-hand public counter. Calling
it without the metric restores an ordinary centered heading. Browser sheets use
`game-dialog-heading-row has-header-metric`, an `h2`, and
`game-dialog-header-metric` containing an empty-alt image and value. The template
includes both patterns; private values must be filtered before presentation.

`GameTurnStrip.set_actions(public_captions)` and browser
`StarGamesTurnStrip(players, active, {tracked:true, actions:public_captions})`
add one literal accepted-action caption beneath each corresponding name. Keep
captions in seat order and preserve geometry on initial sync and resize. Derive
them from accepted host state; the component adds no input or scoring authority.

`game-icon-only` supplies 44px icon buttons with an `aria-label` and empty-alt
image. `game-resource-token` adds a shared paper surface for inspectable tokens.

`add_centered_layout` accepts a fifth `minimum_sidebar_width` argument. A positive
value retains narrow equal side columns and gives remaining width to the board;
zero keeps existing behavior. For a compact roster above a narrow native board,
`set_table_header_summary(roster_grid, true)` fits a full-width summary below the
header and reserves its visible height through the shared board fitter. Hide it
on wide screens and reparent the same rows to the sidebars. The normal summary
and existing layouts retain their defaults. Native examples live in the template.
The returned `layout` GridContainer exposes `get_meta("stacked", false)` so modules
can follow shared wrapping when moving existing roster rows or showing a sidebar.

`GameBoardCamera` is view-only state with `zoom`, pixel `pan`, `viewport_size`,
`project(point)`, `zoom_at(factor, anchor)`, `reset()` and `cancel()`. Feed local
pointer coordinates to `handle_input(event, point)` and redraw/reposition targets
on `changed`. Use `tapped` for the ordinary preview handler. Drags, pinches and
canceled touches never emit a tap. Route held gestures outside the map, gate
input behind dialogs, cancel on focus loss/exit and ignore emulated mouse events
when processing native touch events. Keyboard arrows pan, +/- zoom and Home fits.

Browser `StarGamesBoardCamera(element, {surface, onChange})` supplies the same
bounded drag, wheel, pinch, keyboard and cancellation behavior. `surface` defaults
to the board SVG. Optional `maxZoom` defaults to 4 and is bounded to 1–16;
dense maps can allow more magnification without changing other callers.
Chinese Checkers uses 12 so even a short six-seat phone view can enlarge marbles.
Keep target buttons unscaled at 44px and position them with
`project(normalized_x, normalized_y)` after camera/layout changes. The map clips
artwork to its viewport; the page retains normal scrolling. `reset()` restores
fit; call `cancel()` for reconnect/modal transitions and `destroy()` on page exit.
Keep camera position across snapshots, resize and reading player details; reset
for a new board. A fit button is optional, since gestures work in the main view.
The shared camera adds no automatic motion and works with reduced motion.

For a map that may pan beyond its initial fitted rectangle, keep an ordinary
anchor inside the playfield. On hosts, `screen.mount_board_canvas(canvas, anchor,
refit_callback)` reparents only the painting/input canvas behind the shared UI
and sizes it to the full host. Continue calling `center_board` with the fitted
composition and sizing the anchor through `board_height_limit`/`board_width_limit`.
In the refit callback, call `camera.set_frame(canvas.size,
screen.board_canvas_fit_rect(canvas))`. Project the board around that fit
rectangle's center; the camera remains bounded by the whole viewport.
`screen.board_canvas_input_regions(extra_controls)` returns common navigation,
summary, auxiliary/replay and caller-supplied UI rectangles in global coordinates.
Before starting a map gesture, reject points inside them; finish a gesture that
already began on the map. Modal inspection/settings still cancel input.

On browsers, add `data-game-board-fit` and `game-map-fit` to the normal anchor,
`game-board-canvas` to `#board`, and pass `{fitElement: anchor}` to
`StarGamesBoardCamera`. The SDK fits the anchor and reserves the normal controls;
the map SVG and 44px target layer use the full-screen canvas. Shared SVG overflow
allows land to extend past the initial anchor; only the screen edges clip it.
Layer interactive chrome above the map and let empty layout areas pass input
through. The template has hidden native/browser examples. Ordinary bounded
boards keep their current behavior. Native frame updates and browser resize
observers keep a panned island reachable after rotation or resizing.


A utility row following the fitted playfield can carry
`data-game-board-trailing`. The SDK observes its height and reserves it so the
board, hand and utilities fit together on short screens. The template documents
this opt-in; existing callers retain their footer measurements. Self-contained
checks are `tests/board_camera.gd` and `tests/shared_board_controller.mjs`.

### Compact board phones with bottom stats

Opt into `game-board-controller` on the shared `.game-controller` main element
for a compact heading, narrow safe-area gutters and a board followed by player
stats. Keep `#board` and `#replay` in `.game-playfield`, then add
`.game-board-stats` after it (nesting inside a stage wrapper is supported).
`StarGamesBoardLayout` measures and observes the footer, reserving its height,
the bottom safe area and stable action/replay space before fitting the board.
Do not add a module-owned viewport fitter or hide overflow to conceal bad sizing.
An optional `data-game-stats-columns="3"` fits three-to-six shared session-score
rows into three portrait columns or six columns in short landscape. Ordinary
two-player footers use two columns. Long names wrap while counters remain compact.
Both Checkers games use the hook; the template includes a hidden composition.
Other games keep their existing layout and fitter minimums.

Add `game-board-centered` alongside `game-board-controller` to center the board
itself at the screen midpoint. The SDK measures the heading, reserved actions,
and complete stats to fit symmetrically around that midpoint. Use
`game-title-art game-title-prominent` for the larger title; short landscape
keeps a 64px title and moves the measured stats beside the board. Put a 44px
`game-help-button` with `aria-label="How to play"` inside `game-header-tools`
in the header for independent top-right help. Keep board fitting in the SDK,
without local positions or an enlargement dialog. The template's inert
`example-centered-board` demonstrates the composition. For dense maps, reuse
`StarGamesBoardCamera` with an inner artwork surface and separate 44px targets;
camera drags/pinches never submit game moves. For a full-screen canvas, add
`game-camera-controller` to main with the existing `game-board-canvas`/fit-anchor
pattern. It layers header, stats and tools above the map while empty layout areas
pass gestures through. A `game-score-status` row can group current-turn feedback
and its `output.game-score-clock` to keep dense rosters compact. Keyboard
activation remains available immediately after a camera gesture.

For six small public metrics, opt into `game-dense-counters` on an existing
`game-player-panel game-current-stats` card inside `game-board-ui`. It retains
all six icon/count pairs in two three-column rows, with the existing
`game-score-status` row for side/turn text and an optional clock. Long literal
names wrap independently. Other cards retain their spacing. The template's
inert `example-dense-board-stats` demonstrates this opt-in, and the synthetic
`tests/shared_board_controller.mjs` checks it without any playable modules.

Native `set_score_card_active(card, active, true)` adds a static gold name-panel
highlight to ledger and ornate cards, with identical insets for both states.
The optional third argument defaults false, preserving existing callers. Use it
when removing an ordinary host turn plaque; keep disconnect/result feedback
reachable in player cards or explicit result UI. The ornate frame source keeps
its complete crest inside the image. `set_score_card_compact(card, compact, true)`
opts into fewer decorative elements and smaller safe insets for dense six-seat
host stacks; ordinary compact cards keep their existing decoration.

### Centered party card tables

`game-centered-controller` is an opt-in on the browser main surface. It centers
the complete `#board` and reserved footer against the viewport; its connection
header is independent. `StarGamesBoardLayout` uses the available padded height
directly for this variant, so a first render or later snapshot cannot change the
center. Other controller layouts retain their existing fitting behavior.

Hosts choose `use_playful_style(background, "party-table")`,
`GameLook.party_player_sheet(identity, active)` and
`GameLook.party_action(button, "play" | "sort" | "call")`. They reuse modern
palette, circular avatars, semantic card counters, focus and disabled styles.
Browsers choose `game-party-table` on body, `game-seat-badge` with `--seat-color`,
`StarGamesTableUI.avatar` and `stat`, `game-special` for purple sorting,
`game-call` for red calls, and `game-rules-panel` for illustrated public rules. Add `game-turn-glow` only while a call is eligible; reduced
motion retains the static highlight. `.is-current` reflects the host turn.
Seat geometry can set `--game-seat-columns`, `--game-seat-avatar-row`,
`--game-seat-avatar-size`, `--game-seat-padding` and `--game-seat-justify`.
Both template views contain hidden working examples. Keep game-specific card
geometry in the module and shared colors/controls here; UNO is the reference.
Party badges use saturated identity colors darkened to preserve white-text
contrast; the active border and focused halo stay gold. Avoid adding the broad turn glow to an ordinary
owner badge. Reserve it for eligible calls and explicit choice targets.
For player selection, reuse the badges as accessible input targets instead of
adding a second player list to the footer. `GamePlayerFocus.present(rects,
colors, captions, prompt, obstacles, reduced_motion, multiple=false, protect=[])` adds a
light scrim around eligible badges, a breathing halo (static with reduced
motion), optional amount captions, and a floating prompt on the right. Rects
are in the focus control's coordinates; pass navigation, cards and controls as
obstacles so the prompt avoids them; `protect` gives input/navigation rectangles
priority over decorative content. Its `confirmed` signal supports staged
multi-player decisions. It never reserves board or footer height.
Browsers use `StarGamesPlayerFocus.update({targets:[{element,caption}], prompt,
multiple, reducedMotion, avoid:[elements], protect:[elements]})`, paired with `game-turn-glow` on
eligible badges and a host-validated click/keyboard action. The constructor's
`onConfirm` callback handles staged choices; `update({targets:[]})` clears the
focus on pause, disconnection or completion. `destroy()` removes it on teardown.
Both hidden template examples demonstrate the shared helper.
For non-target actions, native `present_context(prompt, actions, obstacles,
reduced_motion, protect=[])` accepts `{id,label,disabled?}` commands and emits
`action_pressed(id)`. Browser `update({context:true,prompt,actions,...})` uses
the constructor's `onAction(id)`. Unchanged commands preserve their input nodes.
Context-only prompts have no scrim and reserve no table or footer space. Modules
still validate commands, pause/disconnect locks and current snapshot revisions.
Browser replay controls can use `data-game-inline-action` inside an existing
action row to replace a normal action slot without a second replay footer.
Temporary collection/decision dialogs can opt into `game-scroll-dialog` with
`dialog-heading`, `dialog-body`, and `dialog-actions` children. Only the body
scrolls; headings and 44px actions remain reachable in short landscape views.
The template's hidden table-decision dialog demonstrates this structure.
`game-table-feedback` supplies a compact public thumbnail/text surface. Modules
own the public event key and lifetime; identical snapshots must not restart it,
and reconnection must not replay old events. Keep its footer space reserved.
Its shared 42-by-63-pixel image bounds and wrapping text work in every presentation,
including casino; only the party-table presentation adds its decorative surface.
Use a direct image and plain-text span/div, and `hidden` when no public event exists.
Use `GameRulesPanel.set_items([{title, detail, icon}])` on hosts and
`fit(width, maximum_height, compact, scale=1.0)` to fit its vertical, scrollable
list. Large table views can scale its text/icons without changing board fitting.
Icons use offline resource paths. An optional `section` on each item inserts a
heading when the section changes, so modules can distinguish house rules from
add-ons without creating a second list. Ungrouped items keep the original layout.
Compact mode keeps a focusable heading that
opens the same list; `layout_changed` lets a module reposition its overlay
without changing board centering. Browsers use a `details.game-rules-panel`
with an illustrated `summary` and `.game-rules-list` containing
`.game-rule-item` rows (icon, strong title, small detail); optional
`h3.game-rule-section` headings match the host's section labels. Set `is-compact` and
close it on compact layout entry, retaining the user's expansion until the
layout changes. For a modal list, use `dialog.game-dialog.game-rules-dialog` with
a heading, `.game-rules-panel` containing the list, and a Close button. This
shared layout scrolls the rules while keeping the heading and Close reachable
in short windows. Keep this supplementary panel outside private-hand targets and
leave the reserved board footer stable. Hidden template examples demonstrate
both variants. Existing `game-rule-strip` remains available for simpler rows.
When embedding the host panel in a shared phase dialog, use `INF` for its
maximum height so the dialog owns scrolling and Close stays outside the list.
For the richer finish, native `GameLook.draw_party_player` adds the shared
nine-patch sheen to `party_player_sheet`. Current-seat styling never adds a crown.
Pass `winner=true` as the final argument to `draw_table_avatar` to draw a confirmed
winner's crown after the avatar, or use `.is-winner` on a browser party badge.
`party_font` supplies the matching bold text; `draw_table_stats` accepts a final
`prominent=true` for larger white counts and card icons. `party_action` uses the
same font and rounded action surface. Icon-only actions center their artwork;
call `GameLook.center_button_contents(button)` after sizing an icon/text action
to keep both together as a centered group. The template wires a resizing example.
Browser modules call
`StarGamesTableUI.partySeat(element, identity_color)` when updating identity
and `partyAccent(color)` for readable colored text on dark public feedback.
These helpers preserve the public identity hue and contain no game state.
Party avatars inherit the contrast-safe seat fill, retaining their identity-colored
ring. Native party tables pass `contrast_background=true` as the fifth argument
to `draw_table_avatar`; other table presentations retain their existing default.
Use `StarGamesTableUI.updateAvatar(existing_avatar, player)` to restore a changed
color or pose without replacing a held control. For hands with hidden end stacks,
`GameLook.draw_party_hand_hint(canvas, target, direction, amount, disabled)` and
`StarGamesTableUI.handBrowse(button, direction, amount)` show the same small count
and chevron. Keep the full browse target at least 44px and let the module retain
its tap/hold/drag behavior. `game-table-waiting` supplies secondary turn text.
`GameLook.draw_party_card(canvas, texture, bounds, tint, depth, tabletop)` draws
optional layered edges and a subtle tabletop taper while retaining the caller's
card artwork and input rectangle. Browsers opt in with `game-table-card`,
`game-table-card-stack` and `game-table-card-tabletop`. Use these on the intended
card surface; retain module-owned hand transforms and movement locks.
Request native SVG faces through `RuntimeAssets.scalable_texture(path, size)` at
their displayed size. Retain a table's references so ordinary hand faces do not
compete with the shared bounded cache for enlarged readers.
`party_feedback_sheet` and `party_sheen` match `game-table-feedback`; native rich
feedback must use `set_text_parts` and browser names use literal text nodes.
The template demonstrates all opt-ins. Depth, glow and gradients remain static
under reduced motion; authoritative card movement and privacy are unchanged.
Host corner details accept a final `icon_only` argument with `top_right` to use
the shared `table-settings.svg` gear, accessible caption and existing modal flow.

### Public player icon choices

`StarGamesPlayerPicker(element, onSelect)` is an additive browser SDK component.
`setPlayers(publicPlayers, viewer)` fills a radio grid with the existing offline
lobby avatars, colors, poses and plain-text names, excluding the owner. Selection
starts empty (`selectedSeat == -1`); the callback reports the seat or `-1`. Use
the optional third constructor argument `"assembly"` for the same outlined
rounded busts as a public assembly roster; the default retains lobby poses. Use
`selectedSeat` only after an explicit Confirm and host-authoritative eligibility
validation. The picker owns presentation only, never connections or identity.
Arrow keys and Home/End select with roving focus; native button Enter/Space works.

Use `dialog.game-dialog.game-player-dialog` around the grid and shared action row.
The grid scrolls in short views, keeping the action buttons visible. Shared styles
supply sizing, focus and a selected check mark. Names stay plain text and controls
omit hover tooltips. `Games/_Template/controller` includes a two-player example;
Spyfall uses the same component for accusations and final votes.

### Persistent phase dialogs and urgent clocks

`GameScreen.add_phase_dialog()` returns `overlay`, `heading`, `body`, `actions`,
`scroll` and `panel`. The shared themed popup sizes to the viewport, scrolls its
body and keeps actions and Back to Games reachable. Modules own its visibility:
show for voting/results and hide on host restart or shutdown. Use plain text or
`set_text_parts` for names; keep rules and vote privacy in the module. The template
constructs a hidden example. Spyfall uses it without local centering overrides.

Phase dialogs reserve their vertical scrollbar gutter before wrapping content.
This keeps content-fitted card grids stable when their height is near the scroll
threshold, avoiding repeated width/height changes as the scrollbar appears.
While a phase dialog or modal Settings is open, the board's scroll chrome fades
out behind it. Its reserved gutter and board position remain unchanged.

Pass `true` to `add_phase_dialog(true)` to fit its height to the heading, body
and actions, avoiding empty space below short results. Wrapped content refits
automatically; long results still scroll within the same viewport limit while
actions remain visible. The default fixed-height behavior remains available.

Browser `.game-action-row` wraps shared buttons with one gap and no additional
button top margin. Use it for adjacent decisions and dialog actions; the template
and Spyfall demonstrate it.

`GameMotion.countdown(inner_label, reduced_motion)` plays one finite pulse.
Browser clocks use `.game-countdown`, `.game-danger-text` and add
`.game-countdown-tick` once per new second. Both device reduced-motion preferences
and `.has-reduced-motion` disable the browser pulse. Modules deduplicate ticks by
round/second and cancel movement and audio on pause, page hide and exit. Sounds
stay local, use the host Effects bus, and must be bundled as raw assets for phones.

### Placement and victory feedback

`GameSessionContext.reduced_motion` carries the host's saved preference (default
false for existing callers). The launcher supplies it before initialization.
Use `GameMotion.play(inner_visual, session.reduced_motion, placed, celebrate,
delay)` for finite pop/bounce feedback, and `GameMotion.reset(inner_visual)` on
reset or shutdown. Animate child artwork rather than a container or click target.
Browser equivalents are `.game-piece-pop`, `.game-piece-win`,
`.game-piece-pop-win`, and `.game-win-pulse` in `/styles.css`; all honor
`prefers-reduced-motion`. Keep a static result highlight with motion disabled.

Tic Tac Toe snapshots include `round_id` (an opaque board identifier) and
`winning_cells` (the union of completed winning lines). Presentation compares
snapshots: only new pieces and newly completed wins animate. Duplicate syncs,
refresh, and reconnect restore the board and gold tiles without replaying effects.
New rounds, replay, difficulty changes, and game exit clear old feedback. Draws
have no winning-cell celebration. These fields never authorize controller input.

Run `godot --headless --path . --script res://tests/tic_tac_toe_motion.gd` for
placement, duplicate snapshots, reset, winning-line, and reduced-motion regressions.


### Spectacular victory overlays

`GameCelebration` is an input-transparent shared host overlay. Place it above a
board inside the same `PanelContainer`; call `show_win(segments, headline, color,
animate)` with line endpoints normalized to the board, and `clear()` on reset or
shutdown. Animated wins sweep a golden strike, expand a ring, burst 64 stars and
confetti pieces, and reveal a gold banner. The burst ends after 2.8 seconds;
strikes persist until reset. The banner displays the supplied headline verbatim,
without adding decorations or a subtitle. With `animate == false` only static strikes appear.
Tic Tac Toe additionally sends `winning_lines` to preserve multiple simultaneous
lines. Duplicate snapshots never restart the overlay.

Browser pages load `/game-celebration.js` after the SDK and use
`new StarGamesCelebration(board)`, `.show(segments, headline, color, animate)`,
and `.clear()`. The board must establish relative positioning. Overlay styling
and motion live in `/styles.css`; the template includes the shared script.
Decorations ignore pointer input, are hidden from screen readers, and honor
reduced motion, including a preference change during playback. Keep the normal
status text accessible and keep navigation usable during the celebration.

### Illustrated board help and round summaries

Host board references can use `screen.add_corner_help(settings_button, callback)`
to put a 44px question-mark button immediately left of Settings. It follows the
shared corner layout and hides while modal Settings is open. Phone references
remain in the reachable controller toolbar. The template includes a hidden use.

`screen.add_score_counter_rows(card, icons, values=[], compact=false)` adds independently centered
icon/count rows inside a shared score card and returns their Labels. Update the
Labels literally from snapshots; hide a Label's parent row when a metric does not
apply. `compact=true` uses a three-column inventory grid with a neutral icon backing.
`screen.set_score_card_palette(card, ink, header_fill, edge)` pairs supplied frame
artwork with readable labels and header colors. Browser equivalents use
`game-score-tone-light` / `game-score-tone-dark` with matching `--game-score-art`,
and `game-piece-counts` containing `game-piece-count` icon/count rows. Preserve
the actual piece color and give each row an accessible piece name and count.
The helper owns spacing, icon dimensions and typography. Compact title art
uses the existing fourth `add_title_art` argument to leave more room for boards.

### Dragging board pieces

`GamePieceDrag` supplies native mouse/touch gestures without owning rules. Add the
Node, then call `configure(surface, callbacks)` with `hit_test(global_point)`
returning an index or -1, `can_start(index)`, `revision()` returning a stable
round/revision token, `make_preview(index)` returning a sized Control, and
`drop(from,to)` forwarding through the module's ordinary validated move method.
Optional `start(index)` and `end(index)` callbacks hide/restore static artwork.
Button handlers retain tap/keyboard selection and check `blocks_click()` to avoid
an extra click after a drag. The preview stays within the board drawing layer,
below shared modals. Changed state, lost eligibility, focus loss, canceled touch
and reflow cancel the gesture. Never move authoritative pieces while dragging.

Browsers load `/board-ui.js` and use `new StarGamesPieceDrag(surface, options)`.
Options are `hitTest(clientX,clientY)`, `canStart(index)`, `revision()`,
`createPreview(index)`, `onDrop(from,to)`, and optional `onStart`/`onEnd`. Return
only an inner visual with explicit dimensions; keep the input targets fixed.
`onDrop` validates legal endpoints before the usual SDK action. Call `validate()`
during snapshot rendering and `cancel()` when needed; canvas tap handlers can use
`blocksTap()` to suppress the release of a completed drag. Put `data-piece-drag`
on eligible touch targets to reserve that gesture while retaining scrolling on
empty areas of an enlarged board. Native and browser tests live in
`tests/board_piece_drag.gd` and `tests/board_piece_drag.mjs`, using synthetic boards.

### Public move previews

Use `GameMovePreview` for a public suggested move that leaves authoritative
pieces in place. Add it inside the board drawing layer, below shared modals, then
`configure(rect_for, make_visual)`. The callbacks return a global cell `Rect2`
and an independent inner `Control`. Call
`update_preview({key,from,to,path,piece}, paused, reduced_motion, restore)` on
snapshots. Each new key starts a demonstration along the cell-index path; an
unchanged key preserves its phase and landed ghost. An empty record clears it.
Pause freezes progress; reduced motion and refresh restoration place it directly
at the destination. `GameMovePreview.white_material()` makes textured artwork a
white ghost. `GameSelectionRing.color` can distinguish public guidance from the
default gold player selection without changing input targets.

Browsers load `/board-ui.js` and create
`new StarGamesMovePreview(parent, {rectFor,createVisual})`. Return viewport cell
rectangles and independent artwork, then call
`update(record, {paused,reduced,restore})`. The parent is a positioned board
layer. Call `refresh()` after a camera transform or geometry change and `clear()`
on exit. The shared `game-guide-ghost` class supplies white, noninteractive
artwork. Host snapshots own keys, routes and permitted piece identities; browser
previews never submit a move. Keep private state out of every descriptor.

### Illustrated references

Use `screen.add_illustrated_guide(caption, examples)` for an explicit illustrated
reference. Each example supplies literal `heading`, `detail`, an offline resource
`image`, and a text alternative in `description`. The returned phase-dialog
fields include `guide`, a `GameIllustratedGuide`; `guide.set_items(examples)`
retains nodes on unchanged updates. Close, Escape and outside dismissal leave the
board in place. Only the body scrolls. Connect the overlay's visibility to the
module's own pause policy; the shared component never pauses rules automatically.
Use `GameLook.help_control(button)` for the 44px question-mark action.

Browsers load `/board-ui.js` and create
`new StarGamesIllustratedGuide(main, {heading, onChange})`. Call `setItems` with
`{heading, detail, image, description}` entries using canonical offline URLs,
then `open(helpButton)` or `close()`. The shared dialog preserves reading position
on duplicate snapshots, keeps its Close action reachable and restores focus.
Static diagrams must agree with the active rules, including accepted house-rule
settings. Never make examples from hidden live state. The template includes a
hidden native/browser example and the real LAN server serves the shared script.

For a compact paged reference, pass a third `true` to
`add_illustrated_guide(caption, examples, true)`, or `{paged:true}` to the browser
constructor. Supply a literal `section` on each example. The shared component
provides section buttons, a topic selector, one illustrated lesson, page count
and Prev/Next navigation, with a colored title band and a fixed accessible **×**
on its right. Module `header_actions` appear immediately left of this close button.
Wide lessons place artwork beside text; narrow screens stack them. Short native
views use more of the screen, with Close/Escape returning to ordinary navigation.
Long individual lessons still scroll. Sections remember their last topic;
unchanged item arrays retain the current page and image nodes. Modules can place
existing host controls in returned `header_actions` (browser `headerActions`);
`GameLook.guide_toggle(button, enabled)` styles a compact header toggle using its
`settings_caption` metadata. Keep validation, saved preferences and pause policy
in the module. The template has hidden native/browser examples. Existing list
guides retain their layout unless they opt in.
Use `guide.reload_artwork()` on a native live skin refresh to reload the current
page's canonical image while retaining its topic and reading position.

An example may also supply `demonstration` with an offline `background`, optional
`aspect` ratio, `description`, `sprites:[{image,rect:[x,y,width,height],opacity?}]`
and `steps:[{caption?,duration?,reset?,moves:[{sprite,rect?,via?,opacity?,image?,fade?}]}]`.
Rectangles use normalized illustration coordinates; `sprite` is a zero-based
index and optional `via` rectangles show intermediate positions. A step moves
inner artwork with smooth easing, holds the result, then continues; the final
step loops to the initial picture. `reset:true` demonstrates an alternative move
from the original position. Captures and replacement images apply on arrival;
`fade:true` opts into gradual opacity for arrivals or non-capture effects.
The shared image button loops automatically; click, tap, Enter or Space pauses
or resumes at the current phase. Origin ghosts, outlined paths, arrowheads and
destination rings show each move, including intermediate `via` positions.
Keep instructions in the lesson's fixed `detail` and a stable accessible
`description`; per-step caption metadata does not change the displayed text.
The picture and its small play/pause indicator retain their dimensions across
steps. Paused illustrations show a red border; playback hides the border while
retaining keyboard operation and unchanged artwork brightness. These are independent
public illustrations, never live game snapshots.
Run `tests/board_feedback.gd` with a rendered Godot window to check illustration
brightness while focused, paused and resumed.

Call native `guide.set_reduced_motion(context.reduced_motion)` or browser
`guide.setReducedMotion(host_reduced_motion)` when state updates. Reduced motion
keeps the ordinary annotated `image`; device preferences also apply in browsers.
Hidden/closed references do not advance. Unchanged items preserve the current
animation, and changing topics replaces only its demonstration. The browser
constructor's optional `assetUrl(path)` callback applies the usual pinned theme
revision to all nested illustration media. `GameGuideDemonstration` owns native
presentation, and the browser counterpart is included in `/board-ui.js`.
The template includes hidden public animation examples. Existing static guides
need no additional data and retain their behavior.

`GamePieceTray` and browser `StarGamesPieceTray(parent,onSelect)` provide a compact
five-slot reserve with a caption, contained icons, counts and selected feedback.
Native `set_items(items,selected,title)` uses `{key,label,texture,count,enabled}`;
browser `update(items,selected,title)` uses `image` instead of `texture`.
They preserve their buttons on updates, show disabled zero counts, wrap short
layouts and retain 44px targets. Native `piece_selected(key)` and browser
`onSelect(key)` forward to the module's ordinary validated handler. Supply only
permitted public/owner stock and accepted legal choices; the component does not
validate a game, submit a move or change inventory. Hidden template examples
show both APIs. Bughouse and Crazyhouse share this presentation locally.

`GameRoundResults.set_results(entries)` renders public round metrics, literal
names and a winner crown in responsive player cards. Each entry contains
`display_name`, `color`, `winner` and `metrics:[{label,value}]`. Put the component
inside a shared phase dialog and the existing replay Button inside its fixed
actions. Modules own result eligibility, awards, duration, visibility and the
single replay action. The component calculates no scores and preserves its nodes
when entries are unchanged. Filter all data before supplying it.

The browser counterpart is `new StarGamesRoundResults(main, replayButton,
{onChange})`. `update({key,heading,summary,players}, ready)` opens a new result once,
with the same entry schema. Wait for authoritative and local movement to settle.
Use a stable result key, `reset()` on a new board and `open()` from a visible
Results action after View Board. The existing replay element is moved into the
fixed action row; give it `data-game-inline-action` so the SDK does not impose a
board-width limit on the dialog. All statistics remain host-authoritative.

`screen.set_score_card_current_game(card)` hides session totals and decorative
win artwork while keeping the existing identity, active-turn and content hooks.
Populate content with current-board counters and feedback. Apply compact-card
sizing before this opt-in; pass a second `true` for dense multi-seat name rows. Browser cards use `game-current-stats`; compact
session-style progress rows can use `game-current-game`. `GameLook.board_action`
and browser `game-board-ui`/`game-board-tools` provide matching board utilities
and a brass primary action without changing other presentations. These hooks are
shown in the template. `tests/board_feedback.gd` checks native components;
`tests/network_smoke.gd` checks the actual shared script route.

For counters directly beneath a name/side identity, pass a third `true` to
`set_score_card_current_game(card, compact, true)`. This removes reserved name
height and reduces content spacing without shrinking the chosen name font.
Hide empty feedback Labels. Browser cards add `game-tight-identity`, put the
side in a `span.game-score-side` inside the name paragraph, and hide the complete
`game-score-status` row when both feedback and clock are absent. Keep necessary
check, disconnect and result feedback; the active card can retain its turn glow.

`screen.set_score_card_artwork(card, texture)` replaces a score frame while
preserving its safe content insets, slice geometry, identity and input nodes.
Use artwork matching the chosen presentation's slice contract (32px for ledger),
with a light interior for ledger ink. The browser ledger accepts
`--game-score-art:url("/game/<id>/art/player-panel.svg")`. Reload these canonical
assets with the pinned theme revision after a live skin change. Both template
views demonstrate the hooks; omitted artwork retains the shared frame.

Individual browser player sections can add `game-player-panel` to their shared
`game-score-card` presentation. Use `game-ornate` for individually framed progress
cards, including a `game-score-identity` row and `game-score-detail` counter.
These panels omit the identity-colored vertical name rule. Toggle
`game-turn-glow` on the full current player's panel from authoritative state;
it breathes without changing layout. The native counterpart is
`screen.set_score_card_turn_glow(card, active, reduced_motion)`. Both retain a
static highlight with reduced motion. Set browser `has-reduced-motion` on the
body for the host's preference; browser media preferences are also respected.
These opt-ins keep the same turn treatment across board modes while existing
theme variables supply their own artwork. Hidden template examples show both.

### Checkers example

`Games/checkers/regular` keeps legal moves, capture chains, promotion, automatic draws
and bounded AI search in its rules module. Its host and phones use shared centered
boards, current-game ledger cards, settings forms, illustrated references and
round results. The Default board uses offline wood squares and raised checker
art, with stacked crowned kings. Source originals remain under `asset/checkers/`.

Force Jump defaults on. Turning it off makes starting a capture optional; a
started chain always finishes with the same piece. Host changes between chains
preserve the board, advance its revision and cancel stale AI work. Snapshots
include `force_jump`, `legal_moves`, `forced_from`, `last_move` and `counts`.
Selections and hints are presentation state; every submitted move is validated
against sender, seat, revision, turn, pause and movement locks. The second phone
rotates its presentation without changing authoritative square indexes.

Regular Checkers, Draughts and Alquerque use an optional **Game Clock**, off by
default, giving each player a total allowance. The first legal move starts it;
a multiple jump keeps charging the same player. Three-, five- and ten-minute
presets plus Custom cover 0.1 to 1440 minutes. Accepted live clock changes restart
the current board while retaining completed internal session history; preparing
a time while the clock is off does not restart play. Host Settings and host help
pause input, AI, clocks, movement and sound. Disconnects freeze play. Browser clock
interpolation is display-only; host monotonic time alone decides expiry.

Player cards show pieces remaining (including kings), the king subset, active
turn/capture feedback and the optional clock. Session win/loss totals are omitted
from these views. The question-mark action opens mode-specific diagrams and
instructions outside Settings, including on a solo host. Browser help is local.
Host help sits left of the top-right Settings action; compact matching title
slots leave more room for centered boards. Counter rows center each icon/count
group independently. Alquerque uses circular selection, guidance and focus cues;
optional last-move squares are the only tinted rectangular cell backgrounds.
For a drawn title that fills the available header without reducing the board,
use `add_title_art(texture, height, false, true, true, true)`. The final optional
`above_board` flag fits the independent artwork between the navigation row and
the board while retaining the existing compact layout slot and shared centering.
The default remains unchanged for other title presentations.
The how-to-play guide covers the game rules without a Teaching mode section.
Phones use larger illustrated titles, independent top-right Help and directly
playable centered boards. No mode offers Enlarge or an enlargement dialog.

All four modes offer saved **Guided gameplay**, off by default. Enabling it shows
eligible pieces/marbles and legal destinations for a selected piece on host and
phones. Selection and rule validation remain available with
guidance off. Explicit teaching hints still mark their requested suggestion.
Changing guidance preserves the board, clocks and revision; snapshots carry the
accepted `guided_gameplay` value, including after reconnection.

All four modes also save **Last Move Indicator**, off by default. It marks both
endpoints of the previous real move, including Alquerque's translucent squares.
It is independent of guidance and updates host and phones without restarting a
board or changing its revision. Snapshots include `last_move_indicator`.
Every mode uses individually themed player panels with a breathing turn glow on
the host. Phones highlight only their own name during their turn; complete stats
panels and opposing names do not receive turn highlights. Chinese Checkers
separates each player's progress card.

Multiplayer hosts can manually guide the current human phone seat by clicking a
legal source and then a legal destination. Public `host_guide:{from,to,seat,key,path,piece}`
contains presentation only; `to:-1` shows that source's legal destinations until
the host picks one. Host and phones use white guide cues, distinct from the
player's gold selection. Each host choice gets a new key and animates a white
ghost along the chosen route. It stays at the destination through duplicate
syncs; pauses/disconnects freeze it and reconnect restores it settled. This works
independently of `guided_gameplay`. The player still submits the real move
through ordinary seat/revision validation. Guidance never edits a board, revision,
clock allowance, score or history. Clicking the source again clears it;
new choices replace it and real moves/resets invalidate it. Computer turns cannot
be manually guided; a participating host retains normal control of their own turn.

Regular Checkers, Draughts and Alquerque expose **Force Jump**, on by default.
Turning it off permits declining a capture with a legal ordinary move. A started
capture chain remains compulsory; Draughts still requires a maximum-length route
when taking a capture. Changes are rejected during a chain, preserve the board,
advance its revision and invalidate cached legal/AI work. Guides and AI follow
the accepted setting. Each mode saves this preference independently.

After movement settles, a shared results dialog shows the winner or draw reason,
active duration, turns, captures, kings crowned and longest capture chain.
Duration starts at the first accepted move and excludes host help, Settings and
disconnected pauses. Duplicate snapshots preserve reading position. View Board
retains a Results action; the single Play Again resets round facts, alternates
starters and preserves internal session history. Draws award nothing. A decisive
two-phone board reports one result per player and one saved point to its winner;
host and computer play remains practice. No first-to-two match is introduced.

Teaching mode is a saved per-mode preference, available only with one human and
computer opponents. It uses an Easy training opponent, host-selected legal hints
with a short explanation, and Take Back before a board finishes. A bounded
module-owned stack records the position before each human turn; undo restores
that complete turn and any computer replies, clocks, draw-detection state and
round statistics. Revisions advance and old motion, hints and queued AI are
cancelled. Jump chains use one checkpoint. Checkpoints are transient, never
preferences or public snapshots. One-phone learners use the same validated SDK
actions; multiplayer and unadmitted/stale commands cannot enable coaching.

Moves and capture removal animate inner artwork, never input targets. Premature
placement is discarded while the host or local movement is active. Host pause
preserves the current phase; refresh/reconnection restores authoritative state.
Traveling pieces and capture ghosts stay inside the board's drawing layer,
under shared settings/help/results overlays, including when paused mid-animation.
All native boards and the three two-seat phone boards accept both
select-then-place and dragging to a legal destination. Chinese Checkers phones
use tap/keyboard placement and reserve dragging for their map camera. A piece
drag submits a single ordinary move; compulsory chains
still continue with the same piece, and Chinese Checkers resolves a legal route
to the dropped endpoint. Illegal, outside, paused or stale drops restore the piece.
The original title sources remain local alongside the generated Draughts,
Alquerque and revised Chinese Checkers PNGs; `asset/checkers-collection/title-polish/`
records their exact built-in image-generation prompts and source copies.
Reduced motion retains static pieces, crowns and feedback. Audio stays on the
host Effects bus and no new skin selector is added.

Run `tests/checkers.gd`, `tests/checkers_motion.gd`, rendered
`tests/checkers_visual.gd`, then `node tests/checkers_controller.mjs`. Family
coverage adds `tests/checkers_polish.gd`, rendered
`tests/checkers_polish_visual.gd`, then `node tests/checkers_polish_controller.mjs`.
All playable modules, artwork and dependent tests stay local.

### Checkers collection, Draughts, Alquerque and Chinese Checkers

The local Checkers entry uses `settings_variants` to open the remembered mode
directly, with no title/selection splash. Its host Settings switches regular
`checkers`, `chinese-checkers`, `draughts` and `alquerque`, replacing the background,
theme, board, rules and phone controls together. Each keeps its original ID,
preferences, saved standings and player limit. Switching abandons the current
board without results and retains completed per-mode session wins/history until
exit. Back opens Games directly. With 3–6 connected phones, opening Checkers
automatically selects Chinese Checkers regardless of the last selected mode;
two-player modes stay visible and disabled. One/two-phone parties use their
remembered mode. Automatic selection does not overwrite the saved preference.
An offline admitted member must reconnect before switching modes.

`Games/checkers/draughts` implements International Draughts: 100 squares, twenty men per
side, backward captures by men, compulsory maximum captures, end-of-turn promotion
and captured pieces that remain blocking until the chain finishes. Flying Kings
defaults on; disabling it is an explicit short-king house rule. That accepted,
saved host change restarts the board while retaining completed wins/history.
Threefold repetition, the 25-move king-only limit and reduced king-endgame limits
draw automatically. Its emerald/ivory board and tournament salon use shared royal
chrome. Rule details and the FMJD reference are in its local README.

`Games/checkers/alquerque` uses twelve pieces per side on twenty-five connected points.
The modern all-direction rules require captures and complete jump chains, permit
either capture route and have no kings. It wins by capture or blockade; repetition
and a documented no-capture limit draw. Its stone board, ivory/terracotta pieces
and Andalusian courtyard use shared garden chrome. The local README explicitly
distinguishes this reconstruction from other Alquerque variants.

Both new two-seat modules begin with the template layout and reuse regular
Checkers' session/controller integration through local family hooks, with separate
rules and artwork in each module. Solo and one-phone games can use a computer;
only decisive two-phone boards update saved standings. Replay alternates starters.
Settings and host help pause clocks, AI and movement. Disconnects preserve the
board and pause play. The host and phones reject
placement until their movement settles; refresh restores authoritative state.
Phone boards retain direct tap, keyboard and piece-drag input at fitted sizes,
without an enlargement target or dialog. Backgrounds use extensionless
`art/background`, with protected Default packs and local source originals/prompts.
Local checks are `tests/checkers_variants.gd`, `checkers_variants_motion.gd`,
`checkers_variants_network.gd`, `checkers_variants_autoplay.gd`, rendered
`checkers_variants_visual.gd`, then `node tests/checkers_variants_controller.mjs`.

`Games/checkers/chinese-checkers` separates its 121-hole star rules, board presentation
and session/controller integration. It supports 2-6 seats, ten marbles each,
one adjacent step or a host-validated chain of jumps without captures. Choosing
a highlighted endpoint completes the whole route. Two/three/four/six-seat
arrangements follow the [Winning Moves rules](https://winning-moves.com/images/ChineseCheckers_Rules.pdf).
The optional five-seat arrangement leaves one point empty, giving the player
opposite it an advantage. A blocked seat passes; three repeated positions draw.
One full target is one immediate win. Replay rotates starters and preserves
session wins/history. Only an all-phone table changes saved standings.

Host preferences stage total seats, computer count, host participation, bounded
AI difficulty and the optional turn timer until Apply. The timer defaults off
with one minute per turn; expiration passes to the next legal seat without
moving a marble, awarding a win or counting toward repetition draws. Disconnects
and marble movement freeze the countdown. Timer edits remain available during
a disconnect. Apply restarts the board and preserves completed wins by identity.
Accepted preferences use the existing settings API. Applying abandons the board
without results; replay keeps the lineup and timer. Disconnects pause seated
humans without substituting computers; extra
phones are spectators. Snapshots omit profile metadata and reconnect tokens.

Both views inherit shared royal controls, selection rings and celebrations.
Hosts use a larger shared centered board, compact current-game cards, matching
numbered identity-color tokens, and a static gold name highlight for the current seat.
Ordinary host turn plaques are omitted.
Phones keep matching numbered color tokens and current-game home progress, turn
feedback and countdowns below the board through the SDK's measured footer. Routine
connected captions and the ordinary top turn plaque are omitted. Question-mark help on host and phones opens an illustrated, mode-specific guide;
phones use the same shared view-only camera as CATAN: drag to pan, pinch/scroll
to zoom, +/- or arrows to navigate, and Home to fit. An ordinary measured anchor
keeps the initial star centered; the painting/input canvas fills the screen so
zoomed artwork can extend beyond that anchor. Targets remain 44px while artwork
scales. Tap a marble then its legal endpoint; keyboard hole buttons also work.
Camera gestures never move marbles. Zoom/pan survive snapshots, reading help and
resize; a new board fits again. Navigation cancels held gestures. Reduced motion
settles marbles immediately; other moves lock input until host and local motion
finish. Duplicate syncs preserve movement, while reconnect restores settled art.
Chinese Checkers keeps its lantern-lit garden. Each mode uses its extensionless background
stem and the shared player. Chinese Checkers uses a generated transparent title
PNG at the same host title setting as Regular Checkers, with `game-title-prominent`
on phones for a larger responsive heading. Original images and exact
prompts remain in `asset/checkers-collection/` and `asset/chinese-checkers/`.
The single Checkers entry retains its square checker-king/star thumbnail in
both List and Icons views. The earlier library background and preview artwork
remain available locally as source history.

Local checks: `tests/chinese_checkers.gd`, `tests/chinese_checkers_motion.gd`,
`tests/chinese_checkers_network.gd`, rendered `tests/chinese_checkers_visual.gd`,
and `node tests/chinese_checkers_controller.mjs` (after the rendered fixtures).
Regular Checkers remains covered by `tests/checkers.gd` and
`tests/checkers_motion.gd`. No playable module or dependent test is published.

### Chess example

`Games/chess/classic` follows the shared template and session modes, keeping rules in
`host/rules.gd`, bounded computer search on an isolated worker, and piece
movement in module-owned host/browser scripts. Signed piece codes represent
White (positive) and Black (negative). Authoritative indexes are always a8..h1;
the black controller changes visual order only. Snapshots contain legal moves,
promotion choices, current colors, last move (including the rook for castling),
guidance, clocks, result reason, session wins and history. Input validates admitted
identity, color, turn, integer values, revision and legal moves. Public player
snapshots omit profile IDs and reconnect tokens.

`GameBoardRotation.configure(surface, pieces, lettering)` supports a cosmetic
host quarter-turn after applying the final presentation orientation. Call
`play(reduced_motion)` to turn the board artwork into place while keeping
supplied inner pieces upright and fading frame lettering back in. Corners stay
inside the fitted square, and zoomed map pivots are restored on finish. It preserves
layout positions and authoritative state. Call `finish()` before accepted
movement, reset or exit; resizing also settles it. Use `busy` only for host view
controls, never for phone gameplay locks. The template has a hidden example.

Playing hosts likewise face their own army after every replay; Free for All
hosts follow their current home edge, and solo Bughouse faces both host and partner.
A public multiplayer host's **Rotate Board** cycles its display clockwise in
90-degree animated steps, with White at the bottom initially. Reduced motion
switches immediately. Keep this view state local
to the host: reorder presentation cells and frame labels while retaining upright
artwork, canonical input bindings, phone perspectives, movement phases and all
authoritative state. The manual action is absent for a participating host.

Chess uses the shared centered board composition, compact illustrated heading,
current-game ivory ledgers, host panel turn glow and fitted phone board with
bottom stats. Phones highlight only their own name during their turn, without
highlighting complete stats panels or opposing names.
Textured wood squares retain its sculpted ivory/ebony pieces and
royal study. Panels show names, White/Black identity, six remaining-piece counts,
check/disconnect feedback and optional clocks, without session win boxes,
Untimed or the ordinary top status banner. Phones use `game-dense-counters` to
retain six metrics on small screens. Tap, keyboard and shared piece dragging all
use the same validated move path. Illustrated promotion buttons retain an
explicit Choose Piece action after View Board.

Host Settings uses the shared grouped form beside music, with difficulty,
opponent, live Skin, clock presets/custom minutes and Guided gameplay.
The separate question-mark action opens fourteen illustrated tutorial pages on
host and phones, grouped into Piece Moves, Rules & Tactics and Playing.
The colored **Tutorial** header holds a host-only **Tutorial Mode: On/Off** toggle in its
top-right corner for eligible solo/computer sessions, retaining the existing
`teaching_enabled` preference. Diagrams have compact square bounds; check/king
safety and planning are separate from the six piece-movement lessons. An adjacent
**×** closes the guide. Every illustration has an independent looping move
demonstration with movement paths and tap-to-pause playback. Lesson text stays
fixed, and reduced motion retains an annotated static diagram.
Settings keeps input, AI, clocks, duration, movement and sounds running while
the host edits preferences. Host Help and Coach retain their pause policy;
phone Help is local.
Session & History, move-history, draw-claim/offer and resignation controls remain
omitted. The internal move history still supports clocks and draw detection.

Participants swap colors on replay while their wins remain attached to the same
identity; White always moves first. A completed board is one game. Draws award no
win and only decisive two-phone boards update saved points/results. Accepted
clock, opponent and normal difficulty changes restart the current board,
canceling workers, promotion choices and motion while preserving completed wins
and unchanged preferences. Clocks reset to the accepted allowance. Preparing
minutes while the clock is off preserves the board. Guided gameplay (saved under
the existing `guidance` key, default on) bundles piece/destination guides,
coordinates and last-move highlights into one setting for all five modes.
Old independent coordinate/last-move keys are ignored. Changing this bundle
preserves the board, clocks and revision. Coordinates use flat inlay lettering
in the frame's material channel, without badges, borders or text shadows.
The clock is off by default and starts after the first legal move. It uses host
monotonic time, keeps running through promotion and computer thinking, and
freezes on host Help/Coach or any admitted-player disconnect. Browser
countdown interpolation is display-only; the host alone decides timeout results.

Rules follow the [FIDE Laws of Chess](https://handbook.fide.com/chapter/e012023)
for legal movement, promotion, castling, en passant, checkmate, stalemate, and
timeout with standard mating-material detection. Fivefold/75-move draws are
automatic and checkmate takes precedence. The rules library retains claim and
resignation helpers, but game sessions do not expose them. Host-only Teaching
mode is available with one human against the computer, including a one-phone
learner. It uses Easy without replacing saved normal difficulty. A short lesson
appears automatically each turn; selecting a piece explains its movement and
legal destinations, including blocked pieces. Teaching forces the complete
guidance bundle on while active; leaving it restores the saved normal choice.
Accepted moves and computer replies get literal
explanations. A compact lesson stays visible; Coach expands the full text and
offers an optional Show Example with a bounded legal suggestion. The host Coach
pauses play while reading; phone Coach is local like phone Help. Short landscape
phones reuse the shared toolbar relocation beside the centered board. Teaching
phones opt into the existing compact heading to retain board space.
The module-owned public-position coach adds concrete plans and inspected moves
to avoid to the full lesson and selected-piece explanation. A bounded analysis
runs once per revision; repeated snapshots preserve it. Suggestions favor verified
mate, favorable captures, development, castling and promotion without detected
immediate losses. If only risky options were inspected, an example explicitly
states its remaining threat. Uninspected moves are never labelled safe.
Before a move that permits immediate mate, loses a pawn/piece, allows an opposing
promotion or leaves another piece exposed, a host-generated review explains the
legal reply and offers another checked idea when available. Try Another Move and
Play This Move preserve the learner's choice, including intentional sacrifices.
These short reply/recapture checks are not a complete engine search or a promise
of a win. Confirmations validate the admitted learner and current host-held
move/revision; client approval flags cannot bypass review. Settings/disconnects
hide the review and reconnection restores it. Take Back restores the previous
human move and computer reply.
Up to 64 transient checkpoints restore castling/en-passant rights, repetition,
halfmove state, clocks and round facts, advance revision and cancel stale work.
Coaching follows the human's color on replay; multiplayer cannot enable it.
The public host can also suggest a phone player's legal move through the shared
white ghost preview, independently of guidance. This never changes a real piece,
revision or result; pauses freeze it and reconnect restores it settled.

After movement settles, shared Chess Results displays winner/draw reason,
active duration, moves, captures, checks, promotions, castles and session wins.
View Board leaves Results reachable; one Play Again remains outside scrolling
statistics. Duplicate snapshots preserve result nodes and reading position.
The live shared skin selector offers Default and editor-made packs. Marble Court
is retired; existing saved selections fall back to Default. Traveling pieces use
the board's ordinary drawing layer so Settings/Help remain above paused movement.
Canonical revisioned artwork changes preserve controls, selections, rules,
clocks, movement and open help/results. Cosmetic packs never determine rules.
The castle scenery uses an extensionless
background stem and all artwork/audio stays offline. `tests/chess.gd` includes
published move-tree fixtures plus rules, clocks and session checks;
`tests/chess_motion.gd` checks movement and worker cancellation;
`tests/chess_polish.gd` checks coaching, pauses, undo and live cosmetics;
`tests/chess_network.gd` checks real LAN routing, reconnect, scoring and media.
Run rendered `tests/chess_visual.gd` before `node tests/chess_controller.mjs` for
host-generated browser fixtures, portrait/landscape, small phones, the portrait
frame, help/results/promotion, gestures and reduced motion. Detailed behavior
and commands live in the local module README; playable content remains local.

The local Chess collection uses the same `settings_variants` flow as Checkers.
Its standalone children retain `chess`, `chess960`, `crazyhouse`, `bughouse` and
`chess-free-for-all` as stable IDs. One menu entry selects an eligible remembered
child: solo hosts can select all five modes; one/two-phone sessions use the two-seat
modes, and three/four phones use Bughouse or Free for All. Solo expansions use the
existing `solo_profile` for the host and three module-owned computers. Three humans
receive a computer fourth seat without changing the launcher roster. AI games
remain practice across reconnect, replay and mode switches; four-human completed games retain saved
standings. Worker replies validate the current seat, board ticket, pause and
movement locks. Solo hosts use shared piece dragging, a persistent reserve tray and explicit
promotion choices; a dismissed promotion remains reachable through Choose Piece.
The worker cycles eligible computers fairly across both Bughouse boards and checks
each reply against its own board, so another board's new turn cannot cancel it.
Disconnected humans keep their seats. Each child owns its protected Default skin,
extensionless background and title.
Two-seat Chess variants and Bughouse keep Classic's ivory/ebony sculptures.
Free for All uses White, Black, Red and Blue pieces with distinct base shapes in
both Default and Chibi; Fantasy is retired. Default adds red/blue vector finishes,
and Chibi keeps original 512px PNG cells with pre-rendered static guides. Avoid
repeating full-size bitmaps in SVG compositions: this multiplies decoding and
validation work. Native zoom prepares `RuntimeAssets.scalable_texture` vectors
for the supported zoom range once per fitted size/skin, retains those references,
and paints glyphs at their displayed size. Reuse square styles and index legal
feedback once per snapshot instead of rebuilding every control style. Browser
artwork uses actual zoomed layout dimensions
with the existing camera callback; fixed-size input targets remain independent.
Distinct material boards and player frames match each mode's scenery:
astronomical inlays, alchemist details, linked brass or kingdom
crests. Tight name/side rows lead directly into current-board counts; turn glows
replace routine turn text on host and phones.
Two-seat children reuse Chess's presentation and variant-aware rules; the
four-seat children share the family lifecycle while keeping independent rules.

Chess960 uses king-to-original-rook input to disambiguate every castling
arrangement, including a stationary king or rook. Crazyhouse pockets and promoted
piece provenance belong to the host position, repetition identity and computer
search. Bughouse uses a host-issued ticket per board so an unrelated board move
does not invalidate a valid command. Adding captured stock changes its partner
board's ticket. Both boards share pause/results lifecycle; one team result ends
the complete game. Free for All rotates four armies on a 160-square cross board
and removes an army on checkmate, stalemate or a flag. The last surviving king
wins; eliminated phones spectate. Host and phones reuse CATAN's shared board
camera and full-screen canvas: drag pans, scroll/pinch zooms, and Home fits.
Tap a piece then its destination to play; map gestures never submit a move.
Keep the fitted anchor and fixed navigation/player controls separate from the
moving artwork. Snapshots, help/settings, resize and reconnect retain the view;
a fresh board restores its fit.

Local coverage adds `tests/chess_variants.gd`, `chess_three_players.gd`,
`chess_solo_variants.gd`, `chess_variants_motion.gd`,
`chess_variants_autoplay.gd`, `chess_variants_network.gd`, rendered
`chess_variants_visual.gd`, then `node tests/chess_variants_controller.mjs`.
The collection README documents the explicit variant draw, replay and clock
policies and links the rule authorities. Playable modules, source artwork/prompts
and dependent tests remain outside the public repository.

### UNO example

UNO's host-only Gamemode selector uses the shared inline choice control and staged
Apply flow. Snapshots expose `gamemode` (`classic` or `flip`), `side` and active
`colors`. Applying a new mode rebuilds the deck without clearing completed
session wins/history; replay preserves the mode and card identities.

Flip pairs complete light and shuffled dark face lists once into 112 fixed
identities. Pairs remain host-only and survive flips and replay; active faces use
the same card IDs. Each new hand resets to light before resolving its opening
card, including an opening Flip. Both sides have two copies of 1–9 per color,
two copies per colored action, four Wilds and four penalizing Wilds. Light uses
Draw One/Skip/Reverse/Flip and Wild Draw Two; dark uses Draw Five/Skip Everyone/
Reverse/Flip and Wild Draw Color. Flip reverses both entire piles after switching
faces, putting the played Flip at the discard's bottom. Revealed actions do not
execute; a revealed Wild uses `phase == "flip_color"`, lets the flipper choose an
active color, then continues from the next seat. Flip preserves turn direction.

The owner's `hand` includes its active faces and `opposite` faces. Public `backs`
and `deck_back` expose visible inactive artwork without card IDs or pair metadata;
active opposing hands and stock order remain private. Draw motion may carry
these inactive `backs`, never drawn active faces. Flip motion adds `kind == "flip"`
after the played-card flight. Host and local controller movement both lock input;
refresh restores settled active-side art. Dark faces use black borders and local
`flip-dark-*` vector artwork. Wild selectors, labels, arrow colors and AI use the
active palette, with the same shared UI and connection lifecycle.

Flip Wild draw cards require no other held card of the active color. There is no
bluff, challenge or acceptance flow. Wild Draw Color uses `pending_color`, draws
through the first matching-color card (inclusive), and skips the recipient. If
available stock runs out, the penalty retains the drawn cards and resolves without
looping. Final penalties precede the same one-hand win as Classic. Optional numeric
stacking permits matching kinds (+1/+1, Wild +2/Wild +2, +5/+5); Draw Color pays
immediately. The 7-0 option applies only sevens in this zero-free deck. Jump-ins,
Draw Until Play and Force Play use active faces. AI gets only its own hand and
public information, including its own opposite faces for Flip decisions.

Run `tests/uno_flip.gd` for composition, pile orientation, actions, penalties,
privacy, all AI difficulties and staged settings; `tests/uno_flip_network.gd` for
real sockets, reconnection, navigation and offline assets; and
`tests/uno_flip_visual.gd` without headless mode for native captures.
`tests/uno_controller.mjs` covers both modes in portrait, landscape, tablet,
desktop, small-screen and reduced-motion fixtures.

### UNO No Mercy

No Mercy uses the base 168-card UNO Show ’em No Mercy deck. The official
[Mattel instruction sheet](https://service.mattel.com/instruction_sheets/HVW18-Eng.pdf)
defines its actions and core rules. Stack a +2, colored +4, Wild Reverse +4,
+6, or +10 with an equal or higher draw value than the last card played,
regardless of color. Discard All removes every held card of its color and keeps
the action on top. Skip Everyone grants another turn. Sevens swap hands and
zeros pass hands in the current direction when 7-0 is enabled.

Color Roulette asks the recipient to choose a color, then draws through the
first non-Wild card of that color and skips the recipient. Refresh restores
the same pending choice. With Mercy enabled, reaching 25 cards immediately
eliminates the seat; that hand is set aside until the stock needs recycling.
Eliminated seats remain visible as spectators with OUT labels, cannot act,
and are skipped for turns, skips and hand transfers. Their disconnection does
not pause survivors. With two survivors, Reverse grants another turn; Wild
Reverse +4 targets its sender, who may stack it back to the opponent.

Emptying a hand or being the last survivor awards exactly one win. A final
7 or 0 wins before transferring hands. Play Again restores every seat and keeps
session wins and the applied settings. Mercy can be switched off, allowing larger
hands. Jump-Ins and Force Play are optional and off by default as configured for
this digital mode; with Force Play off, Draw Til Play stops at the first playable
draw for the existing Play/Keep choice. UNO can be declared before Discard All
reduces a larger hand to one card. Rule changes stay pending until Apply, which
abandons the current hand and starts a fresh seven-card deal without awarding a
result.

Run `tests/uno_no_mercy.gd` for deck composition, actions, elimination,
live-seat order, all AI difficulties and mode defaults/restarts;
`tests/uno_no_mercy_network.gd` for real sockets, privacy, roulette reconnect,
offline artwork and clean exits; and `tests/uno_no_mercy_visual.gd` with a
rendered window for native portrait/landscape captures. The shared
`node tests/uno_controller.mjs` fixtures cover all three modes.

`Games/uno` uses the same template, `GameScreen`, `BaseGame.send_state`, controller
SDK and launcher navigation. Its manifest admits 1–6 humans; module-owned AI seats
fill tables below four without changing the launcher roster. Zero-phone sessions
use `solo_profile` as a host-controlled seat. With phones, the host view is public.
Rules live in `host/rules.gd`; host table drawing and browser card layout are
separate presentation layers. Card faces and backs are bundled vector artwork.
`card_art_prefix` selects the dedicated `no-mercy-*` set for faces, chosen Wilds
and backs; explicit color decisions use matching `*-picker` art with the existing
sector geometry. Classic and Flip keep their original assets. Presentation sorts
hand copies by active palette, ascending number/action type, and stable card ID,
with Wilds last. This never reorders authoritative hands or changes drawn IDs
or Flip pairs. New draws, transfers, side changes and reconnects all sort again.

Snapshots include only the recipient's hand, public card counts, discard,
chosen color, direction, turn, legal card IDs and phase. Public snapshots have
`viewer == -1` and an empty hand; controllers ignore these when rendering their
private view. Other hands, drawn card identities, deck order, profile metadata
and reconnect secrets never appear in public or opponent snapshots. AI decisions
accept only an own-hand view. Every action checks sender, revision, phase and turn;
UNO declarations are separate revision-validated actions before playing the
penultimate card. Input during movement is discarded. Initial sync and reconnection restore
settled art without replaying movement. Disconnects freeze all gameplay and AI.

Draw Two and Draw Four accumulate `pending_draw`. While a penalty is pending,
only the same plus kind may be stacked (+2 on +2, +4 on +4), or the full total may be drawn;
receiving it skips the turn and clears the counter. An opening Draw Two also
starts a stack. The host automatically draws the penalty if its recipient has
no legal plus card; only a recipient who could stack has the draw/keep choice.
Automatic draws follow the played card's landing and retain the host/local lock.
A final draw card settles the entire pending penalty before
recording the winner. Draw Four has no challenge or acceptance phase.
Public `options` exposes Allow Stacking, Allow 7-0 Rule, Allow Jump-ins,
Draw Until Play, Force Play and Allow Mercy. Classic and Flip default off;
No Mercy defaults Stacking, 7-0, Draw Until Play and Mercy on, with Jump-Ins and
Force Play off. Mode changes reset staged options to the new mode defaults. Only native host controls
can change these. Edits, Gamemode and AI difficulty are staged locally until Apply; snapshots
continue to expose the active options. Apply cancels pending actions, choices,
movement, audio and celebrations, abandons the hand without scoring, and starts
a new shuffle/deal with a new revision. Completed wins/history remain and replay
preserves the applied options. Pauses disable editing and Apply.
Disabling stacking makes every penalty automatic, including an opening +2.
With 7-0 enabled, `phase == "swap"` blocks ordinary actions until `swap_seat`
chooses an opponent through a validated `swap` action. `swap_targets` appears
only in that owner's snapshot. Zero rotates entire hands through `next_seat`
in the current direction. Empty-hand wins are checked after the transfer.
Count-only `hand` flights identify source/target seats and `hand_count` without
revealing active faces; Flip may include publicly visible inactive `backs` without
IDs. `motion_timeline` assigns `start`/`duration` in seconds: all consecutive hand
transfers share one 0.72-second interval after preceding played/drawn cards. Both
Seven exchange fans and every Zero rotation fan move simultaneously. Host input
and result/audio timing use this same interval; controllers also wait for local
settling. Stationary destination hands stay hidden until landing. Reduced motion
and refresh restore settled hands. Each recipient receives only the new hand
they own. Reconnect restores choices on glowing eligible player-name boxes,
using focusable native/browser buttons and the same validated `swap` action.
The chooser has no separate swap popup, and eliminated/self seats are excluded.
Jump-ins accept only an owned numbered card with identical color and kind to the
discard, after movement settles and before the next player starts a play/draw.
Private `jump_cards` and `legal_cards` expose the recipient's eligible IDs.
The normal revision-validated `play` action takes over turn order from that seat;
stale/racing/moving inputs are discarded. Numbered 7s apply the enabled swap rule
after jumping. AI uses only its private view and public counts for these rules.
Normal turns with no legal card publish `auto_draw` and use a host-owned timer
to draw after movement settles. Successive automatic actions run on separate
timer ticks even with reduced motion, avoiding recursive turn/draw loops. Draw
Until Play leaves the turn active after each unplayable draw only when the hand
had no legal card; the first playable draw becomes the usual focused decision.
Force Play publishes `forced_play`, rejects `pass`, and plays only the current
turn's freshly drawn playable card after its movement settles. Dealt cards and
cards held from previous turns require a human click; the opening deal never
creates a draw decision. Penalty draws always skip the recipient and never
start these sequences. A forced Wild uses `phase == "drawn_color"`; only its owner
can choose a valid color, and that validated `color` action plays the drawn Wild.
UNO declarations remain available before choosing its color and beside any
forced penultimate draw, without requiring selection first. AI color decisions
use only its own cards. Disconnect/exit stops the automatic timer; reconnect
resumes needed actions and restores any pending forced Wild choice.
The module-owned Wild picker uses a compact card and hit-tests its rotated
color ellipse. Responsive placement keeps its art and actions above the private
hand, or to its left on short landscape screens, with a light backdrop so held
card colors remain readable. The browser uses matching SVG sectors with accessible names and
keyboard activation; the native host has focusable sector buttons. Both retain
shared button styles for Cancel/UNO and dim the screen behind the card. Native
Wild imports use 4x SVG scale for crisp enlarged artwork.
Public `motion` events carry a unique revision,
played faces and count-only draw flights. Hosts/controllers queue these visual
flights without accepting placement during movement; duplicate syncs preserve
active effects and refresh restores settled art. Winning feedback and saved
results wait until every final card and penalty lands.

UNO shows shared avatars, literal names and exact card counts. Native host tables retain opponents' card backs; phones use a compact roster at the top with no opposing card fans. Phone avatars sit left of the name, with the card count underneath the name. Authorized Reveal Hands cards open from player badges in an explicit shared viewer. Wide views arrange
slightly diagonal fans at the left and right; top and private hands use a gentle
arc. Compact views keep opponents in a top row. In ordinary playing views the
personal badge sits below the center piles and above the private hand; short
landscape puts the piles beside the personal area. `party-table` /
`game-party-table` select shared identity-tinted navy surfaces and
blue/purple/red actions. A crisp gold border identifies the active seat, with
a small YOUR TURN tab for the owner. Eligible swap targets use the shared turn
glow. Two large gold arrows form one regular perspective ellipse around the piles
and rotate with `direction`. The entire circle, ribbon thickness and arrowheads
share the same tabletop projection. Its center reserves room for the pile labels,
and wide tables keep the orbit inside the side badges. Compact waiting views
name the current player near the personal badge while Draw is unavailable;
short browser landscape puts this secondary line above the badge to clear the hand.
Wide public and private seat positions follow the same positive clockwise
sequence; rotating the viewer to the bottom must retain that order.
The center has no standalone color indicator;
chosen Wild colors remain on card artwork. Reduced motion keeps arrows and
glows static. Ordinary title/status chrome, round scores, player counts, room
codes and emotes are omitted. Draw, UNO and Sort are grouped beneath the hand.
The shared illustrated rules panel is at bottom left on solo hosts and centered
below the table on phones, with a scrollable row
per rule containing an icon, title and short explanation. Compact views open
the list from its heading. `art/rules/catalog.json` supplies the same offline
labels and icons to host and controller; `active_rule_items` contains only
public presentation data. Each house rule has a distinct bundled SVG icon.
Public hosts omit this panel; phones retain it. Solo hosts always use the shared
compact disclosure, including on wide screens. Its list starts collapsed. The
smaller disclosure uses shared
`GameRulesPanel.small_heading` and `quiet_heading` (browser `game-rules-small` /
`game-rules-quiet`), leaving room beside Draw and retaining a 44px target. Keyboard
focus follows the outer blue surface instead of an inner yellow rectangle. It
opens in `GameScreen.add_phase_dialog` (browser `dialog.game-dialog`) without
changing board centering or covering the toolbar with an expanded footer.
A public `latest_play` contains only the
accepted played card, actor seat, chosen color and effect note. The table shows
accepted plays through the discard and movement, without a separate actor indicator.

The complete table is centered through `GameScreen.center_board` on hosts and
`game-centered-controller` with the SDK's fitter on phones. Portrait phones stack
the composition; short landscape puts piles beside the private hand. End-stack
targets are at least 44px and show a discreet chevron and hidden-card count.
Sort toggles Color (palette/number/action/Wilds) and
Playable (legal IDs first, then Color order). It sorts presentation copies on
each snapshot, never authoritative hands, and resets the browse window on an
explicit sort change. Draws, transfers, changed legality and Flip use the chosen
order. Sort stays enabled between turns, during deals/card movement, and while
gameplay is paused or reconnecting because it only changes the local hand view.
Refresh defaults to Color. Seven-card fan browsing retains hold, drag,
wheel and keyboard handling; releasing a drag never plays a card.

Draw and UNO stay visible in stable toolbar slots, grey and disabled until
their validated actions are available. The UNO action stays disabled until a legal offered play can remove the penultimate card; merely holding two unplayable cards cannot enable it. It enables with a red glow, then returns to grey after
declaration. The solo host uses equal-sized player badges and full-sized opponent
fans; its top seat stays above the tabletop orbit. The bottom row replaces Sort
with Play Again after a hand, using the shared embedded replay reservation.
Unplayable cards dim slightly
during the owner's turn, and playable cards have no gold outline. Drawn cards
float over the dimmed hand with explicit Play/Keep choices;
UNO remains separately reachable. Public feedback/movement still deduplicate by
revision, expose no secret faces and wait for both host and local locks. UNO
calls remain silent and restore settled logos on refresh. Ordinary play, draws,
penalties, hand transfers, opening shuffle/deal and reduced motion retain the
existing authoritative contract.

Applied mode, house rules and add-ons appear in the illustrated
panel on solo hosts and phones. Relationship icons sit on the player badges,
with their names and partners in an Active Effects section. The table has no
generic add-on footer. Short add-on actions use the shared floating context
prompt; own-card choices use the existing hand. Text rule choices, private Chat
cards and Color Challenge proof use temporary shared dialogs. Dismissal never
accepts a choice: the discard card reopens rules/colors, and the relevant player
badge reopens private cards. Combo colors use the existing Wild picker. Phone
Play Again replaces Sort after the round. Host Settings uses the shared top-right modal hook beside music; narrow
hosts show a gear. Its toggle pauses module input, AI, clocks/movement and sound,
including a new deal started by Apply; closing resumes the same game. History is
an explicit disclosure inside Settings. Its log retains literal accepted plays,
chosen Wild colors, newest-first ordering and the final winner message, and
clears on replay. Settings and long history can scroll without moving the table.
Staged Gamemode, difficulty, equal ON/OFF controls and Classic Add-Ons retain
Apply semantics. Preferences and private state remain separate. One empty hand
is one win; replay rotates the dealer and preserves session totals. Only entirely
human tables change saved standings.

Classic packs live in `Games/uno/host/addons.gd`, independently of presentation.
The nine toggles default off and stage changes alongside the existing options.
The Add-Ons submenu reuses the same shared sheet and equal two-column toggles;
Back to Settings preserves edits. Applying packs rebuilds the Classic deck and
restarts the hand; replay preserves applied packs, wins, and history. Flip and
No Mercy omit both pack controls and pack cards. Reverse, Stack, Swap, Speed,
Billie Eilish, Frenemies, Defense, and Comeback each add 16 cards. Love Island
adds 13 playable cards, with its reference/placeholder cards represented by
choices and public relationship state. All packs together add 141 cards to
Classic's 108. Opening discards use base cards; add-on cards are reshuffled
until a base opening card is found.

Add-on rules retain host authority. `addon_response` offers eligible defensive
or stacking cards and acceptance of a pending penalty. Pack Stack cards work
independently of the ordinary Allow Stacking setting; Petty Play retaliates
without cancelling the original penalty. `addon_choice` validates offered
targets, card IDs, colors, rule selections, and bounded Instigator amounts
before mutation. `addon_assist` offers a coupled partner a play or decline.
Inputs use the existing identity, revision, animation lock, and session checks.
Refresh restores outstanding choices from the host.
Both native and browser decisions leave the board footer unchanged. Floating
actions avoid navigation and the hand; temporary viewers scroll their cards
while keeping Back and decision actions visible in short views.
Chat reveals its selected opponent's cards only to the chooser; Color Challenge privately shows its
sender one matching card per opponent until the sender's next turn. Reveal
Hands deliberately publishes full hands until its owner's next turn, using the
existing table faces without an extra disclosure. Generic public snapshots
contain no private choice cards.

Speed applies its icons on every play and ignores other actions until the last
required card. When no legal card remains, the host draws the current speed and
resets it to one. Pass Color moves cards physically left irrespective of play
direction. Comeback's U-N-O combination has an explicit action followed by
keep-card and color choices. Nemesis, Coupled Up, and Eggs in One Basket expose
their current relationships in native and browser views. Pack state resets
with each hand. Original Classic rules remain in use when no pack is enabled.
`tests/uno_addons.gd` covers inventory, actions, private decisions, invalid
choices, conservation of cards, AI completion, replay, and mode exclusion;
`tests/uno_network.gd` covers private choice restoration over real sockets.
`tests/uno_addons_visual.gd` and `tests/uno_controller.mjs` check rendered native
and offline browser views, including portrait, landscape, and reduced motion.
The background stem is `art/sunset-lounge`; the previous game-room artwork and
generated/reference originals are preserved. Player badges are runtime UI.
Unmodified Kenney CC0 card-handling OGG effects replace the synthetic cues;
the source archive and license remain in `asset/uno/audio`. UNO calls have no
audio; the older voice sources remain as history. An original bell fanfare
replaces shuffle foley at victory. Opening deals retain their separate shuffle cue.
Generators and credits are in the module's audio folder, with originals in
`asset/uno/audio`. Delayed draw sounds
follow the public movement timeline and are cancelled on pause or exit.

Tests: `tests/uno_presentation.gd` (sorting, mode artwork, simultaneous transfer
timing, semantic colors and host locks), `tests/uno_hand_motion_visual.gd`
(rendered whole-hand rotations), `tests/uno.gd`, `tests/uno_options.gd`, `tests/uno_variants.gd`, `tests/uno_draw.gd`, `tests/uno_network.gd`,
`tests/uno_controller.mjs`, `tests/uno_visual.gd`, `tests/uno_variants_visual.gd`, `tests/uno_wild_visual.gd`, and `tests/uno_feedback_visual.gd`
(the visual scripts require a rendered Godot window).

Every start/replay uses a host-owned `deal` timeline with a unique presentation
revision, elapsed seconds, dealer, seat count and timing parameters. It reveals
seven cards per seat after a short deck shuffle, then flips the initial discard.
Only counts and back flights are public; recipient hand faces appear on landing.
The authoritative `animating` flag locks gameplay, and clients also wait for the
local deal. Initial navigation plays the active opening; refresh/reconnect starts
at its authoritative elapsed time. Duplicate snapshots preserve it. Disconnect
freezes its clock; reduced motion displays complete hands immediately without
bypassing another host's movement lock. Shutdown cancels deal sound/timers.
Host input buttons retain their visibility across drawing frames; do not hide
and re-show click targets every frame, which cancels held presses before release.
Browser updates likewise keep focused decision buttons in their existing parent.
Tests exercise real mouse/touch presses held across multiple frames.

### Question and reference media

Use shared `GameMediaView` for contain-fit images and user-controlled video clips,
with a literal description, Play/Pause and Sound controls. Its native descriptor is
`{"sources":[local_path],"poster":"","alt":"Description"}`. Alternate video
formats can share one descriptor. Clips begin paused and do not loop. The shared
`BackgroundPreparer.prepare(source, cache, "clip")` preserves clip audio when
preparing desktop Theora copies; Android hosts need a supplied `.ogv`. Original
media stays in the module/source collection and conversions stay in user caches.

`playback_changed(playing, position_seconds, muted)` lets the module implement its
own authoritative timer/input policy. `set_suspended(true)` pauses clips for a
settings/disconnect policy; resuming requires explicit Play. Call `clear()` on
exit. Keep a text alternative so unavailable video does not strand the question.
Background scenery continues to use the separate shared background stem API.

For hidden clue/answer files, put originals below a manifest `private_paths`
prefix. Call `BaseGame.set_controller_media([native_path, ...])` with only the
currently permitted files (up to 64); it returns native path to opaque URL.
The launcher delivers these through its existing LAN HTTP server with byte ranges
and `no-store`. Sources must belong to that module or `user://<game-id>/content/`,
and use supported raster image/OGV/MP4/WebM extensions. The route never accepts a
client filesystem path. Replacing the set revokes omitted URLs; navigation and
server shutdown clear the registry. A URL is a bearer capability: anyone given
one can fetch it, and revocation cannot erase bytes already received. Send private
URLs only through the appropriate `send_state`; never reveal answer URLs early.

Browsers use `/media-view.js` and `StarGamesMediaView` with shared
`.game-media-view` styles. Its descriptor uses `sources:[{url,type}]`, optional
`poster`, and `alt`; `render(descriptor, {sequence,playing,position}, suspended)`
restores host playback snapshots without duplicating elements on clock ticks.
Phones remain muted so host-controlled audio is heard once. Clear surfaces on
disconnect, hiding, and exit. The template includes hidden native/browser examples.
`tests/session_media.gd` checks capability lifetime, allowed roots, HTTP/ranges and
host rendering without depending on a local playable game.

### Editable media references

The main launcher's desktop Asset Editor previews and replaces module media.
It lists theme-managed source media too, with a per-asset Skin section showing
`Skins: Default`. Protected slots open directly in Themes for skin duplication
and editing; they are never replaced by synthetic "Theme packs" tree entries.
The browser starts with Launcher and every detected game collapsed. Opening a
category scans only its library off the UI thread and adds rows progressively;
declared shared skin slots are included without scanning another game's library.
Legacy `asset/<game-id>/` source media belongs to that game's category too.
Loaded inventories are cached for the editor session. Search covers loaded
categories; Expand All explicitly loads them all. Saving a replacement updates
that asset without rescanning, and returning from Themes refreshes only loaded,
open game categories. Skin validation and browser previews also load progressively.
Use `RuntimeAssets.texture("res://Games/<id>/art/piece.svg")` and
`RuntimeAssets.audio("res://Games/<id>/audio/move.wav")` for fixed-path host
artwork and sounds. These shared helpers retain normal import settings for
unedited textures and resolve saved replacements, including another image or
audio format. Initialize them in instance variables or lifecycle methods rather
than `const`/`preload` media references, so reopening a game loads current media.
Rules/scripts can continue to use `preload`.

Browser image/audio URLs remain unchanged: the launcher LAN server resolves the
same saved files and responds with their actual MIME types. Keep media as local
files and avoid embedding artwork in scripts or creating independent replacement
systems. Shared UI media uses the same helpers. Source media remains under the
existing module folders; replacement metadata is in `asset/replacements.json`.
The editor alone owns confirmed writes and root-level `Backups`, never game
sessions or browser controllers. Export filters include raw image/video/audio,
and exclude backups and test fixtures.

### Shared composed cards and cosmetic theme packs

Illustrated role games can use `GameCard` / `StarGamesCard` with
`layout: "character"`, `name`/`display_name`, `detail` and `foot`. Supply an offline
portrait texture (browser `art`) and role accent. The shared 2:3 surface covers
the artwork without distortion and adds a live semantic name and two rules lines
in its bottom caption. `back:true` omits the caption; `selected` uses the usual
shared selection state. Names must be literal and artwork must never determine
role identity or legal actions. Readers and grids use the same data. Both template
views include hidden examples; existing layouts retain their behavior.
Set `caption_style: "paper"` for a cream surface and brown caption ink on both
host and controller; the default dark caption remains unchanged.

For a simple icon and short rule inside one face, use `layout:"symbol"` with a
literal `name`/`display_name`, `detail`, optional `foot`, and an `accent` hex color.
Both renderers put the title above contained artwork and wrap instructions below
it, with a small footer. Optional normalized `art_region:[x,y,w,h]` crops the source;
`art_size:[width,height]` supplies its browser design dimensions when cropping.
Omit both for an ordinary complete icon. Keep authoritative rules separate from
this presentation data. Native/browser template examples demonstrate the layout.

Standard 52-card games use `GameCard` / `StarGamesCard` with `layout: "standard"`,
`rank` (`2`–`10`, `J`, `Q`, `K`, `A`), `suit` (`clubs`, `diamonds`, `hearts`,
`spades`), and a literal accessible `name`. `back:true` renders a neutral back
without rank/suit. Keep the 2:3 aspect ratio. `selected` highlights a winning or
chosen face without moving its input target. Both template views include hidden
examples. The `casino` host presentation and browser `game-casino` provide dark
brass/ivory surfaces and common red/blue/gold action states. Use
`GameLook.casino_frame(active, compact)` for matte engraved panels and
`casino_action(button, "fold"|"call"|"raise")`
for canvas panels and native controls; browser controls use the existing
`game-danger`, `game-primary`, and `game-success` classes. Palette, focus,
disabled controls and card typography remain shared. Modules supply playfield
geometry and artwork only. `GameChoiceCard.caption_on_top` moves its caption
above the picture; `overlay_cards` draws its semantic card previews over that
illustration. Both default false so existing collections retain their layout.
An optional `board_data` array draws a row of semantic card previews above the
private-card fan. Native `GamePhaseTrack.steps` and `set_current(index)` provide
static phase feedback using the active shared palette. Shared `game-phase-track` lists use `is-current` and
`aria-current="step"` for readable phase progress. Both template views show
these hooks. `StarGamesTableUI.avatar` is supported by `game-casino` as well as
`game-modern-table`, retaining original identity colors and offline lobby poses.
The frame and button skins are offline, nine-patch SVGs under `ui/playful`;
all labels remain live text. Native `HSlider` inherits its recessed track,
metallic thumb and gold progress fill from the casino theme. Browser ranges use
the matching shared CSS; call `StarGamesTableUI.range(input)` after changing
their min/max/value or handling input to update the decorative progress fill.
Static glows do not pulse or require motion. Disabled controls lose their glow,
and keyboard focus remains distinct. `casino_sheet(active, compact)` retains the
previous flat surface for callers that need it. Both template views include
hidden casino-control examples.

For rounded charcoal seat plaques, use `GameLook.casino_player_sheet(active)`
and `GameLook.draw_table_avatar(canvas, bounds, identity_color, pose)`.
The original profile avatar overlaps the plaque's left edge; retain its identity
color, render the name as literal ivory text and place the remaining balance below it.
Browsers use the shared
`game-casino-player` class (`is-current` for the active seat) and
`StarGamesTableUI.avatar(player)`, preserving the saved pose.
The active plaque uses a thin gold outline; screen frames have near-black
interiors and no border glow. Hidden
template examples demonstrate both host and browser variants.

An inspectable casino plaque may be a real `button.game-casino-player`. It keeps
the same shared plaque surface and active outline, has keyboard focus and a
44px minimum target, and does not shift when pressed. Open a shared
`dialog.game-dialog.game-scroll-dialog` with `StarGamesActivityEntries` for public
player history; return focus to the plaque on Close. The hidden browser template
demonstrates this. Modules filter accepted public entries on the host and send
only requested history, keeping private cards and unrelated logs out of packets.

Keep dense casino identities to name, balance and avatar. Put accepted public
actions in a separate banner beneath the plaque with
`GameLook.draw_casino_status(canvas, bounds, caption, raised)` or browser
`game-casino-status` plus `is-raised`. Reserve the banner's space even when its
caption is empty; dim the identity and banner together for folded/eliminated
players. Supply literal captions and host-accepted amounts. The template includes
both examples. `GameLook.draw_chip_pile(canvas, bounds, amount)` draws static,
fitted chip artwork in five sizes: 1–10, 11–50, 51–100, 101–999 and 1000+;
zero omits the pile. This helper owns no game rules or animation.

Browser status banners can add `is-attached` to touch the plaque above them.
Set `--casino-status-inset` to the avatar's right edge plus a small inset; the
shared variant removes the top gap and rounds only the lower corners. Reserve
its height and animate the banner behind the plaque, never the identity/input
target. The template demonstrates attached host/browser geometry.

Set `GamePhaseTrack.compact = true` before adding it to omit the extra caption
and fit the track in a 42-pixel table-header row. Combine it with a turn label
through `set_table_header_content`; board centering and shared navigation stay
unchanged. Browser phase lists can live directly in the header. The template
demonstrates this opt-in; the full-height track remains the default.

`screen.use_table_header(null, true)` opts into a centered title above the
progress/content row. `set_table_header_action(button)` docks an existing Button
beside the shared music control; `set_table_header_summary(control)` places public
facts below the header at the left. Small hosts reserve space for the summary
through the shared board fitter. Other table headers keep their existing layout.
Use `use_table_header(null, false, true)` for a title beside Back and progress in
a single 60px row; narrow hosts use a 104px header with progress below the 44px
navigation/settings controls. `center_board` accepts
center ratios from 0.3 to 0.56, allowing a private-card table to sit slightly lower
while the shared fitter still reserves the action area and keeps it in bounds.

Public hand rankings can use `GameRankedResults` / `StarGamesRankedResults` from
`card-ui.js`. Supply already-ranked entries with `rank`, literal `name`, `category`,
semantic `cards`, optional `seat`, `color`, `amount` and `amount_text`. Set the native
`amount_icon` / browser `amountIcon` to offline artwork. The caller filters folded
or secret hands and owns ties, scoring and review timers. Set `maximum_height`
natively or call browser `fit(height)` to use compact rows and responsive columns
while preserving card proportions. Resize the existing component rather than
rebuilding it on clock packets. Both template views include hidden examples.
Amounts may be signed net changes: negative values retain their minus sign and
use the shared loss color; zero is omitted. The module calculates the net result.
An entry can supply `marked_cards` (zero-based indices in its `cards` array) and
an optional short literal `card_mark`, such as `HOLE`. Both views highlight those
faces and show the label without changing card geometry; native accessibility
names and browser card labels also identify them. The module must derive these
indices from cards already authorized for public display.
For a compact named card guide, set native `show_details=false` before
`set_entries`, or pass browser `{showDetails:false}`. It omits descriptions and
fits more columns when necessary to keep a complete short guide on screen.
An entry's optional `dimmed_cards` contains zero-based card indices to fade
outside its named combination. These are presentation hints; all five cards
retain their identities. Both template views demonstrate the opt-ins.
`GameLook.casino_sheet(active, true)` selects its shared six-pixel compact insets.
Phase dialogs accept an optional fifth `maximum_width`; use
`set_phase_dialog_width(dialog, width)` when the result count changes the preferred
width. Body scrolling remains available for unusually long content, with actions
always outside it.

Card modules can use `GameCard` on hosts and `/card-ui.js`'s
`StarGamesCard(data, {art, color, onSelect, selected, compact})` on controllers.
The shared components keep real semantic names/values separate from media, supply
selection/focus and readable color-band text, and render offline illustrations.
The template contains hidden examples. `game-card-controller` opts into compact
shared card-table chrome; `game-hand-dock` reserves a persistent private hand.
`StarGamesHandDock(hand, toolbar)` moves existing action elements into the dock
in portrait and restores them in landscape. Module geometry can set
`--game-hand-dock-width` and `--game-hand-dock-left`. Keep all touch controls at
least 44px and supplementary content scrollable.
For a combined modern-table phone surface, place `.own-zone`, `.hand-topline`,
`.private-hand` and `.action-bar` inside `.hand-dock`, then call
`StarGamesHandDock.combine(main, dock)`. It returns a cleanup callback for page
exit. Shared styles keep the owner's public collection scrollable above the
private cards/actions, with a single border in portrait and landscape. The
component measures the dock to reserve document space without fixed padding
guesses. The hidden template example demonstrates the structure; Deal uses it.

The optional host `card-table` presentation supplies walnut controls, a gold
status plaque, and a smaller heading on short landscape hosts. Use
`GameLook.card_table_sheet(active)` for rounded ivory public zones and
`screen.add_corner_details(["SETTINGS"])` for one centered disclosure. Existing
two-disclosure callers keep their placement. The browser equivalents are
`game-table` on the body (with `game-royal`), `game-paper game-paper-card`,
`game-hand-dock game-hand-dock-felt`, and `game-player-chip` with a public
`--player-color`. Compact carved controls preserve their wood surface.

Cards with `layout: "deal"` use a complete 2:3 SVG/image face, with live semantic
names placed in the property header or action circle on both host and controller.
Supply `kind`, `name`, `display_name`, `value`, `colors`, and the appropriate face
texture. Properties include printed rent schedules, actions use circles, money
uses its note artwork, and wilds use opposing headers. Keep the same layout and
metadata in each theme slot's `preview` so the Asset Editor and draft previews
use the actual renderer. Other layouts retain the existing composed-card design.
Render artwork offline and preserve accessible rules text in browser labels.

Native table cards can opt into `face_schedule` in the presentation-only card
dictionary. Supply a normalized `area:Rect2`, `accent`, and `rows` containing
`label`, `count`, `value` and `active`. The shared renderer masks that artwork
region and draws active rows bold/dark, with other rows light grey. `compact:true`
omits headings and stacked markers for small wild-card schedules; optional
normalized `dim_regions` fade an unused schedule. `paper` overrides the mask
color. Rows draw upright after face rotation. Keep this data out of authoritative
card definitions and ordinary enlarged readers; modules supply current public
values, including applicable bonuses. The template includes a hidden example.

Use `GameCard.artwork(path)` for SVG card faces and reference cards. It resolves
the same canonical theme/replacement path through `RuntimeAssets.scalable_texture`.
`GameCard.paint` chooses a cached SVG scale for the displayed card size; Godot's
`DPITexture` then follows canvas/viewport DPI, including full-screen readers and
window scaling. Larger reader variants have a bounded cache. Bitmap replacements
keep their own pixel resolution; ordinary `RuntimeAssets.texture` callers retain
their existing import behavior. The template wires this into its hidden card.

Card-table modules should keep public cards at their portrait proportions and
allocate hand space independently, rather than shrinking properties into color
strips. Immediate hand taps can resolve a single offered command; retain explicit
choices for targets, wild colors, and payment assets. The host must validate every
command as usual, including default destinations chosen by the UI.

For full-screen card inspection, use the shared `GameCardReader` on the host and
`StarGamesCardReader` from `/card-ui.js` on phones. Both keep the card large in a
scrollable stage and actions reachable below it, with Back returning to the table.
Native `show_card(data, texture, tint, commands)` accepts commands with `label`
and a validated `callback`. Browser `showCard(node, {heading, actions})` accepts
actions with `label`, `onSelect`, and an optional semantic `action` ID. Refresh
available actions from the current authoritative snapshot while a card is open;
allow reading between turns and omit unavailable gameplay commands. Inspection
must never consume a play or reveal another player's hidden hand.

In the modern browser reader, action cards and previews align at the top on
wide screens. Portrait phones up to 600px wide stack the normal enlarged card
above its preview, with both inside the scrollable stage and actions fixed below.
Do not call `setPreview` with a placeholder when there are no offered choices;
read-only action cards should use the same full-size view as money/properties.

Native `show_reference(front, back)` and browser
`showReference([{src, alt}, {src, alt}])` use the same full-screen surface with Back
at the top left and an accessible flip icon on the reference card's top-right
corner. Readers dismiss when the user clicks outside focused cards/controls. Keep reference
art offline and its text consistent with the implemented rules. Reference pages
retain their intrinsic aspect ratios, including a portrait front and landscape
back; the native reader refits after flipping without stretching the text. The template
wires hidden reader examples into both views.

Reversible cards can add the shared icon row with native
`set_rotation_options(enabled, side, caption, callback, reduced, animate)` or browser
`setRotation({side, label, onRotate, reduced, animate})`. Rotate the inner card;
the module converts the upright side into a host-validated choice. Reading and
rotation may remain available off turn. Restoring an authoritative orientation is
immediate by default; pass `animate=true` only for an explicit rotation gesture.
Ten-color cards still need a color choice.

Use `GameDragScroll` to distinguish native taps from browsing drags: `begin`,
`move`, and `end` (true only for a tap). `StarGamesDragScroll(element)` implements
pointer capture, horizontal browsing, drag-click suppression and keyboard taps
for browser hands; keep the scrollbar as a fallback. Virtual fans can pass optional
`getOffset` and `setOffset` pixel callbacks plus `isEnabled`, `onStart` and `onEnd` to the
same drag component. Move the inner cards with the pointer and suppress playing
on drag release; keep existing keyboard/stack controls and host movement locks.
Use `currency: "USD"` in card and theme-preview metadata for dollar-prefix labels;
other cards keep their existing denomination.

`GameCardMotion` provides finite shuffle/flight timelines and privacy-filtered
`view(viewer, elapsed, active)` descriptors. Each flight has `from`/`to` zones,
`card`, `delay`, and `duration`. A pickup to another viewer's hand exposes only a
back. Modules map these zones to live rectangles and hide arrivals until landing.
Native `travel` and browser `StarGamesCardMotion(resolveRect, renderFace)` use the
same easing and arc. A flight may add `hold` seconds to stay visible at its source
within its declared duration, and `easing: "smooth"` for a gradual departure and
arrival. Pass that easing as the fourth argument to native `travel`; omitted
options retain cubic ease-out with no hold. Include elapsed time on sync so
reconnect resumes the current animation. Pause its clock and visuals on disconnect,
reject game commands until
the host timeline ends, and skip motion entirely for reduced motion. Do not delay
or animate the authoritative rules themselves. Template examples are hidden.

`add_corner_details` accepts a sixth `top_right` argument for docking a single
Settings disclosure immediately left of the shared music trigger. It uses an
icon on narrow hosts. Existing callers retain their current placement. The
`card-table` presentation draws its wood border as viewport chrome, independent
of covering background media; leave the default background artwork as felt to
avoid double borders and cropping at different aspect ratios.

A seventh `modal_settings` argument always centers Settings above a blocking
dim backdrop with Close, Escape and outside-click dismissal, including on wide
hosts. The returned body exposes its `toggle_button` metadata. Connect its
`toggled(open)` signal to module-owned pause/resume logic for accepted commands,
AI, movement, sounds and clocks. The shared component controls presentation;
it does not pause the SceneTree or infer a game's lifecycle. A hidden working
example is wired in the template. Table headers retain status on narrow hosts
by hiding optional title artwork rather than hiding turn/time feedback.

Browser `game-turn-status` groups status text and `output.game-turn-clock` with
tabular time digits; set `role="timer"` and an accessible time description.
Update countdown display separately from cards and decision forms so timer
packets preserve held buttons and selected payments. The host alone consumes
monotonic time and enforces expiry. Sync/reconnect restores its remaining time
and running flag, never a fresh allowance. The template includes a hidden clock.

The opt-in `modern-table` presentation adds navy surfaces, cyan focus, blue/slate
actions and gold turn feedback without changing other games' palettes. Use
`GameLook.table_action(button, kind)` for `play`, `bank`, `special` or `end`, and
`GameLook.draw_table_avatar` / `draw_table_text` for shared circular identity
badges and fitted canvas labels. `screen.use_table_header(optional_title_texture)`
places title/status and shared navigation in a compact top strip while retaining
`center_board` and its reserved action/replay area. Title textures still resolve
through canonical theme slots.

`GameTableInspector` is a reusable public-card panel. Supply semantic title,
summary, card/texture/tint items and label/value rows to `set_content`, with a
stable revision key. Connect `card_pressed` to an explicit reader; inspection
must not manufacture a gameplay command. `GameThemePreview.configure` accepts an
optional fifth presentation argument for the same palette.

`GameCardGrid` is the shared responsive native collection for real card faces,
selectable payments and empty property slots. Set `fixed_columns` for a set or
leave it at zero for responsive rows; `preferred_width` and `maximum_columns`
bound sizing. `left_aligned=true` starts compact choices at the left edge rather
than centering sparse rows. Captions remain clipped inside their tiles.
An entry may supply `disabled:true` to keep an ineligible face visible while
preventing selection, such as a developed property in a trade.
`set_items` takes `{card, texture, tint?, caption?}` entries with
stable card IDs, or `{placeholder:true}`. Set `selectable=true`, connect
`selection_changed(ids)` and call `set_selected(ids)` for toggleable highlighting;
otherwise use `card_pressed`. Its width follows its parent without propagating
old tile widths into a resized dialog. `GameTableInspector.set_content` accepts
an optional final slot count; include the missing placeholders in its items.

`layout:"art"` in a native card's metadata renders a complete illustrated face
at the full card size, without composed titles or monetary values. Grids keep
its literal `display_name` as the accessible name; semantic IDs stay unchanged.

Browser equivalents are `StarGamesCardGrid(nodes,{slots,cardWidth})`,
`StarGamesCardPlaceholder()` and `StarGamesCardTile(face,{label,caption,selected,
onSelect})`. Supply public faces, accessible labels and host-validated IDs. Use
the shared `game-owed` class (native `GameLook.table_owed_color()`) for money owed.
`cardWidth` defaults to 108px; use 144px for readable public deck sheets. Omit
`slots` there to wrap long sets rather than squeezing their cards into one row.
Actual button faces and missing-card slots share the same dimensions, including
inside modern-table dialogs. The template demonstrates this larger grid.
Browser grids can add `is-dark` to keep native-style navy card tiles in other
palettes, including disabled empty slots. Use the existing button badge for
positive owned counts and an accessible label for the count or empty state.

For compact single-row public collections, use
`StarGamesCardStrip(nodes,{cardWidth:108,visibleCards:4,label})` instead of a grid.
It fits three cards across a narrow phone, caps its full width at four cards by
default, and retains identical sizes for real cards and placeholders. Overflow
scrolls horizontally through the shared `StarGamesDragScroll` behavior, including
mouse/touch dragging, drag-click suppression, a scrollbar and keyboard focus.
Supply an accessible collection label and preserve offsets across unchanged
snapshots. Modules own public ordering, such as descending bank value. The
template demonstrates the opt-in strip; existing grids keep their wrapping.

Reader actions accept `disabled:true`. Browser action buttons preserve that
per-action flag in `data-invalid`; module input locks must combine it with the
connection/movement lock rather than overwrite it when the game resumes.

Native readers accept `set_preview(options,index)`; browser readers accept
`setPreview(options,{selected})`. The shared `GameActionPreview` / browser
`StarGamesActionPreview` shows an option selector, summary, players with optional
amounts, public card faces and a note beside the card. Native options use `items`
for grid entries and browser options use `cards` for face nodes. Changing the
preview only selects an offered option; explicit Play still validates the complete
command and revision on the host. Never forecast hidden cards or guarantee a
recipient's payment/counter choice. The template wires hidden examples in both views.

For actions that choose one opponent, native `set_preview(options,index,"players")`
and browser `setPreview(options,{selected,presentation:"players"})` show every
offered player directly instead of a dropdown. Each option supplies one public
`players` entry with `bank_total`, plus the bank's native `items` or browser `cards`.
The shared `GameCardFan` / `StarGamesCardFan` caps each row at five visible cards;
press and hold either end stack to browse three cards every 310 ms. Drag, wheel
and arrow/Home/End keys also browse. End browsing never selects a player or
submits a command. Selection highlights one player; Play remains an explicit,
host-validated action. Supply only public bank cards, including banked actions,
never another player's private hand. Omit summary/counter notes in this compact
player presentation. Both template readers include a hidden working example.

For a complete visible card chooser, pass `"cards"` as the native preview
presentation or `{presentation:"cards"}` in browsers. Each option supplies
`groups` with stable `key` (choice role), `value` (card/set ID), `owner`, `label`,
`player` (public identity), and native `items` / browser `cards`. The shared
preview merges repeated combinations, groups candidates by role/owner, and keeps
all eligible faces reachable without a dropdown. Selecting one role preserves
other matching roles when that exact offered combination exists. `key:"affected"`
shows read-only affected public cards. Keep explicit Play validation on the host.
Both template readers demonstrate this opt-in presentation.

Exchange choices using `key:"give"` and `key:"take"` get separate category
headings, with the owner's cards first and opponents grouped below. Short tile
captions should identify the relevant amount or role rather than repeat long
color names. Sort Rent choices by their authoritative amount before supplying
them, so index zero selects the highest charge. Native `preview.option_selected`
and browser `setPreview(options,{onSelect})` can open another held card's preview,
as with Double the Rent. Such navigation must not spend either card; explicit
Play still submits a complete offered command.

Native `add_phase_dialog(fit_contents,full_screen,compact,true)` opts into outside
click dismissal. Browser sheets can use `StarGamesDismissOnOutside(dialog)`;
reader dismissal is built in. Required decisions must retain a visible way to
reopen them; dismissal never accepts, pays or discards. `GameLook.draw_table_building`
and `StarGamesTableUI.group` distinguish House/Hotel badges beside property cards.

`GameCardMotion.append(flights,elapsed,effects)` adds independent public flights
without replacing a running timeline. Preserve its elapsed clock and use the new
remaining duration; optional effects carry `start`. This hook does not authorize
input. Monopoly Deal's concurrent recipient branches use host-issued `target` and
`effect` tickets, accepting an older global revision only when that recipient's
branch is unchanged. Private snapshots expose only the owner's current decision;
all ordinary plays and changed/duplicate decisions still require current validity.

`GameCardMotion.begin(flights,shuffling,effects)` optionally includes finite public
action effects `{card,art,display_name,label,duration}` in its timeline. Only pass
already-public played cards; effects are sent to every viewer. Native
`GameCardEffect.update(motion,paused,reduced)` and browser
`StarGamesCardEffect(renderFace).update(motion,{paused,reduced})` show these cards
without changing rules. Share the host clock and movement lock, freeze on pause
or disconnect, and clear at completion. Reduced motion uses a small static badge
for a new live effect and does not replay old effects on refresh. Use shared
`GameCelebration` / `StarGamesCelebration` for wins, and pass `winner=true` to
`StarGamesTableUI.avatar` or use `table-crown.svg` above native table avatars.
Persistent winner text uses `GameLook.draw_table_winner(canvas,bounds,elapsed,reduced)`
or `StarGamesTableUI.winner()`. Both use a gold glint and static gold for reduced
motion. Pause the native elapsed clock with the game.
Browser owners can toggle `game-table-paused` on the body to freeze the gold glint.

`GameActivityLog` is a bounded, scrollable native public feed. Call
`set_entries([{id,text},...],reduced,paused)` with newest entries first and set its
rectangle to the available space. The latest entry fades in on live changes;
initial sync and duplicate publications do not replay it. Freeze animation while
paused and supply plain text containing only accepted public activity. Keep game
conclusions in results and preserve private draws as counts without card identities.
The template demonstrates a hidden log; a module chooses its authoritative events.

Set `show_heading=false` before adding the log when its enclosing panel already
supplies a heading. `bold_latest=true` emphasizes the first row while preserving
plain literal text, existing Label children, pause behavior and scroll history.
Both opt-ins are demonstrated in the template; default callers retain their layout.
`entry_font_size` defaults to 11; set it before `set_entries` for a larger feed
inside a shared phase dialog. Reparenting a single log preserves its current
public contents when switching between a sidebar and an enlarged history sheet.

Set `paper=true` before adding the native log for an ivory surface and dark ink;
its default navy surface explicitly keeps light ink even under an inherited
paper theme. Browser feeds can use `game-activity-paper` with literal paragraph
entries. Both surfaces keep readable contrast without module palette overrides.

`add_centered_layout` hides empty sidebars together, avoiding blank scrolling in
games that only populate the playfield. Populated sidebars retain symmetric
widths and responsive wrapping; modules must keep shared board centering.

Browser controllers opt in with `game-modern-table` on the body and
`game-controller` on the main surface. `StarGamesTableUI` in `web/card-ui.js`
provides shared SVG icons, circular avatars and compact public property stacks.
Keep module CSS to layout geometry; common surfaces, typography, focus, buttons,
dialogs and reduced-motion rules belong to `web/styles.css`. Template examples
are hidden until a module deliberately enables this presentation. Preserve the
SDK's connection flow, background resolver and private-state routing.

Controllers can opt into `data-table-layout="roster"` on the main surface when
static piles are unnecessary on phones. Shared styles wrap `.opponents` into
equal-height panels without sideways scrolling, while retaining the owner's
public cards and private hand. Put View all and
`StarGamesTableUI.setBars(groups,colors)` in `.player-public-summary` to show
colored count/size bars underneath it. `StarGamesTableUI.sortGroups(groups)`
orders completed sets first, then descending property count with stable ID ties.
Use `rentOnly:true` with `StarGamesTableUI.group` for a compact rent-only caption.
Template examples demonstrate the bars, sorting, winner and layout hooks.

`GameLook.draw_table_stats(canvas, point, width, [{"icon":"cash", "value":"$5"},
{"icon":"cards", "value":7}, {"icon":"house", "value":"1/3"}])` draws compact
icon/count pairs. Browser `StarGamesTableUI.stat(kind, value, accessible_label)`
uses `bank`, `cards` and `house` kinds with the same offline SVG assets. It keeps
the meaning in an accessible name without a hover tooltip. Examples are wired
into the template. Shared table headers center status within symmetric reserves
for navigation and settings, hiding optional artwork on narrow screens.

Use `add_phase_dialog(true, false, true)` for a narrower, content-sized native
decision. Browser dialogs add `game-dialog-compact` to the shared table dialog.
Long decisions still scroll and retain reachable action controls. Keep the played
action card, actor, chosen target and effect visible in response/payment context.
Monopoly Deal skips response acknowledgements when no Just Say No is available;
genuine counters and payment asset choices remain host-validated private input.

New games retain the template's named skin support. Declare trusted, immutable visual slots in
`Games/<id>/theme-slots.json`:

```json
{"schema_version":1,"slots":[
  {"id":"piece","label":"Piece","group":"Pieces","kind":"image",
   "path":"Games/my-game/art/piece.svg","display_name":"Piece",
   "preview":{"name":"Piece","value":1,"color":"#17594d","detail":"Fixed rule text"}}
]}
```

Kinds are `image`, `audio` and `background` (interchangeable image/video). IDs are
stable lowercase/hyphen names; media paths must remain safe module-relative
resources represented from the project root. `display_name` enables text editing;
`preview` supplies fixed semantic card content and is optional for ordinary media.
The optional top-level `presentation` selects `card-table` or `modern-table` for
the shared table/phone draft preview. Use the same presentation as the game.
Set `preview_kind: "portfolio"` for asset-based board games; the default `cards`
keeps the existing card-game sample captions. These fields affect draft previews.
Use `preview_kind: "assets"` for ordinary board, social, drawing and collection
artwork: its draft preview fits actual images without inventing card values or
rules. Register each runtime artwork/audio path, plus every manifest background
variant. One `background` slot represents all extensions of the same stem; keep
its canonical image path even if a same-stem video is later added. Do not register
private clues, answers, rule databases, source archives or generated caches.
When copying the template, replace `replace-with-game-id` in its slot paths too.
Ship `themes/default/theme.json` with schema_version 1, id `default`, name
`Default`, and empty `assets`/`labels` dictionaries. It is protected in the editor.
The empty pack preserves the current artwork, presentation, and existing accepted
individual replacements. Custom packs inherit every omitted slot. All currently
installed local games and their collection choosers follow this contract.

Variants reusing another module's media can explicitly declare
`"asset_sources": ["shared-game-id"]` in their trusted slot definition and list
that module's canonical `Games/shared-game-id/...` artwork/audio paths. Each
variant still owns its pack directory, saved selection and revision. A custom
pack cannot declare new sources or slots. Poker's two local variants demonstrate
this opt-in; never duplicate shared rules or media just to make another skin.

For a family skin shared by removable modes, trusted slot definitions may also
declare `"theme_media_sources": ["collection-id"]` (the template defaults to
an empty array). A named pack may reference content-addressed media in that
installed module's `themes/<same-pack-id>/media/` directory. Keep the masters and
shared runtime files in the parent, with a small independent manifest per mode.
Slot IDs, SHA-256 filename checks, file kinds, safe paths and link rejection still
apply. Pack manifests cannot grant sources; undeclared modules, another pack's
directory and scripts remain invalid. Editor duplication copies shared media
into the new pack's own directory, so subsequent edits remain independent.

Collection children may set `"selection_owner": "collection-id"` in their trusted
slot definitions to share one accepted skin choice across modes. The owner must
be their installed parent; packs cannot declare it. The launcher, live selector
and editor's **Use skin** read/write only that parent's `theme` preference,
preserving each child's gameplay preferences and the parent's remembered mode.
Until a shared choice is saved, a child's previous selection remains its fallback.
Selecting an already-active skin also establishes the shared preference. A mode
without that pack uses Default without overwriting the shared choice. Empty or
omitted `selection_owner` retains independent per-game selection, as in the template.

`ThemePacks.new(game_id)` discovers/validates packs, groups slots, duplicates packs,
prepares content-addressed media, saves metadata with backups/rollback, and pins
an immutable validated manifest via `pin(id)`. Custom `assets` map slot IDs to safe
paths inside that pack's media folder; `labels` map slot IDs to plain display text.
Missing slots inherit Default. Rules must never read theme metadata as authority.
The main Asset Editor lists each module's media with its Skin section and opens
protected slots in Themes through **Edit skins in Themes**. Shared media and
legacy modules retain individual replacement. Save confirms pack
metadata changes; Restore Previous stages a backed-up manifest. GameThemePreview
and the card gallery render drafts without pinning them for a running game.

The shared editor's **Use skin** saves the accepted `theme` ID through the same
per-game settings store, preserving other preferences. Save a draft before using
it. The selection applies on the next launch; browsing, duplicating, previewing
and saving never alter a running session. The launcher pins that selection before
instantiating the host scene, including member-variable artwork loads. Missing or
invalid packs fall back to Default. Returning clears that game's mappings,
including declared shared media. No new module-specific selector is required.

For immediate cosmetic changes, call `screen.add_skin_selector(self)` after
`super.initialize_session(context)`. The shared `GameSkinSelector` docks beside
music, lists validated saved packs with protected Default first, and saves/pins
an accepted selection without restarting the session. Connect its `skin_changed`
signal to reload retained title, board, piece and audio resources through their
canonical paths, reload the shared background, then publish the normal filtered
snapshots. Preserve rules, revisions, timers, preferences, held controls and
running motion; leave the selector available through setup, play and results.
Invalid selections and failed preference saves retain the current skin. Opening
the dropdown refreshes available packs, reusing validated manifests while their
media paths, sizes and modification times remain unchanged. Explicit selection
still verifies every media SHA-256; successful media decoding is reused by content
hash, including shared family artwork. Live switching retains textures by resolved
source until session unpinning, avoiding reloading unchanged scenery and previously
used pieces. Hidden template code demonstrates this
callback; Battleship mounts the same selector inside Settings. Existing staged selectors keep their policy.
Battleship's local Age of Sail pack demonstrates a complete cosmetic overhaul
using these same slots: ship/power labels, boards, sections, title, background,
help artwork and sounds. Its module-owned presentation switches mortar, swivel
shot, spyglass and fused-barrel effects while retaining canonical rule IDs,
private views, accepted targets and the existing movement timeline. Update open
help/results labels in place on a live skin change so focus and scroll survive.
Controllers must update existing image and CSS artwork URLs with the new public
theme revision, including cached canvas images, without replacing input nodes or
replaying effects. Refresh/reconnection restores the same host-selected skin.

An existing in-game selector may use BaseGame's settings API for its accepted
theme ID, then pin on initialization or a committed new game/replay;
uncommitted selectors must not affect replay. Preserve the module's pause and
new-game policy. Monopoly retains its existing staged selectors.
Call `RuntimeAssets.texture/audio` through canonical slot paths: active pack
mapping is resolved first, followed by an existing replacement for that mapped
path, then external/bundled media. Clear `ThemePacks.active[game_id]` and cached
textures on shutdown. Reload title/audio resources and call
`screen.background_media.reload_assets()` after changing a pinned pack so an
unchanged canonical background stem still resolves its new source.

BaseGame automatically adds the pinned theme revision and sanitized public
display labels to public/private snapshots without mutating the supplied game
state. Existing explicitly supplied `theme` metadata is preserved. The SDK
applies the revision before calling the module's message handler, including after
refresh/reconnection. `controller.setThemeRevision(revision)` reloads shared
background metadata; revision query strings invalidate card URL caches. Existing
offline HTTP routes serve the same canonical media with its actual MIME type.
Do not implement a separate theme server or media player. Bundle JSON and raw
media through existing export filters. Desktop editing validates media; Android
uses bundled, content-addressed packs and native OGV playback without FFmpeg.

Monopoly Deal demonstrates these additive hooks. Verify pack inheritance,
isolation, backup/rollback, invalid/corrupt media, stable active revisions,
real HTTP delivery, reconnection and native/browser layouts. Tests are
`theme_packs.gd`, `monopoly_deal_session.gd`, `monopoly_deal_network.gd`,
`monopoly_deal_visual.gd` and `monopoly_deal_controller.mjs`.
The self-contained public regression is `tests/skin_packs_fixture.gd`; the local
`tests/all_game_skins.gd` verifies every installed module, its default/custom
media, launcher lifecycle and editor layouts. Run the latter with rendering for
host/editor captures. `node tests/skin_controller.mjs` checks SDK revision and
reconnect behavior using synthetic offline assets.

### Asset and decision phone layouts

For an ordinary scrolling phone view rather than a docked hand, add
`game-asset-controller` to the shared `game-controller` main, with
`playful-game game-modern-table` on body. Use `surface game-asset-surface`
sections. This opt-in supplies the shared navy palette, readable status, controls,
focus/disabled states and normal document scrolling without changing card-table
layouts. Keep dialogs inside main to inherit the same palette and card controls.
The template includes a hidden example. Modules provide geometry only through
`--game-asset-width` and `--game-asset-columns` and their own playfield layout.
Reuse `StarGamesCard`, `StarGamesCardReader`, grids and shared action rows.
Monopoly Classic deliberately shows its board only on the host.

For richer asset counters, `screen.add_asset_score(parent, token_texture,
identity_color)` returns a shared navy plaque with `player`, `score`, `wealth`,
`token`, `icon`, `content`, `row`, `panel` and `underline`. Append a public
collection to `content`; the game still owns its data and height budget.
`fit_asset_score(card, compact, roomy=false)` supplies short-screen sizing,
and `set_score_card_active` restores the identity border and static turn glow.
`GameLook.money_text(amount)` formats a whole-dollar balance with separators.
Browser sections opt into `game-asset-score` with `--score-color`, `is-current`,
`game-asset-identity`, `game-asset-token`, `game-asset-stats` and
`game-asset-balance`. The template includes hidden host and phone examples.

`GameLook.asset_action(button, "primary" | "secondary" | "end")` provides raised
cyan, slate and red controls, with grey disabled states and keyboard focus.
Browser buttons use `game-asset-action` plus `game-asset-primary` or
`game-asset-end`; `game-icon-control` groups an empty-alt image and live label.
Shared dice, trade and flag icons are served at `/ui/playful/table-*.svg`.
`GameTurnStrip.portraits` optionally accepts offline textures to frame each
literal name with its piece; the default name-only and tracked strips retain
their layout. All these accents are static, including under reduced motion.

Public cash feedback uses `GameMoneyEffect` (native) or `StarGamesMoneyEffect`
in `/card-ui.js`. Supply `update(motion, paused, reduced)` natively or
`update(motion, {paused,reduced})` in browsers. The motion has a monotonic
`revision`, `active`, `elapsed`, `duration`, and `money` entries with `start`,
`duration`, `seat`, `target`, and signed `changes:[{seat,amount}]`. Native
`resolve_rect` and the browser constructor callback return each seat's live
balance rectangle; return an empty rectangle/null for an absent identity. Gains
appear centered above the balance and losses below it. Native callers may supply
`resolve_transfer_rect` separately to keep cash flights anchored to player names;
otherwise flights use the balance rectangles. The shared component draws green
gains, red losses and cash between visible payer/payee targets.
Changes come only from authoritative public balances. It never awards
money or accepts input. Initial settled sync does not replay feedback; reduced
motion keeps a short static amount for new events. Pause the supplied clock and
call `clear()` on reset/exit. Both template views include a hidden example.
Coin/token games can set native `amount_prefix = ""` and `icon_texture`, or pass
`{amountPrefix:"", icon:"/game/<id>/art/coin.png"}` as the browser constructor's
second argument. Transfer artwork keeps its proportions. Defaults retain the
dollar prefix and cash artwork. A module may reserve a non-player seat key for
its public Treasury and resolve that key to the visible coin pile; include only
actual player balance changes in `changes`. Keep the motion revision independent
of ordinary syncs, clear it on replay, and seed a reconnect without replaying old
amounts. Both template views demonstrate the optional formatting/artwork hooks.
For floating signed numbers alone, set native `amount_badge=false` and
`show_transfers=false`, or browser `{amountBadge:false, showTransfers:false}`.
The outlined green gain rises above the balance and the red loss drops below it;
reduced motion keeps both static briefly. For plain feedback that matches a
live number, supply native `resolve_font_size(seat)` and `resolve_font(seat)`
callbacks, or browser `resolveFontSize(seat)` and `resolveFont(seat)` constructor
options. Return the visible amount label's font size and font (browser computed
CSS `font`). Re-resolve its rectangle and typography after responsive layout.
The defaults retain the original typography, badges and flights.

`StarGamesDiceRoll(element)` in `/card-ui.js` shows shared shaded dice from public
host timing. Call `update(motion, {dice, paused, reduced})`, where `motion` carries
`revision`, `active`, `elapsed`, `duration` and `rolls:[{start,duration,dice}]`.
Accepted values remain host-owned. Duplicate syncs retain elapsed progress,
reconnection restores the current roll or settled result, and reduced motion
shows final values immediately. Call `clear()` when hidden/disconnected and
`destroy()` on exit. The template includes a hidden browser example.

Classic sequences this with module-owned dice, token hops, chest and jail artwork
and shared `GameCardMotion`/`GameCardEffect`; all cues use the host Effects bus.
Classic phones omit the name strip below the title, use “Your turn” for their own
ordinary turn, and show the same accepted dice roll as the host.

`GameCard` / `StarGamesCard` accept optional JSON-safe `deed_state` metadata:
`{area:[x,y,width,height], rows:[{label,value,active}], accent, badge, icon}`.
Coordinates use a 240×360 design. It replaces only the supplied rent area,
emphasizes active rows and greys the others; optional House/Hotel badges replace
the title-deed caption. `mortgaged:true` dims a complete face and adds a diagonal
stamp. Modules derive these public fields from authoritative ownership/upgrades;
the shared renderer never calculates rent or accepts a card as rule authority.
Use native `reader.set_subtitle(text)` or browser `reader.setSubtitle(text)` after
opening a card for explicit public ownership. Both clear on opening another
card/reference. `StarGamesTurnStrip(public_players,turn_index)` mirrors native
`GameTurnStrip`: one row, literal names, white inactive names and identity-colored
active names. Both template views demonstrate these opt-ins.

Long-running games may own separate validated `user://<game-id>/` session saves;
do not put boards, identities or random/deck state in `GameSettingsStore` or
profile files. Atomic replacement, a previous checkpoint, strict phase validation
and private-state filtering must survive refresh and a fresh app process. When
AI invalidates saved standings, retain an irreversible per-game marker outside
rollback checkpoints. A completed-game marker prevents duplicate result awards.
Classic's `host/session_store.gd` and fresh-process probe demonstrate this pattern.

### Interchangeable game backgrounds

All new games use the shared resolver/player and browser SDK. Set the manifest's
`background` to a safe module-relative path without an extension, then pass its
full resource stem to `screen.use_playful_style`, for example:

```gdscript
screen.configure("MY GAME")
screen.use_playful_style("res://Games/my-game/art/background")
```

The template uses `art/background` as its example stem; update the resource folder
when copying it. During `initialize_session`, assign
`screen.background_media.reduced_motion = context.reduced_motion`; during
shutdown call `screen.background_media.set_active(false)`. Texture2D arguments
remain supported for existing callers, but game backgrounds use filename stems
so media types can change without code edits.

PNG, JPG/JPEG, WebP, BMP, and SVG display directly. `.ogv` (Theora) plays directly
on hosts. Desktop hosts prepare MP4, WebM, MOV, M4V, MKV, and AVI using FFmpeg on
PATH, caching Theora copies in `user://video_backgrounds`. Source files are never
changed. Shared conversion work survives game exit so navigation does not wait
for an encode. Videos take priority over same-name images; an image remains available
while conversion prepares or if video preparation fails. Backgrounds cover the
screen without stretching, loop silently with the shared prepared-loop player,
and freeze on a decoded frame with reduced motion. They stop on game exit.
Desktop exports also accept originals beside the executable at the same
`Games/<game-id>/<stem>.<extension>` path.

Controllers automatically fetch `/game/<id>/background.json` through the SDK,
select a browser-supported original video, and use the same-name image as a
fallback. The LAN server serves media MIME types and byte ranges without blocking
game input. Prefer H.264 MP4 or WebM for phones; `.ogv` phone support varies.
Android hosts cannot convert videos at runtime, so bundle a same-name `.ogv` for
the host and optionally MP4/WebM for phones. Keep a same-name image for devices
that cannot decode the supplied video. Raw image/video files must remain in the
export include filters. No remote assets or per-game sockets/media players.

Phase-dependent scenery stays in this shared player. Hosts call
`screen.background_media.transition_to(full_resource_stem, animate)`; browsers
call `controller.setBackgroundVariant(name, animate, host_reduced_motion)` using
the manifest's named variants, or an empty name for the default. The LAN metadata
includes resolved variant sources. Both players crossfade for 0.9 seconds,
preserve covering/silent video behavior, and switch immediately with reduced
motion. Animate live phase changes; use `animate == false` on initial sync and
refresh. Duplicate states retain active transitions, and shutdown cancels them.
The template documents these additive hooks. Existing backgrounds need no changes.

Run `tests/game_backgrounds.gd` for image resolution, HTTP streaming/ranges, and
desktop playback/conversion checks (the latter require FFmpeg). Also visually
check the template and all affected games in portrait/landscape, with reduced
motion, refresh/reconnection, and clean return navigation.

### Spyfall example

`Games/spyfall` is multiplayer-only for 4–8 human controllers. Rules and secrets
live in `host/rules.gd`; native/browser presentation uses the existing shared UI.
Its public snapshot omits `secret`, while each `send_state` snapshot supplies only
that owner's spy flag and location (empty for the spy). The possible-location
pool is public. Current-round spy identity/location enter `outcome` and history
only after completion. The neutral background never identifies a selected place.

Phases are `playing`, `vote`, `final_vote`, and `finished`. Launch, replay and saved
settings start a playable round and its host-monotonic game timer immediately,
without Ready. The round timer defaults to eight minutes and runs only in `playing`.
A separate voting timer defaults to one minute, starts on the first accepted
ballot in `vote` or `final_vote`, and pauses round time. An early accusation's
automatic Yes is its first ballot. `vote_duration`, `vote_remaining`,
`vote_timer_started` and `vote_number` restore deadline and countdown deduplication
after refresh/reconnection. Further ballots never reset a deadline. Early vote
expiry rejects that accusation and resumes remaining round time. Final vote expiry
resolves submitted ballots using the existing unanimity rule; without a unanimous
conviction the spy escapes. Timeout results use the same idempotent profile APIs as
controller-triggered completion. Replay/settings restart reset both clocks.
Questions and answers take place aloud and
need no device input. Disconnects preserve roles/votes and freeze decisions/time.
Every non-sync action checks sender, revision, phase, eligibility and value types.
Each completed round reports one result per player and awards standard Spyfall
points once. Replay preserves session totals/history and refreshes secrets.

Only non-spies may accuse; this is enforced in rules and private eligibility,
as well as hiding the spy's accusation action. Phones omit location browsing and
player/score panels, instructions, How to Play and Play Again, keeping red
accusations/No votes and teal spy guesses. Private cards automatically hide after
three seconds,
disconnect, page hide, or a new round; timer snapshots never extend the reveal.
The spy role text uses the shared red text hook. The host omits spoken instructions
and How to Play plus the status banner, with completed rounds shown under History.
The host alone starts/restarts rounds; controller replay/next actions are ignored.
Time expiry replaces the timer section with a persistent shared phase dialog.
Live vote groups identify who voted for each suspect by default; saved Anonymous
Voting (off by default, staged with timer Apply) sends aggregate counts without
voter identities. The same dialog then displays the winning team, point awards,
spy and location until host replay. Final ten-second clocks use shared red pulse
styles and an offline cue, deduplicated per round/second and stopped on pause/exit.
Reduced motion keeps numbers static; phone audio requires a user gesture.
Finished results use the shared covert palette and team-reveal hooks: spy wins
show the spy against dark red; civilian wins show all civilians against blue/teal.
Their shared phase dialog fits to its contents. The host timer sits on the left,
with permanent History in the shared clipboard on the right. A wrapping player
ribbon and the existing utility controls sit below those panels.
Ballot rows are replaced by the winning lineup. Finished results color the
current spy's complete name red using safe formatted
text runs on the host and plain-text spans on phones. Live public names stay neutral.
Spyfall's `sound_events` contain only monotonic sequence IDs and neutral cue kinds
for expiry, accepted votes and the finished winning team. Presentation deduplicates
them; initial sync/reconnect seeds the cursor without replay. Invalid actions have
no events. All cues are original offline WAVs generated in the module's audio folder.

Host-only round and voting timer changes are staged until Apply; Edit Locations opens a scrolling
list with per-row × removal and adding a new name, staged until Save. Save is
grey and disabled until the list differs. The two editors save independently.
The module-owned
settings store saves the validated pool and both decimal-minute timers transactionally
to `user://spyfall/settings.json`, without touching launcher profile files or
source assets. Saving abandons the current round without results and begins a new
round immediately while preserving completed totals. Shared number controls, cards,
details and responsive layout make settings/history reachable. The shared dialog
and countdown hooks are additive and demonstrated in the template. Connection flows remain launcher-owned; conversations stay aloud.

Checks: `tests/spyfall.gd`, `tests/spyfall_network.gd`,
`node tests/spyfall_controller.mjs`, and rendered `tests/spyfall_visual.gd`.

### Royal, arcade and admiral board presentation

`screen.use_playful_style(background_stem, "royal" | "arcade" | "admiral")`
selects the shared board palettes. Royal uses walnut controls, ivory surfaces
and serif typography; arcade uses ivory/navy controls; admiral uses navy/brass
surfaces. All retain shared focus rings, primary actions, compact controls and
grey disabled actions. Browser bodies use `game-royal`, `game-arcade`, or
`game-naval game-admiral`. Keep palette rules in GameLook and `/styles.css`.

`screen.add_score_card(parent, icon, accent, "ledger")` uses the shared
`ui/playful/score-ledger.svg` walnut/ivory surface, with 24-pixel host content
insets. It returns the same player, score, content, name_panel, score_panel and
underline fields as existing cards. Counters remain real controls inside content.
Browser cards add `game-ledger` to `game-score-card`; shared styles supply compact
phone insets, responsive wrapping and readable text. Existing wood and scroll
variants remain supported. The template demonstrates the ledger on both views.

`screen.use_playful_style(background_stem, "garden")` extends royal with carved
wood controls and status plaques. Browser bodies combine `game-royal game-garden`.
`GameLook.illustrated_control(button, texture, primary, compact)` adds shared icon
geometry; `set_illustrated_control_disabled(button, unavailable)` applies the
disabled state and desaturates its artwork. Browser buttons add `game-icon-control`
and contain an empty-alt image plus a text span; native/browser disabled surfaces
are opaque grey. Use icons in `ui/playful/control-*.svg`, with visible labels.

`screen.add_score_card(parent, null, accent, "ornate")` selects carved parchment
with laurel wins, plain text totals and no inset score box. Add counters through
`screen.add_score_stat(card, texture, text)`; its label remains host-controlled.
Browser cards use `game-ornate` with `game-illustrated-stat` children containing
an empty-alt image and an output/span. `game-compact-stats` compacts these counters
on phones. The template includes both native and browser examples.

`add_centered_layout(true, true)` centers side cards against the board height,
including the standard narrow-screen wrap. The fifth optional argument to
`center_board(board, replay, auxiliary, center_ratio, reserve_auxiliary)` keeps
auxiliary footer space reserved even when hidden. Give multi-row groups a stable
minimum height. The browser counterpart is the shared SDK's unitless
`--game-board-footer-reserve` pixel count on `.game-playfield` (default 90).
Garden supplies responsive reserves for confirmation. Other themes retain their
existing layout. These hooks preserve board centering across previews and results.
The seventh optional `center_board` argument, `wide_auxiliary=true`, gives that
same auxiliary toolbar viewport width without widening the board column or
changing the reserved footer height. `GameActionRow` keeps its Button children
on one line, retains themed surfaces and accessible full labels, and fits text
to smaller widths.
Set `GameActionRow.fit_icons = true` before adding illustrated Buttons to also
reserve their icon width and gap while fitting labels. Existing text-only rows
retain their sizing; the template demonstrates this opt-in.
`GameTurnStrip.set_players(public_players,turn_index)` keeps literal names in
one row, white when inactive and identity-colored when active.
Set `tracked=true` before adding the strip to opt into a Poker-style line/dot
track with gold active text and white inactive text, independent of identity
color. Browser callers use `StarGamesTurnStrip(players,turn,{tracked:true})`.
Avatars and authoritative identity colors remain unchanged. Pass `-1` during a
pause or after results to remove the current-step highlight. Both template views
demonstrate this opt-in; the original strip remains the default.
Public seats with `alive:false` remain in the turn order with a muted name/dot
and an accessible eliminated label. They cannot receive the active highlight.
Canvas tables can call `GameLook.draw_table_eliminated(canvas, bounds)` after
drawing that seat; browsers apply `game-seat-eliminated` to its artwork/identity.
Keep a readable OUT/spectating label and useful controls outside the dimmed art.
After `use_table_header`, call `set_table_header_content(strip)` to replace only
its status area; shared Back, settings, title and responsive fitting remain.
The template includes hidden examples. Existing games retain their default header
and footer. `GameCardGrid.maximum_height` optionally fits all faces within a
bounded panel; small complete-face previews use their artwork lettering without
adding oversized live text. Enlarged readers retain live semantic headings.
Illustrated controls accept a fifth `roomy` argument; the resizing helper
`GameLook.fit_illustrated_control(button, compact, roomy)` accepts it third.
The opt-in shrinks text/icons and grows button minimums without overriding
their active/disabled theme surfaces. Garden corner details accept the same
opt-in as the fifth argument of `add_corner_details`. Browser bodies add
`game-controls-roomy` for matching decision/replay sizing. The template
demonstrates these optional hooks; default control sizes remain unchanged.
New shared browser artwork must also have an explicit `/ui/playful/...` route
in `LanServer`. Verify these URLs through the real HTTP server; fixture servers
can otherwise conceal missing routes. Export filters retain the raw SVG sources.

`screen.set_score_card_identity(card, identity_color)` styles the player-name
surface through the shared layer, including a restrained ledger border. Browser
cards use `--score-color`. `set_score_card_active` still controls turn feedback.
When showing colored names on a dark public score surface, use
`GameLook.readable_text_color(identity, screen.get_theme_color("panel", "GamePalette"))`.
Preserve the actual identity color in state and avatars.

The four-game implementation and exact production artwork prompts are in
[`BOARD_UI_REFRESH.md`](BOARD_UI_REFRESH.md). The new backgrounds remain
extensionless stems and the original artwork is retained alongside the new assets.

Dense browser score cards can add `game-compact-stats` and group icon/count pairs
in `game-stat-grid` children with `game-stat-item`. Shared styles use three pairs
per row on portrait phones and a narrow stack on short landscape screens. Hide
an optional `game-stat-clock` when its timer is disabled. Keep every count and
accessible icon description visible. The template includes a compact example.

Multi-seat score groups use `game-score-stack` in either browser arena column.
Add `game-score-dense` to the group for compact ornate cards with adjacent
win/wall counters; hide unused cards with `hidden`. Native games call
`screen.set_score_card_compact(card, enabled)` after adding counters to ornate
cards. It resizes the shared frame, icons and text and restores their normal
size when disabled; compact cards reserve 24px horizontal and 30px vertical
content insets and clip drawing at the outer panel. Other presentations remain unchanged. Both examples are
wired into the template. Keep board fitting and centering in the shared layer.

Circular selected pieces use the shared `GameSelectionRing` control on the host
and `game-selection-ring` class in browsers. The cue is static and ignores input;
show it only while the piece is selected and placement is available. Module-owned
coordinate frames ignore input and preserve square indexes under rotation.
For capture opportunities, set `GameSelectionRing.capture=true`, or overlay an
`aria-hidden` `span.game-capture-ring` inside a positioned browser cell. The shared
coral ring and crossed-blades badge remain static with reduced motion and do not
change input targets. Mark pieces with a legal capture before selection, then the
selected piece's actual victims, using host-issued legal moves (including a
separate en-passant victim square). Describe availability in the cell's accessible
name. Clear cues on pause, movement, disconnect and results, and when guidance is
off. Modules retain their compulsory/optional capture rules; a cue does not
promise a favorable trade. Hidden
host/browser template examples demonstrate the hook.
Column landing previews ignore input and disappear while play is paused or locked.
Connect Four derives its ghost landing slot from the current host board. Preview
events never send or queue a move; clicks during any fall or bounce stay discarded.

### Studio presentation and drawing controls

`screen.use_playful_style(background_stem, "studio")` extends the shared royal
palette with navy ink, ivory paper, walnut controls and teal primary actions.
Browser bodies combine `playful-game game-royal game-studio`. Keep colors,
typography, touch targets, focus and disabled states in `GameLook` and
`/styles.css`; module styles supply only playfield geometry and artwork URLs.

`screen.add_card(parent, "framed", texture)` places real shared controls inside
a module-provided artwork frame. It retains the common card contents and paper
theme. `GameLook.artwork_sheet(texture, inset)` creates a display-only nine-slice
with safe content margins, leaving the original image untouched. Browser panels
use `game-paper game-art-paper` and `--game-panel-art: url("/game/<id>/art/...")`;
use an absolute module route because variables are consumed in shared CSS.
The template contains a hidden framed-card example.

`screen.reserve_status_plaque(width, height)` reserves a stable compact status
surface across phases. Use a short status with a clock and put long answers in
the playfield. This avoids clipped timers and preserves shared board fitting.
`screen.add_phase_dialog(false, true)` opts into a full-screen settings/editor
panel with the same body scrollbar, action area and reachable Back to Games.
Modules own its toggle, Close/Escape/outside-click handling and staged values.
Existing dialog sizes remain unchanged. The template includes a hidden full-screen
editor alongside its regular result example.

Phones can opt into `game-canvas-controller` for narrower shared gutters and
`game-private-card-compact` or `game-paper-compact` for compact paper cards.
`game-drawing-toolbar` groups Undo/Clear/Eraser with a `game-brush-sizes` group.
Its `game-brush-size` buttons contain `game-brush-dot` spans with
`--brush-dot-size`; give the buttons accessible Small/Medium/Large names and
`aria-pressed`, and hide decorative spans from accessibility. Ink choices use
`game-ink-swatch`, `--swatch-color`, an accessible ink name and `aria-pressed`.
`game-identity-strip` and `game-identity-dot` provide a wrapping identity footer
without requiring personal score cards. Hidden browser examples are in the
template. Omit browser `title` attributes and Godot tooltips.

For a canvas with minimal decorative insets, use `GameLook.drawing_sheet()` on
the host and `game-drawing-sheet` in browsers. The shared ivory surface has a
thin border. Keep normalized drawing rectangles in the module aligned between
host and browser. `game-private-word-inline` supplies a compact private-word
row; `game-canvas-controller` also opts into a smaller title/status and keeps
the toolbar just below the board even when its form hides, leaving the
reserved footer and canvas position stable. Use `game-feedback-paper` for
centered, content-sized feedback inside `.game-board-controls`. One
`game-brush-size game-brush-cycle` button can cycle brush sizes by updating its
`game-brush-dot` size and accessible name without replacing the element. A
three-state cycle uses an accessible current/next name instead of `aria-pressed`.
The template wires these examples into both views.

Guess feedback colors come from `GameLook.guess_color("correct" | "close" |
"wrong")` and matching browser `game-guess-correct`, `game-guess-close` and
`game-guess-wrong` classes. Always include text or symbols as well as color, and
render player/guess text literally through `set_text_parts` or `textContent`.
Color feedback never determines authoritative awards; rules classify and score.

`screen.add_speech_bubble(parent)` returns `panel` and a plain-text `label`.
Use `screen.set_speech_bubble(bubble, text, quality)` beside a scoreboard name;
empty text hides it. The shared layer supplies a white rounded surface, light blue
outline/pointer and semantic text color. Use `screen.add_score_speech_bubble(card)`
with a card returned by `add_session_score` to hug the name and guess text, wrap
long content, and retain right-aligned scores. The module validates text and owns expiry, pause
and reconnect behavior. Browser equivalents use `game-speech-bubble` plus a shared
`game-guess-*` class and `textContent`. The template includes hidden examples.

Drawing tool buttons can combine `game-brush-size game-brush-cycle
game-brush-labelled` for a visible Brush/Eraser label beside a circle. Wrap the
`game-brush-dot` in `game-brush-indicator` to reserve a stable icon slot, and add
`game-eraser-dot` for a hollow circle. `game-drawing-toolbar-labelled` fits two
ordinary actions and two labelled size buttons across phone screens. Keep each
tool's size independently, update its accessible current/next size and pressed
state, and retain the same button and pointer targets. The template wires both
cycles; existing icon-only brush buttons retain their original layout.

Urgent clocks can opt into `game-countdown-blink` alongside `game-danger-text`.
Remove the animation on pause, reveal and exit; reduced-motion styles keep static
red text. Native rich-text timers apply `GameMotion.countdown_alpha(seconds,
reduced_motion)` only to the timer span's red color while running. This changes
opacity once per half-second without moving the layout. Games own and deduplicate
clock audio by turn/second; sync restores state without replaying old ticks.

To put a live board toolbar beside a short landscape canvas, add an element
with `game-board-side-controls` and `data-game-side-controls` inside main. At the
desired module breakpoint, display the target and set the playfield's
`--game-board-controls-side: 1` and an appropriate
`--game-board-footer-reserve` (for example 16). The shared SDK moves the existing
toolbar into that target and restores its original parent on leaving the layout.
It preserves control identity and held pointer targets; games without the target
keep their existing placement and board fitter. Continue using shared `#board`
and `#replay`, not a module-owned viewport fitter.

### Modern studio and inspectable standings

`screen.use_playful_style(background_stem, "studio-modern")` selects a quiet
lavender/white palette with sans-serif text, flat controls, thin borders and
rounded panels. Browser bodies use `playful-game game-studio-modern`. The
existing `studio` presentation keeps its ivory/walnut appearance. Use
`GameLook.modern_studio_sheet()` and `GameLook.drawing_sheet(true)` for shared
surfaces; keep artwork and playfield geometry inside the module. The usual
background resolver, offline media and reduced-motion behavior still apply.

Select `"studio-blue"` for the darker blue variation. Controllers add
`game-studio-blue` alongside `game-studio-modern`. Panels, controls, dialogs,
standings, medal text and semantic feedback use contrast-safe blue surfaces;
`GameLook.modern_studio_sheet(true)` supplies the native panel. Drawing paper
stays independent and light through `drawing_sheet(true)` / `--drawing-paper`.
Both variations have hidden template examples; other palettes keep their defaults.

`screen.add_canvas_overlay(canvas)` returns a shared `GameCanvasOverlay` with
`set_message(literal_text)`, `heading` and `content`. It centers a compact prompt
over dimmed paper without changing the board's size. Empty text hides it; modules
own pause/input rules and may put authorized choice controls inside `content`.
Its heading derives readable text contrast from the actual shared panel surface,
including when an overlay is used with a dark game palette.
Browser boards use `game-canvas-overlay` containing `game-canvas-message game-paper`
and a literal heading/choices. Keep the overlay inside the positioned board and
preserve choice button nodes on clock packets. Hide private choices when the
page hides or disconnects. Both template views include hidden examples.
`game-reaction-controls` supplies a compact row of 44px rating buttons with
`aria-pressed`; modules validate votes, phases and sender eligibility.
Blue studio panels use darker surfaces, stronger edges and bold section titles.

Native standings entries may also supply `speech` with literal temporary guess
text and `quality`. The shared bubble hugs its name, wraps before the score and
ignores pointer input. The module owns expiry, pause, reconnect and answer
filtering. Speech changes retain the same identity button and focus. Keep live
misspelling hints out of permanent public panels when the module uses this
short-lived feedback. `game-ready-controls` supplies an optional browser ready
row; readiness and host overrides must still be validated by module rules.

For a canvas on the left and scores/feedback on the right, use the existing
`add_social_layout(.66)` composition and `use_table_header()`. The shared layout
reserves the table header and stacks the columns on narrow hosts. Keep feedback
and toolbar heights stable across phases so the canvas does not shift.

`GameLeaderboard.set_entries(entries, active_seat=-1)` presents already-ranked
public entries. Each supplies `seat`, literal `display_name`, `color`, `pose`,
`score`, and optional `rank`, `medal` (`gold`, `silver`, `bronze`), positive
`delta`, `note` and guess `quality`. Set `compact=true` for live scores. Connect
`player_selected(seat)` to an explicit shared phase-dialog inspector. Browser
`new StarGamesLeaderboard(onSelect)` exposes `element` and `update(entries,
active_seat=-1)` with the same identity, score, rank, medal and delta fields.
Rows preserve their input nodes and focus on repeated snapshots. The components
never sort, award points, infer ties or fetch history: the host supplies those
values. Empty ranks omit medals; tie policy belongs to the module.

Put final standings inside the shared phase dialog and its single Play Again
button inside `actions`. This keeps the actual button outside scrolling results
without overlapping it with a separate replay layer. Browser results can use
`game-match-results`, `game-achievements` and `game-achievement`. Use
`game-personal-history` with literal article contents in a `game-scroll-dialog`,
and `game-stat-summary` for a multiline summary. These surfaces scroll long
histories while leaving Close/page actions reachable. Hidden host/controller
examples are wired into the template. `tests/table_inventory.gd` covers the
shared standings, flat action inheritance, literal names and stable real input.

Drawing controllers can use `game-ink-palette` for a grid of 44px swatches plus
an explicit Canvas action. A double click/tap and keyboard-accessible button
must submit the same validated module command. `--drawing-paper` and
`--drawing-ink` on `game-drawing-sheet` color the paper and readable hint; the
module retains transparent eraser strokes rather than baking in a paper color.
The normal SDK fitter and toolbar relocation continue to own phone layout.

### Pictionary reference module

`Games/pictionary` supports 3-16 human phones and separates rules, word bank,
host UI, canvas renderer and controller presentation. It uses shared `studio-blue`
chrome and an original blue children's doodle pattern at extensionless
`art/doodle-studio`. The canvas stays white by default. Earlier studio artwork
remains local. See the module README for full rules, artwork prompts and checks.

Only the drawer receives the active word and choices. Host-only sources and the
answer bank use manifest `private_paths`. Every accepted draw, canvas color and
guess validates identity, phase, turn/revision, bounds, epochs and rate limits.
Orange joins the brush palette; double-tapping any paint or choosing Canvas sets
the paper color without deleting strokes. Semantic erasers expose the current
paper color. Each new drawing resets to white. Refresh restores color and ink.

The host puts the canvas on the left, scores above guesses on the right, with
the round counter at the right of the Scores heading. Guesses shows only live
correct indications. Four-second non-correct speech bubbles sit beside score
names; persistent panels do not reveal live spelling hints. Scores have no
redundant correct marks. Non-final drawing conclusions show Name,
Last Guess and Time rows: exact/alias green, misspelled orange, incorrect red.
The score list shows positive turn gains beside cumulative totals. Next Round
can advance the six-second recap when Automatic Start is on (the default).
With it off, initial play and each recap wait until every admitted player presses
Ready or the host selects Start. Readiness is public, scoped to the current
turn/revision, cleared at each boundary and invalidated for a disconnected seat.
Waiting does not consume game time or expose word choices. Host Settings pauses
Ready too. Automatic Start controls drawing-round transitions only. Final
standings always remain until the host selects Play Again, with either setting;
Ready is unavailable after the last drawing and cannot start another match.
The final drawing opens centered standings immediately on host and phones,
omitting the redundant last-guess recap.

Correct guessers share a fixed turn pool (default 100, any positive whole number)
using linear or squared rank weights, conserving the exact pool and awarding at
least one point per successful guesser when the pool covers everyone. Smaller
pools can give later correct guessers zero. Misses and the drawer earn zero. Timing
excludes choosing, disconnects and Settings. Successful times freeze at the
accepted answer; unsuccessful recap rows use the full allowance. History retains
each attempt's actual time. Tied scores share competition ranks/medals and tied
positive leaders share a match win; all-zero matches draw. The final screen
shows fastest correct guess, fewest misses (requires a correct guess), most
correct guesses and the drawer whose pictures inspired the most correct guesses.
Guessers can give one thumbs up/down per live drawing, change it or withdraw it;
only aggregate counts and the viewer's own vote appear in snapshots. Votes do
not affect points or ink revisions. Completed matches also award Most liked
drawing and Most disliked drawing (highest count on a single drawing), plus
Worst Artist (fewest correct guesses inspired across their drawings). Ties share
awards; a reaction award requires at least one qualifying vote.

Every score/standings identity opens personal match statistics and a paginated
completed-turn session log; phones also open their own log from the header.
Requested private replies include at most 40 entries and never active words or
attempts. Logs include all accepted correct/incorrect/misspelled submissions,
actual elapsed times, points and drawn words. Current-match summaries reset on
replay; up to 96 completed turns remain in session history. Navigation clears
this transient history. Only completed matches call BaseGame scoring APIs once.

Settings and the category/word editor use the shared full-screen modal with
staged independent Apply/Save. Settings pauses input, clocks and sound. Accepted
preferences persist through the existing settings API, separately from gameplay
and history. Disconnects pause play; reconnect restores state. Replay
rotates the starter and preserves completed session wins/history. Its host
Play Again control lives in the result dialog's persistent action row.
Urgent clocks, deduplicated offline audio,
reduced motion and clean shared return navigation remain supported.

Pictionary's turn time, laps and points have no game-defined upper caps; they
accept positive whole numbers within the exact JSON integer range. Difficulty
is removed and legacy difficulty preferences are ignored. The word editor also
supports staged inline edits, rejecting empty/duplicate words until corrected.
Choosing and pause messages sit in the shared canvas overlay; private choices
appear there only for the drawer. Host Start/Next Round sits inside the canvas's
bottom edge. `drawing_remaining` preserves the drawing's stopped timer through
recaps, independently of automatic advancement, including zero after expiry.
Full-match statistics remain accurate beyond the 96-turn session-log window.

Verification: `tests/pictionary.gd`, `tests/pictionary_network.gd`, rendered
`tests/pictionary_visual.gd`, and `node tests/pictionary_controller.mjs`, plus
the standard import, core, network and UI checks. Native/browser suites cover
small screens, 16 players, held drawing/replay targets, coloring, privacy,
refresh/reconnection, literal history, settings pauses and final results.

### Compact public feeds and costs

Roster and inspector metrics accept `highlighted:true` for a static gold icon
outline. Native rows can set `active_identity_outline=true`; browser rows add
`has-identity-turn-outline` for an identity-colored active outline. Headline
values can include a public suffix such as `5 +1`, reserving its measured width.
Modules determine which bonuses are public.

For dark table surfaces, set native `GamePlayerRow.dark=true` and
`GameStatGrid.dark=true` before supplying values. Browser counterparts add
`is-dark` before `update()`. They reuse the shared navy panels, cream metric
text and contrast-adjusted identity names. Default paper rows remain available.
Native custom drawing can call `GameLook.draw_texture_contained(canvas,texture,
bounds,tint)` to fit an icon without distorting its aspect ratio; player rows
and avatars use this helper. Browser metric images use `object-fit:contain`.
Browser `game-board-controls is-dark` provides a matching navy controls panel.
Use `game-board-hit-target` on map buttons that need transparent 44px targets
around smaller markers. It preserves the theme's keyboard focus and prevents
ordinary button bevels or pressed movement from covering the board; modules
still own target positions, visible markers and host-validated actions.

`GameCostRow.set_items([{texture,label,available},...])` and browser
`StarGamesCostRow([{icon,label,available},...])` display one icon per required
material, desaturating missing items. Use them in a shared compact phase dialog
with a validated confirmation action. Optional `owned` and `required` numeric
fields group a material into an icon/name progress card (`2 / 3`, `Need 1 more`).
Native `dark=true` and browser `game-cost-row is-dark` select navy surfaces.
Opt into green sufficient/red short quantity text with native
`highlight_counts=true` or browser `StarGamesCostRow(items,{highlightCounts:true})`.
The default quantity styling remains unchanged.
Keep affordability and permission checks in the module. Browser
`game-dialog-soft` opts into a lighter phase-dialog backdrop; native callers
can adjust the returned phase dialog's `shade.color` while retaining its layout
and navigation. A `GameButtonBadge` attached to a Button
(`count`) or browser `StarGamesButtonBadge(button,count)` adds a red count badge.
Include its meaning in the button's accessible name too. Template examples
demonstrate these presentation-only helpers.

For a green checkmark on the current theme's confirmation button, use native
`GameLook.confirm_control(button)` or browser `game-confirm-control`. Disabled
confirmation retains the usual grey palette and the module still validates it.

`GameActivityLog` supports `separators=true`, `maximum_entries=5` (zero means
unlimited), and `expandable=true` before adding it. Connect `expand_requested`
to an enlarged phase dialog. Entry `parts` can contain literal `{text}` runs and
`{texture,width,height}` icons. A literal text run may supply `color` (a Color or
validated color string); the native renderer uses the rich-text color stack
without enabling BBCode. Use the same shared contrast helper as the identity's
roster. Keep full literal `text` for accessible meaning;
the module filters public icons before supplying them. Browser paragraph feeds
use `game-activity-separated` and `game-activity-bold-latest`.
For navy browser feeds, pair `game-activity-paper` with `game-activity-dark`;
inline `game-activity-icon` images preserve their aspect ratios. Native feeds
use `paper=false`. Keep literal accessible text for icon entries.

For a separate navy header with larger text and a **Show All** action, set
native `sectioned=true` and `expandable=true` before adding the log. This uses
`GameLook.interface_font()` for compact sans-serif text; `compact_text=true`
can apply that body font to a plain enlarged log as well. The panel and its
44px `show_all` button both emit `expand_requested`. Keep the same entries in
the compact and enlarged views. Browser feeds use `game-activity-section` with
a `header` containing `h2` and a real button, followed by the ordinary
`game-activity-paper game-activity-dark` feed. `game-activity-compact` provides
the matching body typography in enlarged dialogs. No timestamps are required.
Native `GameLook.table_action(button,"accept"/"decline")` and browser
`game-success`/`game-danger` give explicit decisions green/red surfaces while
retaining the normal disabled palette and 44px targets.

Pass `true` as the third native `show_reference` argument or `{fit:true}` as the
second browser `showReference` argument to fit both reference faces without
scrolling. Flip and Back retain 44px targets. Ordinary card readers keep their
existing scrolling behavior.


`GameSection` supplies the same navy panel and header styling as a sectioned
activity log. Set `caption` before adding it and populate `content`; an empty
caption omits the header for an icon-only inventory. `heading` and `summary`
are literal labels. `set_inline_header(true)` puts the header beside contents
on short landscape views without changing board centering. Browser sections use
`game-table-section`, a `header` with `h2` and optional summary `span`, and
`game-table-section-content`; `is-compact` and `has-inline-header` fit short views.
Use `set_header_action(button)` for a trailing native action with a 44px target;
the caller owns its icon, accessible name, toggle state and callback. Browser
sections put the same real `button.game-icon-only` after the heading in `header`.
The template demonstrates a Resources/Development flip using the shared rotate
icon and empty card slots. Keep the action and hand targets across snapshots.

For compact browser inventories, add `has-compact-header` and
`has-dense-inventory` alongside `is-compact` on the section, and `is-dense`
alongside `is-compact` on each `game-resource-hand`. The shared variants reduce
the header title/icon and reserved space above cards while keeping the header
action's 44px touch area. Apply the same variants to both inventory views so slot
and badge positions stay identical. Keep status and clocks as siblings above a
surfaced controls section inside the shared dock, rather than inside that panel.
The template's compact inventory and bottom-dock examples demonstrate both.

`GameResourceHand.set_items([{texture,label,amount,color},...])` supplies a
focusable, inspectable inventory with resource-colored cards and live count
labels in `amounts`. Connect `pressed` to an explicit detail view. The browser
equivalent is `new StarGamesResourceHand(onSelect)` with `element`, `amounts`
and `update([{icon,label,amount,color},...])`. Native `compact` plus `_layout()`,
or browser `is-compact`, uses smaller artwork while preserving its input target.
Supply only quantities already authorized for that viewer. The template shows
both components without enabling a private inventory in the public sample.

For a card-face quickview with identical slot geometry, keep the same item count
and compact setting. Native items accept a semantic `card` dictionary and its
`texture`; browser items accept a noninteractive `face` node. Add `empty:true`
for a blank outlined slot. Card-face items hide zero badges but retain positive
counts at the same resource-count anchors. Native `inspect_caption` and browser
`new StarGamesResourceHand(onSelect,{label})` customize the accessible inspection
caption. The entire quickview remains one button, including when all slots are
empty; open the full inventory from its callback, then inspect individual cards
there. The template demonstrates both forms. Existing resource items keep their
colored cards, zero dimming and inspection behavior.

Optional `GamePlayerRow.leader` / `StarGamesPlayerRow.leader` values `gold` and
`silver` add a crown and accessible Leader/Joint leader meaning when the row is
updated. The module computes leaders from public scores; the active turn does
not imply a lead. Dense native grid rows also support detailed short rosters.
`GameCostRow.icon_only=true` and browser `StarGamesCostRow(items,{iconOnly:true})`
retain symbols and numeric owned/required progress while omitting prose; full
requirements remain accessible. Signed counter feedback can opt into native
`GameMoneyEffect.change_placement="right"` or browser `{changePlacement:"right"}`.
Resolve each affected amount's live rectangle and typography, rather than a
whole card. Existing vertical feedback remains the default. Run the synthetic
`tests/table_inventory.gd` for component and real LAN crown-route coverage.


`GameSection.center_heading=true` balances the title against its trailing metric.
`set_summary_metric(texture,value,description)` shows only an icon/value and an
accessible description. Headers align their contents vertically in either layout.
Resource inventories dim zero amounts and use smaller badges; reuse native
`GameResourceHand.paint_card(canvas,bounds,texture,color)` or browser
`StarGamesResourceCard({icon,label,color})` for the same card artwork in flights.
Private flights must still use backs when a viewer cannot see their resource.

`GameLook.choice_item_icon(texture,maximum=28)` returns an actual bounded menu
texture, preserving its aspect ratio and original source. Use this for native
OptionButton popup icons; a selected-button icon limit does not bound its popup.
`GameLook.supporting_text(label,11)` styles secondary instructions in regular grey.

`GameExchangeButton.set_exchanges(items)` and browser
`StarGamesExchangeButton(onSelect,{label}).update(items)` place exchange terms
inside one persistent confirmation target. Native items use `give_texture`,
`take_texture`, `owned`, `rate`, optional `default_rate` (4), `port`, and literal
`label`; browser items use `giveIcon`, `takeIcon`, `defaultRate` and the same other
fields. A lower rate crosses out the original; only explicit `port:true` adds an
anchor. The module owns affordability, resource exclusion, revision validation
and atomic execution. The template includes hidden native/browser examples.

Unfunded exchange controls retain readable quantities on a transparent surface
with a grey outline. Other confirmations can opt into the same treatment with
`GameLook.outline_disabled(button)` or browser `game-outline-disabled`; enabled
controls retain their existing theme. Pure `GameActionRow` layout and wide
auxiliary containers pass empty-space clicks through to underlying controls.

Browser boards can add `game-docked-controller` alongside `game-board-controller`
and group their roster/playfield inside `[data-game-board-stage]`. Shared flex
layout fills the available screen and anchors `.game-board-controls` at its bottom.
The existing SDK fitter measures the dock and reserves its height. Put status,
inventory and action controls inside it without implementing a separate fitter.
The existing side-control relocation also works in short landscape views. The
template includes an inert `example-bottom-dock` markup example.

When an activity feed shares limited height with a decision, native
`GameActivityLog.set_dense(true)` reduces row spacing without dropping entries.
Browser `game-activity-section is-dense` uses compact row spacing and symbols.
The template demonstrates both variants; keep the full feed reachable.

Exchange confirmations can use explicit words instead of checkmarks: set native
`GameExchangeButton.confirmation_text="BUILD"` or pass browser
`{confirmationLabel:"BUILD"}` alongside `label` to `StarGamesExchangeButton`.
The caption follows the final exchange in a multi-step plan. Defaults retain
checkmarks. Browser `game-supporting-text` supplies the shared muted empty-state
or secondary text treatment used by native `GameLook.supporting_text`.

`GameCostRow.compact=true` and browser
`StarGamesCostRow(items,{compact:true,iconOnly:true})` arrange each material icon
beside its owned/required quantity in a small horizontal chip. This keeps purchase
previews compact while retaining accessible resource names and availability.
Normal material cards keep their existing layout. The template includes hidden
native/browser examples.


### Fitted reference libraries and public progress

Use `GameCardReader.show_reference_gallery(groups, title, browse, selected_group)`
or browser `showReferenceGallery(groups,{heading,browse,group})` for an overview
of illustrated help cards. The group/page schemas match the library APIs below.
The gallery fits all supplied thumbnails to the available screen, with named
touch targets. Filter groups and pages to the authoritative active rules/scenario
before opening in-game help. Setup libraries may opt into `browse=true` for compact
collection buttons. Selecting a card opens its fitted front/back; Back returns to
the gallery, and Back from the gallery exits. Background taps and Escape do not
dismiss galleries or their enlarged cards. Keep collections small enough for
usable targets on the smallest supported screen.

For large cards that flip directly in the gallery, pass `inline_flip=true` as
the fifth native argument, or `{inlineFlip:true}` in browsers. Each face has
its own 44px flip button; tapping artwork does not open an inspector. Cards
stay readable and the collection scrolls on small screens instead of shrinking
every face into a thumbnail. Orientation changes retain each card's side and
use its optional wide artwork. Back exits directly. The template demonstrates
this opt-in; existing thumbnail galleries retain their navigation.
Modules may merge an expansion overview front with its selected scenario back
before supplying pages. Use native `gallery_label`, `front_label`, `back_label`,
`front_description` and `back_description`, or browser `galleryLabel` on the
topic and `label`/`alt` on its faces, for literal captions and accessible flips.

The native gallery uses `GameCardGrid.caption_lines=2` for wrapped captions and
`center_vertically=true` to center its fitted rows. These grid options default to
the existing single-line captions and top alignment for other uses.

Standalone `show_reference(front,back,fit_to_view,back_only)` and browser
`showReference(pages,{fit,backOnly})` can also opt into explicit Back-only exit.
Normal card inspection retains its existing outside-tap and Escape behavior.
The native reader raises itself above earlier modal siblings when opened so
visible controls receive pointer input even when help starts inside Settings.

Reusable reference libraries can use native
`GameCardReader.show_reference_library(groups, selected_group, selected_topic)`.
Each group supplies literal `label` and `pages`; each page has `label`, `front`,
`back` and an optional accessible `description`. Faces can be `Texture2D` values
or offline resource paths, loaded only when that topic is selected. The reader
adds collection/topic selectors, retains the Back/Flip controls and fits both
faces without scrolling. Browser `showReferenceLibrary(groups,{group,topic})`
uses `{label,pages:[{label,pages:[{src,alt},{src,alt}]}]}`. Keep reference artwork
and descriptions consistent with the implemented rules. Ordinary readers retain
their existing behavior. Hidden template examples show both APIs.

Topics may also supply native `front_wide`/`back_wide`, or browser `wideSrc` on
each face. Short landscape libraries use these alternate illustrations and move
the existing selectors beside Back, retaining the current topic and flipped side
through rotation. Other references retain their original faces.

For a native selectable symbol card with an embedded 44px dropdown, supply
`inline_choice:{options:["First","Second"],selected:0,label:"Card option"}` in
its `GameCardGrid` entry and leave the card's `detail` empty. The shared grid
emits `choice_selected(card_id,index)` separately from card selection. Modules
own validation, staging and compatibility. A height-limited grid prefers fewer
rows when the same card size fits multiple column counts.

`GameProgressTrack.set_progress(value,total,incoming,defense,description)` and
browser `StarGamesProgressTrack.update({progress,steps,approaching,defending,label})`
render a static public dot track with separate count markers. Optional native
`marker_texture`/`goal_texture` and browser constructor `marker`/`goal` use offline
icons. The helper owns no timers or rules. Put it inside `GameSection` or browser
`game-table-section`; modules filter all values to public information.

`GameLook.help_control(button)` creates a circular 44px question-mark control.
`GameLook.instruction_control(button)` and browser `game-text-instruction` keep
a contextual instruction readable when disabled; an enabled instruction can
reopen a required choice. Dismissal must never accept the choice.


### Public collection refinements

`GameSection.set_identity(public_identity)` adds the shared avatar beside its
prominent section heading. `GameRentSummary.set_rent(label, base, bonus,
building_kinds)` displays base rent, a green upgrade bonus, and green House/red
Hotel icons. Browser `StarGamesTableUI.rent(label, base, bonus, buildings)` uses
the same layout. Modules calculate all amounts from authoritative rules. Use
the yellow `table-property.svg` / `StarGamesTableUI.stat("property", ...)` for
completed-set counts, keeping green House artwork specific to upgrades.

Native `GameLook.draw_table_pending(canvas, bounds, caption, detail)` and browser
`has-payment-progress` / `game-payment-progress` present public pending payments
above dimmed collections. Supply only public recipients and amounts; leave
private payment choices in targeted snapshots. Building badges on compact
browser stacks sit halfway beyond the bottom edge and do not occupy side slots.

Payment previews may include `bank_total` and optional `property_total` in each
public player dictionary, including card-group owners. The latter is the printed
payable value of public properties and buildings outside the bank, excluding
zero-value cards. Native/browser action previews show cash plus this asset value
with cash/card icons; modules calculate both from authoritative public state.
`StarGamesTableUI.assets(player)` exposes the same browser summary independently.

Browser `game-header-wide` on a modern phone's `game-header` fills the top surface
through the shared gutters. `game-player-controls-header` groups an existing
`player-heading` inspector and an `end-action` button at the top of the owner's
controls, retaining separate click targets and 44px actions. The combined dock
supports this sticky header without adding a second panel.

For a horizontally scrolling private hand, wrap `.private-hand` and two real
buttons in `.game-hand-window`, then create
`StarGamesHandBrowse(hand, previous, next)`. It adds counted end chevrons using
the shared party-hand cue, with tap/hold browsing and unchanged card targets.
Call `update()` after replacing hand contents and `destroy()` on page exit;
continue using `StarGamesDragScroll` on the hand itself. Modules own hand limits
and may apply `game-danger-text` to counts above their limit. Native
`draw_table_stats` metrics accept optional `color` for the same static feedback.

`StarGamesActivityEntries(container, entries)` renders literal `text`/`parts`
into existing shared activity surfaces, retaining scroll on repeated snapshots.
Native `GameActivityLog` and browser entries accept JSON-safe part
`icon:"bank"|"cards"|"property"|"house"` alongside text and readable
identity colors. Keep a complete literal `text` for accessibility. Use directional
arrows for accepted transfers and the shared separated/compact feed styles for
long histories. Filter a personal history to its authoritative participants
before `send_state`; omit unrelated history from public broadcast packets.
The hidden template examples demonstrate these optional hooks.

Target previews may start with selected index `-1` in the shared native/browser
players or cards presentations. No target is highlighted until an explicit
choice. Modules must disable Play until a valid selection exists and submit
that complete offered command with the current revision. Preserve the choice
across identical snapshots and invalidate it when its offered command changes.
`game-top-controller` opts a fitted browser table into top alignment, with its
independent connection header. The template includes hidden examples of these
public collection components. Standard playing cards use fixed ivory faces and
red/black suit inks in both renderers, independent of the surrounding theme.

Run `tests/controller_viewport.gd` and `node tests/controller_viewport.mjs` for
synthetic HTTP, explicit-choice, scaled-input, navigation/refresh and high-
resolution phone-frame checks without any installed game modules.

### Staged card selection and centered actions

`GameCardGrid.dim_selected=true` dims selected faces while retaining the selected
border, pressed state and literal accessible name. Optional `selection_limit`
(zero means unlimited) prevents selecting more cards than a decision allows.
Browser `StarGamesCardGrid(tiles,{dimSelected:true})` provides the same face
dimming through each tile's `is-selected`/`aria-pressed` state. Modules stage IDs,
show a selected/required counter, and expose confirmation only when the complete
selection is valid. Selection never submits a card; the host validates ownership,
count, distinct IDs, phase, sender and revision before an atomic commit.

`GameActionRow.centered_button` optionally anchors one of its visible Buttons at
the row's exact midpoint even when the labels on either side differ. Other rows
keep their normal group centering. Use the shared wide/bottom auxiliary and
embedded replay flags on `GameScreen.center_board` for a bottom dock; keep the
same reserved height through decisions and results. The template demonstrates
both optional components.

`set_phase_dialog_width(dialog, maximum_width, true)` may expand an existing
compact sheet for a larger card-selection grid, still clamped to the viewport.
Omitting the third argument keeps its normal width cap. Restore the normal cap
when returning to a compact response/payment decision.
