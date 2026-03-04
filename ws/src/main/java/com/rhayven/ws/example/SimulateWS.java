/* package com.rhayven.ws.example;

import java.util.Scanner;

import org.springframework.boot.CommandLineRunner;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;

import com.rhayven.ws.dto.Message;

@Component
public class SimulateWS implements CommandLineRunner{
    private final SimpMessagingTemplate messagingTemplate;


    public SimulateWS(SimpMessagingTemplate messagingTemplate){
        this.messagingTemplate = messagingTemplate;
    }
    @Override
    public void run(String... args) throws Exception {
        Scanner sc = new Scanner(System.in);
        System.out.println("WebSocket Simulator*******************");
        System.out.println("Type a message and press Enter to sent....");

        while(sc.hasNextLine()){
            String input = sc.nextLine().trim();
            if(input.isBlank()) continue;

            Message msg = new Message(input, "SERVER", "CHAT");

            messagingTemplate.convertAndSend("/topic/channel1", msg);
            System.out.println("**********server sent a message: " + input);
        }
        
    }
    
}
*/