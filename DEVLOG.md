<<<<<<< HEAD
# 2 January 2027

## 04.7 | Player Career calendar hotfix

Fixed a crash while loading Player Career after the first fixtures appeared in a replacement event. The transfer screen now reads season dates from the retained calendar and handles older saves with no mid-season round.

=======
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
# 26 December 2026
## 01 | Arena and player form
Introduced graphite menus and red navigation. Reviewed all 72 Kick-Off LAN starters and rated Vatira 99.
## 02 | Calendar and crests
Added event search and fixed oversized logos in brackets and standings.
## 03 | Standings and history
Added table zoom and archived opening odds. Sped up calendar simulation while keeping the full ranked schedule.
## 04 | Match Centre
Added club tracking and the option to save fixtures for Custom Watch before the calendar simulates them.
# 27 December 2026
## 04.1 | Broadcast headers
Added regional event titles and separate branding for Redirect and Frost.
## 04.2–04.2D | Calendar performance
Added timing reports to identify where advancing a day slows down.
## 04.2E–04.2J | Custom Watch and scoreboard
Updated team placement, scoreboard artwork and the display of matches between other clubs.
## 04.2K–04.2L | Tournament draws
Updated tournament seeding and the London Kick-Off LAN draw.
# 28 December 2026
## 04.3 | Global ratings
Reviewed 1,770 clubs including reserves. Gentle Mates set the benchmark with a 98.0 starting lineup.
## 04.4–04.4B | Navigation and match labels
Added menu search and clarified Swiss rounds, groups and playoff labels.
## 04.5–04.6C | Circuit Arena
Introduced the in-game scoreboard, automatic plugin loading and shared club logo storage.
## 04.6D–04.6G | Awards and presentation
Added tournament MVPs, animated menus and player boost bars. Season MVP counts only Kick-Off LAN, Club Finale and EWC main events.
# 29 December 2026
## 04.6H–04.6H4 | Match coverage
Updated replay speeds, red overtime, series markers and end-of-game cleanup. Made scores and player names easier to read.
## 04.6 Complete | Season and tournaments
Added placement points and club run replays. Redirect draws 111 teams and Frost draws 52. Monthlies award no RLCS points.
## 04.6 Studio–C1 | Career menus
Refined Home, Season and club selection. Added diagonal motion, standings crests and regional seeds on the expanded scoreboard.
# 30 December 2026
## 04.6 C2–C4 | Club crests
Replaced low-resolution artwork and restored missing crests, including ZURA and DAWN.
## 04.6 C5 | Custom Watch results
Fixed the final score screen so it shows the two clubs you watched, even when you manage another team.
## 04.6 C6–C12 | Dark-background logos
Updated 80 Kickoff 2027 Full crests, including 30 contrast improvements. APAC and OCE artwork stayed unchanged.
## 04.6 DevTest | Release history
Grouped the devlog by date from Build 01 onward. Added a Latest shortcut and both square logo comparisons to the download.
## 04.6 DevTest L1 | Standings and club artwork
Reduced standings crests and removed the nested scrollbar. Restored space for Home notifications and added a loaded crest count to the version label.

## 04.6 DevTest L2 | Brackets and calendar
Updated round names across the bracket, Match Centre and scoreboard. The calendar can simulate to a date or through several seasons. Added progress and a stop button. Slimmed the calendar, menus and tables and removed a full-screen animation layer.
## 04.6 DevTest L2 | Custom Watch and artwork
Recover series wins from completed games, reuse the active overlay feed and ignore callbacks from replaced feeds. Restored the black FURIA panther. Changed the Twisted Minds tag to Ghaazi511 and separated Nokar Esports from Nokar Esports [OCE].
## 04.6 DevTest L3 | Short round names
Brackets, Match Centre and scoreboards use UB and LB for numbered rounds, quarterfinals and semifinals. Finals read Upper Final, Lower Final and Grand Final.

## 04.6 DevTest L4 | Career menus and calendar
Reused club images across screens, combined startup redraws and reduced repeated table scans. Updated navigation, match cards, standings, weekly schedule and month view. Home now opens Sim to… directly. Longer runs show a time estimate and pause for saved matches.
## 04.6 DevTest L4 | Custom Watch
Protected unfinished series during advance and improved overlay reconnection between games.

