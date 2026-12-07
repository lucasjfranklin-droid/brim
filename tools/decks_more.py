"""The sport, history, pop culture and wider-world decks added in December 2026.

Every deck: id, name (short label), shelf (sport / history / pop / world), title (with {T} for the
target), sfx (unit after numbers), dp (decimals: number or "auto"), exact (True for small whole
numbers, so a perfect fill is possible), source, url, items as [name, value, short fact].

Rules for the numbers: careers and records that can no longer change (retired players, closed
shows, past auctions), or tables that add up exactly. Active players and anything from the
2026 season whose figure couldn't be confirmed are left out on purpose.
"""
import json, math, os, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")


def rows(text):
    out = []
    for line in text.strip().splitlines():
        parts = [p.strip() for p in line.split("|")]
        name, value = parts[0], float(parts[1].replace(",", ""))
        if value == int(value):
            value = int(value)
        out.append([name, value, parts[2] if len(parts) > 2 else ""])
    return out


# ---------------------------------------------------------------------------- sport
WC_GOALS = rows("""
Miroslav Klose | 16 | Germany, 2002 to 2014
Ronaldo | 15 | Brazil, 1998 to 2006
Gerd Müller | 14 | West Germany, 1970 and 1974
Just Fontaine | 13 | All 13 in one tournament, 1958
Pelé | 12 | Won three World Cups
Sándor Kocsis | 11 | Hungary, all in 1954
Jürgen Klinsmann | 11 |
Helmut Rahn | 10 |
Gary Lineker | 10 | England
Gabriel Batistuta | 10 | Argentina
Teófilo Cubillas | 10 | Peru
Thomas Müller | 10 | Germany
Grzegorz Lato | 10 | Poland
Eusébio | 9 | All nine in 1966
Vavá | 9 |
Jairzinho | 9 | Scored in every game of 1970
Paolo Rossi | 9 |
Roberto Baggio | 9 |
Karl-Heinz Rummenigge | 9 |
David Villa | 9 |
Christian Vieri | 9 |
Uwe Seeler | 9 |
Ademir | 9 |
Diego Maradona | 8 |
Rivaldo | 8 |
Rudi Völler | 8 |
Leônidas | 8 |
Guillermo Stábile | 8 | Argentina, 1930
Óscar Míguez | 8 | Uruguay
Luis Suárez | 7 | Uruguay
Careca | 7 |
Johnny Rep | 7 |
Salvatore Schillaci | 6 | Golden Boot, 1990
Davor Šuker | 6 | Golden Boot, 1998
Oleg Salenko | 6 | Five in one game, 1994
Hristo Stoichkov | 6 |
Thierry Henry | 6 |
Dennis Bergkamp | 6 |
Arjen Robben | 6 |
Robin van Persie | 6 |
Wesley Sneijder | 6 |
Diego Forlán | 6 |
Asamoah Gyan | 6 | Ghana
Mario Kempes | 6 | Golden Boot, 1978
Lothar Matthäus | 6 |
Zinedine Zidane | 5 | Two headers in the 1998 final
Geoff Hurst | 5 | Hat-trick in the 1966 final
Franz Beckenbauer | 5 |
Romário | 5 |
Michel Platini | 5 |
Michael Owen | 4 |
Bobby Charlton | 4 |
Johan Cruyff | 3 |
David Beckham | 3 | Scored at three World Cups
Ronaldinho | 2 |
Andrés Iniesta | 2 | Scored the winner in the 2010 final
""")

PL_GOALS = rows("""
Alan Shearer | 260 | The Premier League record
Harry Kane | 213 | All of them for Tottenham
Wayne Rooney | 208 |
Andy Cole | 187 |
Sergio Agüero | 184 |
Frank Lampard | 177 | The most by a midfielder
Thierry Henry | 175 | All of them for Arsenal
Robbie Fowler | 163 |
Jermain Defoe | 162 |
Michael Owen | 150 |
Les Ferdinand | 149 |
Teddy Sheringham | 146 |
Jamie Vardy | 145 | All of them for Leicester
Robin van Persie | 144 |
Jimmy Floyd Hasselbaink | 127 |
Son Heung-min | 127 | All of them for Tottenham
Robbie Keane | 126 |
Nicolas Anelka | 125 |
Dwight Yorke | 123 |
Romelu Lukaku | 121 |
Steven Gerrard | 120 | All of them for Liverpool
Ian Wright | 113 |
Sadio Mané | 111 |
Dion Dublin | 111 |
Emile Heskey | 110 |
Ryan Giggs | 109 | All of them for Manchester United
Peter Crouch | 108 |
Paul Scholes | 107 | All of them for Manchester United
Darren Bent | 106 |
Didier Drogba | 104 |
Cristiano Ronaldo | 103 |
Matt Le Tissier | 100 | All of them for Southampton
""")

SLAMS = rows("""
Margaret Court | 24 | Includes 11 Australian titles
Serena Williams | 23 | The Open-era record for a woman
Steffi Graf | 22 | Golden Slam in 1988
Rafael Nadal | 22 | 14 of them at the French Open
Roger Federer | 20 | Eight at Wimbledon
Helen Wills Moody | 19 |
Chris Evert | 18 |
Martina Navratilova | 18 |
Pete Sampras | 14 |
Roy Emerson | 12 |
Billie Jean King | 12 |
Rod Laver | 11 | Calendar Grand Slam twice
Björn Borg | 11 | Retired at 26
Bill Tilden | 10 |
Maureen Connolly | 9 |
Monica Seles | 9 |
Suzanne Lenglen | 8 |
Fred Perry | 8 |
Ken Rosewall | 8 |
Jimmy Connors | 8 |
Ivan Lendl | 8 |
Andre Agassi | 8 |
Evonne Goolagong | 7 |
Justine Henin | 7 |
John McEnroe | 7 |
Mats Wilander | 7 |
John Newcombe | 7 |
Boris Becker | 6 | Won Wimbledon at 17
Stefan Edberg | 6 |
Martina Hingis | 5 |
Maria Sharapova | 5 |
Kim Clijsters | 4 |
Arantxa Sánchez Vicario | 4 |
Jim Courier | 4 |
Guillermo Vilas | 4 |
Andy Murray | 3 |
Ash Barty | 3 |
Angelique Kerber | 3 |
Jennifer Capriati | 3 |
Lindsay Davenport | 3 |
Gustavo Kuerten | 3 |
Li Na | 2 | Asia's first singles champion
Simona Halep | 2 |
Petra Kvitová | 2 |
Garbiñe Muguruza | 2 |
Lleyton Hewitt | 2 |
Marat Safin | 2 |
Andy Roddick | 1 |
Goran Ivanišević | 1 | Won Wimbledon as a wildcard
Juan Martín del Potro | 1 |
Marion Bartoli | 1 |
Samantha Stosur | 1 |
Michael Chang | 1 | Won the French Open at 17
""")

