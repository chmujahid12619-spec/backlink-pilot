// config.js — Load and validate YAML config

import { readFileSync, existsSync } from 'fs';
import { parse } from 'yaml';

const CONFIG_FILES = ['config.yaml', 'config.yml', 'backlink-pilot.yaml'];

export async function loadConfig(customPath) {
  let configPath = customPath;

  if (!configPath) {
    for (const file of CONFIG_FILES) {
      if (existsSync(file)) {
        configPath = file;
        break;
      }
    }
  }

  if (!configPath || !existsSync(configPath)) {
    console.error('❌ No config file found. Create config.yaml (see config.example.yaml)');
    process.exit(1);
  }

  let config;
  try {
    config = parse(readFileSync(configPath, 'utf-8'));
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`Unable to parse config file "${configPath}": ${detail}`, { cause: error });
  }

  if (!config || typeof config !== 'object' || Array.isArray(config)) {
    throw new Error('Configuration must be a YAML mapping.');
  }

  const required = ['product.name', 'product.url', 'product.description', 'product.email'];
  for (const path of required) {
    const value = path.split('.').reduce((current, key) => current?.[key], config);
    if (typeof value !== 'string' || !value.trim()) {
      throw new Error(`Missing or invalid required config: ${path}`);
    }
  }

  let productUrl;
  try {
    productUrl = new URL(config.product.url);
  } catch {
    throw new Error('product.url must be an absolute HTTP(S) URL.');
  }
  if (!['http:', 'https:'].includes(productUrl.protocol)) {
    throw new Error('product.url must use HTTP or HTTPS.');
  }

  return config;
}

export function utmUrl(config, source) {
  const base = config.utm?.base_url || config.product.url;

  let url;
  try {
    url = new URL(base);
  } catch {
    throw new Error('UTM base URL must be an absolute HTTP(S) URL.');
  }
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('UTM base URL must use HTTP or HTTPS.');
  }

  // Validate even when tracking is disabled, but preserve the exact configured URL.
  if (config.utm?.enabled === false) return base;

  // URLSearchParams safely encodes values and preserves existing query/hash data.
  url.searchParams.set('utm_source', String(source ?? 'unknown'));
  url.searchParams.set('utm_medium', String(config.utm?.medium || 'directory'));
  url.searchParams.set('utm_campaign', String(config.utm?.campaign || 'backlink'));
  return url.toString();
}