## 04.6 DevTest L5 | Season calendar
Restored the month grid on the Season tab. Week rows fit the available space, including six-week months. Month arrows and Today stay visible.
<<<<<<< HEAD

## 04.6 DevTest L6 | Advance and Simulate Ahead
Faster player and team lookups, ranked matchmaking and calendar batches. Parallel mode scales to two background workers when available. Full ranked volume stays on. Simulation estimates wait for seven days of progress.

## 04.6 DevTest L6 | Club crests and player profiles
Brackets and club runs now reuse Career Hub crests and retry missing images. Kickoff Full includes 855 birth dates and 57 fallback photos. Existing photos take priority. See RLCH-Circuit-04.6-DevTest-L8-Player-Audit.csv for Liquipedia links and unresolved names.

# 31 December 2026
## 04.6 DevTest L7 | Advance and calendar
Reduced repeat scans during Swiss scheduling and reused calendar date ranges. Ranked team balancing checks the same lineups in fewer steps. Long jumps group more days per autosave. Stop takes effect between batches.
## 04.6 DevTest L7 | Save safety
Compact career saves retain the existing file format. Recover-Save.cmd can recover a separate copy from an earlier backup or intact temporary file. See START-HERE.txt.
## 04.6 DevTest L7 | Custom Watch and logos
Copied match records retain their watched sides. The loading screen counts completed games and ignores late reports for other series. Legacy club references can load crests after a name change.
## 04.6 DevTest L7 | Ranked free agents
Imported free agents without a home region now play one another in background ranked. Their clubs, nationalities and tournament eligibility stay unchanged.
## 04.6 DevTest L7 | Temporary match boosts
Removing chemistry and Analytics Lab bonuses now restores unchanged player ratings at their original precision.
## 04.6 DevTest L8 | World Editor
Search a division by club, tag or squad member. The directory now shows 40 clubs per page. Compact cards, a highlighted selection and smaller crests keep the active squad in view.
## 04.6 DevTest L8 | Player records
Kickoff Full now shows verified age at career start, country and available fallback portraits in the editor. The audit includes Liquipedia revision dates for 1,272 matches. Uncertain identities stay unchanged.
## 04.6 DevTest L8 | Performance
The editor indexes clubs and free agents and builds player details for the first 80 search results. Calendar redraws reuse event lists. Official winners and player development require fewer repeated calculations. Ranked match volume stays unchanged.

## 04.6.5 DevTest | Player Career tournament days
Advance now checks for a newly due club fixture after custom brackets update.
Both day and next-event advances can return matchday immediately. Existing
match stops, queued watches and manager progression retain priority.

## 04.6.6 DevTest | Manual 1–200 OVR
Lowered the selectable minimum to 1 for new Player Careers and custom World Editor players.
Preserved low selections across day advances, world validation and watched match setup.
No roster edits, bot ladder changes or default starting rating changes.

## 04.6.7 DevTest | Watched matches below 40 OVR
Base 1 OVR requests bot rating 40. Each point up to 40 OVR adds one
equal step toward the existing 40 OVR target at the same difficulty and form.
Preserves 40–200, simulations, bot assignments and saved player ratings.

## 04.6.8 DevTest | All watched bot systems
Classic Ripple now interpolates from its own minimum to avoid a flat segment.
Verified all ten player bot ladders and their switching rotations.


## Build 04.6.9b DevTest | Global ratings
Start a new career with Kickoff-2027-Full.rlworld to load the full database.
Existing saves keep their stored rosters. The bot curve applies when playing.
For the update ZIP, extract over a copy of 04.6.4 through 04.6.9 and replace files.
For the full ZIP, extract into a fresh folder.

Open Circuit-0469b-Ladder.html for ratings, methodology and team search.
All-Clubs.csv and All-Players.csv contain the full data.
1 OVR now requests the old 20 strength. 40 and above keep the same curve.
Rex Esports now has Oh Win in decayyy's slot. Wildcard uses a white crest.
Player Career retains the matchday stop for newly created Open fixtures.
The previous build notes below are historical.


