# Brim

A daily game of real numbers. Each day has three glasses. Each glass has a target ("Fill it to 125 million people") and twelve cards that hide real values (countries, films, buildings, mountains, planets, Olympic teams). Pour cards in one at a time and stop when you dare. Go over the rim and the glass spills, which scores zero. When you serve, every card turns over and you see the best mix you could have poured.

It's a single static page: no server, no database and no accounts. Results live in the player's browser.

## What's in here

```
src/index.html        the page: layout, styles, dialogs (placeholders get filled at build time)
src/engine.js         daily glass generator, best-mix solver, number formatting
src/app.js            the game: liquid animation, cards, scoring, the toast for a best-possible pour, the trivia standoff, the end-of-day tab, sharing, sound
data/decks.json       the 43 decks of real numbers (built by tools/build_decks.py)
data/airports.json    airport coordinates for the flight-distance deck
tools/build_decks.py  rebuilds decks.json from the raw data
tools/decks_more.py   sport, history, pop culture and wider-world decks, with sources
tools/decks_extra.py  more decks: journeys, ships, famous lives, speed records, cricket, golf, TV, songs, Monopoly...
tools/decks_pop.py    pop culture: F-words in films, weeks at No. 1, Pokémon weights, Wii and DS sales
tools/standoff.py     each deck's standoff questions ("Which Pokémon is the heaviest?")
tools/build.py        inlines everything into dist/site/index.html (and dist/artifact/)
tools/make_assets.py  icons, social image, manifest, privacy page, 404, headers
tools/test_engine.js  checks days already played never change, then plays ten years of days: every glass fair, nothing repeated
tools/played_days.json  the glasses already dealt; tools/record_days.js adds each day once it has begun anywhere
tools/shoot.py        plays a whole day in a headless browser and screenshots it
config.json           your settings (below)
dist/site/            the finished website (GitHub Actions rebuilds it on every push)
.github/workflows/    the GitHub Pages deploy: rebuild decks, run the engine test, build, publish
```

## Run it locally

```bash
python3 tools/build.py                      # needs nothing but Python 3
python3 -m http.server -d dist/site 8000    # then open http://localhost:8000
```

`tools/build.py` makes everything in `dist/site` except the images. `tools/make_assets.py` and `tools/shoot.py` need Playwright (`pip install playwright && playwright install chromium`) and the Figtree and Shrikhand font files from Google Fonts in a `fonts/` folder (`Figtree[wght].ttf`, `Shrikhand-Regular.ttf`). You only need them when the icons or social image change: `dist/site` already has them. The live site loads its fonts from Google Fonts, so deploying needs neither.

## Put it online

### GitHub Pages (free, and every push goes live)

1. Have a GitHub account and connect it to Claude (claude.ai: **Settings**, **Connectors**, **GitHub**), so Claude can push for you.
2. Create an empty **public** repository called `brim` at github.com/new. Leave "Add a README" unticked. (Pages on a private repository needs a paid plan. The whole game, decks included, ships inside the page anyway, so a public repository gives nothing extra away.)
3. Push this folder to it. Claude can do it once GitHub is connected, or do it yourself:
   ```bash
   git init -b main && git add . && git commit -m "Brim"
   git remote add origin https://github.com/YOUR-NAME/brim.git
   git push -u origin main
   ```
4. In the repository: **Settings**, **Pages**, **Build and deployment**, **Source: GitHub Actions**.
5. Open the **Actions** tab and wait for **Deploy** to go green (about a minute). The site is live at `https://YOUR-NAME.github.io/brim/`.
6. Put that address in `config.json` as `siteUrl` and push again, so link previews in WhatsApp, iMessage and Discord show the picture.

After that, every push to `main` rebuilds the decks, runs the ten-year engine test and publishes. If the test finds a problem, the deploy stops and the live site stays as it was.

### Your own domain (later)

Buy a domain (about USD 10–15 a year, for example playbrim.com), enter it under **Settings**, **Pages**, **Custom domain**, and add the DNS records GitHub shows you. HTTPS is free. Then set `siteUrl` to the new address and push.

