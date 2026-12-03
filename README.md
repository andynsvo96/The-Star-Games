# The Star Games

A local party and solo game framework built with Godot 4.7. Host on Windows, macOS, or Android, and let up to 16 players join with browser controllers on the same Wi-Fi network.

This public repository contains the launcher, shared host UI, browser controller SDK, development tools, and [game template](Games/_Template). **Songs, music libraries, playable game modules, and their artwork, audio, and other game-specific assets are not included.** Music (including `asset/music/` and `asset/lobby_songs/`) and playable modules stay on the development PC and are excluded from future commits. A fresh clone needs your own locally supplied games and music.

## Features

- A shared host screen and phone or tablet controllers.
- Local play with offline browser controls and QR-code joining.
- Solo play and computer opponents in supported games.
- Saved profiles, scores, and host preferences.
- Responsive layouts, reduced motion, and customizable artwork and audio.
- A 16:9 host canvas and scalable portrait phone controllers with a 9:19.5 width-to-height ratio, including wide desktop browsers and internet-forwarded connections.
- A Debug menu with autoplay sessions and selectable local browser controllers for testing.

## Current local game catalog

The development installation currently has 16 menu entries covering the games and variants below. This list describes that local installation; these modules are not distributed in this repository.

| Game | Description |
| --- | --- |
| Battleship | Place a secret fleet and sink your opponent's ships. |
| CATAN | Build and trade with 3–6 human/computer seats, including the current paired-turn extension. |
| Charades | Classic, Heads Up, Guess Who, and an in-person team Chain with editable word categories and shuffled prompts. |
| Checkers | Jump opposing pieces, crown kings, and control the board. |
| Chinese Checkers | Race ten marbles across a star with 2-6 human/computer seats. |
| Draughts | International draughts on a 10×10 board; Flying Kings defaults on. |
| Alquerque | Capture twelve opposing pieces along a 5×5 network of points. |
| COUP | Bluff, challenge and eliminate rival influence with 2-6 human phone players. |
| Chess | Classic, Chess960 and Crazyhouse; four-player Bughouse and Free for All. |
| Connect Four | Classic, Spin, Pop Out, Power Up, and the two-grid 4×4 for up to four players. |
| Jeopardy | Buzz from your phone, answer aloud or type, and play editable trivia boards. |
| Mafia | Use discussion, secret roles, and votes to uncover the Mafia. |
| Monopoly Classic | Buy, trade, and develop properties on the original US board. |
| Monopoly Deal | Bank, trade, and steal cards to complete three property sets. |
| Pictionary | Draw on your phone while the other players guess the word. |
| Poker: Texas Hold'em | No-Limit Texas Hold'em tournaments with friends or computers. |
| Poker: Omaha | Four-card Pot-Limit Omaha High tournaments. |
| Quoridor | Race across the board while placing walls to slow your rivals. |
| Spyfall | Ask questions and find the spy who doesn't know the location. |
| Tic Tac Toe | Classic, Ultimate, Sliding, Reverse, and 3D against a friend or computer. |
| UNO | Match cards and empty your hand in Classic, Flip, or No Mercy. |

Player limits and solo options vary by game. Checkers opens its last selected mode
directly, with Regular Checkers, Chinese Checkers, Draughts, and Alquerque in host
**Settings > Game mode**. Changing mode starts a fresh board with that mode's
rules, background, theme and controls; completed session totals stay with each
mode until leaving Checkers. Settings stays open through mode changes and closes
only with **Close**. Back returns straight to Games. With 3–6 connected
players, opening Checkers automatically selects Chinese Checkers, even when a
two-player mode was last selected. Two-player modes stay disabled until
the party size fits. An offline admitted member must reconnect before switching.
Monopoly and Poker each group two variants. Connect Four uses the same mode
switcher as Checkers. Each mode has its own scene, board, pieces, player panels
and illustrated help on host and phones. Classic keeps its saved preferences
and standings. The first four modes use two seats. Three- and four-phone
parties open 4×4, which supports lines within or across its two grids.
One completed board gives one win, with results, session history and Play Again
after the pieces settle. Replays rotate the starting seat. Host Settings, host
Help and disconnects pause play.
Connect Four uses molded-plastic board artwork with a landing preview and one
pointer at the aimed column. The player cards in Spin show weighted-disc
availability. Pop Out shows discs on the board and successful pops. Power Up
shows remaining charges.

Tic Tac Toe uses the same **Settings > Game mode** switcher and remembers the
last selected mode. Ultimate uses nine linked mini-boards. Sliding introduces
piece movement after placement. Reverse awards the win to the opponent of the
player who makes three in a row. 3D uses four 4×4 layers, shown together on the
host and selected with tabs on phones. Each mode has its own artwork.

