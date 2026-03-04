package com.rhayven.ws.dto;

public class Message {
    private String content;
    private String sender;
    private String recipient; // null = public broadcast, set = direct message
    private String type;      // CHAT, IMAGE, VIDEO, JOIN, LEAVE

    public Message() {}

    public Message(String content, String sender, String recipient, String type) {
        this.content = content;
        this.sender = sender;
        this.recipient = recipient;
        this.type = type;
    }

    public String getContent()             { return content; }
    public void setContent(String content) { this.content = content; }

    public String getSender()              { return sender; }
    public void setSender(String sender)   { this.sender = sender; }

    public String getRecipient()                { return recipient; }
    public void setRecipient(String recipient)  { this.recipient = recipient; }

    public String getType()              { return type; }
    public void setType(String type)     { this.type = type; }
}