// Words in a job description that point to a practice topic. Matching is whole-word and case-insensitive.
// Used to tell the student which topics to practise for a job.
const JOB_TOPIC_TERMS = {
    "Power systems": ["power system", "power systems", "load flow", "power flow", "fault analysis", "short circuit", "transmission", "distribution", "substation", "switchyard", "grid", "per unit", "power factor", "reactive power", "ferranti", "corona", "skin effect", "load flow study"],
    "Electrical machines": ["transformer", "transformers", "motor", "motors", "induction motor", "generator", "generators", "alternator", "electrical machines", "synchronous", "slip", "starter", "torque"],
    "Protection": ["protection", "relay", "relays", "circuit breaker", "breakers", "switchgear", "earthing", "grounding", "fault", "faults", "differential"],
    "Control systems": ["control system", "control systems", "pid", "feedback", "controller", "scada", "plc", "automation", "dcs"],
    "Power electronics": ["power electronics", "inverter", "inverters", "converter", "converters", "rectifier", "mosfet", "igbt", "dc-dc", "smps", "drives", "vfd"],
    "Analog electronics": ["analog", "op-amp", "op amp", "amplifier", "amplifiers", "adc", "dac", "signal conditioning", "pcb", "circuit design"],
    "Digital electronics": ["digital", "rtl", "verilog", "vhdl", "systemverilog", "fpga", "asic", "cmos", "vlsi", "timing", "static timing", "sta", "flip-flop", "logic design", "synthesis", "verification", "soc"],
    "Measurement": ["measurement", "instrumentation", "metering", "energy meter", "calibration", "sensor", "sensors", "ct", "pt"],
    "Renewables and grid": ["renewable", "renewables", "solar", "pv", "photovoltaic", "wind", "battery", "energy storage", "bess", "ev charging", "microgrid", "smart grid"],
    "Data structures": ["data structures", "arrays", "linked list", "trees", "hash", "graphs", "stack", "queue"],
    "Algorithms": ["algorithms", "algorithm", "problem solving", "problem-solving", "dsa", "dynamic programming", "complexity", "competitive programming", "sorting", "coding", "programming", "programming fundamentals"],
    "DBMS": ["dbms", "rdbms", "database", "databases", "mongodb", "nosql", "normalization"],
    "Operating systems": ["operating system", "operating systems", "linux", "unix", "kernel", "threads", "multithreading", "concurrency", "rtos", "yocto", "buildroot"],
    "Computer networks": ["networking", "networks", "tcp", "tcp/ip", "http", "protocols", "5g", "lte", "wireless", "modem", "ethernet", "cloud", "aws", "azure", "dns", "api", "apis"],
    "Object-oriented programming": ["oop", "object oriented", "object-oriented", "java", "c++", "design patterns", "classes"],
    "Embedded systems": ["embedded", "embedded c", "microcontroller", "microcontrollers", "mcu", "mcus", "firmware", "arm", "cortex", "cortex-m", "uart", "spi", "i2c", "can bus", "arduino", "stm32", "freertos", "rtos", "bare metal", "bootloader", "device driver", "drivers"],
    "SQL": ["sql", "mysql", "postgresql", "postgres", "t-sql", "queries", "query", "joins", "window functions", "oracle", "bigquery", "snowflake"],
    "Statistics": ["statistics", "statistical", "hypothesis", "hypothesis testing", "a/b test", "a/b tests", "a/b testing", "regression", "probability", "confidence interval", "p-value", "forecasting"],
    "Data analysis": ["data analysis", "data analyst", "data analytics", "analytics", "data cleaning", "data wrangling", "eda", "python", "pandas", "numpy", "insights", "data visualization", "data visualisation", "reporting", "kpi", "kpis", "machine learning"],
    "Excel and BI": ["excel", "ms excel", "advanced excel", "power bi", "powerbi", "tableau", "looker", "dashboard", "dashboards", "pivot", "pivot tables", "vlookup", "xlookup", "business intelligence", "bi tools", "dax", "power query"],
};

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const termRegex = (term) => new RegExp(`(?<![a-z0-9+#])${escapeRegex(term)}(?![a-z0-9+#])`, "gi");

const TOPIC_MATCHERS = Object.entries(JOB_TOPIC_TERMS).map(([topic, terms]) => ({
    topic,
    terms: terms.map((term) => ({ term, regex: termRegex(term) })),
}));

// Returns [{ topic, hits, terms }] for topics the text mentions, most mentioned first.
function findJobTopics(text) {
    const haystack = String(text || "");
    return TOPIC_MATCHERS.map(({ topic, terms }) => {
        const found = terms
            .map(({ term, regex }) => ({ term, count: (haystack.match(regex) || []).length }))
            .filter((t) => t.count > 0);
        return { topic, hits: found.reduce((sum, t) => sum + t.count, 0), terms: found.map((t) => t.term) };
    })
        .filter((t) => t.hits > 0)
        .sort((a, b) => b.hits - a.hits);
}

module.exports = { JOB_TOPIC_TERMS, findJobTopics };