Draughts and Alquerque support solo, one-phone and two-phone play, with their own
backgrounds, artwork and saved preferences. The host can switch Draughts' Flying
Kings off as a house rule; changing it restarts the board and keeps completed wins.

Each Checkers mode keeps its own board and scenery. Player panels show current-game
pieces or home progress and clocks; session win/loss totals are omitted. A **?**
button opens illustrated instructions on host and phones, outside the compact
host Settings form. Settings and host help pause play. Results include round
statistics with **View Board**, **Results**, and one **Play Again** action.
With one human against computer opponents, **Teaching mode** enables an Easy
training opponent, explained legal hints and **Take Back** for the previous human
turn and its computer replies. Coaching preferences are saved separately per mode.
**Guided gameplay** is available in every mode, off by default, for automatic
piece and legal-destination highlights. **Last Move Indicator** also defaults
off in every mode; enabling it highlights the previous move's endpoints,
including Alquerque's translucent squares. **Force Jump** defaults on in Regular
Checkers, Draughts and Alquerque; switching it off permits declining a capture
while preserving the requirement to finish any started jump chain.
Native boards and the Regular Checkers, Draughts and Alquerque phone boards
support dragging a piece as well as selecting and placing it. Chinese Checkers
phones tap to move and use the shared CATAN camera to drag/pinch/scroll the map.
Host help sits beside Settings, above larger centered boards.
Player counter groups are centered; every mode uses individually themed player
panels with a breathing turn glow on the host. Phones highlight only their own
name during their turn. Chinese Checkers gives each player a separate frame.
All modes use larger illustrated phone titles and centered boards. Phone Help sits at the
upper right; Enlarge and its dialogs are removed in every mode. Chinese Checkers
zooms directly across the screen, with fixed-size input targets and a fitted
starting view. Short landscape puts stats beside the board.

On a phone player's turn, the multiplayer host can click a legal piece and a
legal destination to suggest a move. White guide cues and an animated white ghost
appear on the host and phones, distinct from the player's gold selection, even
with automatic Guided gameplay off. The ghost stays at its suggested destination
until another suggestion or a real move; clicking the source again clears it.
Guidance never moves a real piece, advances the revision or awards anything; the
player retains control. Pauses freeze the preview and reconnect restores it.

Chess now uses a larger centered wood board, compact current-game player panels,
turn glows, drag/tap controls and illustrated help/promotion choices on host and
phones. Results show round statistics with View Board and one Play Again.
Grouped Settings keeps play running and offers clock presets and one Guided gameplay
switch for move guides, coordinates and last-move highlights. Coral crossed-swords
cues identify pieces with a legal optional capture; selecting one marks the
opposing pieces it can take. **Tutorial**
uses compact illustrated pages grouped into Piece Moves, Rules & Tactics and
Playing, with **Tutorial Mode: On/Off** at the top right for solo/computer coaching
and an adjacent **×** to close. All guide illustrations demonstrate moves with
origin ghosts, movement paths and destination rings. Tap the picture to pause or
resume its loop; a red border marks a paused image and lesson text stays fixed.
Reduced motion keeps an annotated static
diagram. Bughouse and Crazyhouse share
an always-visible reserve tray for the playing host and phones, replacing the
solo Bughouse reserve popup.
Tutorial automatically enables those aids, explains risky moves and immediate
mate threats, offers position-specific plans, optional examples and Take Back.
Default keeps the wood board and royal study; Marble Court has been removed.
Host white ghost suggestions guide phone players
without moving their pieces. Coaching is limited to one human against the computer;
two-phone scoring, replay color swaps and offline reconnection remain supported.
Playing hosts and phones keep their own Chess army at the bottom after replay,
including Free for All seat changes. A public multiplayer host starts with White
at the bottom and can use **Rotate Board** to turn its display clockwise by 90
degrees per press through all four sides with an animated turn. Reduced motion
changes the view immediately. This cosmetic view leaves moves and
each phone's perspective unchanged; playing hosts use automatic orientation.

Chess offers **Default** and **Chibi** under **Settings > Appearance > Skin**
in all five modes. Fantasy has been removed; earlier saved Fantasy choices fall
back to Default. Chibi uses the original ivory adventurers, gothic black army,
red warriors and blue frost elves, including their counters and tutorials.
Both skins use White, Black, Red and Blue in Free for All, with matching shape
markers. Gold and Green armies have been removed. Chibi retains its original
512px character cells as direct PNG textures, with pre-rendered illustrated
guides that avoid duplicating sprites inside SVGs. Default pieces and board
frames remain vectors. The host prepares artwork for the supported zoom range
once and reuses it during gestures; phones paint at the actual zoomed dimensions.
Equal frame insets keep the cross board centered inside its border. All artwork and
dependent tests remain local with the playable modules.

