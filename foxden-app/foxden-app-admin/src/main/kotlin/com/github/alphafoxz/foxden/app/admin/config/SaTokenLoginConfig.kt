package com.github.alphafoxz.foxden.app.admin.config

import cn.dev33.satoken.stp.StpUtil
import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import org.springframework.context.annotation.Configuration
import org.springframework.util.AntPathMatcher
import org.springframework.web.servlet.HandlerInterceptor
import org.springframework.web.servlet.config.annotation.InterceptorRegistry
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer

/**
 * Sa-Token 全局登录拦截
 */
@Configuration
class SaTokenLoginConfig : WebMvcConfigurer {

    private val pathMatcher = AntPathMatcher()

    private val publicPaths = arrayOf(
        "/auth/**",
        "/captchaImage",
        "/doc.html",
        "/webjars/**",
        "/swagger-resources/**",
        "/v3/api-docs/**",
        "/favicon.ico",
        "/error",
        "/swagger-ui/**",
        "/swagger-ui.html"
    )

    override fun addInterceptors(registry: InterceptorRegistry) {
        registry.addInterceptor(object : HandlerInterceptor {
            override fun preHandle(
                request: HttpServletRequest,
                response: HttpServletResponse,
                handler: Any
            ): Boolean {
                if (request.method.equals("OPTIONS", ignoreCase = true)) {
                    return true
                }

                if (publicPaths.none { pathMatcher.match(it, request.requestURI) }) {
                    StpUtil.checkLogin()
                }

                return true
            }
        }).addPathPatterns("/**")
    }
}
