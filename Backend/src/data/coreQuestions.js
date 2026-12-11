// Core electrical practice questions. Each has the points a good answer should cover.
// These are common textbook-level interview topics, not questions reported from a specific company.
const CORE_QUESTIONS = [
    // Power systems
    { topic: "Power systems", difficulty: "easy", text: "Why is high voltage used for power transmission?",
      keyPoints: [
        { label: "Lower current for the same power", keywords: ["lower current", "current is lower", "current lower", "less current", "reduces current", "current is reduced", "lower the current", "i = p/v", "p = vi", "p=vi"] },
        { label: "Lower I²R losses", keywords: ["loss", "i2r", "i²r", "i^2", "heating"] },
        { label: "Smaller conductors and lower cost", keywords: ["conductor", "cable", "copper", "cost", "thinner", "smaller wire"] },
        { label: "Reduced voltage drop", keywords: ["voltage drop", "drop"] } ] },
    { topic: "Power systems", difficulty: "easy", text: "What is the difference between active, reactive and apparent power?",
      keyPoints: [
        { label: "Active power does useful work (kW)", keywords: ["active power", "real power", "kw", "useful work", "watt"] },
        { label: "Reactive power sustains magnetic and electric fields (kVAR)", keywords: ["reactive", "kvar", "var", "magnetic field", "magnetising", "magnetizing"] },
        { label: "Apparent power is the vector sum (kVA)", keywords: ["apparent", "kva", "vector", "triangle"] },
        { label: "Power factor is P divided by S", keywords: ["power factor", "cos", "pf"] } ] },
    { topic: "Power systems", difficulty: "medium", text: "What is per-unit system and why do power engineers use it?",
      keyPoints: [
        { label: "Quantities are expressed as a fraction of a chosen base", keywords: ["base", "fraction", "normalis", "normaliz", "per unit"] },
        { label: "Simplifies calculations across voltage levels", keywords: ["simplif", "transformer", "voltage level", "easier"] },
        { label: "Makes equipment ratings easy to compare", keywords: ["compare", "comparison", "ratings"] } ] },
    { topic: "Power systems", difficulty: "medium", text: "Explain the difference between a fuse and a circuit breaker.",
      keyPoints: [
        { label: "A fuse melts once and must be replaced", keywords: ["melt", "replace", "one time", "single use"] },
        { label: "A circuit breaker can be reset and reused", keywords: ["reset", "reusable", "reclose", "re-close"] },
        { label: "A breaker interrupts fault current by opening contacts", keywords: ["contacts", "open", "interrupt"] } ] },
    { topic: "Power systems", difficulty: "hard", text: "How does a circuit breaker interrupt a high current, and why is the arc a problem?",
      keyPoints: [
        { label: "Contacts separate and an arc forms", keywords: ["arc", "contacts separate", "separat"] },
        { label: "The arc keeps current flowing and must be quenched", keywords: ["quench", "extinguish", "keeps current", "sustain"] },
        { label: "Arc is extinguished near current zero or by an insulating medium", keywords: ["current zero", "zero crossing", "sf6", "vacuum", "oil", "medium"] } ] },

    // Electrical machines
    { topic: "Electrical machines", difficulty: "medium", text: "Why is the core of a transformer laminated?",
      keyPoints: [
        { label: "Laminations reduce eddy current losses", keywords: ["eddy", "eddy current"] },
        { label: "Thin insulated sheets limit the path for circulating currents", keywords: ["thin", "insulat", "sheet", "lamination"] },
        { label: "Steel is used for low hysteresis and a good flux path", keywords: ["hysteresis", "flux", "permeab", "steel"] } ] },
    { topic: "Electrical machines", difficulty: "medium", text: "Why are transformers rated in kVA and not in kW?",
      keyPoints: [
        { label: "Copper losses depend on current", keywords: ["copper loss", "current"] },
        { label: "Iron losses depend on voltage and frequency", keywords: ["iron loss", "core loss", "voltage"] },
        { label: "The load power factor is not known in advance", keywords: ["power factor", "load"] } ] },
    { topic: "Electrical machines", difficulty: "medium", text: "Explain slip in an induction motor.",
      keyPoints: [
        { label: "Slip is the difference between synchronous speed and rotor speed", keywords: ["synchronous", "rotor speed", "difference"] },
        { label: "It is expressed as a fraction or percentage of synchronous speed", keywords: ["fraction", "percent", "%", "ns"] },
        { label: "Rotor current and torque depend on slip", keywords: ["torque", "rotor current", "induced"] } ] },
    { topic: "Electrical machines", difficulty: "medium", text: "Why does a three-phase induction motor need a starter?",
      keyPoints: [
        { label: "Starting current is several times the full-load current", keywords: ["starting current", "inrush", "times", "high current"] },
        { label: "A starter limits the current and the voltage drop in the supply", keywords: ["limit", "voltage dip", "voltage drop", "supply"] },
        { label: "A starter protects the motor and gives a suitable starting torque", keywords: ["protect", "torque", "star-delta", "dol", "soft start"] } ] },

    // Protection
    { topic: "Protection", difficulty: "hard", text: "What is differential protection and how does it protect a transformer?",
      keyPoints: [
        { label: "It compares the current entering and leaving the protected zone", keywords: ["entering", "leaving", "compare", "comparison", "in and out"] },
        { label: "Under normal conditions the difference is zero", keywords: ["zero", "balanced", "no difference"] },
        { label: "A difference means an internal fault, so the relay trips the breakers", keywords: ["internal fault", "trip", "breaker"] } ] },
    { topic: "Protection", difficulty: "medium", text: "What is earthing and why is it done?",
      keyPoints: [
        { label: "Connects equipment metal to the ground", keywords: ["connect", "ground", "earth electrode", "earth"] },
        { label: "Gives a safe path for fault current", keywords: ["fault current", "path", "safe"] },
        { label: "Keeps the equipment at a safe potential and helps protective devices operate", keywords: ["potential", "operate", "trip", "safety", "shock"] } ] },

    // Control systems
    { topic: "Control systems", difficulty: "medium", text: "What is a PID controller and what does each term do?",
      keyPoints: [
        { label: "Proportional term reacts to the present error", keywords: ["proportional", "present error", "current error"] },
        { label: "Integral term removes steady-state error", keywords: ["integral", "steady state", "steady-state", "removes offset"] },
        { label: "Derivative term reacts to the rate of change and reduces overshoot", keywords: ["derivative", "rate of change", "overshoot", "damp"] } ] },
    { topic: "Control systems", difficulty: "easy", text: "What is the difference between open-loop and closed-loop control?",
      keyPoints: [
        { label: "Closed loop uses feedback from the output", keywords: ["feedback", "measure the output", "sensor"] },
        { label: "Open loop does not check the output", keywords: ["no feedback", "does not check", "without feedback"] },
        { label: "Closed loop is more accurate and handles disturbances better", keywords: ["accura", "disturbance", "robust"] } ] },
    { topic: "Control systems", difficulty: "hard", text: "How do you decide whether a closed-loop system is stable?",
      keyPoints: [
        { label: "Look at the poles of the transfer function", keywords: ["pole", "characteristic equation"] },
        { label: "All poles must be in the left half of the s-plane", keywords: ["left half", "left-half", "negative real", "lhp"] },
        { label: "Routh-Hurwitz or Nyquist can test stability without solving the equation", keywords: ["routh", "hurwitz", "nyquist", "bode"] } ] },

    // Power electronics and analog electronics
    { topic: "Power electronics", difficulty: "medium", text: "What is the difference between a MOSFET and an IGBT?",
      keyPoints: [
        { label: "MOSFETs switch faster and suit high-frequency, lower-voltage circuits", keywords: ["fast", "high frequency", "high-frequency", "switching speed"] },
        { label: "IGBTs handle higher voltage and current with a higher switching loss", keywords: ["high voltage", "higher voltage", "high current", "igbt"] },
        { label: "Both are voltage controlled through the gate", keywords: ["gate", "voltage controlled", "voltage-controlled"] } ] },
    { topic: "Analog electronics", difficulty: "easy", text: "What is the gain of an inverting op-amp amplifier?",
      keyPoints: [
        { label: "Gain equals minus Rf divided by Rin", keywords: ["-rf", "- rf", "rf/rin", "rf / rin", "negative"] },
        { label: "Inverting input is a virtual ground because of negative feedback", keywords: ["virtual ground", "virtual short", "feedback"] } ] },
    { topic: "Analog electronics", difficulty: "medium", text: "Compare half-wave and full-wave rectifiers.",
      keyPoints: [
        { label: "Half-wave uses one half of the cycle, full-wave uses both", keywords: ["half cycle", "one half", "both half", "both halves", "both cycles"] },
        { label: "Full-wave has a higher average output and lower ripple", keywords: ["average", "ripple", "higher output"] },
        { label: "Full-wave rectifiers need a centre tap or a bridge", keywords: ["centre tap", "center tap", "bridge"] } ] },

    // Digital electronics (Qualcomm-relevant)
    { topic: "Digital electronics", difficulty: "hard", text: "What are setup time and hold time in a flip-flop?",
      keyPoints: [
        { label: "Setup time is how long the data must be stable before the clock edge", keywords: ["before the clock", "before clock", "setup"] },
        { label: "Hold time is how long the data must stay stable after the clock edge", keywords: ["after the clock", "after clock", "hold"] },
        { label: "Violations can cause wrong capture or metastability", keywords: ["metastab", "wrong", "violat"] } ], companies: ["qualcomm"] },
    { topic: "Digital electronics", difficulty: "medium", text: "Explain how a CMOS inverter works.",
      keyPoints: [
        { label: "A PMOS transistor pulls the output up", keywords: ["pmos", "p-mos", "pull up", "pull-up"] },
        { label: "An NMOS transistor pulls the output down", keywords: ["nmos", "n-mos", "pull down", "pull-down"] },
        { label: "Only one transistor conducts in steady state, so static power is low", keywords: ["static power", "one conducts", "low power", "either"] } ], companies: ["qualcomm"] },
    { topic: "Digital electronics", difficulty: "medium", text: "What is the difference between blocking and non-blocking assignments in Verilog?",
      keyPoints: [
        { label: "Blocking assignments execute in order, one after another", keywords: ["blocking", "in order", "sequential", "one after"] },
        { label: "Non-blocking assignments update together at the end of the time step", keywords: ["non-blocking", "nonblocking", "end of", "together", "scheduled"] },
        { label: "Non-blocking is used for sequential logic and blocking for combinational logic", keywords: ["sequential logic", "combinational", "flip-flop", "flip flop"] } ], companies: ["qualcomm"] },
    { topic: "Digital electronics", difficulty: "medium", text: "What is pipelining and what does it trade off?",
      keyPoints: [
        { label: "It splits work into stages so several instructions overlap", keywords: ["stage", "overlap", "several instructions"] },
        { label: "It increases throughput", keywords: ["throughput", "more instructions", "faster"] },
        { label: "Hazards and stalls can reduce the gain", keywords: ["hazard", "stall", "dependency", "branch"] } ], companies: ["qualcomm"] },
    { topic: "Digital electronics", difficulty: "medium", text: "What is the difference between SRAM and DRAM?",
      keyPoints: [
        { label: "DRAM stores each bit in a capacitor and needs refresh", keywords: ["capacitor", "refresh"] },
        { label: "SRAM uses a latch of transistors and does not need refresh", keywords: ["latch", "transistors", "no refresh", "does not need refresh"] },
        { label: "SRAM is faster and used for caches, DRAM is denser and cheaper", keywords: ["faster", "cache", "denser", "cheaper", "density"] } ], companies: ["qualcomm"] },

    // Measurement and renewables (Tata Power-relevant)
    { topic: "Measurement", difficulty: "easy", text: "What is the difference between accuracy and precision?",
      keyPoints: [
        { label: "Accuracy is how close a reading is to the true value", keywords: ["true value", "close to", "correct"] },
        { label: "Precision is how repeatable the readings are", keywords: ["repeatab", "consistent", "spread", "same result"] } ] },
    { topic: "Renewables and grid", difficulty: "hard", text: "How does a large solar plant affect grid operation?",
      keyPoints: [
        { label: "Solar output varies with sunlight, so supply is intermittent", keywords: ["intermittent", "varies", "cloud", "variable"] },
        { label: "The grid needs backup, storage or forecasting to keep frequency stable", keywords: ["frequency", "backup", "storage", "forecast", "balance"] },
        { label: "Inverters must meet grid codes for voltage and reactive power", keywords: ["inverter", "grid code", "voltage", "reactive"] } ], companies: ["tata-power"] },
    { topic: "Renewables and grid", difficulty: "medium", text: "Why does a distribution utility care about load factor?",
      keyPoints: [
        { label: "Load factor is average demand divided by peak demand", keywords: ["average", "peak", "divided"] },
        { label: "A low load factor means equipment is idle much of the time and costs more per unit", keywords: ["idle", "underutilis", "underutiliz", "cost", "per unit"] },
        { label: "It guides planning, tariffs and capacity decisions", keywords: ["planning", "tariff", "capacity"] } ], companies: ["tata-power"] },
];

module.exports = { CORE_QUESTIONS };
