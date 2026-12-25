package com.pdfviewer.app

import android.graphics.Color
import org.json.JSONArray
import org.json.JSONObject
import kotlin.math.round

data class PdfDoc(
    val id: String,
    val name: String,
    val title: String,
    val folder: String,
    val sizeBytes: Long,
    val modifiedAt: Long,
    val url: String
)

data class CatalogResponse(
    val totalFiles: Int,
    val totalBytes: Long,
    val files: List<PdfDoc>
)

data class StrokePoint(
    val x: Float,
    val y: Float,
    val p: Float,
    val t: Float = 0f
)

data class VectorStroke(
    val id: String,
    val pageNum: Int,
    val tool: String,       // "pen" | "highlighter"
    val color: String,
    val width: Float,
    val opacity: Float,
    val penStyle: String,   // "fountain" | "ballpoint" | "highlighter"
    val hasPressure: Boolean,
    val points: MutableList<StrokePoint>
) {
    val colorInt: Int
        get() = parseHexColor(color)

    fun toJson(): JSONObject {
        val obj = JSONObject()
        obj.put("id", id)
        obj.put("pageNum", pageNum)
        obj.put("tool", tool)
        obj.put("color", if (tool != "highlighter" && color.equals("#111827", true)) "#000000" else color)
        obj.put("width", width.toDouble())
        obj.put("opacity", if (tool == "highlighter") opacity.toDouble() else 1.0)
        obj.put("penStyle", penStyle)
        if (hasPressure) obj.put("hasPressure", true)
        val arr = JSONArray()
        for (pt in points) {
            val pObj = JSONObject()
            pObj.put("x", (round(pt.x * 100f) / 100f).toDouble())
            pObj.put("y", (round(pt.y * 100f) / 100f).toDouble())
            pObj.put("p", (round(pt.p * 1000f) / 1000f).toDouble())
            if (pt.t > 0.5f) pObj.put("t", round(pt.t).toInt())
            arr.put(pObj)
        }
        obj.put("points", arr)
        return obj
    }

    companion object {
        fun fromJson(obj: JSONObject): VectorStroke? {
            val pageNum = obj.optInt("pageNum", 0)
            val ptsArr = obj.optJSONArray("points") ?: return null
            if (pageNum <= 0 || ptsArr.length() == 0) return null
            val tool = obj.optString("tool", "pen")
            val rawColor = obj.optString("color", "#000000")
            val normalizedColor = if (tool != "highlighter" && rawColor.equals("#111827", true)) "#000000" else rawColor
            val opacity = if (tool == "highlighter") obj.optDouble("opacity", 0.44).toFloat() else 1.0f
            val hasPressure = obj.optBoolean("hasPressure", false)
            val penStyle = obj.optString("penStyle", if (tool == "highlighter") "highlighter" else if (hasPressure) "fountain" else "ballpoint")
            val pts = ArrayList<StrokePoint>(ptsArr.length())
            for (i in 0 until ptsArr.length()) {
                val pObj = ptsArr.optJSONObject(i) ?: continue
                pts.add(
                    StrokePoint(
                        x = pObj.optDouble("x", 0.0).toFloat(),
                        y = pObj.optDouble("y", 0.0).toFloat(),
                        p = pObj.optDouble("p", 0.65).toFloat(),
                        t = pObj.optDouble("t", 0.0).toFloat()
                    )
                )
            }
            if (pts.isEmpty()) return null
            return VectorStroke(
                id = obj.optString("id", "${System.currentTimeMillis()}-$pageNum"),
                pageNum = pageNum,
                tool = tool,
                color = normalizedColor,
                width = obj.optDouble("width", 2.0).toFloat(),
                opacity = opacity,
                penStyle = penStyle,
                hasPressure = hasPressure,
                points = pts
            )
        }
    }
}

data class DrawPrefs(
    var penColor: String = "#000000",
    var penWidth: Float = 2.0f,
    var highlighterColor: String = "#fde047",
    var highlighterWidth: Float = 14.0f,
    var penStyle: String = "fountain",
    var penOnlyMode: Boolean = true
) {
    fun toJson(): JSONObject = JSONObject().apply {
        put("penColor", penColor)
        put("penWidth", penWidth.toDouble())
        put("highlighterColor", highlighterColor)
        put("highlighterWidth", highlighterWidth.toDouble())
        put("penStyle", penStyle)
        put("penOnlyMode", penOnlyMode)
    }

    fun applyJson(obj: JSONObject) {
        if (obj.has("penColor")) {
            val c = obj.optString("penColor", penColor)
            penColor = if (c.equals("#111827", true)) "#000000" else c
        }
        if (obj.has("penWidth")) penWidth = obj.optDouble("penWidth", penWidth.toDouble()).toFloat().coerceIn(0.8f, 32f)
        if (obj.has("highlighterColor")) highlighterColor = obj.optString("highlighterColor", highlighterColor)
        if (obj.has("highlighterWidth")) highlighterWidth = obj.optDouble("highlighterWidth", highlighterWidth.toDouble()).toFloat().coerceIn(2f, 48f)
        if (obj.has("penStyle")) {
            val st = obj.optString("penStyle", penStyle)
            if (st == "fountain" || st == "ballpoint") penStyle = st
        }
        if (obj.has("penOnlyMode")) penOnlyMode = obj.optBoolean("penOnlyMode", penOnlyMode)
    }
}

fun parseHexColor(hex: String): Int {
    val clean = hex.trim().removePrefix("#")
    val full = when (clean.length) {
        3 -> clean.map { "$it$it" }.joinToString("")
        6 -> clean
        else -> "000000"
    }
    return try {
        Color.parseColor("#$full")
    } catch (_: IllegalArgumentException) {
        Color.BLACK
    }
}

fun parsePdfDoc(obj: JSONObject): PdfDoc = PdfDoc(
    id = obj.optString("id", obj.optString("name")),
    name = obj.optString("name"),
    title = obj.optString("title", obj.optString("name").removeSuffix(".pdf")),
    folder = obj.optString("folder", ""),
    sizeBytes = obj.optLong("sizeBytes", 0L),
    modifiedAt = obj.optLong("modifiedAt", 0L),
    url = obj.optString("url")
)

fun parseCatalogResponse(raw: String): CatalogResponse {
    val obj = JSONObject(raw)
    val filesArr = obj.optJSONArray("files") ?: JSONArray()
    val files = ArrayList<PdfDoc>(filesArr.length())
    for (i in 0 until filesArr.length()) {
        val f = filesArr.optJSONObject(i) ?: continue
        files.add(parsePdfDoc(f))
    }
    return CatalogResponse(
        totalFiles = obj.optInt("totalFiles", files.size),
        totalBytes = obj.optLong("totalBytes", 0L),
        files = files
    )
}
