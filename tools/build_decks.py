#!/usr/bin/env python3
"""Builds data/decks.json, the facts every Brim glass is poured from.

Each deck is a list of [name, value, note]. Values are exact figures from the
source named on the deck. Run from the project root:  python3 tools/build_decks.py
"""
import csv, json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")
# A sport and a piece of history every day; the third glass takes turns between pop culture
# and the wider world (see src/engine.js).
SHELVES = ("sport", "history", "pop", "world")

# ---------------------------------------------------------------- people
# World Bank population estimates (SP.POP.TOTL), latest year, UN member states.
# Source files: github.com/datasets/population and github.com/mledoze/countries
RENAME = {"Congo": "Republic of the Congo", "DR Congo": "DR Congo"}
NOTES_PEOPLE = {
    "MYS": "Home of the Petronas Towers",
    "ISL": "Fewer people than many single cities",
    "TUV": "One of the smallest countries by population",
    "NRU": "Smallest island country by area",
}

def people():
    countries = json.load(open(os.path.join(DATA, "countries.json")))
    pop = {}
    for r in csv.DictReader(open(os.path.join(DATA, "population.csv"))):
        if not r["Value"]:
            continue
        y = int(r["Year"])
        if r["Country Code"] not in pop or y > pop[r["Country Code"]][0]:
            pop[r["Country Code"]] = (y, int(float(r["Value"])))
    items, years = [], set()
    for c in countries:
        code = c["cca3"]
        if not c.get("unMember") or code not in pop:
            continue
        y, v = pop[code]
        years.add(y)
        name = RENAME.get(c["name"]["common"], c["name"]["common"])
        items.append([name, v, NOTES_PEOPLE.get(code, "")])
    items.sort(key=lambda x: -x[1])
    return items, max(years)

