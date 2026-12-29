package com.pdfviewer.app

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.ColorMatrix
import android.graphics.ColorMatrixColorFilter
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.graphics.pdf.PdfRenderer
import android.os.Handler
import android.os.Looper
import android.os.ParcelFileDescriptor
import android.os.SystemClock
import android.util.LruCache
import android.view.MotionEvent
import android.view.ScaleGestureDetector
import android.view.View
import androidx.input.motionprediction.MotionEventPredictor
import java.io.File
import java.util.UUID
import java.util.concurrent.Executors
import kotlin.math.abs
import kotlin.math.exp
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow

class PdfStylusView(context: Context) : View(context) {

    interface Listener {
        fun onPageChanged(page: Int, numPages: Int)
        fun onZoomChanged(zoom: Float)
        fun onStrokesChanged(docUrl: String, strokes: List<VectorStroke>)
        fun onUndoRedoChanged(canUndo: Boolean, canRedo: Boolean, pageStrokes: Int)
    }

    var listener: Listener? = null

    private data class PageSlot(
        val pageNum: Int,
        val w: Float,
        val h: Float,
        val x: Float,
        val y: Float
    )

    private sealed class UndoAction {
        data class Add(val stroke: VectorStroke) : UndoAction()
        data class Remove(val strokes: List<VectorStroke>) : UndoAction()
    }

    companion object {
        private const val PAGE_GAP = 28f
        private const val MIN_ZOOM = 0.65f
        private const val TABLET_MIN_ZOOM = 3.0f
        private const val MAX_ZOOM = 4.6f
        private const val PALM_GRACE_MS = 650L
    }

    fun getMinZoom(): Float {
        val swDp = resources.configuration.smallestScreenWidthDp
        return if (swDp >= 600) TABLET_MIN_ZOOM else MIN_ZOOM
    }

    fun getMaxZoom(): Float {
        if (pages.isEmpty() || width <= 0) return MAX_ZOOM
        val p = pages.getOrNull(currentPage - 1) ?: pages.first()
        if (p.w <= 0f) return MAX_ZOOM
        val pad = if (width < 800) 24f else 56f
        return ((width - pad) / p.w).coerceIn(getMinZoom(), 4.5f)
    }

    private val mainHandler = Handler(Looper.getMainLooper())
    private val renderExecutor = Executors.newSingleThreadExecutor()
    private val predictor = MotionEventPredictor.newInstance(this)

    private var pfd: ParcelFileDescriptor? = null
    private var renderer: PdfRenderer? = null
    private var docToken = 0
    private var pages: List<PageSlot> = emptyList()
    private var worldMinX = -300f
    private var worldMaxX = 300f
    private var worldMaxY = 800f

    var docUrl: String? = null
        private set
    var numPages: Int = 0
        private set
    var currentPage: Int = 1
        private set

    // Camera in PDF world coordinates
    private var camX = 0f
    private var camY = 400f
    var zoom = 1.0f
        private set

    // Render mode & tools
    var tool: String = "pen" // "select" | "pan" | "pen" | "highlighter" | "eraser"
        set(value) {
            field = value
            invalidate()
        }
    var shaderMode: Int = 0 // 0=original, 1=night, 2=sepia, 3=high-contrast
        set(value) {
            field = value
            invalidate()
        }
    var drawPrefs = DrawPrefs()
        set(value) {
            field = value
            invalidate()
        }

    // Bitmap cache keyed by "${docToken}_${pageNum}_${bucketScale}"
    private val maxCacheKb = (Runtime.getRuntime().maxMemory() / 1024L / 4L).toInt().coerceIn(32_768, 196_608)
    private val bitmapCache = object : LruCache<String, Bitmap>(maxCacheKb) {
        override fun sizeOf(key: String, value: Bitmap): Int = value.byteCount / 1024
    }
    private val inflight = HashSet<String>()

    // Strokes per page (1-based pageNum)
    private val strokesByPage = HashMap<Int, MutableList<VectorStroke>>()
    private val undoStack = ArrayList<UndoAction>()
    private val redoStack = ArrayList<UndoAction>()

    // Active stylus drawing state
    private var activeStroke: VectorStroke? = null
    private var activePointerId = MotionEvent.INVALID_POINTER_ID
    private var activeIsStylus = false
    private var tempEraser = false
    private var isErasing = false
    private val erasedBatch = ArrayList<VectorStroke>()
    private var predictedPoints = ArrayList<StrokePoint>()
    private var lastStylusTime = 0L
    private var lastRawX = 0f
    private var lastRawY = 0f
    private var lastPressure = 0.65f
    private var lastTilt = 0f

    // Hover cursor state
    private var hoverVisible = false
    private var hoverX = 0f
    private var hoverY = 0f
    private var hoverErase = false

