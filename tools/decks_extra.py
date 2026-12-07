"""More decks: history (journeys, painting sizes, ships, great builds), sport (cricket, golf,
a merged trophy cabinet) pop culture (TV, songs, Monopoly, game pieces) and the wider world (nature's numbers).

Same rules as decks_more.py: only figures that can't quietly change. Dates are turned into
day counts here with Python, so nothing is worked out by hand.
"""
import datetime as dt

from decks_more import rows, TUNNELS, UCL, SUPER_BOWLS


def days(a, b):
    return (dt.date(*b) - dt.date(*a)).days


def dur(d=0, h=0, m=0, s=0):
    return round(d + h / 24 + m / 1440 + s / 86400, 3)


# ---------------------------------------------------------------------------- history
JOURNEYS = [
    ["Magellan and Elcano's voyage", days((1519, 9, 20), (1522, 9, 6)), "The first trip round the world, 1519 to 1522. Only 18 of about 270 men made it back"],
    ["Darwin's voyage on the Beagle", days((1831, 12, 27), (1836, 10, 2)), "1831 to 1836"],
    ["Lewis and Clark's expedition", days((1804, 5, 14), (1806, 9, 23)), "Across America and back, 1804 to 1806"],
    ["New Horizons, Earth to Pluto", days((2006, 1, 19), (2015, 7, 14)), "The first close look at Pluto, 2015"],
    ["Rosetta, Earth to its comet", days((2004, 3, 2), (2014, 8, 6)), "Then it landed a probe on it"],
    ["Cassini, Earth to Saturn", days((1997, 10, 15), (2004, 7, 1)), ""],
    ["Juno, Earth to Jupiter", days((2011, 8, 5), (2016, 7, 4)), "Arrived on the Fourth of July, 2016"],
    ["Hayabusa2, Earth to asteroid Ryugu", days((2014, 12, 3), (2018, 6, 27)), "Then brought a piece of it home"],
    ["Voyager 1, Earth to Jupiter", days((1977, 9, 5), (1979, 3, 5)), ""],
    ["Solar Impulse 2 round the world", days((2015, 3, 9), (2016, 7, 26)), "Flown on sunlight alone, 2015 to 2016"],
    ["Curiosity rover, Earth to Mars", days((2011, 11, 26), (2012, 8, 6)), ""],
    ["Perseverance rover, Earth to Mars", days((2020, 7, 30), (2021, 2, 18)), ""],
    ["First flight round the world", days((1924, 4, 6), (1924, 9, 28)), "Two of four US Army planes made it, 1924"],
    ["Kon-Tiki raft, Peru to Polynesia", 101, "A balsa-wood raft, 1947"],
    ["Nellie Bly's race round the world", dur(72, 6, 11), "Beat Phileas Fogg's fictional 80 days, 1889 to 1890"],
    ["Ellen MacArthur's solo voyage", dur(71, 14, 18, 33), "A round-the-world record when she set it, 2005"],
    ["Columbus, Spain to the Bahamas", days((1492, 8, 3), (1492, 10, 12)), "1492"],
    ["The Mayflower to Cape Cod", days((1620, 9, 6), (1620, 11, 11)), "Plymouth to anchoring off Cape Cod, 1620"],
    ["Amundsen's trek to the South Pole", days((1911, 10, 19), (1911, 12, 14)), "Five weeks ahead of Scott, 1911"],
    ["Graf Zeppelin round the world", dur(21, 5, 31), "An airship, 1929"],
    # FAI's ratified duration, 477 h 47 min (some pages quote 19 d 21 h 55 min).
    ["Breitling Orbiter 3", dur(19, 21, 47), "The first balloon flight round the world, 1999"],
    ["Shackleton's lifeboat voyage", days((1916, 4, 24), (1916, 5, 10)), "Across the Southern Ocean in a 7-metre boat, 1916"],
    ["Steve Fossett's solo balloon flight", dur(13, 8, 33), "The first solo flight round the world in a balloon, 2002"],
    ["Apollo 17", dur(12, 13, 51, 59), "The last Moon landing, 1972"],
    ["Pony Express, Missouri to California", 10, "Riders swapped horses every 10 to 15 miles"],
    ["Voyager aircraft round the world", dur(9, 0, 3, 44), "Nonstop and without refuelling, 1986"],
    ["Apollo 11", dur(8, 3, 18, 35), "The first Moon landing, 1969"],
    ["Apollo 8", dur(6, 3, 0, 42), "The first crew to orbit the Moon, 1968"],
    ["Apollo 13", dur(5, 22, 54, 41), "Came home safely after an explosion, 1970"],
    # Noon at Southampton (GMT) to 05:18 GMT, which was 02:20 ship's time.
    ["Titanic's only voyage", dur(4, 17, 18), "From leaving Southampton at noon until she sank, 1912"],
    ["Lindbergh, New York to Paris", dur(0, 33, 30), "The first solo nonstop Atlantic flight, 1927"],
    ["Amelia Earhart's Atlantic flight", dur(0, 14, 56), "The first woman to fly it solo, 1932"],
    ["Concorde, New York to London", dur(0, 2, 52, 59), "Its fastest crossing, 1996"],
    ["Voyager 2, Earth to Neptune", days((1977, 8, 20), (1989, 8, 25)), "The first spacecraft to visit Neptune"],
    ["Galileo, Earth to Jupiter", days((1989, 10, 18), (1995, 12, 7)), ""],
    ["Joshua Slocum's solo voyage", days((1895, 4, 24), (1898, 6, 27)), "The first person to sail round the world alone, 1895 to 1898"],
    ["Drake's voyage round the world", days((1577, 12, 13), (1580, 9, 26)), "1577 to 1580"],
    ["Polyakov's stay on the Mir station", dur(437, 17, 58), "A record single trip in space, 1994 to 1995"],
    ["Scott Kelly's year in space", dur(340, 8, 43), "2015 to 2016"],
    ["Viking 1, Earth to Mars", days((1975, 8, 20), (1976, 7, 20)), "The first successful Mars landing, 1976"],
    ["Vasco da Gama, Lisbon to India", days((1497, 7, 8), (1498, 5, 20)), "1497 to 1498"],
    ["Knox-Johnston's nonstop solo voyage", days((1968, 6, 14), (1969, 4, 22)), "The first nonstop solo trip round the world, 1968 to 1969"],
    ["Francis Chichester's solo voyage", days((1966, 8, 27), (1967, 5, 28)), "Round the world with one stop, in Sydney, 1966 to 1967"],
    ["The First Fleet to Sydney Cove", days((1787, 5, 13), (1788, 1, 26)), "England to Australia, 1787 to 1788"],
    ["Scott's trek to the South Pole", days((1911, 11, 1), (1912, 1, 17)), "1911 to 1912"],
    ["Bligh's open-boat voyage", days((1789, 4, 28), (1789, 6, 14)), "6,700 km in a 7-metre boat after the mutiny on the Bounty, 1789"],
    ["Gandhi's Salt March", days((1930, 3, 12), (1930, 4, 5)), "1930"],
    ["Gemini 7", dur(13, 18, 35, 1), "1965"],
    ["Apollo 15", dur(12, 7, 11, 53), "The first to drive a rover on the Moon, 1971"],
    ["Apollo 12", dur(10, 4, 36, 24), "1969"],
    ["Kingsford Smith across the Pacific", days((1928, 5, 31), (1928, 6, 9)), "California to Australia with two stops, 1928"],
    ["SS United States across the Atlantic", dur(3, 10, 40), "Won the Blue Riband on her maiden voyage, 1952"],
    ["Vostok 6", dur(2, 22, 50), "Valentina Tereshkova, the first woman in space, 1963"],
    ["Friendship 7", dur(0, 4, 55, 23), "John Glenn, the first American to orbit the Earth, 1962"],
    ["Vostok 1", dur(0, 1, 48), "Yuri Gagarin, the first person in space, 1961"],
]


