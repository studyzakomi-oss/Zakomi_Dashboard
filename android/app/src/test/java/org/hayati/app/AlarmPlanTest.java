package org.hayati.app;

import static org.junit.Assert.assertEquals;

import org.junit.Test;

public class AlarmPlanTest {

    private static final long M = 60_000L;
    private final long[] at = { 100 * M, 200 * M, 400 * M };

    @Test
    public void showsTheOneThatJustArrivedOnce() {
        assertEquals(0, AlarmPlan.due(at, 50 * M, 100 * M));
        assertEquals(-1, AlarmPlan.due(at, 100 * M, 101 * M));
    }

    @Test
    public void staysSilentAboutTimesMissedWhileOff() {
        assertEquals(-1, AlarmPlan.due(at, 50 * M, 300 * M));
        assertEquals(1, AlarmPlan.due(at, 50 * M, 210 * M)); // الأحدث فقط، لا كل ما فات
    }

    @Test
    public void picksTheNextFutureTime() {
        assertEquals(0, AlarmPlan.next(at, 0));
        assertEquals(1, AlarmPlan.next(at, 100 * M));
        assertEquals(-1, AlarmPlan.next(at, 400 * M));
        assertEquals(-1, AlarmPlan.next(new long[0], 0));
    }
}
