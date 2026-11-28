import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createCalendarEvent,
  createGoogleCalendarEvent,
  deleteCalendarEvent,
  fetchAllCalendarEvents,
  fetchGoogleCalendarEvents,
  sendCalendarInviteNotifications,
  sendMeetingInviteEmails,
  updateCalendarEvent,
} from '../api/calendarApi.js';
import { isAdminUser } from '../theme.js';
import { enterMeetSession, getLocalDateKey } from '../utils/profileUtils.js';
import CalendarAgendaView from './CalendarComponents/CalendarAgendaView.jsx';
import CalendarMonthGrid from './CalendarComponents/CalendarMonthGrid.jsx';
import DayInspectorModal from './CalendarComponents/DayInspectorModal.jsx';
import MeetingDelayModal from './CalendarComponents/MeetingDelayModal.jsx';
import MeetingFormModal from './CalendarComponents/MeetingFormModal.jsx';
import {
  BORDER_LIGHT,
  BRAND_PURPLE,
  BRAND_PURPLE_HOV,
  PRIMARY_NAVY,
  corporateInputStyle,
} from './CalendarComponents/calendarTheme.js';

const GOOGLE_CLIENT_ID = '600998152273-t58c63k8l1vk772cqrnhocil9f1qo35u.apps.googleusercontent.com';

const EMPTY_FORM = {
  title: '',
  startTime: '10:00',
  endTime: '11:00',
  allDay: false,
  hasGoogleMeet: true,
  meetLink: '',
  attendees: '',
  location: '',
  description: '',
  sendEmailAutomatically: true,
};

