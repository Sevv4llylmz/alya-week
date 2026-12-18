/**
 * Everything the game says and shows. After a change run `npm run voices` (records the new lines).
 * Voices: en = teacher, slow = teacher slowly (dictation), alya = child, tr = Turkish.
 */
export type Voice = 'en' | 'slow' | 'alya' | 'alyaslow' | 'tr'
export interface Line {
  en: string
  tr: string
}
const registry = new Map<string, { voice: Voice; text: string }>()
/**
 * English words inside a Turkish line are wrapped in invisible isolate marks (U+2068 … U+2069):
 * on screen nothing shows, but the Turkish voice reads only the Turkish parts and the English parts
 * are read by the English voice (so "Tuesday" is never said the Turkish way).
 */
export const E = (en: string) => '\u2068' + en + '\u2069'
export const segments = (text: string): { voice: Voice; text: string }[] =>
  text
    .split(/(\u2068[^\u2069]*\u2069)/)
    .map((p) => (p.startsWith('\u2068') ? { voice: 'en' as Voice, text: p.slice(1, -1).trim() } : { voice: 'tr' as Voice, text: p.replace(/^[\s:.,;!?…-]+|[\s:;,-]+$/g, '').trim() }))
    .filter((x) => /[\p{L}\d]/u.test(x.text))
export const reg = (voice: Voice, text: string) => {
  if (voice === 'tr' && text.includes('\u2068')) segments(text).forEach((g) => registry.set(`${g.voice}|${g.text}`, g))
  else registry.set(`${voice}|${text}`, { voice, text })
  return text
}
export const allLines = () => [...registry.values()]
/** teacher line: English, then Turkish */
export const L = (en: string, tr: string): Line => (reg('en', en), reg('tr', tr), { en, tr })
/** said by Alya (child voice) */
export const A = (en: string, tr: string): Line => (reg('alya', en), reg('tr', tr), { en, tr })
/** a single word: normal, slow (for writing) and its Turkish */
export interface Word {
  w: string
  tr: string
}
export const word = (w: string, tr: string): Word => (reg('en', w), reg('slow', w), reg('tr', tr), { w, tr })
export const cap = (s: string) => s[0].toLocaleUpperCase('tr') + s.slice(1)

export const PRAISE = ['Great!', 'Super!', 'Well done!', 'Yes!', 'Perfect!'].map((p) => reg('en', p))

// ------------------------------------------------------------------ the park map
export type SectionId = 'market' | 'lunch' | 'week' | 'lost' | 'final'
export const SECTIONS: { id: SectionId; n: number; en: string; tr: string; bg: string; icon: string }[] = [
  { id: 'market', n: 1, en: 'Fruit & Veg Market', tr: 'Meyve Sebze Pazarı', bg: 'pazar', icon: '🥦' },
  { id: 'lunch', n: 2, en: 'Lunchbox Game', tr: 'Beslenme Çantası', bg: 'mutfak', icon: '🍱' },
  { id: 'week', n: 3, en: 'My Week', tr: 'Benim Haftam', bg: 'gunluk-oda', icon: '📅' },
  { id: 'lost', n: 4, en: "We're Lost!", tr: 'Kaybolduk!', bg: 'orman-gol', icon: '🌲' },
  { id: 'final', n: 5, en: 'Basketball Final', tr: 'Basketbol Finali', bg: 'basket-saha', icon: '🏀' },
]
export const T = {
  hello: L("Hello, Alya! It's a big week. Let's play!", 'Merhaba Alya! Büyük bir hafta seni bekliyor. Hadi oynayalım!'),
  map: L('Choose a place on the map.', 'Haritadan bir yer seç.'),
  sectionDone: L('You did it! You won a star!', 'Başardın! Bir yıldız kazandın!'),
  tryAgain: L('Try again!', 'Tekrar dene!'),
}
/** the same five steps in every place */
export const STEP = {
  learn: L('Look, listen and say. Tap the card for Turkish.', 'Bak, dinle ve sesli söyle. Türkçesi için karta dokun.'),
  remember: L('Do you remember? Answer me!', 'Hatırlıyor musun? Önceki oyunlardan sorular! Cevabı seç.'),
  talk: L('Talk time! Answer me. Then listen to Alya.', 'Konuşma zamanı! Önce kendi cevabını sesli söyle. Sonra düğmeye bas ve örnek cevabı dinle.'),
  write: L('Listen and write the word.', `Kelimeyi dinle ve kutulara yaz. Sonra ${E('Check')} düğmesine bas ve doğrusuyla karşılaştır. Turuncu harflere dikkat!`),
}
export const TALK_UI = {
  said: reg('tr', 'Söyledim'),
  ask: L('Now you ask me!', 'Şimdi soruyu sen sor!'),
}

/** a question with three answers: ask = teacher, answer = what Alya says (child voice) */
export interface QA {
  key: string
  pic?: string
  icon?: string
  ask: Line
  /** short situation text above the answers */
  cap?: string
  answer: Line
  wrong: string[]
}
const Q = (key: string, pic: string | undefined, ask: Line, answer: Line, wrong: string[], cap?: string, icon?: string): QA => {
  if (cap) reg('en', cap)
  wrong.forEach((w) => reg('alya', w))
  return { key, pic, ask, answer, wrong, cap, icon }
}
/** a talk card: no options, Alya answers herself, then hears a model answer */
export interface Talk {
  key: string
  pic?: string
  q: Line
  model: Line
  /** "ask your teacher": Alya makes the question */
  ask?: boolean
}
const Tk = (key: string, pic: string | undefined, q: Line, model: Line, ask = false): Talk => ({ key, pic, q, model, ask })

