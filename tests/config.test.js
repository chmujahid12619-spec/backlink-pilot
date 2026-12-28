import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { utmUrl } from '../src/config.js';

describe('utmUrl', () => {
  it('appends default UTM params', () => {
    const config = { product: { url: 'https://example.com' } };
    assert.equal(
      utmUrl(config, 'testsite'),
      'https://example.com/?utm_source=testsite&utm_medium=directory&utm_campaign=backlink',
    );
  });

  it('uses configured base URL and campaign values', () => {
    const config = {
      product: { url: 'https://example.com' },
      utm: { base_url: 'https://custom.com', medium: 'social', campaign: 'launch' },
    };
    assert.equal(
      utmUrl(config, 'twitter'),
      'https://custom.com/?utm_source=twitter&utm_medium=social&utm_campaign=launch',
    );
  });

  it('preserves existing query parameters and fragments', () => {
    const config = { product: { url: 'https://example.com/pricing?ref=home#plans' } };
    const result = new URL(utmUrl(config, 'directory'));
    assert.equal(result.searchParams.get('ref'), 'home');
    assert.equal(result.searchParams.get('utm_source'), 'directory');
    assert.equal(result.hash, '#plans');
  });

  it('encodes UTM values and replaces existing UTM keys', () => {
    const config = {
      product: { url: 'https://example.com/?utm_source=old' },
      utm: { medium: 'community listing', campaign: 'launch & grow' },
    };
    const result = new URL(utmUrl(config, 'site name & category'));
    assert.equal(result.searchParams.get('utm_source'), 'site name & category');
    assert.equal(result.searchParams.get('utm_medium'), 'community listing');
    assert.equal(result.searchParams.get('utm_campaign'), 'launch & grow');
    assert.equal(result.searchParams.getAll('utm_source').length, 1);
  });

  it('returns the configured URL unchanged when tracking is disabled', () => {
    const base = 'https://example.com/path?ref=direct#pricing';
    assert.equal(
      utmUrl({ product: { url: base }, utm: { enabled: false } }, 'ignored'),
      base,
    );
  });

  it('rejects non-HTTP URL schemes', () => {
    assert.throws(
      () => utmUrl({ product: { url: 'javascript:alert(1)' } }, 'source'),
      /HTTP or HTTPS/,
    );
    assert.throws(
      () => utmUrl({
        product: { url: 'https://example.com' },
        utm: { enabled: false, base_url: 'javascript:alert(1)' },
      }, 'source'),
      /HTTP or HTTPS/,
    );
  });
});
