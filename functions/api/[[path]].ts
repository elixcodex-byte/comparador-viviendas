import { neon } from '@neondatabase/serverless';

interface Env {
  DATABASE_URL: string;
}

interface PagesContext {
  request: Request;
  env: Env;
}

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });

const nullableNumber = (value: unknown) =>
  value === '' || value === null || value === undefined ? null : Number(value);

const nullableText = (value: unknown) =>
  value === '' || value === undefined ? null : value;

export async function onRequest({ request, env }: PagesContext): Promise<Response> {
  if (!env.DATABASE_URL) return json({ error: 'La API no tiene configurada la base de datos.' }, 503);

  const url = new URL(request.url);
  const path = url.pathname.replace(/\/$/, '');
  const sql = neon(env.DATABASE_URL);

  try {
    if (path === '/api/health' && request.method === 'GET') {
      const result = await sql`SELECT 1 AS ok`;
      return json({ ok: result[0]?.ok === 1 });
    }

    if (path === '/api/properties' && request.method === 'GET') {
      const rows = await sql`
        SELECT p.*,
          (SELECT h.price FROM price_history h
           WHERE h.property_id = p.id
           ORDER BY h.recorded_at DESC LIMIT 1 OFFSET 1) AS previous_price,
          (SELECT ph.object_key FROM property_photos ph
           WHERE ph.property_id = p.id AND ph.is_cover = true
           ORDER BY ph.position LIMIT 1) AS cover_image_url
        FROM properties p
        WHERE p.archived_at IS NULL
        ORDER BY p.created_at DESC
      `;
      return json({
        properties: rows.map((p: any) => ({
          ...p,
          price: Number(p.price),
          initial_price: p.initial_price === null ? null : Number(p.initial_price),
          area_m2: p.area_m2 === null ? null : Number(p.area_m2),
          price_change_eur: p.previous_price == null ? null : Number(p.price) - Number(p.previous_price),
        })),
      });
    }

    if (path === '/api/properties' && request.method === 'POST') {
      const body = await request.json() as Record<string, any>;
      const title = String(body.title || '').trim();
      const price = Number(body.price);
      if (!title || !Number.isFinite(price) || price <= 0) {
        return json({ error: 'Indica un título y un precio válido mayor que cero.' }, 400);
      }

      const rows = await sql`
        INSERT INTO properties (
          title, url, price, initial_price, area_m2, address, municipality, zone, floor,
          bedrooms, bathrooms, built_in_wardrobes, pool, garage, storage_room,
          terrace, patio, garden, elevator, agency_name, notes
        ) VALUES (
          ${title}, ${nullableText(body.url)}, ${price}, ${price}, ${nullableNumber(body.area_m2)},
          ${nullableText(body.address)}, ${nullableText(body.municipality)}, ${nullableText(body.zone)},
          ${nullableText(body.floor)}, ${nullableNumber(body.bedrooms)}, ${nullableNumber(body.bathrooms)},
          ${Boolean(body.built_in_wardrobes)}, ${Boolean(body.pool)}, ${Boolean(body.garage)},
          ${Boolean(body.storage_room)}, ${Boolean(body.terrace)}, ${Boolean(body.patio)},
          ${Boolean(body.garden)}, ${Boolean(body.elevator)}, ${nullableText(body.agency_name)},
          ${nullableText(body.notes)}
        ) RETURNING *
      `;
      await sql`INSERT INTO price_history (property_id, price) VALUES (${rows[0].id}, ${price})`;
      return json({ property: { ...rows[0], price: Number(rows[0].price) } }, 201);
    }

    const match = path.match(/^\/api\/properties\/([0-9a-f-]{36})$/i);
    if (match && request.method === 'PATCH') {
      const body = await request.json() as Record<string, any>;
      const currentRows = await sql`SELECT * FROM properties WHERE id = ${match[1]} AND archived_at IS NULL LIMIT 1`;
      if (!currentRows.length) return json({ error: 'No se ha encontrado la vivienda.' }, 404);
      const old = currentRows[0] as Record<string, any>;
      const value = (key: string) => Object.prototype.hasOwnProperty.call(body, key) ? body[key] : old[key];
      const price = Number(value('price'));
      if (!Number.isFinite(price) || price <= 0) return json({ error: 'El precio debe ser mayor que cero.' }, 400);

      const rows = await sql`
        UPDATE properties SET
          title = ${String(value('title') || '').trim()},
          url = ${nullableText(value('url'))},
          price = ${price},
          area_m2 = ${nullableNumber(value('area_m2'))},
          address = ${nullableText(value('address'))},
          municipality = ${nullableText(value('municipality'))},
          zone = ${nullableText(value('zone'))},
          floor = ${nullableText(value('floor'))},
          bedrooms = ${nullableNumber(value('bedrooms'))},
          bathrooms = ${nullableNumber(value('bathrooms'))},
          built_in_wardrobes = ${Boolean(value('built_in_wardrobes'))},
          pool = ${Boolean(value('pool'))},
          garage = ${Boolean(value('garage'))},
          storage_room = ${Boolean(value('storage_room'))},
          terrace = ${Boolean(value('terrace'))},
          patio = ${Boolean(value('patio'))},
          garden = ${Boolean(value('garden'))},
          elevator = ${Boolean(value('elevator'))},
          agency_name = ${nullableText(value('agency_name'))},
          notes = ${nullableText(value('notes'))},
          is_favorite = ${Boolean(value('is_favorite'))},
          is_tracked = ${Boolean(value('is_tracked'))},
          updated_at = now()
        WHERE id = ${match[1]} RETURNING *
      `;
      if (price !== Number(old.price)) {
        await sql`INSERT INTO price_history (property_id, price) VALUES (${match[1]}, ${price})`;
      }
      return json({ property: { ...rows[0], price: Number(rows[0].price) } });
    }

    if (match && request.method === 'DELETE') {
      const rows = await sql`
        UPDATE properties SET archived_at = now(), status = 'discarded', updated_at = now()
        WHERE id = ${match[1]} AND archived_at IS NULL RETURNING id
      `;
      return rows.length ? json({ archived: true }) : json({ error: 'No se ha encontrado la vivienda.' }, 404);
    }

    return json({ error: 'Ruta no encontrada.' }, 404);
  } catch (error) {
    console.error('API error:', error);
    return json({ error: 'Se ha producido un error al consultar la base de datos.' }, 500);
  }
}
