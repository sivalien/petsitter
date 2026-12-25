package com.sitter.notification.config

import com.google.auth.oauth2.UserCredentials
import org.springframework.beans.factory.annotation.Value
import org.springframework.boot.context.properties.EnableConfigurationProperties
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration

@Configuration
@EnableConfigurationProperties(MailSubjectConfiguration::class)
class AppConfiguration {
    @Bean
    fun gmailCredentials(
        @Value("\${gmail.client-id}") clientId: String,
        @Value("\${gmail.client-secret}") clientSecret: String,
        @Value("\${gmail.refresh-token}") refreshToken: String
    ): UserCredentials = UserCredentials.newBuilder().apply {
        setClientId(clientId)
        setClientSecret(clientSecret)
        setRefreshToken(refreshToken)
    }.build()
}