# ---------------------------------------------------------------- box office
# Box Office Mojo, worldwide lifetime gross, top 200 (read 5 Dec 2026).
MOVIES = """1|Avatar|2009|2923710708
2|Avengers: Endgame|2019|2799439100
3|Avatar: The Way of Water|2022|2334484620
4|Titanic|1997|2264812968
5|Ne Zha 2|2025|2259822417
6|Star Wars: The Force Awakens|2015|2071310218
7|Avengers: Infinity War|2018|2052415039
8|Spider-Man: No Way Home|2021|1921426073
9|Zootopia 2|2025|1849833392
10|Inside Out 2|2024|1698863816
11|Jurassic World|2015|1671537444
12|The Lion King|2019|1662020819
13|The Avengers|2012|1520538536
14|Furious 7|2015|1515342457
15|Top Gun: Maverick|2022|1495696292
16|Avatar: Fire and Ash|2025|1474466709
17|Frozen II|2019|1453683476
18|Barbie|2023|1447138421
19|Avengers: Age of Ultron|2015|1405018048
20|The Super Mario Bros. Movie|2023|1360879735
21|Black Panther|2018|1349926083
22|Harry Potter and the Deathly Hallows: Part 2|2011|1342942050
23|Deadpool & Wolverine|2024|1338073645
24|Star Wars: The Last Jedi|2017|1334407706
25|Jurassic World: Fallen Kingdom|2018|1308566455
26|Frozen|2013|1286513286
27|Beauty and the Beast|2017|1266115964
28|Incredibles 2|2018|1243225667
29|The Fate of the Furious|2017|1236009236
30|Iron Man 3|2013|1215577205
31|Minions|2015|1159457503
32|Captain America: Civil War|2016|1155046416
33|Aquaman|2018|1152028393
34|The Lord of the Rings: The Return of the King|2003|1148888242
35|Spider-Man: Far From Home|2019|1132723226
36|Captain Marvel|2019|1131416446
37|Transformers: Dark of the Moon|2011|1123794079
38|Skyfall|2012|1108594137
39|Transformers: Age of Extinction|2014|1105261713
40|Jurassic Park|1993|1103110411
41|The Dark Knight Rises|2012|1085429532
42|Joker|2019|1078958629
43|Star Wars: The Rise of Skywalker|2019|1077022372
44|Toy Story 4|2019|1073841394
45|Toy Story 3|2010|1067316101
46|Pirates of the Caribbean: Dead Man's Chest|2006|1066179747
47|Moana 2|2024|1059242164
48|Rogue One: A Star Wars Story|2016|1058684742
49|Aladdin|2019|1054304000
50|Pirates of the Caribbean: On Stranger Tides|2011|1046721266
51|Star Wars: The Phantom Menace|1999|1046515409
52|Lilo & Stitch|2025|1038027526
53|Despicable Me 3|2017|1034800131
54|Harry Potter and the Philosopher's Stone|2001|1029374615
55|Finding Dory|2016|1029266989
56|Zootopia|2016|1025521689
57|Alice in Wonderland|2010|1025468216
58|The Hobbit: An Unexpected Journey|2012|1017453991
59|The Dark Knight|2008|1008477382
60|Jurassic World: Dominion|2022|1001978080
61|The Lion King|1994|979161632
62|Oppenheimer|2023|975811333
63|Despicable Me 4|2024|972021410
64|Despicable Me 2|2013|970766005
65|The Jungle Book|2016|967724775
66|The Hobbit: The Battle of the Five Armies|2014|962749443
67|Jumanji: Welcome to the Jungle|2017|962544585
68|Pirates of the Caribbean: At World's End|2007|961691209
69|A Minecraft Movie|2025|961187780
70|Harry Potter and the Deathly Hallows: Part 1|2010|960858478
71|The Hobbit: The Desolation of Smaug|2013|959079095
72|Doctor Strange in the Multiverse of Madness|2022|955775804
73|The Lord of the Rings: The Two Towers|2002|944737736
74|Harry Potter and the Order of the Phoenix|2007|942872838
75|Finding Nemo|2003|941637960
76|Harry Potter and the Half-Blood Prince|2009|941056063
77|Minions: The Rise of Gru|2022|940482695
78|Shrek 2|2004|932536239
79|Bohemian Rhapsody|2018|910813521
80|Star Wars: Revenge of the Sith|2005|905595947
81|The Battle at Lake Changjin|2021|902548476
82|Harry Potter and the Goblet of Fire|2005|900435886
83|The Lord of the Rings: The Fellowship of the Ring|2001|896997016
84|Spider-Man 3|2007|887404761
85|Ice Age: Dawn of the Dinosaurs|2009|886686817
86|Harry Potter and the Chamber of Secrets|2002|883386103
87|Spider-Man: Homecoming|2017|880978185
88|Spectre|2015|880707597
89|Ice Age: Continental Drift|2012|877244782
90|The Secret Life of Pets|2016|875698161
91|Batman v Superman: Dawn of Justice|2016|874362803
92|Wolf Warrior 2|2017|870325439
93|Jurassic World: Rebirth|2025|869146189
94|The Twilight Saga: Breaking Dawn – Part 2|2012|868590075
95|The Hunger Games: Catching Fire|2013|865011746
96|Guardians of the Galaxy Vol. 2|2017|863764214
97|Black Panther: Wakanda Forever|2022|859208836
98|Inside Out|2015|859076254
99|Venom|2018|856085161
100|Thor: Ragnarok|2017|855301806
101|Guardians of the Galaxy Vol. 3|2023|845555777
102|Inception|2010|839786473
103|Transformers: Revenge of the Fallen|2009|836304167
104|Mission: Impossible – Fallout|2018|824171374
105|Wonder Woman|2017|823970682
106|Coco|2017|823285838
107|Hi, Mom|2021|822009764
108|Independence Day|1996|817400891
109|Fantastic Beasts and Where to Find Them|2016|816037575
110|Spider-Man|2002|810923968
111|Harry Potter and the Prisoner of Azkaban|2004|810556919
112|Shrek the Third|2007|808310187
113|Jumanji: The Next Level|2019|801693929
114|The Da Vinci Code|2006|801349858
115|E.T. the Extra-Terrestrial|1982|797307407
116|Pirates of the Caribbean: Dead Men Tell No Tales|2017|795922298
117|2012|2009|791217826
118|Fast & Furious 6|2013|788683342
119|Indiana Jones and the Kingdom of the Crystal Skull|2008|786636033
120|Deadpool 2|2018|785896632
121|Spider-Man 2|2004|785388262
122|Deadpool|2016|782837347
123|Star Wars|1977|775398507
124|No Time to Die|2021|774153007
125|Interstellar|2014|773889028
126|Guardians of the Galaxy|2014|773350376
127|The Batman|2022|772775278
128|Thor: Love and Thunder|2022|760928081
129|Hobbs & Shaw|2019|760732926
130|The Twilight Saga: Eclipse|2010|760627618
131|Maleficent|2014|759853685
132|The Hunger Games: Mockingjay – Part 1|2014|758846335
133|Wicked|2024|758790057
134|The Amazing Spider-Man|2012|758725893
135|Shrek Forever After|2010|752600867
136|Suicide Squad|2016|749200054
137|Madagascar 3: Europe's Most Wanted|2012|746921274
138|X-Men: Days of Future Past|2014|746045700
139|The Chronicles of Narnia: The Lion, the Witch and the Wardrobe|2005|745013115
140|Monsters University|2013|743559645
141|The Matrix Reloaded|2003|741847937
142|Up|2009|735103954
143|Demon Slayer: Infinity Castle|2025|732893040
144|The Twilight Saga: Breaking Dawn – Part 1|2011|731980095
145|F9: The Fast Saga|2021|726229501
146|Ne Zha|2019|726225471
147|Gravity|2013|723753370
148|Mufasa: The Lion King|2024|722631756
149|It|2017|719766009
150|The Amazing Spider-Man 2|2014|716934779
151|Dune: Part Two|2024|714844358
152|Captain America: The Winter Soldier|2014|714421503
153|The Twilight Saga: New Moon|2009|712135229
154|Mission: Impossible – Rogue Nation|2015|710916403
155|Dawn of the Planet of the Apes|2014|710644566
156|Transformers|2007|709709780
157|Fast X|2023|704875015
158|The Wandering Earth|2019|699992512
159|The Hunger Games|2012|695220619
160|Mission: Impossible – Ghost Protocol|2011|694713380
161|Spider-Man: Across the Spider-Verse|2023|690824738
162|Detective Chinatown 3|2021|686257563
163|Forrest Gump|1994|678226465
164|Doctor Strange|2016|677796833
165|The Sixth Sense|1999|672806731
166|Big Hero 6|2014|672107599
167|Full River Red|2023|670491959
168|Man of Steel|2013|670145518
169|Ice Age: The Meltdown|2006|667318416
170|Kung Fu Panda 2|2011|665692281
171|The Hunger Games: Mockingjay – Part 2|2015|664905155
172|Justice League|2017|661326987
173|Fantastic Beasts: The Crimes of Grindelwald|2018|655755901
174|Pirates of the Caribbean: The Curse of the Black Pearl|2003|654264546
175|Men in Black 3|2012|654213485
176|Star Wars: Attack of the Clones|2002|653780724
177|Thor: The Dark World|2013|644783140
178|Moana|2016|643332974
179|How to Train Your Dragon|2025|636351148
180|Wonka|2023|634502312
181|Sing|2016|634338409
182|F1|2025|633242436
183|Kung Fu Panda|2008|632384787
184|The Incredibles|2004|631688498
185|The Martian|2015|630621406
186|Hancock|2008|629443428
187|Water Gate Bridge|2022|626571697
188|Fast Five|2011|626140012
189|Iron Man 2|2010|623933331
190|Ratatouille|2007|623738973
191|Ant-Man and the Wasp|2018|622674139
192|How to Train Your Dragon 2|2014|621537519
193|Logan|2017|619180476
194|Superman|2025|618723803
195|The Lost World: Jurassic Park|1997|618638999
196|Casino Royale|2006|616585752
197|Mamma Mia!|2008|615057699
198|The Wandering Earth II|2023|615023132
199|The Passion of the Christ|2004|610063438
200|Life of Pi|2012|609016565"""

