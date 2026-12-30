package com.amazonclone.backend.common;

import java.util.List;

/** Simple, stable JSON shape for paginated results. */
public record PageResponse<T>(List<T> content, int page, int size, long totalElements, int totalPages) {
}
