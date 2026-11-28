package com.proiect.is.proiect_is.controller;

import com.proiect.is.proiect_is.DTO.CalendarEventRequestDTO;
import com.proiect.is.proiect_is.DTO.CalendarEventResponseDTO;
import com.proiect.is.proiect_is.DTO.EventStatsDTO;
import com.proiect.is.proiect_is.exception.CalendarResourceNotFoundException;
import com.proiect.is.proiect_is.exception.GlobalCalendarExceptionHandler;
import com.proiect.is.proiect_is.mapper.CalendarEventMapper;
import com.proiect.is.proiect_is.model.CalendarEvent;
import com.proiect.is.proiect_is.service.CalendarEventService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(MockitoExtension.class)
class CalendarEventControllerTest {

    @Mock
    private CalendarEventService calendarEventService;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        CalendarEventController controller = new CalendarEventController(calendarEventService, new CalendarEventMapper());
        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new GlobalCalendarExceptionHandler())
                .build();
    }

    @Test
    void getAllEvents_returnsJsonArray() throws Exception {
        CalendarEvent ev = new CalendarEvent();
        ev.setId(1L);
        ev.setTitle("Ședință Echipă");
        ev.setEventDate("2026-12-01");

        when(calendarEventService.getAllEvents()).thenReturn(List.of(ev));

        mockMvc.perform(get("/api/calendar/events"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(1))
                .andExpect(jsonPath("$[0].title").value("Ședință Echipă"));
    }

    @Test
    void getEventById_notFoundReturns404() throws Exception {
        when(calendarEventService.getEventById(999L)).thenReturn(Optional.empty());

        mockMvc.perform(get("/api/calendar/events/999"))
                .andExpect(status().isNotFound());
    }

    @Test
    void createEventDTO_invalidPayloadReturns400ValidationDetails() throws Exception {
        String invalidJson = "{\"title\":\"\",\"eventDate\":\"\"}";

        mockMvc.perform(post("/api/calendar/events/dto")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(invalidJson))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.errors").isArray());
    }

    @Test
    void createEventDTO_validPayloadReturns200() throws Exception {
        CalendarEventResponseDTO resp = CalendarEventResponseDTO.builder()
                .id(12L)
                .title("Planning Sprint")
                .eventDate("2026-12-04")
                .build();

        when(calendarEventService.createEventFromDTO(any(CalendarEventRequestDTO.class))).thenReturn(resp);

        String validJson = "{\"title\":\"Planning Sprint\",\"eventDate\":\"2026-12-04\",\"hasVideoMeet\":true}";

        mockMvc.perform(post("/api/calendar/events/dto")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validJson))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(12))
                .andExpect(jsonPath("$.title").value("Planning Sprint"));
    }

    @Test
    void getStats_returnsAggregatedStats() throws Exception {
        EventStatsDTO stats = new EventStatsDTO();
        stats.setTotalEvents(5L);
        stats.setVideoMeetingsCount(3L);
        stats.setCompletionRate(40.0);

        when(calendarEventService.getEventStatistics(1L, null)).thenReturn(stats);

        mockMvc.perform(get("/api/calendar/stats").param("userId", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalEvents").value(5))
                .andExpect(jsonPath("$.videoMeetingsCount").value(3));
    }

    @Test
    void exportSingleEventIcs_notFoundHandledByAdvice() throws Exception {
        when(calendarEventService.exportSingleEventIcs(404L))
                .thenThrow(new CalendarResourceNotFoundException(404L));

        mockMvc.perform(get("/api/calendar/export/ics/event/404"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("Not Found"));
    }
}