def movies():
    rows = [l.split("|") for l in MOVIES.strip().splitlines()]
    titles = [r[1] for r in rows]
    out = []
    for rank, title, year, gross in rows:
        # Add the year when a title is ambiguous or is a bare year.
        name = f"{title} ({year})" if titles.count(title) > 1 or title.isdigit() or title in ("It", "Up", "Sing", "Moana", "F1", "Superman", "Spider-Man", "Transformers", "Coco", "Venom") else title
        out.append([name, int(gross), "", int(rank)])
    return out

# ---------------------------------------------------------------- tall things
# Buildings: architectural height, Wikipedia "List of tallest buildings" (read 5 Dec 2026).
# Towers and monuments: full height to the tip, standard published figures.
TALL = [
    ("Burj Khalifa", 828, "Tallest building in the world since 2010"),
    ("Merdeka 118", 678.9, "Kuala Lumpur, second-tallest building in the world"),
    ("Tokyo Skytree", 634, "Tallest tower in the world"),
    ("Shanghai Tower", 632, "Tallest building in China"),
    ("Makkah Clock Tower", 601, "Has the largest clock faces in the world"),
    ("Ping An Finance Centre", 599.1, "Shenzhen"),
    ("Lotte World Tower", 554.5, "Tallest building in South Korea"),
    ("CN Tower", 553.3, "Toronto's telecom tower"),
    ("One World Trade Center", 541.3, "Tallest building in the Americas"),
    ("Taipei 101", 508, "World's tallest building from 2004 to 2010"),
    ("Shanghai World Financial Center", 492, "Nicknamed the bottle opener"),
    ("International Commerce Centre", 484, "Tallest building in Hong Kong"),
    ("Lakhta Center", 462, "Tallest building in Europe"),
    ("Landmark 81", 461.2, "Tallest building in Vietnam"),
    ("The Exchange 106", 453.6, "Kuala Lumpur"),
    ("Petronas Towers", 451.9, "World's tallest buildings from 1998 to 2004"),
    ("Willis Tower", 442.1, "Chicago, once called the Sears Tower"),
    ("111 West 57th Street", 435.3, "One of the skinniest skyscrapers in the world"),
    ("One Vanderbilt", 427, "New York"),
    ("432 Park Avenue", 425.7, "New York"),
    ("KL Tower", 421, "Kuala Lumpur's telecom tower"),
    ("Jin Mao Tower", 420.5, "Shanghai"),
    ("Empire State Building", 381, "Architectural height. With its antenna it reaches 443 m"),
    ("Eiffel Tower", 330, "Paris. It grows about 15 cm in summer heat"),
    ("Burj Al Arab", 321, "Dubai's sail-shaped hotel"),
    ("Golden Gate Bridge", 227, "Height of its towers"),
    ("Gateway Arch", 192, "St. Louis, as tall as it is wide"),
    ("Space Needle", 184, "Seattle"),
    ("Statue of Unity", 182, "Tallest statue in the world"),
    ("Washington Monument", 169.3, "Washington, D.C."),
    ("Great Pyramid of Giza", 138.5, "It was 146.6 m when it was built"),
    ("St Peter's Basilica", 136.6, "Vatican City, to the top of the cross on its dome"),
    ("Big Ben", 96, "The Elizabeth Tower in London"),
    ("Statue of Liberty", 93, "From the ground to the torch"),
    ("Taj Mahal", 73, "Agra, India"),
    ("Angkor Wat", 65, "Height of its central tower"),
    ("Sydney Opera House", 67, "Its tallest roof shell, above sea level"),
    ("Leaning Tower of Pisa", 56.7, "Measured on the high side"),
    ("Arc de Triomphe", 50, "Paris"),
    ("Colosseum", 48, "Rome"),
    ("Christ the Redeemer", 38, "Rio de Janeiro, with its pedestal"),
]