NFL_TDS = rows("""
Tom Brady | 649 | Seven Super Bowl wins
Drew Brees | 571 |
Peyton Manning | 539 |
Brett Favre | 508 |
Dan Marino | 420 | Never won a Super Bowl
Ben Roethlisberger | 418 |
Matt Ryan | 381 |
Eli Manning | 366 |
Fran Tarkenton | 342 |
John Elway | 300 |
Carson Palmer | 294 |
Warren Moon | 291 |
Johnny Unitas | 290 |
Vinny Testaverde | 275 |
Joe Montana | 273 | Four Super Bowl wins
Dave Krieg | 261 |
Derek Carr | 257 |
Sonny Jurgensen | 255 |
Dan Fouts | 254 |
Drew Bledsoe | 251 |
Tony Romo | 248 |
Boomer Esiason | 247 |
Y. A. Tittle | 242 |
Len Dawson | 239 |
Jim Kelly | 237 | Four Super Bowls in a row, all lost
Donovan McNabb | 234 |
Steve Young | 232 |
Jay Cutler | 227 |
Ryan Fitzpatrick | 223 |
Terry Bradshaw | 212 |
Kurt Warner | 208 |
Randall Cunningham | 207 |
Ken Stabler | 194 |
Steve McNair | 174 |
Joe Namath | 173 |
Andrew Luck | 171 | Retired at 29
Troy Aikman | 165 |
Joe Theismann | 160 |
Roger Staubach | 153 |
Bart Starr | 152 | Won the first two Super Bowls
Colin Kaepernick | 72 |
Tim Tebow | 17 |
Johnny Manziel | 7 | "Johnny Football"
""")

SUPER_BOWLS = rows("""
New England Patriots | 6 |
Pittsburgh Steelers | 6 |
San Francisco 49ers | 5 |
Dallas Cowboys | 5 |
Kansas City Chiefs | 4 |
Green Bay Packers | 4 | Won the first two
New York Giants | 4 |
Denver Broncos | 3 |
Las Vegas Raiders | 3 | Won them as Oakland and Los Angeles
Washington Commanders | 3 |
Philadelphia Eagles | 2 |
Los Angeles Rams | 2 |
Miami Dolphins | 2 | The only perfect season, 1972
Seattle Seahawks | 2 | Won Super Bowl LX in February 2026
Indianapolis Colts | 2 |
Tampa Bay Buccaneers | 2 |
Baltimore Ravens | 2 |
Chicago Bears | 1 |
New Orleans Saints | 1 |
New York Jets | 1 | Joe Namath's guarantee, 1969
""")

F1_WINS = rows("""
Michael Schumacher | 91 | Seven world titles
Sebastian Vettel | 53 | Four titles in a row
Alain Prost | 51 |
Ayrton Senna | 41 | Three world titles
Nigel Mansell | 31 | 1992 champion
Jackie Stewart | 27 |
Jim Clark | 25 |
Niki Lauda | 25 |
Juan Manuel Fangio | 24 | Five world titles
Nelson Piquet | 23 |
Nico Rosberg | 23 | Retired days after winning the title
Damon Hill | 22 |
Kimi Räikkönen | 21 |
Mika Häkkinen | 20 |
Stirling Moss | 16 | Never won the title
Jenson Button | 15 |
Graham Hill | 14 |
Jack Brabham | 14 |
Emerson Fittipaldi | 14 |
Alberto Ascari | 13 |
David Coulthard | 13 |
Mario Andretti | 12 |
Carlos Reutemann | 12 |
Alan Jones | 12 |
Jacques Villeneuve | 11 |
Felipe Massa | 11 |
Rubens Barrichello | 11 |
James Hunt | 10 | 1976 champion
Ronnie Peterson | 10 |
Jody Scheckter | 10 |
Gerhard Berger | 10 |
Mark Webber | 9 |
Jacky Ickx | 8 |
Denny Hulme | 8 |
Daniel Ricciardo | 8 |
René Arnoux | 7 |
Juan Pablo Montoya | 7 |
John Surtees | 6 | Also a motorcycle world champion
Jochen Rindt | 6 | The only posthumous champion
Gilles Villeneuve | 6 |
Riccardo Patrese | 6 |
Ralf Schumacher | 6 |
Keke Rosberg | 5 |
Michele Alboreto | 5 |
John Watson | 5 |
Dan Gurney | 4 |
Bruce McLaren | 4 | Founded the McLaren team
Eddie Irvine | 4 |
Mike Hawthorn | 3 |
Phil Hill | 3 |
Johnny Herbert | 3 |
Giancarlo Fisichella | 3 |
""")

