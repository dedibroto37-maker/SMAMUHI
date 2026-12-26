import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LOGO_MAX_LENGTH,
  resolveSchoolLogo,
  validateLogoUrl,
} from './logo';
import { SCHOOL_ASSETS } from '../types/kesiswaan';

test('accepts empty logo string and falls back to default emblem', () => {
  assert.deepEqual(validateLogoUrl(''), { valid: true });
  assert.deepEqual(validateLogoUrl('   '), { valid: true });
  assert.equal(resolveSchoolLogo(''), SCHOOL_ASSETS.emblem);
  assert.equal(resolveSchoolLogo(undefined), SCHOOL_ASSETS.emblem);
});

test('accepts valid HTTPS URLs and local asset paths', () => {
  const httpsUrl = 'https://smamuh1su.sch.id/assets/logo.png';
  assert.equal(validateLogoUrl(httpsUrl).valid, true);
  assert.equal(resolveSchoolLogo(httpsUrl), httpsUrl);

  const assetPath = '/src/assets/images/school_emblem_badge_1798243249153.jpg';
  assert.equal(validateLogoUrl(assetPath).valid, true);
  assert.equal(resolveSchoolLogo(assetPath), assetPath);
});

test('accepts compact base64 PNG/JPEG/WebP data URLs', () => {
  const png = 'data:image/png;base64,iVBORw0KGgo=';
  const jpg = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';
  const webp = 'data:image/webp;base64,UklGRh4AAABXRUJQ';
  assert.equal(validateLogoUrl(png).valid, true);
  assert.equal(validateLogoUrl(jpg).valid, true);
  assert.equal(validateLogoUrl(webp).valid, true);
  assert.equal(resolveSchoolLogo(webp), webp);
});

test('rejects unsafe or invalid schemes and falls back safely', () => {
  const badValues = [
    'javascript:alert(1)',
    'http://insecure.example.com/logo.png',
    'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
    'https://example.com/has space.png',
    'not-a-url',
  ];
  for (const val of badValues) {
    assert.equal(validateLogoUrl(val).valid, false, `Expected invalid: ${val}`);
    assert.equal(resolveSchoolLogo(val), SCHOOL_ASSETS.emblem);
  }
});

test('rejects oversized data URLs exceeding LOGO_MAX_LENGTH', () => {
  const oversized = `data:image/webp;base64,${'A'.repeat(LOGO_MAX_LENGTH)}`;
  assert.equal(validateLogoUrl(oversized).valid, false);
  assert.equal(resolveSchoolLogo(oversized), SCHOOL_ASSETS.emblem);
});
