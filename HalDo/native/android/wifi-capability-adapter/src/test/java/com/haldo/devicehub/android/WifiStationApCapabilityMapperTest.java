package com.haldo.devicehub.android;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import java.util.Map;

import org.junit.Test;

public final class WifiStationApCapabilityMapperTest {
    @Test
    public void apiBelow30IsUnavailableWithoutClaimingDeviceSupport() {
        Map<String, Object> result =
                WifiStationApCapabilityMapper.toCapability(29, false, null, null);
        assertEquals("unavailable", result.get("status"));
        assertNull(result.get("supported"));
        assertFalse((Boolean) result.get("live"));
    }

    @Test
    public void api30OrNewerCanReportSupport() {
        Map<String, Object> result =
                WifiStationApCapabilityMapper.toCapability(30, true, true, null);
        assertEquals("supported", result.get("status"));
        assertTrue((Boolean) result.get("supported"));
        assertEquals("platform-capability-only", result.get("evidenceLevel"));
        assertFalse((Boolean) result.get("live"));
    }

    @Test
    public void deviceReportedFalseRemainsUnavailable() {
        Map<String, Object> result =
                WifiStationApCapabilityMapper.toCapability(36, true, false, null);
        assertEquals("unavailable", result.get("status"));
        assertFalse((Boolean) result.get("supported"));
        assertFalse((Boolean) result.get("live"));
    }

    @Test
    public void permissionFailureIsNotReportedAsUnsupportedHardware() {
        Map<String, Object> result =
                WifiStationApCapabilityMapper.toCapability(36, true, null, "permission");
        assertEquals("permission-required", result.get("status"));
        assertNull(result.get("supported"));
    }

    @Test
    public void runtimeFailureIsConservativelyRestricted() {
        Map<String, Object> result =
                WifiStationApCapabilityMapper.toCapability(36, true, null, "runtime");
        assertEquals("restricted", result.get("status"));
        assertNull(result.get("supported"));
    }

    @Test
    public void missingWifiManagerIsUnavailable() {
        Map<String, Object> result =
                WifiStationApCapabilityMapper.toCapability(36, false, null, null);
        assertEquals("unavailable", result.get("status"));
        assertNull(result.get("supported"));
    }
}
