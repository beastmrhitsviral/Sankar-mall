import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { HERO_IMAGE } from './catalog.ts';
import {
  HERO_IMAGE_MAX_RETRIES,
  buildHeroRetryUrl,
  isHeroImageWarmed,
  warmHeroImage,
} from './heroImage.ts';

describe('heroImage helpers', () => {
  it('uses a canonical public asset path for HERO_IMAGE', () => {
    assert.equal(HERO_IMAGE, '/assets/images/shankar_fashion_hero.jpg');
    assert.equal(HERO_IMAGE.startsWith('/src/'), false);
  });

  it('builds retry URLs cleanly across attempts and query strings', () => {
    assert.equal(
      buildHeroRetryUrl('/assets/images/shankar_fashion_hero.jpg', 0),
      '/assets/images/shankar_fashion_hero.jpg'
    );
    assert.equal(
      buildHeroRetryUrl('/assets/images/shankar_fashion_hero.jpg', 1),
      '/assets/images/shankar_fashion_hero.jpg?r=1'
    );
    assert.equal(
      buildHeroRetryUrl('/assets/images/shankar_fashion_hero.jpg?v=2', 2),
      '/assets/images/shankar_fashion_hero.jpg?v=2&r=2'
    );
    assert.equal(buildHeroRetryUrl('   ', 1), '');
    assert.equal(HERO_IMAGE_MAX_RETRIES, 3);
  });

  it('safely no-ops warmHeroImage outside the browser', () => {
    assert.doesNotThrow(() => warmHeroImage(HERO_IMAGE));
    assert.equal(isHeroImageWarmed(HERO_IMAGE), false);
  });
});
