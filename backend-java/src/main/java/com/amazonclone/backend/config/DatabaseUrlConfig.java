package com.amazonclone.backend.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationEnvironmentPreparedEvent;
import org.springframework.context.ApplicationListener;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;

import java.net.URI;
import java.util.HashMap;
import java.util.Map;

/**
 * Hosting providers (Render, Heroku, Neon, Railway) hand out a database URL in the
 * form postgresql://user:password@host:port/dbname. JDBC cannot read that, which is
 * one of the most common reasons a first deploy fails with a driver error.
 *
 * This translates it into the JDBC form plus a separate username and password
 * before Spring builds the DataSource. A DB_URL that is already JDBC is left alone.
 */
public class DatabaseUrlConfig implements ApplicationListener<ApplicationEnvironmentPreparedEvent> {

    private static final Logger log = LoggerFactory.getLogger(DatabaseUrlConfig.class);

    @Override
    public void onApplicationEvent(ApplicationEnvironmentPreparedEvent event) {
        ConfigurableEnvironment env = event.getEnvironment();

        String raw = firstNonBlank(
                env.getProperty("DATABASE_URL"),
                env.getProperty("DB_URL"));

        if (raw == null || raw.startsWith("jdbc:")) {
            return; // nothing to translate
        }
        if (!raw.startsWith("postgres://") && !raw.startsWith("postgresql://")) {
            return;
        }

        try {
            URI uri = new URI(raw);
            String host = uri.getHost();
            int port = uri.getPort() == -1 ? 5432 : uri.getPort();
            String database = uri.getPath() == null ? "" : uri.getPath().replaceFirst("^/", "");
            String query = uri.getQuery() == null ? "" : "?" + uri.getQuery();

            String username = "";
            String password = "";
            String userInfo = uri.getUserInfo();
            if (userInfo != null) {
                String[] parts = userInfo.split(":", 2);
                username = parts[0];
                password = parts.length > 1 ? parts[1] : "";
            }

            Map<String, Object> props = new HashMap<>();
            props.put("spring.datasource.url", "jdbc:postgresql://" + host + ":" + port + "/" + database + query);
            if (!username.isBlank()) props.put("spring.datasource.username", username);
            if (!password.isBlank()) props.put("spring.datasource.password", password);

            env.getPropertySources().addFirst(new MapPropertySource("translated-database-url", props));
            log.info("Translated database URL for host {}", host);
        } catch (Exception ex) {
            log.warn("Could not parse the database URL, leaving it as provided: {}", ex.getMessage());
        }
    }

    private String firstNonBlank(String... values) {
        for (String v : values) {
            if (v != null && !v.isBlank()) return v;
        }
        return null;
    }
}