NBA_POINTS = rows("""
Kareem Abdul-Jabbar | 38387 | The record until 2023
Karl Malone | 36928 |
Kobe Bryant | 33643 | Once scored 81 in a game
Michael Jordan | 32292 | Six titles with Chicago
Dirk Nowitzki | 31560 |
Wilt Chamberlain | 31419 | Once scored 100 in a game
Shaquille O'Neal | 28596 |
Carmelo Anthony | 28289 |
Moses Malone | 27409 |
Elvin Hayes | 27313 |
Hakeem Olajuwon | 26946 |
Oscar Robertson | 26710 |
Dominique Wilkins | 26668 |
Tim Duncan | 26496 |
Paul Pierce | 26397 |
Kevin Garnett | 26071 |
Vince Carter | 25728 |
Reggie Miller | 25279 |
Jerry West | 25192 | Said to be the figure on the NBA logo
Patrick Ewing | 24815 |
Ray Allen | 24505 |
Allen Iverson | 24368 |
Charles Barkley | 23757 |
Dwyane Wade | 23165 |
Larry Bird | 21791 |
Gary Payton | 21813 |
Pau Gasol | 20894 |
David Robinson | 20790 |
John Stockton | 19711 | The all-time assists leader
Dwight Howard | 19485 |
Tony Parker | 19473 |
Scottie Pippen | 18940 |
Isiah Thomas | 18822 |
Magic Johnson | 17707 |
Jason Kidd | 17529 |
Steve Nash | 17387 |
Kevin McHale | 17335 |
Bill Russell | 14522 | 11 championships
Manu Ginóbili | 14043 |
Dikembe Mutombo | 11729 |
Yao Ming | 9247 |
Dennis Rodman | 6683 |
Steve Kerr | 5437 | Five titles as a player
""")

OLY_ATHLETES = rows("""
Michael Phelps | 28 | 23 of them gold
Larisa Latynina | 18 | The record for 48 years
Nikolai Andrianov | 15 |
Katie Ledecky | 14 |
Isabell Werth | 14 | Equestrian dressage
Emma McKeon | 14 |
Boris Shakhlin | 13 |
Edoardo Mangiarotti | 13 | Fencing
Takashi Ono | 13 |
Paavo Nurmi | 12 | The Flying Finn
Birgit Fischer | 12 | Canoeing, over 24 years
Jenny Thompson | 12 |
Ryan Lochte | 12 |
Dara Torres | 12 |
Mark Spitz | 11 | Seven golds in 1972
Simone Biles | 11 |
Allyson Felix | 11 |
Věra Čáslavská | 11 |
Carl Lewis | 10 | Nine of them gold
Caeleb Dressel | 10 |
Ian Thorpe | 9 |
Nadia Comăneci | 9 | The first perfect 10
Merlene Ottey | 9 |
Jason Kenny | 9 |
Usain Bolt | 8 | All eight are gold
Ray Ewry | 8 | All gold, in standing jumps
Bradley Wiggins | 8 |
Shelly-Ann Fraser-Pryce | 8 |
Chris Hoy | 7 |
Steve Redgrave | 6 | Golds at five Games in a row
Tom Daley | 5 |
Mo Farah | 4 |
Jesse Owens | 4 | All four in Berlin, 1936
Serena Williams | 4 |
Eliud Kipchoge | 4 |
Andy Murray | 3 |
Lee Chong Wei | 3 | Three silvers for Malaysia
Novak Djokovic | 2 |
""")

UCL = rows("""
Real Madrid | 15 | Won the first five, 1956 to 1960
AC Milan | 7 |
Bayern Munich | 6 |
Liverpool | 6 |
Barcelona | 5 |
Ajax | 4 |
Inter Milan | 3 |
Manchester United | 3 |
Juventus | 2 |
Benfica | 2 |
Chelsea | 2 |
Paris Saint-Germain | 2 | Won in 2025 and 2026
Nottingham Forest | 2 | Back to back, 1979 and 1980
Porto | 2 |
Borussia Dortmund | 1 |
Celtic | 1 | First British winners, 1967
Hamburger SV | 1 |
Steaua București | 1 |
Marseille | 1 |
Manchester City | 1 |
Feyenoord | 1 |
Aston Villa | 1 |
PSV Eindhoven | 1 |
Red Star Belgrade | 1 |
""")

# ---------------------------------------------------------------------------- history
PRESIDENTS = rows("""
Franklin D. Roosevelt | 4422 | Elected four times
George Washington | 2865 | The first president
Thomas Jefferson | 2922 |
James Madison | 2922 |
James Monroe | 2922 |
Andrew Jackson | 2922 |
Ulysses S. Grant | 2922 |
Grover Cleveland | 2922 | Two non-consecutive terms
Woodrow Wilson | 2922 |
Dwight D. Eisenhower | 2922 |
Ronald Reagan | 2922 |
Bill Clinton | 2922 |
George W. Bush | 2922 |
Barack Obama | 2922 |
Harry S. Truman | 2840 |
Theodore Roosevelt | 2728 |
Calvin Coolidge | 2041 |
Richard Nixon | 2027 | The only president to resign
Lyndon B. Johnson | 1886 |
William McKinley | 1654 | Assassinated in 1901
Abraham Lincoln | 1503 | Assassinated weeks into his second term
John Quincy Adams | 1461 |
Martin Van Buren | 1461 |
James K. Polk | 1461 |
Franklin Pierce | 1461 |
James Buchanan | 1461 |
Rutherford B. Hayes | 1461 |
Benjamin Harrison | 1461 |
William Howard Taft | 1461 |
Herbert Hoover | 1461 |
Jimmy Carter | 1461 |
George H. W. Bush | 1461 |
Joe Biden | 1461 |
John Adams | 1460 |
John Tyler | 1430 | First vice president to take over
Andrew Johnson | 1419 |
Chester A. Arthur | 1262 |
John F. Kennedy | 1036 | Assassinated in Dallas
Millard Fillmore | 969 |
Gerald Ford | 895 | Never elected president or vice president
Warren G. Harding | 881 | Died in office
Zachary Taylor | 492 | Died in office
James A. Garfield | 199 | Assassinated
William Henry Harrison | 31 | Died a month in
""")


def anne_days():
    # Anne reigned over England, then Great Britain: 8 March 1702 to 1 August 1714, counted inclusively like the rest.
    return (datetime.date(1714, 8, 1) - datetime.date(1702, 3, 8)).days + 1