    // Smooth button scrolling state
    private var scrollDir = 0
    private var scrollHoldStartMs = 0L
    private var scrollLastFrameMs = 0L
    private var scrollVelPxPerSec = 0f
    private var scrollLoopRunning = false
    private val scrollFrameRunnable = object : Runnable {
        override fun run() {
            val now = SystemClock.uptimeMillis()
            val dt = ((now - scrollLastFrameMs) / 1000f).coerceIn(0f, 0.05f)
            scrollLastFrameMs = now
            if (pages.isEmpty() || width <= 0 || height <= 0) {
                stopSmoothScroll()
                return
            }
            val density = resources.displayMetrics.density
            if (scrollDir != 0) {
                val holdSec = ((now - scrollHoldStartMs) / 1000f).coerceAtLeast(0f)
                val ramp = (holdSec / 0.35f).coerceIn(0f, 1f)
                val targetPxPerSec = (140f + 380f * ramp) * density * scrollDir
                val accel = 1f - exp(-dt * 12f)
                scrollVelPxPerSec += (targetPxPerSec - scrollVelPxPerSec) * accel
            } else {
                scrollVelPxPerSec *= exp(-dt * 14f)
                if (abs(scrollVelPxPerSec) < 8f * density) {
                    stopSmoothScroll()
                    return
                }
            }
            val prevY = camY
            camY += (scrollVelPxPerSec * dt) / zoom
            clampCamera()
            updateCurrentPage()
            invalidate()
            if (scrollDir != 0 || abs(camY - prevY) > 0.01f) {
                postOnAnimation(this)
            } else {
                stopSmoothScroll()
            }
        }
    }

    fun setContinuousScroll(dir: Int) {
        val clamped = dir.coerceIn(-1, 1)
        if (clamped == scrollDir) return
        scrollDir = clamped
        if (clamped != 0) {
            scrollHoldStartMs = SystemClock.uptimeMillis()
            if (!scrollLoopRunning) {
                scrollLoopRunning = true
                scrollLastFrameMs = scrollHoldStartMs
                postOnAnimation(scrollFrameRunnable)
            }
        }
    }

    fun stopSmoothScroll() {
        scrollDir = 0
        scrollVelPxPerSec = 0f
        if (scrollLoopRunning) {
            scrollLoopRunning = false
            removeCallbacks(scrollFrameRunnable)
        }
    }

    // Touch pan / pinch state
    private var touchLastX = 0f
    private var touchLastY = 0f
    private var touchPanActive = false
    private val scaleDetector = ScaleGestureDetector(context, object : ScaleGestureDetector.SimpleOnScaleGestureListener() {
        override fun onScale(detector: ScaleGestureDetector): Boolean {
            if (activeIsStylus) return false
            val factor = detector.scaleFactor
            if (factor <= 0f || factor.isNaN()) return false
            val nextZ = (zoom * factor).coerceIn(getMinZoom(), getMaxZoom())
            val focusX = detector.focusX
            val focusY = detector.focusY
            val wx = camX + (focusX - width / 2f) / zoom
            val wy = camY + (focusY - height / 2f) / zoom
            zoom = nextZ
            camX = wx - (focusX - width / 2f) / nextZ
            camY = wy - (focusY - height / 2f) / nextZ
            clampCamera()
            listener?.onZoomChanged(zoom)
            invalidate()
            return true
        }
    })

