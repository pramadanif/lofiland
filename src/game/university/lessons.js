// What Lofi University teaches: ten departments, each with a professor, three
// short lessons, an experiment (demos.js) and a bank of questions. A quiz
// draws five; four right earns the department's seal. The first answer is
// always the right one here: quiz.js shuffles. Checked by tools/check-university.mjs.
export const DEPTS = [
  {
    id: 'science', name: 'Science', color: '#2fb0a0', prof: 'Professor Flask', hi: 'Goggles on! Today we find out exactly where an acid stops being an acid.', watch: 'Students are titrating at the long benches.',
    lessons: [
      ['Atoms and elements', 'Everything you can touch is made of <b>atoms</b>. An atom has a tiny nucleus of <b>protons</b> and <b>neutrons</b>, with <b>electrons</b> around it. The number of protons decides which <b>element</b> it is: 1 is hydrogen, 6 is carbon, 8 is oxygen, 79 is gold. The periodic table lists the elements in that order.'],
      ['Water, molecule by molecule', 'Atoms join into <b>molecules</b>. Water is <b>H₂O</b>: two hydrogens and one oxygen. Most substances shrink when they freeze, but water <b>expands by about 9%</b>, so ice floats. That is why a lake freezes from the top, and fish live through the winter underneath.'],
      ['Acids, bases and pH', 'The <b>pH scale</b> measures how acidic something is. Pure water at 25 °C is <b>7</b>, neutral. Below 7 is acidic (lemon juice is about 2), above 7 is basic, or alkaline (soap is about 9 to 10). Each step is a <b>factor of ten</b>: pH 3 is ten times as acidic as pH 4.'],
    ],
    quiz: [
      ['What decides which element an atom is?', ['Its number of protons', 'Its number of neutrons', 'Its size', 'Its temperature'], 'The proton count is the atomic number: change it and it is another element.'],
      ['What is the pH of pure water at 25 °C?', ['7', '0', '1', '14'], '7 is neutral: neither acidic nor basic.'],
      ['How much more acidic is pH 3 than pH 5?', ['100 times', '2 times', '10 times', '20 times'], 'Each step is a factor of ten, and two steps make 10 × 10.'],
      ['Why does ice float on water?', ['Water expands as it freezes, so ice is less dense', 'Ice is colder than water', 'Ice has air pumped into it', 'Ice is a different element'], 'The same mass takes up about 9% more room, so it is lighter than the water it pushes aside.'],
      ['Which atoms make up a water molecule?', ['Two hydrogens and one oxygen', 'Two oxygens and one hydrogen', 'One carbon and two oxygens', 'Three hydrogens'], 'H₂O. (One carbon and two oxygens is carbon dioxide.)'],
      ['Which of these is a base?', ['Soapy water', 'Lemon juice', 'Vinegar', 'Pure water'], 'Soap is around pH 9 to 10. Lemon juice and vinegar are acids.'],
      ['Which element has 6 protons?', ['Carbon', 'Oxygen', 'Gold', 'Hydrogen'], 'Carbon is number 6; oxygen is 8, gold 79, hydrogen 1.'],
    ],
  },
  {
    id: 'computing', name: 'Computer Science', color: '#4da2ff', prof: 'Professor Byte', hi: 'A computer only knows two things: 0 and 1. Let me show you how far that goes.', watch: 'Students are writing Move at the workstations.',
    lessons: [
      ['Bits and bytes', 'A <b>bit</b> is one 0 or 1. Eight of them make a <b>byte</b>, which can hold 2⁸ = <b>256</b> different values, 0 to 255. In binary each place is worth twice the one to its right: 1, 2, 4, 8, 16… so <code>1010</code> is 8 + 2 = 10.'],
      ['Algorithms', 'An <b>algorithm</b> is a list of exact steps that solves a problem. To find a name in a sorted list of 1,000, checking one by one can take 1,000 looks. <b>Binary search</b> looks at the middle and throws half away each time: about <b>10 looks</b> are enough.'],
      ['Move and Sui', 'A <b>smart contract</b> is a program that lives on a blockchain. On <b>Sui</b> they are written in <b>Move</b>, where things you own are <b>objects</b>. Move will not let a program copy or lose a coin by accident: a value without the <code>copy</code> and <code>drop</code> abilities must end up somewhere. Want more? The <b>Coding Cave</b> in the park races you through it.'],
    ],
    quiz: [
      ['How many different values can one byte hold?', ['256', '8', '100', '255'], '2⁸ = 256: the numbers 0 to 255.'],
      ['What is binary 1010 in decimal?', ['10', '1010', '4', '12'], '8 + 0 + 2 + 0 = 10.'],
      ['Binary search needs the list to be…', ['Sorted', 'Short', 'Made of numbers', 'Printed'], 'It throws half away at each look, which only works if the order tells you which half.'],
      ['About how many looks does binary search need in 1,000 sorted names?', ['10', '1,000', '500', '100'], '2¹⁰ is 1,024, so ten halvings cover a thousand.'],
      ['Which language are Sui smart contracts written in?', ['Move', 'Cobol', 'HTML', 'Latin'], 'Move, built around objects and ownership.'],
      ['In Move, what does a type without the copy ability guarantee?', ['Nobody can duplicate its values', 'It is always free', 'It can only be a number', 'It is deleted every day'], 'That is how a coin stays one coin.'],
      ['What is an algorithm?', ['Exact steps that solve a problem', 'A kind of computer', 'A very large number', 'A password'], 'A recipe is one too, if every step is exact.'],
    ],
  },
  {
    id: 'maths', name: 'Mathematics', color: '#3f9a5c', prof: 'Professor Pi', hi: 'Walk round a circle and you draw a wave. Come, I will prove it on the board.', watch: 'The class is working through the board\'s problem.',
    lessons: [
      ['Pi', 'Divide any circle\'s edge by its width and you always get the same number: <b>π</b>, about <b>3.14159</b>. So the distance round a circle is π × its diameter, and its area is π × radius². The digits never end and never settle into a repeating pattern.'],
      ['Right triangles', 'In a triangle with a square corner, <b>a² + b² = c²</b>, where c is the longest side. Sides of 3 and 4 give 9 + 16 = 25, so the third is 5. It is called <b>Pythagoras\' theorem</b>, though Babylonian tablets show it was known more than a thousand years before him.'],
      ['Sine and cosine', 'Put a point on a circle of radius 1. Its height is the <b>sine</b> of the angle, how far across it is, the <b>cosine</b>. At 0° the sine is 0, at 90° it is 1. Let the point go round and round, and its height draws a wave: sound, light and tides are all described that way.'],
    ],
    quiz: [
      ['What is π?', ['A circle\'s edge divided by its width', 'A circle\'s area divided by its width', 'Exactly 3', 'The number of degrees in a circle'], 'Circumference ÷ diameter, the same for every circle.'],
      ['A right triangle has short sides 3 and 4. How long is the longest?', ['5', '7', '12', '6'], '3² + 4² = 9 + 16 = 25, and √25 = 5.'],
      ['What is the sine of 90°?', ['1', '0', '90', '0.5'], 'The point stands at the very top of the circle, at height 1.'],
      ['A circle has radius 10. What is its area, roughly?', ['314', '31.4', '100', '62.8'], 'π × 10² is about 314. (62.8 is the distance round it.)'],
      ['Which of these is a prime number?', ['17', '15', '21', '27'], '17 divides only by 1 and itself. 15 = 3×5, 21 = 3×7, 27 = 3×9.'],
      ['What is 2 to the power of 5?', ['32', '10', '25', '64'], '2 × 2 × 2 × 2 × 2 = 32.'],
      ['Do the digits of π ever start repeating for good?', ['No, it is irrational', 'Yes, after 100 digits', 'Yes, after a million', 'Only in binary'], 'It was proved irrational in the 1760s, so no fraction, and no repeating pattern, can equal it.'],
    ],
  },
  {
    id: 'astronomy', name: 'Astronomy', color: '#5b6be0', prof: 'Professor Comet', hi: 'Mind your head, Jupiter is coming round. Everything in this room is on the move.', watch: 'The orrery turns; two students are at the telescopes.',
    lessons: [
      ['Our neighbourhood', 'Eight planets go round the Sun: <b>Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune</b>. The first four are small and rocky, the last four are giants. Jupiter is the largest: it has more than twice the mass of all the other planets together.'],
      ['Light takes its time', 'Light travels about <b>300,000 km every second</b>, and still needs about <b>8 minutes</b> to reach us from the Sun. A <b>light-year</b> is a distance: how far light goes in one year. The nearest star after the Sun, Proxima Centauri, is about 4.2 light-years away, so we see it as it was 4 years ago.'],
      ['Kepler\'s laws', 'Planets move in <b>ellipses</b> with the Sun at one focus, not in the middle. They go <b>faster when they are closer</b>. And the further out, the longer the year: the year squared equals the distance cubed (years, and Earth–Sun distances). At 4 times our distance, a year lasts 8 of ours.'],
    ],
    quiz: [
      ['Which is the largest planet in the Solar System?', ['Jupiter', 'Saturn', 'Earth', 'Neptune'], 'More than twice the mass of all the others together.'],
      ['A light-year measures…', ['Distance', 'Time', 'Brightness', 'Speed'], 'How far light travels in a year: about 9.5 trillion km.'],
      ['How long does the Sun\'s light take to reach Earth?', ['About 8 minutes', 'No time at all', 'About 8 hours', 'A year'], '150 million km at 300,000 km a second is about 500 seconds.'],
      ['When does a planet move fastest?', ['When it is closest to the Sun', 'When it is furthest from the Sun', 'Always the same speed', 'At night'], 'Kepler\'s second law: it sweeps equal areas in equal times.'],
      ['What shape is a planet\'s orbit?', ['An ellipse', 'A square', 'A spiral', 'A straight line'], 'With the Sun at one focus. Many are very nearly circles.'],
      ['Which planet is closest to the Sun?', ['Mercury', 'Venus', 'Mars', 'Earth'], 'Mercury, though Venus is hotter: its thick air traps heat.'],
      ['A planet 4 times as far from the Sun as Earth has a year of…', ['8 Earth years', '4 Earth years', '16 Earth years', '2 Earth years'], '4³ = 64, and √64 = 8.'],
    ],
  },
  {
    id: 'medicine', name: 'Medicine', color: '#e0526a', prof: 'Doctor Fern', hi: 'Put your paw on your chest. That is what we are studying today.', watch: 'The ward round: one doctor per bed, and a heart that beats.',
    lessons: [
      ['The heart', 'Your heart is a pump with <b>four chambers</b>. The right side sends blood to the <b>lungs</b> to pick up oxygen; the left side sends it to the <b>rest of the body</b>. At rest an adult\'s heart beats about <b>60 to 100 times a minute</b>, and moves about 5 litres of blood in that time.'],
      ['Germs and defences', '<b>Bacteria</b> are living cells; many are harmless or useful. <b>Viruses</b> are far smaller and can only multiply inside a cell. <b>Antibiotics</b> work on bacteria, <b>not on viruses</b>, so they do nothing for a cold. A <b>vaccine</b> shows your immune system what to look for before the real thing arrives.'],
      ['Clean water saves lives', 'Dirty water spreads cholera, typhoid and other diseases that cause diarrhoea. In 1854 the doctor <b>John Snow</b> traced a cholera outbreak in London to <b>one water pump</b>. Clean water, toilets and <b>washing hands with soap</b> prevent more illness than most medicines. It is why Lofi Foundation builds wells.'],
    ],
    quiz: [
      ['How many chambers does a human heart have?', ['Four', 'Two', 'Three', 'Six'], 'Two atria on top, two ventricles below.'],
      ['Where does the right side of the heart send blood?', ['To the lungs', 'To the brain', 'To the legs', 'To the stomach'], 'It picks up oxygen there, then the left side sends it round the body.'],
      ['What do antibiotics work on?', ['Bacteria', 'Viruses', 'Broken bones', 'Everything'], 'Viruses have none of the parts that antibiotics attack.'],
      ['What did John Snow trace to a water pump in 1854?', ['A cholera outbreak', 'A flu outbreak', 'Malaria', 'The plague'], 'His map of the cases round the Broad Street pump is still taught.'],
      ['What does a vaccine do?', ['Trains the immune system in advance', 'Kills bacteria directly', 'Replaces your blood', 'Cools a fever'], 'The body recognises the germ faster when it meets the real one.'],
      ['What is a normal resting heart rate for an adult?', ['60 to 100 beats a minute', '10 to 20', '150 to 200', '300'], 'Trained athletes can be lower, around 40 to 60.'],
      ['Which cells carry oxygen in the blood?', ['Red blood cells', 'White blood cells', 'Platelets', 'Nerve cells'], 'Their haemoglobin holds the oxygen, and makes blood red. White cells fight infection.'],
    ],
  },
  {
    id: 'engineering', name: 'Engineering', color: '#f0803a', prof: 'Professor Bolt', hi: 'If it moves, find out why. If it doesn\'t, find out what is holding it up.', watch: 'Students are testing a truss bridge and tuning the gear train.',
    lessons: [
      ['Simple machines', 'A <b>lever</b>, a ramp, a pulley and a wheel all make the same trade: <b>less force, over a longer distance</b>. Push a lever twice as far from its pivot and you need half the force, but move your paw twice as far. No machine gives you energy for free.'],
      ['Gears', 'When a small gear of 10 teeth drives a big one of 40, the big one turns <b>4 times slower</b> with about <b>4 times the turning force</b> (torque). Two gears that touch turn in <b>opposite directions</b>. A bicycle\'s low gear uses the same trade to get you up a hill.'],
      ['Why bridges use triangles', 'Push the corner of a square frame and it leans over. A <b>triangle cannot change shape</b> unless one of its sides stretches or breaks, so trusses are built from them. Some parts are <b>squeezed</b> (compression), others are <b>pulled</b> (tension); steel is good at both, stone only at being squeezed.'],
    ],
    quiz: [
      ['Why are truss bridges built from triangles?', ['A triangle keeps its shape under load', 'Triangles are cheaper to paint', 'They are lighter than air', 'It is a tradition'], 'A square can lean over; a triangle can\'t without a side breaking.'],
      ['A 10-tooth gear drives a 40-tooth gear. The big one turns…', ['4 times slower', '4 times faster', 'At the same speed', '40 times slower'], '40 ÷ 10 = 4, and it gains about that much torque.'],
      ['Two gears that touch turn…', ['In opposite directions', 'In the same direction', 'Only one of them turns', 'At random'], 'The teeth push each other the same way at the touching point.'],
      ['You push a lever twice as far from the pivot. The force you need is…', ['Half', 'Double', 'The same', 'Four times'], 'But you move twice as far: the work is the same.'],
      ['A cable holding up a bridge is in…', ['Tension', 'Compression', 'Orbit', 'Neutral'], 'It is being pulled. A pillar underneath is in compression.'],
      ['Stone is strong when it is…', ['Squeezed', 'Stretched', 'Bent', 'Wet'], 'That is why stone bridges are arches: every block is squeezed.'],
      ['Can a machine give out more energy than it takes in?', ['No', 'Yes, with enough gears', 'Yes, if it is oiled', 'Only small ones'], 'Energy is conserved. Some always leaves as heat, too.'],
    ],
  },
  {
    id: 'economics', name: 'Economics', color: '#d8a13a', prof: 'Professor Coin', hi: 'Everything has a price, and today you set it. Try not to empty the shop.', watch: 'Traders are watching the order book.',
    lessons: [
      ['Supply and demand', 'When a price <b>falls</b>, people usually want to buy <b>more</b>; when it <b>rises</b>, sellers want to sell more. Where the two meet is the <b>equilibrium</b>. Set the price below it and there is a <b>shortage</b>; above it, a <b>surplus</b>.'],
      ['Opportunity cost and compounding', 'The <b>opportunity cost</b> of a choice is the best thing you gave up for it. Time counts too: money growing 7% a year roughly <b>doubles in 10 years</b>, because you earn on what you earned. The <b>rule of 72</b>: 72 ÷ the rate is about the years it takes to double.'],
      ['Order books', 'An exchange keeps an <b>order book</b>: <b>bids</b> (people who want to buy, and at what price) and <b>asks</b> (people who want to sell). The gap between the best bid and the best ask is the <b>spread</b>. On Sui, <b>DeepBook</b> is an order book that runs on chain, open for anyone to read.'],
    ],
    quiz: [
      ['A price is set below the equilibrium. What happens?', ['A shortage', 'A surplus', 'Nothing', 'Demand falls to zero'], 'More people want to buy than there is to sell.'],
      ['What is opportunity cost?', ['The best thing you gave up', 'The price on the label', 'A tax', 'The cost of a loan'], 'Choosing one thing always means not choosing another.'],
      ['By the rule of 72, money growing 8% a year doubles in about…', ['9 years', '8 years', '72 years', '20 years'], '72 ÷ 8 = 9.'],
      ['In an order book, a bid is…', ['An offer to buy', 'An offer to sell', 'A finished trade', 'A fee'], 'An offer to sell is an ask.'],
      ['What is the spread?', ['The gap between the best bid and the best ask', 'The day\'s highest price', 'The number of traders', 'The exchange\'s profit'], 'A small spread usually means a busy market.'],
      ['What is DeepBook?', ['An order book that runs on Sui', 'A library', 'A diving manual', 'A wallet'], 'Its bids and asks live on chain, so apps can share them.'],
      ['Prices rise across the whole economy, year after year. That is…', ['Inflation', 'Deflation', 'A surplus', 'A dividend'], 'Each coin then buys a little less.'],
    ],
  },
  {
    id: 'law', name: 'Law', color: '#a8433f', prof: 'Judge Drift', hi: 'Order! The court of the missing snowball is in session. You are on the jury.', watch: 'A moot court: the jury is listening to counsel.',
    lessons: [
      ['The rule of law', 'The <b>rule of law</b> means the same rules bind everyone, <b>including those in power</b>. In 1215 England\'s King John sealed <b>Magna Carta</b>, which said that even the king had to follow the law. Many countries now write their highest rules in a <b>constitution</b>.'],
      ['Innocent until proven guilty', 'In a criminal case, the accused is <b>innocent until proven guilty</b>. The side that accuses has to prove it; that is the <b>burden of proof</b>. In many countries they must prove it <b>beyond reasonable doubt</b>. An argument between two people about money or a broken promise is usually a <b>civil</b> case, with a lower standard.'],
      ['Contracts', 'A <b>contract</b> is a promise the law will enforce. In many legal systems one side makes an <b>offer</b>, the other <b>accepts</b> it, and both mean it to be binding. It is often as valid spoken as written, only much harder to prove. (This is a lesson, not legal advice.)'],
    ],
    quiz: [
      ['What does the rule of law mean?', ['The same rules bind everyone, rulers too', 'The ruler makes any rule', 'Only lawyers follow rules', 'There are no rules'], 'Nobody is above it.'],
      ['When was Magna Carta sealed?', ['1215', '1066', '1776', '1492'], 'By King John, at Runnymede by the Thames.'],
      ['In a criminal trial, who has to prove the case?', ['The side that accuses', 'The accused', 'The judge', 'The jury'], 'The accused is innocent until proven guilty.'],
      ['Which standard is used in criminal cases in many countries?', ['Beyond reasonable doubt', 'More likely than not', 'A good feeling', 'A coin toss'], '"More likely than not" is typical of civil cases.'],
      ['An offer is made. What turns it into an agreement?', ['Acceptance', 'A week of silence', 'A lawyer\'s bill', 'A stamp'], 'Offer and acceptance are the start of most contracts.'],
      ['Two neighbours argue over an unpaid debt. That is usually…', ['A civil case', 'A criminal case', 'A constitutional case', 'Not a legal matter'], 'It is between two people, not the state against someone.'],
      ['What is a constitution?', ['A country\'s highest rules', 'A kind of court', 'A tax form', 'A judge\'s robe'], 'Other laws have to agree with it.'],
    ],
  },
  {
    id: 'arts', name: 'Arts & Music', color: '#8a5ac8', prof: 'Maestro Hue', hi: 'Sound is numbers, colour is light, and both are better played loudly.', watch: 'Painters at their easels, and a recital at the piano.',
    lessons: [
      ['Mixing colour', 'Paint and light mix differently. <b>Light</b> adds: red, green and blue together make <b>white</b>, which is how a screen works. <b>Paint</b> takes light away: the more you mix, the darker it gets. Colours opposite each other on the wheel, like <b>blue and orange</b>, make each other look brighter.'],
      ['What a note is', 'A note is a vibration. The A that orchestras tune to is usually <b>440 Hz</b>: 440 vibrations a second. Go up an <b>octave</b> and the number <b>doubles</b>, to 880. A piano splits that octave into <b>12 equal steps</b>, called semitones.'],
      ['Perspective', 'Things look smaller further away. In <b>linear perspective</b> lines that run away from you meet at a <b>vanishing point</b> on the horizon. The architect <b>Brunelleschi</b> showed how to do it in Florence early in the 1400s, and painting was never flat again.'],
    ],
    quiz: [
      ['Red, green and blue light together make…', ['White', 'Black', 'Brown', 'Purple'], 'Light adds up. With paint you would get something dark.'],
      ['You go up one octave. The frequency…', ['Doubles', 'Halves', 'Goes up by 12 Hz', 'Stays the same'], 'From 440 Hz to 880 Hz, for example.'],
      ['How many semitones are in an octave?', ['12', '7', '8', '10'], 'Seven white keys and five black ones.'],
      ['Which colour is opposite blue on the painter\'s wheel?', ['Orange', 'Green', 'Purple', 'Yellow'], 'Complementary colours make each other look brighter.'],
      ['Lines running away from you meet at…', ['A vanishing point', 'A semitone', 'The frame', 'The easel'], 'It sits on the horizon, at your eye level.'],
      ['What are orchestras usually tuned to?', ['A at 440 Hz', 'C at 100 Hz', 'E at 1,000 Hz', 'Whatever the drums play'], 'The oboe usually gives the note.'],
      ['Who painted the Mona Lisa?', ['Leonardo da Vinci', 'Vincent van Gogh', 'Michelangelo', 'Pablo Picasso'], 'In the early 1500s. It hangs in the Louvre, in Paris.'],
    ],
  },
  {
    id: 'history', name: 'History & Archaeology', color: '#b8743a', prof: 'Professor Relic', hi: 'Careful where you step. That lump is four thousand years old.', watch: 'The dig: brushes out, one square at a time.',
    lessons: [
      ['Reading the ground', 'Soil builds up in <b>layers</b>. In ground nobody has disturbed, the <b>deeper layer is the older one</b>. That is why archaeologists dig slowly, one square of a grid at a time, and write down where each thing lay: <b>once moved, that information is gone</b>.'],
      ['The first writing', 'Writing began in <b>Mesopotamia</b>, today\'s Iraq, over 5,000 years ago: wedge-shaped marks in clay called <b>cuneiform</b>, much of it used for accounts. Egyptian hieroglyphs could be read again only after the <b>Rosetta Stone</b>, which has one text in three scripts, was found in 1799.'],
      ['How universities began', 'Teaching at <b>Oxford</b> goes back to at least <b>1096</b>, which makes it the oldest university in the English-speaking world. <b>Bologna</b>, in Italy, is older still, by tradition from <b>1088</b>. The black gowns students wear at ceremonies come from the long robes scholars wore in cold medieval halls.'],
    ],
    quiz: [
      ['In undisturbed ground, the deeper layer is usually…', ['Older', 'Younger', 'The same age', 'Richer'], 'Each new layer settles on top of the last.'],
      ['Why do archaeologists record exactly where a thing lay?', ['Its place tells its story, and moving it loses that', 'To sell it', 'To find it again tomorrow', 'It is good exercise'], 'A pot beside a hearth says more than a pot on its own.'],
      ['Where did writing begin over 5,000 years ago?', ['Mesopotamia', 'England', 'Greece', 'Peru'], 'Cuneiform, pressed into clay.'],
      ['Why was the Rosetta Stone so useful?', ['It has one text in three scripts', 'It is made of gold', 'It is the oldest stone', 'It is a map'], 'Scholars could read the Greek, and work back to the hieroglyphs.'],
      ['Since when, at least, has there been teaching at Oxford?', ['1096', '1492', '1700', '43'], 'It grew quickly from 1167, when Henry II banned English students from going to Paris.'],
      ['Which university is traditionally dated to 1088?', ['Bologna', 'Oxford', 'Harvard', 'Tokyo'], 'It is usually called the oldest in continuous operation in Europe.'],
      ['Which came first?', ['The pyramids of Giza', 'The Colosseum in Rome', 'Magna Carta', 'The printing press in Europe'], 'About 2500 BC. The Colosseum is from about AD 80, Magna Carta 1215, Gutenberg\'s press around 1450.'],
    ],
  },
];
export const PASS = 4, DRAW = 5;