BIG 152, Ikkaku 150 and Radosin Corp 147. Only BIG and Radosin Corp changed from 04.6.9.

## 04.6.9c | EU Open ratings
Radosin Corp moved from 147 to 140. The 918 clubs finishing below fourth lost 10–16 points, including substitutes. All other clubs retained their 04.6.9b ratings.

## 04.6.9d | Day 1
360 EU and NA 0–2 teams now use the 1–5 range. Individual ratings use original export OVR minus 39, clamped to 1–5. All 924 EU and NA Day 1 exits are filterable. The directory includes 75 incomplete NA signups and 4 outside-field clubs as unrated records only. Use a fresh Kickoff Full career to load the new ratings.

## 04.6.9e | Regional rating curves

Recalculated 1,588 clubs using regional placement, recorded series results and roster strength. Adjacent placement groups can overlap. EU and NA 0–2 teams now span roughly 1 to 26 OVR. Corrected Open placements for EU-881 and EU-247 by bracket ID. Kept all Kick-Off LAN teams, APAC, OCE, BIG, Ikkaku, Radosin Corp and Rex Esports at their previous ratings. No change to match controls or existing save data.

Curve-Audit.csv lists the recalculated clubs. The mobile report compares against 04.6.9d or the original 99-cap roster. Opponent histories were incomplete, so the calculations omit opponent weighting. The 79 entries outside the game appear for reference only.

## Original 04.7 test | Competitive Realism

Close Career Hub first. For the update, extract over a backup copy of 04.6.9e,
replacing files. For the full release, use a fresh folder. Launch with
Play-Circuit-46.cmd. Existing 04.6.9e careers can continue. Keep beta.38 installed.

Open Season > Tournaments > Match Centre > Performance.
* Power combines the current lineup, decaying world Elo and the last five
  tracked series. Each 10 Elo above or below 1000 adds or removes one point.
  Wins add 0.7 and losses subtract 0.7. Unplayed teams start at lineup OVR.
* Attributes shows four estimates generated from the player name and OVR.
  The four values average to the player's rating. Shooting affects goal and
  shot weights, mechanics affects goals and assists, positioning affects
  assists and saves, and defense affects saves in beta.38 simulated games.
  They change individual stats, not match scores or live car controls.
* All-Stars shows the event's leading trio, performance ranking, shooting
  accuracy and recorded official MVP where available. Select a drawn event.
  The trio uses the existing Circuit award scoring formula.
* Tables show 50 rows per page. Ranking calculations are deferred until
  needed and reused during searches. Player profile caching is weakly held
  and refreshed on rating or name changes. Ranked volume is unchanged.

Watched matches use GalactusV2 (Trickster+) from base 55 OVR in Players and
Switching when installed and usable. Switching pins eligible players to that
one bot. Below 55, native selections remain available, including Galactus.
Classic keeps Nexto/Ripple. Missing packs retain normal selection and fallback.
Check Watched-Bots.json after launch. No bot packs are distributed.
No recruitment, roster, OVR data or career save format changes in 04.7.

## 04.8 | Player Identity & Team Chemistry

Close Career Hub and back up your save. Extract the update over a copy of
Circuit 04.7 and replace files, or use the full ZIP in a fresh folder.
Launch Play-Circuit-46.cmd with Career Hub beta.38 installed. The menu
should show Build 04.8. Continue your existing career. No roster import is
needed. The new history begins as you complete custom 3v3 tournaments.

Open Season > Tournaments > Match Centre > Performance.

1. Switching from 55 OVR pairs the original assigned bot with GalactusV2
   when both are available. The generated profile influences which is
   offered first. The percentage is a starting preference, not time on
   the pitch. The host controls actual transitions. Each bot has a native
   skill ceiling. A weaker bot may make an elite player less dominant.
   Players mode keeps Galactus from 55 when available. Classic stays
   native. Below 55, native selections remain. Check Watched-Bots.json
   for the actual rotation offered. No bot packs are included.
