import React, { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Mail,
  Calendar,
  Users,
  HardDrive,
  RefreshCw,
  Send,
  Plus,
  Trash2,
  ExternalLink,
  LogOut,
  Search,
  Upload,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import type { AppCatalogItem, ThemeScene, TrialDurationDays } from '../data/catalog';
import {
  clearCachedToken,
  googleSignIn,
  initAuth,
  logoutGoogle,
} from '../services/googleAuth';
import {
  createCalendarEvent,
  deleteCalendarEvent,
  deleteDriveFile,
  listCalendarEvents,
  listContacts,
  listDriveFiles,
  listGmailMessages,
  sendGmailMessage,
  uploadJsonBackupToDrive,
  WorkspaceApiError,
  type CalendarEventItem,
  type ContactItem,
  type DriveFileItem,
  type GmailSummaryItem,
} from '../services/workspaceApi';
import { ConfirmActionModal } from './ConfirmActionModal';

type WorkspaceTab = 'gmail' | 'calendar' | 'contacts' | 'drive';

interface PendingConfirmation {
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => Promise<void>;
}

interface WorkspaceHubSectionProps {
  apps: AppCatalogItem[];
  selectedApp: AppCatalogItem;
  selectedScene: ThemeScene;
  trialDays: TrialDurationDays;
}

const GoogleSignInButton: React.FC<{
  onClick: () => void;
  disabled?: boolean;
  label?: string;
}> = ({ onClick, disabled = false, label = 'Sign in with Google' }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className="inline-flex items-center gap-3 px-5 py-2.5 rounded-full bg-white hover:bg-zinc-100 text-[#1f1f1f] border border-[#747775]/40 text-sm font-medium shadow-sm transition-colors cursor-pointer disabled:opacity-60"
  >
    <svg
      width="18"
      height="18"
      viewBox="0 0 48 48"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
    <span>{label}</span>
  </button>
);

export const WorkspaceHubSection: React.FC<WorkspaceHubSectionProps> = ({
  apps,
  selectedApp,
  selectedScene,
  trialDays,
}) => {
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('gmail');
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirmation | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  // Live API states (strictly empty before fetch — no mock data)
  const [gmailItems, setGmailItems] = useState<GmailSummaryItem[]>([]);
  const [gmailLoading, setGmailLoading] = useState(false);
  const [gmailError, setGmailError] = useState<string | null>(null);
  const [mailTo, setMailTo] = useState('');
  const [mailSubject, setMailSubject] = useState('');
  const [mailBody, setMailBody] = useState('');

  const [calendarItems, setCalendarItems] = useState<CalendarEventItem[]>([]);
  const [calendarLoading, setCalendarLoading] = useState(false);
  const [calendarError, setCalendarError] = useState<string | null>(null);
  const [eventSummary, setEventSummary] = useState('');
  const [eventDate, setEventDate] = useState('');

  const [contacts, setContacts] = useState<ContactItem[]>([]);
  const [contactsLoading, setContactsLoading] = useState(false);
  const [contactsError, setContactsError] = useState<string | null>(null);
  const [contactQuery, setContactQuery] = useState('');

  const [driveFiles, setDriveFiles] = useState<DriveFileItem[]>([]);
  const [driveLoading, setDriveLoading] = useState(false);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [driveQuery, setDriveQuery] = useState('');

  // Keep default campaign draft synced with selected app & scene
  useEffect(() => {
    const shareBase = typeof window !== 'undefined' ? window.location.origin + window.location.pathname : '';
    const params = new URLSearchParams({
      vista: 'publica',
      app: selectedApp.id,
      escena: selectedScene.id,
      dias: String(trialDays),
    });
    const shareUrl = `${shareBase}?${params.toString()}`;
    setMailSubject(`Invitación a probar ${selectedApp.name} (${trialDays} días)`);
    setMailBody(
      `Hola,\n\nTe comparto una presentación interactiva de ${selectedApp.name}.\nAbre el enlace, espera a que se detenga ${selectedScene.name.toLowerCase()} y tócalo para revelar la aplicación.\n\nEnlace directo (${trialDays} días de prueba): ${shareUrl}\n\nLicencia posterior: ${selectedApp.priceLabel}\nContacto: ${selectedApp.paymentContact}`,
    );

    const dueDate = new Date(Date.now() + trialDays * 24 * 60 * 60 * 1000);
    setEventSummary(`Seguimiento de licencia · ${selectedApp.name}`);
    setEventDate(dueDate.toISOString().slice(0, 10));
  }, [selectedApp, selectedScene, trialDays]);

  const handleUnauthorized = useCallback((err: unknown, setter: (msg: string) => void) => {
    if (err instanceof WorkspaceApiError && err.status === 401) {
      clearCachedToken();
      setToken(null);
      setNeedsAuth(true);
      setAuthNotice('Tu sesión de Google expiró. Vuelve a iniciar sesión para continuar.');
      return;
    }
    setter(err instanceof Error ? err.message : 'No se pudo completar la solicitud.');
  }, []);

  const fetchGmail = useCallback(
    async (accessToken: string) => {
      setGmailLoading(true);
      setGmailError(null);
      try {
        const items = await listGmailMessages(accessToken, '', 10);
        setGmailItems(items);
      } catch (err) {
        handleUnauthorized(err, setGmailError);
      } finally {
        setGmailLoading(false);
      }
    },
    [handleUnauthorized],
  );

  const fetchCalendar = useCallback(
    async (accessToken: string) => {
      setCalendarLoading(true);
      setCalendarError(null);
      try {
        const items = await listCalendarEvents(accessToken, 12);
        setCalendarItems(items);
      } catch (err) {
        handleUnauthorized(err, setCalendarError);
      } finally {
        setCalendarLoading(false);
      }
    },
    [handleUnauthorized],
  );

  const fetchContacts = useCallback(
    async (accessToken: string) => {
      setContactsLoading(true);
      setContactsError(null);
      try {
        const items = await listContacts(accessToken, 30);
        setContacts(items);
      } catch (err) {
        handleUnauthorized(err, setContactsError);
      } finally {
        setContactsLoading(false);
      }
    },
    [handleUnauthorized],
  );

  const fetchDrive = useCallback(
    async (accessToken: string, query = '') => {
      setDriveLoading(true);
      setDriveError(null);
      try {
        const items = await listDriveFiles(accessToken, query, 20);
        setDriveFiles(items);
      } catch (err) {
        handleUnauthorized(err, setDriveError);
      } finally {
        setDriveLoading(false);
      }
    },
    [handleUnauthorized],
  );

  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser, accessToken) => {
        setUser(signedInUser);
        setToken(accessToken);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
      },
      () => {
        setUser(null);
        setToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      },
    );
    return unsubscribe;
  }, []);

  // Load real tab data when signed in or switching tabs
  useEffect(() => {
    if (!token || needsAuth) return;
    if (activeTab === 'gmail') void fetchGmail(token);
    if (activeTab === 'calendar') void fetchCalendar(token);
    if (activeTab === 'contacts') void fetchContacts(token);
    if (activeTab === 'drive') void fetchDrive(token, driveQuery);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, token, needsAuth]);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    setFeedback(null);
    try {
      const result = await googleSignIn();
      setUser(result.user);
      setToken(result.accessToken);
      setNeedsAuth(false);
    } catch {
      setAuthNotice(
        'El inicio de sesión se canceló o fue bloqueado. Permite ventanas emergentes e inténtalo de nuevo.',
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logoutGoogle();
    setUser(null);
    setToken(null);
    setNeedsAuth(true);
    setGmailItems([]);
    setCalendarItems([]);
    setContacts([]);
    setDriveFiles([]);
    setFeedback(null);
  };

  const executeConfirmedAction = async () => {
    if (!pendingConfirm) return;
    setConfirmBusy(true);
    setFeedback(null);
    try {
      await pendingConfirm.onConfirm();
      setPendingConfirm(null);
    } catch (err) {
      setPendingConfirm(null);
      if (err instanceof WorkspaceApiError && err.status === 401) {
        clearCachedToken();
        setToken(null);
        setNeedsAuth(true);
        setAuthNotice('Tu sesión expiró. Vuelve a conectar tu cuenta de Google.');
      } else {
        setFeedback({
          kind: 'error',
          text: err instanceof Error ? err.message : 'La acción no pudo completarse.',
        });
      }
    } finally {
      setConfirmBusy(false);
    }
  };

  const requestSendEmail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    if (!mailTo.trim()) {
      setFeedback({ kind: 'error', text: 'Indica el correo electrónico del destinatario.' });
      return;
    }
    setPendingConfirm({
      title: 'Enviar correo desde Gmail',
      description: `Para: ${mailTo.trim()}\nAsunto: ${mailSubject}\n\nSe enviará usando tu cuenta conectada de Google.`,
      confirmLabel: 'Enviar correo',
      onConfirm: async () => {
        await sendGmailMessage(token, {
          to: mailTo,
          subject: mailSubject,
          body: mailBody,
        });
        setFeedback({ kind: 'success', text: `Correo enviado a ${mailTo.trim()}.` });
        await fetchGmail(token);
      },
    });
  };

  const requestCreateEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !eventDate) return;
    const start = new Date(`${eventDate}T10:00:00`);
    const end = new Date(`${eventDate}T10:30:00`);
    setPendingConfirm({
      title: 'Crear recordatorio en Google Calendar',
      description: `Evento: ${eventSummary}\nFecha: ${eventDate} (10:00 - 10:30)\n\nSe agregará a tu calendario principal.`,
      confirmLabel: 'Crear evento',
      onConfirm: async () => {
        await createCalendarEvent(token, {
          summary: eventSummary.trim() || `Seguimiento · ${selectedApp.name}`,
          description: `Recordatorio de renovación o vencimiento de prueba (${trialDays} días) para ${selectedApp.name}. Precio: ${selectedApp.priceLabel}.`,
          startIso: start.toISOString(),
          endIso: end.toISOString(),
        });
        setFeedback({ kind: 'success', text: 'Recordatorio agregado a Google Calendar.' });
        await fetchCalendar(token);
      },
    });
  };

  const requestDeleteEvent = (event: CalendarEventItem) => {
    if (!token) return;
    setPendingConfirm({
      title: 'Eliminar evento de Google Calendar',
      description: `¿Deseas eliminar "${event.summary || 'Sin título'}" de tu calendario principal? Esta acción no se puede deshacer.`,
      confirmLabel: 'Eliminar evento',
      destructive: true,
      onConfirm: async () => {
        await deleteCalendarEvent(token, event.id);
        setFeedback({ kind: 'success', text: 'Evento eliminado del calendario.' });
        await fetchCalendar(token);
      },
    });
  };

  const requestUploadBackup = () => {
    if (!token) return;
    const dateStamp = new Date().toISOString().slice(0, 10);
    const fileName = `autoreveal-catalogo-${dateStamp}.json`;
    const payload = JSON.stringify(
      { exportedAt: new Date().toISOString(), appCount: apps.length, apps },
      null,
      2,
    );
    setPendingConfirm({
      title: 'Guardar respaldo en Google Drive',
      description: `Se creará el archivo "${fileName}" con ${apps.length} aplicación(es) de tu catálogo en tu Google Drive.`,
      confirmLabel: 'Guardar en Drive',
      onConfirm: async () => {
        await uploadJsonBackupToDrive(token, fileName, payload);
        setFeedback({ kind: 'success', text: `Respaldo "${fileName}" guardado en Drive.` });
        await fetchDrive(token, driveQuery);
      },
    });
  };

  const requestDeleteDriveFile = (file: DriveFileItem) => {
    if (!token) return;
    setPendingConfirm({
      title: 'Eliminar archivo de Google Drive',
      description: `¿Seguro que quieres eliminar "${file.name}" de tu Google Drive? Esta acción es permanente.`,
      confirmLabel: 'Eliminar archivo',
      destructive: true,
      onConfirm: async () => {
        await deleteDriveFile(token, file.id);
        setFeedback({ kind: 'success', text: `"${file.name}" fue eliminado.` });
        await fetchDrive(token, driveQuery);
      },
    });
  };

  const filteredContacts = contacts.filter((c) => {
    const q = contactQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q)
    );
  });

  const tabs: Array<{ id: WorkspaceTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'gmail', label: 'Gmail', icon: Mail },
    { id: 'calendar', label: 'Calendario', icon: Calendar },
    { id: 'contacts', label: 'Contactos', icon: Users },
    { id: 'drive', label: 'Drive', icon: HardDrive },
  ];

  return (
    <section id="workspace" className="scroll-mt-24 pt-16 border-t border-white/10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-medium text-[#E5A93C] mb-2">
            04. Google Workspace · en espera de API
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Gmail, Calendario, Contactos y Drive
          </h2>
          <p className="mt-2 text-sm text-zinc-400 max-w-2xl">
            Conecta tu cuenta de Google para enviar invitaciones desde Gmail, consultar tus contactos, agendar recordatorios de vencimiento en Calendar y respaldar tu catálogo en Drive. Los agregos están desactivados a la espera de la API; el resto de la app funciona igual.
          </p>
        </div>

        {!needsAuth && user && (
          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right">
              <p className="text-xs font-semibold text-white">{user.displayName || 'Cuenta Google'}</p>
              <p className="text-[11px] text-zinc-400">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-xs font-medium text-zinc-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Salir</span>
            </button>
          </div>
        )}
      </div>

      {/* Loading auth check */}
      {isCheckingAuth && (
        <div className="rounded-xl bg-[#121216] border border-white/10 p-10 text-center text-sm text-zinc-400">
          Verificando sesión de Google...
        </div>
      )}

      {/* Signed-out connect screen (zero fake/seeded Workspace data) */}
      {!isCheckingAuth && needsAuth && (
        <div className="rounded-xl bg-[#121216] border border-white/10 p-8 sm:p-10">
          <div className="max-w-2xl">
            <h3 className="text-xl font-bold text-white">
              Conecta tu cuenta de Google Workspace
            </h3>
            <p className="mt-2 text-sm text-zinc-400 leading-relaxed">
              Al iniciar sesión con permiso de tu cuenta, podrás usar datos reales de tus cuatro servicios dentro del panel de gestión de campañas:
            </p>
            <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs text-zinc-300">
              <div className="flex items-center gap-2 p-3 rounded-lg bg-[#09090B] border border-white/8">
                <Mail className="w-4 h-4 text-[#E5A93C] shrink-0" />
                <span>Gmail</span>
              </div>
              <div className="flex items-center gap-2 p-3 rounded-lg bg-[#09090B] border border-white/8">
                <Calendar className="w-4 h-4 text-[#E5A93C] shrink-0" />
                <span>Calendar</span>
              </div>
              <div className="flex items-center gap-2 p-3 rounded-lg bg-[#09090B] border border-white/8">
                <Users className="w-4 h-4 text-[#E5A93C] shrink-0" />
                <span>Contactos</span>
              </div>
              <div className="flex items-center gap-2 p-3 rounded-lg bg-[#09090B] border border-white/8">
                <HardDrive className="w-4 h-4 text-[#E5A93C] shrink-0" />
                <span>Drive</span>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-4">
              <GoogleSignInButton
                onClick={handleLogin}
                disabled={isLoggingIn}
                label={isLoggingIn ? 'Conectando...' : 'Sign in with Google'}
              />
            </div>

            {authNotice && (
              <p className="mt-4 inline-flex items-center gap-2 text-xs text-amber-300">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{authNotice}</span>
              </p>
            )}
          </div>
        </div>
      )}

      {/* Authenticated Live Workspace Hub */}
      {!isCheckingAuth && !needsAuth && token && (
        <div className="rounded-xl bg-[#121216] border border-white/10 overflow-hidden">
          <div className="px-4 sm:px-6 pt-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(tab.id);
                      setFeedback(null);
                    }}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'border-[#E5A93C] text-white'
                        : 'border-transparent text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                if (activeTab === 'gmail') void fetchGmail(token);
                if (activeTab === 'calendar') void fetchCalendar(token);
                if (activeTab === 'contacts') void fetchContacts(token);
                if (activeTab === 'drive') void fetchDrive(token, driveQuery);
              }}
              className="mb-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-xs text-zinc-300 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Actualizar</span>
            </button>
          </div>

          {feedback && (
            <div
              className={`mx-4 sm:mx-6 mt-4 p-3 rounded-lg border text-xs flex items-center gap-2 ${
                feedback.kind === 'success'
                  ? 'bg-emerald-950/35 border-emerald-500/30 text-emerald-200'
                  : 'bg-red-950/35 border-red-500/30 text-red-200'
              }`}
            >
              {feedback.kind === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          <div className="p-4 sm:p-6">
            {/* GMAIL TAB */}
            {activeTab === 'gmail' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <form onSubmit={requestSendEmail} className="lg:col-span-5 space-y-3.5">
                  <h3 className="text-sm font-semibold text-white">Enviar invitación por Gmail</h3>
                  <div>
                    <label htmlFor="ws-mail-to" className="block text-xs text-zinc-400 mb-1">
                      Para
                    </label>
                    <input
                      id="ws-mail-to"
                      type="email"
                      value={mailTo}
                      onChange={(e) => setMailTo(e.target.value)}
                      placeholder="destinatario@correo.com"
                      className="w-full px-3 py-2 rounded-lg bg-[#09090B] border border-white/15 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="ws-mail-subject" className="block text-xs text-zinc-400 mb-1">
                      Asunto
                    </label>
                    <input
                      id="ws-mail-subject"
                      type="text"
                      value={mailSubject}
                      onChange={(e) => setMailSubject(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#09090B] border border-white/15 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="ws-mail-body" className="block text-xs text-zinc-400 mb-1">
                      Mensaje
                    </label>
                    <textarea
                      id="ws-mail-body"
                      rows={6}
                      value={mailBody}
                      onChange={(e) => setMailBody(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#09090B] border border-white/15 text-xs text-white leading-relaxed resize-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#E5A93C] hover:bg-[#f0b94f] text-zinc-950 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Enviar con Gmail</span>
                  </button>
                </form>

                <div className="lg:col-span-7">
                  <h3 className="text-sm font-semibold text-white mb-3">Mensajes recientes</h3>
                  {gmailLoading && (
                    <div className="space-y-2.5">
                      {[1, 2, 3].map((k) => (
                        <div key={k} className="h-16 rounded-lg bg-zinc-900/70 animate-pulse" />
                      ))}
                    </div>
                  )}
                  {!gmailLoading && gmailError && (
                    <div className="p-4 rounded-lg bg-red-950/35 border border-red-500/30 text-xs text-red-200 flex items-center justify-between gap-3">
                      <span>{gmailError}</span>
                      <button
                        type="button"
                        onClick={() => void fetchGmail(token)}
                        className="underline cursor-pointer shrink-0"
                      >
                        Reintentar
                      </button>
                    </div>
                  )}
                  {!gmailLoading && !gmailError && gmailItems.length === 0 && (
                    <p className="text-xs text-zinc-500 py-6">No hay mensajes recientes en tu buzón.</p>
                  )}
                  {!gmailLoading && !gmailError && gmailItems.length > 0 && (
                    <div className="divide-y divide-white/8 border border-white/10 rounded-lg bg-[#09090B]">
                      {gmailItems.map((m) => (
                        <div key={m.id} className="p-3.5">
                          <div className="flex items-center justify-between gap-3">
                            <p className="text-xs font-semibold text-white truncate">{m.subject}</p>
                            <span className="text-[10px] text-zinc-500 shrink-0 truncate max-w-[140px]">
                              {m.date}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-[#E5A93C]/90 truncate">{m.from}</p>
                          <p className="mt-1 text-xs text-zinc-400 line-clamp-2">{m.snippet}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* CALENDAR TAB */}
            {activeTab === 'calendar' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <form onSubmit={requestCreateEvent} className="lg:col-span-5 space-y-3.5">
                  <h3 className="text-sm font-semibold text-white">
                    Agendar recordatorio de fin de prueba
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Programa un aviso en tu Google Calendar cuando venza la prueba de {trialDays} días de {selectedApp.name}.
                  </p>
                  <div>
                    <label htmlFor="ws-ev-title" className="block text-xs text-zinc-400 mb-1">
                      Título del evento
                    </label>
                    <input
                      id="ws-ev-title"
                      type="text"
                      value={eventSummary}
                      onChange={(e) => setEventSummary(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#09090B] border border-white/15 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="ws-ev-date" className="block text-xs text-zinc-400 mb-1">
                      Fecha
                    </label>
                    <input
                      id="ws-ev-date"
                      type="date"
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#09090B] border border-white/15 text-xs text-white"
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#E5A93C] hover:bg-[#f0b94f] text-zinc-950 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Agregar al calendario</span>
                  </button>
                </form>

                <div className="lg:col-span-7">
                  <h3 className="text-sm font-semibold text-white mb-3">Próximos eventos</h3>
                  {calendarLoading && (
                    <div className="space-y-2.5">
                      {[1, 2, 3].map((k) => (
                        <div key={k} className="h-14 rounded-lg bg-zinc-900/70 animate-pulse" />
                      ))}
                    </div>
                  )}
                  {!calendarLoading && calendarError && (
                    <div className="p-4 rounded-lg bg-red-950/35 border border-red-500/30 text-xs text-red-200">
                      {calendarError}
                    </div>
                  )}
                  {!calendarLoading && !calendarError && calendarItems.length === 0 && (
                    <p className="text-xs text-zinc-500 py-6">
                      No tienes eventos próximos en tu calendario principal.
                    </p>
                  )}
                  {!calendarLoading && !calendarError && calendarItems.length > 0 && (
                    <div className="divide-y divide-white/8 border border-white/10 rounded-lg bg-[#09090B]">
                      {calendarItems.map((ev) => (
                        <div key={ev.id} className="p-3.5 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-white truncate">
                              {ev.summary || '(Sin título)'}
                            </p>
                            <p className="mt-0.5 font-mono text-[11px] text-zinc-400">
                              {(ev.start?.dateTime || ev.start?.date || '').replace('T', ' ').slice(0, 16)}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {ev.htmlLink && (
                              <a
                                href={ev.htmlLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-1.5 rounded text-zinc-400 hover:text-white hover:bg-white/10"
                                aria-label="Abrir evento en Google Calendar"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => requestDeleteEvent(ev)}
                              aria-label="Eliminar evento"
                              className="p-1.5 rounded text-zinc-400 hover:text-red-300 hover:bg-red-950/50 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* CONTACTS TAB */}
            {activeTab === 'contacts' && (
              <div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  <h3 className="text-sm font-semibold text-white">Tus contactos de Google</h3>
                  <div className="relative max-w-xs w-full">
                    <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={contactQuery}
                      onChange={(e) => setContactQuery(e.target.value)}
                      placeholder="Buscar nombre, correo o teléfono..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#09090B] border border-white/15 text-xs text-white"
                    />
                  </div>
                </div>

                {contactsLoading && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {[1, 2, 3].map((k) => (
                      <div key={k} className="h-20 rounded-lg bg-zinc-900/70 animate-pulse" />
                    ))}
                  </div>
                )}
                {!contactsLoading && contactsError && (
                  <div className="p-4 rounded-lg bg-red-950/35 border border-red-500/30 text-xs text-red-200">
                    {contactsError}
                  </div>
                )}
                {!contactsLoading && !contactsError && filteredContacts.length === 0 && (
                  <p className="text-xs text-zinc-500 py-6">
                    No se encontraron contactos en tu cuenta.
                  </p>
                )}
                {!contactsLoading && !contactsError && filteredContacts.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {filteredContacts.map((c) => (
                      <div
                        key={c.resourceName}
                        className="p-3.5 rounded-lg bg-[#09090B] border border-white/10 flex flex-col justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-white truncate">{c.name}</p>
                          {c.email && <p className="text-[11px] text-zinc-400 truncate">{c.email}</p>}
                          {c.phone && (
                            <p className="font-mono text-[11px] text-zinc-500 truncate">{c.phone}</p>
                          )}
                        </div>
                        {c.email && (
                          <button
                            type="button"
                            onClick={() => {
                              setMailTo(c.email);
                              setActiveTab('gmail');
                            }}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-[11px] font-medium text-[#E5A93C] cursor-pointer"
                          >
                            <Mail className="w-3 h-3" />
                            <span>Invitar por Gmail</span>
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* DRIVE TAB */}
            {activeTab === 'drive' && (
              <div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-2 flex-1 max-w-sm">
                    <div className="relative flex-1">
                      <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="search"
                        value={driveQuery}
                        onChange={(e) => setDriveQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') void fetchDrive(token, driveQuery);
                        }}
                        placeholder="Filtrar archivos en Drive..."
                        className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#09090B] border border-white/15 text-xs text-white"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => void fetchDrive(token, driveQuery)}
                      className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-xs text-zinc-200 cursor-pointer whitespace-nowrap"
                    >
                      Buscar
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={requestUploadBackup}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#E5A93C] hover:bg-[#f0b94f] text-zinc-950 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Respaldar catálogo ({apps.length} apps)</span>
                  </button>
                </div>

                {driveLoading && (
                  <div className="space-y-2">
                    {[1, 2, 3].map((k) => (
                      <div key={k} className="h-12 rounded-lg bg-zinc-900/70 animate-pulse" />
                    ))}
                  </div>
                )}
                {!driveLoading && driveError && (
                  <div className="p-4 rounded-lg bg-red-950/35 border border-red-500/30 text-xs text-red-200">
                    {driveError}
                  </div>
                )}
                {!driveLoading && !driveError && driveFiles.length === 0 && (
                  <p className="text-xs text-zinc-500 py-6">No hay archivos que coincidan en tu Drive.</p>
                )}
                {!driveLoading && !driveError && driveFiles.length > 0 && (
                  <div className="divide-y divide-white/8 border border-white/10 rounded-lg bg-[#09090B]">
                    {driveFiles.map((file) => (
                      <div key={file.id} className="p-3.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-white truncate">{file.name}</p>
                          <p className="mt-0.5 text-[11px] text-zinc-500 truncate">
                            {file.mimeType}
                            {file.modifiedTime ? ` · ${file.modifiedTime.slice(0, 10)}` : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {file.webViewLink && (
                            <a
                              href={file.webViewLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 rounded text-zinc-400 hover:text-white hover:bg-white/10"
                              aria-label="Abrir en Google Drive"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => requestDeleteDriveFile(file)}
                            aria-label="Eliminar archivo de Drive"
                            className="p-1.5 rounded text-zinc-400 hover:text-red-300 hover:bg-red-950/50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmActionModal
        open={Boolean(pendingConfirm)}
        title={pendingConfirm?.title || ''}
        description={pendingConfirm?.description || ''}
        confirmLabel={pendingConfirm?.confirmLabel || 'Confirmar'}
        destructive={pendingConfirm?.destructive}
        busy={confirmBusy}
        onConfirm={executeConfirmedAction}
        onCancel={() => setPendingConfirm(null)}
      />
    </section>
  );
};
