"""Pop culture decks: films, chart hits, Pokémon and Nintendo games.

Every figure here is fixed: a finished film, a chart run that has ended, an official
Pokédex weight, or sales of games for consoles Nintendo no longer makes.
Each deck says where its numbers come from, and README.md records how they were checked.
"""
from decks_more import rows

# Uses of the word and its forms, as Wikipedia's list counts them (each count cites its own
# source, so a film can differ by a few from other counts). Famous films only.
FWORDS = rows("""
The Wolf of Wall Street | 569 | Martin Scorsese, 2013
Uncut Gems | 560 | Josh and Benny Safdie, 2019
Anora | 479 | Sean Baker, 2024. Won Best Picture
Summer of Sam | 435 | Spike Lee, 1999
Nil by Mouth | 428 | Gary Oldman, 1997
Casino | 422 | Martin Scorsese, 1995
Straight Outta Compton | 392 | F. Gary Gray, 2015
End of Watch | 374 | David Ayer, 2012
Menace II Society | 305 | Albert and Allen Hughes, 1993
Goodfellas | 300 | Martin Scorsese, 1990
The Big Lebowski | 281 | Joel and Ethan Coen, 1998
Jarhead | 278 | Sam Mendes, 2005
Reservoir Dogs | 269 | Quentin Tarantino, 1992
Pulp Fiction | 265 | Quentin Tarantino, 1994
The Departed | 258 | Martin Scorsese, 2006. Won Best Picture
The Boondock Saints | 239 | Troy Duffy, 1999
True Romance | 234 | Tony Scott, 1993
Eddie Murphy Raw | 223 | A stand-up comedy film, 1987
22 Jump Street | 220 | Phil Lord and Christopher Miller, 2014
Killing Them Softly | 211 | Andrew Dominik, 2012
Scarface | 207 | Brian De Palma, 1983
Superbad | 200 | Greg Mottola, 2007
This Is the End | 200 | Seth Rogen and Evan Goldberg, 2013
8 Mile | 200 | Curtis Hanson, 2002
Magnolia | 190 | Paul Thomas Anderson, 1999
The Town | 174 | Ben Affleck, 2010
Bad Santa | 173 | Terry Zwigoff, 2003
Donnie Brasco | 172 | Mike Newell, 1997
Fury | 168 | David Ayer, 2014
Boogie Nights | 164 | Paul Thomas Anderson, 1997
Pineapple Express | 161 | David Gordon Green, 2008
Lone Survivor | 161 | Peter Berg, 2013
Platoon | 159 | Oliver Stone, 1986. Won Best Picture
Good Will Hunting | 154 | Gus Van Sant, 1997
Pain & Gain | 153 | Michael Bay, 2013
Bad Boys II | 153 | Michael Bay, 2003
""")

