package com.haldo.devicehub.android;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Maps Android's STA/AP capability query into the HalDo NetworkCore contract.
 * This class is independent of Android framework classes for JVM testing.
 */
public final class WifiStationApCapabilityMapper {
    public static final String CAPABILITY_KEY = "wifiStationHotspotConcurrency";
    private static final String SOURCE = "android.WifiManager.isStaApConcurrencySupported";

    private WifiStationApCapabilityMapper() {
    }

    public static Map<String, Object> toCapability(
            int apiLevel,
            boolean wifiManagerAvailable,
            Boolean supported,
            String failureKind
    ) {
        String status;
        String reason;
        Boolean reportedSupport = supported;

        if (apiLevel < 30) {
            status = "unavailable";
            reason = "Android API " + apiLevel
                    + " bietet die öffentliche STA/AP-Fähigkeitsabfrage nicht (erforderlich: API 30).";
            reportedSupport = null;
        } else if (!wifiManagerAvailable) {
            status = "unavailable";
            reason = "Android WifiManager ist auf diesem Gerät nicht verfügbar.";
            reportedSupport = null;
        } else if ("permission".equals(failureKind)) {
            status = "permission-required";
            reason = "Android hat die Fähigkeitsabfrage wegen fehlender Berechtigung verweigert.";
            reportedSupport = null;
        } else if (failureKind != null && !failureKind.isEmpty()) {
            status = "restricted";
            reason = "Android konnte die STA/AP-Fähigkeit nicht zuverlässig abfragen.";
            reportedSupport = null;
        } else if (Boolean.TRUE.equals(supported)) {
            status = "supported";
            reason = "Android meldet STA/AP-Konkurrenz als Gerätefähigkeit. Der tatsächliche Laufzeitbetrieb ist damit noch nicht bestätigt.";
        } else if (Boolean.FALSE.equals(supported)) {
            status = "unavailable";
            reason = "Android meldet, dass dieses Gerät STA/AP-Konkurrenz nicht unterstützt.";
        } else {
            status = "restricted";
            reason = "Die Android-Fähigkeitsabfrage lieferte keinen verwertbaren Wert.";
            reportedSupport = null;
        }

        Map<String, Object> capability = new LinkedHashMap<>();
        capability.put("status", status);
        capability.put("source", SOURCE);
        capability.put("reason", reason);
        capability.put("evidenceLevel", "platform-capability-only");
        capability.put("live", Boolean.FALSE);
        capability.put("supported", reportedSupport);
        return Collections.unmodifiableMap(capability);
    }
}
