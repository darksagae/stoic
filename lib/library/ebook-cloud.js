export function cloudEbooksConfigured() {
  return Boolean(
    process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY,
  );
}
export async function cloudRequest(
  path,
  { method = "GET", body, headers = {} } = {},
) {
  const base = process.env.SUPABASE_URL?.replace(/\/$/, "");
  if (!base?.startsWith("https://") || !process.env.SUPABASE_SERVICE_ROLE_KEY)
    throw new Error("Cloud ebook storage is not configured.");
  const response = await fetch(base + path, {
    method,
    headers: {
      apikey: process.env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
      ...headers,
    },
    ...(body !== undefined ? { body } : {}),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    if (response.status === 409)
      throw new Error(
        "This ebook changed in another session. Reload before saving.",
      );
    throw new Error(
      `Cloud ebook storage is unavailable (${response.status}). Check the Supabase setup.`,
    );
  }
  return response;
}
export async function cloudGetBook(id) {
  const rows = await (
    await cloudRequest(
      `/rest/v1/stoic_ebooks?id=eq.${encodeURIComponent(id)}&select=data,revision`,
    )
  ).json();
  return rows[0]
    ? { ...rows[0].data, storageRevision: rows[0].revision }
    : null;
}
export async function cloudListBooks() {
  return (
    await (
      await cloudRequest(
        "/rest/v1/stoic_ebooks?select=data,revision&limit=1000",
      )
    ).json()
  ).map((r) => ({ ...r.data, storageRevision: r.revision }));
}
export async function cloudSaveBook(record) {
  const { storageRevision = 0, ...data } = record;
  const result = await (
    await cloudRequest("/rest/v1/rpc/stoic_save_ebook", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        p_id: record.id,
        p_expected: storageRevision,
        p_data: data,
      }),
    })
  ).json();
  if (!result)
    throw new Error(
      "This ebook changed in another session. Reload before saving.",
    );
  return { ...data, storageRevision: result };
}
export async function cloudStoreFile(bookId, record, bytes) {
  const bucket = process.env.SUPABASE_EBOOK_BUCKET || "stoic-ebooks";
  const storagePath = `${bookId}/${record.id}`;
  await cloudRequest(
    `/storage/v1/object/${encodeURIComponent(bucket)}/${storagePath}`,
    {
      method: "POST",
      headers: { "Content-Type": record.mime, "x-upsert": "false" },
      body: bytes,
    },
  );
  return { ...record, storagePath };
}
export async function cloudReadFile(file, range) {
  const bucket = process.env.SUPABASE_EBOOK_BUCKET || "stoic-ebooks";
  return cloudRequest(
    `/storage/v1/object/${encodeURIComponent(bucket)}/${file.storagePath}`,
    { headers: range ? { Range: range } : {} },
  );
}
export async function cloudRecordEvent(id, event) {
  return (
    await cloudRequest("/rest/v1/rpc/stoic_record_reading", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        p_book: id,
        p_session: event.session,
        p_kind: event.kind,
        p_page: event.page || null,
        p_element: event.elementId || null,
      }),
    })
  ).json();
}
export async function cloudSessions(id) {
  return (
    await cloudRequest(
      `/rest/v1/stoic_reading_sessions?book_id=eq.${encodeURIComponent(id)}&select=started_at,pages,media&limit=10000`,
    )
  ).json();
}

export async function cloudStats(id) {
  return (
    await cloudRequest("/rest/v1/rpc/stoic_ebook_stats", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ p_book: id }),
    })
  ).json();
}
