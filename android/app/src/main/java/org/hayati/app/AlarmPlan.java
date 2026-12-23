package org.hayati.app;

/** قرار التنبيه منفصل عن Android كي يُختبر وحده. الأوقات مرتبة تصاعديًا بالميلي ثانية. */
final class AlarmPlan {

    /** لا يظهر تنبيه فات وقته أكثر من هذا، كأن يكون الجهاز مطفأ. */
    static final long GRACE = 30 * 60_000L;

    private AlarmPlan() {}

    /** آخر تنبيه حان ولم يُعرض بعد، أو -1. */
    static int due(long[] at, long lastRun, long now) {
        for (int i = at.length - 1; i >= 0; i--) {
            if (at[i] <= now) return at[i] > lastRun && now - at[i] <= GRACE ? i : -1;
        }
        return -1;
    }

    /** أول تنبيه قادم، أو -1. */
    static int next(long[] at, long now) {
        for (int i = 0; i < at.length; i++) if (at[i] > now) return i;
        return -1;
    }
}
