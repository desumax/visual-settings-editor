/*
 * Copyright 2026 Morphe.
 * https://github.com/MorpheApp/morphe-patches
 *
 * See the included NOTICE file for GPLv3 Section 7 terms that apply to this code.
 */

package app.morphe.extension.youtube.visualeditor;

import android.animation.ValueAnimator;
import android.app.Activity;
import android.content.Context;
import android.content.res.ColorStateList;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Matrix;
import android.graphics.Outline;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.os.PowerManager;
import android.os.SystemClock;
import android.preference.Preference;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.ViewOutlineProvider;
import android.view.animation.PathInterpolator;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.Switch;
import android.widget.TextView;

/**
 * The editor's entrance at the top of Morphe's settings: a pill in Morphe's and YouTube's colours with a small YouTube
 * page in it, which shows before and after of three popular changes. A tap opens the editor; its switch only says
 * whether Morphe's settings open in the editor by themselves.
 */
@SuppressWarnings("deprecation")
final class EntryCard extends Preference {
    private final Activity activity;
    private final boolean dark;
    private Row row;

    EntryCard(Activity activity) {
        super(activity);
        this.activity = activity;
        dark = WebEditorDialog.isYouTubeDark(activity);
        setPersistent(false);
        setSelectable(false); // (the pill takes its own taps: the list would draw its press over the whole row)
        setTitle("Visual editor");
    }

    /** One view for the whole visit: the list makes a new one each time the row scrolls back in, and its film would start over. */
    @Override
    public View getView(View convertView, ViewGroup parent) {
        if (row == null || row.getParent() != null && row != convertView) row = new Row(activity);
        row.sync();
        return row;
    }

    /** The switch follows the setting. */
    void sync() {
        if (row != null) row.sync();
    }

    private void open() {
        VisualEditorEntry.show(activity);
    }

    private final class Row extends FrameLayout {
        private final float dp = getResources().getDisplayMetrics().density;
        private final Pill pill;
        private final Switch toggle;

        Row(Context c) {
            super(c);
            setPadding(px(16), px(6), px(16), px(10));
            setClipToPadding(false);
            pill = new Pill(c);
            addView(pill, new LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT));

            pill.addView(pill.page, new LinearLayout.LayoutParams(px(Scenes.W), px(Scenes.H)));
            LinearLayout side = new LinearLayout(c);
            side.setOrientation(LinearLayout.VERTICAL);
            side.setPaddingRelative(px(16), 0, 0, 0);
            pill.addView(side, new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.MATCH_PARENT, 1));

