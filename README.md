<p align="center"><img src="public/lofiland-logo.png" alt="Lofiland" width="200"></p>

<h1 align="center">Lofiland</h1>

<p align="center"><b>Lofi the Yeti's multiplayer voxel theme park, built on Sui.</b><br>
Sixteen scored games and rides in one shared world, a university to study in, and a steam train to the<br>
water wells Lofi Foundation builds. Free to play, no wallet needed. Every light in Lofiland stands for clean water.</p>

<table align="center">
<tr><td>▶️ <b>Play (judges)</b></td><td><a href="https://lofiland.vercel.app/?judge"><b>lofiland.vercel.app/?judge</b></a>: straight into the park with a one-click guide. No wallet needed, gas is on us, desktop or phone.</td></tr>
<tr><td>🎬 <b>Demo video</b></td><td><a href="https://youtu.be/Hq3ay5OysL4"><b>Watch it on YouTube</b></a> (5 minutes, 1080p60, with subtitles)</td></tr>
<tr><td>🎓 <b>New: the school</b></td><td><a href="https://youtu.be/f7XHHlZnt2I"><b>Watch the follow-up</b></a> (2 minutes: the Coding Cave and Lofi University)</td></tr>
<tr><td>🐉 <b>New: Lofimon</b></td><td><a href="https://youtu.be/e-AnNfF9aBI"><b>Watch the trailer</b></a> (70 seconds: thirty creatures, a Colosseum, and duels with friends)</td></tr>
<tr><td>📊 <b>Live on Sui</b></td><td><a href="https://lofiland.vercel.app/api/stats">/api/stats</a>: wallets that have played on chain, scores posted, gifts made from inside the park</td></tr>
<tr><td>💧 <b>Lofi Foundation, live</b></td><td><a href="https://lofiland.vercel.app/api/foundation">/api/foundation</a>: every SUI and USDC gift its mainnet address has received</td></tr>
<tr><td>📦 <b>Move package</b></td><td><a href="https://suiscan.xyz/testnet/object/0xe8b562aa6390a9eae62a97f9fd3b746058f081770f93898e2b629c58acb7b892"><code>0xe8b5…b892</code></a> on testnet: 8 modules, 67 tests, 5 versions</td></tr>
</table>

<table align="center">
<tr><td width="50%"><a href="https://youtu.be/Hq3ay5OysL4"><img src="docs/screenshots/demo-video.jpg" alt="Watch the Lofiland demo video on YouTube: Lofi on his snowboard in front of the Devil's Drop, with the words A Yeti Built This"></a></td><td width="50%"><a href="https://youtu.be/f7XHHlZnt2I"><img src="docs/screenshots/school-video.jpg" alt="Watch the school video on YouTube: Lofi in a graduation gown in front of the university, with the words A Yeti Built a School"></a></td></tr>
<tr><td align="center">▶ <b>The demo video</b> (5 min)</td><td align="center">▶ <b>The school video</b> (2 min)</td></tr>
<tr><td colspan="2" align="center"><a href="https://youtu.be/e-AnNfF9aBI"><img src="docs/screenshots/lofimon-video.jpg" alt="Watch the Lofimon trailer on YouTube: Lofi with a snow globe, two small creatures beside him and an ice dragon behind, with the words A Yeti Found 30 Monsters" width="50%"></a></td></tr>
<tr><td colspan="2" align="center">▶ <b>The Lofimon trailer</b> (70 s)</td></tr>
</table>

<p align="center"><img src="docs/screenshots/park.jpg" alt="Lofiland from above: the Frost Colosseum, the Lofi Big Top, the Glow Wheel, the Giant Claw, the Lofi Arcade, the Well of Light, the sleigh race and the Devil's Drop" width="900"></p>

Built for **CLAY Hackathon III** (Lofi × Sui, mini-game track) on the Sui stack: Move, `sui::random`, sponsored
gas, one-click Guest Passes, Google sign-in through Slush, Walrus, DeepBook, SuiNS, Kiosk, and real gifts on mainnet.

<p align="center"><b><a href="#judges-start-here">Judges: start here</a> · <a href="#contents">Contents</a> · <a href="#every-game-and-ride">Every game and ride</a> · <a href="#what-sui-does-in-the-park">What Sui does</a> · <a href="#run-locally">Run it</a></b></p>

---

## Judges: start here