/** a word to write; mark shows the tricky letters in [brackets]: "swi[mm]ing" */
export interface WriteWord extends Word {
  mark?: string
}
const W = (w: string, tr: string, mark?: string): WriteWord => ({ ...word(w, tr), mark })

/** which spelling is right? */
export interface Spell {
  w: string
  bad: [string, string]
  tr: string
}
const S = (w: string, bad: [string, string], tr: string): Spell => (reg('en', w), reg('tr', tr), { w, bad, tr })
export const WHICH = L('Which one is right?', 'Hangisi doğru yazılmış?')

// ------------------------------------------------------------------ 1 the market: fruit and vegetables
export interface Fv extends Word {
  id: string
  kind: 'fruit' | 'vegetable'
}
const FV_ = (id: string, w: string, tr: string, kind: Fv['kind']): Fv => ({ id, kind, ...word(w, tr) })
export const FV: Fv[] = [
  FV_('pears', 'pears', 'armutlar', 'fruit'),
  FV_('peaches', 'peaches', 'şeftaliler', 'fruit'),
  FV_('pineapples', 'pineapples', 'ananaslar', 'fruit'),
  FV_('oranges', 'oranges', 'portakallar', 'fruit'),
  FV_('coconuts', 'coconuts', 'hindistan cevizleri', 'fruit'),
  FV_('tomatoes', 'tomatoes', 'domatesler', 'fruit'),
  FV_('broccoli', 'broccoli', 'brokoli', 'vegetable'),
  FV_('onions', 'onions', 'soğanlar', 'vegetable'),
  FV_('mushrooms', 'mushrooms', 'mantarlar', 'vegetable'),
  FV_('beans', 'green beans', 'taze fasulyeler', 'vegetable'),
  FV_('potatoes', 'potatoes', 'patatesler', 'vegetable'),
  FV_('corn', 'corn', 'mısır', 'vegetable'),
]
export const MARKET_LEARN: { pic: string; l: Line }[] = [
  { pic: 'grow/pear-tree', l: L('Pears grow on trees.', 'Armutlar ağaçta yetişir.') },
  { pic: 'grow/corn', l: L('Corn grows on plants.', 'Mısır bitkide yetişir.') },
  { pic: 'grow/onion', l: L('Onions grow in the ground.', 'Soğanlar toprağın altında yetişir.') },
  { pic: 'fv/pears', l: A('Pears are my favourite fruit.', 'Armut en sevdiğim meyve.') },
  { pic: 'fv/corn', l: A('Corn is my favourite vegetable.', 'Mısır en sevdiğim sebze.') },
  { pic: 'newold/banana-new', l: L('This banana is new and fresh. Yummy!', 'Bu muz yeni ve taze. Nefis!') },
  { pic: 'newold/banana-old', l: L('This banana is old. Yuck!', 'Bu muz eski (bayat). Iyy!') },
]
export const MT = {
  play: L('Fruit or vegetable? Where does it grow? Then go shopping!', 'Meyve mi sebze mi? Nerede yetişir? Sonra pazardan alışveriş yap!'),
  shop: L('Hello! What would you like?', 'Merhaba! Ne istersin?'),
  list: L('Look at your shopping list. Ask the seller!', 'Alışveriş listene bak. Satıcıdan iste!'),
}
const FRUIT_A = A("It's a fruit.", 'Bu bir meyve.')
const VEG_A = A("It's a vegetable.", 'Bu bir sebze.')
const KIND_Q = L('Is it a fruit or a vegetable?', 'Bu bir meyve mi, sebze mi?')
export const MARKET_PLAY: QA[] = [
  ...['pineapples', 'broccoli', 'peaches', 'mushrooms', 'potatoes'].map((id) => {
    const f = FV.find((x) => x.id === id)!
    return Q('k-' + id, 'fv/' + id, KIND_Q, f.kind === 'fruit' ? FRUIT_A : VEG_A, [f.kind === 'fruit' ? VEG_A.en : FRUIT_A.en])
  }),
  Q('g-pear', 'grow/pear-tree', L('Where do pears grow?', 'Armutlar nerede yetişir?'), A('Pears grow on trees.', 'Armutlar ağaçta yetişir.'), ['Pears grow in the ground.', 'Pears grow on plants.']),
  Q('g-onion', 'grow/onion', L('Where do onions grow?', 'Soğanlar nerede yetişir?'), A('Onions grow in the ground.', 'Soğanlar toprağın altında yetişir.'), ['Onions grow on trees.', 'Onions grow on plants.']),
  Q('g-tomato', 'grow/tomato', L('Where do tomatoes grow?', 'Domatesler nerede yetişir?'), A('Tomatoes grow on plants.', 'Domatesler bitkide yetişir.'), ['Tomatoes grow in the ground.', 'Tomatoes grow on trees.']),
  Q('g-coconut', 'grow/palm', L('Where do coconuts grow?', 'Hindistan cevizleri nerede yetişir?'), A('Coconuts grow on trees.', 'Hindistan cevizleri ağaçta yetişir.'), ['Coconuts grow on plants.', 'Coconuts grow in the ground.']),
]
/** shopping list: picture × number, she asks for it */
export const SHOP: { id: string; n: number; a: Line; wrong: string[] }[] = [
  { id: 'pears', n: 3, a: A('Can I have three pears, please?', 'Üç armut alabilir miyim, lütfen?'), wrong: ['Can I have two pears, please?', 'Can I have three peaches, please?'] },
  { id: 'oranges', n: 2, a: A('Can I have two oranges, please?', 'İki portakal alabilir miyim, lütfen?'), wrong: ['Can I have two onions, please?', 'Can I have four oranges, please?'] },
  { id: 'potatoes', n: 5, a: A('Can I have five potatoes, please?', 'Beş patates alabilir miyim, lütfen?'), wrong: ['Can I have five tomatoes, please?', 'Can I have four potatoes, please?'] },
  { id: 'mushrooms', n: 4, a: A('Can I have four mushrooms, please?', 'Dört mantar alabilir miyim, lütfen?'), wrong: ['Can I have four onions, please?', 'I have four mushrooms, please?'] },
]
SHOP.forEach((s) => s.wrong.forEach((w) => reg('alya', w)))
export const SHOP_HERE = L('Here you are!', 'Buyurun!')
export const SHOP_THANKS = A('Thank you very much!', 'Çok teşekkür ederim!')
export const MARKET_REMEMBER: QA[] = [
  Q('r-mine', 'fv/pineapples', L('Oh, a pineapple! Is it yours?', 'Aa, bir ananas! Senin mi?'), A("Yes, it's mine!", 'Evet, benim!'), ["Yes, it's my!", 'Yes, I am mine!']),
  Q('r-hungry', 'alya/hungry', L('How do you feel?', 'Nasıl hissediyorsun?'), A("I'm hungry.", 'Açım.'), ["I'm cold.", "I'm tired."]),
  Q('r-old', 'newold/banana-old', L('Is this banana new or old?', 'Bu muz yeni mi, eski mi?'), A("It's old. Yuck!", 'Eski. Iyy!'), ["It's new.", "It's old. Yummy!"]),
  Q('r-like', 'fv/peaches', L('Do you like peaches?', 'Şeftali sever misin?'), A('Yes, I do!', 'Evet, severim!'), ['Yes, I am!', 'Yes, it is!']),
  Q('r-col', 'fv/broccoli', L('What colour is the broccoli?', 'Brokoli ne renk?'), A("It's green.", 'Yeşil.'), ['Yes, it is.', "It's orange."]),
  Q('r-have', 'fv/corn', L('Have you got any corn?', 'Hiç mısırın var mı?'), A('Yes, I have.', 'Evet, var.'), ['Yes, I do.', 'Yes, I am.']),
]
export const MARKET_TALK: Talk[] = [
  Tk('t-fav', 'fv/pears', L("What's your favourite fruit?", 'En sevdiğin meyve hangisi?'), A('My favourite fruit is peaches.', 'En sevdiğim meyve şeftali.')),
  Tk('t-hungry', 'alya/hungry', L('Are you hungry?', 'Acıktın mı?'), A('Yes, I am. Can I have an apple, please?', 'Evet, acıktım. Bir elma alabilir miyim, lütfen?')),
  Tk('t-broc', 'fv/broccoli', L('Do you want some broccoli?', 'Biraz brokoli ister misin?'), A('No, thank you!', 'Hayır, teşekkür ederim!')),
  Tk('t-askveg', 'fv/corn', L('Ask me about my favourite vegetable!', 'Öğretmenine en sevdiği sebzeyi sor.'), A("What's your favourite vegetable?", 'En sevdiğin sebze hangisi?'), true),
  Tk('t-many', 'fv/oranges', L('How many fruits and vegetables do you eat every day?', 'Her gün kaç tane meyve ve sebze yiyorsun?'), A('I eat four every day.', 'Her gün dört tane yerim.')),
  Tk('t-askbuy', 'fv/pears', L('Ask the shop for three pears.', 'Pazarcıdan üç armut iste.'), A('Can I have three pears, please?', 'Üç armut alabilir miyim, lütfen?'), true),
  Tk('t-bag', 'newold/box-new', L('Is your bag new or old?', 'Çantan yeni mi, eski mi?'), A('My bag is new.', 'Çantam yeni.')),
]
export const MARKET_WRITE: WriteWord[] = [
  W('vegetable', 'sebze', 'veg[e]table'),
  W('broccoli', 'brokoli', 'bro[cc]oli'),
  W('pineapple', 'ananas', 'pin[e]apple'),
  W('favourite', 'en sevdiğim', 'favo[u]rite'),
  W('pear', 'armut', 'p[ea]r'),
  W('peach', 'şeftali', 'pea[ch]'),
  W('tomato', 'domates', 'tom[a]to'),
  W('mushroom', 'mantar', 'mu[sh]r[oo]m'),
]

