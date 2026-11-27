package app.crossbearing.core

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.boolean
import kotlinx.serialization.json.int
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

/** The same vectors the TypeScript core runs, so both platforms compute identical statuses. */
class VectorsTest {
    private fun load(name: String) = Json.parseToJsonElement(File(System.getProperty("vectors"), name).readText(Charsets.UTF_8))
    private fun JsonObject.text(key: String) = getValue(key).jsonPrimitive.content

    @Test fun dates() {
        val vectors = load("dates.json").jsonArray
        assertTrue(vectors.size >= 60)
        for (v in vectors.map { it.jsonObject }) {
            val input = v.text("in")
            val got = Dates.parsePrinted(input, v["dayFirst"]?.jsonPrimitive?.boolean ?: false)
            when (v.text("kind")) {
                "date" -> assertEquals(
                    input,
                    Parsed.Date(PrintedDate(v.getValue("y").jsonPrimitive.int, v.getValue("m").jsonPrimitive.int, v.getValue("d").jsonPrimitive.intOrNull)),
                    got,
                )
                "ambiguous" -> assertTrue("$input gave $got", got is Parsed.Ambiguous)
                else -> assertTrue("$input gave $got", got is Parsed.None)
            }
        }
    }

    @Test fun decisions() {
        val spec = load("fix.json").jsonObject
        for (c in spec.getValue("cases").jsonArray.map { it.jsonObject }) {
            val readings = listOf("device", "cloud", "officer").mapNotNull { bearing ->
                val r = c[bearing]?.jsonArray ?: return@mapNotNull null
                val text = r[0].jsonPrimitive.content
                val fallback = when (bearing) { "device" -> "on_device"; "cloud" -> "in_cloud"; else -> "officer" }
                Reading("$bearing-1", bearing, r.getOrNull(2)?.jsonPrimitive?.content ?: fallback, text, r[1].jsonPrimitive.content, text.isEmpty())
            }
            val fix = Decide.decide(
                readings, Rules.all.getValue(c.text("class")), spec.text("eta"), spec.text("today"),
                spec.getValue("marginDays").jsonPrimitive.int,
            )
            assertEquals(c.text("name"), c.text("status"), fix.status.name)
            assertEquals(c.text("name"), c["validUntil"]?.jsonPrimitive?.content, fix.validUntil?.let(Dates::format))
        }
    }

    @Test fun promptVersionMatchesTheWebCore() {
        assertEquals(Prompts.VERSION, Prompts.shortHash("${Prompts.SYSTEM}\n${Prompts.BASE}"))
    }
}