def canvas(h_cm, w_cm):
    return round(h_cm * w_cm / 10000, 3)


CANVASES = [
    ["The Last Judgment, Michelangelo", canvas(1370, 1200), "A fresco filling the Sistine Chapel's altar wall"],
    ["The Wedding at Cana, Veronese", canvas(677, 994), "The Louvre's biggest painting, opposite the Mona Lisa"],
    ["The Coronation of Napoleon, David", canvas(621, 979), ""],
    ["The Last Supper, Leonardo", canvas(460, 880), "Painted on a monastery wall in Milan"],
    ["The School of Athens, Raphael", canvas(500, 770), "A fresco in the Vatican"],
    ["The Raft of the Medusa, Géricault", canvas(491, 716), ""],
    ["Guernica, Picasso", canvas(349.3, 776.6), ""],
    ["Washington Crossing the Delaware, Leutze", canvas(378.5, 647.7), ""],
    ["The Night Watch, Rembrandt", canvas(363, 437), "Trimmed on all sides in 1715 to fit a wall"],
    ["The Creation of Adam, Michelangelo", canvas(280, 570), "Part of the Sistine Chapel ceiling"],
    ["Las Meninas, Velázquez", canvas(318, 276), ""],
    ["Liberty Leading the People, Delacroix", canvas(260, 325), ""],
    ["The Garden of Earthly Delights, Bosch", canvas(205.5, 384.9), ""],
    ["A Sunday on La Grande Jatte, Seurat", canvas(207.6, 308), "Made of millions of dots"],
    ["Napoleon Crossing the Alps, David", canvas(261, 221), ""],
    ["Les Demoiselles d'Avignon, Picasso", canvas(243.9, 233.7), ""],
    ["The Birth of Venus, Botticelli", canvas(172.5, 278.9), ""],
    ["The Kiss, Klimt", canvas(180, 180), "Perfectly square"],
    ["The Hay Wain, Constable", canvas(130.2, 185.4), ""],
    ["Whistler's Mother, Whistler", canvas(144.3, 162.4), ""],
    ["Nighthawks, Hopper", canvas(84.1, 152.4), ""],
    ["The Fighting Temeraire, Turner", canvas(90.7, 121.6), ""],
    ["The Son of Man, Magritte", canvas(116, 89), "The man with the apple for a face"],
    ["The Starry Night, Van Gogh", canvas(73.7, 92.1), ""],
    ["Sunflowers, Van Gogh", canvas(92.1, 73), "The version in London"],
    ["The Scream, Munch", canvas(91, 73.5), "The 1893 version"],
    ["American Gothic, Grant Wood", canvas(78, 65.3), ""],
    ["The Arnolfini Portrait, van Eyck", canvas(82.2, 60), ""],
    ["The Dance, Matisse", canvas(260, 391), ""],
    ["The Third of May 1808, Goya", canvas(268, 347), ""],
    ["Marilyn Diptych, Warhol", canvas(205.4, 289.6), "Fifty Marilyns, half in colour"],
    ["Luncheon on the Grass, Manet", canvas(208, 264.5), "Rejected by the Paris Salon"],
    ["The Ambassadors, Holbein", canvas(207, 209.5), "Hides a skull you can only see from the side"],
    ["Olympia, Manet", canvas(130.5, 190), ""],
    ["Bal du moulin de la Galette, Renoir", canvas(131, 175), ""],
    ["The Hunters in the Snow, Bruegel", canvas(117, 162), ""],
    ["Christina's World, Wyeth", canvas(81.9, 121.3), ""],
    ["Ophelia, Millais", canvas(76.2, 111.8), ""],
    ["Wanderer above the Sea of Fog, Friedrich", canvas(94.8, 74.8), ""],
    ["The Night Café, Van Gogh", canvas(72.4, 92.1), ""],
    ["Café Terrace at Night, Van Gogh", canvas(80.7, 65.3), ""],
    ["The Swing, Fragonard", canvas(81, 64.2), ""],
    ["Mona Lisa, Leonardo", canvas(77, 53), "Smaller than most people expect"],
    ["Impression, Sunrise, Monet", canvas(48, 63), "Gave Impressionism its name"],
    ["Girl with a Pearl Earring, Vermeer", canvas(44.5, 39), ""],
    ["The Great Wave off Kanagawa, Hokusai", canvas(25.7, 37.9), "A woodblock print"],
    ["The Persistence of Memory, Dalí", canvas(24, 33), "The melting clocks, about the size of a sheet of paper"],
]

