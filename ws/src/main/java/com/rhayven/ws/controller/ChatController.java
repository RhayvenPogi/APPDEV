package com.rhayven.ws.controller;

import com.rhayven.ws.dto.Message;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.SendTo;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

import java.security.Principal;

@Controller
public class ChatController {

    private final SimpMessagingTemplate messagingTemplate;

    public ChatController(SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    // ── Public broadcast ─────────────────────────────────────────────────────
    // Clients send to /app/chat → broadcast to everyone on /topic/channel1
    @MessageMapping("/chat")
    @SendTo("/topic/channel1")
    public Message handlePublicMessage(Message message, Principal principal) {
        // Stamp sender from JWT principal — client cannot spoof this
        message.setSender(principal.getName());
        System.out.println("[PUBLIC] " + principal.getName() + ": " + message.getType());
        return message;
    }

    // ── Private / Direct message ─────────────────────────────────────────────
    // Clients send to /app/private → routed only to recipient + echo to sender
    @MessageMapping("/private")
    public void handlePrivateMessage(Message message, Principal principal) {
        // Always use the JWT principal as sender — never trust client-supplied sender
        message.setSender(principal.getName());
        System.out.println("[DM] " + principal.getName() + " → " + message.getRecipient());

        // Deliver to recipient's private queue
        messagingTemplate.convertAndSendToUser(
            message.getRecipient(),
            "/queue/messages",
            message
        );

        // Echo back to sender so they see their own DM
        messagingTemplate.convertAndSendToUser(
            principal.getName(),
            "/queue/messages",
            message
        );
    }
}