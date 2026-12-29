package com.pdfviewer.app

import android.annotation.SuppressLint
import android.app.AlertDialog
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Bundle
import android.provider.OpenableColumns
import android.text.Editable
import android.text.TextUtils
import android.text.TextWatcher
import android.util.TypedValue
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.widget.Button
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.HorizontalScrollView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.SeekBar
import android.widget.TextView
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import org.json.JSONObject
import kotlin.math.roundToInt

class MainActivity : AppCompatActivity() {

    companion object {
        private const val PREFS_NAME = "pdf_viewer_prefs"
        private const val KEY_SERVER_URL = "server_url"
        private const val DEFAULT_LAN_URL = "http://192.168.0.16:3737"
        private const val DEFAULT_VPN_URL = "http://100.86.95.26:3737"
        private const val KEY_DRAW_DOCK_NX = "draw_dock_nx"
        private const val KEY_DRAW_DOCK_NY = "draw_dock_ny"
        private const val KEY_SCROLL_DOCK_NX = "scroll_dock_nx"
        private const val KEY_SCROLL_DOCK_NY = "scroll_dock_ny"
    }

    private lateinit var syncClient: SyncClient
    private lateinit var pdfView: PdfStylusView
    private lateinit var sidebar: LinearLayout
    private lateinit var catalogList: LinearLayout
    private lateinit var catalogStats: TextView
    private lateinit var searchInput: EditText
    private lateinit var docTitleView: TextView
    private lateinit var pageLabel: TextView
    private lateinit var zoomLabel: TextView
    private lateinit var syncDot: View
    private lateinit var pdfFrame: FrameLayout
    private lateinit var drawDock: LinearLayout
    private lateinit var scrollDock: LinearLayout
    private lateinit var emptyOverlay: LinearLayout
    private var drawDockNormX = 0f
    private var drawDockNormY = 0.5f
    private var scrollDockNormX = 1f
    private var scrollDockNormY = 0.5f
    private lateinit var btnPenStyle: Button
    private lateinit var btnPenOnly: Button
    private lateinit var btnUndo: Button
    private lateinit var btnRedo: Button
    private lateinit var btnClear: Button
    private lateinit var btnZoomOut: Button
    private lateinit var btnZoomIn: Button
    private lateinit var widthLabel: TextView
    private lateinit var widthSeek: SeekBar
    private val toolButtons = HashMap<String, Button>()
    private val swatchViews = ArrayList<Pair<String, View>>()

    private var catalog: CatalogResponse? = null
    private var searchQuery = ""
    private var activeFile: PdfDoc? = null
    private var sidebarOpen = true
    private var isApplyingRemote = false
    private var serverState: JSONObject = JSONObject()

    private val paletteColors = listOf(
        "#000000", "#ef4444", "#38bdf8", "#22c55e", "#fde047", "#a855f7", "#f8fafc"
    )

