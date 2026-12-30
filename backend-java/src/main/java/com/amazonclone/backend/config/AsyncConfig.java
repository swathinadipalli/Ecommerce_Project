package com.amazonclone.backend.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;

/** Lets notification sending run off the request thread. */
@Configuration
@EnableAsync
public class AsyncConfig {
}
