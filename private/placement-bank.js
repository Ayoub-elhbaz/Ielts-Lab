// IELTS Lab — Placement test question bank.
// Lives in /private so the static file server never serves it (answer key inside).
// Every question has `options` and a numeric `answer` (index into options).

const TFNG = ['True', 'False', 'Not Given'];

export const GRAMMAR = [
  { id: 'g1',  level: 'A2', q: 'She ___ to the gym every morning before work.', options: ['goes', 'go', 'going', 'is go'], answer: 0 },
  { id: 'g2',  level: 'A2', q: 'I am very ___ in learning about different cultures.', options: ['interesting', 'interested', 'interest', 'interests'], answer: 1 },
  { id: 'g3',  level: 'A2', q: 'If it ___ tomorrow, we will stay at home.', options: ['will rain', 'rains', 'rained', 'is raining'], answer: 1 },
  { id: 'g4',  level: 'B1', q: 'I have lived in this city ___ 2019.', options: ['for', 'since', 'from', 'during'], answer: 1 },
  { id: 'g5',  level: 'B1', q: 'The report ___ by the committee last week.', options: ['was approved', 'approved', 'has approved', 'is approving'], answer: 0 },
  { id: 'g6',  level: 'B1', q: 'He asked me where ___.', options: ['did I live', 'I lived', 'do I live', 'I live to'], answer: 1 },
  { id: 'g7',  level: 'B1', q: 'She suggested ___ a taxi because it was raining.', options: ['to take', 'taking', 'take', 'took'], answer: 1 },
  { id: 'g8',  level: 'B1', q: 'The more you practise, ___ you become.', options: ['the better', 'better', 'the best', 'more good'], answer: 0 },
  { id: 'g9',  level: 'B1', q: 'Many students find it hard to ___ a balance between work and study.', options: ['make', 'do', 'strike', 'put'], answer: 2 },
  { id: 'g10', level: 'B1', q: 'The government plans to ___ new laws to reduce pollution.', options: ['make out', 'bring in', 'take up', 'set off'], answer: 1 },
  { id: 'g11', level: 'B2', q: 'I wish I ___ more time to prepare for the exam.', options: ['have', 'had', 'would have', 'having'], answer: 1 },
  { id: 'g12', level: 'B2', q: 'If she ___ harder, she would have passed the test.', options: ['studied', 'had studied', 'would study', 'has studied'], answer: 1 },
  { id: 'g13', level: 'B2', q: 'By the time we arrived, the film ___.', options: ['already started', 'has already started', 'had already started', 'was already starting'], answer: 2 },
  { id: 'g14', level: 'B2', q: 'Not only ___ the exam, but she also won a scholarship.', options: ['she passed', 'did she pass', 'she did pass', 'passed she'], answer: 1 },
  { id: 'g15', level: 'B2', q: 'The manager, ___ decision it was, refused to comment.', options: ['that', 'whose', 'who', 'which'], answer: 1 },
  { id: 'g16', level: 'B2', q: 'Despite ___ hard, he failed to meet the deadline.', options: ['he worked', 'of working', 'working', 'to work'], answer: 2 },
  { id: 'g17', level: 'B2', q: 'The number of students taking IELTS ___ risen steadily.', options: ['have', 'has', 'are', 'were'], answer: 1 },
  { id: 'g18', level: 'B2', q: 'Increased exercise can have a positive ___ on mental health.', options: ['affect', 'effect', 'affection', 'effective'], answer: 1 },
  { id: 'g19', level: 'B2', q: 'The city’s population has grown ___ over the past decade.', options: ['considerably', 'considerate', 'considering', 'consideration'], answer: 0 },
  { id: 'g20', level: 'B2', q: 'Rising prices have ___ many families to cut back on spending.', options: ['forced', 'made', 'allowed', 'suggested'], answer: 0 },
  { id: 'g21', level: 'B2', q: 'The new policy was met with widespread ___ from local residents.', options: ['opposite', 'opposition', 'oppose', 'opposing'], answer: 1 },
  { id: 'g22', level: 'C1', q: 'Had I known about the delay, I ___ earlier.', options: ['would leave', 'would have left', 'will have left', 'had left'], answer: 1 },
  { id: 'g23', level: 'C1', q: 'It is essential that every applicant ___ a valid passport.', options: ['has', 'have', 'must to have', 'will having'], answer: 1 },
  { id: 'g24', level: 'C1', q: 'Rarely ___ such a persuasive argument.', options: ['I have heard', 'have I heard', 'I heard', 'did I heard'], answer: 1 },
  { id: 'g25', level: 'C1', q: 'Her argument was so ___ that even her critics were convinced.', options: ['compulsory', 'compelled', 'compelling', 'compulsive'], answer: 2 },
  { id: 'g26', level: 'C1', q: 'The findings are consistent ___ earlier research on the topic.', options: ['to', 'with', 'for', 'by'], answer: 1 },
];