SHIPS = rows("""
Prelude FLNG | 488 | The largest floating structure ever built
Seawise Giant | 458.45 | The longest ship ever built
Ever Given | 399.94 | Blocked the Suez Canal in 2021
Emma Maersk | 397.7 |
Icon of the Seas | 364.75 | The largest cruise ship when launched in 2024
Queen Mary 2 | 345 |
USS Enterprise (CVN-65) | 342 | The first nuclear-powered aircraft carrier
USS Gerald R. Ford | 337 |
USS Nimitz | 332.8 |
SS Normandie | 313.6 |
RMS Queen Mary | 310.7 |
SS United States | 301.75 | Still holds the Blue Riband, from 1952
Queen Elizabeth 2 | 293.5 |
USS Missouri | 270.4 | Japan surrendered on its deck in 1945
Titanic | 269.1 |
RMS Olympic | 269.1 | Titanic's older sister
Yamato | 263 | The heaviest battleship ever built
Bismarck | 251 |
Hindenburg | 245 | An airship, longer than most ships
RMS Lusitania | 239.9 |
HMS Dreadnought | 160.6 | Gave a whole class of battleship its name
Royal Yacht Britannia | 125.65 |
SS Great Britain | 98 | The first iron ocean liner with a propeller
Cutty Sark | 85.4 | One of the last tea clippers
HMS Victory | 69.34 | Nelson's flagship at Trafalgar
Vasa | 69 | Sank on its maiden voyage in 1628, 1,300 m out
USS Constitution | 93 | The oldest commissioned warship still afloat
Endurance | 43.9 | Shackleton's ship, found in 2022
Khufu ship | 43.6 | Buried beside the Great Pyramid
HMS Beagle | 27.5 | Darwin's ship
Oseberg ship | 21.5 | A Viking burial ship
""")

BUILDS = rows("""
Great Wall of China | 21196 | All of its walls together
Trans-Siberian Railway | 9289 | Moscow to Vladivostok
Route 66 | 3940 | Chicago to Santa Monica, retired in 1985
Grand Canal of China | 1776 | The longest canal in the world
Erie Canal | 584 | As first built, in 1825
Canal du Midi | 240 |
Suez Canal | 193.3 |
Danyang–Kunshan Grand Bridge | 164.8 | The longest bridge in the world
Berlin Wall | 155 | Stood from 1961 to 1989
Hadrian's Wall | 117.5 | Begun in AD 122
Kiel Canal | 98.3 |
Caledonian Canal | 97 |
Panama Canal | 82 |
Antonine Wall | 63 | Rome's northernmost frontier
Manchester Ship Canal | 58 |
Hong Kong–Zhuhai–Macau Bridge | 55 |
Lake Pontchartrain Causeway | 38.4 |
Penang Second Bridge | 24 |
Penang Bridge | 13.5 |
Øresund Bridge | 7.845 |
Corinth Canal | 6.4 |
Brooklyn Bridge | 1.825 |
Millau Viaduct | 2.46 | The tallest bridge in the world
Golden Gate Bridge | 2.737 |
Three Gorges Dam | 2.335 |
Sydney Harbour Bridge | 1.149 |
Hoover Dam | 0.379 |
Tower Bridge | 0.244 |
""") + [t for t in TUNNELS]

def age(b, d):
    return d[0] - b[0] - ((d[1], d[2]) < (b[1], b[2]))


