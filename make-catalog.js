const fs = require("fs");

const categoryMap = {
  "PUBG Mobile": "\u0628\u0627\u062a\u0644 \u0631\u0648\u064a\u0627\u0644",
  "Free Fire": "\u0628\u0627\u062a\u0644 \u0631\u0648\u064a\u0627\u0644",
  "Call of Duty Mobile": "\u0634\u0648\u062a\u0631",
  "Roblox": "\u0623\u0644\u0639\u0627\u0628 \u0645\u062a\u0646\u0648\u0639\u0629",
  "Valorant": "\u0634\u0648\u062a\u0631",
  "eFootball": "\u0643\u0648\u0631\u0629",
  "Genshin Impact": "\u0623\u0646\u0645\u064a \u0648RPG",
  "Mobile Legends": "\u0623\u0644\u0639\u0627\u0628 \u062d\u0631\u0648\u0628",
  "Brawl Stars": "\u0623\u0644\u0639\u0627\u0628 \u062d\u0631\u0648\u0628",
  "EA FC Mobile": "\u0643\u0648\u0631\u0629",
  "Clash Royale": "\u0627\u0633\u062a\u0631\u0627\u062a\u064a\u062c\u064a\u0629",
  "Clash of Clans": "\u0627\u0633\u062a\u0631\u0627\u062a\u064a\u062c\u064a\u0629"
};

const base = [
  ["PUBG Mobile", "UC", 50],
  ["Free Fire", "Diamonds", 50],
  ["Call of Duty Mobile", "CP", 60],
  ["Roblox", "Robux", 80],
  ["Valorant", "VP", 125],
  ["eFootball", "Coins", 100],
  ["Genshin Impact", "Genesis", 60],
  ["Mobile Legends", "Diamonds", 50],
  ["Brawl Stars", "Gems", 30],
  ["EA FC Mobile", "FC Points", 100],
  ["Clash Royale", "Gems", 80],
  ["Clash of Clans", "Gems", 80]
];

const giftText = "+ \u0647\u062f\u064a\u0629 \u0646\u0642\u0627\u0637/\u0625\u0637\u0627\u0631 \u0628\u0633\u064a\u0637\u0629";

const games = Array.from({ length: 100 }, (_, i) => {
  const [name, currency, unit] = base[i % base.length];
  const mult = 1 + (i % 7) * 0.12;
  return {
    id: `game-${i + 1}`,
    name: i < base.length ? name : `${name} #${i + 1}`,
    category: categoryMap[name] || "\u0623\u0644\u0639\u0627\u0628 \u0645\u062a\u0646\u0648\u0639\u0629",
    currency,
    gift: giftText,
    packages: [
      { label: `${unit} \u0628\u0627\u0642\u0629 \u0635\u063a\u064a\u0631\u0629`, price: Math.round(65 * mult) },
      { label: `${unit * 2} \u0628\u0627\u0642\u0629 \u0645\u062a\u0648\u0633\u0637\u0629`, price: Math.round(125 * mult) },
      { label: `${unit * 5} \u0628\u0627\u0642\u0629 \u0643\u0628\u064a\u0631\u0629`, price: Math.round(300 * mult) },
      { label: `${unit * 12} \u0628\u0627\u0642\u0629 VIP`, price: Math.round(690 * mult) }
    ]
  };
});

fs.writeFileSync("catalog.json", JSON.stringify({ games }, null, 2), "utf8");
console.log("OK:", games.length);