MONARCHS = rows(f"""
William I | 7563 | The Conqueror
William II | 4693 |
Henry I | 12901 |
Stephen | 6883 |
Henry II | 12673 |
Richard I | 3561 | Spent about six months of it in England
John | 6406 | Sealed Magna Carta
Henry III | 20473 |
Edward I | 12646 |
Edward II | 7136 |
Edward III | 18410 |
Richard II | 8134 |
Henry IV | 4919 |
Henry V | 3450 | Won at Agincourt
Henry VI | 14226 | Reigned twice
Edward IV | 7881 | Reigned twice
Edward V | 78 | One of the Princes in the Tower
Richard III | 788 | The last English king to die in battle
Henry VII | 8642 | The first Tudor
Henry VIII | 13795 | Six wives
Edward VI | 2351 |
Mary I | 1947 |
Elizabeth I | 16198 |
James I | 8039 |
Charles I | 8710 | Executed in 1649
Charles II | 9019 |
James II | 1404 |
William III | 4770 | Ruled jointly with Mary II
Mary II | 2144 |
Anne | {anne_days()} | Reigned as England became Great Britain
George I | 4698 |
George II | 12180 | The last king to lead troops in battle
George III | 21645 | Reigned through American independence
George IV | 3802 |
William IV | 2552 |
Victoria | 23227 |
Edward VII | 3392 |
George V | 9391 |
Edward VIII | 327 | Abdicated in 1936
George VI | 5536 |
Elizabeth II | 25783 | The longest reign in British history
Harold II | 282 | Killed at Hastings, 1066
Lady Jane Grey | 9 | The Nine Days' Queen (disputed)
""")

BROADWAY = rows("""
The Phantom of the Opera | 13981 | Ran from 1988 to 2023
Cats | 7485 | Ran for 18 years
Les Misérables | 6680 | Original run, 1987 to 2003
A Chorus Line | 6137 |
Oh! Calcutta! | 5959 | The 1976 revival
Mamma Mia! | 5758 | Original run, 2001 to 2015
Beauty and the Beast | 5462 |
Rent | 5123 |
Jersey Boys | 4642 |
Miss Saigon | 4092 |
42nd Street | 3486 |
Grease | 3388 |
Fiddler on the Roof | 3242 |
Hello, Dolly! | 2844 |
My Fair Lady | 2717 |
Hairspray | 2642 |
Mary Poppins | 2619 |
Avenue Q | 2534 |
Kinky Boots | 2505 |
The Producers | 2502 |
Beautiful | 2416 | The Carole King musical
Annie | 2377 |
Man of La Mancha | 2328 |
Rock of Ages | 2328 |
Oklahoma! | 2212 |
Pippin | 1944 |
South Pacific | 1925 |
Aida | 1852 |
La Cage aux Folles | 1761 |
Hair | 1750 |
Dear Evan Hansen | 1672 |
The Wiz | 1672 |
Come from Away | 1669 |
Spamalot | 1575 |
Evita | 1567 |
Matilda | 1554 |
Waitress | 1544 |
Dreamgirls | 1521 |
The Sound of Music | 1443 |
Funny Girl | 1348 |
Billy Elliot | 1312 |
School of Rock | 1309 |
The King and I | 1246 |
Guys and Dolls | 1200 |
In the Heights | 1184 |
Once | 1168 |
Spider-Man: Turn Off the Dark | 1066 | The most expensive show of its day
Newsies | 1004 |
Dance of the Vampires | 56 |
Carrie | 5 | A legendary flop, 1988
Moose Murders | 1 | Closed on opening night, 1983
Glory Days | 1 | Closed on opening night, 2008
""")

PAINTINGS = rows("""
Salvator Mundi, Leonardo da Vinci | 450300000 | Sold 2017, attribution disputed
Portrait of Elisabeth Lederer, Klimt | 236400000 | Sold 2025
Shot Sage Blue Marilyn, Warhol | 195000000 | Sold 2022
Les Femmes d'Alger, Picasso | 179400000 | Sold 2015
Nu couché, Modigliani | 170400000 | Sold 2015
Nu couché (sur le côté gauche), Modigliani | 157200000 | Sold 2018
Les Poseuses, Seurat | 149200000 | Sold 2022
Three Studies of Lucian Freud, Bacon | 142400000 | Sold 2013
Twelve Landscape Screens, Qi Baishi | 140800000 | Sold 2017 in Beijing
Femme à la montre, Picasso | 139300000 | Sold 2023
La Montagne Sainte-Victoire, Cézanne | 137700000 | Sold 2022
The Empire of Light, Magritte | 121200000 | Sold 2024
The Scream, Munch | 119900000 | Sold 2012
Verger avec cyprès, Van Gogh | 117100000 | Sold 2022
Young Girl with a Flower Basket, Picasso | 115000000 | Sold 2018
Meules, Monet | 110700000 | Sold 2019
Untitled (1982), Basquiat | 110500000 | Sold 2017
Lady with a Fan, Klimt | 108400000 | Sold 2023
Nude, Green Leaves and Bust, Picasso | 106500000 | Sold 2010
Maternité II, Gauguin | 105700000 | Sold 2022
Silver Car Crash, Warhol | 105400000 | Sold 2013
Birch Forest, Klimt | 104500000 | Sold 2022
Garçon à la pipe, Picasso | 104200000 | Sold 2004
Nurse, Lichtenstein | 95400000 | Sold 2015
Dora Maar au Chat, Picasso | 95200000 | Sold 2006
In This Case, Basquiat | 93100000 | Sold 2021
Young Man Holding a Roundel, Botticelli | 92200000 | Sold 2021
Chop Suey, Hopper | 91900000 | Sold 2018
Portrait of an Artist, Hockney | 90300000 | Sold 2018
Orange, Red, Yellow, Rothko | 86900000 | Sold 2012
Triptych, 1976, Bacon | 86300000 | Sold 2008
Portrait of Dr. Gachet, Van Gogh | 82500000 | A record when sold in 1990
Bal du moulin de la Galette, Renoir | 78100000 | Sold 1990
Massacre of the Innocents, Rubens | 76700000 | Sold 2002
Irises, Van Gogh | 53900000 | A record when sold in 1987
Les Noces de Pierrette, Picasso | 49300000 | Sold 1989
Yo, Picasso, Picasso | 47800000 | Sold 1989
Au Lapin Agile, Picasso | 40700000 | Sold 1989
Vase with Fifteen Sunflowers, Van Gogh | 39700000 | Sold 1987
Acrobate et jeune arlequin, Picasso | 38500000 | Sold 1988
Portrait of a Halberdier, Pontormo | 35200000 | Sold 1989
""")

