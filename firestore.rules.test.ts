import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rulesText = fs.readFileSync(new URL('./firestore.rules', import.meta.url), 'utf8');
const blueprint = JSON.parse(fs.readFileSync(new URL('./firebase-blueprint.json', import.meta.url), 'utf8'));

test('firestore.rules enforces Eight Pillars baseline primitives', () => {
  assert.match(rulesText, /rules_version\s*=\s*'2'/);
  assert.match(rulesText, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
  assert.match(rulesText, /function hasValidManagerPin\(data\)/);
  assert.match(rulesText, /function hasValidStaffOrManagerPin\(data\)/);
  assert.match(rulesText, /data\.managerPin == '19800'/);
  assert.match(rulesText, /data\.managerPin in \['19800', '1234'\]/);
  assert.equal(rulesText.includes("'2014'"), false);
  assert.match(rulesText, /function isValidId\(id\)/);
  assert.match(rulesText, /incoming\(\)\.createdAt\s*==\s*request\.time/);
  assert.match(rulesText, /incoming\(\)\.updatedAt\s*==\s*request\.time/);
});

test('every blueprint Firestore collection has a dedicated match block in firestore.rules', () => {
  const paths = Object.keys(blueprint.firestore);
  assert.ok(paths.length >= 7);
  for (const colPath of paths) {
    const colName = colPath.split('/')[1];
    assert.ok(
      rulesText.includes(`match /${colName}/{`),
      `Missing match block for collection ${colName}`
    );
  }
});

test('clothing sections and Dirty Dozen security assertions reject shadow updates, legacy food slugs, and tampering', () => {
  assert.equal(/match \/bookings\/\{bookingId\}[\s\S]*allow list:\s*if\s*true;/.test(rulesText), false);
  assert.match(rulesText, /'mens-casual-formal'/);
  assert.match(rulesText, /'womens-ethnic-sarees'/);
  assert.equal(rulesText.includes("'chocolate'"), false);
  assert.equal(rulesText.includes("'grains'"), false);
  assert.match(rulesText, /isValidCustomProduct/);
  assert.match(rulesText, /isValidProductOverride/);
  assert.match(rulesText, /isValidSiteSettings/);
  assert.match(rulesText, /isValidLiveDeal/);
  assert.match(rulesText, /isValidBooking/);
  assert.match(rulesText, /isValidSizesList/);
  assert.match(rulesText, /affectedKeys\(\)\.hasOnly/);
  assert.match(rulesText, /existing\(\)\.status != 'Completed'/);
  assert.match(rulesText, /incoming\(\)\.deleted == true/);
  assert.match(rulesText, /affectedKeys\(\)\.hasOnly\(\['deleted', 'managerPin', 'updatedAt'\]\)/);
  assert.match(rulesText, /match \/admins\/\{userId\}[\s\S]*allow update: if false;/);
});

test('firestore.rules validates mall live contact gate and protects customerEmail immutability', () => {
  assert.match(rulesText, /'mallPhone'/);
  assert.match(rulesText, /'mallEmail'/);
  assert.match(rulesText, /'mallAddress'/);
  assert.match(rulesText, /'isLiveEmailEnabled'/);
  assert.match(rulesText, /data\.isLiveEmailEnabled is bool/);
  assert.match(rulesText, /'customerEmail'/);
  assert.match(rulesText, /'emailNotificationStatus'/);
  assert.match(rulesText, /'simulated_queued'/);
  assert.match(rulesText, /'live_sent'/);
  assert.match(rulesText, /'live_failed'/);
  assert.match(rulesText, /!\('customerEmail' in existing\(\)\) \|\| incoming\(\)\.customerEmail == existing\(\)\.customerEmail/);
  assert.equal(/affectedKeys\(\)\.hasOnly\(\[[^\]]*'customerEmail'[^\]]*\]\)/.test(rulesText), false);
});

