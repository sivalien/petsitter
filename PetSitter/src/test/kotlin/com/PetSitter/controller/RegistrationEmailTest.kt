package com.PetSitter.controller

import com.PetSitter.controller.dto.request.RegisterRequest
import com.PetSitter.controller.dto.response.AuthenticationResponse
import com.PetSitter.service.AuthenticationService
import com.PetSitter.service.UserService
import com.fasterxml.jackson.module.kotlin.jacksonObjectMapper
import org.junit.jupiter.api.Test
import org.junit.jupiter.params.ParameterizedTest
import org.junit.jupiter.params.provider.ValueSource
import org.mockito.Mockito
import org.springframework.http.MediaType
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.status
import org.springframework.test.web.servlet.setup.MockMvcBuilders

class RegistrationEmailTest {
    private val authentication = Mockito.mock(AuthenticationService::class.java)
    private val mvc = MockMvcBuilders.standaloneSetup(
        UserController(Mockito.mock(UserService::class.java), authentication)
    ).build()
    private val user = RegisterRequest("alice", "password", "Alice", "Smith", "alice+test@example.com")

    private fun register(request: RegisterRequest) = mvc.perform(
        post("/user/register")
            .contentType(MediaType.APPLICATION_JSON)
            .content(jacksonObjectMapper().writeValueAsBytes(request))
    )

    @ParameterizedTest
    @ValueSource(strings = ["", " ", "+79991234567", "alice@", "a@example.com,b@example.com"])
    fun rejectsInvalidContact(contact: String) {
        register(user.copy(contacts = contact)).andExpect(status().isBadRequest)
        Mockito.verifyNoInteractions(authentication)
    }

    @Test
    fun acceptsEmail() {
        Mockito.`when`(authentication.register(user)).thenReturn(AuthenticationResponse("token"))
        register(user).andExpect(status().isOk)
        Mockito.verify(authentication).register(user)
    }
}