ASTRONAUTS = rows("""
Gennady Padalka | 878.478 | Five missions
Yuri Malenchenko | 827.389 |
Sergei Krikalev | 803.371 | Left the Soviet Union, landed in Russia
Aleksandr Kaleri | 769.276 |
Sergei Avdeev | 747.593 |
Anton Shkaplerov | 709.336 |
Valeri Polyakov | 678.690 | Longest single flight: 437 days
Fyodor Yurchikhin | 672.860 |
Anatoly Solovyev | 651.117 |
Sunita Williams | 608.014 | A 2024 test flight stretched to nine months
Viktor Afanasyev | 555.772 |
Musa Manarov | 541.021 |
Jeffrey Williams | 534.116 |
Scott Kelly | 520.440 | A year in space while his twin stayed on Earth
Mikhail Kornienko | 516.417 |
Barry Wilmore | 464.335 |
Yuri Romanenko | 430.765 |
Shane Kimbrough | 388.728 |
Tim Peake | 185.924 | The first British ESA astronaut
Chris Hadfield | 165.68 | Sang Space Oddity on the station
Sally Ride | 14.325 | The first American woman in space
Buzz Aldrin | 12.079 |
Sheikh Muszaphar Shukor | 10.884 | Malaysia's first astronaut
John Glenn | 9.111 | Flew again at 77
Alan Shepard | 9.012 | Hit golf balls on the Moon
Neil Armstrong | 8.583 | First to walk on the Moon
Dennis Tito | 7.919 | The first space tourist
Helen Sharman | 7.884 | The first Briton in space
Valentina Tereshkova | 2.951 | The first woman in space
Yang Liwei | 0.891 | China's first astronaut
Yuri Gagarin | 0.075 | The first human in space: 108 minutes
""")

# ---------------------------------------------------------------------------- pop culture and the wider world
NOBEL = rows("""
Caltech | 20 |
Howard Hughes Medical Institute | 15 |
Rockefeller University | 13 |
MRC Laboratory of Molecular Biology | 10 | Cambridge's molecular biology lab
Bell Labs | 8 | A telephone company's research lab
Cornell University | 8 |
Case Western Reserve University | 7 |
Heidelberg University | 7 |
UC Santa Barbara | 7 |
Pasteur Institute | 6 |
Lebedev Physical Institute | 6 | Moscow
Sorbonne University | 6 |
University College London | 6 |
University of Pennsylvania | 6 |
Collège de France | 5 |
Karolinska Institute | 5 | The institute that picks the medicine prize
Kyoto University | 5 |
Scripps Research | 5 |
UCLA | 5 |
University of Göttingen | 5 |
UT Southwestern Medical Center | 5 |
Uppsala University | 5 |
Washington University in St. Louis | 5 |
CERN | 4 |
ETH Zurich | 4 |
IBM Zurich Research Laboratory | 4 |
Imperial College London | 4 |
Northwestern University | 4 |
University of Copenhagen | 4 |
University of Illinois Urbana-Champaign | 4 |
University of Strasbourg | 4 |
University of Toronto | 4 |
University of Washington | 4 |
University of Wisconsin–Madison | 4 |
University of Zurich | 4 |
Brown University | 3 |
Carnegie Mellon University | 3 |
École Polytechnique | 3 |
ENS Paris | 3 |
Kiel University | 3 |
Leiden University | 3 |
Moscow State University | 3 |
Nagoya University | 3 |
Stockholm University | 3 |
Technical University of Munich | 3 |
Technion | 3 |
University of Edinburgh | 3 |
University of Oslo | 3 |
University of Vienna | 3 |
LMU Munich | 2 |
Aarhus University | 2 |
Australian National University | 2 |
Meijo University | 2 |
NTNU, Trondheim | 2 |
Rice University | 2 |
Sapienza University of Rome | 2 |
University of Amsterdam | 2 |
University of Bonn | 2 |
University of Freiburg | 2 |
University of Geneva | 2 |
University of Groningen | 2 |
University of Liverpool | 2 |
University of Manchester | 2 |
University of Sussex | 2 |
University of Szeged | 2 |
University of Tokyo | 2 |
University of Tsukuba | 2 |
Utrecht University | 2 |
London School of Economics | 2 |
George Mason University | 2 |
Purdue University | 2 |
""")

ISLANDS = rows("""
Greenland | 2130800 | Mostly under an ice sheet
New Guinea | 785753 |
Borneo | 748168 | Shared by Malaysia, Indonesia and Brunei
Madagascar | 587041 |
Baffin Island | 507451 | Canada
Sumatra | 443065 |
Honshu | 227938 | Japan's main island
Great Britain | 218634 |
Victoria Island | 217291 | Canada
Ellesmere Island | 196236 | Canada
Sulawesi | 180681 |
South Island, New Zealand | 145836 |
Java | 138794 | The most populous island on Earth
North Island, New Zealand | 111583 |
Luzon | 109965 | Philippines
Newfoundland | 108860 |
Cuba | 104338 |
Iceland | 101826 |
Mindanao | 97530 |
Ireland | 84421 |
Hokkaido | 77982 |
Hispaniola | 73929 | Haiti and the Dominican Republic
Sakhalin | 72493 |
Sri Lanka | 65268 |
Tasmania | 65022 |
Tierra del Fuego | 47992 |
Spitsbergen | 38981 | Norway's Arctic outpost
Kyushu | 36782 |
Taiwan | 34507 |
Hainan | 33210 |
Vancouver Island | 31285 |
Timor | 28418 |
Sicily | 25711 |
Sardinia | 23949 |
Shikoku | 18296 |
Flores | 14154 |
Palawan | 12189 |
Jamaica | 11190 |
""")