// ------------------------------------------------------------------ 2 the lunchbox game
export const LT = {
  play: L('Roll the dice! What have you got?', 'Zarı at! Ne çıktı? Doğru cümleyi seç ve beslenme çantanı doldur.'),
  roll: L('Roll the dice!', 'Zarı at!'),
  full: A("Here's my lunchbox. Yummy!", 'İşte beslenme çantam. Nefis!'),
}
export const LUNCH_LEARN: { pic: string; l: Line }[] = [
  { pic: 'lunch/open', l: L('a lunchbox', 'beslenme çantası') },
  { pic: 'food/sandwich', l: L('a sandwich', 'sandviç') },
  { pic: 'lunch/bottle', l: L('a drink', 'içecek') },
  { pic: 'momo/wave', l: A("Hi, I'm Momo. I'm a monster.", 'Merhaba, ben Momo. Ben bir canavarım.') },
  { pic: 'momo/sandwich', l: A("Here's my sandwich. I've got a plane, a train and a go-kart in it. Yummy!", 'İşte sandviçim. İçinde bir uçak, bir tren ve bir go-kart var. Nefis!') },
  { pic: 'family/mum', l: A('This is my mum.', 'Bu benim annem.') },
  { pic: 'family/dad', l: A('This is my dad.', 'Bu benim babam.') },
  { pic: 'family/grandma', l: A('This is my grandma.', 'Bu benim anneannem.') },
  { pic: 'family/grandpa', l: A('This is my grandpa.', 'Bu benim dedem.') },
  { pic: 'lunch/closed', l: A('Sorry, no food.', 'Üzgünüm, yiyecek yok.') },
]
/** the faces of the lunchbox dice */
export const DICE: { id: string; pic: string; a: Line; wrong: string[] }[] = [
  { id: 'banana', pic: 'food/banana', a: A("I've got a banana!", 'Bir muzum var!'), wrong: ["I've got an apple!", 'Sorry, no food.'] },
  { id: 'apple', pic: 'food/apple', a: A("I've got an apple!", 'Bir elmam var!'), wrong: ["I've got a apple!", "I've got a pear!"] },
  { id: 'sandwich', pic: 'food/sandwich', a: A("I've got a sandwich!", 'Bir sandviçim var!'), wrong: ["I haven't got a sandwich!", "I've got a banana!"] },
  { id: 'pear', pic: 'fv/pears', a: A("I've got a pear!", 'Bir armudum var!'), wrong: ["I've got a peach!", "I've got an pear!"] },
  { id: 'juice', pic: 'obj/juice', a: A("I've got a drink!", 'Bir içeceğim var!'), wrong: ["I've got a sandwich!", 'Sorry, no food.'] },
  { id: 'none', pic: '', a: A('Sorry, no food.', 'Üzgünüm, yiyecek yok.'), wrong: ["I've got a banana!", "I've got a drink!"] },
]
DICE.forEach((d) => d.wrong.forEach((w) => reg('alya', w)))
export const LUNCH_REMEMBER: QA[] = [
  Q('l-mum', 'family/mum', L("Who's this?", 'Bu kim?'), A("It's my mum.", 'Bu benim annem.'), ["It's my dad.", "She's my."]),
  Q('l-grandpa', 'family/grandpa', L("Who's this?", 'Bu kim?'), A("It's my grandpa.", 'Bu benim dedem.'), ["It's my grandma.", "It's my mum."]),
  Q('l-has', 'momo/sandwich', L('What has Momo got in his sandwich?', 'Momo’nun sandviçinde ne var?'), A("He's got a train!", 'Bir treni var!'), ['He have got a train!', "She's got a train!"]),
  Q('l-old', 'newold/box-old', L('Is this lunchbox new?', 'Bu beslenme çantası yeni mi?'), A("No, it isn't. It's old.", 'Hayır, değil. Eski.'), ["Yes, it is. It's new.", "No, I don't."]),
  Q('l-thirsty', 'alya/thirsty', L('Are you thirsty?', 'Susadın mı?'), A('Yes, I am. Can I have some water, please?', 'Evet, susadım. Biraz su alabilir miyim, lütfen?'), ['Yes, I do. Can I have some water, please?', 'Yes, I have. Here you are.']),
  Q('l-whose', 'lunch/closed', L("Whose lunchbox is this? Is it Mia's?", 'Bu kimin beslenme çantası? Mia’nın mı?'), A("No, it isn't. It's mine!", 'Hayır, değil. Benim!'), ["No, it isn't. It's my!", "No, I'm not. It's me!"]),
]
export const LUNCH_TALK: Talk[] = [
  Tk('lt-box', 'lunch/open', L("What's in your lunchbox today?", 'Bugün beslenme çantanda ne var?'), A("I've got a sandwich, an apple and some juice.", 'Bir sandviçim, bir elmam ve biraz meyve suyum var.')),
  Tk('lt-brother', 'family/dad', L('Have you got a brother or a sister?', 'Erkek ya da kız kardeşin var mı?'), A("No, I haven't. Or: Yes, I have. I've got a brother.", 'Hayır, yok. Ya da: Evet, var. Bir erkek kardeşim var.')),
  Tk('lt-friend', 'friend/mia-apple', L("Who's your best friend?", 'En iyi arkadaşın kim?'), A('My best friend is Mia.', 'En iyi arkadaşım Mia.')),
  Tk('lt-askmum', 'family/mum', L('Ask your mum about her favourite fruit!', 'Annene en sevdiği meyveyi sor.'), A("Mum, what's your favourite fruit?", 'Anne, en sevdiğin meyve hangisi?'), true),
  Tk('lt-monster', 'momo/sandwich', L("Make a monster sandwich! What's in it?", 'Bir canavar sandviçi yap! İçinde ne var?'), A("I've got a ball, a doll and a car in it. Yummy!", 'İçinde bir top, bir oyuncak bebek ve bir araba var. Nefis!')),
  Tk('lt-new', 'newold/box-new', L('Is your lunchbox new or old?', 'Beslenme çantan yeni mi, eski mi?'), A('My lunchbox is new.', 'Beslenme çantam yeni.')),
  Tk('lt-askgrandma', 'family/grandma', L('Ask Grandma: how is she?', 'Anneannene nasıl olduğunu sor.'), A('Grandma, how are you?', 'Anneanne, nasılsın?'), true),
]
export const LUNCH_WRITE: WriteWord[] = [
  W('sandwich', 'sandviç', 'san[d]wi[ch]'),
  W('lunchbox', 'beslenme çantası', 'lun[ch]box'),
  W('monster', 'canavar', 'mon[s]ter'),
  W('grandma', 'anneanne', 'gra[n]dma'),
  W('grandpa', 'dede', 'gra[n]dpa'),
  W('water', 'su', 'wat[er]'),
  W('brother', 'erkek kardeş', 'bro[th]er'),
]

