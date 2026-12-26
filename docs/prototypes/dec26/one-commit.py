# adds variant 128 (one shared commit for a whole bulk change) to check/vse
import pathlib
J = pathlib.Path(__file__).resolve().parent.parent / "vse/extensions/visualeditor/src/main/java/app/morphe/extension/youtube/visualeditor"
def sub(f, a, b):
    p = J / f; s = p.read_bytes().decode().replace("\r\n", "\n"); assert s.count(a) == 1, (f, s.count(a), a); p.write_bytes(s.replace(a, b).encode())
sub("Perf.java", "WALKBG = 64;", "WALKBG = 64, SHARED = 128;")
sub("SettingsBridge.java", "    private void saveConfirmed(Setting<?> s, String newValue) {\n", '''    private final java.util.LinkedHashMap<Setting<?>, Object[]> group = new java.util.LinkedHashMap<>();
    /** Check prototype: all values of a bulk change, one edit, one commit(), on the main thread. */
    private void flush() {
        long a = System.nanoTime();
        java.util.LinkedHashMap<Setting<?>, Object[]> g = new java.util.LinkedHashMap<>(group); group.clear();
        try {
            java.lang.reflect.Method m = Setting.class.getDeclaredMethod("setValueFromString", String.class); m.setAccessible(true);
            android.content.SharedPreferences.Editor e = Setting.preferences.preferences.edit();
            for (java.util.Map.Entry<Setting<?>, Object[]> x : g.entrySet()) {
                Setting<?> s = x.getKey(); String v = (String) x.getValue()[0];
                if (v.equals(String.valueOf(s.get()))) continue;
                PendingChanges.beforeSave(s, String.valueOf(s.get()));
                m.invoke(s, v);
                Object now = s.get();
                if (now.equals(s.defaultValue)) e.remove(s.key); else if (now instanceof Boolean) e.putBoolean(s.key, (Boolean) now); else e.putString(s.key, now instanceof Enum<?> n ? n.name() : now.toString());
            }
            long b = System.nanoTime(); e.commit(); long c = System.nanoTime();
            for (java.util.Map.Entry<Setting<?>, Object[]> x : g.entrySet()) { PendingChanges.afterSave(x.getKey()); ((Runnable) x.getValue()[1]).run(); }
            Perf.put(new org.json.JSONObject().put("ev", "after").put("key", "flush").put("worker", 0).put("commit", Perf.us(c - b)).put("n", g.size()).put("all", Perf.us(System.nanoTime() - a)));
        } catch (Exception ex) { Logger.printException(() -> "check: flush", ex); }
    }
    private final Runnable flushNow = this::flush;

    private void saveConfirmed(Setting<?> s, String newValue) {
''')
sub("SettingsBridge.java", "        if (s != null && (Perf.variant & Perf.BG) != 0) { onWorker(s, newValue, false, after); return; }\n", '''        if (s != null && (Perf.variant & Perf.SHARED) != 0) { group.put(s, new Object[]{newValue, after}); Perf.MAIN.removeCallbacks(flushNow); Perf.MAIN.post(flushNow); return; }
        if (s != null && (Perf.variant & Perf.BG) != 0) { onWorker(s, newValue, false, after); return; }
''')
