const { randomUUID } = require('node:crypto');
const { get, put, BlobPreconditionFailedError } = require('@vercel/blob');

const berlinDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' });

function pathname() {
  const environment = process.env.VERCEL_ENV === 'production'
    ? 'production'
    : process.env.VERCEL_DEPLOYMENT_ID || 'development';
  return 'shop-editor/v1/' + environment + '.json';
}

async function readSettings() {
  const result = await get(pathname(), { access: 'private', useCache: false });
  if (!result) return { overrides: {}, etag: null };
  return {
    overrides: await new Response(result.stream).json(),
    etag: result.blob.etag
  };
}

function effectiveSettings(product, overrides) {
  const saved = overrides[product.slug];
  return {
    visible: saved?.visible ?? true,
    cents: saved?.cents ?? product.baseCents,
    earliestStart: saved?.earliestStart ?? null,
    revision: saved?.revision ?? null
  };
}

function validDate(value) {
  if (value === null) return true;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

async function saveSettings(product, input) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const { overrides, etag } = await readSettings();
    if (effectiveSettings(product, overrides).revision !== input.revision) return null;
    overrides[product.slug] = {
      visible: input.visible,
      cents: input.cents === product.baseCents ? null : input.cents,
      earliestStart: input.earliestStart,
      revision: randomUUID()
    };
    try {
      await put(pathname(), JSON.stringify(overrides), {
        access: 'private',
        contentType: 'application/json',
        addRandomSuffix: false,
        ...(etag ? { ifMatch: etag } : { allowOverwrite: false })
      });
      return effectiveSettings(product, overrides);
    } catch (error) {
      // The first save can race with another product's first save.
      if (!(error instanceof BlobPreconditionFailedError) && (etag || !/already exists/i.test(error.message))) throw error;
    }
  }
  return null;
}

module.exports = { berlinDay, effectiveSettings, readSettings, saveSettings, validDate };
