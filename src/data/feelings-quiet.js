// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HOW THE QUIET LINES ARE SAID (data/quiet.js, and the hero's own short ones in the campaigns): nobody in them says what they feel,
// so the words are no guide to the face. By who says it and the first words of the line; data/feelings.js asks here first.

const BY = {
  sad: {
    YOU: ['It is his. Vexis', 'You lost her at the same', 'It is cold', 'You left somebody out', 'He taught me to hold', 'Ilsa said there were two', 'The day Vael found her', 'I keep losing my place', 'He hates this soup', 'Nobody came', 'I know. So was I',
      'You didn\'t tell them', 'So it was luck', 'It was Ilsa', 'That was not your job', 'I have to go. I will', 'You were on the ship', 'She did not put her guard', 'She looked at the transport', 'After.', 'One was who they had', 'I read three of them', 'Nobody would hear them', 'In his hand', 'It should be yours'], 'SERA QUILL': ['Did you have a chip', 'No. You wear it'], 'COMMANDER SEXTON': ['He had his back to me', 'I had a chip', 'Yes, General'],
    'MASTER VAEL': ['Habit.', 'He took it too sweet', 'Because if nobody', 'Yes.', 'It always is'], 'ILSA VENN': ['The night I opened', 'And if we come back'], 'TARN ODO': ['Did she count'],
    NELL: ['He was scared'], TAVI: ['So I said it was me', 'You said that last time'], BRAKKA: ['You slept in your first'], BRISK: ['Two hours, brother', 'I nearly did', 'And then the door'], 'SGT. VANT': ['I have had somebody'], 'GENERAL KAST': ['It was a kind thing', 'There were four hundred', 'The fourth.'],
  },
  warm: {
    TAVI: ['...You came back', 'Then I\'ll think of a better'],
    YOU: ['Not on this one. I will', 'I said I would', 'Next to me, then', 'Keep thinking', 'And here I am', 'We can mend a step', 'Count it anyway', 'Two.', 'He\'s flying behind us', 'Nobody\'s going anywhere', 'You first', 'Give it here', 'No more of that, General', 'You have my word', 'Come on, Rook', 'He told me. He still pours'],
    PELL: ['Then we call him', 'Then we know who'], 'ILSA VENN': ['Steps. I was six', 'One.'], 'TARN ODO': ['Then sit, and start', 'Two.'], 'THE ARMORER': ['He will ask me', 'He hates every soup', 'Sleep an hour'], NELL: ['Do it till'],
    BRAKKA: ['I came.', 'Then be late', 'Get some sleep'], 'SGT. VANT': ['I know. I would still'], 'GENERAL KAST': ['I told you I chose', 'Go and get your brother'],
  },
  wry: { TAVI: ['That\'s a job', 'You said it twice', 'It was somebody', 'I still haven', 'I\'m still thinking'], YOU: ['Knight, mostly','That is my star chart', 'Teach the early class', 'He can hear you', 'It\'s a bucket'], PELL: ['It is the back of'], 'ILSA VENN': ['Two hundred and eleven', '...That is cruel'], BRAKKA: ['Leave the dent'], 'SGT. VANT': ['Nine seconds'] },
  angry: { 'SERA QUILL': ['That was my master', 'That is my master', 'Where did you find it'] },
  worried: { YOU: ['He\'s stopped asking', 'Your hands are shaking', 'And when he does not'], NELL: ['It\'s too quiet', 'Is my father'], BRISK: ['It is cold in here'] },
};
export function quietFeeling(who, say){ for (const f in BY) if ((BY[f][who] || []).some(w => say.startsWith(w))) return f; return null; }
