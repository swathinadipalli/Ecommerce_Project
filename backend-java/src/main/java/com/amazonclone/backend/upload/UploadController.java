package com.amazonclone.backend.upload;

import com.amazonclone.backend.common.BadRequestException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * Accepts image uploads for product photos and profile pictures.
 * Files are written to the folder configured by app.upload.dir and served from /uploads/**.
 */
@RestController
@RequestMapping("/api/uploads")
public class UploadController {

    private static final Set<String> ALLOWED = Set.of("jpg", "jpeg", "png", "webp", "avif", "gif");
    private static final long MAX_BYTES = 5L * 1024 * 1024;

    private final Path uploadDir;

    public UploadController(@Value("${app.upload.dir}") String dir) throws IOException {
        this.uploadDir = Paths.get(dir).toAbsolutePath().normalize();
        Files.createDirectories(this.uploadDir);
    }

    @PostMapping
    public Map<String, String> upload(@RequestParam("file") MultipartFile file) throws IOException {
        if (file.isEmpty()) {
            throw new BadRequestException("Choose a file to upload");
        }
        if (file.getSize() > MAX_BYTES) {
            throw new BadRequestException("Images must be 5 MB or smaller");
        }
        String original = file.getOriginalFilename() == null ? "" : file.getOriginalFilename();
        String ext = original.contains(".")
                ? original.substring(original.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT)
                : "";
        if (!ALLOWED.contains(ext)) {
            throw new BadRequestException("Only JPG, PNG, WEBP, AVIF and GIF images are allowed");
        }

        // Generate the name ourselves so an uploaded filename can never escape the folder.
        String name = UUID.randomUUID() + "." + ext;
        Path target = uploadDir.resolve(name).normalize();
        if (!target.startsWith(uploadDir)) {
            throw new BadRequestException("Invalid file name");
        }
        try (var in = file.getInputStream()) {
            Files.copy(in, target, StandardCopyOption.REPLACE_EXISTING);
        }
        return Map.of("url", "/uploads/" + name);
    }
}