Chess opens its remembered eligible mode through a single collection entry.
Host **Settings > Game mode** selects Classic Chess, Chess960 (Fischer Random),
Crazyhouse, Bughouse or Free for All. Every mode has independent scenery,
board artwork, matching player panels, title and gameplay preferences. Choosing a
skin applies across all five Chess modes and is remembered across launches.
The skin menu reuses validation for unchanged media, and live switching reuses
already loaded artwork to reduce pauses.
Two-seat and Bughouse Default pieces keep Classic's ivory/ebony finish; Free
for All adds red and blue vector finishes and distinct markers for all four armies.
Player names/side labels lead directly into counters, with turn glows replacing
routine turn text.
Classic, Chess960 and Free for All use more of the available board area.
Guided gameplay includes flat coordinate lettering in each board's frame,
including both Bughouse boards, without separate coordinate or last-move settings.
Solo hosts can select
any mode, with three computers filling Bughouse and Free for All. One/two-phone
parties can play the three two-seat modes; three or four connected phones open
the four-player expansion automatically, defaulting to Bughouse when the saved
choice does not fit. Three humans receive a computer fourth seat; computer games
are practice and do not change saved standings. Bughouse runs two
simultaneous team boards with captures transferred to the partner's reserve.
Ivory/charcoal player cards follow each army's current piece color, including
after replay swaps, and show reserve icons with compact board labels. Solo
Bughouse boards face the host and partner with their pieces at the bottom.
Bughouse's saved computer difficulty also controls pacing: Easy 4.5 seconds,
Medium 3 seconds and Hard 2 seconds, measured after settled movement.
Free for All uses a four-sided cross board and last king standing. Its host and
phone boards use CATAN's drag-to-pan and scroll/pinch-to-zoom controls across the
screen, with Home to fit. Tap a piece and its destination to move; camera
gestures never move pieces. Mode changes
start fresh boards and retain completed per-mode totals until leaving Chess;
offline admitted players must reconnect before switching. These playable modules,
their artwork and dependent tests remain local.

The local Poker variants include optional cinematic community-card reveals,
all-in win odds, and individual player histories opened from their stat plaques
on the host or browser controller. Cinematic Reveals defaults on in Table Settings.

Game-specific menu icons and their source artwork also remain local.

The local folders follow those menu groups. Checkers modes live inside
`Games/checkers/`, Chess modes inside `Games/chess/`, Connect Four modes inside
`Games/four-in-a-row/`, Tic Tac Toe modes inside `Games/tic-tac-toe/`, Monopoly
variants inside `Games/monopoly/`, and Poker
variants inside `Games/poker/`. Each mode has its
own subfolder and manifest. Remove a mode subfolder, then restart or select
**Scan for Games**, to grey out that mode in its chooser or host Settings.
Restore the folder and scan to enable it again. Other modes and saved settings
remain available. See [Games catalog](Games/README.md) for the folder names.

## Run locally

