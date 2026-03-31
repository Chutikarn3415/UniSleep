package com.unisleep;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class UniSleepApplication {
    public static void main(String[] args) {
        SpringApplication.run(UniSleepApplication.class, args);
    }
}
