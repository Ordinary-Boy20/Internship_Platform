// The career tracks. Questions come from data/tracks/content/<track>-<module>.txt and, for company
// papers, from the database.
const link = (title, url) => ({ title, url });

const TRACKS = [
    {
        key: "data-analyst",
        name: "Data Analyst",
        blurb: "The Accenture campus test from past papers, then the skills a data analyst is interviewed on.",
        groups: [
            {
                name: "Accenture test",
                about: "Built from past papers. The answers were not published by Accenture, so treat them as a study aid.",
                modules: [
                    { key: "common-apps", name: "Common applications and MS Office" },
                    { key: "pseudocode", name: "Pseudocode and SQL MCQs" },
                    { key: "networking-cloud", name: "Networking, security and cloud" },
                    { key: "computer-science", name: "Computer science fundamentals" },
                    { key: "sql-lab", name: "SQL lab: write and run queries", type: "sql" },
                    { key: "coding", name: "Coding problems", type: "code" },
                    { key: "games", name: "Game-based round", type: "games" },
                ],
            },
            {
                name: "Core skills",
                modules: [
                    { key: "sql", name: "SQL", links: [link("SQLBolt interactive lessons", "https://sqlbolt.com/"), link("PostgreSQL tutorial", "https://www.postgresql.org/docs/current/tutorial.html")] },
                    { key: "statistics", name: "Statistics", links: [link("Khan Academy: statistics and probability", "https://www.khanacademy.org/math/statistics-probability")] },
                    { key: "excel-powerbi", name: "Excel and Power BI", links: [link("Microsoft Learn: Power BI training", "https://learn.microsoft.com/en-us/training/powerplatform/power-bi"), link("Excel help and learning", "https://support.microsoft.com/en-us/excel")] },
                    { key: "python", name: "Python for data", links: [link("pandas: getting started", "https://pandas.pydata.org/docs/getting_started/index.html")] },
                ],
            },
        ],
        tests: [
            {
                key: "accenture-mock", name: "Accenture mock test", minutes: 45,
                about: "45 questions in the four MCQ sections. The split and time are an estimate from the papers.",
                sections: [["common-apps", 7], ["pseudocode", 10], ["networking-cloud", 14], ["computer-science", 14]],
            },
            {
                key: "analyst-core", name: "Data analyst core test", minutes: 20,
                sections: [["sql", 8], ["statistics", 5], ["excel-powerbi", 4], ["python", 3]],
            },
        ],
        projects: [
            "Sales dashboard: clean a retail dataset, model it in Power BI, and answer five business questions on one page.",
            "Customer churn study: explore with pandas, compare groups with a significance test, and write what the company should do.",
            "SQL case study: design tables for a food delivery app, load sample data, and write ten reports including a ranking with window functions.",
        ],
    },
    {
        key: "embedded",
        name: "Embedded Systems Engineer",
        blurb: "Eight modules from C to RTOS and embedded Linux, with code-reading questions, interview answers and a project each.",
        groups: [
            {
                name: "STM32 course for the Nucleo-F446RE",
                about: "Register-level lessons from the first blink to FreeRTOS, about 12 weeks. Each has a task for your board.",
                modules: [
                    { key: "stm32", name: "STM32: basics to job ready", links: [
                        link("Register programming playlist (ControllersTech, English)", "https://www.youtube.com/playlist?list=PLfIJKC1ud8ghc4eFhI84z_3p3Ap2MCMV-"),
                        link("STM32F446 reference manual RM0390 (ST)", "https://www.st.com/resource/en/reference_manual/rm0390-stm32f446xx-advanced-armbased-32bit-mcus-stmicroelectronics.pdf"),
                    ] },
                ],
            },
            {
                name: "Modules, in study order",
                modules: [
                    { key: "c", name: "Embedded C", links: [link("C reference", "https://en.cppreference.com/w/c")], project: "Write a ring buffer and a command parser in C, with tests you can run on a PC." },
                    { key: "electronics", name: "Electronics basics", links: [link("SparkFun tutorials", "https://learn.sparkfun.com/tutorials")], project: "Drive a 12 V relay from a 3.3 V pin with a transistor, and justify every component value." },
                    { key: "microcontrollers", name: "Microcontrollers and memory", links: [link("Arm developer documentation", "https://developer.arm.com/documentation")], project: "Blink an LED by writing registers directly, with your own startup code and linker script." },
                    { key: "peripherals", name: "Peripherals and interrupts", links: [link("SparkFun: processor interrupts", "https://learn.sparkfun.com/tutorials/processor-interrupts-with-arduino"), link("Wokwi online simulator", "https://wokwi.com/")], project: "Debounced button, PWM dimming and a UART console using timer and interrupts, with no delay() calls." },
                    { key: "protocols", name: "Communication protocols", links: [link("NXP I2C specification (UM10204)", "https://www.nxp.com/docs/en/user-guide/UM10204.pdf"), link("SparkFun: I2C", "https://learn.sparkfun.com/tutorials/i2c"), link("SparkFun: SPI", "https://learn.sparkfun.com/tutorials/serial-peripheral-interface-spi")], project: "Read a sensor over I2C from its datasheet and log it over UART, handling a missing device cleanly." },
                    { key: "rtos", name: "RTOS", links: [link("FreeRTOS documentation", "https://docs.freertos.org/")], project: "Sensor, display and logger tasks in FreeRTOS joined by queues, with a mutex on the shared bus." },
                    { key: "linux", name: "Embedded Linux", links: [link("Bootlin training material", "https://bootlin.com/training/embedded-linux/"), link("Linux driver API", "https://kernel.org/doc/html/latest/driver-api/index.html")], project: "Build a minimal Linux image for a board or QEMU and add a small character driver." },
                    { key: "debugging", name: "Debugging and testing", links: [link("GDB documentation", "https://sourceware.org/gdb/documentation/")], project: "Cause a HardFault or segmentation fault on purpose and write up how you traced it." },
                ],
            },
            {
                name: "Company prep packs",
                about: "Practice questions for the Internship tracker. Qualcomm and Honeywell follow topics from interview reports; the others are built from the job listing or branch basics, because no reports were found. None are real company questions.",
                modules: [
                    { key: "honeywell", name: "Honeywell interview pack", links: [link("Honeywell careers", "https://careers.honeywell.com")], project: "Record a one-minute introduction and a two-minute project talk, and play them back to check that they are clear." },
                    { key: "qualcomm", name: "Qualcomm interview pack", links: [link("Qualcomm careers", "https://www.qualcomm.com/company/careers")], project: "Explain your best project in two minutes, then answer five follow-up questions on it out loud." },
                    { key: "nxp", name: "NXP interview pack", project: "Write one peripheral driver from the reference manual and explain every register you set." },
                    { key: "bosch", name: "Bosch power electronics pack", project: "Design a buck converter on paper or in a simulator and explain each component value." },
                    { key: "synopsys", name: "Synopsys digital design pack", project: "Write and simulate a sequence detector in Verilog, then explain its timing." },
                    { key: "startups", name: "Smaller Hyderabad firms pack", project: "Build a data logger and explain it in one minute to a non-engineer." },
                    { key: "govlabs", name: "Government labs pack", project: "Summarise your academic project on one page, with its result and limits." },
                ],
            },
        ],
        tests: [
            {
                key: "embedded-written", name: "Embedded written test", minutes: 30,
                about: "30 questions across all eight modules.",
                sections: [["c", 8], ["electronics", 3], ["microcontrollers", 4], ["peripherals", 4], ["protocols", 4], ["rtos", 4], ["linux", 2], ["debugging", 1]],
            },
        ],
    },
    {
        key: "electrical",
        name: "Core Electrical",
        blurb: "The electrical subjects asked in core company tests and interviews, taught with worked examples, with a roadmap for GATE and public sector jobs.",
        groups: [
            {
                name: "Foundations",
                modules: [
                    { key: "network-theory", name: "Network theory" },
                    { key: "signals-systems", name: "Signals and systems" },
                    { key: "electromagnetics", name: "Electromagnetics" },
                    { key: "measurements", name: "Measurements" },
                ],
            },
            {
                name: "Power",
                modules: [
                    { key: "machines", name: "Electrical machines" },
                    { key: "power-systems", name: "Power systems" },
                    { key: "protection", name: "Protection and switchgear" },
                    { key: "power-electronics", name: "Power electronics" },
                    { key: "renewables", name: "Renewable energy and grid" },
                ],
            },
            {
                name: "Electronics and control",
                modules: [
                    { key: "analog", name: "Analog electronics" },
                    { key: "digital", name: "Digital electronics" },
                    { key: "microprocessors", name: "Microprocessors" },
                    { key: "control", name: "Control systems" },
                ],
            },
        ],
        tests: [
            {
                key: "network-written", name: "Network theory test", minutes: 25,
                about: "15 questions from the subject.",
                sections: [["network-theory", 15]],
            },
            {
                key: "core-mixed", name: "Core electrical mixed test", minutes: 45,
                about: "39 questions, three from each subject.",
                sections: [["network-theory", 3], ["signals-systems", 3], ["electromagnetics", 3], ["measurements", 3], ["machines", 3], ["power-systems", 3], ["protection", 3], ["power-electronics", 3], ["renewables", 3], ["analog", 3], ["digital", 3], ["microprocessors", 3], ["control", 3]],
            },
        ],
        projects: [],
    },
];

module.exports = { TRACKS };
