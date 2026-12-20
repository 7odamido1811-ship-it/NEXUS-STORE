const fs = require("fs");

const update = JSON.parse(fs.readFileSync("update.json", "utf8"));
const rate = Number(update.pricing?.usdToEgp || 50.0);
const markups = Array.isArray(update.pricing?.tierMarkupEgp)
  ? update.pricing.tierMarkupEgp
  : [5, 10, 15, 20];
const maxPrice = Number(update.pricing?.maxPriceEgp || 600);
const roundTo = Number(update.pricing?.roundTo || 5);

const roundDownToCap = (val) => Math.min(Math.round(val / roundTo) * roundTo, maxPrice);

const giftText = "+ هدية نقاط/أولوية شحن";

// [name, category, currency, method: 'id' | 'code', inputLabel, tiers: [[label, usd], ...]]
const catalog50 = [
  // باتل رويال وشوتر (ID)
  ["PUBG Mobile", "باتل رويال", "UC", "id", "معرّف اللاعب (Player ID)", [["60 UC", 0.99], ["120 UC", 1.99], ["300 UC", 4.99], ["600 UC", 9.99]]],
  ["Free Fire", "باتل رويال", "Diamonds", "id", "معرّف اللاعب (Player ID)", [["100 Diamonds", 0.99], ["210 Diamonds", 1.99], ["310 Diamonds", 2.99], ["520 Diamonds", 4.99]]],
  ["Call of Duty Mobile", "شوتر", "CP", "id", "معرّف اللاعب (UID)", [["80 CP", 0.99], ["240 CP", 2.99], ["420 CP", 4.99], ["880 CP", 9.99]]],
  ["Blood Strike", "باتل رويال", "Gold", "id", "معرّف اللاعب (Player ID)", [["100 Gold", 0.99], ["300 Gold", 2.99], ["500 Gold", 4.99], ["1050 Gold", 9.99]]],
  ["Arena Breakout", "شوتر", "Bonds", "id", "معرّف اللاعب (Player ID)", [["60 Bonds", 0.99], ["310 Bonds", 4.99], ["630 Bonds", 9.99], ["950 Bonds", 11.49]]],
  ["PUBG New State", "باتل رويال", "NC", "id", "معرّف الحساب (Account ID)", [["300 NC", 0.99], ["1500 NC", 4.99], ["3000 NC", 9.99], ["3600 NC", 11.49]]],
  ["Farlight 84", "باتل رويال", "Diamonds", "id", "معرّف اللاعب (Player ID)", [["80 Diamonds", 0.99], ["240 Diamonds", 2.99], ["450 Diamonds", 4.99], ["900 Diamonds", 9.99]]],
  ["Sausage Man", "باتل رويال", "Candies", "id", "معرّف اللاعب (Player ID)", [["60 Candies", 0.99], ["300 Candies", 4.99], ["600 Candies", 9.99], ["700 Candies", 11.49]]],
  ["Standoff 2", "شوتر", "Gold", "id", "معرّف اللاعب (Player ID)", [["100 Gold", 1.49], ["250 Gold", 3.49], ["500 Gold", 6.49], ["800 Gold", 9.99]]],
  ["Critical Ops", "شوتر", "Credits", "id", "معرّف اللاعب (ID)", [["100 Credits", 0.99], ["300 Credits", 2.99], ["600 Credits", 4.99], ["1200 Credits", 9.99]]],

  // كورة ورياضة (ID)
  ["eFootball", "كورة", "Coins", "id", "معرّف Konami / اللاعب (ID)", [["130 Coins", 0.99], ["300 Coins", 2.99], ["550 Coins", 4.99], ["1040 Coins", 9.99]]],
  ["EA FC Mobile", "كورة", "FC Points", "id", "معرّف اللاعب (Player ID)", [["100 FC Points", 0.99], ["250 FC Points", 2.49], ["500 FC Points", 4.99], ["1050 FC Points", 9.99]]],
  ["Dream League Soccer", "كورة", "Gems", "id", "معرّف الحساب (ID)", [["100 Gems", 1.49], ["300 Gems", 3.99], ["600 Gems", 6.99], ["1000 Gems", 9.99]]],
  ["8 Ball Pool", "رياضة", "Cash/Coins", "id", "معرّف اللاعب (Unique ID)", [["25 Cash", 0.99], ["110 Cash", 2.99], ["250 Cash", 4.99], ["560 Cash", 9.99]]],
  ["Carrom Pool", "رياضة", "Gems", "id", "معرّف اللاعب (Unique ID)", [["100 Gems", 0.99], ["300 Gems", 2.99], ["600 Gems", 4.99], ["1200 Gems", 9.99]]],
  ["Ludo Star", "ألعاب متنوعة", "Gems", "id", "معرّف اللاعب (Player ID)", [["100 Gems", 0.99], ["300 Gems", 2.99], ["650 Gems", 4.99], ["1400 Gems", 9.99]]],
  ["Yalla Ludo", "ألعاب متنوعة", "Diamonds", "id", "معرّف اللاعب (User ID)", [["100 Diamonds", 0.99], ["500 Diamonds", 2.99], ["1000 Diamonds", 4.99], ["2000 Diamonds", 9.99]]],
  ["Jawaker", "ألعاب متنوعة", "Tokens", "id", "رقم اللاعب (Player ID)", [["5000 Tokens", 0.99], ["15000 Tokens", 2.99], ["30000 Tokens", 4.99], ["60000 Tokens", 9.99]]],

  // MOBA وحروب واستراتيجية (ID)
  ["Mobile Legends", "ألعاب حروب", "Diamonds", "id", "User ID + (Zone ID)", [["86 Diamonds", 1.49], ["172 Diamonds", 2.99], ["344 Diamonds", 5.99], ["706 Diamonds", 10.99]]],
  ["Brawl Stars", "ألعاب حروب", "Gems", "id", "Player Tag (#...)", [["30 Gems", 1.99], ["80 Gems", 4.99], ["120 Gems", 6.99], ["170 Gems", 9.99]]],
  ["Clash Royale", "استراتيجية", "Gems", "id", "Player Tag (#...)", [["80 Gems", 0.99], ["250 Gems", 2.99], ["500 Gems", 4.99], ["1200 Gems", 9.99]]],
  ["Clash of Clans", "استراتيجية", "Gems", "id", "Player Tag (#...)", [["80 Gems", 0.99], ["250 Gems", 2.99], ["500 Gems", 4.99], ["1200 Gems", 9.99]]],
  ["Squad Busters", "ألعاب حروب", "Coins", "id", "Player Tag (#...)", [["10000 Coins", 0.99], ["50000 Coins", 4.99], ["100000 Coins", 9.99], ["120000 Coins", 11.49]]],
  ["Honor of Kings", "ألعاب حروب", "Tokens", "id", "معرّف اللاعب (UID)", [["80 Tokens", 0.99], ["240 Tokens", 2.99], ["400 Tokens", 4.99], ["830 Tokens", 9.99]]],
  ["Wild Rift", "ألعاب حروب", "Wild Cores", "id", "Riot ID (Name#Tag)", [["425 Cores", 4.99], ["1000 Cores", 9.99], ["1200 Cores", 11.49], ["1500 Cores", 11.49]]],
  ["Lords Mobile", "استراتيجية", "Diamonds", "id", "معرّف IGG ID", [["95 Diamonds", 0.99], ["285 Diamonds", 2.99], ["475 Diamonds", 4.99], ["950 Diamonds", 9.99]]],
  ["Rise of Kingdoms", "استراتيجية", "Gems", "id", "Governor ID", [["100 Gems", 0.99], ["300 Gems", 2.99], ["500 Gems", 4.99], ["1050 Gems", 9.99]]],
  ["Whiteout Survival", "استراتيجية", "Frost Star", "id", "Player ID", [["99 Frost Star", 0.99], ["499 Frost Star", 4.99], ["999 Frost Star", 9.99], ["1100 Frost Star", 10.99]]],

  // أنمي وRPG (ID)
  ["Genshin Impact", "أنمي وRPG", "Genesis", "id", "UID + السيرفر", [["60 Genesis", 0.99], ["180 Genesis", 2.99], ["300 Genesis", 4.99], ["500 Genesis", 8.99]]],
  ["Honkai Star Rail", "أنمي وRPG", "Oneiric", "id", "UID + السيرفر", [["60 Shards", 0.99], ["180 Shards", 2.99], ["300 Shards", 4.99], ["500 Shards", 8.99]]],
  ["Zenless Zone Zero", "أنمي وRPG", "Monochrome", "id", "UID + السيرفر", [["60 Mono", 0.99], ["300 Mono", 4.99], ["500 Mono", 8.99], ["600 Mono", 9.99]]],
  ["Wuthering Waves", "أنمي وRPG", "Lunites", "id", "UID + السيرفر", [["60 Lunites", 0.99], ["300 Lunites", 4.99], ["600 Lunites", 9.99], ["650 Lunites", 10.99]]],
  ["Identity V", "أنمي وRPG", "Echoes", "id", "ID + السيرفر", [["60 Echoes", 0.99], ["185 Echoes", 2.99], ["305 Echoes", 4.99], ["690 Echoes", 9.99]]],
  ["Solo Leveling Arise", "أنمي وRPG", "Diamonds", "id", "Member Code (ID)", [["100 Diamonds", 0.99], ["300 Diamonds", 2.99], ["500 Diamonds", 4.99], ["1000 Diamonds", 9.99]]],

  // تطبيقات لايف وشات (ID)
  ["TikTok Coins", "تطبيقات ولايف", "Coins", "id", "اسم المستخدم (@username)", [["70 Coins", 0.99], ["210 Coins", 2.99], ["350 Coins", 4.99], ["700 Coins", 9.99]]],
  ["BIGO Live", "تطبيقات ولايف", "Diamonds", "id", "BIGO ID", [["42 Diamonds", 0.99], ["126 Diamonds", 2.99], ["210 Diamonds", 4.99], ["420 Diamonds", 9.99]]],
  ["Likee", "تطبيقات ولايف", "Diamonds", "id", "Likee ID", [["100 Diamonds", 1.99], ["250 Diamonds", 4.99], ["500 Diamonds", 9.99], ["550 Diamonds", 10.99]]],

  // ألعاب وبطاقات شحن بالكود (Redeem Code)
  ["Roblox", "بطاقات وأكواد", "Robux", "code", "يُرسل كود شحن (Redeem Code)", [["80 Robux", 0.99], ["240 Robux", 2.99], ["400 Robux", 4.99], ["800 Robux", 9.99]]],
  ["Valorant", "بطاقات وأكواد", "VP", "code", "يُرسل كود Riot VP", [["125 VP", 1.49], ["250 VP", 2.99], ["475 VP", 4.99], ["1000 VP", 9.99]]],
  ["Fortnite", "بطاقات وأكواد", "V-Bucks", "code", "يُرسل كود V-Bucks", [["1000 V-Bucks", 8.99], ["500 V-Bucks", 4.99], ["100 V-Bucks", 1.99], ["1200 V-Bucks", 10.99]]],
  ["Minecraft", "بطاقات وأكواد", "Minecoins", "code", "يُرسل كود Minecoins", [["320 Coins", 1.99], ["960 Coins", 5.99], ["1720 Coins", 9.99], ["2000 Coins", 11.49]]],
  ["Steam Gift Card", "بطاقات وأكواد", "USD", "code", "يُرسل كود Steam Wallet", [["$2 Card", 2.00], ["$5 Card", 5.00], ["$8 Card", 8.00], ["$10 Card", 10.00]]],
  ["PlayStation PSN", "بطاقات وأكواد", "USD", "code", "يُرسل كود PSN", [["$2 Card", 2.00], ["$5 Card", 5.00], ["$10 Card", 10.00], ["$11 Card", 11.00]]],
  ["Xbox Gift Card", "بطاقات وأكواد", "USD", "code", "يُرسل كود Xbox", [["$2 Card", 2.00], ["$5 Card", 5.00], ["$10 Card", 10.00], ["$11 Card", 11.00]]],
  ["Google Play Card", "بطاقات وأكواد", "USD", "code", "يُرسل كود Google Play", [["$2 Card", 2.00], ["$5 Card", 5.00], ["$10 Card", 10.00], ["$11 Card", 11.00]]],
  ["Apple / iTunes", "بطاقات وأكواد", "USD", "code", "يُرسل كود App Store", [["$2 Card", 2.00], ["$5 Card", 5.00], ["$10 Card", 10.00], ["$11 Card", 11.00]]],
  ["Razer Gold", "بطاقات وأكواد", "USD", "code", "يُرسل كود Razer Gold PIN", [["$1 PIN", 1.00], ["$2 PIN", 2.00], ["$5 PIN", 5.00], ["$10 PIN", 10.00]]],
  ["Nintendo eShop", "بطاقات وأكواد", "USD", "code", "يُرسل كود Nintendo", [["$5 Card", 5.00], ["$10 Card", 10.00], ["$11 Card", 11.00], ["$2 Card", 2.00]]],
  ["Discord Nitro", "بطاقات وأكواد", "Nitro", "code", "يُرسل رابط/كود هدية Discord", [["Nitro Basic 1M", 2.99], ["Boost 1M", 4.99], ["Nitro 1M", 9.99], ["Basic 3M", 8.99]]],
  ["EA App / Origin", "بطاقات وأكواد", "USD", "code", "يُرسل كود EA Gift Card", [["$5 Card", 5.00], ["$10 Card", 10.00], ["$11 Card", 11.00], ["$2 Card", 2.00]]]
];

const games = catalog50.map(([name, category, currency, method, inputLabel, tiers], i) => ({
  id: `game-${i + 1}`,
  name,
  category,
  currency,
  method,
  inputLabel,
  gift: giftText,
  packages: tiers.map(([label, usd], idx) => {
    const markup = Number(markups[idx] ?? markups[markups.length - 1] ?? 10);
    const price = roundDownToCap(usd * rate + markup);
    return { label, usd, price };
  })
}));

fs.writeFileSync("catalog.json", JSON.stringify({ games }, null, 2), "utf8");
const maxSeen = Math.max(...games.flatMap((g) => g.packages.map((p) => p.price)));
console.log(`Generated ${games.length} popular games. Max price: ${maxSeen} EGP`);