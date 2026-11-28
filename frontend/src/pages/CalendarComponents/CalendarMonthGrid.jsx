import { useState } from 'react';
import {
  BORDER_LIGHT,
  BRAND_PURPLE,
  CARD_BG,
  CARD_SHADOW,
  DAYS_OF_WEEK,
  MONTH_NAMES,
  PRIMARY_NAVY,
  RADIUS_LG,
  pad2,
} from './calendarTheme.js';

export default function CalendarMonthGrid({
  year,
  month,
  todayKey,
  selectedDate,
  events,
  isMeetingLiveNow,
  showMonthPicker,
  showYearPicker,
  onToggleMonthPicker,
  onToggleYearPicker,
  onSelectDate,
  onChangeMonthYear,
  onGoToday,
  onOpenDayInspector,
}) {
  const [hoveredDay, setHoveredDay] = useState(null);

  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const startingOffset = (firstDayOfMonth + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const formatDateKey = (day) => `${year}-${pad2(month + 1)}-${pad2(day)}`;

  return (
    <div style={{ backgroundColor: CARD_BG, borderRadius: RADIUS_LG, padding: '24px', border: BORDER_LIGHT, boxShadow: CARD_SHADOW, animation: 'fadeIn 0.25s ease' }}>
      {/* Navigare lună / an */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', position: 'relative' }}>
          <button
            onClick={() => onChangeMonthYear(year, month - 1)}
            title="Luna anterioară"
            style={{ padding: '7px 14px', cursor: 'pointer', backgroundColor: '#ffffff', border: BORDER_LIGHT, borderRadius: '6px', fontWeight: '800', fontSize: '13px', color: PRIMARY_NAVY }}
          >
            ◀
          </button>
          <button
            onClick={onGoToday}
            style={{ padding: '7px 16px', cursor: 'pointer', backgroundColor: PRIMARY_NAVY, color: '#fff', border: 'none', borderRadius: '6px', fontWeight: '600', fontSize: '13px' }}
          >
            Astăzi
          </button>
          <button
            onClick={() => onChangeMonthYear(year, month + 1)}
            title="Luna următoare"
            style={{ padding: '7px 14px', cursor: 'pointer', backgroundColor: '#ffffff', border: BORDER_LIGHT, borderRadius: '6px', fontWeight: '800', fontSize: '13px', color: PRIMARY_NAVY }}
          >
            ▶
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginLeft: '10px', position: 'relative' }} onClick={(e) => e.stopPropagation()}>
            <span
              onClick={onToggleMonthPicker}
              style={{ fontSize: '18px', fontWeight: '800', color: PRIMARY_NAVY, cursor: 'pointer', padding: '4px 8px', borderRadius: '6px', userSelect: 'none' }}
            >
              {MONTH_NAMES[month]}
            </span>
            <span
              onClick={onToggleYearPicker}
              style={{ fontSize: '18px', fontWeight: '800', color: PRIMARY_NAVY, cursor: 'pointer', padding: '4px 8px', borderRadius: '6px', userSelect: 'none' }}
            >
              {year}
            </span>

            {showMonthPicker && (
              <div
                style={{
                  position: 'absolute',
                  top: '42px',
                  left: 0,
                  zIndex: 9999,
                  backgroundColor: '#ffffff',
                  borderRadius: '12px',
                  boxShadow: '0 8px 32px rgba(0,0,0,0.14)',
                  border: '1px solid #e2e8f0',
                  padding: '12px',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: '6px',
                  minWidth: '220px',
                  animation: 'popIn 0.15s ease',
                }}
              >
                {MONTH_NAMES.map((mn, mi) => (
                  <button
                    key={mn}
                    onClick={() => onChangeMonthYear(year, mi)}
                    style={{
                      padding: '8px 10px',
                      borderRadius: '8px',
                      border: 'none',
                      cursor: 'pointer',
                      backgroundColor: mi === month ? '#5a3d5c' : '#f8fafc',
                      color: mi === month ? '#fff' : PRIMARY_NAVY,
                      fontWeight: mi === month ? '700' : '500',
                      fontSize: '13px',
                    }}
                  >
                    {mn.substring(0, 3)}
                  </button>
                ))}
              </div>
            )}

            {showYearPicker && (
              <div
                style={{
                  position: 'absolute',
                  top: '42px',
                  left: '110px',
                  zIndex: 9999,
                  backgroundColor: '#ffffff',
                  borderRadius: '12px',
                  boxShadow: '0 8px 32px rgba(0,0,0,0.14)',
                  border: '1px solid #e2e8f0',
                  padding: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                  minWidth: '110px',
                  animation: 'popIn 0.15s ease',
                }}
              >
                {Array.from({ length: 11 }, (_, i) => year - 5 + i).map((yr) => (
                  <button
                    key={yr}
                    onClick={() => onChangeMonthYear(yr, month)}
                    style={{
                      padding: '7px 12px',
                      borderRadius: '8px',
                      border: 'none',
                      cursor: 'pointer',
                      backgroundColor: yr === year ? '#5a3d5c' : '#f8fafc',
                      color: yr === year ? '#fff' : PRIMARY_NAVY,
                      fontWeight: yr === year ? '700' : '500',
                      fontSize: '14px',
                    }}
                  >
                    {yr}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Antet zile */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '6px', textAlign: 'center', marginBottom: '8px' }}>
        {DAYS_OF_WEEK.map((d) => (
          <div key={d} style={{ fontWeight: '700', color: '#64748b', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.04em', padding: '4px 0' }}>
            {d}
          </div>
        ))}
      </div>

      {/* Grilă lunară */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '6px' }}>
        {Array.from({ length: startingOffset }).map((_, i) => (
          <div key={`off-${i}`} style={{ minHeight: '105px', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px dashed #e2e8f0' }} />
        ))}

        {Array.from({ length: daysInMonth }).map((_, idx) => {
          const day = idx + 1;
          const dateKey = formatDateKey(day);
          const isSel = selectedDate === dateKey;
          const isToday = todayKey === dateKey;
          const isHov = hoveredDay === dateKey;
          const dayEvs = events
            .filter((ev) => ev.date === dateKey)
            .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));

          return (
            <div
              key={day}
              onClick={() => {
                onSelectDate(dateKey);
                onOpenDayInspector();
              }}
              onMouseEnter={() => setHoveredDay(dateKey)}
              onMouseLeave={() => setHoveredDay(null)}
              style={{
                minHeight: '105px',
                padding: '8px',
                borderRadius: '8px',
                border: isSel ? `2px solid ${BRAND_PURPLE}` : isToday ? '2px solid #2563eb' : BORDER_LIGHT,
                backgroundColor: isSel ? '#faf5ff' : isHov ? '#f8fafc' : '#ffffff',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                transition: 'all 0.12s ease',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                <span style={{ fontWeight: isToday || isSel ? '700' : '600', fontSize: '13px', color: isToday ? '#2563eb' : isSel ? BRAND_PURPLE : PRIMARY_NAVY }}>
                  {day}
                </span>
                {isToday && (
                  <span style={{ fontSize: '9px', backgroundColor: '#2563eb', color: '#fff', padding: '1px 5px', borderRadius: '4px', fontWeight: '700' }}>
                    Astăzi
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', overflow: 'hidden' }}>
                {dayEvs.slice(0, 3).map((ev) => {
                  const isLive = isMeetingLiveNow(ev);
                  return (
                    <div
                      key={ev.id}
                      style={{
                        fontSize: '11px',
                        backgroundColor: isLive ? '#fee2e2' : '#f1f5f9',
                        color: isLive ? '#dc2626' : PRIMARY_NAVY,
                        borderLeft: `3px solid ${isLive ? '#dc2626' : '#64748b'}`,
                        padding: '2px 5px',
                        borderRadius: '4px',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        fontWeight: '600',
                      }}
                    >
                      {!ev.allDay && ev.startTime ? `${ev.startTime} ` : ''}{ev.title}
                    </div>
                  );
                })}
                {dayEvs.length > 3 && (
                  <span style={{ fontSize: '10px', color: '#64748b', fontWeight: '600', paddingLeft: '4px' }}>
                    +{dayEvs.length - 3} altele
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