# ---------------------------------------------------------------- peaks
# Elevation above sea level, standard published figures (Wikipedia).
PEAKS = [
    ("Mount Everest", 8849, "Highest mountain on Earth"),
    ("K2", 8611, "Second-highest mountain on Earth"),
    ("Kangchenjunga", 8586, "Third-highest mountain on Earth"),
    ("Lhotse", 8516, "Fourth-highest, next door to Everest"),
    ("Makalu", 8485, "Fifth-highest mountain on Earth"),
    ("Cho Oyu", 8188, "Sixth-highest mountain on Earth"),
    ("Dhaulagiri", 8167, "Seventh-highest mountain on Earth"),
    ("Manaslu", 8163, "Eighth-highest mountain on Earth"),
    ("Nanga Parbat", 8126, "Ninth-highest mountain on Earth"),
    ("Annapurna", 8091, "Tenth-highest mountain on Earth"),
    ("Aconcagua", 6961, "Highest mountain in the Americas"),
    ("Ojos del Salado", 6893, "Highest volcano on Earth"),
    ("Huascarán", 6768, "Highest mountain in Peru"),
    ("Chimborazo", 6263, "Its summit is the farthest point from Earth's centre"),
    ("Denali", 6190, "Highest mountain in North America"),
    ("Mount Logan", 5959, "Highest mountain in Canada"),
    ("Kilimanjaro", 5895, "Highest mountain in Africa"),
    ("Mount Elbrus", 5642, "Highest mountain in Europe"),
    ("Pico de Orizaba", 5636, "Highest mountain in Mexico"),
    ("Mount Damavand", 5609, "Highest volcano in Asia"),
    ("Mount Kenya", 5199, "Second-highest mountain in Africa"),
    ("Mount Ararat", 5137, "Highest mountain in Turkey"),
    ("Vinson Massif", 4892, "Highest mountain in Antarctica"),
    ("Puncak Jaya", 4884, "Highest mountain in Oceania"),
    ("Matterhorn", 4478, "On the border of Switzerland and Italy"),
    ("Mount Whitney", 4421, "Highest in the lower 48 US states"),
    ("Mount Elbert", 4401, "Highest peak of the Rocky Mountains"),
    ("Mount Rainier", 4392, "The volcano that looms over Seattle"),
    ("Mauna Kea", 4207, "Over 10,000 m tall from its base on the seafloor"),
    ("Toubkal", 4167, "Highest mountain in North Africa"),
    ("Mount Kinabalu", 4095, "Highest mountain in Malaysia"),
    ("Jade Mountain", 3952, "Highest mountain in Taiwan"),
    ("Mount Fuji", 3776, "Highest mountain in Japan"),
    ("Aoraki / Mount Cook", 3724, "Highest mountain in New Zealand"),
    ("Pico Duarte", 3098, "Highest mountain in the Caribbean"),
    ("Zugspitze", 2962, "Highest mountain in Germany"),
    ("Mount Apo", 2954, "Highest mountain in the Philippines"),
    ("Mount Olympus", 2918, "Highest mountain in Greece, home of the gods in myth"),
    ("Mount St. Helens", 2549, "Lost about 400 m in its 1980 eruption"),
    ("Mount Kosciuszko", 2228, "Highest mountain in mainland Australia"),
    ("Gunung Tahan", 2187, "Highest mountain in Peninsular Malaysia"),
    ("Hallasan", 1947, "Highest mountain in South Korea"),
    ("Ben Nevis", 1345, "Highest mountain in the UK"),
    ("Table Mountain", 1086, "Flat-topped mountain above Cape Town"),
    ("Snowdon", 1085, "Highest mountain in Wales, also called Yr Wyddfa"),
]

