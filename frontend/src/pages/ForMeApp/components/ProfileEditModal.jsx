import { useEffect, useRef, useState } from 'react';
import {
  BANNER_PATTERNS,
  DEFAULT_BANNER_COLOR,
  PRESET_BANNERS,
  STATUS_NOTE_PRESETS,
  compressAvatarImage,
  getBannerBackgroundStyle,
  getUserBadges,
} from '../../../utils/profileUtils.js';
import {
  IconCalendar,
  IconCamera,
  IconCheck,
  IconEdit,
  IconPalette,
  IconShield,
  IconTrash,
  IconUser,
} from './ProfileIcons.jsx';

const MODAL_TABS = [
  { id: 'identity', label: 'Identitate & Status', icon: IconUser },
  { id: 'appearance', label: 'Avatar & Banner', icon: IconPalette },
];

export default function ProfileEditModal({
  onClose,
  currentUser,
  initialSnapshot,
  onSave,
}) {
  const modalFileInputRef = useRef(null);

  const username = currentUser?.username || currentUser?.email || 'User';
  const initialChar = username[0].toUpperCase();
  const badges = getUserBadges(currentUser);

  const [modalTab, setModalTab] = useState('identity');
  const [tempDisplayName, setTempDisplayName] = useState(
    () => initialSnapshot?.rawDisplayName || initialSnapshot?.displayName || username
  );
  const [tempPronouns, setTempPronouns] = useState(() => initialSnapshot?.pronouns || '');
  const [tempStatusNote, setTempStatusNote] = useState(() => initialSnapshot?.statusNote || '');
  const [tempBannerColor, setTempBannerColor] = useState(
    () => initialSnapshot?.bannerColor || DEFAULT_BANNER_COLOR
  );
  const [tempBannerStyle, setTempBannerStyle] = useState(
    () => initialSnapshot?.bannerStyle || 'gradient'
  );
  const [tempAvatar, setTempAvatar] = useState(() => initialSnapshot?.avatar || null);
  const [hexInput, setHexInput] = useState(
    () => initialSnapshot?.bannerColor || DEFAULT_BANNER_COLOR
  );
  const [dragOver, setDragOver] = useState(false);
  const [avatarError, setAvatarError] = useState('');

  // Închidere cu tasta Escape
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const currentStatus = initialSnapshot?.status || { label: 'Online', dot: '#22c55e' };
  const memberSince = initialSnapshot?.memberSince || '14 Oct 2026';

  const handleAvatarFile = async (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setAvatarError('Selectează o imagine validă (PNG, JPG, WEBP).');
      return;
    }
    setAvatarError('');
    try {
      const compressed = await compressAvatarImage(file, 256);
      setTempAvatar(compressed);
    } catch (err) {
      setAvatarError(err.message || 'Nu s-a putut procesa imaginea.');
    }
  };

  const handleHexChange = (val) => {
    setHexInput(val);
    if (/^#[0-9A-Fa-f]{6}$/.test(val.trim())) {
      setTempBannerColor(val.trim());
    }
  };

  const handleResetDefaults = () => {
    setTempDisplayName(username);
    setTempPronouns('');
    setTempStatusNote('');
    setTempBannerColor(DEFAULT_BANNER_COLOR);
    setHexInput(DEFAULT_BANNER_COLOR);
    setTempBannerStyle('gradient');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      displayName: tempDisplayName,
      pronouns: tempPronouns,
      statusNote: tempStatusNote,
      bannerColor: tempBannerColor,
      bannerStyle: tempBannerStyle,
      avatar: tempAvatar,
    });
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.48)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 99999,
        padding: '18px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '860px',
          backgroundColor: '#ffffff',
          borderRadius: '20px',
          boxShadow: '0 24px 64px rgba(15, 23, 42, 0.22)',
          border: '1px solid #e2e8f0',
          overflow: 'hidden',
          animation: 'modalPopIn 0.22s cubic-bezier(0.16, 1, 0.3, 1)',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* ── HEADER MODAL ── */}
        <div
          style={{
            padding: '16px 24px',
            borderBottom: '1px solid #e2e8f0',
            backgroundColor: '#f8fafc',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #5a3d5c 0%, #5865F2 100%)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 10px rgba(90, 61, 92, 0.22)',
              }}
            >
              <IconEdit size={17} color="#ffffff" />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '800', color: '#0f172a' }}>
                Personalizare Profil Echipă
              </h3>
              <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                Configurează cum apari colegilor în ședințe, mesagerie și proiecte
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Închide"
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              border: '1px solid #e2e8f0',
              backgroundColor: '#ffffff',
              color: '#64748b',
              fontSize: '15px',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f1f5f9'; e.currentTarget.style.color = '#0f172a'; }}
            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#ffffff'; e.currentTarget.style.color = '#64748b'; }}
          >
            ✕
          </button>
        </div>

        {/* ── CORP 2 COLOANE ── */}
        <form
          onSubmit={handleSubmit}
          style={{
            display: 'flex',
            flexDirection: 'column',
            flex: 1,
            minHeight: 0,
          }}
        >
          <div
            style={{
              display: 'flex',
              flexDirection: 'row',
              gap: '24px',
              padding: '22px 24px',
              overflowY: 'auto',
              backgroundColor: '#ffffff',
              color: '#0f172a',
              flexWrap: 'wrap',
              flex: 1,
            }}
          >
            {/* ══ COLOANA STÂNGA: SUB-TAB-URI & CÂMPURI ══ */}
            <div style={{ flex: '1.2', minWidth: '300px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div
                style={{
                  display: 'flex',
                  gap: '6px',
                  padding: '4px',
                  backgroundColor: '#f1f5f9',
                  borderRadius: '12px',
                  border: '1px solid #e2e8f0',
                }}
              >
                {MODAL_TABS.map((t) => {
                  const IconComp = t.icon;
                  const active = modalTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setModalTab(t.id)}
                      style={{
                        flex: 1,
                        padding: '8px 10px',
                        border: 'none',
                        borderRadius: '9px',
                        cursor: 'pointer',
                        backgroundColor: active ? '#ffffff' : 'transparent',
                        color: active ? '#0f172a' : '#64748b',
                        fontWeight: active ? '700' : '600',
                        fontSize: '12px',
                        boxShadow: active ? '0 1px 4px rgba(15, 23, 42, 0.08)' : 'none',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        whiteSpace: 'nowrap',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <IconComp size={14} color={active ? '#5865F2' : '#64748b'} />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* ── TAB 1: IDENTITATE & STATUS ── */}
              {modalTab === 'identity' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div>
                    <label style={labelStyle}>Nume Afișat (Display Name)</label>
                    <input
                      type="text"
                      value={tempDisplayName}
                      onChange={(e) => setTempDisplayName(e.target.value)}
                      placeholder="Ex: Alex Cîmpean"
                      maxLength={36}
                      style={inputStyle}
                    />
                    <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px' }}>
                      Apare colegilor în mesagerie, ședințe și lista membrilor.
                    </div>
                  </div>

                  <div>
                    <label style={labelStyle}>Pronume / Titlu Scurt (Opțional)</label>
                    <input
                      type="text"
                      value={tempPronouns}
                      onChange={(e) => setTempPronouns(e.target.value)}
                      placeholder="Ex: he/him"
                      maxLength={28}
                      style={inputStyle}
                    />
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <label style={{ ...labelStyle, marginBottom: 0 }}>Mesaj Status pentru Colegi</label>
                      {tempStatusNote && (
                        <button
                          type="button"
                          onClick={() => setTempStatusNote('')}
                          style={{ background: 'none', border: 'none', fontSize: '11px', color: '#64748b', cursor: 'pointer', fontWeight: '600' }}
                        >
                          Șterge mesaj
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={tempStatusNote}
                      onChange={(e) => setTempStatusNote(e.target.value)}
                      placeholder="Ex: Online pentru apeluri"
                      maxLength={70}
                      style={inputStyle}
                    />
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '8px' }}>
                      {STATUS_NOTE_PRESETS.map((p) => (
                        <button
                          key={p.text}
                          type="button"
                          onClick={() => setTempStatusNote(p.text)}
                          style={{
                            padding: '4px 10px',
                            borderRadius: '99px',
                            border: tempStatusNote === p.text ? '1px solid #5865F2' : '1px solid #e2e8f0',
                            backgroundColor: tempStatusNote === p.text ? '#eef2ff' : '#f8fafc',
                            color: tempStatusNote === p.text ? '#4338ca' : '#475569',
                            fontSize: '11px',
                            fontWeight: '600',
                            cursor: 'pointer',
                          }}
                        >
                          {p.text}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* ── TAB 2: AVATAR & BANNER ── */}
              {modalTab === 'appearance' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div>
                    <label style={labelStyle}>Fotografie Profil (Avatar)</label>
                    <input
                      ref={modalFileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleAvatarFile(e.target.files?.[0])}
                      style={{ display: 'none' }}
                    />
                    <div
                      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                      onDragLeave={() => setDragOver(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragOver(false);
                        handleAvatarFile(e.dataTransfer.files?.[0]);
                      }}
                      style={{
                        padding: '14px',
                        borderRadius: '12px',
                        border: `1.5px dashed ${dragOver ? '#5865F2' : '#cbd5e1'}`,
                        backgroundColor: dragOver ? '#eef2ff' : '#f8fafc',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '14px',
                        flexWrap: 'wrap',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <div
                        onClick={() => modalFileInputRef.current?.click()}
                        style={{
                          width: '56px',
                          height: '56px',
                          borderRadius: '50%',
                          backgroundColor: tempBannerColor,
                          color: '#ffffff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: '800',
                          fontSize: '22px',
                          overflow: 'hidden',
                          cursor: 'pointer',
                          border: '3px solid #ffffff',
                          boxShadow: '0 4px 10px rgba(0,0,0,0.12)',
                          flexShrink: 0,
                        }}
                      >
                        {tempAvatar ? (
                          <img src={tempAvatar} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          initialChar
                        )}
                      </div>

                      <div style={{ flex: 1, minWidth: '160px' }}>
                        <div style={{ fontSize: '13px', fontWeight: '700', color: '#0f172a' }}>
                          Trage o fotografie aici sau selectează un fișier
                        </div>
                        <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                          Optimizată automat pentru profil și TopBar (PNG, JPG, WEBP)
                        </div>
                        <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                          <button
                            type="button"
                            onClick={() => modalFileInputRef.current?.click()}
                            style={{
                              padding: '7px 14px',
                              backgroundColor: '#5865F2',
                              color: '#ffffff',
                              border: 'none',
                              borderRadius: '8px',
                              fontWeight: '700',
                              fontSize: '12px',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                            }}
                          >
                            <IconCamera size={14} color="#ffffff" />
                            <span>Încarcă Fotografie</span>
                          </button>

                          {tempAvatar && (
                            <button
                              type="button"
                              onClick={() => setTempAvatar(null)}
                              style={{
                                padding: '7px 12px',
                                backgroundColor: '#ffffff',
                                color: '#dc2626',
                                border: '1px solid #fecaca',
                                borderRadius: '8px',
                                fontWeight: '700',
                                fontSize: '12px',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px',
                              }}
                            >
                              <IconTrash size={13} color="#dc2626" />
                              <span>Elimină</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                    {avatarError && (
                      <div style={{ fontSize: '11px', color: '#dc2626', marginTop: '5px', fontWeight: '600' }}>
                        {avatarError}
                      </div>
                    )}
                  </div>

                  <div>
                    <label style={labelStyle}>Stil & Textură Banner</label>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
                      {BANNER_PATTERNS.map((pat) => {
                        const selected = tempBannerStyle === pat.id;
                        return (
                          <button
                            key={pat.id}
                            type="button"
                            onClick={() => setTempBannerStyle(pat.id)}
                            style={{
                              padding: '8px',
                              borderRadius: '10px',
                              border: selected ? '2px solid #5865F2' : '1px solid #e2e8f0',
                              backgroundColor: selected ? '#f5f7ff' : '#ffffff',
                              cursor: 'pointer',
                              textAlign: 'left',
                              transition: 'all 0.12s ease',
                            }}
                          >
                            <div
                              style={{
                                height: '24px',
                                borderRadius: '6px',
                                marginBottom: '6px',
                                ...getBannerBackgroundStyle(tempBannerColor, pat.id),
                              }}
                            />
                            <div style={{ fontSize: '11px', fontWeight: '700', color: selected ? '#3730a3' : '#1e293b' }}>
                              {pat.label}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label style={labelStyle}>Paletă Culori Banner</label>
                    <div style={{ display: 'flex', gap: '9px', flexWrap: 'wrap', marginBottom: '10px' }}>
                      {PRESET_BANNERS.map((b) => {
                        const isSel = tempBannerColor.toLowerCase() === b.color.toLowerCase();
                        return (
                          <button
                            key={b.color}
                            type="button"
                            onClick={() => { setTempBannerColor(b.color); setHexInput(b.color); }}
                            title={b.label}
                            style={{
                              width: '28px',
                              height: '28px',
                              borderRadius: '50%',
                              border: 'none',
                              background: `linear-gradient(135deg, ${b.color} 0%, ${b.secondary} 100%)`,
                              cursor: 'pointer',
                              boxShadow: isSel ? '0 0 0 2px #ffffff, 0 0 0 4px #5865F2' : '0 1px 3px rgba(0,0,0,0.18)',
                              transform: isSel ? 'scale(1.14)' : 'scale(1)',
                              transition: 'all 0.12s ease',
                            }}
                          />
                        );
                      })}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <input
                        type="color"
                        value={tempBannerColor}
                        onChange={(e) => { setTempBannerColor(e.target.value); setHexInput(e.target.value); }}
                        style={{
                          width: '36px',
                          height: '32px',
                          borderRadius: '6px',
                          border: '1px solid #cbd5e1',
                          cursor: 'pointer',
                          padding: '2px',
                          backgroundColor: '#ffffff',
                        }}
                      />
                      <input
                        type="text"
                        value={hexInput}
                        onChange={(e) => handleHexChange(e.target.value)}
                        maxLength={7}
                        placeholder="#5a3d5c"
                        style={{ ...inputStyle, width: '115px', padding: '7px 10px', fontSize: '12px', fontWeight: '700' }}
                      />
                      <span style={{ fontSize: '11px', color: '#64748b' }}>Culoare personalizată HEX</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* ══ COLOANA DREAPTA: PREVIZUALIZARE LIVE CARD ══ */}
            <div style={{ flex: '0.9', minWidth: '270px', display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '11px', fontWeight: '800', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Previzualizare Card Echipă
                </span>
                <span style={{ fontSize: '10px', fontWeight: '700', color: '#059669', backgroundColor: '#ecfdf5', padding: '2px 8px', borderRadius: '99px', border: '1px solid #a7f3d0' }}>
                  LIVE
                </span>
              </div>

              <div
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '16px',
                  overflow: 'hidden',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 10px 28px rgba(15, 23, 42, 0.08)',
                }}
              >
                <div
                  style={{
                    height: '94px',
                    position: 'relative',
                    transition: 'all 0.2s ease',
                    ...getBannerBackgroundStyle(tempBannerColor, tempBannerStyle),
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      top: '10px',
                      right: '10px',
                      padding: '3px 9px',
                      borderRadius: '8px',
                      backgroundColor: 'rgba(15, 23, 42, 0.42)',
                      backdropFilter: 'blur(4px)',
                      color: '#ffffff',
                      fontSize: '10px',
                      fontWeight: '700',
                    }}
                  >
                    Proiect IS Workspace
                  </div>
                </div>

                <div style={{ padding: '0 16px', marginTop: '-38px', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
                  <div style={{ position: 'relative' }}>
                    <div
                      style={{
                        width: '72px',
                        height: '72px',
                        borderRadius: '50%',
                        backgroundColor: tempBannerColor,
                        color: '#ffffff',
                        border: '4px solid #ffffff',
                        boxShadow: '0 6px 14px rgba(0,0,0,0.14)',
                        overflow: 'hidden',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '26px',
                        fontWeight: '800',
                      }}
                    >
                      {tempAvatar ? (
                        <img src={tempAvatar} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        initialChar
                      )}
                    </div>
                    <div
                      style={{
                        position: 'absolute',
                        bottom: '2px',
                        right: '2px',
                        width: '18px',
                        height: '18px',
                        borderRadius: '50%',
                        backgroundColor: currentStatus.dot,
                        border: '3px solid #ffffff',
                      }}
                    />
                  </div>
                </div>

                <div style={{ padding: '10px 16px 16px' }}>
                  <div style={{ fontSize: '17px', fontWeight: '800', color: '#0f172a', lineHeight: 1.2 }}>
                    {tempDisplayName.trim() || username}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '3px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '12px', color: '#64748b' }}>@{username}</span>
                    {tempPronouns.trim() && (
                      <>
                        <span style={{ fontSize: '10px', color: '#cbd5e1' }}>•</span>
                        <span style={{ fontSize: '11px', color: '#475569', backgroundColor: '#f1f5f9', padding: '1px 7px', borderRadius: '5px', fontWeight: '600' }}>
                          {tempPronouns.trim()}
                        </span>
                      </>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: '6px', marginTop: '10px', flexWrap: 'wrap' }}>
                    {badges.map((b) => (
                      <span
                        key={b.id}
                        style={{
                          fontSize: '10px',
                          fontWeight: '700',
                          color: b.color,
                          backgroundColor: b.bg,
                          border: `1px solid ${b.border}`,
                          padding: '2px 8px',
                          borderRadius: '6px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        {b.isAdmin ? <IconShield size={11} color={b.color} /> : <IconCheck size={11} color={b.color} />}
                        <span>{b.label}</span>
                      </span>
                    ))}
                  </div>

                  {tempStatusNote.trim() && (
                    <div
                      style={{
                        marginTop: '10px',
                        padding: '7px 10px',
                        borderRadius: '8px',
                        backgroundColor: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        fontSize: '11px',
                        color: '#334155',
                        fontWeight: '600',
                      }}
                    >
                      „{tempStatusNote.trim()}”
                    </div>
                  )}

                  <div style={{ height: '1px', backgroundColor: '#f1f5f9', margin: '12px 0' }} />

                  <div style={{ display: 'flex', alignItems: 'center', fontSize: '11px', color: '#64748b' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                      <IconCalendar size={12} color="#94a3b8" />
                      Membru din {memberSince}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ── FOOTER MODAL ── */}
          <div
            style={{
              padding: '14px 24px',
              backgroundColor: '#f8fafc',
              borderTop: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '10px',
            }}
          >
            <button
              type="button"
              onClick={handleResetDefaults}
              style={{
                padding: '8px 12px',
                backgroundColor: 'transparent',
                border: '1px solid transparent',
                borderRadius: '8px',
                fontWeight: '600',
                fontSize: '12px',
                color: '#64748b',
                cursor: 'pointer',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#e2e8f0'; e.currentTarget.style.color = '#0f172a'; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = '#64748b'; }}
            >
              Resetează câmpurile
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <button
                type="button"
                onClick={onClose}
                style={{
                  padding: '9px 18px',
                  backgroundColor: '#ffffff',
                  border: '1px solid #cbd5e1',
                  borderRadius: '9px',
                  fontWeight: '600',
                  fontSize: '13px',
                  color: '#475569',
                  cursor: 'pointer',
                }}
              >
                Anulează
              </button>
              <button
                type="submit"
                style={{
                  padding: '9px 22px',
                  backgroundColor: '#5865F2',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '9px',
                  fontWeight: '700',
                  fontSize: '13px',
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(88, 101, 242, 0.32)',
                }}
              >
                Salvează Profilul
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

const labelStyle = {
  display: 'block',
  fontSize: '11px',
  fontWeight: '700',
  color: '#475569',
  marginBottom: '6px',
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
};

const inputStyle = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '9px 12px',
  borderRadius: '9px',
  border: '1px solid #cbd5e1',
  fontSize: '13px',
  color: '#0f172a',
  outline: 'none',
  fontFamily: 'inherit',
  backgroundColor: '#ffffff',
  transition: 'border-color 0.15s ease',
};
