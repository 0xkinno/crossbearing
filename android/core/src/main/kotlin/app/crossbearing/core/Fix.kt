package app.crossbearing.core

/** Mirror of core/src/fix.ts and rules.ts. Both read spec/vectors/fix.json. */
data class ItemRule(
    val id: String,
    val name: String,
    val pscCode: String,
    val directRoles: Set<String>,
    val monthsFromLastService: Int? = null,
)

object Rules {
    val all: Map<String, ItemRule> = listOf(
        ItemRule("extinguisher", "Portable fire extinguisher", "07110", setOf("next_service", "expiry"), 12),
        ItemRule("liferaft", "Inflatable liferaft", "11108", setOf("next_service", "expiry"), 12),
        ItemRule("hru", "Hydrostatic release unit", "11110", setOf("next_service", "expiry"), 12),
        ItemRule("epirb", "EPIRB battery", "05111", setOf("expiry", "next_service")),
        ItemRule("pyrotechnic", "Distress flare or smoke signal", "11116", setOf("expiry")),
        ItemRule("light", "Lifebuoy or lifejacket light", "11117", setOf("expiry")),
    ).associateBy { it.id }
}

data class Reading(
    val id: String,
    val bearing: String,
    val source: String,
    val printedText: String,
    val role: String,
    val abstained: Boolean,
)

enum class Status(val label: String) {
    FIX("Fix"),
    FIX_EXPIRES_BEFORE_ARRIVAL("Lapses before arrival"),
    FIX_EXPIRED("Expired"),
    COCKED_HAT("Cocked hat: look again"),
    ONE_BEARING("One bearing: confirm by eye"),
    NO_DATE("Not readable: look again"),
    CONFIRMED_BY_OFFICER("Confirmed by officer"),
    RECTIFIED("Rectified"),
}

enum class Currency { IN_DATE, LAPSES_BEFORE_ARRIVAL, EXPIRED }

data class BearingView(val printedText: String, val role: String, val parsed: PrintedDate?, val note: String)

data class Fix(
    val status: Status,
    val reason: String,
    val date: PrintedDate? = null,
    val validUntil: PrintedDate? = null,
    val currency: Currency? = null,
    val via: String? = null,
    val device: BearingView? = null,
    val cloud: BearingView? = null,
)

object Decide {
    private fun view(r: Reading?): BearingView? {
        if (r == null) return null
        if (r.abstained || r.printedText.isEmpty()) return BearingView(r.printedText, r.role, null, "abstained")
        return when (val p = Dates.parsePrinted(r.printedText)) {
            is Parsed.Date -> BearingView(r.printedText, r.role, p.date, "")
            is Parsed.Ambiguous -> BearingView(r.printedText, r.role, null, p.reason)
            is Parsed.None -> BearingView(r.printedText, r.role, null, p.reason)
        }
    }

    fun holdsUntil(date: PrintedDate, role: String, rule: ItemRule): PrintedDate? = when {
        role in rule.directRoles -> date
        role == "last_service" && rule.monthsFromLastService != null -> Dates.addMonths(date, rule.monthsFromLastService)
        else -> null
    }

    fun currencyOf(until: PrintedDate, eta: String, today: String, marginDays: Int): Currency {
        val day = Dates.validThroughDay(until)
        return when {
            day < Dates.isoToDayNumber(today) -> Currency.EXPIRED
            day < Dates.isoToDayNumber(eta) + marginDays -> Currency.LAPSES_BEFORE_ARRIVAL
            else -> Currency.IN_DATE
        }
    }

    fun decide(readings: List<Reading>, rule: ItemRule, eta: String, today: String, marginDays: Int): Fix {
        val dev = readings.lastOrNull { it.bearing == "device" }
        val cld = readings.lastOrNull { it.bearing == "cloud" }
        val officer = readings.lastOrNull { it.bearing == "officer" }
        val dv = view(dev?.takeIf { it.source == "on_device" })
        val cv = view(cld?.takeIf { it.source == "in_cloud" })
        fun open(status: Status, reason: String, via: String? = null) = Fix(status, reason, via = via, device = dv, cloud = cv)

        if (officer != null) {
            val date = view(officer)?.parsed
            val until = date?.let { holdsUntil(it, officer.role, rule) }
            if (date != null && until != null) {
                return Fix(
                    Status.CONFIRMED_BY_OFFICER, "Officer confirmed ${Dates.format(date)}", date, until,
                    currencyOf(until, eta, today, marginDays), "officer", dv, cv,
                )
            }
        }

        if (dv == null && cv == null) return open(Status.ONE_BEARING, "No bearing taken yet")
        if (dv == null || cv == null) {
            val only = (dv ?: cv)!!
            val via = if (dv != null) "device" else "cloud"
            return if (only.parsed == null) open(Status.NO_DATE, "No readable date: ${only.note}", via)
            else open(Status.ONE_BEARING, "One bearing only. Confirm by eye or wait for the second.", via)
        }
        val dp = dv.parsed
        val cp = cv.parsed
        // Abstention is never agreement.
        if (dp == null && cp == null) return open(Status.NO_DATE, "Neither bearing found a readable date")
        if (dp == null || cp == null) return open(Status.NO_DATE, "The ${if (dp != null) "cloud" else "device"} bearing found no readable date")
        if (dp.y != cp.y || dp.m != cp.m) return open(Status.COCKED_HAT, "The bearings read different months")
        if (dp.d != null && cp.d != null && dp.d != cp.d) return open(Status.COCKED_HAT, "The bearings read different days")
        if (dv.role != cv.role) return open(Status.COCKED_HAT, "The bearings disagree on what the date means")
        val date = PrintedDate(dp.y, dp.m, dp.d ?: cp.d)
        val until = holdsUntil(date, dv.role, rule)
            ?: return open(Status.NO_DATE, "Both read a date, but the label does not say it is an expiry or service date", "both")
        val currency = currencyOf(until, eta, today, marginDays)
        val status = when (currency) {
            Currency.IN_DATE -> Status.FIX
            Currency.LAPSES_BEFORE_ARRIVAL -> Status.FIX_EXPIRES_BEFORE_ARRIVAL
            Currency.EXPIRED -> Status.FIX_EXPIRED
        }
        return Fix(status, "Both bearings cross", date, until, currency, "both", dv, cv)
    }

    fun isReady(fix: Fix) = fix.status == Status.FIX || fix.status == Status.RECTIFIED ||
        (fix.status == Status.CONFIRMED_BY_OFFICER && fix.currency == Currency.IN_DATE)

    fun rectify(fix: Fix) = if (isReady(fix)) fix.copy(status = Status.RECTIFIED, reason = "Replaced from spares, new date fixed") else fix
}