export const READING = {
  title: 'The Rise of Vertical Farming',
  passage: [
    'Vertical farming — growing crops in stacked layers inside controlled indoor environments — has moved from experimental idea to commercial reality in the past fifteen years. The concept was popularised in 1999 by Dickson Despommier, a professor at Columbia University, whose students calculated that rooftop gardens alone could never feed a city the size of New York. Their proposal was a multi-storey building in which plants would grow without soil, using water enriched with nutrients, and artificial light.',
    'Supporters point to several advantages. Because the crops are grown indoors, they are not affected by drought, frost or flooding, and farms can operate all year round. Vertical farms also use far less water than traditional agriculture — some systems recycle their water and need up to 95 per cent less than a field of the same crop. In addition, because they can be built inside or near cities, food travels a much shorter distance to reach shoppers, which reduces transport costs and keeps leaves fresher.',
    'However, the industry faces serious challenges. The greatest of these is energy. LED lighting and climate control consume large amounts of electricity, and unless that electricity comes from renewable sources, the environmental benefit of saving water may be cancelled out by higher carbon emissions. Building the farms is also expensive, and several well-funded companies have closed in recent years after failing to reach profitability. For this reason, most vertical farms currently concentrate on high-value crops such as salad leaves, herbs and strawberries, which sell for enough to cover costs. Staple foods such as wheat and rice, which provide most of the world’s calories, remain unsuitable because they need more light and space and sell at low prices.',
    'Despite these obstacles, researchers remain cautiously optimistic. Advances in cheaper, more efficient lighting and the falling cost of solar and wind power could make the economics more attractive. Many experts now see vertical farming not as a replacement for conventional farms but as a complement to them, particularly in regions with harsh climates or limited farmland, where fresh produce is otherwise imported at great cost.',
  ],
  groups: [
    { instruction: 'Do the following statements agree with the information in the passage? Choose True, False or Not Given.', ids: ['r1', 'r2', 'r3', 'r4', 'r5', 'r6'] },
    { instruction: 'Choose the correct answer.', ids: ['r7', 'r8', 'r9', 'r10'] },
  ],
  questions: [
    { id: 'r1',  q: 'Despommier’s students concluded that rooftop gardens could not provide enough food for New York.', options: TFNG, answer: 0 },
    { id: 'r2',  q: 'The first commercial vertical farm opened in 1999.', options: TFNG, answer: 2 },
    { id: 'r3',  q: 'All vertical farming systems use up to 95 per cent less water than traditional farming.', options: TFNG, answer: 1 },
    { id: 'r4',  q: 'Vertical farms are less affected by weather than outdoor farms.', options: TFNG, answer: 0 },
    { id: 'r5',  q: 'Several vertical farming companies have failed financially.', options: TFNG, answer: 0 },
    { id: 'r6',  q: 'Wheat is currently grown on most vertical farms.', options: TFNG, answer: 1 },
    { id: 'r7',  q: 'What does the writer say is the greatest challenge for vertical farms?', options: ['The cost of water', 'The need for large amounts of electricity', 'Pests in indoor environments', 'A shortage of skilled workers'], answer: 1 },
    { id: 'r8',  q: 'Why do most vertical farms grow high-value crops?', options: ['They are easier to grow than staple foods', 'Customers prefer them to other crops', 'Their prices are high enough to cover costs', 'They need no artificial light'], answer: 2 },
    { id: 'r9',  q: 'According to the passage, building vertical farms near cities helps to', options: ['increase the price of vegetables', 'reduce the distance food travels', 'remove the need for imports entirely', 'remove the need for lighting'], answer: 1 },
    { id: 'r10', q: 'What is the writer’s attitude to the future of vertical farming?', options: ['Strongly pessimistic', 'Completely certain of success', 'Cautiously hopeful', 'Indifferent'], answer: 2 },
  ],
};

export const WRITING_PROMPTS = [
  {
    id: 'w1',
    prompt: 'Some people believe that children should start learning a foreign language at primary school. Others think it is better to wait until secondary school.\n\nDiscuss both views and give your own opinion.',
  },
  {
    id: 'w2',
    prompt: 'In many countries, more and more people are choosing to work from home instead of going to an office.\n\nDo the advantages of this trend outweigh the disadvantages?',
  },
  {
    id: 'w3',
    prompt: 'Some people think that governments should spend money on public transport rather than building new roads.\n\nTo what extent do you agree or disagree?',
  },
];

// ── Public view (answers stripped) ───────────────────────────────────────────
const strip = ({ answer, ...rest }) => rest;

export function publicTest(writingPrompt) {
  return {
    grammar: GRAMMAR.map(strip),
    reading: { ...READING, questions: READING.questions.map(strip) },
    writing: { id: writingPrompt.id, prompt: writingPrompt.prompt, minWords: 150 },
  };
}

// ── Band conversion tables ───────────────────────────────────────────────────
export function grammarBand(correct, total) {
  const p = total ? correct / total : 0;
  const table = [[0.92, 8.0], [0.85, 7.5], [0.77, 7.0], [0.69, 6.5], [0.60, 6.0], [0.50, 5.5], [0.42, 5.0], [0.33, 4.5], [0.25, 4.0]];
  for (const [min, band] of table) if (p >= min) return band;
  return 3.5;
}

export function readingBand(correct, total) {
  const p = total ? correct / total : 0;
  const table = [[1.0, 8.0], [0.9, 7.0], [0.8, 6.5], [0.7, 6.0], [0.6, 5.5], [0.5, 5.0], [0.4, 4.5], [0.3, 4.0], [0.2, 3.5]];
  for (const [min, band] of table) if (p >= min) return band;
  return 3.0;
}