2. Chemistry scores the current trio from 0 to 100 using lineup continuity,
   role variety, teamwork and win streaks. Changes break the shared run.
3. Form has five levels from Slumping to Exceptional, driven by results
   and individual points relative to teammates. It does not rewrite OVR.
4. In simulated Circuit 3v3, form, chemistry, speed and consistency affect
   scoring rates. Composure, LAN experience and close-game history shape
   pressure in decisive games 5 and 7, finals, elimination series and OT.
   Watched packs use pregame adjustments when lineup context is available.
   The game engine controls live OT and actual car decisions.
5. Attributes shows ten generated estimates, each capped at 200. Shooting,
   mechanics, positioning, defense, playmaking, teamwork and aggression
   influence simulated stat weights. Aggression changes shot tendency.
   No live bot model or demolition logic is retrained.
6. Profiles compares players on a radar chart. Search by club or player.
   It shows recorded career stats, peak, form, last 12 tournament and club
   entries, 24 recent awards and meetings with retained starting lineups.
7. Set focus in Profiles for your player or managed squad. Tracked games
   grow the selected skill up to +12, with different development speeds.
   After age 25, mechanics and speed gradually lose ground while positioning
   and composure benefit. A young player (23 or younger) with six wins
   and strong form can break through once per season (+2 focus, +2 potential).
   The first 12 series trigger a potential review (+1 for at least nine
   wins, -1 for three or fewer). Potential stays between current OVR and 200.
   Native development continues. Starting OVR data and recruitment are unchanged.

# 2 January 2027

## Build 04.7 | Living Esports World

- The market now produces AI transfer requests, buyout rumours, and transfers within transfer-window, roster and budget constraints. Independent rosters can split or reform around free agents. Top-32 Open runs can earn Player Career trials through the native contract system.
- Anyone can see earned competitive reputation on the 1–100 scale. Starting OVR stays separate. Scouting progressively reveals estimated OVR and the ten Circuit attributes.
- World News combines Circuit upsets, event previews and recaps with retained native results and transfer stories. Rivalries track regional meetings, revenge results, former teammates and grand final rematches.
- Career History and Club History record transfer activity, honours, historic names, championship rosters, LAN appearances, earnings and organisation exits. World Records ranks archived performers. Season rosters use the existing career history when available.
- Existing organisations remain active. Organisation disbanding is deferred until replacement organisations are supported.
- Circuit Arena adds the matchup comparison, series MVP race and an animated series recap. Match Centre shows Team of the Event and bracket context.
- Simulated 3v3 matches retain the chemistry benefit and add a small scoring component shared by both teams. The supplied benchmark exercises five 100-game scenarios. Existing ranked match volume and the bot packs for watched matches carry forward.
- Smaller archive records retain standings and honours without new per-game payloads. Tournament finalisation reuses its fixture list. Save recovery validates the selected career and writes a separate recovery copy through the existing backup workflow.

- Watched matches automatically assign Galactus V2 as the only bot for players at 55 OVR or above when the pack is installed and usable. Playstyle does not affect the bot assignment. Earlier saved bot preferences still use this automatic rule when watching a match.

### Rex Esports roster rating update

| Player | Before 04.6 (04.3) | Prior 04.9 | Build 04.7 |
| --- | ---: | ---: | ---: |
| CatalysmForehead | 50 | 69 | 92 |
| jhdr | 49 | 64 | 86 |
| Oh Win | Joined later | 50 | 69 |
| platoon-peaky464 | 49 | 35 | 47 |
| Top-three average | 49.3 | 61.0 | 82.3 |

Applied to the current Kickoff Full rating database. Existing Kickoff saves with
Circuit ratings receive the adjustment once for original Rex players still at
the club. Earned growth carries forward. User-created players retain their ratings.

- Player Career now simulates unqueued fixtures between other clubs across custom events. Your own fixtures and individually queued watches still open matchday.

## Upcoming

- Organisation replacements and rare disbanding once the game can bring in a replacement. Includes the proposed 200-organisation shortlist and new-brand recruitment.
=======
>>>>>>> bc0da9bff8500f58e6d7098748ba25c75613c1cf
