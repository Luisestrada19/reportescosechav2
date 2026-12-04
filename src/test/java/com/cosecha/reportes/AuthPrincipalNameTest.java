package com.cosecha.reportes;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

import com.cosecha.reportes.dto.UserSessionDTO;

class AuthPrincipalNameTest {

    @Test
    void authenticationNameMatchesTheDatabaseUsername() {
        UserSessionDTO user = UserSessionDTO.builder()
                .id(1L)
                .nombre("Admin BD")
                .rol("admin")
                .build();
        Authentication authentication = new UsernamePasswordAuthenticationToken(
                user, null, List.of(new SimpleGrantedAuthority("ROLE_ADMIN")));

        assertEquals("Admin BD", authentication.getName());
        assertSame(user, authentication.getPrincipal());
    }
}
