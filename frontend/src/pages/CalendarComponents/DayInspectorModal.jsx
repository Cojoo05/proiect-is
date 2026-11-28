import { BORDER_LIGHT, BRAND_PURPLE, PRIMARY_NAVY, getDayName } from './calendarTheme.js';

export default function DayInspectorModal({
  isOpen,
  selectedDate,
  todayKey,
  selectedDayEvents,
  isMeetingLiveNow,
  canModifyMeeting,
  onClose,
  onAddEventForDate,
  onEditEvent,
  onDeleteEvent,
  onJoinMeet,
  onSaveDelay,
  onOpenDelayModal,
  onCopyMeetLink,
}) {
  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15,23,42,0.6)',
        backdropFilter: 'blur(10px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10000,
        padding: '20px',
      }}
      onClick={onClose}
    >
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          padding: '24px 26px',
          maxWidth: '470px',
          width: '92%',
          maxHeight: '85vh',
          overflowY: 'auto',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          border: BORDER_LIGHT,
          animation: 'popIn 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '18px', borderBottom: '1px solid #f1f5f9', paddingBottom: '14px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0, fontSize: '18px', color: PRIMARY_NAVY, fontWeight: '800' }}>
                📅 {getDayName(selectedDate)}, {selectedDate}
              </h3>
              {selectedDate < todayKey && (
                <span style={{ fontSize: '11px', backgroundColor: '#f1f5f9', color: '#475569', padding: '2px 8px', borderRadius: '4px', fontWeight: '700' }}>
                  Arhivă / Trecută
                </span>
              )}
              {selectedDate === todayKey && (
                <span style={{ fontSize: '11px', backgroundColor: '#dbeafe', color: '#1d4ed8', padding: '2px 8px', borderRadius: '4px', fontWeight: '700' }}>
                  Astăzi
                </span>
              )}
            </div>
            <div style={{ fontSize: '13px', color: '#64748b', marginTop: '4px' }}>
              {selectedDayEvents.length === 0
                ? 'Nicio ședință înregistrată în această zi'
                : `${selectedDayEvents.length} ${selectedDayEvents.length === 1 ? 'ședință înregistrată' : 'ședințe înregistrate'}`}
            </div>
          </div>
          <button
            onClick={onClose}
            style={{ background: '#f1f5f9', border: 'none', borderRadius: '50%', width: '30px', height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', cursor: 'pointer', color: '#64748b', fontWeight: '700' }}
          >
            ✕
          </button>
        </div>

        <button
          onClick={() => {
            onClose();
            onAddEventForDate(selectedDate);
          }}
          style={{
            width: '100%',
            padding: '10px',
            backgroundColor: BRAND_PURPLE,
            color: '#fff',
            border: 'none',
            borderRadius: '8px',
            fontWeight: '700',
            fontSize: '13px',
            cursor: 'pointer',
            marginBottom: '18px',
            boxShadow: '0 2px 6px rgba(90,61,92,0.25)',
          }}
        >
          + Programează Ședință pe {selectedDate}
        </button>

        {selectedDayEvents.length === 0 ? (
          <div style={{ padding: '36px 16px', textAlign: 'center', color: '#94a3b8', backgroundColor: '#f8fafc', borderRadius: '10px', border: '1px dashed #cbd5e1' }}>
            <div style={{ fontSize: '32px', marginBottom: '8px' }}>☕</div>
            <div style={{ fontSize: '14px', fontWeight: '600', color: '#475569' }}>
              Nicio ședință înregistrată în această zi
            </div>
            <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '4px' }}>
              {selectedDate < todayKey ? 'Nu au existat întâlniri înregistrate în această dată.' : 'Apasă butonul de mai sus pentru a programa o ședință.'}
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {selectedDayEvents.map((ev) => {
              const isLive = isMeetingLiveNow(ev);
              const isPast = ev.date < todayKey;
              const meetUrl = ev.meetLink || 'https://meet.google.com/new';
              const hasMeet = Boolean(ev.meetLink || ev.hasGoogleMeet);

              return (
                <div
                  key={ev.id}
                  style={{
                    padding: '16px',
                    borderRadius: '10px',
                    backgroundColor: isLive ? '#fef2f2' : isPast ? '#f8fafc' : '#ffffff',
                    border: isLive ? '1px solid #fecaca' : BORDER_LIGHT,
                    borderLeft: `4px solid ${isLive ? '#dc2626' : ev.isDelayed ? '#d97706' : isPast ? '#94a3b8' : '#2563eb'}`,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: '700', color: PRIMARY_NAVY, fontSize: '15px' }}>
                          {ev.title}
                        </span>
                        {isLive && (
                          <span style={{ fontSize: '10px', backgroundColor: '#dc2626', color: '#fff', padding: '2px 6px', borderRadius: '4px', fontWeight: '800' }}>
                            ● LIVE ACUM
                          </span>
                        )}
                        {ev.isDelayed && (
                          <span style={{ fontSize: '10px', backgroundColor: '#fef3c7', color: '#b45309', border: '1px solid #fde68a', padding: '2px 6px', borderRadius: '4px', fontWeight: '700' }}>
                            ⏳ AMÂNATĂ {ev.delayReason ? `(${ev.delayReason})` : ''}
                          </span>
                        )}
                        {isPast && !isLive && (
                          <span style={{ fontSize: '10px', backgroundColor: '#e2e8f0', color: '#475569', padding: '2px 6px', borderRadius: '4px', fontWeight: '600' }}>
                            ✓ Încheiată
                          </span>
                        )}
                      </div>

                      <div style={{ fontSize: '12px', color: '#2563eb', fontWeight: '600', marginTop: '4px' }}>
                        ⏰ {ev.allDay ? 'Toată ziua' : `${ev.startTime} – ${ev.endTime}`}
                      </div>

                      {ev.description && (
                        <div style={{ fontSize: '13px', color: '#475569', marginTop: '6px', lineHeight: 1.4 }}>
                          {ev.description}
                        </div>
                      )}

                      {ev.attendees && (
                        <div style={{ fontSize: '11px', color: '#64748b', marginTop: '6px', display: 'flex', gap: '4px', flexWrap: 'wrap', alignItems: 'center' }}>
                          <span>Participanți:</span>
                          {ev.attendees.split(',').map((email, i) => (
                            <span key={i} style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', padding: '1px 6px', borderRadius: '4px', color: '#334155' }}>
                              {email.trim()}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        onClick={() => { onClose(); onEditEvent(ev); }}
                        title="Editează ședință"
                        style={{ background: '#ffffff', border: BORDER_LIGHT, borderRadius: '6px', padding: '5px 8px', cursor: 'pointer', fontSize: '12px' }}
                      >
                        ✏️
                      </button>
                      <button
                        onClick={() => onDeleteEvent(ev)}
                        title="Șterge ședință"
                        style={{ background: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: '6px', padding: '5px 8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px' }}
                      >
                        ✕
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '8px', marginTop: '12px', flexWrap: 'wrap' }}>
                    {hasMeet && (
                      <a
                        href={meetUrl}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => onJoinMeet(ev, meetUrl)}
                        style={{
                          fontSize: '12px',
                          backgroundColor: isLive ? '#dc2626' : '#1a73e8',
                          color: '#fff',
                          padding: '6px 12px',
                          borderRadius: '6px',
                          fontWeight: '600',
                          textDecoration: 'none',
                        }}
                      >
                        {isLive ? '🔴 Conectare Live' : '🎥 Intră în Meet'}
                      </a>
                    )}

                    {canModifyMeeting(ev) && (
                      ev.isDelayed ? (
                        <button
                          onClick={() => onSaveDelay(ev, '')}
                          style={{ fontSize: '12px', backgroundColor: '#fef3c7', border: '1px solid #fde68a', color: '#b45309', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer', fontWeight: '600' }}
                        >
                          ↺ Resetează Amânarea
                        </button>
                      ) : (
                        <button
                          onClick={() => { onClose(); onOpenDelayModal(ev); }}
                          style={{ fontSize: '12px', backgroundColor: '#fff7ed', border: '1px solid #fed7aa', color: '#c2410c', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer', fontWeight: '600' }}
                        >
                          ⏳ Amână
                        </button>
                      )
                    )}

                    {hasMeet && (
                      <button
                        onClick={() => onCopyMeetLink(meetUrl)}
                        style={{ fontSize: '12px', backgroundColor: '#ffffff', border: BORDER_LIGHT, color: '#475569', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer', fontWeight: '500' }}
                      >
                        Copiază Link
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
