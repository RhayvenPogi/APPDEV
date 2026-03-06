package com.rhayven.ws.controller;

import com.rhayven.ws.dto.Message;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.SendTo;
import org.springframework.stereotype.Controller;

import java.security.Principal;

@Controller
public class ChatController {

    // Clients send to /app/chat → broadcast to everyone on /topic/channel1
    @MessageMapping("/chat")
    @SendTo("/topic/channel1")
    public Message handlePublicMessage(Message message, Principal principal) {
        // Stamp sender from JWT principal — client cannot spoof this
        message.setSender(principal.getName());
        System.out.println("[PUBLIC] " + principal.getName() + ": " + message.getType());
        return message;
    }
}