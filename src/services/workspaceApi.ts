export class WorkspaceApiError extends Error {
  public readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'WorkspaceApiError';
    this.status = status;
  }
}

async function fetchGoogleJson<T>(
  url: string,
  token: string,
  options: RequestInit = {},
): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  });

  if (!res.ok) {
    let message = `Error ${res.status} al comunicarse con Google Workspace.`;
    try {
      const errData = (await res.json()) as { error?: { message?: string } };
      if (errData?.error?.message) {
        message = errData.error.message;
      }
    } catch {
      // Keep default message
    }
    throw new WorkspaceApiError(message, res.status);
  }

  if (res.status === 204) {
    return {} as T;
  }
  return (await res.json()) as T;
}

// ---------------------------------------------------------------------------
// Gmail API
// ---------------------------------------------------------------------------

export interface GmailSummaryItem {
  id: string;
  threadId: string;
  subject: string;
  from: string;
  date: string;
  snippet: string;
}

function encodeBase64Url(input: string): string {
  const utf8Bytes = new TextEncoder().encode(input);
  let binary = '';
  utf8Bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function listGmailMessages(
  token: string,
  query = '',
  maxResults = 12,
): Promise<GmailSummaryItem[]> {
  const params = new URLSearchParams({ maxResults: String(maxResults) });
  if (query.trim()) params.set('q', query.trim());

  const list = await fetchGoogleJson<{ messages?: Array<{ id: string; threadId: string }> }>(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?${params.toString()}`,
    token,
  );

  const refs = list.messages || [];
  if (refs.length === 0) return [];

  const details = await Promise.all(
    refs.map((ref) =>
      fetchGoogleJson<{
        id: string;
        threadId: string;
        snippet?: string;
        payload?: { headers?: Array<{ name: string; value: string }> };
      }>(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${ref.id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`,
        token,
      ),
    ),
  );

  return details.map((d) => {
    const headers = d.payload?.headers || [];
    const getHeader = (name: string) =>
      headers.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value || '';
    return {
      id: d.id,
      threadId: d.threadId,
      subject: getHeader('Subject') || '(Sin asunto)',
      from: getHeader('From') || 'Desconocido',
      date: getHeader('Date') || '',
      snippet: d.snippet || '',
    };
  });
}

export async function sendGmailMessage(
  token: string,
  params: { to: string; subject: string; body: string },
): Promise<{ id: string }> {
  const encodedSubject = `=?UTF-8?B?${btoa(
    String.fromCharCode(...new TextEncoder().encode(params.subject)),
  )}?=`;
  const mime = [
    `To: ${params.to.trim()}`,
    `Subject: ${encodedSubject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    '',
    params.body,
  ].join('\r\n');

  return fetchGoogleJson<{ id: string }>(
    'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
    token,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ raw: encodeBase64Url(mime) }),
    },
  );
}

// ---------------------------------------------------------------------------
// Google Calendar API
// ---------------------------------------------------------------------------

export interface CalendarEventItem {
  id: string;
  summary: string;
  description?: string;
  start: { dateTime?: string; date?: string };
  end: { dateTime?: string; date?: string };
  htmlLink?: string;
}

export async function listCalendarEvents(
  token: string,
  maxResults = 12,
): Promise<CalendarEventItem[]> {
  const params = new URLSearchParams({
    maxResults: String(maxResults),
    singleEvents: 'true',
    orderBy: 'startTime',
    timeMin: new Date().toISOString(),
  });
  const data = await fetchGoogleJson<{ items?: CalendarEventItem[] }>(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events?${params.toString()}`,
    token,
  );
  return data.items || [];
}

export async function createCalendarEvent(
  token: string,
  params: { summary: string; description: string; startIso: string; endIso: string },
): Promise<CalendarEventItem> {
  return fetchGoogleJson<CalendarEventItem>(
    'https://www.googleapis.com/calendar/v3/calendars/primary/events',
    token,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        summary: params.summary,
        description: params.description,
        start: { dateTime: params.startIso },
        end: { dateTime: params.endIso },
      }),
    },
  );
}

export async function deleteCalendarEvent(token: string, eventId: string): Promise<void> {
  await fetchGoogleJson<Record<string, never>>(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(eventId)}`,
    token,
    { method: 'DELETE' },
  );
}

// ---------------------------------------------------------------------------
// Google Contacts / People API
// ---------------------------------------------------------------------------

export interface ContactItem {
  resourceName: string;
  name: string;
  email: string;
  phone: string;
  organization: string;
}

export async function listContacts(token: string, pageSize = 30): Promise<ContactItem[]> {
  const params = new URLSearchParams({
    pageSize: String(pageSize),
    personFields: 'names,emailAddresses,phoneNumbers,organizations',
  });
  const data = await fetchGoogleJson<{
    connections?: Array<{
      resourceName: string;
      names?: Array<{ displayName?: string }>;
      emailAddresses?: Array<{ value?: string }>;
      phoneNumbers?: Array<{ value?: string }>;
      organizations?: Array<{ name?: string }>;
    }>;
  }>(`https://people.googleapis.com/v1/people/me/connections?${params.toString()}`, token);

  return (data.connections || []).map((c) => ({
    resourceName: c.resourceName,
    name: c.names?.[0]?.displayName || 'Sin nombre',
    email: c.emailAddresses?.[0]?.value || '',
    phone: c.phoneNumbers?.[0]?.value || '',
    organization: c.organizations?.[0]?.name || '',
  }));
}

// ---------------------------------------------------------------------------
// Google Drive API
// ---------------------------------------------------------------------------

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  webViewLink?: string;
  size?: string;
}

export async function listDriveFiles(
  token: string,
  query = '',
  pageSize = 20,
): Promise<DriveFileItem[]> {
  const parts = ['trashed = false'];
  if (query.trim()) {
    const escaped = query.trim().replace(/'/g, "\\'");
    parts.push(`name contains '${escaped}'`);
  }
  const params = new URLSearchParams({
    pageSize: String(pageSize),
    q: parts.join(' and '),
    orderBy: 'modifiedTime desc',
    fields: 'files(id,name,mimeType,modifiedTime,webViewLink,size)',
  });

  const data = await fetchGoogleJson<{ files?: DriveFileItem[] }>(
    `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
    token,
  );
  return data.files || [];
}

export async function uploadJsonBackupToDrive(
  token: string,
  fileName: string,
  jsonContent: string,
): Promise<DriveFileItem> {
  const boundary = '-------autoreveal-drive-boundary-2026';
  const metadata = JSON.stringify({
    name: fileName,
    mimeType: 'application/json',
  });

  const body = [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    metadata,
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    jsonContent,
    `--${boundary}--`,
  ].join('\r\n');

  return fetchGoogleJson<DriveFileItem>(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,modifiedTime,webViewLink,size',
    token,
    {
      method: 'POST',
      headers: {
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body,
    },
  );
}

export async function deleteDriveFile(token: string, fileId: string): Promise<void> {
  await fetchGoogleJson<Record<string, never>>(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`,
    token,
    { method: 'DELETE' },
  );
}