LIVES = [
    ["Jeanne Calment", age((1875, 2, 21), (1997, 8, 4)), "The oldest person ever verified"],
    ["The Queen Mother", age((1900, 8, 4), (2002, 3, 30)), ""],
    ["Queen Elizabeth II", age((1926, 4, 21), (2022, 9, 8)), "Reigned for 70 years"],
    ["Nelson Mandela", age((1918, 7, 18), (2013, 12, 5)), "Spent 27 years in prison"],
    ["Lee Kuan Yew", age((1923, 9, 16), (2015, 3, 23)), "Singapore's first prime minister"],
    ["Pablo Picasso", age((1881, 10, 25), (1973, 4, 8)), ""],
    ["Winston Churchill", age((1874, 11, 30), (1965, 1, 24)), "Also won the Nobel Prize in Literature"],
    ["Florence Nightingale", age((1820, 5, 12), (1910, 8, 13)), ""],
    ["Michelangelo", age((1475, 3, 6), (1564, 2, 18)), ""],
    ["Charlie Chaplin", age((1889, 4, 16), (1977, 12, 25)), ""],
    ["Tunku Abdul Rahman", age((1903, 2, 8), (1990, 12, 6)), "Malaysia's first prime minister"],
    ["Mother Teresa", age((1910, 8, 26), (1997, 9, 5)), ""],
    ["Nikola Tesla", age((1856, 7, 10), (1943, 1, 7)), ""],
    ["Agatha Christie", age((1890, 9, 15), (1976, 1, 12)), ""],
    ["Isaac Newton", 84, ""],
    ["Benjamin Franklin", age((1706, 1, 17), (1790, 4, 17)), ""],
    ["Thomas Edison", age((1847, 2, 11), (1931, 10, 18)), ""],
    ["Pelé", age((1940, 10, 23), (2022, 12, 29)), "Won three World Cups"],
    ["Neil Armstrong", age((1930, 8, 5), (2012, 8, 25)), "The first person to walk on the Moon"],
    ["Queen Victoria", age((1819, 5, 24), (1901, 1, 22)), ""],
    ["Rabindranath Tagore", age((1861, 5, 7), (1941, 8, 7)), "Asia's first Nobel laureate"],
    ["Mahatma Gandhi", age((1869, 10, 2), (1948, 1, 30)), ""],
    ["Galileo Galilei", age((1564, 2, 15), (1642, 1, 8)), ""],
    ["Albert Einstein", age((1879, 3, 14), (1955, 4, 18)), ""],
    ["Stephen Hawking", age((1942, 1, 8), (2018, 3, 14)), "Born 300 years to the day after Galileo died"],
    ["Augustus", 75, "The first Roman emperor"],
    ["Alexander Graham Bell", age((1847, 3, 3), (1922, 8, 2)), ""],
    ["Muhammad Ali", age((1942, 1, 17), (2016, 6, 3)), ""],
    ["Charles Darwin", age((1809, 2, 12), (1882, 4, 19)), "Born on the same day as Abraham Lincoln"],
    ["Louis Pasteur", age((1822, 12, 27), (1895, 9, 28)), ""],
    ["Queen Elizabeth I", age((1533, 9, 7), (1603, 3, 24)), ""],
    ["George Washington", age((1732, 2, 22), (1799, 12, 14)), ""],
    ["Leonardo da Vinci", age((1452, 4, 15), (1519, 5, 2)), ""],
    ["Marie Curie", age((1867, 11, 7), (1934, 7, 4)), "The first person to win two Nobel Prizes"],
    ["Audrey Hepburn", age((1929, 5, 4), (1993, 1, 20)), ""],
    ["Johann Sebastian Bach", age((1685, 3, 31), (1750, 7, 28)), ""],
    ["Walt Disney", age((1901, 12, 5), (1966, 12, 15)), ""],
    ["Gregor Mendel", age((1822, 7, 20), (1884, 1, 6)), "The father of genetics"],
    ["Sun Yat-sen", age((1866, 11, 12), (1925, 3, 12)), ""],
    ["Charles Dickens", age((1812, 2, 7), (1870, 6, 9)), ""],
    ["Abraham Lincoln", age((1809, 2, 12), (1865, 4, 15)), "Born on the same day as Charles Darwin"],
    ["Ludwig van Beethoven", age((1770, 12, 17), (1827, 3, 26)), "Kept composing after he went deaf"],
    ["Steve Jobs", age((1955, 2, 24), (2011, 10, 5)), ""],
    ["Henry VIII", age((1491, 6, 28), (1547, 1, 28)), "Six wives"],
    ["Julius Caesar", 55, ""],
    ["William Shakespeare", 52, ""],
    ["Napoleon Bonaparte", age((1769, 8, 15), (1821, 5, 5)), ""],
    ["Simón Bolívar", age((1783, 7, 24), (1830, 12, 17)), ""],
    ["Frida Kahlo", age((1907, 7, 6), (1954, 7, 13)), ""],
    ["John F. Kennedy", age((1917, 5, 29), (1963, 11, 22)), ""],
    ["Freddie Mercury", age((1946, 9, 5), (1991, 11, 24)), ""],
    ["P. Ramlee", age((1929, 3, 22), (1973, 5, 29)), ""],
    ["Jane Austen", age((1775, 12, 16), (1817, 7, 18)), ""],
    ["Cleopatra", 39, "The last ruler of Ptolemaic Egypt"],
    ["Martin Luther King Jr.", age((1929, 1, 15), (1968, 4, 4)), ""],
    ["Ada Lovelace", age((1815, 12, 10), (1852, 11, 27)), "Often called the first computer programmer"],
    ["Bob Marley", age((1945, 2, 6), (1981, 5, 11)), ""],
    ["Wolfgang Amadeus Mozart", age((1756, 1, 27), (1791, 12, 5)), "Wrote more than 600 works"],
    ["Yuri Gagarin", age((1934, 3, 9), (1968, 3, 27)), "The first person in space"],
    ["Alexander the Great", 32, ""],
    ["Bruce Lee", age((1940, 11, 27), (1973, 7, 20)), ""],
    ["Joan of Arc", 19, "Led the French army at 17"],
]

