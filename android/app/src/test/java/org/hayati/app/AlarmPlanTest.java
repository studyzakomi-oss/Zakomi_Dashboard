package org.hayati.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class AlarmPlanTest {

    private static final long M = 60_000L;
    private final long[] at = { 100 * M, 200 * M, 400 * M };

    @Test
    public void showsTheOneThatJustArrivedOnce() {
        assertTrue(AlarmPlan.due(100 * M, 50 * M, 100 * M));
        assertFalse(AlarmPlan.due(100 * M, 100 * M, 101 * M));
        assertFalse(AlarmPlan.due(200 * M, 50 * M, 100 * M));
    }

    @Test
    public void staysSilentAboutTimesMissedWhileOff() {
        assertFalse(AlarmPlan.due(100 * M, 50 * M, 131 * M));
        assertTrue(AlarmPlan.due(100 * M, 50 * M, 130 * M));
    }

    @Test
    public void picksTheNextFutureTime() {
        assertEquals(0, AlarmPlan.next(at, 0));
        assertEquals(1, AlarmPlan.next(at, 100 * M));
        assertEquals(-1, AlarmPlan.next(at, 400 * M));
        assertEquals(-1, AlarmPlan.next(new long[0], 0));
    }
}