1. Install [Godot 4.7](https://godotengine.org/download/archive/) and download or clone this repository.
2. Add your own game module under `Games/<game-id>/`, starting with `Games/_Template` and the [Creating a Game](docs/CREATING_A_GAME.md) guide. The template is hidden from game selection, so a fresh clone has no playable games.
3. Open `project.godot` in Godot and press **F5**. Windows and macOS users can also use `launch_windows.bat` or `launch_macos.command`.
4. For party play, open a lobby and connect each phone or tablet to the same Wi-Fi network.
5. Scan the lobby's QR code or open its local join URL in a browser.
6. Once everyone has joined, press **Play** in the lobby and choose an installed game.

Allow local-network access if your firewall prompts you. No controller app is required.

## Customization

Host Settings includes sound, reduced motion, and other preferences. On desktop, **Settings > Asset Editor** lets you replace artwork, backgrounds, and audio, with previous files saved in `Backups/`.

The title screen, lobby, and game selection share one shuffled playlist from
`asset/lobby_songs/`. Moving between these menus or opening and closing Host
Settings keeps the current song playing at its current position.

Entering a game from the menus starts a fresh shuffled song from `asset/music/`;
returning to game selection starts a fresh menu song. In-game settings, replays,
and collection variant changes keep the current game song. Songs do not repeat
until the shuffle is exhausted, and consecutive tracks differ when multiple songs
are available. A manual music pause remains in effect across navigation.

Every installed local game and collection chooser supports named cosmetic skins.
In **Asset Editor > Themes**, choose a game, duplicate its protected **Default**
skin (called **Classic** in Monopoly Classic), and replace artwork or sounds.
Save, then select **Use skin** to use it the next time that game opens. Default
keeps the game's current appearance; missing custom slots inherit it. Battleship's
top-right **Settings** button beside music contains a live **Skin** selector and
one **Special Powers** house rule, off by default. Skin changes apply immediately
on the host and connected phones, preserving the current battle. Monopoly's existing
in-game skin selectors remain available. Skin choices are saved per game;
Chess shares one choice across its five modes.
The host can change Battleship's Special Powers rule at any time; changing it
during battle restarts fleet setup and preserves completed session wins/history.

The local Battleship installation also includes **Age of Sail** in that Skin
selector: a cinematic sailing-era fleet, stormy background, title, timber/brass
boards, period sounds and themed special-power effects. Its ship lengths,
targeting, costs, timing, scoring and private-state rules are identical to Default.
Like other playable modules and their media, this skin stays local and is not
bundled in the public repository.

**Galactic Warfare** is the third local Battleship skin: Mothership / Fighter
Squadron, Dreadnought / plasma Barrage, Battlecruiser / Twin Blasters, Starship /
Quantum Scanner, and Interceptor / Laser Cannon. The backdrop shows a space fleet
firing lasers. Ships warp into place, weapons use dry blaster sounds, and
destroyed ships have a reactor breakup cue. These cosmetic changes preserve the same rules,
costs, targets, timing and private state. It uses the same live Skin selector and
remains local with the playable module and its media.

The asset browser opens with **Launcher** and each detected game collapsed.
Expanding a category scans only that library in the background, then adds its
asset rows progressively. Older `asset/<game-id>/` source folders also appear
under their detected game. Reopening a loaded category reuses its inventory for
that editor session. **Search loaded assets** filters those loaded libraries;
**Expand All** explicitly loads every category. Each
asset has a **Skin** section, with existing source artwork shown as **Skins:
Default**. Protected game artwork opens its matching slot through **Edit skins
in Themes**. The **Themes** button is at the right of the editor header. Themes
separates game/skin controls, a blue asset browser with search, group and sorting
filters, and an asset preview. Skin validation runs in the background; asset
tiles and visible thumbnails load progressively so large libraries stay responsive.

Install FFmpeg on the host for desktop media that needs conversion. Original media stays in `asset/`; converted files are cached in user data.

## Development

- [Creating a Game](docs/CREATING_A_GAME.md): module structure, shared UI, and controller APIs.
- [New Game Prompt](docs/NEW_GAME_PROMPT.md): a starting outline for new modules.
- [Debug Tools](docs/DEBUG_AUTOPLAY.md): browser testing, autoplay controls, and the reusable module adapter.
- [Contributor Instructions](AGENTS.md): coding conventions and verification requirements.
- [Automatic GitHub Sync](docs/GITHUB_SYNC.md): background publishing, status, and pause controls.
- `Games/_Template/` contains the public module template, `scripts/` shared host code, and `web/` shared browser assets. Other `Games/` folders, all song libraries, and game-specific source media are ignored by Git.
- Public tests use shared framework code, the template, or synthetic fixtures. Module-dependent test suites stay local with the games; public CI runs without them.

With Godot available as `godot` on your PATH, run these checks from the repository root:

```sh
godot --headless --editor --path . --quit
godot --headless --path . --script res://tests/run_tests.gd
godot --headless --path . --script res://tests/network_smoke.gd
godot --headless --path . --script res://tests/ui_smoke.gd
godot --headless --path . --script res://tests/music_smoke.gd
godot --headless --path . --script res://tests/session_media.gd
godot --headless --path . --script res://tests/asset_editor_fixture.gd
```

A plain HTTP request, TLS probe or malformed bytes sent to the WebSocket port
can produce Godot's `Missing or invalid header 'upgrade'` and UTF-8 diagnostics.
These diagnostics belong to rejected connections. The LAN
server contains expected parser diagnostics during unauthenticated handshakes,
counts rejected handshakes, and retains error reporting for established sockets
and game code. Binary/oversized HTTP headers are rejected before UTF-8 decoding.
The controller page uses the HTTP join port; its SDK connects to the next port
for WebSockets automatically.

Export presets are included for Windows, macOS, and Android. Install the matching Godot export templates to build them; keep generated builds in `builds/`.