// ------------------------------------------------------------------ 3 my week
export interface Day extends Word {
  syl: string
}
const D = (w: string, tr: string, syl: string): Day => ({ ...word(w, tr), syl })
export const DAYS: Day[] = [
  D('Monday', 'pazartesi', 'Mon·day'),
  D('Tuesday', 'salı', 'Tues·day'),
  D('Wednesday', 'çarşamba', 'Wed·nes·day'),
  D('Thursday', 'perşembe', 'Thurs·day'),
  D('Friday', 'cuma', 'Fri·day'),
  D('Saturday', 'cumartesi', 'Sat·ur·day'),
  D('Sunday', 'pazar', 'Sun·day'),
]
export interface Act {
  id: string
  pic: string
  verb: string
  rest: string
  w: string
  tr: string
  trI: string
}
const ACT = (id: string, pic: string, verb: string, rest: string, tr: string, trI: string): Act => {
  const w = (verb + ' ' + rest).trim()
  reg('en', w)
  reg('tr', tr)
  return { id, pic, verb, rest, w, tr, trI }
}
export const ACTS: Act[] = [
  ACT('swim', 'act/swim', 'go', 'swimming', 'yüzmeye gitmek', 'yüzmeye giderim'),
  ACT('football', 'act/football', 'play', 'football', 'futbol oynamak', 'futbol oynarım'),
  ACT('games', 'act/games', 'play', 'computer games', 'bilgisayar oyunu oynamak', 'bilgisayar oyunu oynarım'),
  ACT('toys', 'act/toys', 'play', 'with toys', 'oyuncaklarla oynamak', 'oyuncaklarımla oynarım'),
  ACT('bike', 'act/bike', 'ride', 'my bike', 'bisiklete binmek', 'bisiklete binerim'),
  ACT('tv', 'act/tv', 'watch', 'TV', 'televizyon izlemek', 'televizyon izlerim'),
  ACT('sleep', 'act/sleep', 'sleep', '', 'uyumak', 'uyurum'),
  ACT('friends', 'act/friends', 'play', 'with friends', 'arkadaşlarla oynamak', 'arkadaşlarımla oynarım'),
  ACT('grandma', 'fam/grandma', 'visit', 'my grandma', 'anneanneyi ziyaret etmek', 'anneannemi ziyaret ederim'),
]
export const actById = (id: string) => ACTS.find((a) => a.id === id)!
const trDay: Record<string, string> = { Monday: 'Pazartesileri', Tuesday: 'Salıları', Wednesday: 'Çarşambaları', Thursday: 'Perşembeleri', Friday: 'Cumaları', Saturday: 'Cumartesileri', Sunday: 'Pazarları' }
/** "I go swimming on Mondays." (Alya) */
export const onDays = (a: Act, d: string): Line => A(`I ${a.w} on ${d}s.`, `${trDay[d]} ${a.trI}.`)
export const poemLine = (a: Act, d: string): Line => A(`On ${d}s I ${a.w}.`, `${trDay[d]} ${a.trI}.`)
DAYS.forEach((d) => ACTS.forEach((a) => poemLine(a, d.w)))
export const POEM_END = A("That's my perfect week!", 'İşte benim mükemmel haftam!')
export const POEM_TITLE = A('My perfect week', 'Benim mükemmel haftam')
export const WT = {
  order: L('Put the days in order! Start with Monday.', 'Günleri sıraya koy! Pazartesiden başla.'),
  verb: L('Go, play, ride or watch?', `${E('go')}, ${E('play')}, ${E('ride')} ya da ${E('watch')}? Hangisi doğru?`),
  plan: L('Look at the week. What does Alya say?', 'Haftaya bak. Alya ne diyor? Doğru cümleyi seç.'),
  poem: L('Make your poem! Choose for every day.', 'Kendi şiirini yaz! Her gün için ne yaptığını seç.'),
  read: L('Read your poem aloud!', 'Şiirini sesli oku!'),
  chant: L('Monday, Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday!', 'Pazartesi, salı, çarşamba, perşembe, cuma, cumartesi, pazar!'),
}
export const VERB_ACTS = ['swim', 'football', 'bike', 'tv', 'games', 'toys']
export const WEEK_PLAN: { act: string; day: string; wrongDay: string; wrongAct: string }[] = [
  { act: 'swim', day: 'Monday', wrongDay: 'Friday', wrongAct: 'football' },
  { act: 'football', day: 'Saturday', wrongDay: 'Sunday', wrongAct: 'swim' },
  { act: 'bike', day: 'Wednesday', wrongDay: 'Tuesday', wrongAct: 'tv' },
  { act: 'tv', day: 'Sunday', wrongDay: 'Saturday', wrongAct: 'games' },
  { act: 'games', day: 'Thursday', wrongDay: 'Tuesday', wrongAct: 'toys' },
]
WEEK_PLAN.forEach((p) => {
  onDays(actById(p.act), p.day)
  reg('alya', `I ${actById(p.act).w} on ${p.wrongDay}s.`)
  reg('alya', `I ${actById(p.wrongAct).w} on ${p.day}s.`)
})
export const WEEK_REMEMBER: QA[] = [
  Q('w-today', undefined, L('What day is it today?', 'Bugün günlerden ne?'), A('Today is Friday.', 'Bugün cuma.'), ['Today Friday.', 'It Friday is.'], 'Friday', '📅'),
  Q('w-when', 'act/football', L('When do you play football?', 'Ne zaman futbol oynarsın?'), A('On Saturdays.', 'Cumartesileri.'), ['In Saturdays.', 'At Saturdays.']),
  Q('w-school', 'act/sleep', L('Do you go to school on Sundays?', 'Pazar günleri okula gider misin?'), A("No, I don't!", 'Hayır, gitmem!'), ["No, I'm not!", "No, it isn't!"]),
  Q('w-visit', 'fam/grandma', L('What do you do on Sundays?', 'Pazar günleri ne yaparsın?'), A('I visit my grandma.', 'Anneannemi ziyaret ederim.'), ['I visits my grandma.', 'I am visit my grandma.']),
  Q('w-bike', 'newold/bike-new', L('Is your bike new?', 'Bisikletin yeni mi?'), A("Yes, it is. It's new!", 'Evet, yeni!'), ["Yes, I do. It's new!", "Yes, it is. It's old!"]),
  Q('w-thu', undefined, L('Thursday', 'perşembe'), A('Thursday', 'perşembe'), ['Tuesday', 'Today'], 'Listen! Which day?', '👂'),
]
export const WEEK_TALK: Talk[] = [
  Tk('wt-sat', 'act/friends', L('What do you do on Saturdays?', 'Cumartesileri ne yaparsın?'), A('I play with friends on Saturdays.', 'Cumartesileri arkadaşlarımla oynarım.')),
  Tk('wt-ask', 'act/tv', L('Ask me about my Saturdays!', 'Öğretmenine cumartesileri ne yaptığını sor.'), A('What do you do on Saturdays?', 'Cumartesileri ne yaparsın?'), true),
  Tk('wt-about', 'act/swim', L('I go swimming on Mondays. What about you?', 'Ben pazartesileri yüzmeye giderim. Ya sen?'), A('I play tennis on Mondays.', 'Ben pazartesileri tenis oynarım.')),
  Tk('wt-call', 'fam/call', L('Grandma is calling! Say hello.', 'Anneannen arıyor! Ona merhaba de.'), A('Hello, Grandma! How are you? See you on Sunday!', 'Merhaba anneanne! Nasılsın? Pazar günü görüşürüz!')),
  Tk('wt-fav', 'act/toys', L("What's your favourite day?", 'En sevdiğin gün hangisi?'), A('My favourite day is Saturday!', 'En sevdiğim gün cumartesi!')),
  Tk('wt-askbike', 'newold/bike-old', L('Ask me about my bike!', 'Öğretmenine bisikletinin yeni mi eski mi olduğunu sor.'), A('Is your bike new or old?', 'Bisikletin yeni mi, eski mi?'), true),
  Tk('wt-help', 'fam/salad', L('When do you help Mum in the kitchen?', 'Annene mutfakta ne zaman yardım edersin?'), A('I help Mum on Sundays.', 'Pazar günleri anneme yardım ederim.')),
]
export const WEEK_WRITE: WriteWord[] = [
  W('Wednesday', 'çarşamba', 'We[d]n[e]sday'),
  W('Tuesday', 'salı', 'T[ue]sday'),
  W('Thursday', 'perşembe', 'T[h]ursday'),
  W('Saturday', 'cumartesi', 'Sat[u]rday'),
  W('swimming', 'yüzme', 'swi[mm]ing'),
  W('football', 'futbol', 'f[oo]tba[ll]'),
  W('computer', 'bilgisayar', 'comp[u]ter'),
]

