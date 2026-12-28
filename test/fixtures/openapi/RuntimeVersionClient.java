// This file is auto-generated, don't edit it. Thanks.
package com.aliyun.test;

import com.aliyun.tea.*;

public class RuntimeVersionClient extends com.aliyun.teaopenapi.Client {

    public RuntimeVersionClient(com.aliyun.teaopenapi.models.Config config, Boolean __userAgentInitialEndpoint) throws Exception {
        super(config);
        final String __userAgentInitialEndpoint2 = super._endpoint;
        String __userAgentInitialEndpoint1 = "occupied";
        this._endpoint = RuntimeVersionClient.getEndpoint("ecs", config.regionId, config.endpoint, __userAgentInitialEndpoint);
        super._endpoint = this._endpoint;
        try {
            java.lang.Object __uaAttributes = com.aliyun.teaopenapi.Client.class.getField("_attributeMap").get(this);
            if (__uaAttributes != null) {
                @SuppressWarnings("unchecked")
                java.util.Map<String, String> __uaMetadata = (java.util.Map<String, String>) __uaAttributes.getClass().getField("key").get(__uaAttributes);
                if (__uaMetadata != null) {
                    __uaMetadata.put("productVersion", __getProductVersion());
                    if (super._endpoint == null || super._endpoint.isEmpty()) {
                        __uaMetadata.put("endpointSource", "u");
                    } else if (!java.util.Objects.equals(super._endpoint, __userAgentInitialEndpoint2)) {
                        __uaMetadata.put("endpointSource", "l");
                    } else {
                        __uaMetadata.put("endpointSource", "p");
                    }
                }
            }
        } catch (java.lang.ReflectiveOperationException | java.lang.RuntimeException | java.lang.LinkageError __uaUnavailable) {
            // Optional UA metadata must not prevent construction with an older core.
        }
    }

    private static String __getProductVersion() {
        try (java.io.InputStream input = RuntimeVersionClient.class.getResourceAsStream("sdk-ua/RuntimeVersionClient.properties")) {
            if (input != null) {
                java.util.Properties properties = new java.util.Properties();
                properties.load(input);
                String version = properties.getProperty("sdk.project.version");
                if (version != null && version.matches("[0-9][A-Za-z0-9._+-]{0,127}")) {
                    return version;
                }
            }
        } catch (java.io.IOException | java.lang.RuntimeException ignored) {
            // Missing or malformed optional metadata must not break the request.
        }
        return "u";
    }


    public static String getEndpoint(String product, String regionId, String endpoint, Boolean resolveLocal) throws Exception {
        if (resolveLocal) {
            return "" + product + "." + regionId + ".example.com";
        }

        return endpoint;
    }
}