LAKES = rows("""
Lake Baikal | 1642 | Holds about a fifth of Earth's unfrozen fresh water
Lake Tanganyika | 1470 | The world's longest freshwater lake
Caspian Sea | 1025 |
O'Higgins/San Martín Lake | 799 | Chile and Argentina
Lake Malawi | 706 |
Issyk-Kul | 668 | Kyrgyzstan
Great Slave Lake | 614 | Canada
Crater Lake | 594 | The deepest lake in the US
Lake Matano | 590 | Indonesia
General Carrera Lake | 586 |
Hornindalsvatnet | 514 | Norway
Quesnel Lake | 511 | Canada
Lake Toba | 505 | Fills a supervolcano's crater
Lake Tahoe | 501 |
Lake Kivu | 480 |
Nahuel Huapi Lake | 464 |
Lake Hauroko | 462 | New Zealand
Lake Chelan | 453 |
Mjøsa | 453 | Norway
Lake Van | 451 | Turkey
Great Bear Lake | 446 |
Lake Manapouri | 444 |
Lake Como | 425 |
Lake Tazawa | 423 | Japan
Lake Wakatipu | 420 |
Lake Superior | 406 |
Lake Garda | 346 |
Lake Geneva | 310 |
Loch Morar | 310 | The deepest lake in the UK
Lake Titicaca | 281 |
Lake Michigan | 281 |
Lake Ontario | 244 |
Lake Huron | 229 |
Loch Ness | 227 | Holds more water than every lake in England and Wales
Lake Erie | 64 |
Lake Balaton | 12.2 | Central Europe's biggest lake
""")

TUNNELS = rows("""
Gotthard Base Tunnel | 57.1 | Switzerland, the world's longest rail tunnel
Seikan Tunnel | 53.85 | Runs under the sea to Hokkaido
Channel Tunnel | 50.45 | The longest undersea stretch of any tunnel
Yulhyeon Tunnel | 50.3 | South Korea
Songshan Lake Tunnel | 35.39 | China
Lötschberg Base Tunnel | 34.58 | Switzerland
Koralm Tunnel | 32.9 | Austria
Guadarrama Tunnel | 28.38 | Spain
Taihang Tunnel | 27.85 | China
Lærdal Tunnel | 24.51 | Norway, the world's longest road tunnel
Tianshan Shengli Tunnel | 22.13 | China, road
Simplon Tunnel | 19.8 | Switzerland and Italy, 1906
Gotthard Road Tunnel | 16.92 |
Ryfylke Tunnel | 14.4 | Norway, undersea road
Marmaray Tunnel | 13.6 | Under the Bosphorus, Istanbul
Fréjus Road Tunnel | 12.9 | France and Italy
Mont Blanc Tunnel | 11.6 | France and Italy
SMART Tunnel | 9.7 | Kuala Lumpur, a road that doubles as a storm drain
Drogden Tunnel | 4.05 | The tunnel half of the Øresund crossing
Holland Tunnel | 2.6 | New York
Sydney Harbour Tunnel | 2.3 |
Cross-Harbour Tunnel | 1.86 | Hong Kong
Thames Tunnel | 0.396 | The first tunnel under a navigable river, 1843
""")

OSCARS = rows("""
The Lord of the Rings: The Return of the King | 11 | Won all 11 it was nominated for
Titanic | 11 |
Ben-Hur | 11 |
West Side Story (1961) | 10 |
Gigi | 9 |
The Last Emperor | 9 |
The English Patient | 9 |
Slumdog Millionaire | 8 |
Amadeus | 8 |
Gandhi | 8 |
Cabaret | 8 |
My Fair Lady | 8 |
On the Waterfront | 8 |
From Here to Eternity | 8 |
Gone with the Wind | 8 |
Oppenheimer | 7 |
Everything Everywhere All at Once | 7 |
Gravity | 7 |
Shakespeare in Love | 7 |
Schindler's List | 7 |
Dances with Wolves | 7 |
Out of Africa | 7 |
The Sting | 7 |
Patton | 7 |
Lawrence of Arabia | 7 |
The Bridge on the River Kwai | 7 |
Dune (2021) | 6 |
La La Land | 6 |
Mad Max: Fury Road | 6 |
The Hurt Locker | 6 |
Chicago | 6 |
Forrest Gump | 6 |
Star Wars (1977) | 6 |
The Godfather Part II | 6 |
All About Eve | 6 |
Anora | 5 |
The Artist | 5 |
Hugo | 5 |
The Aviator | 5 |
Gladiator | 5 |
American Beauty | 5 |
Saving Private Ryan | 5 |
Braveheart | 5 |
The Silence of the Lambs | 5 |
One Flew Over the Cuckoo's Nest | 5 |
The Sound of Music | 5 |
Mary Poppins (1964) | 5 |
It Happened One Night | 5 |
Parasite | 4 |
Inception | 4 |
The Departed | 4 |
E.T. the Extra-Terrestrial | 4 |
Birdman | 4 |
The King's Speech | 4 |
Million Dollar Baby | 4 |
A Beautiful Mind | 4 |
Unforgiven | 4 |
Annie Hall | 4 |
The Godfather | 3 |
Casablanca | 3 |
Jurassic Park | 3 |
Black Panther | 3 |
Avatar | 3 |
Jaws | 3 |
Rocky | 3 |
Whiplash | 3 |
Moonlight | 3 |
12 Years a Slave | 3 |
CODA | 3 |
Frozen | 2 |
The Dark Knight | 2 |
Joker | 2 |
The Lion King (1994) | 2 |
Coco | 2 |
Toy Story 3 | 2 |
Spirited Away | 1 |
Barbie | 1 |
Top Gun: Maverick | 1 |
Pulp Fiction | 1 |
Interstellar | 1 |
Get Out | 1 |
""")

