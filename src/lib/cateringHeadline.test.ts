import assert from 'node:assert/strict';
import test from 'node:test';
import {
  FOOD_WORD_COLORS,
  getFoodWordColor,
  splitCateringHeadline,
} from './cateringHeadline';

test('splits default catering headline at Counters so upper words stay white+steaming and lower words start at Counters', () => {
  const result = splitCateringHeadline(
    'Live Catering Counters & Wedding Buffets in Hours.'
  );
  assert.deepEqual(result.upperWords, ['Live', 'Catering']);
  assert.deepEqual(result.lowerWords, [
    'Counters',
    '&',
    'Wedding',
    'Buffets',
    'in',
    'Hours.',
  ]);
});

test('splits older Firestore catering headline at counters as well', () => {
  const result = splitCateringHeadline(
    'Book live catering counters & wedding buffets in minutes.'
  );
  assert.deepEqual(result.upperWords, ['Book', 'live', 'catering']);
  assert.deepEqual(result.lowerWords, [
    'counters',
    '&',
    'wedding',
    'buffets',
    'in',
    'minutes.',
  ]);
});

test('handles empty, single-word, and generic headlines gracefully', () => {
  const empty = splitCateringHeadline('   ');
  assert.ok(empty.upperWords.length > 0);
  assert.ok(empty.lowerWords.length > 0);

  const single = splitCateringHeadline('Catering');
  assert.deepEqual(single.upperWords, ['Catering']);
  assert.deepEqual(single.lowerWords, []);

  const generic = splitCateringHeadline('Royal Indian Food Made Fresh Today');
  assert.ok(generic.upperWords.length >= 1);
  assert.ok(generic.lowerWords.length >= 1);
  assert.equal(
    generic.upperWords.length + generic.lowerWords.length,
    6
  );
});

test('assigns distinct appetizing food colors across lower headline words', () => {
  const lower = ['Counters', '&', 'Wedding', 'Buffets', 'in', 'Hours.'];
  const colors = lower.map((word, idx) => getFoodWordColor(word, idx));
  assert.equal(colors.length, lower.length);
  for (const color of colors) {
    assert.ok(color.startsWith('#'), `Expected hex color, got ${color}`);
  }
  const uniqueColors = new Set(colors);
  assert.ok(uniqueColors.size >= 4, 'Lower words should have varied food colors');
  assert.ok(FOOD_WORD_COLORS.length >= 6);
});
