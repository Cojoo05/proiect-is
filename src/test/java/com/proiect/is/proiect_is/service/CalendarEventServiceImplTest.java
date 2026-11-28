package com.proiect.is.proiect_is.service;

import com.proiect.is.proiect_is.DTO.CalendarEventRequestDTO;
import com.proiect.is.proiect_is.DTO.CalendarEventResponseDTO;
import com.proiect.is.proiect_is.DTO.EventStatsDTO;
import com.proiect.is.proiect_is.exception.CalendarResourceNotFoundException;
import com.proiect.is.proiect_is.exception.CalendarValidationException;
import com.proiect.is.proiect_is.mapper.CalendarEventMapper;
import com.proiect.is.proiect_is.model.CalendarEvent;
import com.proiect.is.proiect_is.repository.CalendarEventRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CalendarEventServiceImplTest {

    @Mock
    private CalendarEventRepository calendarEventRepository;

    @Mock
    private EmailService emailService;

    @Mock
    private IcsCalendarService icsCalendarService;

    @Mock
    private CalendarEventMapper calendarEventMapper;

    @InjectMocks
    private CalendarEventServiceImpl calendarEventService;

    private CalendarEvent sampleEvent;

    @BeforeEach
    void setUp() {
        sampleEvent = new CalendarEvent();
        sampleEvent.setId(10L);
        sampleEvent.setTitle("Sincronizare Echipă IS");
        sampleEvent.setEventDate(LocalDate.now().plusDays(1).toString());
        sampleEvent.setStartTime("10:00");
        sampleEvent.setEndTime("11:00");
        sampleEvent.setCategory("meeting");
        sampleEvent.setPriority("high");
        sampleEvent.setHasVideoMeet(true);
        sampleEvent.setUserId(1L);
    }

    @Test
    void createEvent_nullEvent_throwsValidationException() {
        assertThrows(CalendarValidationException.class, () -> calendarEventService.createEvent(null));
        verifyNoInteractions(calendarEventRepository);
    }

    @Test
    void createEvent_blankTitle_throwsValidationException() {
        sampleEvent.setTitle("   ");
        assertThrows(CalendarValidationException.class, () -> calendarEventService.createEvent(sampleEvent));
        verifyNoInteractions(calendarEventRepository);
    }

    @Test
    void createEvent_videoMeetEnabled_generatesRoomAndDispatchesEmailInvites() {
        sampleEvent.setAttendees("coleg1@gmail.com, invalid-email, coleg2@gmail.com");
        when(calendarEventRepository.save(any(CalendarEvent.class))).thenAnswer(inv -> inv.getArgument(0));

        CalendarEvent saved = calendarEventService.createEvent(sampleEvent);

        assertNotNull(saved.getMeetRoomCode());
        assertTrue(saved.getMeetRoomCode().startsWith("is-meet-"));
        assertEquals("https://meet.google.com/new", saved.getMeetLink());
        assertEquals("Google Meet", saved.getMeetPlatform());
        assertNotNull(saved.getCreatedAt());

        verify(emailService, times(1)).sendMeetingInvitation(
                eq(List.of("coleg1@gmail.com", "coleg2@gmail.com")),
                eq("Sincronizare Echipă IS"),
                eq(sampleEvent.getEventDate()),
                eq("10:00"),
                eq("https://meet.google.com/new"),
                anyString(),
                any()
        );
    }

    @Test
    void createEventFromDTO_mapsSavesAndReturnsResponseDTO() {
        CalendarEventRequestDTO requestDTO = CalendarEventRequestDTO.builder()
                .title("Demo Proiect")
                .eventDate("2026-12-01")
                .hasVideoMeet(false)
                .build();
        CalendarEvent entity = new CalendarEvent();
        entity.setTitle("Demo Proiect");
        entity.setEventDate("2026-12-01");
        entity.setHasVideoMeet(false);

        CalendarEventResponseDTO expectedResp = CalendarEventResponseDTO.builder()
                .id(55L)
                .title("Demo Proiect")
                .build();

        when(calendarEventMapper.toEntity(requestDTO)).thenReturn(entity);
        when(calendarEventRepository.save(any(CalendarEvent.class))).thenReturn(entity);
        when(calendarEventMapper.toResponseDTO(entity)).thenReturn(expectedResp);

        CalendarEventResponseDTO actual = calendarEventService.createEventFromDTO(requestDTO);

        assertNotNull(actual);
        assertEquals(55L, actual.getId());
        assertEquals("Demo Proiect", actual.getTitle());
    }

    @Test
    void updateEvent_existingEvent_updatesChangedFieldsOnly() {
        CalendarEvent existing = new CalendarEvent();
        existing.setId(10L);
        existing.setTitle("Vechea Ședință");
        existing.setStartTime("09:00");
        existing.setEndTime("10:00");

        CalendarEvent patch = new CalendarEvent();
        patch.setTitle("Noua Ședință");
        patch.setIsDelayed(true);
        patch.setDelayReason("Amânată (+15 minute)");

        when(calendarEventRepository.findById(10L)).thenReturn(Optional.of(existing));
        when(calendarEventRepository.save(any(CalendarEvent.class))).thenAnswer(inv -> inv.getArgument(0));

        Optional<CalendarEvent> result = calendarEventService.updateEvent(10L, patch);

        assertTrue(result.isPresent());
        assertEquals("Noua Ședință", result.get().getTitle());
        assertEquals("09:00", result.get().getStartTime());
        assertTrue(result.get().getIsDelayed());
        assertEquals("Amânată (+15 minute)", result.get().getDelayReason());
    }

    @Test
    void deleteEvent_checksExistenceAndDeletes() {
        when(calendarEventRepository.existsById(10L)).thenReturn(true);
        when(calendarEventRepository.existsById(999L)).thenReturn(false);

        assertTrue(calendarEventService.deleteEvent(10L));
        assertFalse(calendarEventService.deleteEvent(999L));

        verify(calendarEventRepository, times(1)).deleteById(10L);
        verify(calendarEventRepository, never()).deleteById(999L);
    }

    @Test
    void getEventStatistics_computesCountsRatesAndBreakdowns() {
        CalendarEvent pastDone = new CalendarEvent();
        pastDone.setEventDate(LocalDate.now().minusDays(2).toString());
        pastDone.setCompleted(true);
        pastDone.setHasVideoMeet(true);
        pastDone.setIsDelayed(false);
        pastDone.setCategory("meeting");
        pastDone.setPriority("high");

        CalendarEvent futureDelayed = new CalendarEvent();
        futureDelayed.setEventDate(LocalDate.now().plusDays(3).toString());
        futureDelayed.setCompleted(false);
        futureDelayed.setHasVideoMeet(false);
        futureDelayed.setIsDelayed(true);
        futureDelayed.setCategory("deadline");
        futureDelayed.setPriority("medium");

        when(calendarEventRepository.findByUserId(1L)).thenReturn(List.of(pastDone, futureDelayed));

        EventStatsDTO stats = calendarEventService.getEventStatistics(1L, null);

        assertEquals(2L, stats.getTotalEvents());
        assertEquals(1L, stats.getCompletedEvents());
        assertEquals(1L, stats.getUpcomingEvents());
        assertEquals(1L, stats.getVideoMeetingsCount());
        assertEquals(1L, stats.getDelayedEventsCount());
        assertEquals(50.0, stats.getCompletionRate());
        assertEquals(1L, stats.getEventsByCategory().get("meeting"));
        assertEquals(1L, stats.getEventsByPriority().get("high"));
    }

    @Test
    void exportSingleEventIcs_missingEvent_throwsNotFound() {
        when(calendarEventRepository.findById(404L)).thenReturn(Optional.empty());
        assertThrows(CalendarResourceNotFoundException.class, () -> calendarEventService.exportSingleEventIcs(404L));
    }

    @Test
    void generateQuickMeet_returnsExpectedMetadata() {
        Map<String, Object> quick = calendarEventService.generateQuickMeet("Google Meet", "Daily Standup");
        assertEquals("Daily Standup", quick.get("title"));
        assertEquals("https://meet.google.com/new", quick.get("joinUrl"));
        assertTrue(String.valueOf(quick.get("roomCode")).startsWith("is-quick-"));
    }
}
