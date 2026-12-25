import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanContent, fallbackContent, requestContent, validContent } from '../src/lib/content.js';

test('repair a single long blank but reject ambiguous questions', () => {
  const fixed = cleanContent('bluff', { prompt: 'Les chats ont _____ pattes.', answer: 'QUATRE' });
  assert.equal(fixed.prompt, 'Les chats ont ___ pattes.');
  assert.ok(validContent('bluff', fixed));
  assert.equal(validContent('bluff', { ...fixed, prompt: '___ et ___' }), false);
  const quiz = fallbackContent('trivia');
  const first = quiz.questions[0];
  assert.equal(validContent('trivia', { questions: [first, first, first] }), false);
  quiz.questions[0] = { ...first, options: ['A', ' a ', 'B', 'C'] };
  assert.equal(validContent('trivia', quiz), false);
  assert.equal(validContent('taboo', { word: 'Ciel', forbidden: ['a','b','c','d','CIEL'] }), false);
  assert.equal(validContent('spectrum', { left: 'Happy', right: 'happy ' }), false);
});

test('rhyme pool excludes seed and duplicates before checking minimum size', () => {
  const pool = fallbackContent('rhymes', 'en');
  const data = cleanContent('rhymes', { ...pool, valid: [...pool.valid, ' light ', 'night'] });
  assert.deepEqual(data, pool);
  assert.equal(validContent('rhymes', cleanContent('rhymes', { seed: 'A', valid: Array(16).fill('B') })), false);
});

test('every content route survives invalid responses in both languages', async () => {
  for (const language of ['en', 'fr']) {
    for (const type of 'trivia mime-word pictionary-word jumble taboo punchline survey prompt bluff spectrum rhymes'.split(' ')) {
      const data = await requestContent('/api/' + type, {}, { language, fetcher: async () => Response.json({}) });
      assert.ok(data.fallback && validContent(type, data), language + type);
    }
  }
});
