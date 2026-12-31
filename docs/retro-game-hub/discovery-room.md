# Discovery Room • v1.15.0 candidate

This branch starts at the unmerged v1.14.0 candidate 97691a595b337795238ce9741dcf75a56b401d35. Compare changes against that SHA for Phase 6 alone. The review documents in review-1.14.0 apply solely to the earlier candidate. Neither candidate is approved for release.

Discovery Room adds six games to /gamehub/learning/. Each has 15 missions across three five-lesson paths. The full Lab has 270 lessons. Launch using the fragments below. Each route keeps the shared practice, hint, local completion, audio and reduced-motion controls. No new persistent data types or outbound services are required.

| Issue and fragment | Beginner | Intermediate | Advanced |
| --- | --- | --- | --- |
| GH-202 #trail-through-time | BCE and CE, early states, Maya periods, travel | Printing, maritime contacts, conquest, astronomy, revolutions | Communication, historical evidence, voting, decolonization, space |
| GH-203 #globe-trotter | Continents, countries and capitals | Australia, Antarctica, equator and meridian | Longitude, southern routes, Pacific wrap and North Atlantic |
| GH-204 #ecosystem-explorer | Feeding order and habitat capacity | Water and shelter stress, restoration budgets | Add a second feeding link and diversify native vegetation |
| GH-205 #circuit-city | Switches, insulating gaps, supply and resistance | Series interlock, independent branches and supply current | Design for voltage, branch and current constraints |
| GH-206 #grammar-galaxy | Parts of speech and questions | Agreement, tense, possession, contractions and conjunctions | Dependent clauses, direct address, semicolons, lists and editing |
| GH-207 #memory-museum | Recall, repeated positions and chunking | Backtracking, reflections and rotation | Patterns, missing positions and combined transformations |

## Accuracy and scope

- The timeline orders dated events, then invites a fictional museum decision. Approximate dates, conventional periods and traditional chronologies are labeled. A historic source may be later than the event. Reference checks include the [British Museum on the Rosetta Stone](https://www.britishmuseum.org/blog/everything-you-ever-wanted-know-about-rosetta-stone), [New Zealand History](https://nzhistory.govt.nz/politics/womens-suffrage), [UK Parliament](https://www.parliament.uk/about/living-heritage/transformingsociety/electionsvoting/womenvote/keydates/) and [NASA Apollo 11](https://www.nasa.gov/mission/apollo-11/).
- The world grid uses rounded coordinates, 30° squares and schematic coastlines. Read the coordinate ranges to navigate. Boundary points use the cell south or east of the line. Station locations such as [McMurdo](https://www.nsf.gov/geo/opp/ail/mcmurdo-station) are research sites, not national capitals. Greenwich and Quito use approximate whole-degree values.
- Arrows show energy flow from food to consumer. The model uses abstract habitat units, a selected food chain and a fixed two-to-one teaching rule. Real population ratios and biodiversity responses vary. [NOAA food webs](https://www.noaa.gov/education/resource-collections/marine-life/aquatic-food-webs) provides context for the branching networks.
- Ideal switches, a DC source and equal resistors use Ohm’s law. An open path carries zero current. Closed series paths add resistance. Closed parallel branches each receive the source voltage. Only virtual controls are used.
- English phrases follow the requested order and standard written conventions. Serial commas are an explicit style choice. See [Purdue OWL comma guidance](https://owl.purdue.edu/owl/general_writing/punctuation/commas/extended_rules_for_commas.html).
- Memory tasks are untimed and replayable. A1 is upper left. Clockwise rotation sends A1 to C1. Each study display includes a text sequence. No clinical or cognitive improvement claims are made.

## Verification

Use the loopback setup in learning.md. Run node tests/discovery.cjs in addition to the original three suites. The new suite checks every mission, an incorrect action per mission, practice isolation, reload at each tier, preservation of earlier progress, 96 electronic configurations and viewport overflow. The PR-only browser workflow includes all four suites.

Use RETRO_PERF_LEARNING=1 with RETRO_PERF_FILTER=trail-through-time,globe-trotter,ecosystem-explorer,circuit-city,grammar-galaxy,memory-museum for both startup and runtime runners on low and mid profiles. Keep reports outside the served site.

Physical follow-up should include reading the map through the coordinate status, changing switches without sight, extracting timeline dates by voice, undoing sentence tiles, and studying and hiding the museum grid with keyboard and switch control. Record those results separately from automated checks. Keep sign-off, merge and publication separate.