    // Paints
    private val bgPaint = Paint().apply { color = Color.parseColor("#0B0E13") }
    private val pageBgPaint = Paint().apply { color = Color.WHITE }
    private val shadowPaint = Paint().apply { color = Color.argb(95, 0, 0, 0) }
    private val bitmapPaint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
    private val strokePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeCap = Paint.Cap.ROUND
        strokeJoin = Paint.Join.ROUND
    }
    private val dotPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.FILL }
    private val hoverPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeWidth = 2.5f
    }
    private val tmpRect = RectF()
    private val hlPath = Path()

    private val nightFilter = ColorMatrixColorFilter(
        ColorMatrix(
            floatArrayOf(
                -0.92f, 0f, 0f, 0f, 236f,
                0f, -0.92f, 0f, 0f, 238f,
                0f, 0f, -0.90f, 0f, 244f,
                0f, 0f, 0f, 1f, 0f
            )
        )
    )
    private val sepiaFilter = ColorMatrixColorFilter(
        ColorMatrix(
            floatArrayOf(
                0.96f, 0f, 0f, 0f, 0f,
                0f, 0.92f, 0f, 0f, 0f,
                0f, 0f, 0.83f, 0f, 0f,
                0f, 0f, 0f, 1f, 0f
            )
        )
    )
    private val contrastFilter = ColorMatrixColorFilter(
        ColorMatrix(
            floatArrayOf(
                1.35f, 0f, 0f, 0f, -45f,
                0f, 1.35f, 0f, 0f, -45f,
                0f, 0f, 1.35f, 0f, -45f,
                0f, 0f, 0f, 1f, 0f
            )
        )
    )

    init {
        setLayerType(LAYER_TYPE_HARDWARE, null)
        isFocusable = true
        isFocusableInTouchMode = true
    }

    fun loadPdfFile(file: File, url: String, targetPage: Int = 1) {
        val myToken = ++docToken
        docUrl = url
        bitmapCache.evictAll()
        synchronized(inflight) { inflight.clear() }
        strokesByPage.clear()
        undoStack.clear()
        redoStack.clear()
        activeStroke = null
        isErasing = false
        predictedPoints.clear()
        stopSmoothScroll()
        emitUndoRedo()

        renderExecutor.execute {
            try {
                renderer?.close()
                pfd?.close()
            } catch (_: Exception) {
            }
            try {
                val newPfd = ParcelFileDescriptor.open(file, ParcelFileDescriptor.MODE_READ_ONLY)
                val newRenderer = PdfRenderer(newPfd)
                val count = newRenderer.pageCount
                val slots = ArrayList<PageSlot>(count)
                var curY = PAGE_GAP
                var maxW = 0f
                for (i in 0 until count) {
                    val page = newRenderer.openPage(i)
                    val pw = page.width.toFloat()
                    val ph = page.height.toFloat()
                    page.close()
                    slots.add(PageSlot(i + 1, pw, ph, -pw / 2f, curY))
                    curY += ph + PAGE_GAP
                    maxW = max(maxW, pw)
                }
                mainHandler.post {
                    if (docToken != myToken) {
                        try { newRenderer.close(); newPfd.close() } catch (_: Exception) {}
                        return@post
                    }
                    pfd = newPfd
                    renderer = newRenderer
                    pages = slots
                    numPages = count
                    worldMinX = -maxW / 2f - PAGE_GAP
                    worldMaxX = maxW / 2f + PAGE_GAP
                    worldMaxY = curY
                    fitWidth(true)
                    scrollToPage(targetPage.coerceIn(1, max(1, count)))
                    listener?.onPageChanged(currentPage, numPages)
                    invalidate()
                }
            } catch (_: Exception) {
            }
        }
    }

    fun getStrokesSnapshot(): List<VectorStroke> {
        val out = ArrayList<VectorStroke>()
        for (list in strokesByPage.values) {
            out.addAll(list)
        }
        return out
    }

    fun replaceStrokes(strokes: List<VectorStroke>) {
        strokesByPage.clear()
        for (s in strokes) {
            strokesByPage.getOrPut(s.pageNum) { ArrayList() }.add(s)
        }
        emitUndoRedo()
        invalidate()
    }

    fun fitWidth(notify: Boolean = true) {
        if (pages.isEmpty() || width <= 0) return
        zoom = getMaxZoom()
        camX = 0f
        clampCamera()
        if (notify) listener?.onZoomChanged(zoom)
        invalidate()
    }

    fun zoomBy(factor: Float) {
        zoom = (zoom * factor).coerceIn(getMinZoom(), getMaxZoom())
        clampCamera()
        listener?.onZoomChanged(zoom)
        invalidate()
    }

    fun scrollToPage(pageNum: Int) {
        if (pages.isEmpty()) return
        stopSmoothScroll()
        val clamped = pageNum.coerceIn(1, pages.size)
        val p = pages[clamped - 1]
        val halfH = if (height > 0) (height / 2f) / zoom else 300f
        camX = p.x + p.w / 2f
        camY = p.y + min(p.h / 2f, max(0f, halfH - 20f))
        currentPage = clamped
        clampCamera()
        listener?.onPageChanged(currentPage, numPages)
        invalidate()
    }

    fun undo() {
        if (undoStack.isEmpty()) return
        val action = undoStack.removeAt(undoStack.lastIndex)
        when (action) {
            is UndoAction.Add -> removeStrokeObj(action.stroke)
            is UndoAction.Remove -> for (s in action.strokes) addStrokeObj(s)
        }
        redoStack.add(action)
        persistAndNotify()
    }

    fun redo() {
        if (redoStack.isEmpty()) return
        val action = redoStack.removeAt(redoStack.lastIndex)
        when (action) {
            is UndoAction.Add -> addStrokeObj(action.stroke)
            is UndoAction.Remove -> for (s in action.strokes) removeStrokeObj(s)
        }
        undoStack.add(action)
        persistAndNotify()
    }

    fun clearCurrentPage() {
        val list = strokesByPage[currentPage] ?: return
        if (list.isEmpty()) return
        val removed = ArrayList(list)
        list.clear()
        undoStack.add(UndoAction.Remove(removed))
        redoStack.clear()
        persistAndNotify()
    }

    private fun addStrokeObj(s: VectorStroke) {
        strokesByPage.getOrPut(s.pageNum) { ArrayList() }.add(s)
    }

    private fun removeStrokeObj(s: VectorStroke) {
        strokesByPage[s.pageNum]?.remove(s)
    }

    private fun persistAndNotify() {
        val url = docUrl
        if (url != null) {
            listener?.onStrokesChanged(url, getStrokesSnapshot())
        }
        emitUndoRedo()
        invalidate()
    }

    private fun emitUndoRedo() {
        val count = strokesByPage[currentPage]?.size ?: 0
        listener?.onUndoRedoChanged(undoStack.isNotEmpty(), redoStack.isNotEmpty(), count)
    }

    private fun clampCamera() {
        if (width <= 0 || height <= 0) return
        val halfW = (width / 2f) / zoom
        val halfH = (height / 2f) / zoom
        val minX = worldMinX + halfW
        val maxX = worldMaxX - halfW
        camX = if (minX > maxX) (worldMinX + worldMaxX) / 2f else camX.coerceIn(minX, maxX)
        val minY = halfH
        val maxY = worldMaxY - halfH
        camY = if (minY > maxY) worldMaxY / 2f else camY.coerceIn(minY, maxY)
    }

    private fun screenToWorldX(sx: Float): Float = camX + (sx - width / 2f) / zoom
    private fun screenToWorldY(sy: Float): Float = camY + (sy - height / 2f) / zoom
    private fun worldToScreenX(wx: Float): Float = (wx - camX) * zoom + width / 2f
    private fun worldToScreenY(wy: Float): Float = (wy - camY) * zoom + height / 2f

    private fun findPageAt(wx: Float, wy: Float): PageSlot? =
        pages.firstOrNull { wx >= it.x && wx <= it.x + it.w && wy >= it.y && wy <= it.y + it.h }

    private fun isDrawTool(): Boolean = tool == "pen" || tool == "highlighter" || tool == "eraser"

    private fun isStylusRecent(): Boolean =
        activeIsStylus || (SystemClock.uptimeMillis() - lastStylusTime < PALM_GRACE_MS)

    private fun isStylusErase(e: MotionEvent): Boolean {
        val type = e.getToolType(0)
        if (type == MotionEvent.TOOL_TYPE_ERASER) return true
        val btns = e.buttonState
        return (btns and MotionEvent.BUTTON_STYLUS_PRIMARY) != 0 ||
            (btns and MotionEvent.BUTTON_STYLUS_SECONDARY) != 0 ||
            (btns and MotionEvent.BUTTON_SECONDARY) != 0
    }

    override fun onHoverEvent(event: MotionEvent): Boolean {
        val toolType = event.getToolType(0)
        if (toolType != MotionEvent.TOOL_TYPE_STYLUS && toolType != MotionEvent.TOOL_TYPE_ERASER) {
            if (hoverVisible) {
                hoverVisible = false
                invalidate()
            }
            return super.onHoverEvent(event)
        }
        lastStylusTime = SystemClock.uptimeMillis()
        when (event.actionMasked) {
            MotionEvent.ACTION_HOVER_ENTER, MotionEvent.ACTION_HOVER_MOVE -> {
                hoverVisible = isDrawTool()
                hoverX = event.x
                hoverY = event.y
                hoverErase = tool == "eraser" || isStylusErase(event)
                invalidate()
                return true
            }
            MotionEvent.ACTION_HOVER_EXIT -> {
                hoverVisible = false
                invalidate()
                return true
            }
        }
        return super.onHoverEvent(event)
    }

    override fun onTouchEvent(event: MotionEvent): Boolean {
        val action = event.actionMasked
        val pointerIndex = event.actionIndex
        val toolType = event.getToolType(pointerIndex)
        val isStylusEvent = toolType == MotionEvent.TOOL_TYPE_STYLUS || toolType == MotionEvent.TOOL_TYPE_ERASER

        if (isStylusEvent) {
            lastStylusTime = SystemClock.uptimeMillis()
            predictor.record(event)
        }

        // Handle active stylus stroke with absolute priority (hardware palm rejection!)
        if (activeIsStylus) {
            val idx = event.findPointerIndex(activePointerId)
            if (idx == -1) {
                if (action == MotionEvent.ACTION_UP || action == MotionEvent.ACTION_CANCEL) {
                    finishStylusStroke()
                }
                return true
            }
            when (action) {
                MotionEvent.ACTION_MOVE -> handleStylusMove(event, idx)
                MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> finishStylusStroke()
                MotionEvent.ACTION_POINTER_UP -> if (event.getPointerId(pointerIndex) == activePointerId) finishStylusStroke()
            }
            return true
        }

        // Start a stylus stroke (never blocked by palm/finger touches!)
        if (isStylusEvent && isDrawTool() && (action == MotionEvent.ACTION_DOWN || action == MotionEvent.ACTION_POINTER_DOWN)) {
            val wx = screenToWorldX(event.getX(pointerIndex))
            val wy = screenToWorldY(event.getY(pointerIndex))
            val page = findPageAt(wx, wy)
            if (page != null) {
                parent?.requestDisallowInterceptTouchEvent(true)
                touchPanActive = false
                activePointerId = event.getPointerId(pointerIndex)
                activeIsStylus = true
                tempEraser = isStylusErase(event)
                predictedPoints.clear()
                hoverVisible = false

                if (tool == "eraser" || tempEraser) {
                    isErasing = true
                    erasedBatch.clear()
                    eraseAtWorld(wx, wy)
                } else {
                    val lx = (wx - page.x).coerceIn(0f, page.w)
                    val ly = (wy - page.y).coerceIn(0f, page.h)
                    val isHl = tool == "highlighter"
                    val rawP = event.getPressure(pointerIndex).coerceIn(0.02f, 1.0f)
                    val tilt = Math.toDegrees(event.getAxisValue(MotionEvent.AXIS_TILT, pointerIndex).toDouble()).toFloat().coerceIn(0f, 90f)
                    lastRawX = lx
                    lastRawY = ly
                    lastPressure = rawP
                    lastTilt = tilt
                    activeStroke = VectorStroke(
                        id = "${System.currentTimeMillis()}-${UUID.randomUUID().toString().take(5)}",
                        pageNum = page.pageNum,
                        tool = tool,
                        color = if (isHl) drawPrefs.highlighterColor else drawPrefs.penColor,
                        width = if (isHl) drawPrefs.highlighterWidth else drawPrefs.penWidth,
                        opacity = if (isHl) 0.44f else 1.0f,
                        penStyle = if (isHl) "highlighter" else drawPrefs.penStyle,
                        hasPressure = true,
                        points = arrayListOf(StrokePoint(lx, ly, rawP, tilt))
                    )
                }
                invalidate()
                return true
            }
        }

        // Ignore palm/finger touches right after stylus lift or while stylus is drawing
        if (!isStylusEvent && isStylusRecent() && isDrawTool()) {
            return true
        }

        // If penOnlyMode is OFF, allow finger drawing too
        if (!isStylusEvent && !drawPrefs.penOnlyMode && isDrawTool() && event.pointerCount == 1) {
            if (action == MotionEvent.ACTION_DOWN) {
                val wx = screenToWorldX(event.x)
                val wy = screenToWorldY(event.y)
                val page = findPageAt(wx, wy)
                if (page != null) {
                    activePointerId = event.getPointerId(0)
                    activeIsStylus = true
                    tempEraser = false
                    predictedPoints.clear()
                    if (tool == "eraser") {
                        isErasing = true
                        erasedBatch.clear()
                        eraseAtWorld(wx, wy)
                    } else {
                        val lx = (wx - page.x).coerceIn(0f, page.w)
                        val ly = (wy - page.y).coerceIn(0f, page.h)
                        val isHl = tool == "highlighter"
                        lastRawX = lx; lastRawY = ly
                        lastPressure = 0.65f; lastTilt = 0f
                        activeStroke = VectorStroke(
                            id = "${System.currentTimeMillis()}-${UUID.randomUUID().toString().take(5)}",
                            pageNum = page.pageNum,
                            tool = tool,
                            color = if (isHl) drawPrefs.highlighterColor else drawPrefs.penColor,
                            width = if (isHl) drawPrefs.highlighterWidth else drawPrefs.penWidth,
                            opacity = if (isHl) 0.44f else 1.0f,
                            penStyle = if (isHl) "highlighter" else "ballpoint",
                            hasPressure = false,
                            points = arrayListOf(StrokePoint(lx, ly, 0.65f, 0f))
                        )
                    }
                    invalidate()
                    return true
                }
            }
        }

        // Touch gestures: 2-finger pinch zoom + 1-finger smooth scroll
        scaleDetector.onTouchEvent(event)
        when (action) {
            MotionEvent.ACTION_DOWN -> {
                touchLastX = event.x
                touchLastY = event.y
                touchPanActive = true
            }
            MotionEvent.ACTION_MOVE -> {
                if (touchPanActive && !scaleDetector.isInProgress && event.pointerCount == 1) {
                    val dx = event.x - touchLastX
                    val dy = event.y - touchLastY
                    camX -= dx / zoom
                    camY -= dy / zoom
                    touchLastX = event.x
                    touchLastY = event.y
                    clampCamera()
                    updateCurrentPage()
                    invalidate()
                } else if (event.pointerCount >= 2) {
                    touchPanActive = false
                }
            }
            MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                touchPanActive = false
            }
        }
        return true
    }

    private fun handleStylusMove(event: MotionEvent, idx: Int) {
        val hSize = event.historySize
        if (isErasing) {
            for (h in 0 until hSize) {
                eraseAtWorld(screenToWorldX(event.getHistoricalX(idx, h)), screenToWorldY(event.getHistoricalY(idx, h)))
            }
            eraseAtWorld(screenToWorldX(event.getX(idx)), screenToWorldY(event.getY(idx)))
            invalidate()
            return
        }

        val stroke = activeStroke ?: return
        val page = pages.getOrNull(stroke.pageNum - 1) ?: return
        // Non-destructive capture: store exact raw MotionEvent coordinates without smoothing
        val minStep = max(0.25f, 0.4f / zoom)

        fun processSample(sx: Float, sy: Float, rawP: Float, rawTiltRad: Float) {
            val rawX = (screenToWorldX(sx) - page.x).coerceIn(0f, page.w)
            val rawY = (screenToWorldY(sy) - page.y).coerceIn(0f, page.h)
            val p = if (stroke.hasPressure) rawP.coerceIn(0.02f, 1.0f) else 0.65f
            val tilt = Math.toDegrees(rawTiltRad.toDouble()).toFloat().coerceIn(0f, 90f)

            lastRawX = rawX
            lastRawY = rawY
            lastPressure = p
            lastTilt = tilt

            val prev = stroke.points.last()
            if (hypot(rawX - prev.x, rawY - prev.y) >= minStep) {
                stroke.points.add(StrokePoint(rawX, rawY, p, tilt))
            }
        }

        // Process ALL high-frequency historical samples (Xiaomi Pad 7 240Hz+ digitizer!)
        for (h in 0 until hSize) {
            processSample(
                event.getHistoricalX(idx, h),
                event.getHistoricalY(idx, h),
                event.getHistoricalPressure(idx, h),
                event.getHistoricalAxisValue(MotionEvent.AXIS_TILT, idx, h)
            )
        }
        processSample(
            event.getX(idx),
            event.getY(idx),
            event.getPressure(idx),
            event.getAxisValue(MotionEvent.AXIS_TILT, idx)
        )

        // Zero-latency predicted ink tip (never committed to final stroke)
        predictedPoints.clear()
        val predicted = predictor.predict()
        if (predicted != null) {
            val pIdx = predicted.findPointerIndex(activePointerId)
            if (pIdx != -1) {
                val px = (screenToWorldX(predicted.getX(pIdx)) - page.x).coerceIn(0f, page.w)
                val py = (screenToWorldY(predicted.getY(pIdx)) - page.y).coerceIn(0f, page.h)
                val pp = predicted.getPressure(pIdx).let { if (it > 0f) it.coerceIn(0.02f, 1f) else lastPressure }
                predictedPoints.add(StrokePoint(px, py, pp, lastTilt))
            }
            predicted.recycle()
        }
        invalidate()
    }

    private fun finishStylusStroke() {
        activePointerId = MotionEvent.INVALID_POINTER_ID
        activeIsStylus = false
        tempEraser = false
        predictedPoints.clear()
        lastStylusTime = SystemClock.uptimeMillis()

        if (isErasing) {
            isErasing = false
            if (erasedBatch.isNotEmpty()) {
                undoStack.add(UndoAction.Remove(ArrayList(erasedBatch)))
                redoStack.clear()
                erasedBatch.clear()
                persistAndNotify()
            }
            invalidate()
            return
        }

        val stroke = activeStroke ?: return
        activeStroke = null
        val last = stroke.points.lastOrNull()
        if (last != null && hypot(lastRawX - last.x, lastRawY - last.y) > 0.25f / max(0.5f, zoom)) {
            stroke.points.add(StrokePoint(lastRawX, lastRawY, lastPressure, lastTilt))
        }
        addStrokeObj(stroke)
        undoStack.add(UndoAction.Add(stroke))
        redoStack.clear()
        persistAndNotify()
    }

    private fun eraseAtWorld(wx: Float, wy: Float) {
        val page = findPageAt(wx, wy) ?: return
        val list = strokesByPage[page.pageNum] ?: return
        val lx = wx - page.x
        val ly = wy - page.y
        val radius = 12f / zoom.coerceIn(0.5f, 2.2f)
        val iter = list.listIterator(list.size)
        while (iter.hasPrevious()) {
            val s = iter.previous()
            val thresh = radius + s.width * 0.55f
            val threshSq = thresh * thresh
            var hit = false
            if (s.points.size == 1) {
                val dx = lx - s.points[0].x
                val dy = ly - s.points[0].y
                hit = dx * dx + dy * dy <= threshSq
            } else {
                for (i in 0 until s.points.size - 1) {
                    val a = s.points[i]
                    val b = s.points[i + 1]
                    if (distToSegSq(lx, ly, a.x, a.y, b.x, b.y) <= threshSq) {
                        hit = true
                        break
                    }
                }
            }
            if (hit) {
                iter.remove()
                erasedBatch.add(s)
            }
        }
    }

    private fun distToSegSq(px: Float, py: Float, ax: Float, ay: Float, bx: Float, by: Float): Float {
        val abx = bx - ax
        val aby = by - ay
        val denom = abx * abx + aby * aby
        val t = if (denom > 1e-6f) (((px - ax) * abx + (py - ay) * aby) / denom).coerceIn(0f, 1f) else 0f
        val dx = px - (ax + abx * t)
        val dy = py - (ay + aby * t)
        return dx * dx + dy * dy
    }

    private fun updateCurrentPage() {
        var best = currentPage
        var bestDist = Float.MAX_VALUE
        for (p in pages) {
            val d = abs((p.y + p.h / 2f) - camY)
            if (d < bestDist) {
                bestDist = d
                best = p.pageNum
            }
        }
        if (best != currentPage) {
            currentPage = best
            listener?.onPageChanged(currentPage, numPages)
            emitUndoRedo()
        }
    }

    private fun requestPageBitmap(slot: PageSlot, targetScale: Float): Bitmap? {
        val bucket = when {
            targetScale <= 1.25f -> 1.25f
            targetScale <= 2.0f -> 2.0f
            targetScale <= 3.0f -> 3.0f
            else -> 4.0f
        }
        val key = "${docToken}_${slot.pageNum}_$bucket"
        bitmapCache.get(key)?.let { return it }

        // Fallback to any already-cached resolution for instant scrolling
        for (alt in floatArrayOf(2.0f, 1.25f, 3.0f, 4.0f)) {
            if (alt == bucket) continue
            bitmapCache.get("${docToken}_${slot.pageNum}_$alt")?.let {
                scheduleRender(slot, bucket, key)
                return it
            }
        }
        scheduleRender(slot, bucket, key)
        return null
    }

    private fun scheduleRender(slot: PageSlot, scale: Float, key: String) {
        synchronized(inflight) {
            if (!inflight.add(key)) return
        }
        val myToken = docToken
        renderExecutor.execute {
            try {
                val r = renderer ?: return@execute
                if (docToken != myToken) return@execute
                val maxDim = 2800f
                val effScale = min(scale, min(maxDim / slot.w, maxDim / slot.h))
                val bw = max(1, (slot.w * effScale).toInt())
                val bh = max(1, (slot.h * effScale).toInt())
                val bmp = Bitmap.createBitmap(bw, bh, Bitmap.Config.ARGB_8888)
                bmp.eraseColor(Color.WHITE)
                val page = r.openPage(slot.pageNum - 1)
                page.render(bmp, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
                page.close()
                if (docToken == myToken) {
                    bitmapCache.put(key, bmp)
                    mainHandler.post { invalidate() }
                } else {
                    bmp.recycle()
                }
            } catch (_: Exception) {
            } finally {
                synchronized(inflight) { inflight.remove(key) }
            }
        }
    }

    override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
        super.onSizeChanged(w, h, oldw, oldh)
        if (oldw == 0 && w > 0 && pages.isNotEmpty()) {
            fitWidth(true)
        } else {
            val clampedZ = zoom.coerceIn(getMinZoom(), getMaxZoom())
            if (clampedZ != zoom) {
                zoom = clampedZ
                listener?.onZoomChanged(zoom)
            } else if (oldw != w) {
                listener?.onZoomChanged(zoom)
            }
            clampCamera()
        }
    }

    override fun onDraw(canvas: Canvas) {
        canvas.drawRect(0f, 0f, width.toFloat(), height.toFloat(), bgPaint)
        if (pages.isEmpty()) return

        bitmapPaint.colorFilter = when (shaderMode) {
            1 -> nightFilter
            2 -> sepiaFilter
            3 -> contrastFilter
            else -> null
        }

        val halfW = (width / 2f) / zoom
        val halfH = (height / 2f) / zoom
        val vy0 = camY - halfH
        val vy1 = camY + halfH
        val vx0 = camX - halfW
        val vx1 = camX + halfW

        val targetScale = zoom * (resources.displayMetrics.density.coerceIn(1f, 2.5f))

        for (p in pages) {
            if (p.y + p.h < vy0 || p.y > vy1 || p.x + p.w < vx0 || p.x > vx1) continue
            val l = worldToScreenX(p.x)
            val t = worldToScreenY(p.y)
            val r = worldToScreenX(p.x + p.w)
            val b = worldToScreenY(p.y + p.h)

            // Subtle drop shadow
            tmpRect.set(l + 4f, t + 6f, r + 4f, b + 6f)
            canvas.drawRoundRect(tmpRect, 4f, 4f, shadowPaint)

            tmpRect.set(l, t, r, b)
            val bmp = requestPageBitmap(p, targetScale)
            if (bmp != null) {
                canvas.drawBitmap(bmp, null, tmpRect, bitmapPaint)
            } else {
                canvas.drawRect(tmpRect, pageBgPaint)
            }

            // Draw committed strokes on this page
            val list = strokesByPage[p.pageNum]
            if (list != null) {
                for (s in list) {
                    if (s.tool == "highlighter") drawStroke(canvas, s, p, null)
                }
                for (s in list) {
                    if (s.tool != "highlighter") drawStroke(canvas, s, p, null)
                }
            }

            // Draw live stylus stroke + zero-latency predicted tip
            val live = activeStroke
            if (live != null && live.pageNum == p.pageNum) {
                drawStroke(canvas, live, p, predictedPoints)
            }
        }

        // Stylus hover ring preview
        if (hoverVisible && isDrawTool()) {
            val diamWorld = if (hoverErase) 24f / zoom.coerceIn(0.5f, 2.2f)
            else if (tool == "highlighter") drawPrefs.highlighterWidth else drawPrefs.penWidth
            val radiusPx = (diamWorld * zoom * 0.5f).coerceIn(3f, 48f)
            hoverPaint.color = if (hoverErase) Color.WHITE else parseHexColor(if (tool == "highlighter") drawPrefs.highlighterColor else drawPrefs.penColor)
            hoverPaint.alpha = 210
            canvas.drawCircle(hoverX, hoverY, radiusPx, hoverPaint)
        }
    }

    private fun radiusFor(s: VectorStroke, pt: StrokePoint): Float {
        val baseR = max(0.3f, s.width * 0.5f)
        if (s.tool == "highlighter") {
            val tiltFactor = 1f + (pt.t.coerceIn(0f, 90f) / 90f) * 0.35f
            return baseR * tiltFactor
        }
        val p = pt.p.coerceIn(0.02f, 1.0f)
        return when {
            s.hasPressure && s.penStyle == "fountain" -> baseR * (0.55f + p.pow(0.78f) * 0.90f)
            s.penStyle == "ballpoint" -> baseR * (0.68f + p * 0.42f)
            else -> baseR * (0.78f + p * 0.30f)
        }
    }

    private fun drawStroke(canvas: Canvas, s: VectorStroke, page: PageSlot, extra: List<StrokePoint>?) {
        val basePts = s.points
        if (basePts.isEmpty()) return
        val total = basePts.size + (extra?.size ?: 0)
        fun ptAt(i: Int): StrokePoint = if (i < basePts.size) basePts[i] else extra!![i - basePts.size]

        val col = s.colorInt
        if (s.tool == "highlighter") {
            hlPath.reset()
            val p0 = ptAt(0)
            hlPath.moveTo(worldToScreenX(page.x + p0.x), worldToScreenY(page.y + p0.y))
            for (i in 1 until total) {
                val pi = ptAt(i)
                hlPath.lineTo(worldToScreenX(page.x + pi.x), worldToScreenY(page.y + pi.y))
            }
            strokePaint.color = col
            strokePaint.alpha = (s.opacity.coerceIn(0.1f, 0.9f) * 255).toInt()
            strokePaint.strokeWidth = s.width * zoom * (1f + (p0.t.coerceIn(0f, 90f) / 90f) * 0.3f)
            canvas.drawPath(hlPath, strokePaint)
            return
        }

        // 100% solid opaque pen ink
        if (total == 1) {
            val p0 = ptAt(0)
            dotPaint.color = col
            dotPaint.alpha = 255
            canvas.drawCircle(
                worldToScreenX(page.x + p0.x),
                worldToScreenY(page.y + p0.y),
                radiusFor(s, p0) * zoom,
                dotPaint
            )
            return
        }

        strokePaint.color = col
        strokePaint.alpha = 255
        for (i in 0 until total - 1) {
            val a = ptAt(i)
            val b = ptAt(i + 1)
            val rAvg = (radiusFor(s, a) + radiusFor(s, b))
            strokePaint.strokeWidth = max(1.0f, rAvg * zoom)
            canvas.drawLine(
                worldToScreenX(page.x + a.x),
                worldToScreenY(page.y + a.y),
                worldToScreenX(page.x + b.x),
                worldToScreenY(page.y + b.y),
                strokePaint
            )
        }
    }

    override fun onDetachedFromWindow() {
        super.onDetachedFromWindow()
        stopSmoothScroll()
        renderExecutor.execute {
            try { renderer?.close(); pfd?.close() } catch (_: Exception) {}
        }
        renderExecutor.shutdown()
    }
}