# Weeks at number one on the Billboard Hot 100. Runs that have ended: no Christmas songs,
# which come back every December, and nothing from 2025 on. Fact = year it first reached No. 1.
NUMBER_ONES = rows("""
Mack the Knife, Bobby Darin | 9 | 1959
Theme from A Summer Place, Percy Faith | 9 | 1960
It's Now or Never, Elvis Presley | 5 | 1960
Are You Lonesome Tonight?, Elvis Presley | 6 | 1960
The Twist, Chubby Checker | 3 | 1960, then again in 1962
I Want to Hold Your Hand, The Beatles | 7 | 1964
She Loves You, The Beatles | 2 | 1964
Can't Buy Me Love, The Beatles | 5 | 1964
Oh, Pretty Woman, Roy Orbison | 3 | 1964
The House of the Rising Sun, The Animals | 3 | 1964
My Girl, The Temptations | 1 | 1965
Satisfaction, The Rolling Stones | 4 | 1965
Yesterday, The Beatles | 4 | 1965
Paint It Black, The Rolling Stones | 2 | 1966
I'm a Believer, The Monkees | 7 | 1966
Respect, Aretha Franklin | 2 | 1967
Light My Fire, The Doors | 3 | 1967
Hey Jude, The Beatles | 9 | 1968
The Dock of the Bay, Otis Redding | 4 | 1968. Released after his death
Mrs. Robinson, Simon & Garfunkel | 3 | 1968
I Heard It Through the Grapevine, Marvin Gaye | 7 | 1968
Aquarius, The 5th Dimension | 6 | 1969. In full, Aquarius/Let the Sunshine In
Sugar, Sugar, The Archies | 4 | 1969. Sung by a cartoon band
Get Back, The Beatles | 5 | 1969
Bridge over Troubled Water, Simon & Garfunkel | 6 | 1970
Let It Be, The Beatles | 2 | 1970
American Pie, Don McLean | 4 | 1972
Superstition, Stevie Wonder | 1 | 1973
Crocodile Rock, Elton John | 3 | 1973
Killing Me Softly with His Song, Roberta Flack | 5 | 1973
Kung Fu Fighting, Carl Douglas | 2 | 1974
Dancing Queen, ABBA | 1 | 1977
Hotel California, Eagles | 1 | 1977
You Light Up My Life, Debby Boone | 10 | 1977. The longest-running No. 1 of the 1970s
Night Fever, Bee Gees | 8 | 1978
Stayin' Alive, Bee Gees | 4 | 1978
Le Freak, Chic | 6 | 1978
I Will Survive, Gloria Gaynor | 3 | 1979
My Sharona, The Knack | 6 | 1979
Another One Bites the Dust, Queen | 3 | 1980
Crazy Little Thing Called Love, Queen | 4 | 1980
Call Me, Blondie | 6 | 1980
Bette Davis Eyes, Kim Carnes | 9 | 1981
Physical, Olivia Newton-John | 10 | 1981. The longest-running No. 1 of the 1980s
Eye of the Tiger, Survivor | 6 | 1982
Ebony and Ivory, Paul McCartney | 7 | 1982. With Stevie Wonder
I Love Rock 'n' Roll, Joan Jett | 7 | 1982. With the Blackhearts
Billie Jean, Michael Jackson | 7 | 1983
Beat It, Michael Jackson | 3 | 1983
Every Breath You Take, The Police | 8 | 1983
Total Eclipse of the Heart, Bonnie Tyler | 4 | 1983
Karma Chameleon, Culture Club | 3 | 1984
Jump, Van Halen | 5 | 1984
Footloose, Kenny Loggins | 3 | 1984
When Doves Cry, Prince | 5 | 1984
Ghostbusters, Ray Parker Jr. | 3 | 1984
Like a Virgin, Madonna | 6 | 1984
Careless Whisper, George Michael | 3 | 1985. Credited to Wham! in the US
We Are the World, USA for Africa | 4 | 1985
Take On Me, a-ha | 1 | 1985
Walk Like an Egyptian, The Bangles | 4 | 1986
Livin' on a Prayer, Bon Jovi | 4 | 1987
Never Gonna Give You Up, Rick Astley | 2 | 1988
Sweet Child o' Mine, Guns N' Roses | 2 | 1988
Don't Worry, Be Happy, Bobby McFerrin | 2 | 1988
Like a Prayer, Madonna | 3 | 1989
Nothing Compares 2 U, Sinéad O'Connor | 4 | 1990
Vogue, Madonna | 3 | 1990
Ice Ice Baby, Vanilla Ice | 1 | 1990
Everything I Do, Bryan Adams | 7 | 1991. In full, (Everything I Do) I Do It for You
Black or White, Michael Jackson | 7 | 1991
End of the Road, Boyz II Men | 13 | 1992
I Will Always Love You, Whitney Houston | 14 | 1992
Baby Got Back, Sir Mix-a-Lot | 5 | 1992
I'll Make Love to You, Boyz II Men | 14 | 1994
Gangsta's Paradise, Coolio | 3 | 1995
One Sweet Day, Mariah Carey and Boyz II Men | 16 | 1995. The record for 23 years
Macarena, Los del Río | 14 | 1996
Wannabe, Spice Girls | 4 | 1997
Candle in the Wind 1997, Elton John | 14 | 1997
My Heart Will Go On, Celine Dion | 2 | 1998
The Boy Is Mine, Brandy and Monica | 13 | 1998
...Baby One More Time, Britney Spears | 2 | 1999
Believe, Cher | 4 | 1999
Livin' la Vida Loca, Ricky Martin | 5 | 1999
No Scrubs, TLC | 4 | 1999
Smooth, Santana | 12 | 1999. Featuring Rob Thomas
Independent Women, Destiny's Child | 11 | 2000
Lose Yourself, Eminem | 12 | 2002. Also won the Oscar for Best Original Song
Hot in Herre, Nelly | 7 | 2002
In da Club, 50 Cent | 9 | 2003
Crazy in Love, Beyoncé | 8 | 2003
Hey Ya!, Outkast | 9 | 2003
Yeah!, Usher | 12 | 2004
We Belong Together, Mariah Carey | 14 | 2005
Gold Digger, Kanye West | 10 | 2005
Hollaback Girl, Gwen Stefani | 4 | 2005
Hips Don't Lie, Shakira | 2 | 2006
SexyBack, Justin Timberlake | 7 | 2006
Irreplaceable, Beyoncé | 10 | 2006
Umbrella, Rihanna | 7 | 2007
Low, Flo Rida | 10 | 2008
I Kissed a Girl, Katy Perry | 7 | 2008
Viva la Vida, Coldplay | 1 | 2008
Poker Face, Lady Gaga | 1 | 2009
Boom Boom Pow, The Black Eyed Peas | 12 | 2009
I Gotta Feeling, The Black Eyed Peas | 14 | 2009
Empire State of Mind, Jay-Z | 5 | 2009. With Alicia Keys
Tik Tok, Kesha | 9 | 2010
Rolling in the Deep, Adele | 7 | 2011
Party Rock Anthem, LMFAO | 6 | 2011
We Found Love, Rihanna | 10 | 2011
Somebody That I Used to Know, Gotye | 8 | 2012
Call Me Maybe, Carly Rae Jepsen | 9 | 2012
Thrift Shop, Macklemore & Ryan Lewis | 6 | 2013
Blurred Lines, Robin Thicke | 12 | 2013
Royals, Lorde | 9 | 2013
Happy, Pharrell Williams | 10 | 2014
All About That Bass, Meghan Trainor | 8 | 2014
Shake It Off, Taylor Swift | 4 | 2014
Uptown Funk, Mark Ronson | 14 | 2015. Featuring Bruno Mars
See You Again, Wiz Khalifa | 12 | 2015. Featuring Charlie Puth
Hello, Adele | 10 | 2015
One Dance, Drake | 10 | 2016
Closer, The Chainsmokers | 12 | 2016
Shape of You, Ed Sheeran | 12 | 2017
Despacito, Luis Fonsi and Daddy Yankee | 16 | 2017
God's Plan, Drake | 11 | 2018
In My Feelings, Drake | 10 | 2018
Bad Guy, Billie Eilish | 1 | 2019
Old Town Road, Lil Nas X | 19 | 2019. Broke the record that year
Blinding Lights, The Weeknd | 4 | 2020. Billboard's top Hot 100 hit of all time, in its 2021 ranking
The Box, Roddy Ricch | 11 | 2020
Dynamite, BTS | 3 | 2020
Drivers License, Olivia Rodrigo | 8 | 2021
Butter, BTS | 10 | 2021
Easy on Me, Adele | 10 | 2021
As It Was, Harry Styles | 15 | 2022
Anti-Hero, Taylor Swift | 8 | 2022
Flowers, Miley Cyrus | 8 | 2023
Last Night, Morgan Wallen | 16 | 2023
A Bar Song (Tipsy), Shaboozey | 19 | 2024. Matched Old Town Road's run
""")

