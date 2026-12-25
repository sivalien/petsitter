package com.sitter.notification.service

import com.google.auth.oauth2.UserCredentials
import jakarta.mail.Session
import jakarta.mail.internet.InternetAddress
import jakarta.mail.internet.MimeMessage
import org.springframework.beans.factory.annotation.Value
import org.springframework.http.MediaType
import org.springframework.stereotype.Service
import org.springframework.web.client.RestClient
import org.thymeleaf.TemplateEngine
import org.thymeleaf.context.Context
import java.io.ByteArrayOutputStream
import java.net.URI
import java.util.Base64
import java.util.Properties

@Service
class MailSenderService(
    @Value("\${gmail.from}")
    private val senderAddress: String,
    private val gmailCredentials: UserCredentials,
    private val templateEngine: TemplateEngine,
    restClientBuilder: RestClient.Builder
) {
    private val gmailClient = restClientBuilder.build()
    private val sendEndpoint = URI.create("https://gmail.googleapis.com/gmail/v1/users/me/messages/send")
    private val mailSession = Session.getInstance(Properties())

    fun sendMimeMessage(recipient: String, context: Context, template: String, subject: String) {
        val mimeMessage = MimeMessage(mailSession).apply {
            setFrom(InternetAddress(senderAddress))
            setRecipients(MimeMessage.RecipientType.TO, recipient)
            setSubject(subject, Charsets.UTF_8.name())
            setContent(templateEngine.process(template, context), "text/html; charset=utf-8")
            saveChanges()
        }
        val buffer = ByteArrayOutputStream()
        mimeMessage.writeTo(buffer)
        val rawMessage = Base64.getUrlEncoder().withoutPadding().encodeToString(buffer.toByteArray())
        val requestMetadata = gmailCredentials.getRequestMetadata(sendEndpoint)

        gmailClient.post()
            .uri(sendEndpoint)
            .headers { headers ->
                requestMetadata.forEach { (name, values) -> headers.addAll(name, values) }
            }
            .contentType(MediaType.APPLICATION_JSON)
            .body(mapOf("raw" to rawMessage))
            .retrieve()
            .toBodilessEntity()
    }
}
