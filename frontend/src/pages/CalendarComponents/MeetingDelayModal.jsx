import { BORDER_LIGHT, PRIMARY_NAVY, corporateInputStyle, corporateLabelStyle } from './calendarTheme.js';

export default function MeetingDelayModal({
  delayModalEvent,
  delayInput,
  onChangeDelayInput,
  onClose,
  onConfirmDelay,
}) {
  if (!delayModalEvent) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15,23,42,0.6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10001,
        padding: '20px',
      }}
      onClick={onClose}
    >
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '14px',
          padding: '24px 28px',
          maxWidth: '460px',
          width: '100%',
          boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
          border: BORDER_LIGHT,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '17px', color: PRIMARY_NAVY, fontWeight: '700' }}>
              ⏳ Amână Ședința
            </h3>
            <span style={{ fontSize: '13px', color: '#64748b' }}>
              {delayModalEvent.title}
            </span>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer', color: '#94a3b8' }}
          >
            ✕
          </button>
        </div>

        <div style={{ marginBottom: '16px', fontSize: '13px', color: '#92400e', lineHeight: 1.5, backgroundColor: '#fffbeb', border: '1px solid #fde68a', padding: '12px 14px', borderRadius: '8px' }}>
          <strong>Notă:</strong> Ședința va apărea cu eticheta <strong>AMÂNATĂ / DELAYED</strong> pentru toți participanții invitați.
        </div>

        <div style={{ marginBottom: '16px' }}>
          <label style={corporateLabelStyle}>Presetări Rapide</label>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {['10 minute', '15 minute', '30 minute', '1 oră', 'Decalată'].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onChangeDelayInput(preset)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '6px',
                  border: delayInput === preset ? '1px solid #d97706' : BORDER_LIGHT,
                  backgroundColor: delayInput === preset ? '#fef3c7' : '#f8fafc',
                  color: delayInput === preset ? '#b45309' : '#334155',
                  fontSize: '12px',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              >
                +{preset}
              </button>
            ))}
          </div>
        </div>

        <div style={{ marginBottom: '20px' }}>
          <label style={corporateLabelStyle}>Motiv / Timp întârziere afișat participanților</label>
          <input
            type="text"
            value={delayInput}
            onChange={(e) => onChangeDelayInput(e.target.value)}
            placeholder="Ex: 15 minute / Discutăm la :45"
            style={corporateInputStyle}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
          <button
            type="button"
            onClick={onClose}
            style={{ padding: '9px 16px', backgroundColor: '#ffffff', border: BORDER_LIGHT, borderRadius: '6px', fontWeight: '600', fontSize: '13px', cursor: 'pointer', color: '#475569' }}
          >
            Anulează
          </button>
          <button
            type="button"
            onClick={() => onConfirmDelay(delayModalEvent, delayInput)}
            style={{ padding: '9px 18px', backgroundColor: '#d97706', color: '#ffffff', border: 'none', borderRadius: '6px', fontWeight: '700', fontSize: '13px', cursor: 'pointer', boxShadow: '0 1px 3px rgba(217,119,6,0.3)' }}
          >
            Confirmă Amânarea
          </button>
        </div>
      </div>
    </div>
  );
}
