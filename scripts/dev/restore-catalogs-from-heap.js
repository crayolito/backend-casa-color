/**
 * One-shot: recover deleted catalogs from leftover heap tuples on prod PG.
 * Does NOT touch products (heap already vacuumed / relpages=0).
 */
const { Client } = require('pg');

function align(off, a) {
  const m = off % a;
  return m === 0 ? off : off + (a - m);
}

function readVarlena(buf, off) {
  if (off >= buf.length) {
    throw new Error(`varlena past end at ${off}`);
  }
  const first = buf[off];
  if ((first & 0x01) === 1) {
    const size = first >> 1;
    if (size < 1 || off + size > buf.length) {
      throw new Error(`bad 1b varlena size ${size} at ${off}`);
    }
    return {
      value: buf.subarray(off + 1, off + size).toString('utf8'),
      next: off + size,
    };
  }
  if (off + 4 > buf.length) {
    throw new Error(`truncated 4b varlena at ${off}`);
  }
  const size = buf.readUInt32LE(off) >> 2;
  if (size < 4 || off + size > buf.length) {
    throw new Error(`bad 4b varlena size ${size} at ${off}`);
  }
  return {
    value: buf.subarray(off + 4, off + size).toString('utf8'),
    next: off + size,
  };
}

function readInt4(buf, off) {
  const o = align(off, 4);
  return { value: buf.readInt32LE(o), next: o + 4 };
}

function readTimestamptz(buf, off) {
  const o = align(off, 8);
  const us = buf.readBigInt64LE(o);
  const epochMs = Number(us / 1000n) + Date.UTC(2000, 0, 1);
  return { value: new Date(epochMs), next: o + 8 };
}

function readBool(buf, off) {
  return { value: buf[off] === 1, next: off + 1 };
}

function looksLikeTimestamp(buf, off) {
  if (off + 8 > buf.length) return false;
  const aligned = align(off, 8);
  if (aligned + 8 > buf.length) return false;
  const us = buf.readBigInt64LE(aligned);
  const year = new Date(Number(us / 1000n) + Date.UTC(2000, 0, 1)).getUTCFullYear();
  return year >= 2024 && year <= 2027;
}

function parseCatalog(tData) {
  const buf = Buffer.isBuffer(tData) ? tData : Buffer.from(tData);
  let off = 0;
  const id = buf.readInt32LE(off);
  off += 4;
  const categoryId = buf.readInt32LE(off);
  off += 4;
  let r = readVarlena(buf, off);
  const name = r.value;
  off = r.next;
  r = readVarlena(buf, off);
  const slug = r.value;
  off = r.next;
  r = readVarlena(buf, off);
  const description = r.value;
  off = r.next;

  let imageUrl = null;
  if (!looksLikeTimestamp(buf, off) && off < buf.length) {
    r = readVarlena(buf, off);
    imageUrl = r.value;
    off = r.next;
  }

  const created = readTimestamptz(buf, off);
  off = created.next;
  const updated = readTimestamptz(buf, off);
  off = updated.next;

  let pdfUrl = null;
  let pdfButtonLabel = null;
  let showCoverImage = true;
  while (off < buf.length) {
    const peek = buf[off];
    if (off === buf.length - 1 && (peek === 0 || peek === 1)) {
      showCoverImage = peek === 1;
      off += 1;
      break;
    }
    r = readVarlena(buf, off);
    off = r.next;
    if (r.value && /^https?:\/\//i.test(r.value)) pdfUrl = r.value;
    else pdfButtonLabel = r.value;
  }

  return {
    id,
    category_id: categoryId,
    name,
    slug,
    description,
    image_url: imageUrl,
    created_at: created.value,
    updated_at: updated.value,
    pdf_url: pdfUrl,
    pdf_button_label: pdfButtonLabel,
    show_cover_image: showCoverImage,
  };
}

async function main() {
  const client = new Client({
    host: process.env.DATABASE_HOST,
    port: Number(process.env.DATABASE_PORT),
    user: process.env.DATABASE_USER,
    password: process.env.DATABASE_PASSWORD,
    database: process.env.DATABASE_NAME,
  });
  await client.connect();
  await client.query('CREATE EXTENSION IF NOT EXISTS pageinspect');

  const pages = await client.query(
    `SELECT relpages FROM pg_class WHERE relname = 'catalogs'`,
  );
  const nPages = Number(pages.rows[0].relpages);
  const byId = new Map();

  for (let p = 0; p < nPages; p++) {
    const items = await client.query(
      `SELECT lp, t_xmin::text AS xmin, t_xmax::text AS xmax, t_infomask, t_bits, t_data
       FROM heap_page_items(get_raw_page('catalogs', $1))
       WHERE t_data IS NOT NULL`,
      [p],
    );
    for (const row of items.rows) {
      let rec;
      try {
        rec = parseCatalog(row.t_data);
      } catch (err) {
        console.warn(`skip lp=${row.lp}: ${err.message}`);
        continue;
      }
      rec._xmin = Number(row.xmin);
      rec._lp = row.lp;
      if (!rec.id || !rec.slug || !rec.name) continue;
      rec.name = rec.name.replace(/^\u0000+/, '').trim();
      rec.slug = rec.slug.trim();
      if (!/^[a-z0-9-]+$/.test(rec.slug)) {
        console.warn(`skip lp=${row.lp} bad slug ${rec.slug}`);
        continue;
      }
      const prev = byId.get(rec.id);
      if (!prev || rec._xmin > prev._xmin) byId.set(rec.id, rec);
    }
  }

  const latest = [...byId.values()].sort((a, b) => a.id - b.id);
  console.log('Recovered catalog versions:', latest.length);
  for (const r of latest) {
    console.log(
      `${r.id}\tcat=${r.category_id}\t${r.slug}\t${r.name}\tpdf=${r.pdf_button_label ?? ''}`,
    );
  }

  if (latest.length === 0) {
    throw new Error('No catalogs decoded from heap');
  }

  const live = await client.query('SELECT COUNT(*)::int AS n FROM catalogs');
  if (live.rows[0].n > 0) {
    throw new Error(`Abort: catalogs already has ${live.rows[0].n} rows`);
  }

  const cats = await client.query('SELECT id FROM categories');
  const catIds = new Set(cats.rows.map((r) => r.id));

  await client.query('BEGIN');
  try {
    for (const r of latest) {
      const categoryId = catIds.has(r.category_id) ? r.category_id : null;
      await client.query(
        `INSERT INTO catalogs
          (id, category_id, name, slug, description, image_url, created_at, updated_at, pdf_url, pdf_button_label, show_cover_image)
         VALUES ($1,$2,$3,$4,$5,$6,COALESCE($7, now()), COALESCE($8, now()), $9, COALESCE($10, 'Descargar PDF'), COALESCE($11, true))`,
        [
          r.id,
          categoryId,
          r.name,
          r.slug,
          r.description,
          r.image_url,
          r.created_at,
          r.updated_at,
          r.pdf_url,
          r.pdf_button_label,
          r.show_cover_image,
        ],
      );
    }
    const maxId = Math.max(...latest.map((r) => r.id));
    await client.query(`SELECT setval('catalogs_id_seq', $1, true)`, [maxId]);
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  }

  const after = await client.query(
    'SELECT COUNT(*)::int AS n FROM catalogs',
  );
  console.log('Restored catalogs:', after.rows[0].n);
  await client.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