            TextView title = text(c, "Visual editor", 18);
            title.setPadding(0, px(8), 0, 0);
            side.addView(title);
            side.addView(new View(c), new LinearLayout.LayoutParams(0, 0, 1));
            LinearLayout line = new LinearLayout(c);
            line.setGravity(Gravity.CENTER_VERTICAL);
            line.setMinimumHeight(px(48));
            line.addView(text(c, "Enable", 15), new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1));
            toggle = new Switch(c);
            int id = getResources().getIdentifier("switch_widget", "id", "android");
            if (id != 0) toggle.setId(id);
            toggle.setContentDescription("Open Morphe settings in the visual editor");
            toggle.setMinimumHeight(px(48));
            if (dark) { // (YouTube's blue is lost on the blue of the wave)
                int[][] states = {{android.R.attr.state_checked}, {}};
                toggle.setThumbTintList(new ColorStateList(states, new int[]{Color.WHITE, 0xFFECECEC}));
                toggle.setTrackTintList(new ColorStateList(states, new int[]{0xB3FFFFFF, 0xFF8A8A8A}));
            }
            line.addView(toggle);
            side.addView(line);

            pill.setContentDescription("Visual editor");
            pill.setOnClickListener(v -> open());
            sync();
            toggle.setOnCheckedChangeListener((v, on) -> VisualEditorSettings.ENABLED.save(on));
        }

        private int px(float v) {
            return Math.round(v * dp);
        }

        private TextView text(Context c, String s, int sp) {
            TextView t = new TextView(c);
            t.setText(s);
            t.setTextSize(sp);
            t.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL));
            t.setTextColor(dark ? 0xFFF1F1F1 : 0xFF0F0F0F);
            return t;
        }

        void sync() {
            toggle.setChecked(VisualEditorSettings.ENABLED.get());
        }

    }

    /** The pill: the wave of colour behind, the small page and the words on it. It moves only while it is seen, also with the
     *  switch off: with the switch on the settings open in the editor, and this list is hardly ever on the screen. */
    private final class Pill extends LinearLayout {
        /** One pass of all colours, in ms. */
        private static final float WAVE = 9000;
        private final int[] COLORS = {0xFFFF0033, 0xFFD21F7C, 0xFF1E5AA8, 0xFF00AFAE, 0xFF1E5AA8, 0xFFD21F7C, 0xFFFF0033};
        private final float[] STOPS = {0, .14f, .32f, .5f, .68f, .86f, 1};
        final View page;
        private final Scenes scenes = new Scenes(dark);
        private final Paint wave = new Paint(), edge = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Matrix at = new Matrix();
        private final float dp = getResources().getDisplayMetrics().density;
        private LinearGradient colors;
        /** Runs only while the pill moves, so it goes on where it stopped. It starts with the line half across: that is what stands still shows. */
        private float clock = Scenes.HALF;
        private long last;

        Pill(Context c) {
            super(c);
            int p = Math.round(12 * dp);
            setPaddingRelative(p, p, p, p);
            setWillNotDraw(false);
            setElevation(3 * dp);
            setOutlineProvider(round(28));
            setClipToOutline(true);
            edge.setStyle(Paint.Style.STROKE);
            edge.setStrokeWidth(dp);
            edge.setColor(dark ? 0x24FFFFFF : 0x24000000);
            page = new View(c) {
                @Override
                protected void onDraw(Canvas canvas) {
                    canvas.scale(getWidth() / (float) Scenes.W, getHeight() / (float) Scenes.H);
                    scenes.draw(canvas, clock);
                }
            };
            page.setOutlineProvider(round(17));
            page.setClipToOutline(true);
            page.setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_NO);
        }

        private ViewOutlineProvider round(int r) {
            return new ViewOutlineProvider() {
                @Override
                public void getOutline(View v, Outline o) {
                    o.setRoundRect(0, 0, v.getWidth(), v.getHeight(), r * dp);
                }
            };
        }

        @Override
        protected void onSizeChanged(int w, int h, int ow, int oh) {
            colors = new LinearGradient(0, 0, 2 * w, .35f * w, COLORS, STOPS, Shader.TileMode.REPEAT);
            wave.setShader(colors);
        }

        @Override
        protected void onDraw(Canvas c) {
            long now = SystemClock.uptimeMillis();
            boolean runs = hasWindowFocus() && moves();
            if (runs && last != 0) clock += Math.min(now - last, 100);
            last = runs ? now : 0;

            c.drawColor(dark ? 0xFF242424 : Color.WHITE);
            // the gradient repeats along its own slanted line: a whole turn is that line's length seen along x
            float w = getWidth(), turn = (4 * w * w + .1225f * w * w) / (2 * w);
            at.setTranslate(-(clock % WAVE) / WAVE * turn, 0);
            colors.setLocalMatrix(at);
            wave.setAlpha(dark ? 184 : 92);
            c.drawRect(0, 0, w, getHeight(), wave);
            float i = dp / 2, r = 28 * dp - i;
            c.drawRoundRect(i, i, w - i, getHeight() - i, r, r, edge);
            if (runs) {
                postInvalidateOnAnimation();
                page.invalidate();
            }
        }

        private boolean moves() {
            return ValueAnimator.areAnimatorsEnabled()
                    && !(getContext().getSystemService(Context.POWER_SERVICE) instanceof PowerManager pm && pm.isPowerSaveMode());
        }

        @Override
        public void onWindowFocusChanged(boolean has) {
            super.onWindowFocusChanged(has);
            invalidate();
        }

        @Override
        protected void drawableStateChanged() {
            super.drawableStateChanged();
            float s = isPressed() ? .97f : 1;
            animate().scaleX(s).scaleY(s).setDuration(140);
        }
    }

    /**
     * The small YouTube page, {@link #W} by {@link #H}, drawn in code (the patch adds no resources). A line crosses it once
     * per change: before on its left, after on its right, and the setting under the page switches on.
     */
    private static final class Scenes {
        static final int W = 130, H = 134, PAGE = 107;
        /** One change: 1.1 s as it comes, 1.1 s for the line, the rest to look at the result. */
        private static final float SCENE = 3300, WAIT = 1100;
        /** The moment the line is half across (the curve below is at .5 after about 39 % of its time). */
        static final float HALF = WAIT + .39f * WAIT;
        private static final String[] NAMES = {"Hide Shorts", "Show dislikes", "SponsorBlock"};

        private static final Path HOME = path("M12 3L3 10L3 21L9 21L9 15L15 15L15 21L21 21L21 10Z");
        private static final Path ADD = path("M10 3L14 3L14 10L21 10L21 14L14 14L14 21L10 21L10 14L3 14L3 10L10 10Z");
        private static final Path FEED = path("M20 2L8 2C6.9 2 6 2.9 6 4L6 16C6 17.1 6.9 18 8 18L20 18C21.1 18 22 17.1 22 16L22 4C22 2.9 21.1 2 20 2ZM8 16L8 4L20 4L20 16L8 16ZM4 20L4 6C2.9 6 2 6.9 2 8L2 20C2 21.1 2.9 22 4 22L16 22C17.1 22 18 21.1 18 20L4 20ZM17 10L12 7L12 13L17 10Z");
        private static final Path THUMB = path("M2 10L6 10L6 21L2 21ZM8 21L8 10L13 2C15 2 16 3.5 15.5 5.5L14.5 9L20 9C21.5 9 22.3 10.2 22 11.5L20 19C19.7 20.2 18.8 21 17.5 21Z");
        private static final Path SHORTS = path("M13.47 1.19L5.47 5.89C3.99 6.76 3.06 8.33 3 10.05C2.95 11.77 3.79 13.39 5.21 14.35C2.97 15.86 2.33 18.87 3.77 21.16C5.21 23.45 8.2 24.18 10.53 22.81L18.53 18.11C20.01 17.24 20.95 15.67 21 13.95C21.05 12.23 20.22 10.61 18.79 9.65C20.9 8.23 21.61 5.44 20.43 3.19L20.31 2.97C19.64 1.83 18.54 1 17.26 0.66C15.97 0.33 14.61 0.52 13.47 1.19M18.59 3.98C18.99 4.67 19.1 5.48 18.9 6.25C18.7 7.02 18.21 7.68 17.52 8.09L16.19 8.87C15.87 9.06 15.68 9.41 15.7 9.78C15.72 10.16 15.95 10.49 16.29 10.64L17.23 11.06C18.26 11.52 18.94 12.52 19 13.64C19.06 14.76 18.49 15.82 17.52 16.39L9.52 21.09C8.09 21.9 6.28 21.42 5.44 20C4.61 18.59 5.07 16.76 6.48 15.91L7.81 15.13C8.13 14.94 8.32 14.59 8.3 14.22C8.28 13.84 8.05 13.51 7.71 13.36L6.77 12.94C5.75 12.48 5.06 11.48 5 10.36C4.94 9.24 5.51 8.18 6.48 7.61L14.48 2.91C15.91 2.07 17.75 2.55 18.59 3.98ZM15 12L10 9L10 15L15 12Z");

        private final PathInterpolator ease = new PathInterpolator(.45f, 0, .2f, 1);
        private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Typeface bold = Typeface.create("sans-serif", Typeface.BOLD), medium = Typeface.create("sans-serif-medium", Typeface.NORMAL);
        private final Path tmp = new Path();
        private final java.util.Map<String, Shader> shaders = new java.util.HashMap<>();
        private final int page, text, second, hair, up, accent, offTrack;
        private Canvas c;

        Scenes(boolean dark) {
            page = dark ? 0xFF0F0F0F : Color.WHITE;
            text = dark ? 0xFFF1F1F1 : 0xFF0F0F0F;
            second = dark ? 0xFFAAAAAA : 0xFF606060;
            hair = dark ? 0xFF303030 : 0xFFE5E5E5;
            up = dark ? 0xFF272727 : 0xFFF2F2F2;
            accent = dark ? 0xFF3EA6FF : 0xFF065FD4;
            offTrack = dark ? 0xFF717171 : 0xFF909090;
        }

        /** Absolute M, L, C and Z only. */
        private static Path path(String d) {
            Path out = new Path();
            out.setFillType(Path.FillType.EVEN_ODD);
            for (String part : d.split("(?=[MLCZ])")) {
                if (part.isEmpty()) continue;
                if (part.charAt(0) == 'Z') {
                    out.close();
                    continue;
                }
                String[] s = part.substring(1).split(" ");
                float[] n = new float[s.length];
                for (int i = 0; i < n.length; i++) n[i] = Float.parseFloat(s[i]);
                if (part.charAt(0) == 'M') out.moveTo(n[0], n[1]);
                else if (part.charAt(0) == 'L') out.lineTo(n[0], n[1]);
                else out.cubicTo(n[0], n[1], n[2], n[3], n[4], n[5]);
            }
            return out;
        }

        void draw(Canvas canvas, float clock) {
            c = canvas;
            int scene = (int) (clock / SCENE) % NAMES.length;
            float t = clock % SCENE - WAIT, line = W * (1 - ease.getInterpolation(Math.max(0, Math.min(1, t / WAIT))));
            scene(scene, false);
            if (line < W) {
                c.save();
                c.clipRect(line, 0, W, PAGE);
                scene(scene, true);
                c.restore();
                if (line > 0) {
                    rect(line - 1.5f, 0, 3, PAGE, 0, 0x55000000);
                    rect(line - 1, 0, 2, PAGE, 0, Color.WHITE);
                }
            }
            // the setting
            rect(0, PAGE, W, H - PAGE, 0, up);
            rect(0, PAGE, W, 1, 0, hair);
            text(NAMES[scene], 9, PAGE + 17.5f, 11, medium, text, Paint.Align.LEFT);
            float on = Math.max(0, Math.min(1, (t - 450) / 200));
            rect(101, PAGE + 7.5f, 22, 12, 6, on > .5f ? accent & 0x80FFFFFF : offTrack);
            circle(107 + 10 * on, PAGE + 13.5f, 7, on > .5f ? accent : 0xFFECECEC);
        }

        private void scene(int scene, boolean after) {
            rect(0, 0, W, PAGE, 0, page);
            if (scene == 0) home(after);
            else if (scene == 1) watch(after);
            else sponsor(after);
        }

        private void home(boolean after) {
            rect(9, 4, 11, 8, 2.5f, 0xFFFF0033);
            tmp.rewind();
            tmp.moveTo(13, 6);
            tmp.lineTo(13, 10);
            tmp.lineTo(16.5f, 8);
            tmp.close();
            p.setColor(Color.WHITE);
            c.drawPath(tmp, p);
            rect(24, 6, 22, 4, 2, text);
            circle(117, 8, 3.5f, 0xFF8F7BD8);
            video(7, 16, 116, after ? 31 : 20, 5, 0);
            if (after) {
                rect(7, 50, 80, 4, 2, second);
                video(7, 58, 116, 31, 5, 1);
            } else {
                icon(SHORTS, 7, 38, 10, 0xFFFF0033);
                text("Shorts", 20, 46.5f, 9.5f, bold, text, Paint.Align.LEFT);
                int[][] cards = {{0xFFE85AA0, 0xFF7A4BE0}, {0xFF35C7A5, 0xFF1D7FB8}, {0xFFFFB13C, 0xFFEE5A3A}};
                for (int i = 0; i < 3; i++) {
                    float x = 7 + i * 40;
                    gradient(x, 50, 36, 48, 5, cards[i][0], cards[i][1]);
                    circle(x + 18, 66, 6, 0xCCFFFFFF);
                    p.setColor(0xCCFFFFFF);
                    c.drawArc(x + 7, 76, x + 29, 106, 180, 180, true, p);
                }
            }
            rect(0, 91, W, 16, 0, page);
            rect(0, 91, W, 1, 0, hair);
            Path[] bar = {HOME, SHORTS, ADD, FEED};
            for (int i = 0; i < 4; i++) icon(bar[i], 15 + i * 30, 94, 10, text);
        }

        private void watch(boolean after) {
            video(0, 0, W, 57, 0, 1);
            rect(0, 55, 62, 2.5f, 1, 0xFFFF0033);
            rect(9, 63, 92, 4.5f, 2, text);
            rect(7, 74, 116, 26, 13, up);
            rect(66, 79, 1, 16, 0, second);
            icon(THUMB, 15, 79.5f, 14, text);
            text("24K", 33, 91.5f, 13, bold, text, Paint.Align.LEFT);
            float x = after ? 74 : 87;
            c.save();
            c.rotate(180, x + 7, 87.5f);
            icon(THUMB, x, 80.5f, 14, text);
            c.restore();
            if (after) {
                text("312", 91, 91.5f, 13, bold, text, Paint.Align.LEFT);
                rect(14, 102, 102, 2.5f, 1.2f, second & 0x80FFFFFF);
                rect(14, 102, 88, 2.5f, 1.2f, text);
            }
        }

        private void sponsor(boolean after) {
            if (after) {
                video(0, 0, W, PAGE, 0, 0);
                rect(62, 66, 62, 17, 8.5f, 0xB8000000);
                text("Skipped", 93, 78, 10, bold, Color.WHITE, Paint.Align.CENTER);
            } else {
                rect(0, 0, W, PAGE, 0, 0xFFFFD24A);
                rect(0, 0, W, 18, 0, 0x1F1B1400);
                rect(0, 72, W, 35, 0, 0x1F1B1400);
                rect(45, 17, 40, 27, 5, 0xFF1B1400);
                rect(45, 23, 40, 2, 0, 0xFFFFD24A);
                text("SPONSOR", 65, 63, 15, bold, 0xFF1B1400, Paint.Align.CENTER);
            }
            rect(8, 91, 114, 6, 3, 0x59000000);
            rect(8, 91, after ? 70 : 40, 6, 3, 0xFFFF0033);
            if (after) rect(40, 91, 36, 6, 0, 0xFF00D400);
            circle(after ? 78 : 48, 94, 6, 0xFFFF0033);
        }

        private void video(float x, float y, float w, float h, float r, int kind) {
            c.save();
            tmp.rewind();
            tmp.addRoundRect(new RectF(x, y, x + w, y + h), r, r, Path.Direction.CW);
            c.clipPath(tmp);
            if (kind == 0) gradient(x, y, w, h, 0, 0xFFFFB36B, 0xFFF2716B);
            else gradient(x, y, w, h, 0, 0xFF7FD3EA, 0xFF4AA3D8);
            tmp.rewind();
            tmp.moveTo(x, y + h * .75f);
            tmp.lineTo(x + w * .22f, y + h * .35f);
            tmp.lineTo(x + w * .4f, y + h * .68f);
            tmp.lineTo(x + w * .64f, y + h * .2f);
            tmp.lineTo(x + w, y + h * .8f);
            tmp.lineTo(x + w, y + h);
            tmp.lineTo(x, y + h);
            tmp.close();
            p.setColor(kind == 0 ? 0xFF3C4A86 : 0xFF2F8F5B);
            c.drawPath(tmp, p);
            c.restore();
        }

        private void gradient(float x, float y, float w, float h, float r, int from, int to) {
            p.setColor(Color.BLACK);
            p.setShader(shaders.computeIfAbsent(y + " " + h + " " + from, k -> new LinearGradient(0, y, 0, y + h, from, to, Shader.TileMode.CLAMP)));
            c.drawRoundRect(x, y, x + w, y + h, r, r, p);
            p.setShader(null);
        }

        private void rect(float x, float y, float w, float h, float r, int color) {
            p.setColor(color);
            c.drawRoundRect(x, y, x + w, y + h, r, r, p);
        }

        private void circle(float x, float y, float r, int color) {
            p.setColor(color);
            c.drawCircle(x, y, r, p);
        }

        private void icon(Path icon, float x, float y, float size, int color) {
            c.save();
            c.translate(x, y);
            c.scale(size / 24, size / 24);
            p.setColor(color);
            c.drawPath(icon, p);
            c.restore();
        }

        private void text(String s, float x, float y, float size, Typeface face, int color, Paint.Align align) {
            p.setTypeface(face);
            p.setTextSize(size);
            p.setTextAlign(align);
            p.setColor(color);
            c.drawText(s, x, y, p);
        }
    }
}
