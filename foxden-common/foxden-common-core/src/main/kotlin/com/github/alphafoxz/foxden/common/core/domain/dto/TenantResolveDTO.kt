package com.github.alphafoxz.foxden.common.core.domain.dto

import java.io.Serializable
import java.time.LocalDateTime

/**
 * 租户解析结果
 */
data class TenantResolveDTO(
    /**
     * 租户编号
     */
    var tenantId: String? = null,

    /**
     * 租户名称
     */
    var tenantName: String? = null,

    /**
     * 域名
     */
    var domain: String? = null,

    /**
     * 状态
     */
    var status: String? = null,

    /**
     * 过期时间
     */
    var expireTime: LocalDateTime? = null,

    /**
     * 匹配方式
     */
    var matchMode: String? = null,

    /**
     * 当前 host
     */
    var currentHost: String? = null,

    /**
     * 当前 path
     */
    var currentPath: String? = null
) : Serializable {
    companion object {
        private const val serialVersionUID = 1L
    }
}