SPEEDS = rows("""
Apollo 10 crew, 1969 | 39897 | On the way home from the Moon
X-15 rocket plane, 1967 | 7274 | Mach 6.7, flown by William Knight
SR-71 Blackbird, 1976 | 3529.6 | An absolute speed record, about Mach 3.3
Concorde | 2179 | Twice the speed of sound
Felix Baumgartner's skydive, 2012 | 1357.6 | Broke the sound barrier with no vehicle at all
Thrust SSC, 1997 | 1228 | The first car to break the sound barrier
L0 maglev train, 2015 | 603 |
Top Oil-Ack Attack motorcycle, 2010 | 605.7 | A motorcycle land speed record, at Bonneville
TGV, 2007 | 574.8 | A world record for a train on wheels
Satwiksairaj Rankireddy's smash, 2023 | 565 | A badminton world record, set in a test hall in Japan
Spirit of Australia, 1978 | 511.1 | A water speed record, in a boat built in a backyard
Bugatti Chiron Super Sport 300+, 2019 | 490.5 |
Blue Bird, 1935 | 485 | The first car past 300 mph
Eurocopter X3, 2013 | 472 | An unofficial helicopter speed record
Shanghai maglev, 2004 | 431 | Its top speed in passenger service
Rimac Nevera electric car, 2022 | 412 |
Peregrine falcon, diving | 389 | The fastest animal
Eurostar test run, 2003 | 334.7 | On Britain's first high-speed line, before it opened
Denise Mueller-Korenek's bicycle, 2018 | 296 | Paced behind a dragster
Sam Groth's tennis serve, 2012 | 263 |
Ivan Origone on skis, 2016 | 255 | A speed skiing world record when he set it
Formula Rossa roller coaster | 240 |
Shinkansen 0 Series, 1964 | 210 | The first bullet train
Kingda Ka roller coaster | 206 |
Mallard, 1938 | 203 | The steam locomotive record
Denis Kulyash's slapshot, 2011 | 177.5 | Ice hockey
Aroldis Chapman's fastball, 2010 | 170.3 |
Shoaib Akhtar's delivery, 2003 | 161.3 | The first ball officially measured over 100 mph
Flying Scotsman, 1934 | 160.9 | The first steam train officially timed at 100 mph
Todd Reichert's pedal-powered bike, 2016 | 144.2 | In a streamlined recumbent bike
Hindenburg airship | 135 |
Vestas Sailrocket 2, 2012 | 121.2 | A sailing speed record over 500 metres
Shanghai Tower lift | 74 | The world's fastest lift in 2016
Stephenson's Rocket, 1829 | 48 | At the Rainhill trials
Usain Bolt, 60 to 80 m, 2009 | 44.7 | His average over those 20 metres of the 100 m world record
Benz Patent-Motorwagen, 1886 | 16 | The first car
""")

# ---------------------------------------------------------------------------- sport
CRICKET = rows("""
Sachin Tendulkar | 15921 | The Test record
Ricky Ponting | 13378 |
Jacques Kallis | 13289 |
Rahul Dravid | 13288 |
Alastair Cook | 12472 |
Kumar Sangakkara | 12400 |
Brian Lara | 11953 | Once scored 400 not out in an innings
Shivnarine Chanderpaul | 11867 |
Mahela Jayawardene | 11814 |
Allan Border | 11174 |
Steve Waugh | 10927 |
Sunil Gavaskar | 10122 | The first to reach 10,000
Younis Khan | 10099 |
Hashim Amla | 9282 |
Graeme Smith | 9265 |
Virat Kohli | 9230 |
Graham Gooch | 8900 |
Javed Miandad | 8832 |
Inzamam-ul-Haq | 8830 |
David Warner | 8786 |
VVS Laxman | 8781 |
AB de Villiers | 8765 |
Michael Clarke | 8643 |
Matthew Hayden | 8625 |
Virender Sehwag | 8586 |
Viv Richards | 8540 |
Alec Stewart | 8463 |
David Gower | 8231 |
Kevin Pietersen | 8181 |
Geoffrey Boycott | 8114 |
Garfield Sobers | 8032 |
Mark Waugh | 8029 |
Ian Bell | 7727 |
Justin Langer | 7696 |
Ross Taylor | 7683 |
Gordon Greenidge | 7558 |
Clive Lloyd | 7515 |
Desmond Haynes | 7487 |
Ganguly | 7212 |
Cheteshwar Pujara | 7195 |
Andrew Strauss | 7037 |
Don Bradman | 6996 | Averaged 99.94
Brendon McCullum | 6453 |
Michael Vaughan | 5719 |
Adam Gilchrist | 5570 |
Kapil Dev | 5248 |
Misbah-ul-Haq | 5222 |
Ian Botham | 5200 |
Zaheer Abbas | 5062 |
MS Dhoni | 4876 |
Rohit Sharma | 4301 |
Faf du Plessis | 4163 |
Hanif Mohammad | 3915 |
Andrew Flintoff | 3845 |
Imran Khan | 3807 |
Stuart Broad | 3662 |
Shane Warne | 3154 | The most Test runs without ever scoring a hundred
Richard Hadlee | 3124 |
Wasim Akram | 2898 |
Anil Kumble | 2506 |
Curtly Ambrose | 1439 |
James Anderson | 1353 | A bowler: 704 wickets
Muttiah Muralitharan | 1261 | A bowler: 800 wickets
Dale Steyn | 1251 |
Waqar Younis | 1010 |
Courtney Walsh | 936 |
Glenn McGrath | 641 |
""")
CRICKET = [[("Sourav Ganguly" if r[0] == "Ganguly" else r[0]), r[1], r[2]] for r in CRICKET]

