package app.crossbearing.core

/** Mirror of core/src/dates.ts. Both read spec/vectors/dates.json. */
data class PrintedDate(val y: Int, val m: Int, val d: Int? = null)

sealed interface Parsed {
    data class Date(val date: PrintedDate) : Parsed
    data class Ambiguous(val reason: String) : Parsed
    data class None(val reason: String) : Parsed
}

object Dates {
    private val months: Map<String, Int> = mapOf(
        "JAN" to 1, "JANUARY" to 1, "FEB" to 2, "FEBRUARY" to 2, "MAR" to 3, "MARCH" to 3, "APR" to 4, "APRIL" to 4,
        "MAY" to 5, "JUN" to 6, "JUNE" to 6, "JUL" to 7, "JULY" to 7, "AUG" to 8, "AUGUST" to 8, "SEP" to 9, "SEPT" to 9,
        "SEPTEMBER" to 9, "OCT" to 10, "OCTOBER" to 10, "NOV" to 11, "NOVEMBER" to 11, "DEC" to 12, "DECEMBER" to 12,
    )
    private val monthName = months.keys.sortedByDescending { it.length }.joinToString("|")

    fun daysInMonth(y: Int, m: Int): Int = when {
        m == 2 -> if ((y % 4 == 0 && y % 100 != 0) || y % 400 == 0) 29 else 28
        m == 4 || m == 6 || m == 9 || m == 11 -> 30
        else -> 31
    }

    private fun fullYear(text: String): Int? {
        if (text.length == 2) return 2000 + text.toInt()
        val y = text.toInt()
        return if (y in 1990..2099) y else null
    }

    private sealed interface Hit {
        data class Ok(val date: PrintedDate) : Hit
        data object Ambiguous : Hit
        data object Invalid : Hit
    }

    private fun make(yearText: String, m: Int, d: Int?): Hit {
        val y = fullYear(yearText) ?: return Hit.Invalid
        if (m !in 1..12) return Hit.Invalid
        if (d != null && (d < 1 || d > daysInMonth(y, m))) return Hit.Invalid
        return Hit.Ok(PrintedDate(y, m, d))
    }

    private class Pattern(val re: Regex, val read: (List<String>, Boolean) -> Hit)

    private const val SEP = "[\\/.\\-]"

    private val patterns = listOf(
        Pattern(Regex("(?<!\\d)(\\d{4})($SEP)(\\d{1,2})\\2(\\d{1,2})(?!\\d)")) { g, _ -> make(g[1], g[3].toInt(), g[4].toInt()) },
        Pattern(Regex("(?<![\\dA-Z])(\\d{1,2})[ .\\/\\-]*($monthName)(?![A-Z])[ .,\\/\\-]*(\\d{4}|\\d{2})(?!\\d)")) { g, _ ->
            make(g[3], months.getValue(g[2]), g[1].toInt())
        },
        Pattern(Regex("(?<![A-Z])($monthName)(?![A-Z])[ .\\/\\-]*(\\d{1,2})(?:, *| +)(\\d{4})(?!\\d)")) { g, _ ->
            make(g[3], months.getValue(g[1]), g[2].toInt())
        },
        Pattern(Regex("(?<![A-Z])($monthName)(?![A-Z])[ .,\\/\\-']*(\\d{4}|\\d{2})(?!\\d)")) { g, _ -> make(g[2], months.getValue(g[1]), null) },
        Pattern(Regex("(?<!\\d)(\\d{4})[ .\\/\\-]*($monthName)(?![A-Z])")) { g, _ -> make(g[1], months.getValue(g[2]), null) },
        Pattern(Regex("(?<![\\d\\/.\\-])(\\d{1,2})($SEP)(\\d{1,2})\\2(\\d{4}|\\d{2})(?![\\d\\/])")) { g, dayFirst ->
            val a = g[1].toInt()
            val b = g[3].toInt()
            when {
                a > 12 && b <= 12 -> make(g[4], b, a)
                b > 12 && a <= 12 -> make(g[4], a, b)
                a <= 12 && b <= 12 -> when {
                    a == b -> make(g[4], a, b)
                    dayFirst -> make(g[4], b, a)
                    else -> Hit.Ambiguous
                }
                else -> Hit.Invalid
            }
        },
        Pattern(Regex("(?<![\\d\\/.\\-])(\\d{4})$SEP(\\d{1,2})(?![\\d\\/\\-])")) { g, _ -> make(g[1], g[2].toInt(), null) },
        Pattern(Regex("(?<![\\d\\/.\\-])(\\d{1,2}) ?$SEP ?(\\d{4}|\\d{2})(?![\\d\\/\\-])")) { g, _ -> make(g[2], g[1].toInt(), null) },
        Pattern(Regex("(?<![\\d\\/.\\-])(\\d{2}) (20\\d{2})(?![\\d\\/\\-])")) { g, _ -> make(g[2], g[1].toInt(), null) },
    )

    fun parsePrinted(text: String, dayFirst: Boolean = false): Parsed {
        var rest = text.uppercase().replace(Regex("[‐-―−]"), "-").replace(Regex("\\s+"), " ").trim()
        if (rest.isEmpty()) return Parsed.None("empty")
        val hits = mutableListOf<Hit>()
        for (p in patterns) {
            rest = p.re.replace(rest) { match ->
                hits.add(p.read(match.groupValues, dayFirst))
                " # "
            }
        }
        if (hits.isEmpty()) return Parsed.None("no date pattern")
        if (hits.any { it == Hit.Invalid }) return Parsed.None("not a calendar date")
        if (hits.any { it == Hit.Ambiguous }) return Parsed.Ambiguous("day and month order not printed")
        val dates = hits.map { (it as Hit.Ok).date }
        if (dates.any { it != dates.first() }) return Parsed.Ambiguous("more than one date in the line")
        return Parsed.Date(dates.first())
    }

    fun format(d: PrintedDate): String {
        val base = "%04d-%02d".format(d.y, d.m)
        return if (d.d == null) base else "%s-%02d".format(base, d.d)
    }

    fun dayNumber(y: Int, m: Int, d: Int): Int {
        val yy = if (m <= 2) y - 1 else y
        val era = Math.floorDiv(yy, 400)
        val yoe = yy - era * 400
        val mp = (m + 9) % 12
        val doy = (153 * mp + 2) / 5 + d - 1
        val doe = yoe * 365 + yoe / 4 - yoe / 100 + doy
        return era * 146097 + doe - 719468
    }

    fun isoToDayNumber(iso: String): Int {
        val m = Regex("^(\\d{4})-(\\d{2})-(\\d{2})").find(iso) ?: error("not an ISO date: $iso")
        return dayNumber(m.groupValues[1].toInt(), m.groupValues[2].toInt(), m.groupValues[3].toInt())
    }

    fun validThroughDay(d: PrintedDate): Int = dayNumber(d.y, d.m, d.d ?: daysInMonth(d.y, d.m))

    fun addMonths(d: PrintedDate, count: Int): PrintedDate {
        val total = d.y * 12 + (d.m - 1) + count
        val y = Math.floorDiv(total, 12)
        val m = Math.floorMod(total, 12) + 1
        return PrintedDate(y, m, d.d?.let { minOf(it, daysInMonth(y, m)) })
    }
}