# Official Pokédex weights (base forms), from pokemondb's table and checked against
# pokemon.com for Snorlax, Wailord, Celesteela, Gastly and Groudon.
POKEMON = rows("""
Pikachu | 6.0 | The series mascot
Bulbasaur | 6.9 | No. 1 in the National Pokédex
Charmander | 8.5 |
Squirtle | 9.0 |
Venusaur | 100.0 |
Charizard | 90.5 |
Blastoise | 85.5 |
Butterfree | 32.0 |
Jigglypuff | 5.5 |
Meowth | 4.2 |
Psyduck | 19.6 |
Diglett | 0.8 |
Arcanine | 155.0 |
Alakazam | 48.0 |
Machamp | 130.0 |
Golem | 300.0 |
Slowpoke | 36.0 |
Gastly | 0.1 | Its body is made of gas
Gengar | 40.5 |
Onix | 210.0 |
Cubone | 6.5 |
Chansey | 34.6 |
Mr. Mime | 54.5 |
Scyther | 56.0 |
Magikarp | 10.0 | Evolves into Gyarados
Gyarados | 235.0 |
Lapras | 220.0 |
Ditto | 4.0 |
Eevee | 6.5 |
Snorlax | 460.0 | Its Pokédex says it eats nearly 900 pounds of food a day
Dragonite | 210.0 |
Mewtwo | 122.0 |
Mew | 4.0 |
Togepi | 1.5 |
Wobbuffet | 28.5 |
Steelix | 400.0 |
Tyranitar | 202.0 |
Lugia | 216.0 |
Ho-Oh | 199.0 |
Gardevoir | 48.4 |
Wailord | 398.0 | 14.5 metres long
Metagross | 550.0 |
Kyogre | 352.0 |
Groudon | 950.0 |
Rayquaza | 206.5 |
Lucario | 54.0 |
Garchomp | 95.0 |
Dialga | 683.0 |
Giratina | 750.0 | In its Altered Forme
Greninja | 40.0 |
Cosmoem | 999.9 | Joint heaviest Pokémon, with Celesteela
Celesteela | 999.9 | Joint heaviest Pokémon, with Cosmoem
Mimikyu | 0.7 |
Zacian | 110.0 |
Eternatus | 950.0 |
Sprigatito | 4.1 |
Koraidon | 303.0 |
Miraidon | 240.0 |
""")