### Cloudflare Pages (alternative)

Gives a cleaner free address (`brim.pages.dev`) and built-in visit counting, but Cloudflare's terms require the account holder to be 18 or over. Either connect the same repository (**Workers & Pages**, **Create application**, **Pages**, **Connect to Git**, build command `python3 tools/build.py`, output directory `dist/site`) so every push deploys, or drag the `dist/site` folder in by hand (**Create application**, **Get started**, **Drag and drop your files**). Set `host` in `config.json` to `Cloudflare` so the privacy page names the right company.

## Settings (`config.json`)

| Setting | What it does |
| --- | --- |
| `siteUrl` | Your live address, e.g. `https://playbrim.com`. Used for link previews and the sitemap. |
| `host` | Who hosts the site, named on the privacy page (`GitHub Pages`, `Cloudflare`, `Netlify`). |
| `launchDate` | The day that counts as Brim No. 1. **Set this to your launch day** so the first public game is No. 1. Changing it later changes every day's glasses, so set it once. |
| `contactEmail` | Shown on the privacy page. Add one before launch. |
| `posthogKey`, `posthogHost` | PostHog project token and host for anonymous, cookieless play statistics (glasses served, days finished, results shared, standoffs, next-day returns). Leave `posthogKey` empty to turn analytics off. Cookieless tracking must stay switched on in the PostHog project (**Settings → Project → Web analytics**), or PostHog throws the events away. |
| `analytics` | Set to `true` once Cloudflare Web Analytics is on, so the privacy page mentions it. |
| `plusUrl`, `plusText` | When you start selling Brim+ (see below), the "Still thirsty?" box links here. Leave empty until then. |
| `shareUrl` | Only if the share text should show a different address from the page's own. |

On Cloudflare Pages, turn on visit counting under **Metrics**, **Web Analytics**, **Enable**; it's added on your next deployment. It uses no cookies and shows daily visitors and where they came from. GitHub Pages has no built-in visit counting.

## How a day is made

