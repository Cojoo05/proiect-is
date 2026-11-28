package com.proiect.is.proiect_is.service;

import com.proiect.is.proiect_is.model.CalendarEvent;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class IcsCalendarServiceTest {

    private final IcsCalendarService icsCalendarService = new IcsCalendarService();

    @Test
    void generateIcsContent_includesHeaderEscapedTextAndVideoMeetDetails() {
        CalendarEvent event = new CalendarEvent();
        event.setId(42L);
        event.setTitle("Ședință Sprint; Demo, Review");
        event.setDescription("Agenda:\n1. Status\n2. Plan");
        event.setEventDate("2026-12-05");
        event.setStartTime("14:30");
        event.setEndTime("15:30");
        event.setAllDay(false);
        event.setHasVideoMeet(true);
        event.setMeetLink("https://meet.google.com/abc-defg-hij");
        event.setCategory("meeting");
        event.setPriority("high");
        event.setRecurrence("WEEKLY");

        String ics = icsCalendarService.generateIcsContent(List.of(event), "Calendar IS");

        assertTrue(ics.contains("BEGIN:VCALENDAR"));
        assertTrue(ics.contains("X-WR-CALNAME:Calendar IS"));
        assertTrue(ics.contains("BEGIN:VEVENT"));
        assertTrue(ics.contains("UID:event-42@proiect-is.workspace.local"));
        assertTrue(ics.contains("DTSTART:20261205T143000"));
        assertTrue(ics.contains("DTEND:20261205T153000"));
        assertTrue(ics.contains("SUMMARY:Ședință Sprint\\; Demo\\, Review"));
        assertTrue(ics.contains("PRIORITY:1"));
        assertTrue(ics.contains("RRULE:FREQ=WEEKLY"));
        assertTrue(ics.contains("URL:https://meet.google.com/abc-defg-hij"));
        assertTrue(ics.contains("END:VCALENDAR"));
    }

    @Test
    void parseIcsContent_roundTripsTimedAndAllDayEvents() {
        String sampleIcs = String.join("\r\n",
                "BEGIN:VCALENDAR",
                "BEGIN:VEVENT",
                "SUMMARY:Call Echipă\\, Proiect IS",
                "DESCRIPTION:Discuție sprint",
                "DTSTART:20261210T093000",
                "URL:https://meet.google.com/xyz-123",
                "CATEGORIES:video_call",
                "END:VEVENT",
                "BEGIN:VEVENT",
                "SUMMARY:Deadline Predare",
                "DTSTART;VALUE=DATE:20261215",
                "END:VEVENT",
                "END:VCALENDAR"
        );

        List<CalendarEvent> parsed = icsCalendarService.parseIcsContent(sampleIcs, 7L, 3L);

        assertEquals(2, parsed.size());

        CalendarEvent first = parsed.get(0);
        assertEquals("Call Echipă, Proiect IS", first.getTitle());
        assertEquals("2026-12-10", first.getEventDate());
        assertEquals("09:30", first.getStartTime());
        assertFalse(first.getAllDay());
        assertTrue(first.getHasVideoMeet());
        assertEquals("Google Meet", first.getMeetPlatform());
        assertEquals(7L, first.getUserId());
        assertEquals(3L, first.getProjectId());

        CalendarEvent second = parsed.get(1);
        assertEquals("Deadline Predare", second.getTitle());
        assertEquals("2026-12-15", second.getEventDate());
        assertTrue(second.getAllDay());
    }

    @Test
    void parseIcsContent_blankInput_returnsEmptyList() {
        assertTrue(icsCalendarService.parseIcsContent("", 1L, null).isEmpty());
        assertTrue(icsCalendarService.parseIcsContent(null, 1L, null).isEmpty());
    }
}
