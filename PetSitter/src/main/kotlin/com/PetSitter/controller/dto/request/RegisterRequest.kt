package com.PetSitter.controller.dto.request

import com.fasterxml.jackson.annotation.JsonProperty
import jakarta.validation.constraints.Email
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size

data class RegisterRequest(
    @field:JsonProperty("login")
    val login: String,
    @field:JsonProperty("password")
    val password: String,
    @field:JsonProperty("first_name")
    val firstName: String,
    @field:JsonProperty("last_name")
    val lastName: String,
    @field:NotBlank
    @field:Email
    @field:Size(max = 255)
    @field:JsonProperty("contacts")
    val contacts: String
)
