package com.rhayven.ws.controller;

import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.SendTo;
import org.springframework.stereotype.Controller;

import com.rhayven.ws.dto.Message;

@Controller
public class ChatController {
    @MessageMapping("/chat")
    @SendTo("/topic/channel1")
    public Message handleMessage(Message message) {
        System.out.println("received type: " + message.getType());
        System.out.println("received content length: " + message.getContent().length());
        return message;
    }
}