GOLF = rows("""
Jack Nicklaus | 18 | The men's record
Patty Berg | 15 | The women's record
Mickey Wright | 13 |
Walter Hagen | 11 |
Louise Suggs | 11 |
Annika Sörenstam | 10 |
Babe Zaharias | 10 | Also won two Olympic golds in athletics
Ben Hogan | 9 |
Gary Player | 9 |
Tom Watson | 8 |
Betsy Rawls | 8 |
Harry Vardon | 7 |
Bobby Jones | 7 | Never turned professional
Gene Sarazen | 7 |
Sam Snead | 7 |
Arnold Palmer | 7 |
Juli Inkster | 7 |
Karrie Webb | 7 |
Inbee Park | 7 |
Lee Trevino | 6 |
Nick Faldo | 6 |
Pat Bradley | 6 |
Betsy King | 6 |
Patty Sheehan | 6 |
Kathy Whitworth | 6 |
James Braid | 5 |
J. H. Taylor | 5 |
Byron Nelson | 5 |
Peter Thomson | 5 |
Seve Ballesteros | 5 |
Amy Alcott | 5 |
Se Ri Pak | 5 |
Old Tom Morris | 4 |
Young Tom Morris | 4 | Won four Opens before he was 22
Bobby Locke | 4 |
Raymond Floyd | 4 |
Ernie Els | 4 |
Meg Mallon | 4 |
Hollis Stacy | 4 |
Sandra Haynie | 4 |
Henry Cotton | 3 |
Billy Casper | 3 |
Hale Irwin | 3 |
Nick Price | 3 |
Payne Stewart | 3 |
Vijay Singh | 3 |
Pádraig Harrington | 3 |
Nancy Lopez | 3 |
Jan Stephenson | 3 |
Tony Jacklin | 2 |
Johnny Miller | 2 |
Sandy Lyle | 2 |
Curtis Strange | 2 |
Bernhard Langer | 2 |
Greg Norman | 2 |
Ben Crenshaw | 2 |
John Daly | 2 |
José María Olazábal | 2 |
Retief Goosen | 2 |
Ángel Cabrera | 2 |
Ian Woosnam | 1 |
Fred Couples | 1 |
David Duval | 1 |
Darren Clarke | 1 |
Y. E. Yang | 1 | Beat Tiger Woods for the 2009 PGA
""")

TROPHIES = [[n, v, f or "European Cups"] for n, v, f in UCL] + [[n, v, f or "Super Bowls"] for n, v, f in SUPER_BOWLS]

# ---------------------------------------------------------------------------- pop culture and the wider world
TV = rows("""
Naruto Shippuden | 500 |
Dragon Ball Z | 291 |
The Big Bang Theory | 279 |
Frasier | 264 | The original run
Two and a Half Men | 262 |
M*A*S*H | 256 | Its finale was watched by over 100 million Americans
Modern Family | 250 |
Friends | 236 |
Naruto | 220 |
The X-Files | 218 |
Everybody Loves Raymond | 210 |
How I Met Your Mother | 208 |
The Office (US) | 201 |
Seinfeld | 180 |
Gilmore Girls | 153 |
Brooklyn Nine-Nine | 153 |
The Fresh Prince of Bel-Air | 148 |
Buffy the Vampire Slayer | 144 |
Suits | 134 |
Lost | 121 |
Dexter | 96 | The original series
Sex and the City | 94 |
Mad Men | 92 |
Prison Break | 90 |
The Sopranos | 86 |
Game of Thrones | 73 |
Only Fools and Horses | 64 |
Better Call Saul | 63 |
Breaking Bad | 62 |
Avatar: The Last Airbender | 61 |
The Wire | 60 |
The Crown | 60 |
Downton Abbey | 52 |
Ozark | 44 |
Stranger Things | 42 |
Succession | 39 |
Death Note | 37 |
Peaky Blinders | 36 |
Dark | 26 |
Blackadder | 24 | The four series, not counting the specials
Squid Game | 22 |
Sherlock | 13 |
Fawlty Towers | 12 | Only 12, and still a classic
Fleabag | 12 |
Band of Brothers | 10 |
Chernobyl | 5 |
""")


def mmss(m, s):
    return round(m + s / 60, 4)


# Each length is the one in the song's own Wikipedia infobox (album version where it lists
# more than one). Other releases and remasters often run a second or two longer or shorter.
SONGS = [
    ["Echoes, Pink Floyd", mmss(23, 29), "Takes up a whole side of the album"],
    ["In-A-Gadda-Da-Vida, Iron Butterfly", mmss(17, 5), ""],
    ["All Too Well (10 Minute Version), Taylor Swift", mmss(10, 13), "Became the longest song to top the US chart, 2021"],
    ["November Rain, Guns N' Roses", mmss(8, 57), ""],
    ["Purple Rain, Prince", mmss(8, 41), "The album version"],
    ["Stairway to Heaven, Led Zeppelin", mmss(8, 2), "The most requested song on American rock radio in the 1970s"],
    ["Hey Jude, The Beatles", mmss(7, 12), ""],
    ["Hotel California, Eagles", mmss(6, 30), ""],
    ["Like a Rolling Stone, Bob Dylan", mmss(6, 13), ""],
    ["Thriller, Michael Jackson", mmss(5, 57), ""],
    ["Sweet Child o' Mine, Guns N' Roses", mmss(5, 55), ""],
    ["Bohemian Rhapsody, Queen", mmss(5, 55), "Five parts: intro, ballad, opera, hard rock and a quiet ending"],
    ["Lose Yourself, Eminem", mmss(5, 20), ""],
    ["Smells Like Teen Spirit, Nirvana", mmss(5, 1), ""],
    ["Billie Jean, Michael Jackson", mmss(4, 57), ""],
    ["Africa, Toto", mmss(4, 55), ""],
    ["Thunderstruck, AC/DC", mmss(4, 52), ""],
    ["4′33″, John Cage", mmss(4, 33), "The performers play nothing at all"],
    ["Uptown Funk, Mark Ronson and Bruno Mars", mmss(4, 30), ""],
    ["Wonderwall, Oasis", mmss(4, 19), ""],
    ["Let It Be, The Beatles", mmss(4, 3), "The album version"],
    ["Shape of You, Ed Sheeran", mmss(3, 54), ""],
    ["Rolling in the Deep, Adele", mmss(3, 48), ""],
    ["Never Gonna Give You Up, Rick Astley", mmss(3, 35), ""],
    ["Blinding Lights, The Weeknd", mmss(3, 22), ""],
    ["Bad Guy, Billie Eilish", mmss(3, 14), ""],
    ["Imagine, John Lennon", mmss(3, 3), ""],
    ["Yesterday, The Beatles", mmss(2, 3), ""],
    ["Old Town Road, Lil Nas X", mmss(1, 53), "The original, before the remix"],
]

