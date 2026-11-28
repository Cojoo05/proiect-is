import { useState } from 'react';
import { STATUS_NOTE_PRESETS } from '../../../utils/profileUtils.js';
import { IconCalendar, IconMail, IconMessage } from './ProfileIcons.jsx';

export default function ProfileOverviewTab({
  profile,
  email,
  onSaveStatusNote,
}) {
  const [editingNote, setEditingNote] = useState(false);
  const [draftNote, setDraftNote] = useState(profile.statusNote || '');

  const handleOpenNoteEditor = () => {
    setDraftNote(profile.statusNote || '');
    setEditingNote(true);
  };

  const handleSaveNote = (noteText) => {
    onSaveStatusNote(noteText);
    setEditingNote(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', animation: 'fadeInScale 0.2s ease' }}>
      {/* Bară discretă Status Personalizat */}
      <div
        style={{
          padding: '12px 16px',
          backgroundColor: '#f8fafc',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
        }}
      >
        {!editingNote ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
              <IconMessage size={15} color="#5865F2" />
              {profile.statusNote ? (
                <span style={{ fontSize: '13px', fontWeight: '600', color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {profile.statusNote}
                </span>
              ) : (
                <span style={{ fontSize: '13px', color: '#64748b' }}>
                  Setează un mesaj scurt de status pentru colegii tăi...
                </span>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
              {profile.statusNote && (
                <button
                  type="button"
                  onClick={() => onSaveStatusNote('')}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '7px',
                    border: '1px solid #e2e8f0',
                    backgroundColor: '#ffffff',
                    color: '#64748b',
                    fontSize: '11px',
                    fontWeight: '600',
                    cursor: 'pointer',
                  }}
                >
                  Șterge
                </button>
              )}
              <button
                type="button"
                onClick={handleOpenNoteEditor}
                style={{
                  padding: '5px 12px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#ffffff',
                  color: '#334155',
                  fontSize: '12px',
                  fontWeight: '700',
                  cursor: 'pointer',
                }}
              >
                {profile.statusNote ? 'Modifică status' : 'Adaugă mesaj'}
              </button>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <input
                type="text"
                value={draftNote}
                onChange={(e) => setDraftNote(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveNote(draftNote);
                  if (e.key === 'Escape') setEditingNote(false);
                }}
                placeholder="Ex: Online pentru apeluri după ora 14:00"
                maxLength={70}
                autoFocus
                style={{
                  flex: 1,
                  minWidth: '200px',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  fontSize: '13px',
                  outline: 'none',
                  backgroundColor: '#ffffff',
                  color: '#0f172a',
                }}
              />
              <button
                type="button"
                onClick={() => handleSaveNote(draftNote)}
                style={{
                  padding: '8px 14px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: '#5865F2',
                  color: '#ffffff',
                  fontSize: '12px',
                  fontWeight: '700',
                  cursor: 'pointer',
                }}
              >
                Salvează
              </button>
              <button
                type="button"
                onClick={() => setEditingNote(false)}
                style={{
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#ffffff',
                  color: '#64748b',
                  fontSize: '12px',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              >
                Anulează
              </button>
            </div>

            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {STATUS_NOTE_PRESETS.map((preset) => (
                <button
                  key={preset.text}
                  type="button"
                  onClick={() => setDraftNote(preset.text)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '99px',
                    border: '1px solid #e2e8f0',
                    backgroundColor: '#ffffff',
                    color: '#475569',
                    fontSize: '11px',
                    fontWeight: '600',
                    cursor: 'pointer',
                  }}
                >
                  {preset.text}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Grid Curat Informații Cheie (2 carduri) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
        <div style={infoCardStyle}>
          <div style={infoLabelStyle}>Membru Din</div>
          <div style={infoValueStyle}>
            <IconCalendar size={15} color="#5865F2" />
            <span>{profile.memberSince}</span>
          </div>
        </div>

        <div style={infoCardStyle}>
          <div style={infoLabelStyle}>Email Asociat</div>
          <div style={infoValueStyle}>
            <IconMail size={15} color="#5a3d5c" />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {email || 'Fără email configurat'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

const infoCardStyle = {
  padding: '14px 16px',
  backgroundColor: '#ffffff',
  borderRadius: '12px',
  border: '1px solid #e2e8f0',
  boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
};

const infoLabelStyle = {
  fontSize: '11px',
  fontWeight: '800',
  color: '#94a3b8',
  textTransform: 'uppercase',
  marginBottom: '4px',
  letterSpacing: '0.03em',
};

const infoValueStyle = {
  fontSize: '14px',
  color: '#0f172a',
  fontWeight: '700',
  display: 'flex',
  alignItems: 'center',
  gap: '7px',
};