# ---------------------------------------------------------------- space
# Diameter in km. Planets: NASA planetary fact sheet (equatorial). Moons and
# dwarf planets: NASA mean diameters.
SPACE = [
    ("The Sun", 1391400, "About 109 Earths wide"),
    ("Jupiter", 142984, "Largest planet in the solar system"),
    ("Saturn", 120536, "Its rings are far wider than the planet"),
    ("Uranus", 51118, "Spins on its side"),
    ("Neptune", 49528, "Farthest planet from the Sun"),
    ("Earth", 12756, "Largest rocky planet"),
    ("Venus", 12104, "Nearly Earth's twin in size"),
    ("Mars", 6792, "About half as wide as Earth"),
    ("Ganymede", 5268, "Largest moon in the solar system, bigger than Mercury"),
    ("Titan", 5150, "Saturn's moon with a thick atmosphere"),
    ("Mercury", 4879, "Smallest planet"),
    ("Callisto", 4821, "Jupiter's heavily cratered moon"),
    ("Io", 3643, "Most volcanic world in the solar system"),
    ("The Moon", 3475, "Ours"),
    ("Europa", 3122, "Has an ocean under its ice"),
    ("Triton", 2707, "Orbits Neptune backwards"),
    ("Pluto", 2376, "Reclassified as a dwarf planet in 2006"),
    ("Eris", 2326, "Dwarf planet almost as wide as Pluto"),
    ("Titania", 1578, "Uranus's largest moon"),
    ("Rhea", 1527, "Saturn's second-largest moon"),
    ("Oberon", 1523, "Uranus's second-largest moon"),
    ("Iapetus", 1469, "Saturn's two-toned moon"),
    ("Charon", 1212, "Pluto's moon, half Pluto's width"),
    ("Umbriel", 1169, "Moon of Uranus"),
    ("Ariel", 1158, "Moon of Uranus"),
    ("Dione", 1123, "Moon of Saturn"),
    ("Tethys", 1062, "Moon of Saturn"),
    ("Ceres", 939, "Largest object in the asteroid belt"),
    ("Vesta", 525, "Second-largest object in the asteroid belt"),
    ("Enceladus", 504, "Sprays water geysers into space"),
    ("Miranda", 472, "Moon of Uranus with a cliff about 20 km tall"),
    ("Makemake", 1430, "Dwarf planet beyond Neptune"),
    ("Pallas", 512, "Third-largest object in the asteroid belt"),
    ("Hygiea", 434, "Asteroid that may be round enough to be a dwarf planet"),
    ("Proteus", 420, "Neptune's second-largest moon"),
    ("Mimas", 396, "Saturn's moon with one giant crater"),
    ("Hyperion", 270, "Saturn's sponge-like moon"),
    ("Phoebe", 213, "Saturn's moon that orbits backwards"),
    ("Janus", 179, "Swaps orbits with Epimetheus every four years"),
    ("Amalthea", 167, "Moon of Jupiter"),
    ("Puck", 162, "Moon of Uranus"),
    ("Epimetheus", 116, "Swaps orbits with Janus every four years"),
    ("Thebe", 98.6, "Moon of Jupiter"),
    ("Ida", 31.4, "Asteroid with its own tiny moon"),
    ("Phobos", 22.2, "Mars's larger moon"),
    ("Deimos", 12.4, "Mars's smaller moon"),
    ("Eros", 16.8, "The first asteroid a spacecraft landed on"),
    ("Ryugu", 0.9, "Asteroid that Hayabusa2 brought a sample from"),
    ("Bennu", 0.49, "Asteroid that OSIRIS-REx brought a sample from"),
]

