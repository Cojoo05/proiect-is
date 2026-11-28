import { BORDER_LIGHT, BRAND_PURPLE, PRIMARY_NAVY, corporateInputStyle, corporateLabelStyle } from './calendarTheme.js';

export default function MeetingFormModal({
  isOpen,
  editingId,
  selectedDate,
  eventForm,
  onChangeSelectedDate,
  onChangeEventForm,
  onClose,
  onSubmit,
}) {
  if (!isOpen) return null;

  return (
    <div
      style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10001, padding: '20px' }}
      onClick={onClose}
    >
      <div
        style={{ backgroundColor: '#ffffff', borderRadius: '14px', padding: '28px', maxWidth: '500px', width: '100%', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1px solid #f1f5f9', paddingBottom: '14px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '17px', color: PRIMARY_NAVY, fontWeight: '700' }}>
              {editingId ? 'Editare Detalii Ședință' : 'Programare Ședință de Lucru'}
            </h3>
            <span style={{ fontSize: '12px', color: '#64748b' }}>
              {eventForm.attendees?.trim() && eventForm.sendEmailAutomatically
                ? <>Expediere automată a invitației prin <strong>proiect.is19@gmail.com</strong></>
                : 'Evenimentul se salvează direct în calendarul echipei'}
            </span>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer', color: '#94a3b8' }}>✕</button>
        </div>

        <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={corporateLabelStyle}>Subiect / Titlu Ședință *</label>
            <input
              type="text"
              placeholder="ex: Ședință Evaluare Etapa 2 Proiect IS"
              value={eventForm.title}
              onChange={(e) => onChangeEventForm({ ...eventForm, title: e.target.value })}
              required
              autoFocus
              style={corporateInputStyle}
            />
          </div>

          <div>
            <label style={corporateLabelStyle}>Dată Desfășurare</label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => onChangeSelectedDate(e.target.value)}
              required
              style={corporateInputStyle}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#334155', cursor: 'pointer', fontWeight: '600' }}>
              <input
                type="checkbox"
                checked={eventForm.allDay}
                onChange={(e) => onChangeEventForm({ ...eventForm, allDay: e.target.checked })}
                style={{ width: '16px', height: '16px', accentColor: BRAND_PURPLE }}
              />
              Ședință pentru întreaga zi
            </label>
          </div>

          {!eventForm.allDay && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={corporateLabelStyle}>Ora Început</label>
                <input
                  type="time"
                  value={eventForm.startTime}
                  onChange={(e) => onChangeEventForm({ ...eventForm, startTime: e.target.value })}
                  style={corporateInputStyle}
                />
              </div>
              <div>
                <label style={corporateLabelStyle}>Ora Încheiere</label>
                <input
                  type="time"
                  value={eventForm.endTime}
                  onChange={(e) => onChangeEventForm({ ...eventForm, endTime: e.target.value })}
                  style={corporateInputStyle}
                />
              </div>
            </div>
          )}

          <div style={{ backgroundColor: '#f8fafc', border: BORDER_LIGHT, borderRadius: '8px', padding: '14px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', color: PRIMARY_NAVY, cursor: 'pointer', fontWeight: '700' }}>
              <input
                type="checkbox"
                checked={eventForm.hasGoogleMeet}
                onChange={(e) => onChangeEventForm({ ...eventForm, hasGoogleMeet: e.target.checked })}
                style={{ width: '16px', height: '16px', accentColor: '#2563eb' }}
              />
              Conferință Google Meet integrată
            </label>

            {eventForm.hasGoogleMeet && (
              <div style={{ marginTop: '10px' }}>
                <input
                  type="url"
                  placeholder="Link Google Meet (implicit: meet.google.com/new)"
                  value={eventForm.meetLink}
                  onChange={(e) => onChangeEventForm({ ...eventForm, meetLink: e.target.value })}
                  style={{ ...corporateInputStyle, fontSize: '13px' }}
                />
              </div>
            )}
          </div>

          <div>
            <label style={corporateLabelStyle}>Participanți (Adrese Email, separate prin virgulă)</label>
            <input
              type="text"
              placeholder="coleg1@gmail.com, coleg2@gmail.com"
              value={eventForm.attendees}
              onChange={(e) => onChangeEventForm({ ...eventForm, attendees: e.target.value })}
              style={corporateInputStyle}
            />
          </div>

          {eventForm.attendees && (
            <div style={{ backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px', padding: '10px 14px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#166534', cursor: 'pointer', fontWeight: '600' }}>
                <input
                  type="checkbox"
                  checked={eventForm.sendEmailAutomatically}
                  onChange={(e) => onChangeEventForm({ ...eventForm, sendEmailAutomatically: e.target.checked })}
                  style={{ width: '16px', height: '16px', accentColor: '#166534' }}
                />
                Trimite automat invitațiile prin email de la proiect.is19@gmail.com
              </label>
            </div>
          )}

          <div>
            <label style={corporateLabelStyle}>Agendă Ședință / Note (Opțional)</label>
            <textarea
              placeholder="Obiective și teme discutate..."
              value={eventForm.description}
              onChange={(e) => onChangeEventForm({ ...eventForm, description: e.target.value })}
              rows={2}
              style={{ ...corporateInputStyle, resize: 'vertical' }}
            />
          </div>

          <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '8px', borderTop: '1px solid #f1f5f9', paddingTop: '14px' }}>
            <button
              type="button"
              onClick={onClose}
              style={{ padding: '9px 16px', backgroundColor: '#ffffff', color: '#64748b', border: BORDER_LIGHT, borderRadius: '6px', fontWeight: '600', cursor: 'pointer', fontSize: '13px' }}
            >
              Anulează
            </button>

            <button
              type="submit"
              style={{ padding: '9px 22px', backgroundColor: BRAND_PURPLE, color: '#ffffff', border: 'none', borderRadius: '6px', fontWeight: '700', fontSize: '13px', cursor: 'pointer' }}
            >
              {editingId
                ? 'Salvează Modificările'
                : eventForm.attendees?.trim() && eventForm.sendEmailAutomatically
                  ? 'Confirmă & Trimite Invitații'
                  : 'Programează Ședința'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