Every player gets the same three glasses for the same Brim number, generated in the browser from the date (like Wordle, each player's day starts at their own midnight).

- **Three glasses a day:** a sport, a piece of history, and a third glass that takes turns: pop culture on even-numbered days, the wider world on odd ones. The order of the three changes daily. The split began on day 4 (9 December 2026); days 1 to 3 drew their third glass from one mixed shelf.
- **Decks come back at a steady pace.** Each shelf keeps its decks in a fixed order, cut into groups of three, and shuffles the order inside each group every cycle. So a sport or history deck comes back every 9 to 13 days, and a pop culture or wider-world deck every 16 to 26 (those two shelves get every other day each). Never two days running, never after a long drought.
- **Days already played never change.** A new deck gets a `from` day and joins the back of its shelf's order at the first cycle that starts on or after that day, so earlier days keep their glasses. `tools/played_days.json` records each day once it has begun anywhere in the world, and the engine test, which runs before every deploy, fails if a change would deal any of them differently.
- **Cards rest between turns.** When a deck comes back, it deals from the cards that have waited longest since they were last used, and only lets in more recently used cards if those can't make a fair glass. A deck never deals a card it used on its previous turn.
- **No puzzle ever repeats.** A deck never deals the same twelve cards twice, and a new glass can share at most 8 of its 12 cards with any of that deck's last 40 glasses (more than a year of turns).
- Decks that span huge ranges (Concorde's 3-hour crossing next to Voyager 2's 12 years) mostly deal a run of neighbouring cards, so every card in the hand matters, sometimes with one much bigger card as a trap. Other decks sample across their whole range: a couple of giants, some middling cards, several small ones for fine-tuning.
- The solver checks all 4,096 combinations of the twelve cards and only accepts a round-number target when:
  - the best mix reaches at least 97.5% of it;
  - the best mix uses 3 to 6 cards (if several mixes tie, the one with the fewest cards counts);
  - at most one card is bigger than the whole glass (the trap);
  - no single card fills 93% or more on its own;
  - there aren't so many near-perfect mixes that it's easy.
- Decks of whole numbers (goals, titles, Oscars, medals, ages) can be filled exactly to 100%. The others always stop just short, so "to the brim" means 99.5% or more.
- A page works out its day by replaying each of today's decks from launch day. That takes about 0.1 seconds for a day four years out and 0.2 seconds for ten.

`node tools/test_engine.js` checks all of this. Over ten years of days (10,950 glasses) it currently finds no glass below the fairness bar, no hand dealt twice, no glass sharing more than 8 cards with its deck's recent glasses, and no card back sooner than 20 days (most cards wait one to twelve months). Every one of the 2,412 cards gets played, and the days already played come out exactly as they were dealt.

**What still recurs.** Facts do come back: the smallest decks (about 30 cards) bring a card back roughly once a month, and the biggest (populations, box office) about once a year. Always in a new mix with a new target, but a regular player will meet Mozart again. More cards per deck stretches that out.

Scoring: a glass scores its fill percentage, a spill scores 0, and the day is the average of the three.

## The trivia standoff

Once a glass is 70% full or more, a **Standoff** button appears under Serve. It's optional, works on any of the three glasses, and can be used more than once a day.

- A shot glass hangs from the ceiling on a rope, tagged with what the glass still needs (+16.7%). The page turns into a western town at sunset (dusk in dark mode) with an original whistled tune.
- One question, four options, 23 seconds. **Right:** the revolver cuts the rope, the shot drops into the glass, the glass is served at 100% and the toast plays with the shot inside. **Wrong, or out of time:** the gun swings onto your own glass, a shard flies at the screen, and it fades to black: "Goodnight, cowboy."
- **A lost standoff ends the day.** Every glass scores zero, glasses not yet poured are marked "Never poured", and the share reads `0.0% 💀` with "Goodnight, cowboy." Closing or reloading the page during a standoff counts as losing, so it can't be dodged.
- In a practice glass, a loss only costs that glass.
- A won glass scores 100%, but it isn't counted as a brim in your stats, and the share marks it 🤠 instead of ✨.
- **Where the questions come from:** `tools/standoff.py` gives every deck a "most" and a "least" question, and the engine picks four cards from that glass's deck that aren't on the table, with a clear winner (at least 5% ahead of the runner-up). Everyone gets the same question for the same glass. The engine test checks ten years of them.
- With reduced motion turned on, the same moments show as still frames, with sound.

## The decks

43 decks, built by `tools/build_decks.py` (newer ones live in `tools/decks_more.py`, `tools/decks_extra.py` and `tools/decks_pop.py`). Each glass credits its source under the cards.

**Sport (11):** World Cup goals, Premier League goals, Grand Slam singles titles, NFL touchdown passes, Formula 1 race wins, NBA career points, Olympic medals per athlete, Olympic golds by country, Test cricket runs, golf majors (men and women), and a trophy cabinet of European Cups and Super Bowls.

**History (11):** days in the White House, reigns of English and British monarchs, Broadway runs, auction-record paintings, days in space, great journeys (Magellan to New Horizons, in days), painting sizes, famous ships, great builds (walls, canals, railways, bridges, tunnels), famous lives (age at death) and speed records through history.

**Pop culture (10):** box office, Oscars won, TV episodes, song lengths, weeks at No. 1 in the US, F-words in famous films, Pokémon weights, Wii and DS sales, Monopoly property prices and game pieces.

**Wider world (11):** Nobel Prize winners by institution (Rockefeller, Kyoto, Meijo, IBM's Zurich lab; not just Harvard and Oxford), sugar in chocolate sharing bags, a litre of each metal, straight-line flight distances, island areas, lake depths, mountains, tall buildings, planets and moons, country populations and nature's numbers.

**How the numbers stay true.** Only figures that can't quietly change go in: retired players and drivers, finished TV series, closed Broadway shows, past auctions, completed tournaments and voyages, and tables that add up exactly (the Super Bowl and Champions League totals match the number of finals played). Active players were left out on purpose, so there's no Messi, Djokovic, Joe Root or Scottie Scheffler until their careers end or you add a dated snapshot. Figures people argue about (country areas, river lengths, volcano heights, war start dates) are out too. Journey lengths and ages are worked out from start and end dates in Python rather than typed in, except for ancient figures (Augustus, Caesar, Cleopatra, Alexander), Shakespeare and Joan of Arc, whose ages are the ones usually given.

**How the pop culture decks were checked (7 December 2026).**
- F-words in films: 36 famous films, each with the count in Wikipedia's list of films that use the word most. Counters often disagree by a few, so every count comes from that one list, which cites a source for each film. The list's top two (Swearnet and a documentary about the word) were left out as not famous.
- Weeks at No. 1: 142 songs, each matching the weeks at number one that Wikipedia's Billboard Hot 100 lists give for its decade, 1958 to the 2020s. Christmas songs are out because they come back every December, and so is everything from 2025 on, in case a run isn't over.
- Pokémon weights: 58 Pokémon (base forms) from pokemondb's table of official Pokédex weights. Snorlax, Wailord, Celesteela, Gastly and Groudon were checked against pokemon.com, and all five match.
- Wii and DS sales: 40 games from Wikipedia's lists of best-selling Wii and DS games, which use Nintendo's own figures. Both consoles are long discontinued, so the numbers won't move. Games with only a rounded estimate were left out.
- Not added yet: video game story lengths. The only consistent source, HowLongToBeat, publishes player averages that shift a little as people log games.

**What was checked against a source (6 December 2026).**
Every deck added in this round has now been checked.
- Test runs: all 67 players match ESPNcricinfo's Statsguru exactly.
- Famous lives: all 62 ages agree with Wikidata's birth and death dates.
- Golf majors: all 45 men match Wikipedia's list of men's major winners, and all 20 women match its LPGA list.
- Great journeys: every start and end date or time matches the journey's Wikipedia article, the list of interplanetary voyages or the circumnavigation lists. Breitling Orbiter 3 uses the FAI's ratified 477 h 47 min. Titanic's voyage is now worked out in GMT (4 d 17 h 18 min, not 4 d 14 h 20 min), and the Mayflower's 66 days now come from its dates (6 September to 11 November 1620, Old Style).
- Speed records: every figure matches Wikipedia, Guinness World Records or the FAI. Fixed: Blue Bird (485 km/h) and Rocket (48 km/h). Eurostar's everyday top speed could change, so it became the 2003 record run (334.7 km/h). Facts no longer say a record "still stands", so they can't go out of date.
- Song lengths: each matches the length in the song's own Wikipedia infobox, album version where it lists more than one. Ten were off by one to six seconds, mostly because they came from a different release, and now match. Other releases and remasters often differ by a second or two.
- Compared with Wikidata: ship lengths, painting sizes, TV episode counts, bridge, canal and wall lengths, the newer moon and asteroid sizes, and the Apollo, Gemini, Vostok and Friendship 7 mission times. Small differences were corrected.
- Dropped because sources disagree: the Trans-Canada Highway, the first transcontinental railroad, the Gokstad ship, Nereid, Mr. Bean, Alcock and Brown's flight time, the Bell X-1's speed, the Model T's top speed and Winning Brew's speed. Scrubs was dropped because it has a revival under way.
- Kept where Wikidata differs from Wikipedia's widely quoted figure: the Mona Lisa (77 × 53 cm), The Last Supper (460 × 880 cm), The School of Athens (500 × 770 cm), The Last Judgment (1,370 × 1,200 cm) and The Office (201 episodes). Frescoes and panels get measured in different ways.

**Notes on specific decks.** The sugar deck uses Action on Sugar's survey of UK sharing bags (December 2017 to January 2018), because no single source gives per-bar figures for enough bars. The bag size is in each card's name, which turns it into a good estimation puzzle. Flight distances are worked out from airport coordinates in OurAirports' open data, so they're as-the-crow-flies, not flight paths. Song lengths are album versions unless the card says otherwise.

**Keep it fresh:** box office changes while films are in cinemas, so refresh that deck monthly. Population updates once a year when the World Bank publishes. After any data change, run `python3 tools/build_decks.py`, then `node tools/test_engine.js`, then `python3 tools/build.py`. Before changing anything, run `node tools/record_days.js` so every day that has begun is on record. A new deck with a `from` day leaves every earlier day alone. Correcting a number in an existing deck changes that deck's glasses from launch onwards, so the engine test will flag the recorded days that used it: check that only that deck moved, delete those days from `tools/played_days.json`, record again, and deploy just after midnight Malaysia time, when the fewest people are mid-game.

**Adding a deck:** copy one of the entries in `tools/decks_extra.py`. Give it an id, a short name, a shelf (`sport`, `history`, `pop` or `world`), a `from` day that hasn't begun anywhere yet (the first places to start a new day are on UTC+14, 14 hours ahead of London), a title with `{T}` where the target goes, a unit, and at least 28 items (40 or more is better: the more cards, the longer each one rests) as `name | value | short fact`, all measured the same way and from one source. Keep names under about 36 characters and put dates and details in the fact. Set `exact=True` if the values are small whole numbers. Then run the engine test.

## Making money

Be honest with yourself about the order: money follows people who come back every day. Until a few thousand people play daily, every hour should go into the game and getting it seen. Payment and ad accounts (Stripe, Lemon Squeezy, Google AdSense) need an adult account holder, so if you're under 18, a parent or guardian has to own them.

1. **Free daily game, no ads (first month).** Watch one number: how many people come back the next day. If it's low, fix the game before anything else.
2. **Brim+ for supporters.** Unlimited practice glasses, the archive of past days, and extra decks (football transfer fees, music streams, a Malaysia deck). Sell it through a payment link (Lemon Squeezy or Stripe Payment Links need no server) and set `plusUrl`. Keep the daily game free forever: it's the habit that brings people back.
3. **One ad slot, on the results screen only.** Never while someone is pouring. Only worth switching on once traffic is steady.
4. **Sponsored glasses.** A themed day ("Fill it to $1 billion with this studio's films") for a film launch, sports event or brand, clearly labelled as sponsored. One good sponsor can be worth more than months of ads.
5. **Game portals.** Poki and CrazyGames host web games for huge audiences and share ad revenue. An endless practice mode of Brim fits them. Read their developer requirements before building it.
6. **License it.** Publishers buy and license daily games. Once you have numbers to show, a local news site could run a branded version.

## Getting it seen (TikTok first)

The most clippable moment is the spill: the glug rising in pitch, then the overflow and the "Spilled!" stamp. The second is the near miss at 99.6%.

- **"Can you fill it?" posts.** Show the target and the twelve cards, pause, ask for guesses in the comments, then pour. Comments are what push a video.
- **Screen recordings with sound on.** The rising glug is the hook, and the toast when someone finds the best mix (a hand lifts the glass, two more clink it) is the payoff. Keep them under 20 seconds.
- **Friends vs one glass.** Film your group arguing over which country to pour next.
- **The standoff.** A 23-second countdown, a revolver, then either a shot dropping into the glass or "Goodnight, cowboy." Post the losses too.
- **Surprising cards.** "Saturn's rings are wider than the planet", "Merdeka 118 is the second-tallest building in the world". Facts get shared.
- **Same time every day.** Post today's hardest glass at a fixed time with the link in your bio.
- The **Share picture** button makes a 1080×1350 image that fits TikTok photo posts and Instagram.

Post once or twice a day for the first three weeks, keep the formats that get people commenting, and drop the rest.

## Before launch

- [ ] Check the numbers in the newer decks (see "How the numbers stay true")
- [ ] Set `launchDate` to the day you start posting, so the first public game is No. 1
- [ ] Check the name: other companies use "Brim", so search trademarks and app stores in your market before buying a domain
- [ ] Put it online, then play a full day on your own phone
- [ ] Set `siteUrl` and `contactEmail`, push again
- [ ] Paste the link into WhatsApp to check the preview image shows
- [ ] Post the first video

## Next: social mode

Planned after the solo game proves people come back: friends' scores side by side on the tab, head-to-head on the same glass, and a weekly league. That needs a small backend (Cloudflare Workers with D1 is enough and still free at small scale).
