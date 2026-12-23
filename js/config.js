const recipient = 'Neelam', sender = 'Stellan', year = 2026;
const light = Math.min(innerWidth, innerHeight) < 650 || navigator.hardwareConcurrency <= 4;

export const config = {
  recipient, sender, year, light,
  headline: ['Merry Christmas,', recipient + '!'],
  subtitle: ['A little Christmas magic,', 'all the way from Ningbo, China.'],
  audio: { path: 'assets/audio/christmas-piano.mp3', volume: 0.33 },
  time: { fly: 4, dust: 8, handoff: 10.5, star: 12.4, lit: 21.46, title: 22, subtitle: 30, finale: 34.96, end: 35 },
  colors: { bg: 0x061528, champagneGold: 0xffd966, deepGreen: 0x092d1e, accentRed: 0x9e182b },
  particles: { count: light ? 1700 : 2800, dustCount: light ? 2650 : 4800 },
  snow: { count: light ? 850 : 1650, range: 70, speed: 4.5, sizeBase: 0.16, sizeVar: 0.1 },
  letter: [
    `Dear ${recipient},`,
    'Christmas is almost here, and I wanted to make a little something just for you.',
    'It’s been such a pleasure getting to know you and working with you over the past few months.',
    'Thank you for your patience, your kindness and all the little moments that have made me smile.',
    'Who would have thought that a little pink strap would lead to so many conversations and so much laughter?',
    'I hope this Christmas brings you plenty of time to relax, enjoy a good cuppa, eat lots of chocolate and make happy memories with your family.',
    'Wishing you and your loved ones a Christmas filled with warmth, laughter and happiness.',
    `May ${year+1} bring you good health, wonderful surprises and plenty of reasons to smile.`,
    'Merry Christmas and Happy New Year!',
    'Warmest wishes from Ningbo,',
    sender
  ],
  surprises: [
    ['A little Christmas break for you ☕',
     'A cuppa for now, and some chocolate for later.',
     'Even early birds deserve a little Christmas lie-in!'],
    ['A little sunshine from Ningbo',
     'Just in case it’s raining again in the UK!',
     'Although, knowing you, a little rain would never stop you. 😊'],
    ['On the same wavelength ✨',
     'Who would have thought that a little pink reflective strap could bring two people thousands of miles apart together on the same project?',
     'Thank you for your patience, your kindness and all the laughs along the way.',
     `Here’s to more bright ideas in ${year+1}!`]
  ],
  clues: [
    'Something warm is waiting for you among the presents.',
    'A little piece of British weather is hiding in the tree.',
    'Look for a colour we both know very well.'
  ],
  reward: [
    'You found them all! ✨',
    'Do you remember that little quote you liked?',
    "Sometimes, the reason you see kindness in others is because there's so much of it in you.",
    `I still think that's true, ${recipient}.`,
    'I hope this little surprise has brought a smile to your face.',
    'Merry Christmas! 🎄',
    `— ${sender}`
  ]
};
