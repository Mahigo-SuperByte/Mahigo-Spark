import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyFeedbackToWeights,
  createInitialSparkCore,
  extractMemoriesFromPrompt,
  generateOfflineResponse,
  inspectTokens,
  learnFromOnlineDocument,
  retrieveRelevantMemories,
  semanticKnowledgeSearch,
  summarizeDocumentLocally,
  trainOnText,
} from './sparkCore';
import { cosineSimilarity, embedSentence, predictNextTokens } from './neuralNet';
import { detectEmotion } from './emotion';
import { extractHtmlAppsFromText, isSafeHttpUrl, parseInlineMarkdown, parseMarkdownBlocks } from './markdown';
import { buildSparkHtmlApp, detectHtmlAppRequest } from './appBuilder';
import type { MemoryItem } from '../types';

test('tokenizer assigns IDs and grows vocabulary dynamically on training', () => {
  const core = createInitialSparkCore();
  const initialSize = core.idToToken.length;

  const { nextCore, newTokens, tokenCount } = trainOnText(core, 'Quantumphotonics drives nextgen optics');
  assert.ok(tokenCount >= 4);
  assert.ok(newTokens.includes('quantumphotonics'));
  assert.ok(nextCore.idToToken.length > initialSize);
  assert.equal(nextCore.interactionCount, 1);

  const inspected = inspectTokens('quantumphotonics optics', nextCore);
  assert.equal(inspected[0].isNew, false);
  assert.ok(inspected[0].id >= initialSize);

  const afterCode = trainOnText(nextCore, 'Built a calculator.\n```html\n<button data-x="1">click</button>\n```');
  assert.equal(afterCode.nextCore.tokenWeights['<'], undefined);
  assert.equal(afterCode.nextCore.tokenWeights['>'], undefined);
});

test('feedback updates learned token weights deterministically', () => {
  const core = createInitialSparkCore();
  const { nextCore } = trainOnText(core, 'nintendo develops classic games');
  const before = nextCore.tokenWeights['nintendo'];

  const boosted = applyFeedbackToWeights(nextCore, 'nintendo develops classic games', 'up');
  assert.ok(boosted.tokenWeights['nintendo'] >= before);
  assert.equal(boosted.positiveFeedbackCount, 1);

  const reduced = applyFeedbackToWeights(boosted, 'nintendo develops classic games', 'down');
  assert.ok(reduced.tokenWeights['nintendo'] < boosted.tokenWeights['nintendo']);
  assert.equal(reduced.negativeFeedbackCount, 1);
});

test('memory extraction and weighted retrieval work across personal and factual prompts', () => {
  const extracted = extractMemoriesFromPrompt('Please remember that my favorite game studio is Nintendo.');
  assert.equal(extracted.length, 1);
  assert.match(extracted[0].content, /Nintendo/i);

  const intro = extractMemoriesFromPrompt('My name is Rafi and I live in Dhaka');
  assert.ok(intro.some((m) => m.content.includes('Rafi')));
  assert.ok(intro.some((m) => m.content.includes('Dhaka')));

  const core = createInitialSparkCore();
  const memories: MemoryItem[] = [
    { id: '1', content: 'User likes Nintendo Zelda games', category: 'preference', createdAt: 1, updatedAt: 1, weight: 0.8 },
    { id: '2', content: 'User prefers dark mode UI', category: 'preference', createdAt: 2, updatedAt: 2, weight: 0.8 },
  ];
  const ranked = retrieveRelevantMemories('Tell me about Nintendo', memories, core, 2);
  assert.equal(ranked[0].id, '1');
});

test('offline knowledge answers Bangladesh, Nintendo, math, and HTML app requests accurately', () => {
  const core = createInitialSparkCore();
  const bd = generateOfflineResponse('What is Bangladesh?', core, [], []);
  assert.match(bd, /South Asia/i);
  assert.match(bd, /Dhaka/i);

  const nintendo = generateOfflineResponse('What is Nintendo?', core, [], []);
  assert.match(nintendo, /Japanese video game developer/i);
  assert.match(nintendo, /Kyoto/i);

  const math = generateOfflineResponse('What is 24 * 5?', core, [], []);
  assert.match(math, /120/);

  const htmlReply = generateOfflineResponse('Create an HTML calculator app', core, [], []);
  const apps = extractHtmlAppsFromText(htmlReply);
  assert.equal(apps.length, 1);
  assert.match(apps[0].title, /Calculator/i);
});

test('emotion detection classifies key user emotional cues', () => {
  assert.equal(detectEmotion('I am so frustrated because this bug will not go away').cue, 'frustrated');
  assert.equal(detectEmotion('Yay! I am so excited we finished!!').cue, 'excited');
  assert.equal(detectEmotion('I feel really sad and lonely today').cue, 'sad');
  assert.equal(detectEmotion('Thank you so much for your help!').cue, 'grateful');
  assert.equal(detectEmotion('What is Bangladesh?').cue, 'curious');
});

