package com.haldo.devicehub.android;

import android.content.Context;
import android.net.wifi.WifiManager;
import android.os.Build;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Read-only Android adapter for the device's Wi-Fi STA + AP concurrency
 * capability. It does not enable, disable, configure, or start a hotspot.
 */
public final class AndroidWifiCapabilityAdapter {
    private final Context applicationContext;

    public AndroidWifiCapabilityAdapter(Context context) {
        if (context == null) {
            throw new IllegalArgumentException("Context darf nicht null sein.");
        }
        this.applicationContext = context.getApplicationContext();
    }

    /**
     * Returns the capability entry expected by HalDo NetworkCore.getCapabilities().
     * The caller may forward this object only through a trusted native bridge.
     */
    public Map<String, Object> getCapabilities() {
        int apiLevel = Build.VERSION.SDK_INT;
        WifiManager wifiManager = applicationContext.getSystemService(WifiManager.class);

        Map<String, Object> capability;
        if (apiLevel < 30 || wifiManager == null) {
            capability = WifiStationApCapabilityMapper.toCapability(
                    apiLevel, wifiManager != null, null, null
            );
        } else {
            try {
                boolean supported = wifiManager.isStaApConcurrencySupported();
                capability = WifiStationApCapabilityMapper.toCapability(
                        apiLevel, true, supported, null
                );
            } catch (SecurityException exception) {
                capability = WifiStationApCapabilityMapper.toCapability(
                        apiLevel, true, null, "permission"
                );
            } catch (RuntimeException exception) {
                capability = WifiStationApCapabilityMapper.toCapability(
                        apiLevel, true, null, "runtime"
                );
            }
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put(WifiStationApCapabilityMapper.CAPABILITY_KEY, capability);
        return Collections.unmodifiableMap(result);
    }
}