**No wallet, no install, no gas.** Open **[lofiland.vercel.app/?judge](https://lofiland.vercel.app/?judge)**: it skips the title and the
prologue, and a card of one-click stops sits on the left. Esc always brings you back to the park.

| You have | Do this | You'll have seen |
|---|---|---|
| ⏱️ **2 minutes** | Press **Watch** on *Fly over Lofiland*, or play the [trailer](https://youtu.be/e-AnNfF9aBI) (70 s) | The whole park, and its newest corner |
| ⏱️ **5 minutes** | **1.** *Seven cave rides* → any ride, and finish a run<br>**2.** Post the score from the result card **as a guest** (or press **P**)<br>**3.** *Scores on Sui* → find it on the ride's board<br>**4.** *Foundation, live* → light the **Well of Light** | A new address with 0 SUI putting a replay-checked score on chain and minting two keepsakes |
| ⏱️ **15 minutes** | Add **Lofimon** (choose a friend, win a battle, throw a globe), one department of **Lofi University**, and the **Water Express** to the wells | What the park is for |
| 📖 **Only this page** | The criteria below, then [What Sui does](#what-sui-does-in-the-park), the [trust model](#trust-model) and the [on-chain proof](#deployed-testnet) | Each claim, with its code and its transaction |

### CLAY's criteria, and where to look

| Criterion | Lofiland | See |
|---|---|---|
| **Novel, scales long term** | A whole park with an Arena SDK and an on-chain registry anyone can propose to; open plots wait in the district; the Water Express gains a stop each time the Foundation finishes a well. | [Arena SDK](ARENAS.md) · [Roadmap](#roadmap) |
| **Onboards users / adds to TVL** | Free with no wallet; the Coding Cave and Lofi University teach newcomers what Sui and Move are; one-click Guest Pass, Google sign-in and zero gas for the first on-chain step; invite links and quick chat; the Big Top leads to $LOFI (priced on chain), the Mystic Yetis and the ambassadors; holder perks; gifts are real SUI on mainnet; [live numbers](https://lofiland.vercel.app/api/stats) anyone can check. | [Live numbers](https://lofiland.vercel.app/api/stats) · [Coding Cave](#the-coding-cave-learn-move-then-race) · [University](#lofi-university) |
| **Uses Sui's resources well** | Move with soulbound and transferable objects, ed25519 attestations over replayed rounds, `sui::random`, sponsored transactions, Kiosk, Display V2, Walrus, DeepBook, SuiNS, the Clock, gRPC and GraphQL, mainnet reads, testnet and mainnet in one wallet kit. | [What Sui does](#what-sui-does-in-the-park) · [Sui stack](#sui-stack) · [On-chain proof](#deployed-testnet) |
| **Integrity and passion** | Lofi Foundation's water mission runs through it: the prologue, the Well of Light, real gifts with no custody, a live videotron, and a train to the wells built from the Foundation's own photos (Umerkot, the villages, Indonesia with Komodo Water). Free to play, no pay-to-win; its limits are written down. | [Water Express](#the-water-express-to-where-the-gifts-go) · [Trust model](#trust-model) |
| **X factor** | A 3D prologue, rides and an arcade inside the 3D world, a university with ten working departments, Mystic Yetis worn by Lofi, statues and mascots from holders' own art, 38 people living their day along the railway, an aurora the community unlocks together. | [Every game and ride](#every-game-and-ride) · [Lofimon](#lofimon-thirty-snow-creatures-and-a-colosseum) |

<details>
<summary><b>Every stop on the judges' card</b></summary>

| Stop | What you'll see |
|---|---|
| 🎥 **Fly over Lofiland** | A two-minute camera tour of the whole park (Esc stops it). |
| 🏔️ **Seven cave rides** | The Ride Pass: pick any of the seven; every run is recorded so the server can replay it before signing its score. |
| 🐉 **Lofimon** | Into the Frost Colosseum: thirty snow creatures to battle and to catch in snow globes. |
| 🎓 **Lofi University** | Straight onto the campus: ten departments, each with lessons, an experiment you control and a quiz. |
| 🚂 **Water Express** | A steam train through the ice cliff to the wells Lofi Foundation builds: Umerkot, the village wells, Indonesia. About two minutes. |
| 💧 **Foundation, live** | The Well of Light and its videotron, reading every gift to Lofi Foundation's address on mainnet. |
| 🎪 **Lofi Big Top** | All of Lofi under one tent: $LOFI priced on chain, the Foundation, Mystic Yetis, merch, ambassadors, CLAY and FrostFi. |
| 🐾 **Mystic Yeti wardrobe** | Lofi wears the Mystic Yeti you hold, read from mainnet; try it with a demo wallet of five real yetis. |
| ⛓️ **Scores on Sui** | The on-chain boards. Post a score as a guest in one click, or with any Sui wallet that supports testnet: gas is on us. |

</details>

<table>
<tr><td width="50%"><img src="docs/screenshots/judges-guide.jpg" alt="The judges' guide card over the park"></td><td width="50%"><img src="docs/screenshots/water-express-station.jpg" alt="Lofi on the Water Express platform: the steam train, the level crossing and the water tower"></td></tr>
<tr><td><b>The judges' guide</b> (<code>?judge</code>)</td><td><b>The Water Express</b> waits in a bay of the ice cliff</td></tr>
</table>

## Contents

**The park**

- [Why it's different](#why-its-different): the short version
- [Every game and ride](#every-game-and-ride): all 16 scored games, and everything else
  - [Seven cave rides](#seven-cave-rides)
  - [The Lofi Arcade: four cabinets](#the-lofi-arcade-four-cabinets)
  - [Quick games in the park](#quick-games-in-the-park)
  - [Rides, prizes and shows](#rides-prizes-and-shows)
  - [Things to do between games](#things-to-do-between-games)
- [The Coding Cave: learn Move, then race](#the-coding-cave-learn-move-then-race): a professor, 42 questions, compiler-checked
- [Lofi University](#lofi-university): ten departments on a campus after Oxford
- [Lofimon: thirty snow creatures and a Colosseum](#lofimon-thirty-snow-creatures-and-a-colosseum): battles, catching, the Frost Cup, duels
- [The Water Express: to where the gifts go](#the-water-express-to-where-the-gifts-go): Umerkot, the village wells, Indonesia
- [Lofi's world, inside the park](#lofis-world-inside-the-park): the Foundation, $LOFI, Mystic Yetis, CLAY

**On Sui**

- [What Sui does in the park](#what-sui-does-in-the-park): each on-chain moment and its file
- [Sui stack](#sui-stack): every piece, what for and why
- [Architecture](#architecture): one diagram
- [Trust model](#trust-model): what is checked, and what is not proven
- [Deployed (testnet)](#deployed-testnet): ids and transactions to open

**The project**

- [Built not to break](#built-not-to-break): what happens when something fails
- [Security & testing](#security--testing): 67 Move tests, replays, checks
- [Roadmap](#roadmap)
- [Run locally](#run-locally)
- [Host it](#host-it)
- [Repo layout](#repo-layout)
- [Credits](#credits)

## Why it's different

Most entries are one minigame with a leaderboard. Lofiland is a place, and it is about something.

- 🎡 **A whole park.** 7 cave rides, 4 arcade cabinets, minigames and community arenas, a coaster, a Ferris
  wheel, a giant claw, a parade with fireworks, the Lofi Big Top and a train, in one world, with other players
  walking it beside you.
- 🎓 **You leave knowing something.** The [Coding Cave](#the-coding-cave-learn-move-then-race) teaches Move with code that
  the real Sui compiler has checked; [Lofi University](#lofi-university) has 30 short lessons in ten subjects, among
  them Move and Sui, order books, and why clean water saves lives.
- 💧 **Real gifts, real wells.** A gift is real SUI on **mainnet**, straight from the player's wallet to Lofi
  Foundation's published address (the game never holds it); the contract mints a soulbound **Patron Lantern**
  once per gift. The **Water Express** then takes you to the places those gifts go, built from the Foundation's
  own photos and posts.
- 🔐 **No wallet to play, and none to go on chain.** **Play as guest** makes a testnet-only Guest Pass in
  one click; any Sui wallet that supports testnet works too, and Slush signs in with Google. The game sponsors its own transactions, so a
  brand-new wallet holding 0 SUI posts scores and mints keepsakes.
- ✅ **Scores you can trust.** Every arcade round and ride run is **replayed on the server with the game's own
  rules** before an ed25519 attestation is signed; Move checks the signature, the sender, the expiry and a
  single-use nonce.
- 🎲 **Fair by Sui.** Once a day `sui::random` picks the Lucky Ride that pays double, and nobody, the game
  included, chooses it.
- 🐾 **Your Mystic Yeti, worn by Lofi.** A wallet's Mystic Yetis are read on mainnet, kiosks included; Lofi takes
  on the chosen yeti's look in the park, in the rides and for other players.
- 🤝 **Played together.** Presence shows everyone in the park; **T** sends safe quick-chat lines and an
  **invite link** drops a friend right next to you. On **Yeti Kart** up to six of you race from the same light;
  on **Walrus Fishing** each friend rows up in a boat of their own, with a Walrus of their own; in the **Coding Cave** up
  to six take the desks and start together. The others are
  company, never part of the rules, so every score is still replayed and signed as if you had played alone.
  And in the [Frost Colosseum](#lofimon-thirty-snow-creatures-and-a-colosseum) two of you can **duel** with your Lofimon.
- 🧩 **Built to grow.** A new minigame is one file and one registry line; it gets a plot, a gate sign and a
  board on Sui, and anyone can propose one on chain ([ARENAS.md](ARENAS.md)).

## Every game and ride

Sixteen games post to a board of their own on Sui, and around them is a park to be in. Everything is free. Games pay
snowflakes (❄), the park's play money, which never touches the chain. Phones get touch controls.

**On chain, how is a score checked?** *Replayed*: the server plays your round again from its recorded inputs and signs only
if it reaches the same number. *Capped*: a ceiling and a rate limit, because the result depends on where you walk or click.

### Seven cave rides

Caves in the hills round the park. Walk in, or press **G** for the Ride Pass. All seven are replayed.

| Ride | What you do | Controls | Length | With friends |
|---|---|---|---|---|
| 🏄 **SUI Surfers** | Run three tracks through four places with the Walrus conductor behind you: roofs, ramps, snowboards, a jetpack, super sneakers, a magnet, missions, and L-O-F-I to spell | ← → tracks · ↑ jump · ↓ roll · Space snowboard | 3 min | |
| 🏎️ **Yeti Kart** | Three laps of the Glacier Raceway against five Mystic Yetis. Drift for a boost, hit the ice pads for another | ↑ gas · ← → steer · hold X to drift | 3 laps | Up to 6 on one start light |
| 🎣 **Walrus Fishing** | Cast, strike when the bobber dunks, and reel before the line snaps. Nineteen catches in the Fishdex, from an Old Boot to legendaries | Hold and let go of Space · F Fishdex | 3 min | Up to 4, a boat and a Walrus each |
| ⛏️ **Cave Tycoon** | *Crystal Rush*: dig as deep as you can past falling boulders. *My mine*: a mine you own on Sui, digging while you are away | Arrows dig · F my mine | 2 min | |
| 🗡️ **Mystic Dungeon** | A turn-based roguelike, ten floors, new each run. Thirteen relics, and the Ancient Yeti on floors 5 and 10 | Arrows move and attack · Space potion · X bomb | 6 min at most | |
| 🔑 **Jeet Escape** | Break out of a mountain prison: eight rooms of penguin guards, torches, keys, levers, crates and vents | Arrows move · tap or hold X to tiptoe · Space levers | 6 min at most | |
| 💻 **[Coding Cave](#the-coding-cave-learn-move-then-race)** | Eight lessons in Move, then a race through ten questions | Number keys or arrows · F lessons | 3 min | Up to 6 at the desks |

<table>
<tr><td width="33%"><img src="public/rides/sui-surfers.jpg" alt="Lofi spinning on a snowboard above the tracks in SUI Surfers"></td><td width="33%"><img src="public/rides/yeti-kart.jpg" alt="Yeti Kart on the Glacier Raceway"></td><td width="33%"><img src="public/rides/walrus-fishing.jpg" alt="Lofi and the Walrus in their boat"></td></tr>
<tr><td><b>SUI Surfers</b></td><td><b>Yeti Kart</b></td><td><b>Walrus Fishing</b></td></tr>
<tr><td width="33%"><img src="public/rides/cave-tycoon.jpg" alt="Digging down the shaft in Cave Tycoon"></td><td width="33%"><img src="public/rides/mystic-dungeon.jpg" alt="A floor of the Mystic Dungeon"></td><td width="33%"><img src="public/rides/jeet-escape.jpg" alt="Jeet sneaking past the penguin guards"></td></tr>
<tr><td><b>Cave Tycoon</b></td><td><b>Mystic Dungeon</b></td><td><b>Jeet Escape</b></td></tr>
</table>

### The Lofi Arcade: four cabinets

Just inside the Arena District. Each cabinet is a full 2D game, plays itself while nobody is at it, and is replayed.

| Cabinet | What you do | Length |
|---|---|---|
| 🏔️ **Lofi Leap** | A platformer in three stages, a snowy meadow, the ice caves and the summit at sunset, each ending at a Well of Light | 2 min a stage |
| ☁️ **Snowball Storm** | Clear waves of smog off the sky from an icy ledge; five clean drops give triple snowballs | 3 min |
| 🏃 **Ice Runner** | Race the sunset down the mountain with the village's water; jump, slide, glide | 3 min |
| 🚰 **Water Works** | Lay copper pipe from the spring to the village well before the water flows. Seven levels | 6 min at most |

<table>
<tr><td width="25%"><img src="docs/screenshots/arcade-lofi-leap.jpg" alt="Lofi Leap: Lofi jumping between planks over a gap"></td><td width="25%"><img src="docs/screenshots/arcade-snowball-storm.jpg" alt="Snowball Storm: smog clouds over snowy hills"></td><td width="25%"><img src="docs/screenshots/arcade-ice-runner.jpg" alt="Ice Runner: Lofi running past logs and water drops"></td><td width="25%"><img src="docs/screenshots/arcade-water-works.jpg" alt="Water Works: copper pipes laid towards the well"></td></tr>
<tr><td><b>Lofi Leap</b></td><td><b>Snowball Storm</b></td><td><b>Ice Runner</b></td><td><b>Water Works</b></td></tr>
</table>

### Quick games in the park

| Game | Where | What you do | Length | Check |
|---|---|---|---|---|
| ❄️ **Snowball Smash** | Snowball Yard | Click the boards to throw. Red 1, small golden ones 5 | 35 s | Capped |
| 🎁 **Gift Catch** | Christmas Market | Run under falling presents. Gold star 5, coal −3 | 40 s | Capped |
| ⛄ **Snowman Stack** | Arena District | Drop the swinging snowball in line; three make a snowman | 45 s | Replayed |
| 🐧 **Penguin Round-Up** | Arena District | Walk round behind the penguins and herd them into the pen | 45 s | Capped |
| 🐟 **Ice Fishing** | Arena District | Hook the bite, then keep the green bar on the fish | 50 s | Replayed |

Snowman Stack, Penguin Round-Up and Ice Fishing are **community arenas**: one file each, made with the
[Arena SDK](ARENAS.md). Three more plots stand open for other builders' games.

<table>
<tr><td width="33%"><img src="docs/screenshots/snowball-smash.jpg" alt="Snowball Smash: bullseye boards behind a snow wall"></td><td width="33%"><img src="docs/screenshots/gift-catch.jpg" alt="Gift Catch: a present falling inside the glowing ring"></td><td width="33%"><img src="docs/screenshots/snowman-stack.jpg" alt="Snowman Stack: three snowballs in line on the pedestal"></td></tr>
<tr><td><b>Snowball Smash</b></td><td><b>Gift Catch</b></td><td><b>Snowman Stack</b></td></tr>
<tr><td width="33%"><img src="docs/screenshots/penguin-roundup.jpg" alt="Penguin Round-Up: penguins and a golden one near the igloo pen"></td><td width="33%"><img src="docs/screenshots/ice-fishing.jpg" alt="Ice Fishing: the reel bar beside the hole in the ice"></td><td width="33%"><img src="docs/screenshots/open-plots.jpg" alt="Two open plots in the Arena District that say Your Game Here"></td></tr>
<tr><td><b>Penguin Round-Up</b></td><td><b>Ice Fishing</b></td><td><b>Open plots</b>: your game here</td></tr>
</table>

### Rides, prizes and shows

| | What it is |
|---|---|
| 🐉 **[Lofimon](#lofimon-thirty-snow-creatures-and-a-colosseum)** | The Frost Colosseum: thirty snow creatures to battle and catch, the Frost Cup, and duels against other players |
| 🎢 **Devil's Drop** | A coaster in first person round a 9 m statue of Mystic Yeti #4695, with your top speed and a ride photo at the end |
| 🎡 **Glow Wheel** | One slow turn over the whole park |
| 🧸 **Giant Claw** | 15 ❄ a go. Steer, drop, and hope it grips: five plushies from Penguin to Golden Lofi. Claim yours as an NFT on Sui |
| 🚂 **[Water Express](#the-water-express-to-where-the-gifts-go)** | A steam train to three places Lofi Foundation works |
| 🎓 **[Lofi University](#lofi-university)** | Ten departments with lessons, experiments and quizzes, and a graduation |
| 🎪 **Lofi Big Top** | Lofi's whole world in one tent ([more](#lofis-world-inside-the-park)) |
| 🎺 **Flurry Parade** | Every few minutes: floats, a marching band and penguins, then fireworks |
| 🛷 **Sleigh Race** | Reindeer sleighs lap the track by the grandstand, for watching |

<table>
<tr><td width="33%"><img src="docs/screenshots/devils-drop-ride.jpg" alt="The Devil's Drop from the front car"></td><td width="33%"><img src="docs/screenshots/glow-wheel.jpg" alt="The Glow Wheel and its pastel cabins"></td><td width="33%"><img src="docs/screenshots/giant-claw.jpg" alt="The Giant Claw carrying a plush, with the Frost Colosseum behind"></td></tr>
<tr><td><b>Devil's Drop</b>, from the front car</td><td><b>Glow Wheel</b></td><td><b>Giant Claw</b></td></tr>
<tr><td width="33%"><img src="docs/screenshots/flurry-parade.jpg" alt="The Flurry Parade coming up Main Street under the big Santa sleigh"></td><td width="33%"><img src="docs/screenshots/devils-drop.jpg" alt="The Devil's Drop round the oni statue of Mystic Yeti #4695"></td><td width="33%"><img src="docs/screenshots/surfers-mascot.jpg" alt="Mystic Yeti #3565 boardsliding on top of the SUI Surfers cave"></td></tr>
<tr><td><b>Flurry Parade</b></td><td><b>Mystic Yeti #4695</b>, 9 m tall</td><td><b>Mystic Yeti #3565</b> on the SUI Surfers cave</td></tr>
</table>

### Things to do between games

| | |
|---|---|
| 💧 **Well of Light** | Light it once, on chain, for a soulbound Glow Lantern. At 3, 10, 25, 50 and 100 lights the sky changes for everyone |
| 🎲 **Lucky Ride** | One ride a day pays double, drawn by `sui::random` |
| 🎁 **Gift Shop** | Six hats for snowflakes, a seventh for $LOFI holders, and a daily gift that grows with your streak |
| 🐾 **Mystic Wardrobe** (**Y**) | A golden wardrobe as big as a house, just through the gate. Walk in, or press **Y** anywhere, and dress Lofi in the Mystic Yeti you hold; no yeti yet, try on five real ones |
| 🎫 **Lofiland Pass** (**Tab**) | Your wallet, yetis, plushies, every board's top ten and the Well's totals |
| 📸 **Share a moment** (**K**) | A park ticket with your scene on it, ready to post |
| 💬 **Quick chat and invites** (**T**) | Friendly set lines, and a link that lands a friend next to you |
| 🗺️ **Park map** (**M**) | Thirty-one numbered places. Pick one and a gold arrow leads you there, or go at once |
| ⌨️ **All the keys** (**?**) | Forgot a key? **?** (or the Keys button) lists every one, and each row opens what it names |

<table>
<tr><td width="33%"><img src="docs/screenshots/well-videotron.jpg" alt="The Well of Light with the Lofi Foundation videotron"></td><td width="33%"><img src="docs/screenshots/mystic-yeti-look.jpg" alt="Lofi wearing a Mystic Yeti look"></td><td width="33%"><img src="docs/screenshots/gift-shop.jpg" alt="Lofi in front of the Gift Shop on Main Street"></td></tr>
<tr><td><b>The Well of Light</b> and the live Foundation videotron</td><td><b>A Mystic Yeti look</b>, read from the holder's wallet on mainnet</td><td><b>The Gift Shop</b> on Main Street</td></tr>
<tr><td colspan="3"><img src="docs/screenshots/mystic-wardrobe.jpg" alt="The Mystic Wardrobe, a violet and gold wardrobe as big as a house, its doors open on rails of costumes"></td></tr>
<tr><td colspan="3"><b>The Mystic Wardrobe</b>, on the boulevard just through the gate</td></tr>
</table>

<p align="center"><img src="docs/screenshots/park-map.jpg" alt="The park map: numbered cave rides, games and places on a plan of Lofiland, with Lofimon picked and buttons to be led there or go now" width="720"></p>

The map is drawn from the layout the park itself is built from ([`layout.mjs`](tools/layout.mjs)), so it always matches what you
walk through. It also stands on two boards in the park: by Santa Plaza and by the videotron.

## The Coding Cave: learn Move, then race

Under the LOFI sign in the north mountain, a cave has been turned into an office: desks, monitors, and a professor in a
suit and glasses at the big screen. It is the seventh Mystic Games ride, for one player or up to six friends.

1. **Learn.** Press **F** for eight short lessons: modules, objects, abilities, ownership, references, coins, events with
   time and luck, and safety with tests. Each is a few sentences and a piece of code, with a link to the Move Book.
2. **Race.** Ten questions in three minutes, easy ones first: most fill a gap in real Move code. A right answer gives 100
   points, up to 50 more for speed and up to 50 more for a run of right ones. Alone, you race practice coders; with an
   invite link, friends take the next desks and everyone starts together, each on their own draw of questions.
3. **Find out why.** After every answer the professor explains it, and the clock stops while you read. The result card
   lists what you missed.

<table>
<tr><td width="50%"><img src="docs/screenshots/coding-cave-entrance.jpg" alt="The Coding Cave's entrance in the ice mountain, with a voxel Lofi in a suit at a desk above the sign"></td><td width="50%"><img src="docs/screenshots/coding-cave-lesson.jpg" alt="The lesson book open at Events, time and luck, with a Move module that uses sui::random"></td></tr>
<tr><td><b>The entrance</b>, under the LOFI sign</td><td><b>The lessons</b>: short, with code that compiles</td></tr>
<tr><td><img src="docs/screenshots/coding-cave-race.jpg" alt="Lofi at a desk answering a question on shared objects, with the race standings on the left"></td><td><img src="docs/screenshots/coding-cave-professor.jpg" alt="The professor pointing at the big screen after a wrong answer about sui::random"></td></tr>
<tr><td><b>The race</b>: a right answer on shared objects</td><td><b>A wrong answer</b>, and the professor says why</td></tr>
</table>

- **The questions are checked by the Sui compiler.** [`check-questions.mjs`](tools/check-questions.mjs) builds 131 pieces of
  Move: right answers must compile and wrong ones must not. Where a wrong answer would also build but mean something else,
  it is listed in the script with the reason. There are 42 questions at three levels.
- **The score can be replayed.** The rules are a pure machine ([`rules.js`](src/game/rides/coding-cave/rules.js)): a seed picks
  and shuffles the questions, so the server can play a run again from its button presses, as it does for the other rides.
- **Its board is on Sui.** It is arena 15 in the registry
  ([proposed and approved in one transaction](https://suiscan.xyz/testnet/tx/26DeuphMaHKU8vA1d2x3gi56amh8cHGBSgR1MKytf3z3)): post a score as a guest or
  with a wallet, and the top ten hangs by the cave.

## Lofi University

Between the Ice Rink and the Reindeer Stable stands a stone gate. Walk through it (**E**) and you are on a campus of its
own, modelled on Oxford: a gatehouse after **Tom Tower**, a round library after the **Radcliffe Camera**, and a graduation
hall after the **Sheldonian Theatre**, with ten departments along the quad. Yetis of every colour are at work in it, some in
gowns and caps, some in hoodies with backpacks.

<table>
<tr><td width="50%"><img src="docs/screenshots/university-gate.jpg" alt="The stone gate of Lofi University in the park, with the campus seen through the arch"></td><td width="50%"><img src="docs/screenshots/university-campus.jpg" alt="The campus from above: the round library in the quad and the departments on both sides"></td></tr>
<tr><td><b>The gate</b>, in the park</td><td><b>The Great Quad</b> and the round library</td></tr>
<tr><td><img src="docs/screenshots/university-students.jpg" alt="Lofi in a gown walking through the quad among students in gowns and on benches"></td><td><img src="docs/screenshots/university-library.jpg" alt="Inside the round library: the librarian's desk, students reading and shelves of books all round"></td></tr>
<tr><td><b>Students</b> in the quad; <b>G</b> puts your gown on or off</td><td><b>The library</b>: ask the librarian for your record</td></tr>
</table>

In each department a professor teaches three short lessons, hands you an experiment, and sets a quiz:

| Department | With | Lessons | The experiment you control |
|---|---|---|---|
| 🧪 **Science** | Professor Flask | Atoms and elements · Water, molecule by molecule · Acids, bases and pH | Titrate an acid and find where it turns |
| 💻 **Computer Science** | Professor Byte | Bits and bytes · Algorithms · **Move and Sui** | Build a number out of eight switches |
| 📐 **Mathematics** | Professor Pi | Pi · Right triangles · Sine and cosine | Turn a point on a circle and draw its wave |
| 🪐 **Astronomy** | Professor Comet | Our neighbourhood · Light takes its time · Kepler's laws | Stretch an orbit and see when the planet is fastest |
| 🫀 **Medicine** | Doctor Fern | The heart · Germs and defences · **Clean water saves lives** | Change a heart rate and see how much blood it moves |
| ⚙️ **Engineering** | Professor Bolt | Simple machines · Gears · Why bridges use triangles | Add teeth to a gear: what you gain, what you lose |
| 📈 **Economics** | Professor Coin | Supply and demand · Opportunity cost and compounding · **Order books** | Price cocoa so nobody queues and nothing is left |
| ⚖️ **Law** | Judge Drift | The rule of law · Innocent until proven guilty · Contracts | Weigh the evidence and see what it is enough for |
| 🎨 **Arts & Music** | Maestro Hue | Mixing colour · What a note is · Perspective | Slide along a piano and see each note's wave |
| 🏺 **History & Archaeology** | Professor Relic | Reading the ground · The first writing · How universities began | Travel along 5,000 years |

<table>
<tr><td width="50%"><img src="docs/screenshots/university-computer-science.jpg" alt="Computer Science: a professor in front of a screen showing 25 in binary and in Move"></td><td width="50%"><img src="docs/screenshots/university-medicine.jpg" alt="Medicine: a voxel heart, a heartbeat monitor and a skeleton"></td></tr>
<tr><td><b>Computer Science</b></td><td><b>Medicine</b></td></tr>
<tr><td><img src="docs/screenshots/university-engineering.jpg" alt="Engineering: a train of three turning gears"></td><td><img src="docs/screenshots/university-arts.jpg" alt="Arts and Music: a screen with a note's wave over a keyboard, an easel and a piano"></td></tr>
<tr><td><b>Engineering</b></td><td><b>Arts & Music</b></td></tr>
<tr><td><img src="docs/screenshots/university-experiment.jpg" alt="The Astronomy experiment: sliders stretch an orbit and move the planet"></td><td><img src="docs/screenshots/university-quiz.jpg" alt="A Science quiz question on why ice floats, answered and explained"></td></tr>
<tr><td><b>An experiment</b>: Kepler's planet</td><td><b>A quiz</b>: every answer is explained</td></tr>
</table>

**Graduating.** A quiz draws five questions from the department's seven; four right earns its seal. With all ten seals you go
to Graduation Court, where the caps go up and you can save a diploma with your name on it. Seals are kept in your own
browser, not on chain, and the diploma says what it is: *a diploma from a game: made for learning, not a real degree*.

<p align="center"><img src="docs/screenshots/university-diploma.jpg" alt="The Lofi University diploma with its ten seals, marked Demo record" width="640"><br><sub>The diploma (filmed with a demo record)</sub></p>

**Light, and checked.** The campus downloads only when you go through the gate, and the crowd is drawn in instances with
simpler models far away. [`check-university.mjs`](tools/check-university.mjs) goes through all 30 lessons, 70 questions and ten
experiments. **M** opens a map of the departments, and Esc always leads back to the park.

## Lofimon: thirty snow creatures and a Colosseum

<p align="center"><img src="docs/screenshots/lofimon-thirty.jpg" alt="The Lofimon logo over portraits of all thirty creatures with their names" width="820"></p>

At the end of the street east of the Lofi Big Top, behind the Giant Claw, stands the **Frost Colosseum**, four storeys of ice arches with a giant snow globe over its gate.
Walk in (**E**) and the park gives way to the arena: yetis filling the stands, the northern lights overhead, and wild
Lofimon out on the ice.

<table>
<tr><td width="50%"><img src="docs/screenshots/lofimon-gate.jpg" alt="The Frost Colosseum in the park, with the Lofimon sign over its gate and the Giant Claw in front"></td><td width="50%"><img src="docs/screenshots/lofimon-legend.jpg" alt="Zephyrong, a storm dragon coiled round a pearl, in the arena"></td></tr>
<tr><td><b>The Frost Colosseum</b>, behind the Giant Claw</td><td><b>A legend</b>: Zephyrong and its pearl of still air</td></tr>
<tr><td><img src="docs/screenshots/lofimon-vs.jpg" alt="The VS screen: Leviafrost against a wild Golemelt under the Lofimon logo"></td><td><img src="docs/screenshots/lofimon-move.jpg" alt="A close-up of Galegryph with speed lines and the name of its move, Thunderhead Dive"></td></tr>
<tr><td><b>Every battle</b> opens on a VS</td><td><b>A big move</b> gets its close-up</td></tr>
<tr><td><img src="docs/screenshots/lofimon-globe.jpg" alt="An Aurora Globe flying towards Sealoo"></td><td><img src="docs/screenshots/lofimon-lofidex.jpg" alt="The Lofidex: found creatures in colour, the others as shadows, and Galegryph's page"></td></tr>
<tr><td><b>A throw</b>: an Aurora Globe on its way to Sealoo</td><td><b>The Lofidex</b></td></tr>
<tr><td colspan="2" align="center"><img src="docs/screenshots/lofimon-duel.jpg" alt="A duel: Boreadrake against another player's Howlrime, the other yeti standing behind it with their name over their head, and thirty seconds to choose" width="640"></td></tr>
<tr><td colspan="2" align="center"><b>A duel</b> with another player, who stands across the ring</td></tr>
</table>

- **Choose a first friend** (Erminip, Narwee or Joltalope), then walk up to a wild one and press **E**.
- **Battles take turns, and your timing counts.** Pick one of four moves and press **Space** as the ring closes to hit harder.
  Breath builds up every turn and pays for the big moves.
- **Fights are filmed.** A big move opens on a close-up with its name across the screen; then the creature charges, dives out of
  the northern lights or lets go a blast, the hit freezes for one inked frame, and slow motion circles the one who took it. **Space** runs
  it three times as fast, and with reduced motion switched on in your system the flashes, speed lines and shaking stay off.
- **It has a sound of its own.** One tune for walking the ice and a faster one for battles, a voice for each creature (the bigger, the
  deeper), a different sound for each clan's attacks and a crowd that cheers. All of it was written for the park, in code.
- **Five clans in a ring:** Frost beats Tide, Tide beats Stone, Stone beats Storm, Storm beats Aurora, Aurora beats Frost.
- **Catch them in snow globes.** Snow, Golden and Aurora: the weaker the creature, the better a globe holds, and the odds
  are on the button before you throw.
- **The Lofidex** (**B**) keeps the ones you have found, their moves and your team of three.
- **The Frost Cup** is eight challengers in a row, from Pip, who came for the snacks, to Nonna Glacia and her three legends.
- **Duels against another player.** At the two banners across the ring, send a friend your link (it brings them straight in,
  even if they have yet to choose a first Lofimon) or wait for anyone. Everyone's Lofimon fight at level 8, so the team and the
  choices decide it: both choose at once, within thirty seconds, and the faster creature goes first.

Nobody gets hurt: a beaten Lofimon needs a nap. All thirty are original designs, sculpted for this park in
[`tools/lofimon/`](tools/lofimon), each with a silhouette of its own. The rules are one small file with no graphics in it
([`rules.js`](src/game/lofimon/rules.js)) and the same seed always plays the same battle;
[`check-lofimon.mjs`](tools/check-lofimon.mjs) plays them out to check that every fight ends and no clan runs away with it.
That is also how duels work ([`duel.js`](src/game/lofimon/duel.js)): the two browsers send each other only a team, half a seed
and their choices through a room for two on a Cloudflare Durable Object, and each plays the same battle. Both check the
health totals every turn, and a match the two disagree on is called off.

**Your Lofimon are yours, on any device.** The whole collection (creatures, levels, team, globes, Cup and duels) is one
soulbound `Lofidex` object in your wallet on Sui testnet ([`lofimon.move`](move/lofiglow/sources/lofimon.move)). Press **B**,
then **Wallet or Google**, and open the Colosseum on another computer or phone: they are waiting on the ice. Gas is on us.

- **A save never loses a friend.** The contract refuses a save that is missing a creature, a level or a Cup win the last one
  had, so an old tab or a bug can't wipe a collection. Two devices that both played on are merged first
  ([`cloud.js`](src/game/lofimon/cloud.js)).
- A wallet asks before it signs, so saving is a button. The Guest Pass saves by itself when you leave the arena, but its key
  lives in that browser: connect a wallet or Google to take your Lofimon elsewhere.
- Battles run in the browser, so this is a save and not a proof. That is why Lofimon has no board and no prizes.

## The Water Express: to where the gifts go

A steam train waits at a platform in a bay of the ice cliff. Board it, the crossing's booms come down, and it
runs into a tunnel and out into three places Lofi Foundation works, each built from the Foundation's own photos
and the founder's own posts:

1. **Umerkot, Sindh, Pakistan.** Women rolling green **H2O Wheels**, children at the taps of the **Lofi × Tayaba
   solar water facility**, and a gallery of the Foundation's photos from Umerkot, Kharan and Jacobabad.
2. **The village wells in Ghana, Nigeria and Niger.** A borehole with its hand pump, people carrying water home,
   pounding fufu, cooking and playing football, and an LED screen with the Foundation's numbers.
3. **Indonesia, near Komodo National Park.** The well Lofi Foundation built with **Komodo Water** on an island
   where villages had no running water: the pump that passed its test, the solar frame going up, and the public
   bathrooms Komodo Water built beside it. Then a board: *Next stop, Benin.*

Back at the platform the gift card opens. Thirty-eight people go about their day along the way; the whole trip
loads in the background, about 5.5 MB compressed, while you walk to the station.

> *"A lot of talk about RWAs (real world assets) in 2026. Let's start talking about RWI (real world impact) in
> 2027."* (@eyezenhour, Lofi's founder, on the Indonesia well, Dec 2026)

<table>
<tr><td width="50%"><img src="docs/screenshots/water-express-umerkot.jpg" alt="The train passing the Lofi × Tayaba solar water facility in Umerkot"></td><td width="50%"><img src="docs/screenshots/water-express-village.jpg" alt="A village well: the hand pump, people carrying water, pounding fufu, and an LED screen"></td></tr>
<tr><td><b>Umerkot</b>: the Lofi × Tayaba H2O Solar Facility</td><td><b>The village wells</b>: Ghana, Nigeria and Niger</td></tr>
<tr><td><img src="docs/screenshots/water-express-indonesia.jpg" alt="An island kampung near Komodo National Park: the well, the solar frame, the public bathrooms, boats and the sea"></td><td><img src="docs/screenshots/big-top-frostfi.jpg" alt="The FrostFi poster in the Lofi Big Top"></td></tr>
<tr><td><b>Indonesia</b>: the well built with Komodo Water</td><td><b>The Lofi Big Top</b>: FrostFi, coming soon</td></tr>
</table>

## Lofi's world, inside the park

Lofiland is a love letter to what the Lofi team has built, and every piece of it leads to the real thing:

| | In the park |
|---|---|
| 💧 **Lofi Foundation** | ~$250K raised, 12 wells (+2 nearly done), 25,000+ people with clean water: on the Well of Light, the videotron and the village screen. Gifts go straight to its address on mainnet. |
| 🚂 **Its wells** | Umerkot with Tayaba, the village wells, Indonesia with Komodo Water, Benin next: the Water Express. |
| 🪙 **$LOFI** | Its price read on chain from the Cetus pool and turned into dollars at DeepBook's SUI/USDC rate; a live LOFI/SUI chart; swap on Aftermath from the Big Top; holders get a gold aura, the Golden Flurry Beanie and a cheaper Giant Claw. |
| 🐾 **Mystic Yetis** | Worn by Lofi (wallet and kiosks, read on mainnet); mascots over the caves and a 9 m statue built from holders' own art; daily snowflakes by tier. |
| 🎪 **The Big Top** | Lit posters and tablets for $LOFI, the chart, the Foundation, the Mystic Yetis, merch, ambassadors, CLAY, FrostFi and lofitheyeti.com. |
| 🔨 **CLAY** | The Arena SDK and the open plots in the Arena District, for the next builders. |

## What Sui does in the park

Every on-chain moment is something a player does for fun. This is what happens underneath, and where to look.

| In the park | On Sui | In the code |
|---|---|---|
| **Play as guest** | A testnet address is made in the browser, as a **Wallet Standard** wallet of our own. No extension, no seed phrase, no SUI. | [`guest.js`](src/sui/guest.js) |
| **Sign in with Google** | Slush gives the player a **zkLogin** address through dApp Kit. | [`chain.js`](src/sui/chain.js) |
| **Post a score** from any of 16 games | The server signs the score, **Move** checks the signature and puts it on a shared top-10 board. The first score on a board mints a soulbound **Arena Badge**. | [`arena.move`](move/lofiglow/sources/arena.move) |
| **Light the Well of Light** | One light per address on a shared object everyone sees. Mints a numbered, soulbound **Glow Lantern**. | [`den.move`](move/lofiglow/sources/den.move) |
| **Win a plush** from the Giant Claw | Mints a **Plush**, an NFT the player owns, can send and can trade through **Kiosk**. | [`plush.move`](move/lofiglow/sources/plush.move) |
| **Open a mine** in Cave Tycoon | Mints a **Mine** the player owns. It digs by Sui's **Clock**, even with the tab closed, until its carts are full. | [`tycoon.move`](move/lofiglow/sources/tycoon.move) |
| **Save your Lofimon** in the Frost Colosseum | One soulbound **Lofidex** holds the whole collection. Open it on any device; Move refuses a save that would lose a creature or a level. | [`lofimon.move`](move/lofiglow/sources/lofimon.move) |
| **See today's Lucky Ride** | **`sui::random`** draws one of six cave rides a day; it pays double snowflakes. | [`daily.move`](move/lofiglow/sources/daily.move) |
| **Give to Lofi Foundation** | Any amount from 0.01 SUI: real SUI on **mainnet**, wallet to Foundation. The gift is then recorded on testnet and mints a soulbound **Patron Lantern**. | [`donate.move`](move/lofiglow/sources/donate.move) |
| **Look at the videotron** | Every SUI and USDC gift the Foundation's address has ever received, read from mainnet over **GraphQL** and priced with **DeepBook**. | [`foundation`](src/app/api/foundation/route.ts) |
| **Wear a Mystic Yeti** | The wallet's yetis are found on mainnet, inside **kiosks** too, with their art from a **Walrus Site**. | [`chain.js`](src/sui/chain.js) |
| **Hold $LOFI** | The balance is read on mainnet: a gold aura, a hat, a cheaper Giant Claw. | [`chain.js`](src/sui/chain.js) |
| **Read a board** | A player with a **SuiNS** name is shown as `name.sui`. | [`chain.js`](src/sui/chain.js) |
| **Pay gas** | You don't. The game co-signs as gas owner (**sponsored transactions**). | [`sponsor`](src/app/api/sponsor/route.ts) |

The [full Sui stack](#sui-stack), with the reason for each piece, is further down.

## Sui stack

Each piece is here because the park needed it. *What for* is what it does in Lofiland, *why* is what we would have
lost without it.

### Chain and contracts

| Piece | What for | Why |
|---|---|---|
| **Move 2024** | One package, `lofiglow`: 8 modules, 67 unit tests, four compatible upgrades (mines, mainnet gifts, the daily draw, Lofimon) | Rules nobody can bend, us included: one light per address, one badge per board, one lantern per gift |
| **Object model** | What a player earns is an object in their own wallet. Keepsakes and mines have `key` only, so they can't be sold or moved; plushies have `key` and `store`, so they can | A keepsake shows what you did; a prize is yours to give away. The type says which, with no extra code |
| **Shared objects and tables** | The arena registry, the Well, the claw machine and the mine directory are shared; players, nonces and gift digests sit in tables | Everyone plays on the same boards, and "have you done this before?" is one lookup |
| **ed25519 in Move** | Scores, plushies and gifts carry our server's signature; Move rebuilds the message with BCS and verifies it | Without it, anyone could call the contract with any score |
| **`sui::random`** | `daily::roll` picks the Lucky Ride, once per UTC day. Anyone may call it; the server does for the day's first player | Nobody can choose an easy ride, and every draw can be checked |
| **Clock** | Mines dig on it, signatures expire against it, keepsakes are dated by it | A mine works while you're away with no server and no cron job |
| **Events** | Scores, lights, mines, plushies, gifts and draws each emit one | [`/api/stats`](https://lofiland.vercel.app/api/stats) counts players from the chain, not from our own database |
| **Display V2** | Name, art and traits for the three keepsakes and the plushies | They look right in any Sui wallet and explorer |
| **Kiosk** | A shared `TransferPolicy<Plush>` with no rules | Plushies can be listed on any Kiosk marketplace |

### Getting in, and gas

| Piece | What for | Why |
|---|---|---|
| **dApp Kit** | One connect button for every Sui wallet, with testnet and mainnet in one kit | The game signs on testnet and a gift signs on mainnet; the player never switches network |
| **Wallet Standard** | The Guest Pass is a real wallet to dApp Kit, with its key kept in the browser | One click from "no wallet" to a score on chain. It refuses mainnet, so no real money can sit behind it |
| **zkLogin**, through Slush | Sign in with Google | A lasting address for people who have never held crypto |
| **Sponsored transactions** | `/api/sponsor` accepts only an allow-list of our own Move calls, adds gas and co-signs | A wallet with 0 SUI can play the whole loop. Capped at 25 transactions per address and 600 in all per epoch, counted on chain |

### Data and the wider ecosystem

| Piece | What for | Why |
|---|---|---|
| **Walrus** | The art of all eight keepsakes and plushies, as permanent blobs that the objects' image links point to | An NFT whose picture lives on our web host dies with it |
| **Walrus Sites** | Mystic Yeti art, from the collection's own site | The image links stored on the yetis point at a host that is gone; the Walrus Site still serves them |
| **DeepBook v3** | The SUI/USDC price, from its public indexer | Turns every gift, and $LOFI, into dollars a visitor understands |
| **Cetus pool, read on chain** | The LOFI/SUI price, from the pool object's own state | DeepBook has no LOFI pool, so the price comes from where $LOFI trades, times DeepBook's SUI/USDC |
| **SuiNS** | `.sui` names on every board | A leaderboard of people, not of hex |
| **Kiosk, read on mainnet** | Finds Mystic Yetis in ordinary and personal kiosks | Most holders keep their yetis in a kiosk; looking only in the wallet would miss them |
| **gRPC** | The game's own reads and all its transactions | The fast path for boards, mines and keepsakes |
| **GraphQL** | Mainnet yetis, SuiNS names, the Foundation's history, event counts, the gas station's daily total | One query where separate object reads would take dozens |

### A score, from the last jump to the board

1. The round starts with a random seed that the server has sealed ([`/api/round`](src/app/api/round/route.ts)); the browser records every input.
2. The browser sends the seed, the inputs and the score to [`/api/attest`](src/app/api/attest/route.ts), which **plays the round again** with the
   same rules. A different result gets no signature. (Arcade cabinets, cave rides, Snowman Stack and Ice Fishing are
   replayed; the other games have score ceilings and rate limits.)
3. The server signs the board, the player, the score, a one-time nonce and an expiry.
4. [`/api/sponsor`](src/app/api/sponsor/route.ts) checks that the transaction is one of ours and signs for the gas. The player signs too.
5. `arena::submit_score` checks the signature, the sender, the expiry and the nonce, updates the top 10, mints the
   badge if it is the player's first score there, and emits `ScoreSubmitted`.

### What stays off chain, on purpose

Walking around, quick chat, races and snowflakes (the park's play money) never touch the chain. They need to be
instant and they carry no value, so a transaction would only slow the game down.

**Packages:** `@mysten/sui` 3.1 (transactions, gRPC, BCS, keys), `@mysten/dapp-kit-core` 2.0, `@mysten/wallet-standard` 0.22.

## Architecture

```
  Browser: Next.js 15 · three.js · dApp Kit (Guest Pass, Sui wallets)      the game runs here, free, no wallet
     │  fixed-step rules + seeded random → every round's inputs are recorded
     │
     ├── /api/round ─────── a seed sealed with an HMAC (stateless, serverless-safe)
     ├── /api/attest ────── replays the round with the game's own rules (arcade kit, ride rules, arenas),
     │                      or reads a gift on Sui mainnet, then signs ed25519 over exactly the bytes Move rebuilds
     ├── /api/sponsor ───── co-signs as gas owner, only for an allow-list of our own Move calls,
     │                      capped per address, per IP and per day in all (counted on chain)
     ├── /api/daily ─────── draws the day's Lucky Ride with sui::random for the first player of each UTC day
     ├── /api/foundation ── reads every SUI/USDC gift to Lofi Foundation's address on mainnet (GraphQL)
     ├── /api/stats ─────── counts Lofiland's own events on chain: wallets, scores, lights, mines, plushies, gifts
     └── presence ───────── who's in the park + quick chat (Cloudflare Durable Object, or /api/presence)
     │
     ▼
  ┌──────────────── Sui testnet: Move package `lofiglow` (8 modules, 67 tests) ────────────────┐
  │ arena    registry · top-10 boards · ed25519 + nonce check · soulbound Arena Badge          │
  │ den      the shared Well of Light · soulbound Glow Lantern                                 │
  │ plush    Giant Claw prizes as transferable NFTs · Kiosk TransferPolicy                     │
  │ tycoon   a non-transferable Mine per player that digs on the network clock                 │
  │ donate   record_mainnet_gift: verifies the server's signature, records the digest once,    │
  │          mints a soulbound Patron Lantern                                                  │
  │ gallery  Display V2 for every object, art on Walrus                                        │
  │ daily    the Lucky Ride of the day, drawn by sui::random                                   │
  │ lofimon  a soulbound Lofidex per player; a save that would lose a creature is refused      │
  └────────────────────────────────────────────────────────────────────────────────────────────┘
  Sui mainnet (read, and gifts): Mystic Yetis (wallet + kiosks) · $LOFI balance · Lofi Foundation's address
  Walrus: the NFT art (keepsakes and plushies)
  DeepBook (mainnet indexer): SUI/USDC, pricing every gift and $LOFI · SuiNS: .sui names on the boards
```

## Trust model

- **What the chain checks.** `submit_score`, `claim_plush` and `record_mainnet_gift` each rebuild the
  signed message in Move (a domain tag, the player's address, the values, a nonce or digest, an expiry) and
  verify the attestor's ed25519 signature against the key set on the shared `ArenaRegistry`. A score's
  nonce comes from its round, so a replayed round can be posted once, wherever it was signed; a gift is
  recorded once by its mainnet transaction digest. The sender must be the player the server signed for.
- **What the server checks.** Arcade rounds, ride runs, Snowman Stack and Ice Fishing are **replayed** from
  their sealed seed and recorded inputs; the score is signed only if the replay reaches exactly the same
  number. Other scores have per-arena ceilings and rate limits; rare plushies have daily caps. A gift is
  signed only if the mainnet transaction succeeded, came from this player and paid the Foundation.
- **Money.** The game never holds anyone's funds. A gift goes from the player's wallet straight to Lofi
  Foundation's published address in a plain mainnet transfer; only its receipt is recorded on testnet.
  The gas sponsor pays only for our own calls, up to a daily total read back from the chain itself. A Guest
  Pass's key stays in the player's browser and signs on testnet only; clearing the browser's data loses it.
- **What it does not prove.** Rounds run in the browser, so a bot could press the keys; the caps limit what
  that buys. The gas caps per player and per day are counted on chain; the other rate limits live in server
  memory, so on serverless hosts each instance keeps its own. A Guest Pass is free to make, so one person can
  hold several: "players on Sui" counts addresses, not people.

> ### ⚠️ Networks (judging window)
> **Testnet to play, mainnet to give.** The game, its scores and keepsakes run on Sui testnet so playing
> stays free for everyone. Gifts to Lofi Foundation are **real SUI on mainnet**. Mystic Yetis, $LOFI and the
> Foundation's totals are read from mainnet. Moving the rest to mainnet means publishing the package there
> and funding the gas sponsor; nothing in the design changes.

## Deployed (testnet)

| Key | Value |
|---|---|
| Package v1 (scores, the Well, plushies) | [`0xe8b562aa6390a9eae62a97f9fd3b746058f081770f93898e2b629c58acb7b892`](https://suiscan.xyz/testnet/object/0xe8b562aa6390a9eae62a97f9fd3b746058f081770f93898e2b629c58acb7b892) |
| Package v2 (Cave Tycoon) | [`0x085a1a8558b11d4550d12fa88c02eaadd62daa5066058a7228e8430bcc3ac766`](https://suiscan.xyz/testnet/object/0x085a1a8558b11d4550d12fa88c02eaadd62daa5066058a7228e8430bcc3ac766) |
| Package v3 (mainnet gifts) | [`0xabda7fe7f7c78b724d3a7a86ea3e947f0b12cfc77e7dc0424a9151786723e270`](https://suiscan.xyz/testnet/object/0xabda7fe7f7c78b724d3a7a86ea3e947f0b12cfc77e7dc0424a9151786723e270) |
| Package v4 (`daily`: the Lucky Ride) | [`0x0f8fca2fcfec6bab349fd8db6cb2472666cfbb3ba75af82695e0d5fe3a750ac3`](https://suiscan.xyz/testnet/object/0x0f8fca2fcfec6bab349fd8db6cb2472666cfbb3ba75af82695e0d5fe3a750ac3) |
| Package v5 (`lofimon`: the Lofidex) | [`0x9c6117ef7c90093a5846de9aa66ce9358cee9a675e2c89b413c8d1245e8749fd`](https://suiscan.xyz/testnet/object/0x9c6117ef7c90093a5846de9aa66ce9358cee9a675e2c89b413c8d1245e8749fd) |
| ArenaRegistry (shared, 16 boards) | [`0x4f8e08893df92e2e9bc34bf10e9e41d3e774cd89970e3bffeab76f99703062dc`](https://suiscan.xyz/testnet/object/0x4f8e08893df92e2e9bc34bf10e9e41d3e774cd89970e3bffeab76f99703062dc) |
| Den: the Well of Light (shared) | [`0x09732bc9e086c6e3c2304def92b5f6147183ec916dc2a438114b20433f4eddc1`](https://suiscan.xyz/testnet/object/0x09732bc9e086c6e3c2304def92b5f6147183ec916dc2a438114b20433f4eddc1) |
| Daily: the Lucky Ride (shared) | [`0xf5c7d19631c5c728e581b5ab2350b33644f9a6d2998966c050dd151f85d0dea2`](https://suiscan.xyz/testnet/object/0xf5c7d19631c5c728e581b5ab2350b33644f9a6d2998966c050dd151f85d0dea2) |
| PlushMachine (shared) | [`0xc0122af370011de127b9563768dfcc574867b41f9ba0ec818ec9d927e43fc3eb`](https://suiscan.xyz/testnet/object/0xc0122af370011de127b9563768dfcc574867b41f9ba0ec818ec9d927e43fc3eb) |
| Tycoon (shared) | [`0xfc1cd509c1c818d1b9b9711488a8cd82d956b0a4519a05e3abc47cd6f9a632d4`](https://suiscan.xyz/testnet/object/0xfc1cd509c1c818d1b9b9711488a8cd82d956b0a4519a05e3abc47cd6f9a632d4) |
| MainnetGifts (shared) | [`0x30715c788d557bd4d53f8e6e4473228e54a56baac4f500afcb65848db990c2ce`](https://suiscan.xyz/testnet/object/0x30715c788d557bd4d53f8e6e4473228e54a56baac4f500afcb65848db990c2ce) |
| Lofi Foundation (mainnet, published on donate.lofifoundation.com) | [`0xb1a99b2135e594ed62506352a79362a146dda11398cacb187cb42533b66ce69c`](https://suiscan.xyz/mainnet/account/0xb1a99b2135e594ed62506352a79362a146dda11398cacb187cb42533b66ce69c) |

> Each compatible Sui upgrade gets a **new** package id. A type or event keeps the id of the version that first
> defined it (scores under v1, mines under v2, gifts under v3), and new functions are called at their version's id,
> hence five package ids above. Details and every object id are in
> [move/lofiglow/DEPLOYMENT.md](move/lofiglow/DEPLOYMENT.md).

**Verified on chain**

- Package published: [`GS3LCq…tUAv`](https://suiscan.xyz/testnet/tx/GS3LCqzcwoycU7gWSbi8FHNKxKkCcFYeYhnpa6VBtUAv)
- A score from a brand-new wallet holding **0 SUI**, gas sponsored: [`CAsduv…bJnE`](https://suiscan.xyz/testnet/tx/CAsduvjM9niJxqY1yqe6gc5GWTdxF6NU8HGjbnSobJnE)
- A Snowman Stack round **replayed on the server** and matched before it was signed: [`GNHTdD…pxyi`](https://suiscan.xyz/testnet/tx/GNHTdDmZdFkPfWCbdJgs1CZhDCNe3RCUQ1eaeGBVpxyi)
- A **Lofi Leap** round from an arcade cabinet, replayed, posted from a new wallet: [`fxRWYd…x8Kj`](https://suiscan.xyz/testnet/tx/fxRWYdYnysPskcH9ZekeMkWHiRSr7qnWnS8rVfpx8Kj)
- The Well of Light lit with sponsored gas, minting a Glow Lantern: [`9RHJQY…gLcF`](https://suiscan.xyz/testnet/tx/9RHJQYJoSTKPS9QJvPnTD87yHceGFmSDVJqzDbRzgLcF)
- The Kiosk `TransferPolicy<Plush>`: [`56YbzW…zTUp`](https://suiscan.xyz/testnet/tx/56YbzWHF3ojkzNN3MWxALee15ryAeQYZPNbzg7eMzTUp)
- All eight wallet images switched to **Walrus** blobs in one transaction: [`DhwuYi…pKy`](https://suiscan.xyz/testnet/tx/DhwuYi8Fb4eCPMwDbfT8jkPFFd7nQzPzJ8tfe2uBApKy)
- Cave Tycoon added in a compatible upgrade: [`8hZu1r…9jUK`](https://suiscan.xyz/testnet/tx/8hZu1rcH2BfMgV2Pf58XrMMY3kQosEEm6U579RFD9jUK)
- Mainnet gifts added in a compatible upgrade: [`9N8iVa…trHS`](https://suiscan.xyz/testnet/tx/9N8iVa4B6jbqs1bDt8DMmgqsZpc23DbxytTfA4PQtrHS)
- The Lucky Ride added (`sui::random`) and its first draw: [`8uWYLJ…xuW`](https://suiscan.xyz/testnet/tx/8uWYLJnMVDCRot3aB7FbVPKW67KjFrnPX2eh3NhRvxuW) · [`9yT8x3…yt4B`](https://suiscan.xyz/testnet/tx/9yT8x3Xzynqn2EE32ZkfDQCQEGe1vvfq82M5Sngmyt4B)
- Lofimon saves added in a compatible upgrade: [`6nr4XZ…RL4v`](https://suiscan.xyz/testnet/tx/6nr4XZVnY71H66yXFkEFS6r9oSN9r2dXePrhYBbwRL4v)

## Built not to break

A judge gets one try, so nothing in Lofiland is allowed to hang or fail silently:

- **Every way in says why when it can't.** One check (`fun.busy()`) knows whether you're on a ride, in a game, on
  the train, at a cabinet or in the wardrobe; every ride, game, panel and the train asks it and tells you why
  it won't open, instead of stacking one on another.
- **Every way out works.** Esc leaves any ride or minigame. A ride or game that throws while starting, playing or
  leaving puts you back in the park with a note; a ride's code that stalls loading times out after 20 s.
- **The train always arrives.** The desert downloads once in the background with its bytes counted; boarding
  early shows a progress bar; a stalled download is retried twice and then lets you off; a watchdog ends any leg
  of the trip that runs too long.
- **QA pass (Dec 21):** all 18 games (the 6 cave rides of that day, 8 minigames and arenas, 4 arcade cabinets) were started,
  played and left with Esc on desktop and on a phone in landscape: no errors, nothing left locked or faded.
- **Before this release (Dec 28):** the production build was checked again on desktop and in a phone-sized window: all seven
  cave rides opened and left with Esc, and the campus opened from the judges' guide and led back to the park, with no errors
  from the game.
- **Light.** Voxel scenes are meshed greedily with colours in bands so faces merge; the desert, the village and
  Indonesia ship in about 5.5 MB compressed and load only when you near the station. Phones get lighter shadows.

## Security & testing

- **67 Move unit tests**, happy and negative paths: forged, expired, reused and tampered signatures,
  another sender, caps, upgrade costs, the tycoon clock, the daily draw. Run `sui move test` in `move/lofiglow`.
  The test signatures are made by `move/lofiglow/scripts/` with the exact message layout the server
  signs, so the off-chain signer and the Move verifier are checked against each other.
- **Replays**: the browser and `/api/attest` run the same rule files, so a round replays exactly.
- **Lessons**: `tools/check-questions.mjs` builds the Coding Cave's Move with the real compiler, and
  `tools/check-university.mjs` goes through the university's lessons, quizzes and experiments.
- **Mainnet gifts** were checked end to end without spending: the server signed a real past gift to the
  Foundation, the live testnet contract accepted it for the right donor and refused another sender and an
  inflated amount, and the mainnet transfer was dry-run.
- **No secrets in the repo**: keys live in `.env.local` (ignored) and as encrypted environment variables on the
  host; the git history has been scanned.

## Roadmap

- **Now (CLAY III):** the park, 16 scored games, each with a board on Sui, Lofi University, the Sui layer on testnet, real gifts on mainnet, the Water
  Express to three of the Foundation's places, Mystic Yeti looks, racing, coding and fishing together, Lofimon with duels and saves on Sui, quick chat and
  invites, Guest Passes, the judges' guide.
- **Next, January:** public playtests with the Lofi community; a weekly **LOFI Cup** on one ride, with a prize
  pot that also sends a share to Lofi Foundation; ride replays stored on Walrus so the best runs can be watched.
- **Then:** a Benin stop on the Water Express when its well is built; the Arena SDK opened to community builders
  (open plots approved on chain); Mystic Yeti and $LOFI holder seasons; FrostFi in the Big Top once it launches;
  the whole Sui layer on mainnet once the gas sponsor is funded.

## Run locally

```sh
pnpm install
pnpm dev                                  # http://localhost:3000 (add ?judge for the guide)

# Move package: build and test
cd move/lofiglow && sui move test         # 67 tests

# The Coding Cave's questions, through the Sui compiler
node --no-warnings tools/check-questions.mjs

# Lofi University's lessons, quizzes and experiments
node --no-warnings tools/check-university.mjs

# Lofimon: names, bodies, balance, catch odds
node --no-warnings tools/check-lofimon.mjs

# Voxel assets (already built into public/models)
node tools/build.mjs habitat              # the park
node tools/build.mjs university           # Lofi University (and: students)
node tools/lofimon-music.mjs              # the Colosseum's two tunes, synthesised (needs ffmpeg)
node tools/lofimon.mjs                    # the thirty Lofimon (lofimon-arena.mjs: the Colosseum)
node tools/build.mjs desert               # the Water Express's desert, village and Indonesia
```

The game runs with no configuration. Posting scores and claiming plushies need `ATTESTOR_SECRET_KEY` in
`.env.local` (the base64 32-byte ed25519 seed whose public key is set on chain); sponsored gas needs
`SPONSOR_SECRET_KEY` (a funded testnet key). See [move/lofiglow/README.md](move/lofiglow/README.md).

URL options: `?judge` the judges' guide · `?play` skip the title · `?director` HUD off, camera tour, ride
autopilot (for recording) · `?join=<id>` land next to a friend · `?debug` state on `window.__dbg` ·
`?stats` draw calls and frame rate · `?burner` a throwaway testnet wallet.

## Host it

A Next.js 15 app: `pnpm build`, then `pnpm start`, or Vercel.

- **Env vars:** `ATTESTOR_SECRET_KEY` and `SPONSOR_SECRET_KEY` (without them the game still runs; posting and
  sponsored gas switch off). `SPONSOR_DAILY_CAP` (optional, 600) is how many transactions the game pays for per Sui epoch.
- **Round seeds** are stateless (sealed with an HMAC), so they work on serverless hosts.
- **Presence and quick chat:** on serverless hosts deploy [`workers/presence`](workers/presence) (a Cloudflare
  Worker with two SQLite-backed Durable Objects, the park and the ride rooms, over hibernating WebSockets: `npx wrangler deploy`, the game's origins in `ALLOWED_ORIGINS`)
  and set `NEXT_PUBLIC_PRESENCE_URL`.

## Repo layout

| Path | What |
|---|---|
| `src/game/engine.js` | The three.js game: the scene, Lofi and his friends, the festival rides, the Devil's Drop and its statue, the Well of Light, the HUD logic. |
| `src/game/fun/` | Snowflakes and Glow Level, minigames, parade and fireworks, Gift Shop, guide, Lofiland Pass, milestones, share cards, the Big Top, Mystic Yeti looks and the wardrobe, quick chat, presence, the Foundation videotron, the **Water Express** (`waterexpress.js`), and the on-chain glue (`onchain.js`). |
| `src/game/rides/` | The seven Mystic Games rides: caves, Ride Pass, runtime, and one folder per ride whose rules the server replays. |
| `src/game/university/` | Lofi University: the campus, the crowd, ten halls, lessons, experiments and quizzes. |
| `src/game/lofimon/` | Lofimon: the thirty and their moves, the battle rules, the arena, the effects, the Lofidex. |
| `src/game/arcade/` | The Lofi Arcade: the hall, the 2D kit every cabinet shares, the games. |
| `src/game/arenas/` | The Arena SDK, the Arena District, the Giant Claw, the community arenas. |
| `src/game/judge.js`, `director.js` | The judges' guide and the director mode. |
| `src/sui/` | Wallet, Guest Pass (`guest.js`), Sui reads and writes (`chain.js`), deployment ids. |
| `src/app/api/` | `attest` (replays and signatures, mainnet gift checks), `sponsor` (gas), `round` (sealed seeds), `daily` (the Lucky Ride), `foundation` (the Foundation's mainnet gifts), `stats` (Lofiland's numbers on chain), `art`, `presence`. |
| `workers/presence/` | Presence, quick chat and the rooms for racing, fishing, coding and Lofimon duels, as Cloudflare Durable Objects. |
| `move/lofiglow/` | The Move package, its 67 tests, its NFT art and deployment notes. |
| `tools/` | The voxel builders: Lofi and his variants (`lofi.mjs`), the park (`layout.mjs`, `habitat.mjs`), the Water Express's places and people (`desert.mjs`), the NFT mosaics (`mosaic.mjs`), Lofi University (`university.mjs`), the logo (`logo.html`), and the lesson checks (`check-*.mjs`). |

## Credits

Lofi the Yeti and the Mystic Yetis belong to Lofi the Yeti and to their holders; Lofiland is a fan-made
entry for the CLAY Hackathon, not affiliated with or endorsed by Lofi. The Water Express's photos are Lofi
Foundation × Tayaba's own. Every third-party asset (CC0 voxel packs, Kenney's kits, Quaternius's train, the
crossing, music and sound) and its licence is listed in [CREDITS.md](CREDITS.md).
The code is under the [MIT License](LICENSE); Lofi's characters and the third-party assets keep their own terms.
Contributing: [CONTRIBUTING.md](CONTRIBUTING.md) · Arena SDK: [ARENAS.md](ARENAS.md).

**Every light stands for clean water.** [donate.lofifoundation.com](https://donate.lofifoundation.com/)
