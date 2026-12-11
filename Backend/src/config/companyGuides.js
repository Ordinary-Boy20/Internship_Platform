// Preparation guides for the target companies. These describe what the company does and what is worth
// preparing, in general terms. Selection rounds change every year, so the guide says to confirm
// the actual process from the Training and Placement Cell notice. No past questions are claimed.
const COMPANY_GUIDES = {
    "tata-power": {
        about: "Tata Power is an Indian power company working across generation, transmission, distribution and renewable energy such as solar and wind.",
        focusTopics: [
            { track: "core", topic: "Power systems" }, { track: "core", topic: "Protection" }, { track: "core", topic: "Electrical machines" },
            { track: "core", topic: "Renewables and grid" }, { track: "core", topic: "Control systems" }, { track: "core", topic: "Measurement" },
        ],
        rounds: [
            "Online test: aptitude plus electrical technical questions (common for campus drives).",
            "Technical interview: power systems, machines, protection and your projects.",
            "HR interview: motivation, willingness to work at plants or substations, teamwork.",
        ],
        showOnResume: ["MATLAB or Simulink power system or machine projects", "Protection or relay studies", "Solar or grid-connected inverter work", "Internship or industrial visit at a plant or substation", "Any SCADA or PLC exposure"],
        tips: [
            "Be ready to draw and explain a single-line diagram of a substation.",
            "Know the basics of faults, relays, circuit breakers and transformers well, not just their names.",
            "Read about the company's renewable energy projects so your answer to \"why us\" is specific.",
            "Expect questions on safety, because utilities care about it.",
        ],
    },
    qualcomm: {
        about: "Qualcomm designs chips and wireless technology used in phones, cars and connected devices.",
        focusTopics: [
            { track: "core", topic: "Digital electronics" }, { track: "core", topic: "Analog electronics" }, { track: "tech", topic: "Embedded systems" },
            { track: "tech", topic: "Data structures" }, { track: "tech", topic: "Algorithms" }, { track: "tech", topic: "Computer networks" },
        ],
        rounds: [
            "Online test: aptitude, technical (digital and analog or computer science) and often coding.",
            "Technical interviews: digital design or embedded and coding, plus your projects.",
            "HR interview: motivation, teamwork and learning ability.",
        ],
        showOnResume: ["Verilog or VHDL projects", "FPGA or microcontroller projects (STM32, ARM)", "C or C++ coding", "Digital design: FSMs, FIFOs, timing", "Communication basics: UART, SPI, I2C, wireless"],
        tips: [
            "Practise coding in C or C++ and be ready to explain your solution out loud.",
            "Know setup and hold time, metastability, CMOS basics and FSM design.",
            "Explain each project line by line: what you built, why, and what you would change.",
            "Brush up basic data structures and algorithms. Most technical rounds use them.",
        ],
    },
};

module.exports = { COMPANY_GUIDES };