    private val pickPdfLauncher = registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) importPdfFromUri(uri)
    }

    private fun dp(v: Int): Int =
        TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v.toFloat(), resources.displayMetrics).toInt()

    private fun roundedBg(fill: Int, stroke: Int = 0, radiusDp: Int = 7): GradientDrawable =
        GradientDrawable().apply {
            setColor(fill)
            cornerRadius = dp(radiusDp).toFloat()
            if (stroke != 0) setStroke(dp(1), stroke)
        }

    private fun makeBtn(label: String, textSizeSp: Float = 12f, padH: Int = 10): Button =
        Button(this).apply {
            text = label
            isAllCaps = false
            setTextColor(Color.parseColor("#E7ECF5"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, textSizeSp)
            background = roundedBg(Color.parseColor("#171D28"), Color.parseColor("#252E3F"))
            minimumWidth = 0
            minWidth = 0
            minimumHeight = 0
            minHeight = 0
            setPadding(dp(padH), dp(5), dp(padH), dp(5))
        }

    private fun setBtnActive(btn: Button?, active: Boolean, colorHex: String = "#38BDF8") {
        btn ?: return
        val accent = Color.parseColor(colorHex)
        val fill = Color.argb(46, Color.red(accent), Color.green(accent), Color.blue(accent))
        btn.background = if (active) {
            roundedBg(fill, accent)
        } else {
            roundedBg(Color.parseColor("#171D28"), Color.parseColor("#252E3F"))
        }
        btn.setTextColor(if (active) Color.parseColor("#BAE6FD") else Color.parseColor("#E7ECF5"))
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val savedUrl = prefs.getString(KEY_SERVER_URL, DEFAULT_LAN_URL) ?: DEFAULT_LAN_URL
        drawDockNormX = prefs.getFloat(KEY_DRAW_DOCK_NX, 0f).coerceIn(0f, 1f)
        drawDockNormY = prefs.getFloat(KEY_DRAW_DOCK_NY, 0.5f).coerceIn(0f, 1f)
        scrollDockNormX = prefs.getFloat(KEY_SCROLL_DOCK_NX, 1f).coerceIn(0f, 1f)
        scrollDockNormY = prefs.getFloat(KEY_SCROLL_DOCK_NY, 0.5f).coerceIn(0f, 1f)
        syncClient = SyncClient(cacheDir, savedUrl)

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setBackgroundColor(Color.parseColor("#0C0F14"))
        }

        // Sidebar
        sidebar = buildSidebar()
        root.addView(sidebar, LinearLayout.LayoutParams(dp(290), ViewGroup.LayoutParams.MATCH_PARENT))

        // Main Workspace
        val workspace = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.MATCH_PARENT, 1f)
        }
        workspace.addView(buildToolbar(), LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(48)))

        pdfFrame = FrameLayout(this).apply {
            layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f)
        }
        pdfView = PdfStylusView(this).apply {
            listener = object : PdfStylusView.Listener {
                override fun onPageChanged(page: Int, numPages: Int) {
                    pageLabel.text = "$page / $numPages"
                    val url = docUrl
                    if (!isApplyingRemote && url != null && !url.startsWith("local://")) {
                        pushPatch(JSONObject().put("pages", JSONObject().put(url, page)))
                    }
                }

                override fun onZoomChanged(zoom: Float) {
                    zoomLabel.text = "${(zoom * 100f).roundToInt()}%"
                    val canZoomOut = zoom > pdfView.getMinZoom() + 0.001f
                    btnZoomOut.isEnabled = canZoomOut
                    btnZoomOut.alpha = if (canZoomOut) 1f else 0.35f
                    val canZoomIn = zoom < pdfView.getMaxZoom() - 0.001f
                    btnZoomIn.isEnabled = canZoomIn
                    btnZoomIn.alpha = if (canZoomIn) 1f else 0.35f
                }

                override fun onStrokesChanged(docUrl: String, strokes: List<VectorStroke>) {
                    if (!isApplyingRemote && !docUrl.startsWith("local://")) {
                        syncClient.putDrawings(docUrl, strokes)
                    }
                }

                override fun onUndoRedoChanged(canUndo: Boolean, canRedo: Boolean, pageStrokes: Int) {
                    btnUndo.isEnabled = canUndo
                    btnUndo.alpha = if (canUndo) 1f else 0.35f
                    btnRedo.isEnabled = canRedo
                    btnRedo.alpha = if (canRedo) 1f else 0.35f
                    btnClear.isEnabled = pageStrokes > 0
                    btnClear.alpha = if (pageStrokes > 0) 1f else 0.35f
                }
            }
        }
        pdfFrame.addView(pdfView, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))

        emptyOverlay = buildEmptyOverlay()
        pdfFrame.addView(emptyOverlay, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))

        drawDock = buildDrawDock()
        val dockLp = FrameLayout.LayoutParams(dp(58), ViewGroup.LayoutParams.WRAP_CONTENT).apply {
            gravity = Gravity.TOP or Gravity.START
            leftMargin = dp(8)
            topMargin = dp(8)
        }
        pdfFrame.addView(drawDock, dockLp)

        scrollDock = buildScrollDock()
        val scrollLp = FrameLayout.LayoutParams(dp(50), ViewGroup.LayoutParams.WRAP_CONTENT).apply {
            gravity = Gravity.TOP or Gravity.START
            leftMargin = dp(8)
            topMargin = dp(8)
        }
        pdfFrame.addView(scrollDock, scrollLp)

        pdfFrame.addOnLayoutChangeListener { _, left, top, right, bottom, oldLeft, oldTop, oldRight, oldBottom ->
            val wChanged = (right - left) != (oldRight - oldLeft)
            val hChanged = (bottom - top) != (oldBottom - oldTop)
            if (wChanged || hChanged) {
                pdfFrame.post {
                    applyDockPosition(drawDock, drawDockNormX, drawDockNormY)
                    applyDockPosition(scrollDock, scrollDockNormX, scrollDockNormY)
                }
            }
        }
        pdfFrame.post {
            applyDockPosition(drawDock, drawDockNormX, drawDockNormY)
            applyDockPosition(scrollDock, scrollDockNormX, scrollDockNormY)
        }

        workspace.addView(pdfFrame)
        root.addView(workspace)
        setContentView(root)

        applyTool("pen", sync = false)
        syncDrawDockUi()
        enterFullscreen()

        val incomingUri = extractIncomingPdfUri(intent)
        bootstrapFromServer(openAfter = incomingUri)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        extractIncomingPdfUri(intent)?.let { importPdfFromUri(it) }
    }

    private fun extractIncomingPdfUri(intent: Intent?): Uri? {
        if (intent?.action == Intent.ACTION_VIEW) {
            return intent.data
        }
        return null
    }

    private fun resolveDisplayName(uri: Uri): String {
        var name: String? = null
        try {
            contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { c ->
                if (c.moveToFirst()) name = c.getString(0)
            }
        } catch (_: Exception) {
        }
        val clean = (name ?: uri.lastPathSegment ?: "documento.pdf").substringAfterLast('/')
        return if (clean.lowercase().endsWith(".pdf")) clean else "$clean.pdf"
    }

    private fun launchPdfPicker() {
        pickPdfLauncher.launch(arrayOf("application/pdf"))
    }

    private fun importPdfFromUri(uri: Uri) {
        val fileName = resolveDisplayName(uri)
        val bytes = try {
            contentResolver.openInputStream(uri)?.use { it.readBytes() }
        } catch (e: Exception) {
            Toast.makeText(this, "Erro ao ler PDF: ${e.message}", Toast.LENGTH_SHORT).show()
            return
        }
        if (bytes == null || bytes.size < 5) {
            Toast.makeText(this, "Arquivo PDF inválido ou vazio.", Toast.LENGTH_SHORT).show()
            return
        }

        catalogStats.text = "Enviando $fileName..."
        syncClient.uploadPdf(fileName, bytes) { res ->
            res.onSuccess { doc ->
                refreshCatalog()
                openPdf(doc, sync = true)
                Toast.makeText(this, "Adicionado: ${doc.title}", Toast.LENGTH_SHORT).show()
            }.onFailure { err ->
                // Fallback offline: open locally from app cache
                val cached = syncClient.saveTempPdfToCache(fileName, bytes)
                val localDoc = PdfDoc(
                    id = "local://$fileName",
                    name = fileName,
                    title = fileName.removeSuffix(".pdf"),
                    folder = "Local",
                    sizeBytes = bytes.size.toLong(),
                    modifiedAt = System.currentTimeMillis(),
                    url = "local://$fileName"
                )
                activeFile = localDoc
                docTitleView.text = localDoc.title
                emptyOverlay.visibility = View.GONE
                pdfView.loadPdfFile(cached, localDoc.url, 1)
                Toast.makeText(this, "Offline — aberto localmente (${err.message})", Toast.LENGTH_SHORT).show()
            }
        }
    }

    private fun enterFullscreen() {
        WindowCompat.setDecorFitsSystemWindows(window, false)
        val controller = WindowInsetsControllerCompat(window, window.decorView)
        controller.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        controller.hide(WindowInsetsCompat.Type.statusBars() or WindowInsetsCompat.Type.navigationBars())
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) enterFullscreen()
    }

    private fun buildEmptyOverlay(): LinearLayout =
        LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setBackgroundColor(Color.parseColor("#0C0F14"))
            setPadding(dp(24), dp(24), dp(24), dp(24))
            addView(TextView(this@MainActivity).apply {
                text = "Nenhum PDF aberto"
                setTextColor(Color.parseColor("#E7ECF5"))
                setTextSize(TypedValue.COMPLEX_UNIT_SP, 20f)
                typeface = Typeface.DEFAULT_BOLD
                gravity = Gravity.CENTER
            })
            addView(TextView(this@MainActivity).apply {
                text = "Adicione um PDF do tablet para ler, anotar e sincronizar com o computador."
                setTextColor(Color.parseColor("#8B98AE"))
                setTextSize(TypedValue.COMPLEX_UNIT_SP, 13.5f)
                gravity = Gravity.CENTER
                setPadding(0, dp(8), 0, dp(18))
            })
            addView(makeBtn("+ Adicionar PDF", 13.5f, 16).apply {
                background = roundedBg(Color.argb(46, 56, 189, 248), Color.parseColor("#38BDF8"), 10)
                setTextColor(Color.parseColor("#BAE6FD"))
                setOnClickListener { launchPdfPicker() }
            })
        }

    private fun buildSidebar(): LinearLayout {
        val col = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.parseColor("#131821"))
            setPadding(dp(8), dp(8), dp(8), dp(8))
        }
        val hdr = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(4), dp(2), dp(4), dp(6))
        }
        val titleCol = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
        }
        titleCol.addView(TextView(this).apply {
            text = "PDF Dispatcher"
            setTextColor(Color.parseColor("#E7ECF5"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f)
            typeface = Typeface.DEFAULT_BOLD
        })
        catalogStats = TextView(this).apply {
            text = "Conectando..."
            setTextColor(Color.parseColor("#8B98AE"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 11f)
        }
        titleCol.addView(catalogStats)
        hdr.addView(titleCol)
        hdr.addView(makeBtn("+", 15f, 10).apply {
            setOnClickListener { launchPdfPicker() }
        }, LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
            marginEnd = dp(5)
        })
        hdr.addView(makeBtn("✕", 12f, 8).apply {
            setOnClickListener { setSidebarOpen(false, sync = true) }
        })
        col.addView(hdr)

        searchInput = EditText(this).apply {
            hint = "Filtrar PDFs ou pastas..."
            setHintTextColor(Color.parseColor("#8B98AE"))
            setTextColor(Color.parseColor("#E7ECF5"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 12.5f)
            background = roundedBg(Color.parseColor("#0C0F14"), Color.parseColor("#252E3F"))
            setPadding(dp(10), dp(7), dp(10), dp(7))
            isSingleLine = true
            addTextChangedListener(object : TextWatcher {
                override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) {}
                override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) {
                    searchQuery = s?.toString() ?: ""
                    renderCatalog()
                    if (!isApplyingRemote) {
                        pushPatch(JSONObject().put("search", JSONObject().put("catalogQuery", searchQuery)))
                    }
                }
                override fun afterTextChanged(s: Editable?) {}
            })
        }
        col.addView(searchInput, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
            bottomMargin = dp(8)
        })

        val scroll = ScrollView(this).apply {
            layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f)
        }
        catalogList = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        scroll.addView(catalogList)
        col.addView(scroll)
        return col
    }

    private fun buildToolbar(): View {
        val hsv = HorizontalScrollView(this).apply {
            isHorizontalScrollBarEnabled = false
            setBackgroundColor(Color.parseColor("#131821"))
        }
        val row = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(8), dp(4), dp(8), dp(4))
        }
        fun gap(px: Int = 5) = View(this).apply {
            layoutParams = LinearLayout.LayoutParams(dp(px), 1)
        }

        row.addView(makeBtn("☰", 14f, 9).apply {
            setOnClickListener { setSidebarOpen(!sidebarOpen, sync = true) }
        })
        row.addView(gap(8))

        row.addView(makeBtn("+ PDF", 11.5f, 9).apply {
            setOnClickListener { launchPdfPicker() }
        })
        row.addView(gap(8))

        docTitleView = TextView(this).apply {
            text = "PDF Dispatcher"
            setTextColor(Color.parseColor("#E7ECF5"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 12.5f)
            typeface = Typeface.DEFAULT_BOLD
            maxLines = 1
            ellipsize = TextUtils.TruncateAt.END
            maxWidth = dp(220)
        }
        row.addView(docTitleView)
        row.addView(gap(8))

        row.addView(makeBtn("‹", 15f, 8).apply { setOnClickListener { pdfView.scrollToPage(pdfView.currentPage - 1) } })
        row.addView(gap(4))
        pageLabel = TextView(this).apply {
            text = "1 / 0"
            setTextColor(Color.parseColor("#8B98AE"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
            typeface = Typeface.MONOSPACE
        }
        row.addView(pageLabel)
        row.addView(gap(4))
        row.addView(makeBtn("›", 15f, 8).apply { setOnClickListener { pdfView.scrollToPage(pdfView.currentPage + 1) } })
        row.addView(gap(10))

        btnZoomOut = makeBtn("−", 14f, 8).apply { setOnClickListener { pdfView.zoomBy(0.8f) } }
        row.addView(btnZoomOut)
        row.addView(gap(4))
        zoomLabel = TextView(this).apply {
            text = "100%"
            setTextColor(Color.parseColor("#E7ECF5"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
            typeface = Typeface.MONOSPACE
            setOnClickListener { pdfView.fitWidth(true) }
        }
        row.addView(zoomLabel)
        row.addView(gap(4))
        btnZoomIn = makeBtn("+", 14f, 8).apply { setOnClickListener { pdfView.zoomBy(1.25f) } }
        row.addView(btnZoomIn)
        row.addView(gap(4))
        row.addView(makeBtn("Larg.", 11.5f, 8).apply { setOnClickListener { pdfView.fitWidth(true) } })
        row.addView(gap(10))

        val tools = listOf(
            "pan" to "Mover",
            "pen" to "Caneta",
            "highlighter" to "Marca",
            "eraser" to "Borr."
        )
        for ((k, lbl) in tools) {
            val b = makeBtn(lbl, 11.5f, 9).apply {
                setOnClickListener {
                    applyTool(if (pdfView.tool == k) "pan" else k, sync = true)
                }
            }
            toolButtons[k] = b
            row.addView(b)
            row.addView(gap(4))
        }
        row.addView(gap(8))

        syncDot = View(this).apply {
            background = roundedBg(Color.parseColor("#8B98AE"), 0, 10)
            layoutParams = LinearLayout.LayoutParams(dp(10), dp(10))
        }
        row.addView(syncDot)
        row.addView(gap(6))

        row.addView(makeBtn("Servidor", 11.5f, 8).apply { setOnClickListener { showServerDialog() } })
        hsv.addView(row)
        return hsv
    }

    private fun dockBg(dragging: Boolean): GradientDrawable =
        roundedBg(
            Color.argb(if (dragging) 244 else 232, 19, 24, 33),
            Color.parseColor(if (dragging) "#38BDF8" else "#252E3F"),
            12
        )

    @SuppressLint("ClickableViewAccessibility")
    private fun makeDragHandle(dock: LinearLayout, isDrawDock: Boolean): View {
        val wrap = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(0, dp(3), 0, dp(7))
            contentDescription = "Arrastar painel"
        }
        val pill = View(this).apply {
            background = roundedBg(Color.parseColor("#52607A"), 0, 4)
        }
        wrap.addView(pill, LinearLayout.LayoutParams(dp(22), dp(4)))

        var startRawX = 0f
        var startRawY = 0f
        var startLeft = 0
        var startTop = 0

        wrap.setOnTouchListener { _, ev ->
            val lp = dock.layoutParams as? FrameLayout.LayoutParams ?: return@setOnTouchListener false
            val inset = dp(8)
            val maxX = (pdfFrame.width - dock.width - inset).coerceAtLeast(inset)
            val maxY = (pdfFrame.height - dock.height - inset).coerceAtLeast(inset)
            when (ev.actionMasked) {
                MotionEvent.ACTION_DOWN -> {
                    startRawX = ev.rawX
                    startRawY = ev.rawY
                    startLeft = lp.leftMargin
                    startTop = lp.topMargin
                    dock.parent?.requestDisallowInterceptTouchEvent(true)
                    dock.background = dockBg(true)
                    pill.background = roundedBg(Color.parseColor("#38BDF8"), 0, 4)
                    dock.animate().scaleX(1.03f).scaleY(1.03f).setDuration(80).start()
                    true
                }
                MotionEvent.ACTION_MOVE -> {
                    val newLeft = (startLeft + (ev.rawX - startRawX)).roundToInt().coerceIn(inset, maxX)
                    val newTop = (startTop + (ev.rawY - startRawY)).roundToInt().coerceIn(inset, maxY)
                    if (newLeft != lp.leftMargin || newTop != lp.topMargin) {
                        lp.leftMargin = newLeft
                        lp.topMargin = newTop
                        dock.layoutParams = lp
                    }
                    true
                }
                MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                    dock.background = dockBg(false)
                    pill.background = roundedBg(Color.parseColor("#52607A"), 0, 4)
                    dock.animate().scaleX(1f).scaleY(1f).setDuration(80).start()
                    val rangeX = (maxX - inset).coerceAtLeast(0)
                    val rangeY = (maxY - inset).coerceAtLeast(0)
                    val nx = if (rangeX == 0) (if (isDrawDock) 0f else 1f) else (lp.leftMargin - inset).toFloat() / rangeX
                    val ny = if (rangeY == 0) 0.5f else (lp.topMargin - inset).toFloat() / rangeY
                    val prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).edit()
                    if (isDrawDock) {
                        drawDockNormX = nx.coerceIn(0f, 1f)
                        drawDockNormY = ny.coerceIn(0f, 1f)
                        prefs.putFloat(KEY_DRAW_DOCK_NX, drawDockNormX).putFloat(KEY_DRAW_DOCK_NY, drawDockNormY).apply()
                    } else {
                        scrollDockNormX = nx.coerceIn(0f, 1f)
                        scrollDockNormY = ny.coerceIn(0f, 1f)
                        prefs.putFloat(KEY_SCROLL_DOCK_NX, scrollDockNormX).putFloat(KEY_SCROLL_DOCK_NY, scrollDockNormY).apply()
                    }
                    true
                }
                else -> false
            }
        }
        return wrap
    }

    private fun applyDockPosition(dock: LinearLayout, normX: Float, normY: Float) {
        if (!::pdfFrame.isInitialized || pdfFrame.width <= 0 || pdfFrame.height <= 0) return
        if (dock.width <= 0 || dock.height <= 0) return
        val lp = dock.layoutParams as? FrameLayout.LayoutParams ?: return
        val inset = dp(8)
        val maxX = (pdfFrame.width - dock.width - inset).coerceAtLeast(inset)
        val maxY = (pdfFrame.height - dock.height - inset).coerceAtLeast(inset)
        val rangeX = (maxX - inset).coerceAtLeast(0)
        val rangeY = (maxY - inset).coerceAtLeast(0)
        val targetLeft = if (rangeX == 0) inset else (inset + rangeX * normX.coerceIn(0f, 1f)).roundToInt()
        val targetTop = if (rangeY == 0) inset else (inset + rangeY * normY.coerceIn(0f, 1f)).roundToInt()
        if (lp.leftMargin != targetLeft || lp.topMargin != targetTop) {
            lp.leftMargin = targetLeft
            lp.topMargin = targetTop
            dock.layoutParams = lp
        }
    }

    private fun isTablet(): Boolean = resources.configuration.smallestScreenWidthDp >= 600

    @SuppressLint("ClickableViewAccessibility")
    private fun buildScrollDock(): LinearLayout {
        val tablet = isTablet()
        val dock = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_HORIZONTAL
            background = dockBg(false)
            if (tablet) setPadding(dp(2), dp(3), dp(2), dp(3))
            else setPadding(dp(5), dp(6), dp(5), dp(6))
        }
        dock.addView(
            makeDragHandle(dock, isDrawDock = false),
            LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
        )

        fun makeScrollArrow(symbol: String, dir: Int): Button {
            val btn = makeBtn(symbol, if (tablet) 22f else 16f, 0).apply {
                setPadding(0, 0, 0, 0)
                gravity = Gravity.CENTER
            }
            btn.setOnTouchListener { v, ev ->
                when (ev.actionMasked) {
                    MotionEvent.ACTION_DOWN -> {
                        v.parent?.requestDisallowInterceptTouchEvent(true)
                        setBtnActive(btn, true)
                        pdfView.setContinuousScroll(dir)
                        true
                    }
                    MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                        setBtnActive(btn, false)
                        pdfView.setContinuousScroll(0)
                        true
                    }
                    else -> false
                }
            }
            return btn
        }

        val arrowW = dp(if (tablet) 46 else 40)
        val arrowH = dp(if (tablet) 54 else 48)
        dock.addView(makeScrollArrow("▲", -1), LinearLayout.LayoutParams(arrowW, arrowH))
        dock.addView(makeScrollArrow("▼", 1), LinearLayout.LayoutParams(arrowW, arrowH).apply { topMargin = dp(if (tablet) 4 else 6) })
        return dock
    }

    private fun buildDrawDock(): LinearLayout {
        val tablet = isTablet()
        val dock = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_HORIZONTAL
            background = dockBg(false)
            if (tablet) setPadding(dp(2), dp(3), dp(2), dp(4))
            else setPadding(dp(5), dp(6), dp(5), dp(8))
        }
        dock.addView(
            makeDragHandle(dock, isDrawDock = true),
            LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
        )

        val swatchSize = dp(if (tablet) 30 else 22)
        val swatchGap = dp(if (tablet) 4 else 5)
        for (hex in paletteColors) {
            val v = View(this).apply {
                layoutParams = LinearLayout.LayoutParams(swatchSize, swatchSize).apply { bottomMargin = swatchGap }
                setOnClickListener {
                    if (pdfView.tool == "eraser") applyTool("pen", sync = true)
                    if (pdfView.tool == "highlighter") pdfView.drawPrefs.highlighterColor = hex
                    else pdfView.drawPrefs.penColor = hex
                    syncDrawDockUi()
                    pdfView.invalidate()
                    pushDrawPrefs()
                }
            }
            swatchViews.add(hex to v)
            dock.addView(v)
        }

        widthLabel = TextView(this).apply {
            text = "2.0"
            setTextColor(Color.parseColor("#E7ECF5"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 9.5f)
            typeface = Typeface.MONOSPACE
            gravity = Gravity.CENTER
            setPadding(0, dp(3), 0, 0)
        }
        dock.addView(widthLabel)
        widthSeek = SeekBar(this).apply {
            max = 30
            progress = 2
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(sb: SeekBar?, prog: Int, fromUser: Boolean) {
                    if (!fromUser) return
                    val v = (1.0f + prog * 0.5f)
                    if (pdfView.tool == "highlighter") pdfView.drawPrefs.highlighterWidth = v * 2f
                    else pdfView.drawPrefs.penWidth = v
                    widthLabel.text = String.format("%.1f", v)
                    pushDrawPrefs()
                }
                override fun onStartTrackingTouch(sb: SeekBar?) {}
                override fun onStopTrackingTouch(sb: SeekBar?) {}
            })
        }
        dock.addView(widthSeek, LinearLayout.LayoutParams(dp(48), ViewGroup.LayoutParams.WRAP_CONTENT))

        btnPenStyle = makeBtn("Tint.", 9.5f, 4).apply {
            setOnClickListener {
                pdfView.drawPrefs.penStyle = if (pdfView.drawPrefs.penStyle == "fountain") "ballpoint" else "fountain"
                syncDrawDockUi()
                pushDrawPrefs()
            }
        }
        dock.addView(btnPenStyle, LinearLayout.LayoutParams(dp(46), dp(26)).apply { topMargin = dp(5) })

        btnPenOnly = makeBtn("Palma", 9.5f, 4).apply {
            setOnClickListener {
                pdfView.drawPrefs.penOnlyMode = !pdfView.drawPrefs.penOnlyMode
                syncDrawDockUi()
                pushDrawPrefs()
            }
        }
        dock.addView(btnPenOnly, LinearLayout.LayoutParams(dp(46), dp(26)).apply { topMargin = dp(4) })

        val actionW = dp(if (tablet) 48 else 42)
        val actionH = dp(if (tablet) 34 else 28)
        val actionPad = if (tablet) 0 else 4
        btnUndo = makeBtn("↶", if (tablet) 19f else 14f, actionPad).apply { setOnClickListener { pdfView.undo() } }
        dock.addView(btnUndo, LinearLayout.LayoutParams(actionW, actionH).apply { topMargin = dp(if (tablet) 4 else 6) })
        btnRedo = makeBtn("↷", if (tablet) 19f else 14f, actionPad).apply { setOnClickListener { pdfView.redo() } }
        dock.addView(btnRedo, LinearLayout.LayoutParams(actionW, actionH).apply { topMargin = dp(3) })
        btnClear = makeBtn("🗑", if (tablet) 16f else 12f, actionPad).apply { setOnClickListener { pdfView.clearCurrentPage() } }
        dock.addView(btnClear, LinearLayout.LayoutParams(actionW, actionH).apply { topMargin = dp(3) })
        return dock
    }

    private fun syncDrawDockUi() {
        val prefs = pdfView.drawPrefs
        val isHl = pdfView.tool == "highlighter"
        val isEraser = pdfView.tool == "eraser"
        val curColor = if (isHl) prefs.highlighterColor else prefs.penColor
        val curWidth = if (isHl) prefs.highlighterWidth else prefs.penWidth
        for ((hex, v) in swatchViews) {
            v.visibility = if (isEraser) View.GONE else View.VISIBLE
            val active = hex.equals(curColor, true)
            v.background = GradientDrawable().apply {
                shape = GradientDrawable.OVAL
                setColor(parseHexColor(hex))
                setStroke(dp(if (active) 2 else 1), if (active) Color.parseColor("#38BDF8") else Color.argb(80, 255, 255, 255))
            }
        }
        widthLabel.text = String.format("%.1f", curWidth)
        widthSeek.progress = (((if (isHl) curWidth / 2f else curWidth) - 1f) / 0.5f).roundToInt().coerceIn(0, 30)
        btnPenStyle.text = if (prefs.penStyle == "fountain") "Tint." else "Esf."
        setBtnActive(btnPenStyle, prefs.penStyle == "fountain")
        setBtnActive(btnPenOnly, prefs.penOnlyMode)
    }

    private fun applyTool(tool: String, sync: Boolean) {
        pdfView.tool = tool
        for ((k, b) in toolButtons) setBtnActive(b, k == tool)
        val showDock = tool == "pen" || tool == "highlighter" || tool == "eraser"
        drawDock.visibility = if (showDock) View.VISIBLE else View.GONE
        if (showDock) {
            drawDock.post { applyDockPosition(drawDock, drawDockNormX, drawDockNormY) }
        }
        syncDrawDockUi()
        if (sync && !isApplyingRemote) {
            pushPatch(JSONObject().put("view", JSONObject().put("tool", tool)))
        }
    }

    private fun setSidebarOpen(open: Boolean, sync: Boolean) {
        sidebarOpen = open
        sidebar.visibility = if (open) View.VISIBLE else View.GONE
        if (sync && !isApplyingRemote) {
            pushPatch(JSONObject().put("sidebarOpen", open))
        }
    }

    private fun pushDrawPrefs() {
        if (!isApplyingRemote) {
            pushPatch(JSONObject().put("draw", pdfView.drawPrefs.toJson()))
        }
    }

    private fun pushPatch(patch: JSONObject) {
        if (!isApplyingRemote) {
            syncClient.patchState(patch)
        }
    }

    private fun setSyncConnected(connected: Boolean) {
        syncDot.background = roundedBg(Color.parseColor(if (connected) "#34D399" else "#FB7185"), 0, 10)
    }

    private fun refreshCatalog() {
        syncClient.fetchCatalog { res ->
            res.onSuccess { cat ->
                catalog = cat
                renderCatalog()
            }
        }
    }

    private fun bootstrapFromServer(openAfter: Uri? = null) {
        syncClient.fetchCatalog { catRes ->
            catRes.onSuccess { cat ->
                catalog = cat
                syncClient.fetchState { stRes ->
                    stRes.onSuccess { st ->
                        serverState = st
                        applySyncedState(st, null)
                        if (openAfter != null) {
                            importPdfFromUri(openAfter)
                        } else if (activeFile == null && cat.files.isNotEmpty()) {
                            openPdf(cat.files.first(), sync = false)
                        } else {
                            emptyOverlay.visibility = if (activeFile == null) View.VISIBLE else View.GONE
                        }
                    }.onFailure {
                        if (openAfter != null) {
                            importPdfFromUri(openAfter)
                        } else if (cat.files.isNotEmpty()) {
                            openPdf(cat.files.first(), sync = false)
                        } else {
                            emptyOverlay.visibility = View.VISIBLE
                        }
                    }
                    renderCatalog()
                }
            }.onFailure {
                catalogStats.text = "Offline: ${syncClient.baseUrl}"
                setSyncConnected(false)
                renderCatalog()
                if (openAfter != null) importPdfFromUri(openAfter)
            }
        }

        syncClient.startEvents(object : SyncClient.EventsListener {
            override fun onConnected(reconnected: Boolean) {
                setSyncConnected(true)
                if (reconnected) {
                    refreshCatalog()
                    syncClient.fetchState { res ->
                        res.onSuccess {
                            serverState = it
                            applySyncedState(it, null)
                        }
                    }
                    pdfView.docUrl?.let { url ->
                        if (!url.startsWith("local://")) {
                            syncClient.fetchDrawings(url) { res ->
                                res.onSuccess { pdfView.replaceStrokes(it) }
                            }
                        }
                    }
                }
            }

            override fun onDisconnected() {
                setSyncConnected(false)
            }

            override fun onCatalogChanged(action: String, deletedUrl: String?) {
                if (action == "deleted" && deletedUrl != null && activeFile?.url == deletedUrl) {
                    activeFile = null
                    docTitleView.text = "PDF Dispatcher"
                    pageLabel.text = "1 / 0"
                    emptyOverlay.visibility = View.VISIBLE
                }
                refreshCatalog()
            }

            override fun onRemoteState(state: JSONObject, patch: JSONObject?) {
                serverState = state
                applySyncedState(state, patch)
            }

            override fun onRemoteDrawings(docKey: String, strokes: List<VectorStroke>) {
                if (pdfView.docUrl == docKey) {
                    isApplyingRemote = true
                    try {
                        pdfView.replaceStrokes(strokes)
                    } finally {
                        isApplyingRemote = false
                    }
                }
            }
        })
    }

    private fun applySyncedState(state: JSONObject, patch: JSONObject?) {
        fun has(vararg path: String): Boolean {
            if (patch == null) return true
            var cur: JSONObject? = patch
            for (i in path.indices) {
                if (cur == null || !cur.has(path[i])) return false
                if (i < path.size - 1) cur = cur.optJSONObject(path[i])
            }
            return true
        }

        isApplyingRemote = true
        try {
            if (has("sidebarOpen") && state.has("sidebarOpen")) {
                setSidebarOpen(state.optBoolean("sidebarOpen", true), sync = false)
            }
            if (has("search")) {
                state.optJSONObject("search")?.let { s ->
                    if (has("search", "catalogQuery")) {
                        val q = s.optString("catalogQuery", "")
                        if (searchInput.text?.toString() != q) {
                            searchInput.setText(q)
                            searchQuery = q
                        }
                    }
                    renderCatalog()
                }
            }
            if (has("draw")) {
                state.optJSONObject("draw")?.let { d ->
                    pdfView.drawPrefs.applyJson(d)
                    syncDrawDockUi()
                    pdfView.invalidate()
                }
            }
            if (has("view")) {
                state.optJSONObject("view")?.let { v ->
                    if (has("view", "shaderMode")) pdfView.shaderMode = v.optInt("shaderMode", 0)
                    if (has("view", "tool")) {
                        val t = v.optString("tool", "pen")
                        if (t in toolButtons.keys) applyTool(t, sync = false)
                    }
                }
            }
            if (has("primaryDoc")) {
                val pd = state.optJSONObject("primaryDoc")
                if (pd != null) {
                    val url = pd.optString("url")
                    val doc = catalog?.files?.firstOrNull { it.url == url }
                    if (doc != null && activeFile?.url != doc.url) {
                        openPdf(doc, sync = false)
                    }
                } else {
                    activeFile = null
                    emptyOverlay.visibility = View.VISIBLE
                }
            }
            if (has("pages")) {
                val pagesObj = state.optJSONObject("pages")
                val curUrl = pdfView.docUrl
                if (pagesObj != null && curUrl != null && pagesObj.has(curUrl)) {
                    val p = pagesObj.optInt(curUrl, pdfView.currentPage)
                    if (p in 1..pdfView.numPages && p != pdfView.currentPage) {
                        pdfView.scrollToPage(p)
                    }
                }
            }
        } finally {
            isApplyingRemote = false
        }
    }

    private fun openPdf(file: PdfDoc, sync: Boolean) {
        activeFile = file
        docTitleView.text = file.title
        emptyOverlay.visibility = View.GONE
        renderCatalog()

        val targetPage = serverState.optJSONObject("pages")?.optInt(file.url, 1) ?: 1
        syncClient.downloadPdfToCache(file.url) { res ->
            res.onSuccess { cached ->
                if (activeFile?.url != file.url) return@onSuccess
                pdfView.loadPdfFile(cached, file.url, targetPage)
                syncClient.fetchDrawings(file.url) { dr ->
                    dr.onSuccess {
                        if (pdfView.docUrl == file.url) pdfView.replaceStrokes(it)
                    }
                }
            }.onFailure { err ->
                Toast.makeText(this, "Erro ao abrir PDF: ${err.message}", Toast.LENGTH_SHORT).show()
            }
        }

        if (sync) {
            val docRef = JSONObject().apply {
                put("id", file.id)
                put("name", file.name)
                put("title", file.title)
                put("folder", file.folder)
                put("sizeBytes", file.sizeBytes)
                put("url", file.url)
            }
            pushPatch(JSONObject().put("primaryDoc", docRef))
        }
    }

    private fun confirmDeletePdf(file: PdfDoc) {
        AlertDialog.Builder(this)
            .setTitle("Remover PDF")
            .setMessage("Remover \"${file.title}\" da biblioteca e apagar suas anotações?")
            .setPositiveButton("Remover") { _, _ ->
                syncClient.deletePdf(file.id) { res ->
                    res.onSuccess {
                        if (activeFile?.url == file.url) {
                            activeFile = null
                            docTitleView.text = "PDF Dispatcher"
                            pageLabel.text = "1 / 0"
                            emptyOverlay.visibility = View.VISIBLE
                        }
                        refreshCatalog()
                    }.onFailure { err ->
                        Toast.makeText(this, "Falha ao remover: ${err.message}", Toast.LENGTH_SHORT).show()
                    }
                }
            }
            .setNegativeButton("Cancelar", null)
            .show()
    }

    private fun renderCatalog() {
        catalogList.removeAllViews()
        val files = catalog?.files ?: emptyList()
        catalogStats.text = if (files.isEmpty()) {
            "Biblioteca vazia"
        } else {
            val kb = (catalog?.totalBytes ?: 0L) / 1024L
            val sizeStr = if (kb >= 1024L) String.format("%.1f MB", kb / 1024.0) else "$kb KB"
            "${files.size} PDF${if (files.size == 1) "" else "s"} • $sizeStr"
        }

        val q = searchQuery.trim().lowercase()
        val matched = files.filter { f ->
            q.isEmpty() || f.title.lowercase().contains(q) || f.name.lowercase().contains(q) || f.folder.lowercase().contains(q)
        }

        if (matched.isEmpty()) {
            val emptyBox = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                gravity = Gravity.CENTER
                setPadding(dp(12), dp(24), dp(12), dp(24))
                addView(TextView(this@MainActivity).apply {
                    text = if (files.isEmpty()) "Nenhum PDF na biblioteca." else "Nenhum resultado para \"$searchQuery\"."
                    setTextColor(Color.parseColor("#8B98AE"))
                    setTextSize(TypedValue.COMPLEX_UNIT_SP, 12.5f)
                    gravity = Gravity.CENTER
                })
                if (files.isEmpty()) {
                    addView(makeBtn("+ Adicionar PDF", 12f, 12).apply {
                        background = roundedBg(Color.argb(40, 56, 189, 248), Color.parseColor("#38BDF8"), 8)
                        setTextColor(Color.parseColor("#BAE6FD"))
                        setOnClickListener { launchPdfPicker() }
                    }, LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
                        topMargin = dp(10)
                    })
                }
            }
            catalogList.addView(emptyBox)
            return
        }

        for (f in matched) {
            val active = activeFile?.url == f.url
            val row = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
                background = if (active) roundedBg(Color.argb(40, 56, 189, 248), Color.parseColor("#38BDF8"), 8)
                else roundedBg(Color.parseColor("#171D28"), Color.parseColor("#252E3F"), 8)
                setPadding(dp(9), dp(7), dp(6), dp(7))
                layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
                    bottomMargin = dp(6)
                }
                setOnClickListener { openPdf(f, sync = true) }
            }
            val meta = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
            }
            meta.addView(TextView(this).apply {
                text = f.title
                setTextColor(if (active) Color.parseColor("#BAE6FD") else Color.parseColor("#E7ECF5"))
                setTextSize(TypedValue.COMPLEX_UNIT_SP, 12.5f)
                typeface = Typeface.DEFAULT_BOLD
                maxLines = 2
                ellipsize = TextUtils.TruncateAt.END
            })
            val sizeStr = if (f.sizeBytes >= 1024L * 1024L) {
                String.format("%.1f MB", f.sizeBytes / (1024.0 * 1024.0))
            } else {
                "${(f.sizeBytes / 1024L).coerceAtLeast(1)} KB"
            }
            meta.addView(TextView(this).apply {
                text = if (f.folder.isNotEmpty()) "${f.folder} • $sizeStr" else sizeStr
                setTextColor(Color.parseColor("#8B98AE"))
                setTextSize(TypedValue.COMPLEX_UNIT_SP, 10.5f)
            })
            row.addView(meta)
            row.addView(makeBtn("✕", 11f, 7).apply {
                setTextColor(Color.parseColor("#8B98AE"))
                setOnClickListener { confirmDeletePdf(f) }
            })
            catalogList.addView(row)
        }
    }

    private fun showServerDialog() {
        val input = EditText(this).apply {
            setText(syncClient.baseUrl)
            hint = DEFAULT_LAN_URL
            setTextColor(Color.parseColor("#E7ECF5"))
            setHintTextColor(Color.parseColor("#8B98AE"))
            setPadding(dp(12), dp(10), dp(12), dp(10))
        }
        val box = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(16), dp(8), dp(16), dp(8))
            addView(input)
            val presets = LinearLayout(this@MainActivity).apply {
                orientation = LinearLayout.HORIZONTAL
                setPadding(0, dp(8), 0, 0)
            }
            presets.addView(makeBtn("Wi-Fi Local", 11f, 8).apply {
                setOnClickListener { input.setText(DEFAULT_LAN_URL) }
            })
            presets.addView(View(this@MainActivity).apply { layoutParams = LinearLayout.LayoutParams(dp(8), 1) })
            presets.addView(makeBtn("Tailscale", 11f, 8).apply {
                setOnClickListener { input.setText(DEFAULT_VPN_URL) }
            })
            addView(presets)
        }
        AlertDialog.Builder(this)
            .setTitle("Servidor PDF Dispatcher")
            .setView(box)
            .setPositiveButton("Conectar") { _, _ ->
                val url = input.text.toString().trim().trimEnd('/')
                if (url.isNotEmpty()) {
                    getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).edit().putString(KEY_SERVER_URL, url).apply()
                    syncClient.baseUrl = url
                    bootstrapFromServer()
                }
            }
            .setNegativeButton("Cancelar", null)
            .show()
    }

    override fun onDestroy() {
        syncClient.stopEvents()
        super.onDestroy()
    }
}
