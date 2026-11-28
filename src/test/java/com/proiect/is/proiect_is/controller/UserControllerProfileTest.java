package com.proiect.is.proiect_is.controller;

import com.proiect.is.proiect_is.model.User;
import com.proiect.is.proiect_is.repository.UserRepository;
import com.proiect.is.proiect_is.service.SystemRoleService;
import com.proiect.is.proiect_is.service.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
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
class UserControllerProfileTest {

    @Mock
    private UserService userService;

    @Mock
    private UserRepository userRepository;

    @Mock
    private SystemRoleService systemRoleService;

    @InjectMocks
    private UserController userController;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(userController).build();
    }

    @Test
    void getAllUsers_excludesArchivedAndEnrichesAdminFlag() throws Exception {
        User activeAdmin = new User();
        activeAdmin.setId(1L);
        activeAdmin.setUsername("alexcmp20");
        activeAdmin.setEmail("alex@example.com");
        activeAdmin.setRole("Admin");
        activeAdmin.setArchived(false);

        User archivedUser = new User();
        archivedUser.setId(2L);
        archivedUser.setUsername("olduser");
        archivedUser.setArchived(true);

        when(userRepository.findAll()).thenReturn(List.of(activeAdmin, archivedUser));
        when(systemRoleService.hasAdminAccess("Admin")).thenReturn(true);

        mockMvc.perform(get("/api/users"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].username").value("alexcmp20"))
                .andExpect(jsonPath("$[0].hasAdminAccess").value(true));
    }

    @Test
    void syncGoogle_validatesUniquenessAndUpdatesGoogleFields() throws Exception {
        User user = new User();
        user.setId(1L);
        user.setUsername("alexcmp20");
        user.setEmail("old@example.com");
        user.setRole("User");

        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        when(userRepository.findByEmail("alex@gmail.com")).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        when(systemRoleService.hasAdminAccess("User")).thenReturn(false);

        mockMvc.perform(post("/api/users/1/sync-google")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"googleEmail\":\"ALEX@GMAIL.COM\",\"googleId\":\"g-123\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("alex@gmail.com"))
                .andExpect(jsonPath("$.googleId").value("g-123"))
                .andExpect(jsonPath("$.googleSynced").value(true));
    }

    @Test
    void desyncGoogle_nonAdminForbidden() throws Exception {
        User nonAdmin = new User();
        nonAdmin.setId(2L);
        nonAdmin.setRole("User");

        when(userRepository.findById(2L)).thenReturn(Optional.of(nonAdmin));
        when(systemRoleService.hasAdminAccess("User")).thenReturn(false);

        mockMvc.perform(post("/api/users/1/desync-google").param("adminId", "2"))
                .andExpect(status().isForbidden());
    }

    @Test
    void loginWithGoogle_rejectsUnsyncedAccountAndAcceptsSyncedAccount() throws Exception {
        User unsynced = new User();
        unsynced.setId(3L);
        unsynced.setEmail("user@gmail.com");
        unsynced.setGoogleId(null);

        when(userRepository.findByGoogleId("g-none")).thenReturn(Optional.empty());
        when(userRepository.findByEmail("user@gmail.com")).thenReturn(Optional.of(unsynced));

        mockMvc.perform(post("/api/users/login-google")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"googleId\":\"g-none\",\"googleEmail\":\"user@gmail.com\"}"))
                .andExpect(status().isUnauthorized());

        User synced = new User();
        synced.setId(4L);
        synced.setUsername("syncedUser");
        synced.setEmail("synced@gmail.com");
        synced.setGoogleId("g-ok");
        synced.setRole("User");
        synced.setArchived(false);

        when(userRepository.findByGoogleId("g-ok")).thenReturn(Optional.of(synced));
        when(systemRoleService.hasAdminAccess("User")).thenReturn(false);

        mockMvc.perform(post("/api/users/login-google")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"googleId\":\"g-ok\",\"googleEmail\":\"synced@gmail.com\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("syncedUser"))
                .andExpect(jsonPath("$.googleSynced").value(true));
    }

    @Test
    void updateUser_blocksDemotingLastAdmin() throws Exception {
        User lastAdmin = new User();
        lastAdmin.setId(1L);
        lastAdmin.setUsername("admin");
        lastAdmin.setEmail("admin@example.com");
        lastAdmin.setRole("Admin");
        lastAdmin.setArchived(false);

        when(userRepository.findById(1L)).thenReturn(Optional.of(lastAdmin));
        when(userRepository.findAll()).thenReturn(List.of(lastAdmin));
        when(systemRoleService.hasAdminAccess("Admin")).thenReturn(true);
        when(systemRoleService.hasAdminAccess("User")).thenReturn(false);

        mockMvc.perform(put("/api/users/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"admin\",\"email\":\"admin@example.com\",\"role\":\"User\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").exists());
    }
}
