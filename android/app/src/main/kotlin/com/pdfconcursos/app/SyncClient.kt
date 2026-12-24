package com.pdfconcursos.app

import android.os.Handler
import android.os.Looper
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.io.BufferedReader
import java.io.File
import java.io.InputStreamReader
import java.net.URLEncoder
import java.security.MessageDigest
import java.util.UUID
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicBoolean

class SyncClient(
    private val cacheDir: File,
    @Volatile var baseUrl: String
) {
    val clientId: String = "android-${System.currentTimeMillis()}-${UUID.randomUUID().toString().take(6)}"

    private val mainHandler = Handler(Looper.getMainLooper())
    private val io = Executors.newCachedThreadPool()
    private val jsonMedia = "application/json; charset=utf-8".toMediaType()

    private val http = OkHttpClient.Builder()
        .connectTimeout(5, TimeUnit.SECONDS)
        .readTimeout(30, TimeUnit.SECONDS)
        .writeTimeout(15, TimeUnit.SECONDS)
        .build()

    private val sseHttp = OkHttpClient.Builder()
        .connectTimeout(5, TimeUnit.SECONDS)
        .readTimeout(0, TimeUnit.MILLISECONDS)
        .build()

    private val sseRunning = AtomicBoolean(false)
    @Volatile private var activeSseCall: okhttp3.Call? = null

    interface EventsListener {
        fun onConnected(reconnected: Boolean)
        fun onDisconnected()
        fun onRemoteState(state: JSONObject, patch: JSONObject?)
        fun onRemoteDrawings(docKey: String, strokes: List<VectorStroke>)
    }

    private fun cleanBase(): String = baseUrl.trim().trimEnd('/')

    private fun encodeSegment(value: String): String =
        URLEncoder.encode(value, "UTF-8").replace("+", "%20")

    fun fetchCatalog(cb: (Result<CatalogResponse>) -> Unit) {
        io.execute {
            try {
                val req = Request.Builder().url("${cleanBase()}/api/catalog").get().build()
                http.newCall(req).execute().use { res ->
                    if (!res.isSuccessful) throw RuntimeException("HTTP ${res.code}")
                    val body = res.body?.string() ?: throw RuntimeException("Empty body")
                    val parsed = parseCatalogResponse(body)
                    mainHandler.post { cb(Result.success(parsed)) }
                }
            } catch (e: Exception) {
                mainHandler.post { cb(Result.failure(e)) }
            }
        }
    }

    fun fetchState(cb: (Result<JSONObject>) -> Unit) {
        io.execute {
            try {
                val req = Request.Builder().url("${cleanBase()}/api/state").get().build()
                http.newCall(req).execute().use { res ->
                    if (!res.isSuccessful) throw RuntimeException("HTTP ${res.code}")
                    val body = res.body?.string() ?: "{}"
                    val obj = JSONObject(body)
                    mainHandler.post { cb(Result.success(obj)) }
                }
            } catch (e: Exception) {
                mainHandler.post { cb(Result.failure(e)) }
            }
        }
    }

    fun patchState(patch: JSONObject) {
        io.execute {
            try {
                val wrapper = JSONObject().apply {
                    put("patch", patch)
                    put("clientId", clientId)
                }
                val req = Request.Builder()
                    .url("${cleanBase()}/api/state")
                    .patch(wrapper.toString().toRequestBody(jsonMedia))
                    .build()
                http.newCall(req).execute().close()
            } catch (_: Exception) {
            }
        }
    }

    fun fetchDrawings(docKey: String, cb: (Result<List<VectorStroke>>) -> Unit) {
        io.execute {
            try {
                val encoded = encodeSegment(docKey)
                val req = Request.Builder().url("${cleanBase()}/api/drawings/$encoded").get().build()
                http.newCall(req).execute().use { res ->
                    if (!res.isSuccessful) throw RuntimeException("HTTP ${res.code}")
                    val obj = JSONObject(res.body?.string() ?: "{}")
                    val list = parseStrokesArray(obj.optJSONArray("strokes"))
                    mainHandler.post { cb(Result.success(list)) }
                }
            } catch (e: Exception) {
                mainHandler.post { cb(Result.failure(e)) }
            }
        }
    }

    fun putDrawings(docKey: String, strokes: List<VectorStroke>) {
        io.execute {
            try {
                val arr = JSONArray()
                for (s in strokes) arr.put(s.toJson())
                val wrapper = JSONObject().apply {
                    put("strokes", arr)
                    put("clientId", clientId)
                }
                val encoded = encodeSegment(docKey)
                val req = Request.Builder()
                    .url("${cleanBase()}/api/drawings/$encoded")
                    .put(wrapper.toString().toRequestBody(jsonMedia))
                    .build()
                http.newCall(req).execute().close()
            } catch (_: Exception) {
            }
        }
    }

    fun fetchStudy(groupId: String, cb: (Result<String>) -> Unit) {
        io.execute {
            try {
                val req = Request.Builder()
                    .url("${cleanBase()}/api/study/${encodeSegment(groupId)}")
                    .get()
                    .build()
                http.newCall(req).execute().use { res ->
                    if (!res.isSuccessful) throw RuntimeException("HTTP ${res.code}")
                    val obj = JSONObject(res.body?.string() ?: "{}")
                    val md = obj.optString("markdown", "")
                    mainHandler.post { cb(Result.success(md)) }
                }
            } catch (e: Exception) {
                mainHandler.post { cb(Result.failure(e)) }
            }
        }
    }

    fun downloadPdfToCache(pdfUrl: String, cb: (Result<File>) -> Unit) {
        io.execute {
            try {
                val pdfCacheDir = File(cacheDir, "pdfs").apply { mkdirs() }
                val hash = MessageDigest.getInstance("SHA-1")
                    .digest(pdfUrl.toByteArray())
                    .joinToString("") { "%02x".format(it) }
                val outFile = File(pdfCacheDir, "$hash.pdf")
                if (outFile.exists() && outFile.length() > 100L) {
                    mainHandler.post { cb(Result.success(outFile)) }
                    return@execute
                }
                val fullUrl = if (pdfUrl.startsWith("http")) pdfUrl else "${cleanBase()}$pdfUrl"
                val req = Request.Builder().url(fullUrl).get().build()
                http.newCall(req).execute().use { res ->
                    if (!res.isSuccessful) throw RuntimeException("HTTP ${res.code}")
                    val tmp = File(pdfCacheDir, "$hash.tmp")
                    res.body?.byteStream()?.use { input ->
                        tmp.outputStream().use { output -> input.copyTo(output) }
                    } ?: throw RuntimeException("Empty PDF stream")
                    tmp.renameTo(outFile)
                }
                mainHandler.post { cb(Result.success(outFile)) }
            } catch (e: Exception) {
                mainHandler.post { cb(Result.failure(e)) }
            }
        }
    }

    fun startEvents(listener: EventsListener) {
        stopEvents()
        sseRunning.set(true)
        io.execute {
            var connectedOnce = false
            while (sseRunning.get()) {
                try {
                    val req = Request.Builder()
                        .url("${cleanBase()}/api/events")
                        .header("Accept", "text/event-stream")
                        .get()
                        .build()
                    val call = sseHttp.newCall(req)
                    activeSseCall = call
                    call.execute().use { res ->
                        if (!res.isSuccessful) throw RuntimeException("SSE HTTP ${res.code}")
                        val reader = BufferedReader(InputStreamReader(res.body!!.byteStream(), Charsets.UTF_8))
                        var eventName = ""
                        val dataBuf = StringBuilder()
                        while (sseRunning.get()) {
                            val line = reader.readLine() ?: break
                            when {
                                line.startsWith("event:") -> eventName = line.removePrefix("event:").trim()
                                line.startsWith("data:") -> {
                                    if (dataBuf.isNotEmpty()) dataBuf.append('\n')
                                    dataBuf.append(line.removePrefix("data:").trim())
                                }
                                line.isEmpty() -> {
                                    if (dataBuf.isNotEmpty()) {
                                        val payloadStr = dataBuf.toString()
                                        val ev = eventName
                                        dataBuf.setLength(0)
                                        eventName = ""
                                        handleEvent(ev, payloadStr, listener) {
                                            val wasOnce = connectedOnce
                                            connectedOnce = true
                                            wasOnce
                                        }
                                    } else {
                                        eventName = ""
                                    }
                                }
                            }
                        }
                    }
                } catch (_: Exception) {
                    if (sseRunning.get()) {
                        mainHandler.post { listener.onDisconnected() }
                    }
                }
                if (sseRunning.get()) {
                    try {
                        Thread.sleep(2500)
                    } catch (_: InterruptedException) {
                        break
                    }
                }
            }
        }
    }

    private fun handleEvent(
        ev: String,
        payloadStr: String,
        listener: EventsListener,
        markConnected: () -> Boolean
    ) {
        try {
            when (ev) {
                "connected" -> {
                    val reconnected = markConnected()
                    mainHandler.post { listener.onConnected(reconnected) }
                }
                "state" -> {
                    val obj = JSONObject(payloadStr)
                    if (obj.optString("clientId") == clientId) return
                    val state = obj.optJSONObject("state") ?: return
                    val patch = obj.optJSONObject("patch")
                    mainHandler.post { listener.onRemoteState(state, patch) }
                }
                "drawings" -> {
                    val obj = JSONObject(payloadStr)
                    if (obj.optString("clientId") == clientId) return
                    val docKey = obj.optString("docKey")
                    val strokes = parseStrokesArray(obj.optJSONArray("strokes"))
                    mainHandler.post { listener.onRemoteDrawings(docKey, strokes) }
                }
            }
        } catch (_: Exception) {
        }
    }

    fun stopEvents() {
        sseRunning.set(false)
        try {
            activeSseCall?.cancel()
        } catch (_: Exception) {
        }
        activeSseCall = null
    }

    private fun parseStrokesArray(arr: JSONArray?): List<VectorStroke> {
        if (arr == null) return emptyList()
        val list = ArrayList<VectorStroke>(arr.length())
        for (i in 0 until arr.length()) {
            val obj = arr.optJSONObject(i) ?: continue
            VectorStroke.fromJson(obj)?.let { list.add(it) }
        }
        return list
    }
}