// ------------------------------------------------------------------ 4 we're lost
export const STORY: { pic: string; l: Line }[] = [
  { pic: 'story/lost', l: A("Where's the lake? We're lost!", 'Göl nerede? Kaybolduk!') },
  { pic: 'story/dontknow', l: A("I don't know.", 'Bilmiyorum.') },
  { pic: 'story/idea', l: A("I've got an idea!", 'Bir fikrim var!') },
  { pic: 'story/wait', l: A('What? Wait and see!', 'Ne? Bekle ve gör!') },
  { pic: 'story/nofun', l: A("This isn't much fun.", 'Bu hiç eğlenceli değil.') },
  { pic: 'story/come', l: A('Come with me!', 'Benimle gel!') },
  { pic: 'story/here', l: A('Here you are.', 'Buyur. (Al, bu senin.)') },
  { pic: 'mia/thanks', l: A('Thank you very much!', 'Çok teşekkür ederim!') },
  { pic: 'story/watch', l: A('Watch out!', 'Dikkat et!') },
  { pic: 'mia/fell', l: A('Are you OK?', 'İyi misin?') },
  { pic: 'story/yippee', l: A('Yippee!', 'Yaşasın!') },
  { pic: 'mia/lost', l: A("Now I'm lost!", 'Şimdi de ben kayboldum!') },
]
export const SAY_Q = L('What do you say?', 'Ne dersin?')
export const STORY_PLAY: QA[] = [
  Q('s-fell', 'mia/fell', SAY_Q, A('Are you OK?', 'İyi misin?'), ['Yippee!', 'Wait and see.'], 'Mia falls down.'),
  Q('s-here', 'story/here', SAY_Q, A('Here you are.', 'Buyur.'), ['Watch out!', "I don't know."], 'You give Mia an apple.'),
  Q('s-thanks', 'mia/thanks', SAY_Q, A('Thank you very much!', 'Çok teşekkür ederim!'), ['Come with me!', "We're lost!"], 'Mia gets an apple.'),
  Q('s-watch', 'story/watch', SAY_Q, A('Watch out!', 'Dikkat et!'), ['Here you are.', 'Thank you very much!'], 'A ball is coming!'),
  Q('s-lost', 'story/lost', SAY_Q, A("We're lost!", 'Kaybolduk!'), ["I've got an idea!", 'Yippee!'], "Where's the lake?"),
  Q('s-dk', 'story/dontknow', L("Where's the lake?", 'Göl nerede?'), A("I don't know.", 'Bilmiyorum.'), ["I don't no.", "I'm not know."], "You don't know."),
  Q('s-idea', 'story/idea', SAY_Q, A("I've got an idea!", 'Bir fikrim var!'), ["I've got a idea!", "I've an idea got!"], 'You think of a plan.'),
  Q('s-fun', 'story/nofun', SAY_Q, A("This isn't much fun.", 'Bu hiç eğlenceli değil.'), ['Yippee!', 'Come with me!'], 'You are bored.'),
  Q('s-come', 'story/come', SAY_Q, A('Come with me!', 'Benimle gel!'), ['Wait and see!', 'Are you OK?'], 'You know the way.'),
  Q('s-yip', 'story/yippee', SAY_Q, A('Yippee!', 'Yaşasın!'), ["This isn't much fun.", "I don't know."], 'You find the lake!'),
]
export const LOST_REMEMBER: QA[] = [
  Q('h-help', 'mia/lost', SAY_Q, A('Can you help me, please?', 'Bana yardım eder misin, lütfen?'), ['Can you help I, please?', 'Here you are, please?'], 'You need help.'),
  Q('h-again', 'story/dontknow', SAY_Q, A('Can you say it again, please?', 'Tekrar söyler misin, lütfen?'), ['Watch out!', 'Yippee!'], "You don't understand the teacher."),
  Q('h-feel', 'mia/lost', L('How does Mia feel?', 'Mia nasıl hissediyor?'), A("She's scared.", 'Korkuyor.'), ["He's scared.", "She's happy."]),
  Q('h-tired', 'alya/tired', L('Are you OK?', 'İyi misin?'), A("No, I'm not. I'm tired.", 'Hayır, iyi değilim. Yorgunum.'), ["No, I don't. I'm tired.", "Yes, I'm not."]),
  Q('h-duck', 'u/duck', L('Where is the duck?', 'Ördek nerede?'), A("It's in the mud.", 'Çamurun içinde.'), ["It's under the mud.", "It's on the mud is."], undefined, '🦆'),
  Q('h-where', 'story/lost', L("Where's the lake?", 'Göl nerede?'), A("I don't know. We're lost!", 'Bilmiyorum. Kaybolduk!'), ["It's my lake.", 'Yes, it is.']),
]
export const LOST_TALK: Talk[] = [
  Tk('lo-lost', 'mia/lost', L("You're lost in the park. What do you say?", 'Parkta kayboldun. Ne dersin?'), A("Excuse me. Can you help me, please? I'm lost.", 'Affedersiniz. Bana yardım eder misiniz, lütfen? Kayboldum.')),
  Tk('lo-fell', 'mia/fell', L('Your friend falls down. What do you say?', 'Arkadaşın düştü. Ne dersin?'), A('Are you OK? Come with me.', 'İyi misin? Benimle gel.')),
  Tk('lo-apple', 'story/here', L('Mum gives you an apple. What do you say?', 'Annen sana bir elma veriyor. Ne dersin?'), A('Thank you very much, Mum!', 'Çok teşekkür ederim, anne!')),
  Tk('lo-again', 'story/dontknow', L("You don't understand me. What do you say?", 'Öğretmenini anlamadın. Ne dersin?'), A('Can you say it again, please?', 'Tekrar söyler misin, lütfen?')),
  Tk('lo-asklake', 'story/lost', L("You can't find the lake. Ask me!", 'Gölü bulamıyorsun. Öğretmenine gölün nerede olduğunu sor.'), A("Where's the lake?", 'Göl nerede?'), true),
  Tk('lo-idea', 'story/idea', L("We're bored. Have you got an idea?", 'Sıkıldık. Bir fikrin var mı?'), A("Yes! I've got an idea! Let's play football!", 'Evet! Bir fikrim var! Hadi futbol oynayalım!')),
]
export const U_WORDS: Word[] = [word('duck', 'ördek'), word('mud', 'çamur'), word('jump', 'zıplamak'), word('sun', 'güneş'), word('bus', 'otobüs'), word('cup', 'fincan'), word('mum', 'anne'), word('bug', 'böcek'), word('drum', 'davul')]
/** the u-sound words that have a picture (public/assets/u) */
export const U_PICS = new Set(['duck', 'mud', 'sun', 'bus', 'cup', 'drum', 'bug'])
export const U_SENT = [
  { en: 'Mum jumps in the mud with the ducks.', tr: 'Annem ördeklerle çamurda zıplıyor.', pic: 'u/mud' },
  { en: 'The duck is in the sun.', tr: 'Ördek güneşte.', pic: 'u/duck' },
  { en: 'The bug is on the cup.', tr: 'Böcek fincanın üstünde.', pic: 'u/bug' },
].map((s) => (reg('en', s.en), reg('tr', s.tr), s))
export const LoT = {
  play: L('What do you say? Choose the right words.', 'Bu durumda ne dersin? Doğru cümleyi seç.'),
  u: L('Listen to the u sound: duck, mud, jump!', `${E('u')} sesini dinle: ${E('duck, mud, jump')}! Balonları sırayla patlat.`),
  train: L('Make the sentence!', 'Kelimeleri vagonlara koy ve cümleyi kur!'),
}
export const LOST_WRITE: WriteWord[] = [
  W('lake', 'göl', 'l[a]k[e]'),
  W('idea', 'fikir', 'i[d]ea'),
  W('lost', 'kayıp', 'l[o]st'),
  W('duck', 'ördek', 'du[ck]'),
  W('jump', 'zıplamak', 'j[u]mp'),
  W('thank', 'teşekkür', '[th]ank'),
]

