package com.pdfconcursos.app

object StudyHtml {
    private fun esc(s: String): String = s
        .replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace("\"", "&quot;")

    private fun inline(raw: String): String {
        val codes = ArrayList<String>()
        var text = Regex("`([^`]+)`").replace(raw) { m ->
            val idx = codes.size
            codes.add("<code>${esc(m.groupValues[1])}</code>")
            "\u0000C${idx}\u0000"
        }
        text = esc(text)
        text = Regex("\\*\\*([^*]+)\\*\\*").replace(text, "<strong>$1</strong>")
        text = Regex("\\*([^*\\n]+)\\*").replace(text, "<em>$1</em>")
        text = Regex("\u0000C(\\d+)\u0000").replace(text) { m ->
            codes.getOrNull(m.groupValues[1].toInt()) ?: ""
        }
        return text
    }

    private fun isSep(line: String): Boolean =
        Regex("^\\s*\\|?\\s*:?-{3,}:?\\s*(\\|\\s*:?-{3,}:?\\s*)+\\|?\\s*$").matches(line)

    private fun splitRow(line: String): List<String> =
        line.trim().removePrefix("|").removeSuffix("|").split("|").map { it.trim() }

    fun render(markdown: String, checked: Set<Int>): String {
        val lines = markdown.replace("\r\n", "\n").split("\n")
        val sb = StringBuilder()
        var checkIdx = 0
        var i = 0
        while (i < lines.size) {
            val line = lines[i]
            if (line.isBlank()) {
                i++
                continue
            }
            if (line.startsWith("```")) {
                val lang = line.removePrefix("```").trim()
                val buf = ArrayList<String>()
                i++
                while (i < lines.size && !lines[i].startsWith("```")) {
                    buf.add(lines[i])
                    i++
                }
                if (i < lines.size) i++
                val badge = if (lang.isNotEmpty()) "<div class='lang'>${esc(lang)}</div>" else ""
                sb.append("<div class='code'>$badge<pre>${esc(buf.joinToString("\n"))}</pre></div>")
                continue
            }
            if (Regex("^\\s*([-*_])\\s*\\1\\s*\\1[\\s\\-*_]*$").matches(line)) {
                sb.append("<hr/>")
                i++
                continue
            }
            val hm = Regex("^(#{1,4})\\s+(.+)$").find(line)
            if (hm != null) {
                val lvl = hm.groupValues[1].length
                sb.append("<h$lvl>${inline(hm.groupValues[2])}</h$lvl>")
                i++
                continue
            }
            if (line.contains("|") && i + 1 < lines.size && isSep(lines[i + 1])) {
                val headers = splitRow(line)
                i += 2
                sb.append("<div class='tbl'><table><thead><tr>")
                for (h in headers) sb.append("<th>${inline(h)}</th>")
                sb.append("</tr></thead><tbody>")
                while (i < lines.size && lines[i].isNotBlank() && lines[i].contains("|")) {
                    val cols = splitRow(lines[i])
                    sb.append("<tr>")
                    for (c in headers.indices) sb.append("<td>${inline(cols.getOrElse(c) { "" })}</td>")
                    sb.append("</tr>")
                    i++
                }
                sb.append("</tbody></table></div>")
                continue
            }
            if (line.trimStart().startsWith(">")) {
                val bq = ArrayList<String>()
                while (i < lines.size && lines[i].trimStart().startsWith(">")) {
                    bq.add(lines[i].trimStart().removePrefix(">").trimStart())
                    i++
                }
                sb.append("<blockquote>")
                for (b in bq) if (b.isNotBlank()) sb.append("<p>${inline(b)}</p>")
                sb.append("</blockquote>")
                continue
            }
            if (Regex("^\\s*[-*+]\\s+").containsMatchIn(line)) {
                var isCheck = false
                val items = ArrayList<String>()
                while (i < lines.size && Regex("^\\s*[-*+]\\s+").containsMatchIn(lines[i])) {
                    val raw = lines[i].replaceFirst(Regex("^\\s*[-*+]\\s+"), "")
                    val cm = Regex("^\\[([ xX])\\]\\s+(.*)$").find(raw)
                    if (cm != null) {
                        isCheck = true
                        val idx = checkIdx++
                        val isDone = checked.contains(idx)
                        items.add(
                            "<li class='chk${if (isDone) " done" else ""}'><label>" +
                                "<input type='checkbox' ${if (isDone) "checked" else ""} " +
                                "onchange=\"this.closest('li').classList.toggle('done',this.checked);AndroidBridge.onCheck($idx,this.checked)\"/>" +
                                "<span>${inline(cm.groupValues[2])}</span></label></li>"
                        )
                    } else {
                        items.add("<li>${inline(raw)}</li>")
                    }
                    i++
                }
                sb.append(if (isCheck) "<ul class='checklist'>" else "<ul>")
                for (it in items) sb.append(it)
                sb.append("</ul>")
                continue
            }
            if (Regex("^\\s*\\d+\\.\\s+").containsMatchIn(line)) {
                sb.append("<ol>")
                while (i < lines.size && Regex("^\\s*\\d+\\.\\s+").containsMatchIn(lines[i])) {
                    sb.append("<li>${inline(lines[i].replaceFirst(Regex("^\\s*\\d+\\.\\s+"), ""))}</li>")
                    i++
                }
                sb.append("</ol>")
                continue
            }
            val pBuf = ArrayList<String>()
            while (
                i < lines.size &&
                lines[i].isNotBlank() &&
                !lines[i].startsWith("#") &&
                !lines[i].startsWith("```") &&
                !lines[i].trimStart().startsWith(">") &&
                !Regex("^\\s*[-*+]\\s+").containsMatchIn(lines[i]) &&
                !Regex("^\\s*\\d+\\.\\s+").containsMatchIn(lines[i])
            ) {
                pBuf.add(lines[i].trim())
                i++
            }
            if (pBuf.isNotEmpty()) sb.append("<p>${inline(pBuf.joinToString(" "))}</p>")
        }

        return """<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<style>
  :root{color-scheme:dark}
  body{margin:0;padding:14px 16px 32px;background:#0f141d;color:#dce3ef;font-family:system-ui,-apple-system,sans-serif;font-size:14px;line-height:1.58}
  h1{font-size:19px;color:#f4f7fb;margin:0 0 10px}
  h2{font-size:15.5px;color:#bae6fd;border-bottom:1px solid #252e3f;padding-bottom:4px;margin:20px 0 10px}
  h3{font-size:14px;color:#ddd6fe;margin:14px 0 6px}
  h4{font-size:13px;color:#e7ecf5;margin:10px 0 4px}
  p{margin:0 0 9px}
  ul,ol{margin:0 0 11px;padding-left:20px}
  li{margin-bottom:4px}
  code{font-family:monospace;font-size:12px;background:rgba(56,189,248,.12);color:#bae6fd;padding:1px 4px;border-radius:4px}
  .code{background:#0a0e15;border:1px solid #252e3f;border-radius:8px;overflow:hidden;margin:10px 0}
  .lang{background:#131924;color:#8b98ae;font-size:10px;padding:3px 9px;border-bottom:1px solid #252e3f;text-transform:uppercase}
  pre{margin:0;padding:9px 11px;overflow-x:auto;font-size:12px;line-height:1.45;color:#e2e8f0}
  blockquote{margin:10px 0;padding:8px 11px;border-left:3px solid #a78bfa;background:rgba(167,139,250,.09);border-radius:0 6px 6px 0;color:#cbd5e1}
  blockquote p:last-child{margin-bottom:0}
  hr{border:none;border-top:1px solid #252e3f;margin:16px 0}
  .tbl{overflow-x:auto;border:1px solid #252e3f;border-radius:8px;margin:10px 0}
  table{border-collapse:collapse;width:100%;font-size:12.5px}
  th,td{padding:7px 9px;border-bottom:1px solid #252e3f;vertical-align:top;text-align:left}
  th{background:#141b27;color:#f1f5f9}
  tr:last-child td{border-bottom:none}
  .checklist{list-style:none;padding-left:0}
  .chk{background:#131924;border:1px solid #252e3f;border-radius:7px;padding:7px 9px;margin-bottom:6px}
  .chk label{display:flex;align-items:flex-start;gap:9px}
  .chk input{margin-top:3px;accent-color:#34d399;width:16px;height:16px;flex-shrink:0}
  .chk.done{background:rgba(52,211,153,.09);border-color:rgba(52,211,153,.35)}
  .chk.done span{color:#8b98ae;text-decoration:line-through}
</style></head><body>${sb}</body></html>"""
    }
}
