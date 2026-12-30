package com.amazonclone.backend.config;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * In production the React build is packaged inside this application. React Router
 * owns the URLs, so any path that is not an API call, an uploaded file or a real
 * static asset has to be handed back to index.html for the browser to route.
 */
@Controller
public class SpaController {

    @GetMapping({
            "/",
            "/products/**",
            "/cart",
            "/checkout",
            "/orders/**",
            "/wishlist",
            "/account/**",
            "/login",
            "/register",
            "/help/**",
            "/admin/**"
    })
    public String forwardToIndex() {
        return "forward:/index.html";
    }
}