MONOPOLY = rows("""
Mayfair | 400 | The most expensive square
Park Lane | 350 |
Bond Street | 320 |
Regent Street | 300 |
Oxford Street | 300 |
Piccadilly | 280 |
Leicester Square | 260 |
Coventry Street | 260 |
Trafalgar Square | 240 |
Strand | 220 |
Fleet Street | 220 |
Vine Street | 200 |
King's Cross Station | 200 |
Marylebone Station | 200 |
Fenchurch St Station | 200 |
Liverpool Street Station | 200 |
Bow Street | 180 |
Marlborough Street | 180 |
Northumberland Avenue | 160 |
Electric Company | 150 |
Water Works | 150 |
Pall Mall | 140 |
Whitehall | 140 |
Pentonville Road | 120 |
The Angel Islington | 100 | The only square that isn't a street, station or utility
Euston Road | 100 |
Old Kent Road | 60 | The cheapest
Whitechapel Road | 60 |
""")

GAMES = rows("""
Go: points on the board | 361 | A 19 by 19 grid
Pac-Man: dots in the maze | 240 | Plus four power pellets
Mahjong: tiles in a full set | 144 | With flowers and seasons
Scrabble: tiles | 100 |
Battleship: squares on your grid | 100 |
Snakes and Ladders: squares | 100 |
Minesweeper Expert: mines | 99 | On a 30 by 16 board
UK Bingo: balls | 90 |
Sudoku: cells | 81 |
Tarot deck: cards | 78 |
Chess: squares | 64 |
Space Invaders: aliens | 55 | Five rows of 11
Jenga: blocks | 54 |
Rubik's Cube: stickers | 54 |
Deck of cards | 52 |
Connect Four: discs | 42 |
Risk: territories | 42 |
Monopoly: board spaces | 40 |
Chess: pieces | 32 |
Monopoly: houses | 32 |
Backgammon: checkers | 30 |
Dominoes: double-six set | 28 |
Draughts: pieces | 24 |
Twister: dots | 24 |
Snooker: balls | 22 |
Cluedo: cards | 21 | Six suspects, six weapons, nine rooms
Darts: numbered segments | 20 |
Catan: land hexes | 19 |
Ludo: tokens | 16 |
Pool: balls, cue ball included | 16 |
Monopoly: hotels | 12 |
Tetris: shapes | 7 |
Wordle: guesses | 6 |
Trivial Pursuit: categories | 6 |
Yahtzee: dice | 5 |
""")

NATURE = rows("""
Bones in the adult human body | 206 |
Dog chromosomes | 78 |
Chicken chromosomes | 78 |
Horse chromosomes | 64 |
Cow chromosomes | 60 |
African elephant chromosomes | 56 |
Chimpanzee chromosomes | 48 |
Potato chromosomes | 48 | More than you
Human chromosomes | 46 |
Dog teeth | 42 |
Bread wheat chromosomes | 42 |
Mouse chromosomes | 40 |
Cat chromosomes | 38 |
Pig chromosomes | 38 |
Banana chromosomes | 33 | The common Cavendish
Adult human teeth | 32 |
Cat teeth | 30 |
Bones in a human hand | 27 |
Bones in a human foot | 26 |
Tomato chromosomes | 24 |
Human ribs | 24 |
Bones in the human skull | 22 |
Baby teeth | 20 |
Maize chromosomes | 20 |
Pea chromosomes | 14 | The plant Mendel used to discover genetics
Squid arms and tentacles | 10 |
Lobster legs | 10 | Claws included
Octopus arms | 8 |
Spider legs | 8 |
Spider eyes | 8 | Most species
Fruit fly chromosomes | 8 |
Neck bones in a giraffe | 7 | The same as in a human neck
Neck bones in a human | 7 |
Insect legs | 6 |
Starfish arms | 5 | Most species
Bee eyes | 5 | Two big ones and three small ones on top
Cow stomach chambers | 4 |
Octopus hearts | 3 |
""")

