package com.amazonclone.backend.config;

import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;

/**
 * Copies the catalogue's photographs out of the jar into the upload folder the first
 * time the app runs, so a fresh clone has working product images without any manual step.
 * Existing files are never overwritten, which keeps images uploaded by admins safe.
 */
@Component
public class SeedImageInstaller {

    private static final Logger log = LoggerFactory.getLogger(SeedImageInstaller.class);

    private final String uploadDir;

    public SeedImageInstaller(@Value("${app.upload.dir}") String uploadDir) {
        this.uploadDir = uploadDir;
    }

    @PostConstruct
    void install() {
        Path target = Paths.get(uploadDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(target);
            Resource[] seeds = new PathMatchingResourcePatternResolver()
                    .getResources("classpath:seed-images/*");
            int copied = 0;
            for (Resource seed : seeds) {
                String name = seed.getFilename();
                if (name == null || name.isBlank()) continue;
                Path dest = target.resolve(name).normalize();
                if (!dest.startsWith(target) || Files.exists(dest)) continue;
                try (InputStream in = seed.getInputStream()) {
                    Files.copy(in, dest, StandardCopyOption.REPLACE_EXISTING);
                    copied++;
                }
            }
            if (copied > 0) {
                log.info("Installed {} catalogue images into {}", copied, target);
            }
        } catch (IOException ex) {
            // Images are not worth failing startup over; the app runs with broken thumbnails.
            log.warn("Could not install catalogue images into {}: {}", target, ex.getMessage());
        }
    }
}