// ------------------------------------------------------------------ 5 the basketball final
export const FT = {
  start: L("It's the final! Alya and Zoe. Answer right and score!", 'Final maçı başlıyor! Alya ile Zoe karşı karşıya. Doğru cevap ver, sayı at!'),
  q: ['First quarter!', 'Second quarter!', 'Third quarter!', 'Last quarter!'].map((x, i) => L(x, ['Birinci çeyrek!', 'İkinci çeyrek!', 'Üçüncü çeyrek!', 'Son çeyrek!'][i])),
  score: L('Two points for Alya!', 'Alya’ya iki sayı!'),
  miss: L('Oh no! Zoe scores!', 'Eyvah! Zoe sayı attı!'),
  win: L('Alya wins! You are the champion!', 'Alya kazandı! Şampiyon sensin!'),
  lose: L('Good game! Zoe wins this time. Try again!', 'Güzel maçtı! Bu sefer Zoe kazandı. Tekrar dene!'),
  say: L('Say it! Then shoot!', 'Sesli söyle! Sonra atışı yap!'),
}
export const SPELLS: Spell[] = [
  S('Wednesday', ['Wensday', 'Wendesday'], 'çarşamba'),
  S('vegetable', ['vegtable', 'vegetabel'], 'sebze'),
  S('broccoli', ['brocoli', 'brocolli'], 'brokoli'),
  S('swimming', ['swiming', 'swimmimg'], 'yüzme'),
  S('Thursday', ['Thurday', 'Tursday'], 'perşembe'),
  S('pineapple', ['pinapple', 'pineaple'], 'ananas'),
  S('tomatoes', ['tomatos', 'tomatoess'], 'domatesler'),
  S('favourite', ['favourit', 'favoruite'], 'en sevdiğim'),
]
const SWIM_Q = Q('f-swim', 'act/swim', L('What do you do on Mondays?', 'Pazartesileri ne yaparsın?'), A('I go swimming on Mondays.', 'Pazartesileri yüzmeye giderim.'), ['I play swimming on Mondays.', 'I go swimming in Mondays.'])
const DICE_Q = Q('f-dice', 'food/banana', LT.roll, DICE[0].a, DICE[0].wrong)
/** the four quarters: questions from each place, mixed with old patterns */
export const FINAL_Q: QA[][] = [
  [MARKET_PLAY[0], MARKET_PLAY[6], MARKET_REMEMBER[0], MARKET_REMEMBER[3]],
  [LUNCH_REMEMBER[2], LUNCH_REMEMBER[0], DICE_Q, LUNCH_REMEMBER[4]],
  [WEEK_REMEMBER[1], WEEK_REMEMBER[2], WEEK_REMEMBER[4], SWIM_Q],
  [STORY_PLAY[0], STORY_PLAY[3], LOST_REMEMBER[0], MARKET_REMEMBER[2]],
]
export const FINAL_TALK: Talk[] = [MARKET_TALK[0], LUNCH_TALK[0], WEEK_TALK[0], LOST_TALK[1]]