function Calendar({ currentUser }) {
  const todayKey = getLocalDateKey();

  /* ── Tab activ: 'agenda' (Listă Ședințe) | 'month' (Grilă Lunară) ── */
  const [activeTab, setActiveTab] = useState('agenda');

  /* ── Navigare Calendar ── */
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [nowTime, setNowTime] = useState(new Date());

  /* ── Evenimente ── */
  const [events, setEvents] = useState(() => {
    try {
      const saved = localStorage.getItem('calendar_local_events');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  /* ── Modale & Stări UI ── */
  const [showEventModal, setShowEventModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [delayModalEvent, setDelayModalEvent] = useState(null);
  const [delayInput, setDelayInput] = useState('15 minute');
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('success');

  /* ── Căutare Rapidă & Filtre ── */
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [quickFilter, setQuickFilter] = useState('all');

  /* ── Month/Year Picker ── */
  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const [showYearPicker, setShowYearPicker] = useState(false);

  /* ── Google OAuth Token ── */
  const [googleToken, setGoogleToken] = useState(() => localStorage.getItem('google_access_token') || null);
  const [eventForm, setEventForm] = useState(EMPTY_FORM);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const showToast = useCallback((msg, type = 'success') => {
    setToastMessage(msg);
    setToastType(type);
    window.setTimeout(() => setToastMessage(''), 5000);
  }, []);

  // Timer ședințe live
  useEffect(() => {
    const t = window.setInterval(() => setNowTime(new Date()), 20000);
    return () => window.clearInterval(t);
  }, []);

  // Închide picker-ele când se face click în afara lor
  useEffect(() => {
    const handler = () => {
      setShowMonthPicker(false);
      setShowYearPicker(false);
    };
    document.addEventListener('click', handler);
    return () => document.removeEventListener('click', handler);
  }, []);

  // Persistență locală & sincronizare prezență Meet
  useEffect(() => {
    const local = events.filter((e) => !e.isGoogle);
    localStorage.setItem('calendar_local_events', JSON.stringify(local));
    window.dispatchEvent(new Event('calendar_events_updated'));
  }, [events]);

  // Încărcare din backend prin calendarApi
  useEffect(() => {
    fetchAllCalendarEvents()
      .then((data) => {
        if (!Array.isArray(data) || data.length === 0) return;
        setEvents((prev) => {
          const googleOnly = prev.filter((e) => e.isGoogle);
          const mapped = data.map((b) => ({
            id: b.id ? `be-${b.id}` : `local-${Date.now()}`,
            backendId: b.id,
            userId: b.userId,
            title: b.title,
            description: b.description || '',
            date: b.eventDate,
            startTime: b.startTime || '10:00',
            endTime: b.endTime || '11:00',
            allDay: Boolean(b.allDay),
            recurrence: b.recurrence || 'none',
            hasGoogleMeet: Boolean(b.hasVideoMeet || b.meetLink),
            meetLink: b.meetLink || '',
            location: b.location || '',
            attendees: b.attendees || '',
            completed: Boolean(b.completed),
            isDelayed: Boolean(b.isDelayed),
            delayReason: b.delayReason || '',
            isGoogle: false,
          }));
          const ids = new Set(mapped.map((m) => m.id));
          const remLocal = prev.filter((p) => !p.isGoogle && !ids.has(p.id));
          return [...mapped, ...remLocal, ...googleOnly];
        });
      })
      .catch(() => { /* fallback local storage */ });
  }, []);

  // Google OAuth GSI
  useEffect(() => {
    const initGsi = () => {
      if (window.google?.accounts?.oauth2) {
        try {
          window.google.accounts.oauth2.initTokenClient({
            client_id: GOOGLE_CLIENT_ID,
            scope: [
              'https://www.googleapis.com/auth/calendar.events',
              'https://www.googleapis.com/auth/calendar',
            ].join(' '),
            callback: (resp) => {
              if (resp?.access_token) {
                setGoogleToken(resp.access_token);
                localStorage.setItem('google_access_token', resp.access_token);
                showToast('Conectat cu Google Calendar.', 'success');
              }
            },
          });
        } catch { /* ignore gsi init issue */ }
      }
    };
    initGsi();
    const t = window.setTimeout(initGsi, 1500);
    return () => window.clearTimeout(t);
  }, [showToast]);

  // Sincronizare Google Events prin calendarApi
  useEffect(() => {
    if (!googleToken) return;
    const tMin = new Date(year, month, 1).toISOString();
    const tMax = new Date(year, month + 1, 0, 23, 59, 59).toISOString();

    fetchGoogleCalendarEvents(googleToken, tMin, tMax)
      .then((data) => {
        const parsed = (data.items || []).map((item) => {
          const startRaw = item.start?.dateTime || item.start?.date;
          const endRaw = item.end?.dateTime || item.end?.date;
          const isAllDay = !item.start?.dateTime;
          const meetUri =
            item.hangoutLink ||
            item.conferenceData?.entryPoints?.find((ep) => ep.entryPointType === 'video')?.uri ||
            '';

          return {
            id: item.id,
            title: item.summary || 'Fără titlu',
            description: item.description || '',
            location: item.location || '',
            date: startRaw ? startRaw.split('T')[0] : '',
            startTime: isAllDay ? '00:00' : startRaw.split('T')[1].substring(0, 5),
            endTime: isAllDay ? '23:59' : endRaw ? endRaw.split('T')[1].substring(0, 5) : '',
            allDay: isAllDay,
            hasGoogleMeet: Boolean(meetUri),
            meetLink: meetUri,
            attendees: item.attendees ? item.attendees.map((a) => a.email).join(', ') : '',
            isGoogle: true,
          };
        });
        setEvents((prev) => [...prev.filter((e) => !e.isGoogle), ...parsed]);
        showToast('Sincronizare completă cu Google Calendar.');
      })
      .catch((err) => {
        if (err?.status === 401) {
          setGoogleToken(null);
          localStorage.removeItem('google_access_token');
        }
      });
  }, [googleToken, year, month, showToast]);

  const copyToClipboard = (text, label = 'Link-ul a fost copiat în clipboard.') => {
    if (!text) return;
    navigator.clipboard.writeText(text).catch(() => {});
    showToast(label, 'success');
  };

  /* ── Trimitere Automată Invitații Email & In-App ── */
  const sendEmailInvitesAutomatically = async (title, dateStr, startTime, endTime, meetLink, attendeesStr, description) => {
    if (!attendeesStr || !attendeesStr.trim()) return;
    const emailList = attendeesStr
      .split(',')
      .map((e) => e.trim())
      .filter((e) => e.includes('@'));
    if (emailList.length === 0) return;

    try {
      const data = await sendMeetingInviteEmails({
        toEmails: emailList,
        eventTitle: title,
        eventDate: dateStr,
        startTime,
        meetLink,
        senderName: currentUser?.username || currentUser?.email || 'Echipa Proiect IS',
        description,
      });
      if (data) {
        if (data.sentViaSmtp) {
          showToast(`Invitațiile pe email au fost expediate cu succes către ${emailList.length} participanți.`, 'success');
        } else {
          showToast('Invitațiile au fost înregistrate. Pentru expedierea automată din Gmail este necesară o Parolă de Aplicație.', 'info');
        }
      }
    } catch { /* ignore email failure */ }

    try {
      await sendCalendarInviteNotifications({
        senderUserId: currentUser?.id || null,
        senderName: currentUser?.username || currentUser?.email || 'Utilizator',
        eventTitle: title,
        eventDate: dateStr,
        eventStartTime: startTime,
        meetLink,
        attendeeEmails: emailList,
      });
    } catch { /* ignore notif failure */ }

    if (googleToken) {
      try {
        const startIso = new Date(`${dateStr}T${startTime || '10:00'}:00`).toISOString();
        const endIso = new Date(`${dateStr}T${endTime || '11:00'}:00`).toISOString();
        await createGoogleCalendarEvent(googleToken, {
          summary: title,
          description: description || '',
          start: { dateTime: startIso },
          end: { dateTime: endIso },
          attendees: emailList.map((email) => ({ email })),
          conferenceData: {
            createRequest: {
              requestId: `conf-${Date.now()}`,
              conferenceSolutionKey: { type: 'hangoutsMeet' },
            },
          },
        });
      } catch { /* ignore gcal error */ }
    }
  };

  const handleResendInvites = async (ev) => {
    if (!ev.attendees) return;
    await sendEmailInvitesAutomatically(
      ev.title,
      ev.date,
      ev.startTime,
      ev.endTime,
      ev.meetLink || 'https://meet.google.com/new',
      ev.attendees,
      ev.description
    );
  };

  /* ── CRUD & Prezență Meet ── */
  const isMeetingLiveNow = useCallback(
    (ev) => {
      if (ev.date !== todayKey || ev.allDay || !ev.startTime) return false;
      const nowHM = nowTime.toTimeString().substring(0, 5);
      const endHM = ev.endTime || '23:59';
      return nowHM >= ev.startTime && nowHM <= endHM;
    },
    [nowTime, todayKey]
  );

  const handleJoinMeet = (ev, meetUrl) => {
    enterMeetSession(currentUser?.id, {
      id: ev.id,
      title: ev.title,
      meetLink: meetUrl,
      date: ev.date,
      endTime: ev.endTime,
    });
  };

  const openAddModal = (dateToUse = selectedDate) => {
    setSelectedDate(dateToUse);
    setEventForm({ ...EMPTY_FORM });
    setEditingId(null);
    setShowEventModal(true);
  };

  const handleEditClick = (ev) => {
    setEditingId(ev.id);
    setSelectedDate(ev.date);
    setEventForm({
      title: ev.title,
      startTime: ev.startTime || '10:00',
      endTime: ev.endTime || '11:00',
      allDay: Boolean(ev.allDay),
      hasGoogleMeet: Boolean(ev.meetLink || ev.hasGoogleMeet),
      meetLink: ev.meetLink || '',
      attendees: ev.attendees || '',
      location: ev.location || '',
      description: ev.description || '',
      sendEmailAutomatically: true,
    });
    setShowEventModal(true);
  };

  const handleSaveEvent = async (e) => {
    e.preventDefault();
    if (!eventForm.title.trim()) {
      showToast('Introduceți titlul ședinței.', 'warn');
      return;
    }
    if (!eventForm.allDay && eventForm.endTime <= eventForm.startTime) {
      showToast('Ora de încheiere trebuie să fie ulterioară orei de început.', 'warn');
      return;
    }

    let computedMeetLink = eventForm.hasGoogleMeet ? eventForm.meetLink.trim() : '';
    if (eventForm.hasGoogleMeet && !computedMeetLink) {
      computedMeetLink = 'https://meet.google.com/new';
    }

    if (editingId) {
      setEvents((prev) =>
        prev.map((ev) => (ev.id === editingId ? { ...ev, ...eventForm, meetLink: computedMeetLink, date: selectedDate } : ev))
      );

      const existing = events.find((ev) => ev.id === editingId);
      if (existing?.backendId) {
        updateCalendarEvent(existing.backendId, {
          title: eventForm.title,
          description: eventForm.description,
          eventDate: selectedDate,
          startTime: eventForm.startTime,
          endTime: eventForm.endTime,
          allDay: eventForm.allDay,
          hasVideoMeet: eventForm.hasGoogleMeet,
          meetLink: computedMeetLink,
          location: eventForm.location,
          attendees: eventForm.attendees,
        }).catch(() => {});
      }

      setShowEventModal(false);
      showToast('Ședința a fost actualizată.');
      return;
    }

    const baseItem = {
      id: `local-${Date.now()}`,
      ...eventForm,
      date: selectedDate,
      meetLink: computedMeetLink,
      isGoogle: false,
      userId: currentUser?.id || null,
    };

    try {
      const saved = await createCalendarEvent({
        title: eventForm.title,
        description: eventForm.description,
        eventDate: selectedDate,
        startTime: eventForm.startTime,
        endTime: eventForm.endTime,
        allDay: eventForm.allDay,
        hasVideoMeet: eventForm.hasGoogleMeet,
        meetLink: computedMeetLink,
        location: eventForm.location,
        attendees: eventForm.attendees,
        userId: currentUser?.id || null,
      });
      if (saved?.id) baseItem.backendId = saved.id;
    } catch { /* fallback local only */ }

    setEvents((prev) => [...prev, baseItem]);

    const hasAttendees = Boolean(eventForm.attendees && eventForm.attendees.trim());
    if (hasAttendees && eventForm.sendEmailAutomatically) {
      sendEmailInvitesAutomatically(
        eventForm.title,
        selectedDate,
        eventForm.startTime,
        eventForm.endTime,
        computedMeetLink,
        eventForm.attendees,
        eventForm.description
      );
    } else {
      showToast('Ședința a fost programată cu succes.');
    }

    setShowEventModal(false);
  };

  const handleDeleteEvent = (ev) => {
    if (!window.confirm(`Confirmați ștergerea ședinței "${ev.title}"?`)) return;
    if (ev.backendId) {
      deleteCalendarEvent(ev.backendId).catch(() => {});
    }
    setEvents((prev) => prev.filter((e) => e.id !== ev.id));
    showToast('Ședința a fost ștearsă.');
  };

  const canModifyMeeting = useCallback(
    (ev) => {
      if (!currentUser) return true;
      if (isAdminUser(currentUser)) return true;
      if (ev.userId && currentUser.id && String(ev.userId) === String(currentUser.id)) return true;
      if (!ev.userId) return true;
      return false;
    },
    [currentUser]
  );

  const handleSaveDelay = async (ev, delayText) => {
    const isDelayed = Boolean(delayText && delayText.trim());
    const reasonStr = isDelayed ? `Amânată (+${delayText.trim()})` : '';

    setEvents((prev) => prev.map((e) => (e.id === ev.id ? { ...e, isDelayed, delayReason: reasonStr } : e)));

    if (ev.backendId) {
      try {
        await updateCalendarEvent(ev.backendId, { isDelayed, delayReason: reasonStr });
      } catch { /* ignore */ }
    }

    setDelayModalEvent(null);
    showToast(
      isDelayed
        ? `Ședința „${ev.title}” a fost marcată ca AMÂNATĂ (${reasonStr}).`
        : `Amânarea pentru „${ev.title}” a fost anulată.`,
      isDelayed ? 'warn' : 'success'
    );
  };

  /* ── Filtrări & Agendă ── */
  const periodScopedEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((ev) => {
      if (quickFilter === 'today' && ev.date !== todayKey) return false;
      if (quickFilter === 'all' && ev.date && ev.date < todayKey) return false;
      if (quickFilter === 'past' && (!ev.date || ev.date >= todayKey)) return false;

      if (q) {
        const matchesTitle = ev.title?.toLowerCase().includes(q);
        const matchesDesc = ev.description?.toLowerCase().includes(q);
        const matchesLoc = ev.location?.toLowerCase().includes(q);
        const matchesAtt = ev.attendees?.toLowerCase().includes(q);
        if (!matchesTitle && !matchesDesc && !matchesLoc && !matchesAtt) return false;
      }
      return true;
    });
  }, [events, quickFilter, searchQuery, todayKey]);

  const filteredEvents = useMemo(() => {
    return periodScopedEvents.filter((ev) => {
      const isVideo = Boolean(ev.meetLink || ev.hasGoogleMeet);
      if (filterType === 'video' && !isVideo) return false;
      if (filterType === 'events' && isVideo) return false;
      return true;
    });
  }, [periodScopedEvents, filterType]);

  const selectedDayEvents = useMemo(
    () =>
      events
        .filter((ev) => ev.date === selectedDate)
        .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || '')),
    [events, selectedDate]
  );

  const agendaEvents = useMemo(
    () =>
      [...filteredEvents].sort(
        (a, b) => a.date.localeCompare(b.date) || (a.startTime || '').localeCompare(b.startTime || '')
      ),
    [filteredEvents]
  );

  const videoEventsCount = useMemo(
    () => periodScopedEvents.filter((e) => Boolean(e.meetLink || e.hasGoogleMeet)).length,
    [periodScopedEvents]
  );

  return (
    <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '28px 24px', fontFamily: 'Inter, system-ui, -apple-system, sans-serif', color: '#0f172a' }}>
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            backgroundColor: toastType === 'warn' ? '#92400e' : '#1e293b',
            color: '#ffffff',
            padding: '14px 22px',
            borderRadius: '10px',
            boxShadow: '0 10px 25px rgba(0,0,0,0.25)',
            zIndex: 99999,
            fontWeight: '600',
            fontSize: '13px',
            maxWidth: '440px',
            borderLeft: `4px solid ${toastType === 'warn' ? '#f59e0b' : '#3b82f6'}`,
            lineHeight: 1.5,
          }}
        >
          {toastMessage}
        </div>
      )}

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes popIn {
          from { opacity: 0; transform: scale(0.96); }
          to { opacity: 1; transform: scale(1); }
        }
        .calendar-tab-btn {
          position: relative;
          background: transparent;
          border: none;
          color: #64748b;
          font-size: 13px;
          font-weight: 700;
          padding: 9px 18px;
          cursor: pointer;
          transition: all 0.2s ease;
          display: flex;
          align-items: center;
          gap: 6px;
          border-radius: 8px;
        }
        .calendar-tab-btn:hover { color: #0f172a; background-color: #ffffff; }
        .calendar-tab-btn.active { color: #0f172a; background-color: #ffffff; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
        .calendar-tab-btn.active::after {
          content: '';
          position: absolute;
          bottom: 2px;
          left: 15%;
          right: 15%;
          height: 3px;
          background: linear-gradient(90deg, #ec4899, #8b5cf6);
          border-radius: 3px;
          box-shadow: 0 0 8px rgba(236, 72, 153, 0.5);
        }
      `}</style>

      {/* Antet */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '14px', borderBottom: '1px solid #e2e8f0', paddingBottom: '18px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '24px', fontWeight: '800', color: PRIMARY_NAVY }}>
            📅 Calendar & Ședințe
          </h1>
          <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#64748b' }}>
            Programul activităților și ședințelor de lucru ale echipei
          </p>
        </div>

        <button
          onClick={() => openAddModal()}
          style={{
            padding: '10px 22px',
            cursor: 'pointer',
            backgroundColor: BRAND_PURPLE,
            color: '#ffffff',
            border: 'none',
            borderRadius: '8px',
            fontWeight: '700',
            fontSize: '13px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: '0 2px 6px rgba(90,61,92,0.25)',
            transition: 'background 0.15s',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = BRAND_PURPLE_HOV; }}
          onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = BRAND_PURPLE; }}
        >
          + Programează Ședință
        </button>
      </div>

      {/* Tab-uri & Filtre */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '22px', flexWrap: 'wrap', gap: '14px' }}>
        <div style={{ display: 'flex', gap: '4px', backgroundColor: '#f1f5f9', padding: '4px', borderRadius: '10px' }}>
          {[
            { id: 'agenda', icon: '📋', label: `Agendă (${agendaEvents.length})` },
            { id: 'month', icon: '📅', label: 'Vedere Lunară' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`calendar-tab-btn ${activeTab === tab.id ? 'active' : ''}`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <span style={{ position: 'absolute', left: '10px', fontSize: '13px', color: '#94a3b8', pointerEvents: 'none' }}>🔍</span>
            <input
              type="text"
              placeholder="Căutare ședință..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                ...corporateInputStyle,
                width: '180px',
                paddingLeft: '32px',
                paddingRight: searchQuery ? '28px' : '10px',
                paddingTop: '7px',
                paddingBottom: '7px',
                fontSize: '13px',
              }}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                title="Șterge text"
                style={{
                  position: 'absolute',
                  right: '8px',
                  background: '#e2e8f0',
                  border: 'none',
                  borderRadius: '50%',
                  width: '18px',
                  height: '18px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '10px',
                  fontWeight: '800',
                  color: '#475569',
                  cursor: 'pointer',
                }}
              >
                ✕
              </button>
            )}
          </div>

          <div style={{ display: 'flex', gap: '3px', backgroundColor: '#f8fafc', border: BORDER_LIGHT, padding: '3px', borderRadius: '8px' }}>
            {[
              { id: 'all', label: `Toate (${periodScopedEvents.length})` },
              { id: 'video', label: `🎥 Video (${videoEventsCount})` },
              { id: 'events', label: `📅 Evenimente (${Math.max(0, periodScopedEvents.length - videoEventsCount)})` },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setFilterType(f.id)}
                style={{
                  padding: '5px 11px',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  fontSize: '12px',
                  backgroundColor: filterType === f.id ? PRIMARY_NAVY : 'transparent',
                  color: filterType === f.id ? '#ffffff' : '#64748b',
                }}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: '3px', backgroundColor: '#f8fafc', border: BORDER_LIGHT, padding: '3px', borderRadius: '8px' }}>
            {[
              { id: 'all', label: 'Active' },
              { id: 'today', label: 'Astăzi' },
              { id: 'past', label: 'Trecute' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setQuickFilter(f.id)}
                style={{
                  padding: '5px 11px',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  fontSize: '12px',
                  backgroundColor: quickFilter === f.id ? BRAND_PURPLE : 'transparent',
                  color: quickFilter === f.id ? '#ffffff' : '#64748b',
                }}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {activeTab === 'agenda' && (
        <CalendarAgendaView
          agendaEvents={agendaEvents}
          searchQuery={searchQuery}
          todayKey={todayKey}
          isMeetingLiveNow={isMeetingLiveNow}
          canModifyMeeting={canModifyMeeting}
          onJoinMeet={handleJoinMeet}
          onSaveDelay={handleSaveDelay}
          onOpenDelayModal={(ev) => { setDelayModalEvent(ev); setDelayInput('15 minute'); }}
          onResendInvites={handleResendInvites}
          onCopyMeetLink={copyToClipboard}
          onEditEvent={handleEditClick}
          onDeleteEvent={handleDeleteEvent}
        />
      )}

      {activeTab === 'month' && (
        <CalendarMonthGrid
          year={year}
          month={month}
          todayKey={todayKey}
          selectedDate={selectedDate}
          events={events}
          isMeetingLiveNow={isMeetingLiveNow}
          showMonthPicker={showMonthPicker}
          showYearPicker={showYearPicker}
          onToggleMonthPicker={() => { setShowMonthPicker((p) => !p); setShowYearPicker(false); }}
          onToggleYearPicker={() => { setShowYearPicker((p) => !p); setShowMonthPicker(false); }}
          onSelectDate={setSelectedDate}
          onChangeMonthYear={(y, m) => {
            setCurrentDate(new Date(y, m, 1));
            setShowMonthPicker(false);
            setShowYearPicker(false);
          }}
          onGoToday={() => {
            const n = new Date();
            setCurrentDate(n);
            setSelectedDate(todayKey);
          }}
          onOpenDayInspector={() => setInspectorOpen(true)}
        />
      )}

      <MeetingDelayModal
        delayModalEvent={delayModalEvent}
        delayInput={delayInput}
        onChangeDelayInput={setDelayInput}
        onClose={() => setDelayModalEvent(null)}
        onConfirmDelay={handleSaveDelay}
      />

      <MeetingFormModal
        isOpen={showEventModal}
        editingId={editingId}
        selectedDate={selectedDate}
        eventForm={eventForm}
        onChangeSelectedDate={setSelectedDate}
        onChangeEventForm={setEventForm}
        onClose={() => setShowEventModal(false)}
        onSubmit={handleSaveEvent}
      />

      <DayInspectorModal
        isOpen={inspectorOpen}
        selectedDate={selectedDate}
        todayKey={todayKey}
        selectedDayEvents={selectedDayEvents}
        isMeetingLiveNow={isMeetingLiveNow}
        canModifyMeeting={canModifyMeeting}
        onClose={() => setInspectorOpen(false)}
        onAddEventForDate={openAddModal}
        onEditEvent={handleEditClick}
        onDeleteEvent={handleDeleteEvent}
        onJoinMeet={handleJoinMeet}
        onSaveDelay={handleSaveDelay}
        onOpenDelayModal={(ev) => { setDelayModalEvent(ev); setDelayInput('15 minute'); }}
        onCopyMeetLink={copyToClipboard}
      />
    </div>
  );
}

export default Calendar;