# ---------------------------------------------------------------- golds
# Summer Olympic gold medals, all time, through Paris 2024.
# Wikipedia "All-time Olympic Games medal table" (read 5 Dec 2026).
GOLDS = [
    ("United States", 1106, ""), ("Soviet Union", 395, "Competed from 1952 to 1988"),
    ("Great Britain", 303, ""), ("China", 303, ""), ("France", 243, ""), ("Italy", 229, ""),
    ("Germany", 214, ""), ("Japan", 189, ""), ("Hungary", 187, ""), ("Australia", 180, ""),
    ("East Germany", 153, "Competed from 1968 to 1988"), ("Sweden", 151, ""), ("Russia", 147, ""),
    ("Netherlands", 111, ""), ("South Korea", 109, ""), ("Finland", 101, ""), ("Romania", 93, ""),
    ("Cuba", 86, ""), ("Canada", 79, ""), ("Poland", 73, ""), ("Norway", 63, ""),
    ("New Zealand", 63, ""), ("Bulgaria", 57, ""), ("West Germany", 56, "Competed from 1968 to 1988"),
    ("Switzerland", 53, ""), ("Spain", 53, ""), ("Denmark", 50, ""), ("Belgium", 47, ""),
    ("Turkey", 41, ""), ("Brazil", 40, ""), ("Kenya", 39, ""), ("Ukraine", 38, ""),
    ("Greece", 36, ""), ("South Africa", 28, ""), ("Jamaica", 27, ""), ("Iran", 27, ""),
    ("Ethiopia", 24, ""), ("Argentina", 22, ""), ("Czech Republic", 22, ""), ("Austria", 21, ""),
    ("Uzbekistan", 18, ""), ("North Korea", 16, ""), ("Croatia", 16, ""), ("Kazakhstan", 15, ""),
    ("Ireland", 15, ""), ("Mexico", 13, ""), ("Georgia", 13, ""), ("Thailand", 11, ""),
    ("Indonesia", 10, ""), ("India", 10, ""), ("Slovenia", 10, ""), ("Estonia", 10, ""),
    ("Egypt", 9, ""), ("Serbia", 9, ""),
]