# Copies sold, in millions, of games for the Wii and DS, which Nintendo no longer makes.
# Nintendo's own sales figures, as Wikipedia's lists of best-selling Wii and DS games give them.
NINTENDO = rows("""
Wii Sports | 82.90 | Wii, 2006. Came with the console in most countries
Mario Kart Wii | 37.38 | Wii, 2008
Wii Sports Resort | 33.14 | Wii, 2009
New Super Mario Bros. Wii | 30.32 | Wii, 2009
Wii Play | 28.02 | Wii, 2006. Sold with a Wii Remote
Wii Fit | 22.67 | Wii, 2007
Wii Fit Plus | 21.13 | Wii, 2009
Super Smash Bros. Brawl | 13.32 | Wii, 2008
Super Mario Galaxy | 12.80 | Wii, 2007
Wii Party | 9.35 | Wii, 2010
Mario Party 8 | 8.85 | Wii, 2007
The Legend of Zelda: Twilight Princess | 7.50 | Wii, 2006
Super Mario Galaxy 2 | 7.41 | Wii, 2010
Donkey Kong Country Returns | 6.53 | Wii, 2010
Link's Crossbow Training | 5.79 | Wii, 2007. Sold with the Wii Zapper
Animal Crossing: City Folk | 4.32 | Wii, 2008
Super Paper Mario | 4.23 | Wii, 2007
The Legend of Zelda: Skyward Sword | 3.67 | Wii, 2011
Mario Party 9 | 3.11 | Wii, 2012
Kirby's Epic Yarn | 1.85 | Wii, 2010
New Super Mario Bros. | 30.80 | DS, 2006
Nintendogs | 23.96 | DS, 2005. All versions together
Mario Kart DS | 23.60 | DS, 2005
Brain Age | 19.01 | DS, 2005
Pokémon Diamond and Pearl | 17.67 | DS, 2006
Pokémon Black and White | 15.64 | DS, 2010
Brain Age 2 | 14.88 | DS, 2005
Pokémon HeartGold and SoulSilver | 12.72 | DS, 2009
Animal Crossing: Wild World | 11.75 | DS, 2005
Super Mario 64 DS | 11.06 | DS, 2004
Mario Party DS | 9.31 | DS, 2007
Pokémon Black 2 and White 2 | 8.52 | DS, 2012
Pokémon Platinum | 7.60 | DS, 2008
Big Brain Academy | 6.15 | DS, 2005
The Legend of Zelda: Phantom Hourglass | 4.76 | DS, 2007
Mario & Luigi: Bowser's Inside Story | 4.56 | DS, 2009
Yoshi's Island DS | 3.36 | DS, 2006
Kirby Super Star Ultra | 2.99 | DS, 2008
Tetris DS | 2.74 | DS, 2006
WarioWare: Touched! | 2.47 | DS, 2004
""")


# Pop culture opened as its own shelf on day 4 (9 December 2026), so these decks start there.
POP_OPENS = 4


def decks():
    return [
        dict(id="fwords", name="F-words in films", shelf="pop", title="Hear the F-word {T} times in famous films", sfx="times", dp=0, exact=True, **{"from": POP_OPENS},
             source="Uses of the word and its forms, as Wikipedia's list of films that use it most counts them",
             url="https://en.wikipedia.org/wiki/List_of_films_that_most_frequently_use_the_word_fuck", items=FWORDS),
        dict(id="numberones", name="Weeks at No. 1", shelf="pop", title="Top the US charts for {T} weeks", sfx="weeks", dp=0, exact=True, **{"from": POP_OPENS},
             source="Weeks at number one on the Billboard Hot 100, runs that have ended (Wikipedia)",
             url="https://en.wikipedia.org/wiki/List_of_Billboard_Hot_100_chart_achievements_and_milestones", items=NUMBER_ONES),
        dict(id="pokemon", name="Pokémon weights", shelf="pop", title="Weigh {T} kg of Pokémon", sfx="kg", dp=1, **{"from": POP_OPENS},
             source="Weights in the official Pokédex (pokemondb, checked against pokemon.com)",
             url="https://www.pokemon.com/us/pokedex", items=POKEMON),
        dict(id="nintendo", name="Wii and DS hits", shelf="pop", title="Sell {T} million Wii and DS games", sfx="million", dp=2, **{"from": POP_OPENS},
             source="Copies sold, from Nintendo's own figures (Wikipedia's lists of best-selling Wii and DS games)",
             url="https://en.wikipedia.org/wiki/List_of_best-selling_Wii_video_games", items=NINTENDO),
    ]
