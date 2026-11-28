import {
  BORDER_LIGHT,
  CARD_BG,
  CARD_SHADOW,
  PRIMARY_NAVY,
  RADIUS_LG,
  formatRelativeDate,
  getDayName,
} from './calendarTheme.js';

export default function CalendarAgendaView({
  agendaEvents,
  searchQuery,
  todayKey,
  isMeetingLiveNow,
  canModifyMeeting,
  onJoinMeet,
  onSaveDelay,
  onOpenDelayModal,
  onResendInvites,
  onCopyMeetLink,
  onEditEvent,
  onDeleteEvent,
}) {
  return (
    <div style={{ backgroundColor: CARD_BG, borderRadius: RADIUS_LG, border: BORDER_LIGHT, boxShadow: CARD_SHADOW, overflow: 'hidden', animation: 'fadeIn 0.25s ease' }}>
      <div style={{ padding: '18px 24px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '16px', color: PRIMARY_NAVY, fontWeight: '700' }}>
            Program Ședințe Echipă
          </h3>
          <span style={{ fontSize: '13px', color: '#64748b' }}>
            Invitațiile sunt expediate automat prin contul oficial <strong>proiect.is19@gmail.com</strong>
          </span>
        </div>
        <span style={{ fontSize: '12px', fontWeight: '600', color: '#64748b', backgroundColor: '#f8fafc', padding: '5px 10px', borderRadius: '6px', border: BORDER_LIGHT }}>
          {agendaEvents.length} {agendaEvents.length === 1 ? 'activitate afișată' : 'activități afișate'}
        </span>
      </div>

      {agendaEvents.length === 0 ? (
        <div style={{ padding: '60px 24px', textAlign: 'center', color: '#64748b' }}>
          <div style={{ fontSize: '36px', marginBottom: '12px' }}>📅</div>
          <p style={{ margin: 0, fontSize: '14px', fontWeight: '600' }}>
            Nicio ședință înregistrată {searchQuery ? `pentru căutarea „${searchQuery}”` : ''}.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {agendaEvents.map((ev, index) => {
            const isLive = isMeetingLiveNow(ev);
            const relDate = formatRelativeDate(ev.date);
            const dayName = getDayName(ev.date);
            const isPast = ev.date < todayKey;
            const meetUrl = ev.meetLink || 'https://meet.google.com/new';
            const hasMeet = Boolean(ev.meetLink || ev.hasGoogleMeet);

            return (
              <div
                key={ev.id}
                style={{
                  padding: '16px 24px',
                  borderBottom: index < agendaEvents.length - 1 ? '1px solid #f1f5f9' : 'none',
                  borderLeft: hasMeet ? '3px solid #1a73e8' : '3px solid #5a3d5c',
                  backgroundColor: isLive ? '#fef2f2' : '#ffffff',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '20px',
                  flexWrap: 'wrap',
                  opacity: isPast ? 0.75 : 1,
                  transition: 'background-color 0.15s ease',
                }}
                onMouseEnter={(e) => { if (!isLive) e.currentTarget.style.backgroundColor = '#f8fafc'; }}
                onMouseLeave={(e) => { if (!isLive) e.currentTarget.style.backgroundColor = '#ffffff'; }}
              >
                {/* Interval orar & Dată */}
                <div style={{ minWidth: '150px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span
                      style={{
                        fontSize: '12px',
                        fontWeight: '700',
                        color: isLive ? '#dc2626' : PRIMARY_NAVY,
                        backgroundColor: isLive ? '#fee2e2' : '#f1f5f9',
                        border: isLive ? '1px solid #fecaca' : '1px solid #e2e8f0',
                        padding: '3px 8px',
                        borderRadius: '6px',
                        letterSpacing: '0.02em',
                      }}
                    >
                      {ev.allDay ? 'Toată ziua' : `${ev.startTime} – ${ev.endTime}`}
                    </span>
                    {isLive && (
                      <span style={{ fontSize: '10px', backgroundColor: '#dc2626', color: '#fff', padding: '2px 6px', borderRadius: '4px', fontWeight: '800' }}>
                        LIVE
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px', fontWeight: '500' }}>
                    {dayName}, {ev.date}
                    {relDate && <span style={{ marginLeft: '6px', color: '#2563eb', fontWeight: '600' }}>({relDate})</span>}
                  </div>
                </div>

                {/* Subiect & Detalii */}
                <div style={{ flex: 1, minWidth: '240px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '15px', fontWeight: '600', color: PRIMARY_NAVY }}>
                      {ev.title}
                    </span>
                    {ev.isDelayed && (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          backgroundColor: '#fef3c7',
                          border: '1px solid #fde68a',
                          color: '#b45309',
                          padding: '2px 8px',
                          borderRadius: '4px',
                          fontSize: '11px',
                          fontWeight: '700',
                        }}
                      >
                        ⏳ AMÂNATĂ {ev.delayReason ? `(${ev.delayReason})` : ''}
                      </span>
                    )}
                  </div>

                  {ev.description && (
                    <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#64748b', lineHeight: 1.4 }}>
                      {ev.description}
                    </p>
                  )}

                  {ev.isDelayed && (
                    <div style={{ marginTop: '5px', fontSize: '12px', color: '#b45309', fontWeight: '500' }}>
                      ⚠️ Notă: Organizatorul a decalat această ședință.
                    </div>
                  )}

                  {ev.attendees && (
                    <div style={{ marginTop: '6px', fontSize: '12px', color: '#475569', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: '600', color: '#94a3b8' }}>Participanți:</span>
                      {ev.attendees.split(',').map((email, i) => (
                        <span key={i} style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', color: '#334155', padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: '500' }}>
                          {email.trim()}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Acțiuni */}
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  {hasMeet && (
                    <a
                      href={meetUrl}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => onJoinMeet(ev, meetUrl)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        fontSize: '12px',
                        backgroundColor: isLive ? '#dc2626' : '#1a73e8',
                        color: '#ffffff',
                        padding: '7px 14px',
                        borderRadius: '6px',
                        fontWeight: '600',
                        textDecoration: 'none',
                        whiteSpace: 'nowrap',
                        boxShadow: isLive ? '0 1px 4px rgba(220,38,38,0.3)' : '0 1px 2px rgba(26,115,232,0.2)',
                        transition: 'background-color 0.15s ease',
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = isLive ? '#b91c1c' : '#1557b0'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = isLive ? '#dc2626' : '#1a73e8'; }}
                    >
                      {isLive ? '🔴 Conectare Live' : '🎥 Intră în Meet'}
                    </a>
                  )}

                  {canModifyMeeting(ev) && (
                    ev.isDelayed ? (
                      <button
                        onClick={() => onSaveDelay(ev, '')}
                        title="Resetează amânarea și revino la programul normal"
                        style={{
                          padding: '7px 10px',
                          backgroundColor: '#fef3c7',
                          border: '1px solid #fde68a',
                          color: '#b45309',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontSize: '12px',
                          fontWeight: '600',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        ↺ Anulează Amânarea
                      </button>
                    ) : (
                      <button
                        onClick={() => onOpenDelayModal(ev)}
                        title="Marchează ședința ca amânată pentru participanți (fără email automat)"
                        style={{
                          padding: '7px 10px',
                          backgroundColor: '#fff7ed',
                          border: '1px solid #fed7aa',
                          color: '#c2410c',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontSize: '12px',
                          fontWeight: '600',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        ⏳ Amână
                      </button>
                    )
                  )}

                  {ev.attendees && (
                    <button
                      onClick={() => onResendInvites(ev)}
                      title="Retrimite invitația pe email tuturor participanților"
                      style={{
                        fontSize: '12px',
                        backgroundColor: '#ffffff',
                        color: '#334155',
                        border: BORDER_LIGHT,
                        padding: '7px 12px',
                        borderRadius: '6px',
                        fontWeight: '600',
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      ✉️ Retrimite Invitație
                    </button>
                  )}

                  {hasMeet && (
                    <button
                      onClick={() => onCopyMeetLink(meetUrl)}
                      title="Copiază link-ul conferinței"
                      style={{ padding: '7px 10px', backgroundColor: '#ffffff', border: BORDER_LIGHT, color: '#475569', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', fontWeight: '500' }}
                    >
                      Copiază Link
                    </button>
                  )}

                  <button
                    onClick={() => onEditEvent(ev)}
                    title="Modifică ședință"
                    style={{ padding: '7px 10px', backgroundColor: '#ffffff', border: BORDER_LIGHT, color: '#475569', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', fontWeight: '500' }}
                  >
                    Editează
                  </button>

                  <button
                    onClick={() => onDeleteEvent(ev)}
                    title="Șterge ședință"
                    style={{ padding: '7px 10px', backgroundColor: '#fff1f2', color: '#e11d48', border: '1px solid #ffe4e6', borderRadius: '6px', cursor: 'pointer', fontWeight: '700', fontSize: '12px' }}
                  >
                    ✕
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
