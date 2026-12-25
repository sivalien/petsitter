package com.sitter.notification

import com.fasterxml.jackson.databind.ObjectMapper
import com.google.auth.oauth2.UserCredentials
import com.sitter.notification.service.MailSenderService
import com.sun.net.httpserver.HttpServer
import jakarta.mail.Session
import jakarta.mail.internet.MimeMessage
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import org.springframework.http.HttpHeaders
import org.springframework.http.HttpMethod
import org.springframework.http.MediaType
import org.springframework.mock.http.client.MockClientHttpRequest
import org.springframework.test.web.client.ExpectedCount
import org.springframework.test.web.client.MockRestServiceServer
import org.springframework.test.web.client.match.MockRestRequestMatchers.content
import org.springframework.test.web.client.match.MockRestRequestMatchers.header
import org.springframework.test.web.client.match.MockRestRequestMatchers.method
import org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo
import org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess
import org.springframework.web.client.RestClient
import org.thymeleaf.context.Context
import org.thymeleaf.spring6.SpringTemplateEngine
import org.thymeleaf.templateresolver.StringTemplateResolver
import java.io.ByteArrayInputStream
import java.net.InetSocketAddress
import java.net.URI
import java.util.Base64
import java.util.Properties
import java.util.concurrent.ConcurrentLinkedQueue

class MailSenderServiceTest {
    @Test
    fun `sends MIME messages through Gmail API using a cached OAuth access token`() {
        val tokenRequests = ConcurrentLinkedQueue<String>()
        val tokenServer = HttpServer.create(InetSocketAddress("127.0.0.1", 0), 0)
        tokenServer.createContext("/token") { exchange ->
            tokenRequests.add(exchange.requestBody.bufferedReader().use { it.readText() })
            val response = """{"access_token":"test-access-token","expires_in":3600,"token_type":"Bearer"}"""
                .toByteArray()
            exchange.responseHeaders.add("Content-Type", "application/json")
            exchange.sendResponseHeaders(200, response.size.toLong())
            exchange.responseBody.use { it.write(response) }
        }
        tokenServer.start()

        try {
            val credentials = UserCredentials.newBuilder().apply {
                setClientId("test-client-id")
                setClientSecret("test-client-secret")
                setRefreshToken("test-refresh-token")
                setTokenServerUri(URI.create("http://127.0.0.1:${tokenServer.address.port}/token"))
            }.build()
            val restClientBuilder = RestClient.builder()
            val gmailServer = MockRestServiceServer.bindTo(restClientBuilder).build()
            val templateEngine = SpringTemplateEngine().apply { setTemplateResolver(StringTemplateResolver()) }
            val sender = MailSenderService("sender@example.test", credentials, templateEngine, restClientBuilder)
            val context = Context().apply { setVariable("name", "Анна") }

            gmailServer.expect(ExpectedCount.twice(), requestTo("https://gmail.googleapis.com/gmail/v1/users/me/messages/send"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header(HttpHeaders.AUTHORIZATION, "Bearer test-access-token"))
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect { request ->
                    val json = ObjectMapper().readTree((request as MockClientHttpRequest).bodyAsString)
                    val raw = json["raw"].asText()
                    val mime = MimeMessage(
                        Session.getInstance(Properties()),
                        ByteArrayInputStream(Base64.getUrlDecoder().decode(raw))
                    )
                    assertEquals("sender@example.test", mime.from.single().toString())
                    assertEquals("recipient@example.test", mime.allRecipients.single().toString())
                    assertEquals("Новая заявка", mime.subject)
                    assertTrue(mime.isMimeType("text/html"))
                    assertTrue((mime.content as String).contains("Анна"))
                }
                .andRespond(withSuccess("""{"id":"test-message-id"}""", MediaType.APPLICATION_JSON))

            repeat(2) {
                sender.sendMimeMessage("recipient@example.test", context, "<p th:text=\"\${name}\"></p>", "Новая заявка")
            }

            gmailServer.verify()
            val tokenRequest = tokenRequests.single()
            assertTrue(tokenRequest.contains("grant_type=refresh_token"))
            assertTrue(tokenRequest.contains("refresh_token=test-refresh-token"))
        } finally {
            tokenServer.stop(0)
        }
    }
}
