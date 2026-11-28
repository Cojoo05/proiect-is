package com.proiect.is.proiect_is.service;

import com.proiect.is.proiect_is.mapper.AppNotificationMapper;
import com.proiect.is.proiect_is.model.AppNotification;
import com.proiect.is.proiect_is.repository.AppNotificationRepository;
import com.proiect.is.proiect_is.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.messaging.simp.SimpMessagingTemplate;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AppNotificationServiceImplTest {

    @Mock
    private AppNotificationRepository notificationRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private SimpMessagingTemplate messagingTemplate;

    private AppNotificationMapper mapper;
    private AppNotificationServiceImpl service;

    @BeforeEach
    void setUp() {
        mapper = new AppNotificationMapper();
        service = new AppNotificationServiceImpl(notificationRepository, userRepository, messagingTemplate, mapper);
    }

    @Test
    void createNotification_savesDefaultsAndBroadcastsViaWebSocket() {
        AppNotification notif = new AppNotification();
        notif.setRecipientUserId(2L);
        notif.setTitle("Ședință nouă");
        notif.setMessage("Ai fost invitat la o ședință.");

        when(notificationRepository.save(any(AppNotification.class))).thenAnswer(inv -> {
            AppNotification n = inv.getArgument(0);
            n.setId(100L);
            return n;
        });

        AppNotification saved = service.createNotification(notif);

        assertEquals(100L, saved.getId());
        assertFalse(saved.getIsRead());
        assertEquals("general", saved.getType());
        assertNotNull(saved.getCreatedAt());

        verify(messagingTemplate, times(1))
                .convertAndSend(eq("/topic/users/2/notifications"), any(AppNotification.class));
    }

    @Test
    void createNotification_missingRecipient_throwsIllegalArgumentException() {
        AppNotification notif = new AppNotification();
        notif.setTitle("Fără destinatar");
        assertThrows(IllegalArgumentException.class, () -> service.createNotification(notif));
    }

    @Test
    void createCalendarInvites_skipsSenderAndBroadcastsToRecipients() {
        when(notificationRepository.save(any(AppNotification.class))).thenAnswer(inv -> inv.getArgument(0));

        Map<String, Object> body = Map.of(
                "eventTitle", "Review Sprint",
                "eventDate", "2026-12-02",
                "startTime", "15:00",
                "meetLink", "https://meet.google.com/new",
                "senderName", "Alex",
                "senderUserId", 1L,
                "recipientUserIds", List.of(1L, 2L, 3)
        );

        Map<String, Object> result = service.createCalendarInvites(body);

        assertEquals(2, result.get("createdCount"));
        verify(notificationRepository, times(2)).save(any(AppNotification.class));
        verify(messagingTemplate, never()).convertAndSend(eq("/topic/users/1/notifications"), any(Object.class));
        verify(messagingTemplate, times(1)).convertAndSend(eq("/topic/users/2/notifications"), any(Object.class));
        verify(messagingTemplate, times(1)).convertAndSend(eq("/topic/users/3/notifications"), any(Object.class));
    }

    @Test
    void markAsRead_andUnreadCount_behaveProperly() {
        AppNotification notif = new AppNotification();
        notif.setId(5L);
        notif.setIsRead(false);

        when(notificationRepository.findById(5L)).thenReturn(Optional.of(notif));
        when(notificationRepository.save(any(AppNotification.class))).thenAnswer(inv -> inv.getArgument(0));
        when(notificationRepository.countUnreadByUserId(2L)).thenReturn(4L);

        AppNotification updated = service.markAsRead(5L);
        assertTrue(updated.getIsRead());
        assertEquals(4L, service.getUnreadCount(2L));
        assertEquals(0L, service.getUnreadCount(null));
    }
}