test('document summarizer extracts key sentences and topics locally', () => {
  const doc = [
    'Bangladesh is a vibrant country in South Asia with Dhaka as its capital city.',
    'The Sundarbans mangrove forest lies in the southwest region and supports diverse wildlife.',
    'Bengali is the official language spoken by millions of people across the nation.',
    'Technology and software engineering have grown rapidly in Dhaka over recent years.',
  ].join(' ');
  const summary = summarizeDocumentLocally(doc, 'bangladesh.txt');
  assert.match(summary, /Instant Summary of bangladesh\.txt/);
  assert.match(summary, /Bangladesh/i);
});

test('markdown parser blocks unsafe links and detects HTML apps cleanly', () => {
  assert.equal(isSafeHttpUrl('https://example.com'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);

  const inline = parseInlineMarkdown('Visit [Docs](https://example.com) and [Bad](javascript:alert(1))');
  const linkToken = inline.find((t) => t.type === 'link');
  assert.ok(linkToken && linkToken.url === 'https://example.com');

  const blocks = parseMarkdownBlocks('Hello\n```html\n<!doctype html><html><body>Hi</body></html>\n```');
  assert.equal(blocks.length, 2);
  assert.equal(blocks[1].type, 'code');
  if (blocks[1].type === 'code') {
    assert.equal(blocks[1].isHtmlApp, true);
  }
});

test('dense neural embeddings produce high cosine similarity for related terms and trigram softmax predictions', () => {
  const v1 = embedSentence(['nintendo', 'japanese', 'game', 'developer']);
  const v2 = embedSentence(['nintendo', 'game', 'developers']);
  const v3 = embedSentence(['photosynthesis', 'chlorophyll', 'oxygen']);
  assert.ok(cosineSimilarity(v1, v2) > cosineSimilarity(v1, v3));

  const core = createInitialSparkCore();
  const trained = trainOnText(core, 'quantum engine predicts crisp next tokens. quantum engine predicts fast next tokens.');
  const preds = predictNextTokens('engine', 'quantum', trained.nextCore.transitions, trained.nextCore.trigrams, 3);
  assert.ok(preds.length > 0);
  assert.equal(preds[0].token, 'predicts');
  const probSum = preds.reduce((sum, p) => sum + p.probability, 0);
  assert.ok(probSum > 0.99 && probSum <= 1.01, `Expected softmax probabilities to sum near 1, got ${probSum}`);
});

test('learning from online documents stores verified facts for offline semantic recall', () => {
  const core = createInitialSparkCore();
  const learned = learnFromOnlineDocument(core, {
    title: 'Tokyo',
    summary: 'Tokyo is the capital and largest city of Japan, located on Honshu island.',
    url: 'https://en.wikipedia.org/wiki/Tokyo',
    sourceName: 'Wikipedia (EN)',
  });
  assert.equal(learned.nextCore.learnedDocuments.length, 1);

  const recalled = generateOfflineResponse('What is Tokyo?', learned.nextCore, [], []);
  assert.match(recalled, /capital and largest city of Japan/i);

  const matches = semanticKnowledgeSearch('capital city of Japan', learned.nextCore, 3);
  assert.ok(matches.some((m) => m.title === 'Tokyo'));
});

test('app builder generates tailored apps instead of defaulting everything to Spark Tasks', () => {
  assert.equal(detectHtmlAppRequest('Create a snake game'), true);
  assert.equal(buildSparkHtmlApp('Create a snake game').title, 'Spark Snake');
  assert.equal(buildSparkHtmlApp('Build a tic tac toe game').title, 'Spark Tic-Tac-Toe');
  assert.equal(buildSparkHtmlApp('Make a flappy bird game').title, 'Flappy Spark');
  assert.equal(buildSparkHtmlApp('Create a memory match game').title, 'Spark Memory Match');
  assert.equal(buildSparkHtmlApp('Create a music piano app').title, 'Spark Piano Synth');
  assert.equal(buildSparkHtmlApp('Build a notes app').title, 'Spark Notes Pad');
  assert.equal(buildSparkHtmlApp('Create a quiz app').title, 'Spark Quiz Challenge');
  assert.equal(buildSparkHtmlApp('Create a budget expense tracker').title, 'Spark Budget Tracker');
  assert.equal(buildSparkHtmlApp('Build a unit converter').title, 'Spark Unit Converter');
  assert.equal(buildSparkHtmlApp('Make a dice roller').title, 'Spark Dice & Coin');
  assert.equal(buildSparkHtmlApp('Create a task list app').title, 'Spark Tasks');

  const website = buildSparkHtmlApp('Create a portfolio website for Mahigo');
  assert.equal(website.title.includes('Spark Tasks'), false);
  assert.match(website.code, /Mahigo/i);

  const custom = buildSparkHtmlApp('Create an app for space recipes');
  assert.equal(custom.title.includes('Spark Tasks'), false);
  assert.match(custom.title, /Space Recipes/i);
  assert.match(custom.code, /Space Recipes/i);
});