MORE_ROUTES = [
    ("SIN", "LHR"), ("KUL", "CDG"), ("KUL", "BKK"), ("KUL", "DPS"), ("KUL", "HKG"), ("KUL", "DEL"), ("KUL", "MLE"),
    ("KUL", "PER"), ("KUL", "AKL"), ("KUL", "DOH"), ("SIN", "SYD"), ("HKG", "SYD"), ("HND", "LAX"), ("HND", "JFK"),
    ("LHR", "LAX"), ("LHR", "SFO"), ("LHR", "JNB"), ("LHR", "GRU"), ("CDG", "JFK"), ("AMS", "JFK"), ("DXB", "JFK"),
    ("ORD", "LHR"), ("MIA", "GRU"), ("MIA", "MEX"), ("YYZ", "LHR"), ("YVR", "HND"), ("ANC", "HNL"), ("HNL", "SYD"),
    ("AKL", "SYD"), ("MEL", "PER"), ("CPT", "JNB"), ("CAI", "IST"), ("ATH", "FCO"), ("DUB", "JFK"), ("EDI", "KEF"),
    ("GIG", "GRU"), ("SCL", "EZE"), ("LIM", "MEX"), ("BOM", "DXB"), ("DEL", "LHR"), ("CMB", "SIN"), ("PEK", "HND"),
    ("SHA", "HKG"), ("GMP", "HND"), ("BKK", "SIN"), ("PEN", "SIN"), ("BKI", "SIN"),
]


def decks():
    return [
        dict(id="journeys", name="Great journeys", shelf="history", title="Travel {T} days on history's great journeys", sfx="days", dp="auto",
             source="Start and end dates and official mission times, worked out to the day (Wikipedia, FAI)", url="https://en.wikipedia.org/wiki/Circumnavigation", items=JOURNEYS),
        dict(id="canvases", name="Painting sizes", shelf="history", title="Cover {T} m² of wall with famous paintings", sfx="m²", dp="auto",
             source="Height times width of each painting (Wikipedia, Wikidata)", url="https://en.wikipedia.org/wiki/List_of_largest_paintings", items=CANVASES),
        dict(id="ships", name="Famous ships", shelf="history", title="Line up {T} m of famous ships", sfx="m", dp="auto",
             source="Overall length of each ship (Wikipedia, Wikidata)", url="https://en.wikipedia.org/wiki/List_of_longest_ships", items=SHIPS),
        dict(id="builds", name="Great builds", shelf="history", title="Build {T} km of walls, canals, bridges and tunnels", sfx="km", dp="auto",
             source="Lengths of walls, canals, roads, railways, bridges, dams and tunnels (Wikipedia)", url="https://en.wikipedia.org/wiki/List_of_longest_bridges", items=BUILDS),
        dict(id="lives", name="Famous lives", shelf="history", title="Add up {T} years of famous lives", sfx="years", dp=0, exact=True,
             source="Age at death, worked out from birth and death dates (Wikidata)", url="https://en.wikipedia.org/wiki/Jeanne_Calment", items=LIVES),
        dict(id="speeds", name="Speed through history", shelf="history", title="Reach {T} km/h at record speeds", sfx="km/h", dp="auto",
             source="Top speeds and records (Wikipedia, Guinness World Records)", url="https://en.wikipedia.org/wiki/Flight_airspeed_record", items=SPEEDS),
        dict(id="cricket", name="Test runs", shelf="sport", title="Score {T} Test cricket runs", sfx="runs", dp=0, exact=True,
             source="Career Test runs, players who have retired from Test cricket (ESPNcricinfo Statsguru)", url="https://en.wikipedia.org/wiki/List_of_Test_cricket_records", items=CRICKET),
        dict(id="golf", name="Golf majors", shelf="sport", title="Win {T} golf majors", sfx="majors", dp=0, exact=True,
             source="Men's and women's major championships won, current tour players left out (Wikipedia)", url="https://en.wikipedia.org/wiki/List_of_men%27s_major_championships_winning_golfers", items=GOLF),
        dict(id="trophies", name="Trophy cabinet", shelf="sport", title="Win {T} European Cups and Super Bowls", sfx="titles", dp=0, exact=True,
             source="European Cups by club through 2026 and Super Bowls by team through Super Bowl LX (Wikipedia)", url="https://en.wikipedia.org/wiki/List_of_European_Cup_and_UEFA_Champions_League_finals", items=TROPHIES),
        dict(id="tv", name="TV episodes", shelf="pop", title="Binge {T} episodes", sfx="episodes", dp=0, exact=True,
             source="Episodes in each finished series (Wikipedia, Wikidata)", url="https://en.wikipedia.org/wiki/Lists_of_television_series", items=TV),
        dict(id="songs", name="Song lengths", shelf="pop", title="Play {T} minutes of famous songs", fmt="min",
             source="Running time of each recording as its Wikipedia article gives it, album versions unless noted", url="https://en.wikipedia.org/wiki/Bohemian_Rhapsody", items=SONGS),
        dict(id="monopoly", name="Monopoly", shelf="pop", title="Buy {T} of Monopoly property", pre="£", dp=0, exact=True,
             source="Prices on the classic London Monopoly board", url="https://en.wikipedia.org/wiki/Monopoly_(game)", items=MONOPOLY),
        dict(id="games", name="Game pieces", shelf="pop", title="Count {T} from famous games", dp=0, exact=True,
             source="Standard sets and boards (rulebooks and Wikipedia)", url="https://en.wikipedia.org/wiki/Board_game", items=GAMES),
        dict(id="nature", name="Nature's numbers", shelf="world", title="Count {T} in nature's numbers", dp=0, exact=True,
             source="Standard figures from biology references (Wikipedia)", url="https://en.wikipedia.org/wiki/List_of_organisms_by_chromosome_count", items=NATURE),
    ]