METALS = rows("""
Osmium | 22.59 | The densest element
Iridium | 22.5 |
Platinum | 21.5 |
Rhenium | 20.8 |
Gold | 19.3 |
Tungsten | 19.3 | Almost exactly as dense as gold, so fakes use it
Uranium | 19.1 |
Tantalum | 16.4 |
Mercury | 13.53 | A liquid at room temperature
Hafnium | 13.3 |
Lead | 11.3 | Gold is 70% heavier
Silver | 10.5 |
Molybdenum | 10.2 |
Bismuth | 9.79 |
Copper | 8.96 |
Nickel | 8.9 |
Cobalt | 8.86 |
Cadmium | 8.69 |
Iron | 7.87 |
Manganese | 7.3 |
Tin | 7.27 |
Chromium | 7.15 |
Zinc | 7.14 |
Iodine | 4.93 |
Titanium | 4.51 | About half the weight of steel
Barium | 3.62 |
Aluminium | 2.7 |
Boron | 2.34 |
Silicon | 2.33 |
Sulfur | 2.07 |
Magnesium | 1.74 |
Calcium | 1.54 |
Sodium | 0.97 | Floats on water, then reacts with it
Potassium | 0.89 | Floats on water, then bursts into flame
Lithium | 0.534 | Light enough to float on oil
""")

SUGAR = rows("""
Brookside Dark Chocolate Pomegranate (198 g) | 115.6 | The most sugar of all 95 bags surveyed
M&M's (133 g) | 90.0 |
Galaxy Minstrels (118 g) | 80.1 |
Smarties (125 g) | 79.3 |
Reese's Pieces (150 g) | 78.3 |
M&M's Crispy (141 g) | 77.8 |
Cadbury Fudge Minis (120 g) | 76.8 |
Peanut M&M's (140 g) | 74.9 |
Rolo (126 g) | 74.3 |
Mars Bites (119 g) | 73.4 |
Terry's Chocolate Orange Minis (125 g) | 73.1 |
Aero Peppermint Bubbles (113 g) | 70.4 |
Caramac Giant Buttons (110 g) | 69.9 |
Cadbury Giant Buttons (119 g) | 66.6 |
Galaxy Counters (112 g) | 65.3 |
Yorkie Buttons (120 g) | 65.0 |
Aero Bubbles (113 g) | 65.0 |
Reese's Peanut Butter Cups Minis (120 g) | 64.4 |
Revels (101 g) | 63.9 |
Munchies (113 g) | 63.6 |
Snickers Bites (119 g) | 63.5 |
Twirl Bites (109 g) | 63.2 |
Dinky Deckers (120 g) | 62.4 |
Twix Bites (123 g) | 61.4 |
Crunchie Rocks (110 g) | 60.5 |
Toffee Crisp Bitesize (120 g) | 59.3 |
Bitsa Wispa (110 g) | 57.8 |
Milkybar Giant Buttons (108 g) | 56.8 |
Boost Bites (108 g) | 56.2 |
M&M's treat bag (82 g) | 55.5 |
Curly Wurly Squirlies (110 g) | 53.9 |
KitKat Bites (104 g) | 53.5 |
Hobnobs Nibbles (120 g) | 49.3 |
Maltesers (93 g) | 48.1 |
Peanut M&M's treat bag (82 g) | 43.9 |
Cadbury Picnic Bites (110 g) | 41.8 |
Maltesers treat bag (68 g) | 35.2 |
Chocologic Giant Milk Buttons (75 g) | 15.7 | No added sugar: this is from the milk
Chocologic Giant Dark Buttons (75 g) | 2.4 | No added sugar
""")

ROUTES = [
    ("KUL", "LHR", ""), ("SIN", "EWR", "Among the longest nonstop flights"), ("PER", "LHR", "Flown nonstop since 2018"),
    ("DOH", "AKL", ""), ("LAX", "SYD", ""), ("JFK", "HKG", ""), ("KUL", "JFK", ""), ("DXB", "SYD", ""),
    ("SFO", "SIN", ""), ("JNB", "SYD", ""), ("KUL", "SYD", ""), ("HKG", "LHR", ""), ("GRU", "DOH", ""),
    ("KUL", "HND", ""), ("JFK", "LHR", ""), ("KUL", "DXB", ""), ("LHR", "DXB", ""), ("JFK", "LAX", ""),
    ("HNL", "LAX", ""), ("CAI", "JNB", ""), ("MEX", "JFK", ""), ("YYZ", "YVR", ""), ("SCL", "LIM", ""),
    ("GRU", "EZE", ""), ("KEF", "JFK", ""), ("DEL", "BOM", ""), ("NBO", "ADD", ""), ("KUL", "BKI", "Peninsular Malaysia to Sabah"),
    ("PEK", "SHA", ""), ("BKK", "DPS", ""), ("CMB", "MLE", ""), ("SYD", "MEL", "One of the world's busiest routes"),
    ("CDG", "FCO", ""), ("LIS", "MAD", ""), ("LHR", "CDG", ""), ("AMS", "LHR", ""), ("IST", "ATH", ""),
    ("ITM", "HND", ""), ("GMP", "CJU", "The world's busiest air route"), ("LHR", "EDI", ""), ("LHR", "DUB", ""),
    ("MAD", "BCN", ""), ("KUL", "PEN", ""), ("KUL", "SIN", ""), ("WRY", "PPW", "The shortest scheduled flight, about 90 seconds"),
]


def flights():
    from decks_extra import MORE_ROUTES
    ap = json.load(open(os.path.join(DATA, "airports.json")))
    out = []
    for a, b, note in ROUTES + [(x, y, "") for x, y in MORE_ROUTES]:
        A, B = ap[a], ap[b]
        p1, p2 = math.radians(A["lat"]), math.radians(B["lat"])
        dl, dp = math.radians(B["lon"] - A["lon"]), p2 - p1
        h = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
        km = 2 * 6371.0088 * math.asin(math.sqrt(h))
        km = round(km, 1) if km < 100 else int(round(km))
        out.append([f"{A['city']} to {B['city']}", km, note or f"{a} to {b} in a straight line"])
    return out