def tri(rows):
    return [[n, v, note] for n, v, note in rows]

def main():
    ppl, year = people()
    decks = [
        {"id": "people", "name": "People", "shelf": "world", "verb": "Fill it to", "unit": "people", "fmt": "people",
         "rank": "most populous country",
         "source": f"World Bank population estimates, {year}", "url": "https://data.worldbank.org/indicator/SP.POP.TOTL",
         "items": ppl},
        {"id": "movies", "name": "Box office", "shelf": "pop", "verb": "Fill it to", "unit": "at the box office", "fmt": "usd",
         "rank": "highest-grossing film of all time",
         "source": "Box Office Mojo, worldwide lifetime gross, December 2026", "url": "https://www.boxofficemojo.com/chart/ww_top_lifetime_gross/",
         "items": movies()},
        {"id": "tall", "name": "Tall things", "shelf": "world", "verb": "Stack", "unit": "of buildings and towers", "fmt": "m",
         "source": "Architectural height for buildings (Wikipedia list of tallest buildings); full height for towers and monuments", "url": "https://en.wikipedia.org/wiki/List_of_tallest_buildings",
         "items": tri(TALL)},
        {"id": "peaks", "name": "Peaks", "shelf": "world", "verb": "Stack", "unit": "of mountain", "fmt": "m",
         "source": "Summit elevation above sea level, standard published figures", "url": "https://en.wikipedia.org/wiki/List_of_highest_mountains_on_Earth",
         "items": tri(PEAKS)},
        {"id": "space", "name": "Planets and moons", "shelf": "world", "verb": "Line up", "unit": "of planets and moons", "fmt": "km",
         "source": "Diameters from NASA fact sheets (planets equatorial, moons mean)", "url": "https://nssdc.gsfc.nasa.gov/planetary/factsheet/",
         "items": tri(SPACE)},
        {"id": "golds", "name": "Olympic golds", "shelf": "sport", "verb": "Fill it to", "unit": "Olympic golds", "fmt": "count", "exact": True,
         "rank": "most Summer Olympic golds",
         "source": "Summer Olympic gold medals through Paris 2024 (Wikipedia all-time medal table)", "url": "https://en.wikipedia.org/wiki/All-time_Olympic_Games_medal_table",
         "items": tri(GOLDS)},
    ]
    import decks_more, decks_extra, decks_pop, standoff
    decks += decks_more.decks() + decks_extra.decks() + decks_pop.decks()
    # The trivia standoff's question for each deck: (which is the most?, which is the least?).
    for d in decks:
        assert d["id"] in standoff.ASK, ("no standoff question for deck", d["id"])
        d["ask"] = list(standoff.ASK[d["id"]])
    for d in decks:
        assert len(d["items"]) >= 28, (d["id"], len(d["items"]))
        assert len({i[0] for i in d["items"]}) == len(d["items"]), ("duplicate names", d["id"])
        assert all(i[1] > 0 for i in d["items"]), ("non-positive value", d["id"])
        assert d["shelf"] in SHELVES, ("unknown shelf", d["id"], d["shelf"])
    out = {"built": "2026-12-07", "decks": decks}
    path = os.path.join(DATA, "decks.json")
    with open(path, "w") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print("wrote", path, os.path.getsize(path), "bytes;", len(decks), "decks")
    for sh in SHELVES:
        print(f"  {sh:8s}", {d["id"]: len(d["items"]) for d in decks if d["shelf"] == sh})

if __name__ == "__main__":
    main()