def decks():
    return [
        # sport
        dict(id="wcgoals", name="World Cup goals", shelf="sport", title="Score {T} World Cup goals", sfx="goals", dp=0, exact=True,
             source="Men's World Cup finals goals, players whose World Cup careers are over (Wikipedia)", url="https://en.wikipedia.org/wiki/FIFA_World_Cup_top_goalscorers", items=WC_GOALS),
        dict(id="plgoals", name="Premier League goals", shelf="sport", title="Score {T} Premier League goals", sfx="goals", dp=0, exact=True,
             source="Premier League goals by players who've left the league (Wikipedia, September 2026)", url="https://en.wikipedia.org/wiki/List_of_footballers_with_100_or_more_Premier_League_goals", items=PL_GOALS),
        dict(id="slams", name="Grand Slams", shelf="sport", title="Win {T} Grand Slam singles titles", sfx="titles", dp=0, exact=True,
             source="Grand Slam singles titles, all eras, current tour players left out (Wikipedia)", url="https://en.wikipedia.org/wiki/List_of_Grand_Slam_women%27s_singles_champions", items=SLAMS),
        dict(id="nfltd", name="NFL touchdowns", shelf="sport", title="Throw {T} NFL touchdown passes", sfx="TDs", dp=0, exact=True,
             source="Career regular-season passing touchdowns, retired quarterbacks (Wikipedia)", url="https://en.wikipedia.org/wiki/List_of_National_Football_League_career_passing_touchdowns_leaders", items=NFL_TDS),
        dict(id="f1", name="F1 wins", shelf="sport", title="Win {T} Formula 1 Grands Prix", sfx="wins", dp=0, exact=True,
             source="Grand Prix wins, retired drivers (Wikipedia)", url="https://en.wikipedia.org/wiki/List_of_Formula_One_Grand_Prix_winners", items=F1_WINS),
        dict(id="nba", name="NBA points", shelf="sport", title="Score {T} NBA points", sfx="pts", dp=0, exact=True,
             source="Career regular-season points, retired players (Wikipedia)", url="https://en.wikipedia.org/wiki/List_of_National_Basketball_Association_career_scoring_leaders", items=NBA_POINTS),
        dict(id="olympians", name="Olympic medals", shelf="sport", title="Collect {T} Olympic medals", sfx="medals", dp=0, exact=True,
             source="Summer Olympic medals per athlete, through Paris 2024 (Wikipedia)", url="https://en.wikipedia.org/wiki/List_of_multiple_Olympic_medalists", items=OLY_ATHLETES),
        # history
        dict(id="presidents", name="White House", shelf="history", title="Govern for {T} days in the White House", sfx="days", dp=0, exact=True,
             source="Days in office per US president, not counting the current one (Wikipedia)", url="https://en.wikipedia.org/wiki/List_of_presidents_of_the_United_States_by_time_in_office", items=PRESIDENTS),
        dict(id="monarchs", name="Kings and queens", shelf="history", title="Reign for {T} days over England and Britain", sfx="days", dp=0, exact=True,
             source="Length of reign of English monarchs since 1066 and British monarchs since 1707 (Wikipedia)", url="https://en.wikipedia.org/wiki/List_of_monarchs_in_Britain_by_length_of_reign", items=MONARCHS),
        dict(id="broadway", name="Broadway", shelf="history", title="Stage {T} Broadway performances", sfx="shows", dp=0, exact=True,
             source="Performances in a show's Broadway run, shows that have closed (Wikipedia)", url="https://en.wikipedia.org/wiki/List_of_the_longest-running_Broadway_shows", items=BROADWAY),
        dict(id="paintings", name="Auction records", shelf="history", title="Spend {T} on paintings at auction", fmt="usd",
             source="Prices at public auction, US dollars at the time of sale (Wikipedia)", url="https://en.wikipedia.org/wiki/List_of_most_expensive_paintings", items=PAINTINGS),
        dict(id="astronauts", name="Days in space", shelf="history", title="Spend {T} days in space", sfx="days", dp="auto",
             source="Total time in space per astronaut, retired and historic flyers (Wikipedia; mission records)", url="https://en.wikipedia.org/wiki/List_of_spaceflight_records", items=ASTRONAUTS),
        # pop culture and the wider world
        dict(id="nobel", name="Nobel winners", shelf="world", title="Collect {T} Nobel Prize winners", sfx="winners", dp=0, exact=True,
             source="Laureates by where they worked when they won, 1901 to 2026 (Wikipedia)", url="https://en.wikipedia.org/wiki/List_of_Nobel_laureates_by_university_affiliation", items=NOBEL),
        dict(id="islands", name="Islands", shelf="world", title="Stitch together {T} km² of islands", sfx="km²", dp=0,
             source="Island areas from Wikipedia's list of islands by area", url="https://en.wikipedia.org/wiki/List_of_islands_by_area", items=ISLANDS),
        dict(id="lakes", name="Deep lakes", shelf="world", title="Dive {T} m down the deepest lakes", sfx="m", dp="auto",
             source="Maximum depth (Wikipedia list of lakes by depth)", url="https://en.wikipedia.org/wiki/List_of_lakes_by_depth", items=LAKES),
        dict(id="oscars", name="Oscars", shelf="pop", title="Win {T} Oscars", sfx="Oscars", dp=0, exact=True,
             source="Competitive Academy Awards won (Wikipedia)", url="https://en.wikipedia.org/wiki/List_of_Academy_Award%E2%80%93winning_films", items=OSCARS),
        dict(id="metals", name="A litre of each", shelf="world", title="Fill a bucket to {T} kg, one litre at a time", sfx="kg", dp=2,
             source="Density near room temperature, so a litre's weight in kg (Wikipedia densities of the elements)", url="https://en.wikipedia.org/wiki/Densities_of_the_elements_(data_page)", items=METALS),
        dict(id="flights", name="Flights", shelf="world", title="Fly {T} km in straight lines", sfx="km", dp="auto",
             source="Great-circle distance between the airports, from OurAirports coordinates", url="https://ourairports.com/data/", items=flights()),
        dict(id="sugar", name="Sugar", shelf="world", title="Pour in {T} g of sugar, one sharing bag at a time", sfx="g", dp=1,
             source="Sugar per pack, Action on Sugar survey of UK sharing bags, Dec 2017 to Jan 2018", url="https://www.actiononsugar.org/media/actiononsugar/news-centre/press-releases-/2018/Confectionary-Sharing-bags.pdf", items=SUGAR),
    ]
