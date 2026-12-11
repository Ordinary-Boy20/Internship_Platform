// Project ideas that close common gaps for core (electrical) and tech/embedded roles.
// `proves` lists the skills and topic words the project shows; the job's missing skills are matched against it.
// `references` are GitHub repositories to learn from, never to copy. A link is shown to students only if
// `npm run refs:verify` has confirmed the repository (see projectRefsVerified.json).
// `refNote` is shown when no strong open-source reference exists (better honest than a weak link).

const IDEAS = [
    {
        id: "load-flow-ieee14", track: "core", level: "Beginner", time: "1-2 weeks",
        title: "Load flow study of the IEEE 14-bus system",
        proves: ["power systems", "power system", "load flow", "power flow", "per unit", "transmission", "distribution", "grid", "MATLAB", "Python", "Newton-Raphson"],
        summary: "Solve the bus voltages and line flows of a standard test network, then check your answers against a trusted solver.",
        steps: [
            "Get the IEEE 14-bus data (bus types, loads, generation, line impedances) and convert everything to per unit.",
            "Build the admittance matrix (Ybus) and write the Newton-Raphson load flow yourself in MATLAB or Python.",
            "Run it and print bus voltages, angles, line flows and total losses. Note how many iterations it needs.",
            "Check your results against MATPOWER or pandapower on the same case, and explain any difference.",
            "Study a change: raise one load by 20 percent or take out a line, and describe what happens to voltages and losses.",
        ],
        deliver: ["Code with a README that shows the results table", "A one-page report with the Ybus idea and a voltage profile plot"],
        bullets: [
            "Implemented Newton-Raphson load flow for the IEEE 14-bus system in [MATLAB/Python], converging in [N] iterations to [tolerance].",
            "Validated bus voltages against [MATPOWER/pandapower] with a maximum error of [X]% and analysed the effect of [a load change / line outage] on losses.",
        ],
        questions: [
            "Why is Newton-Raphson preferred to Gauss-Seidel for large systems?",
            "What are slack, PV and PQ buses, and what is known at each?",
            "How did you check that your solution was correct?",
        ],
        references: [
            { repo: "MATPOWER/matpower", why: "The standard MATLAB power flow tool; its case files hold the IEEE test systems, good to check your answers against." },
            { repo: "e2nIEE/pandapower", why: "Python power system analysis with tutorials on power flow, useful to compare results." },
        ],
    },
    {
        id: "short-circuit-study", track: "core", level: "Intermediate", time: "1-2 weeks",
        title: "Short-circuit (fault) analysis of a small network",
        proves: ["fault analysis", "short circuit", "power systems", "power system", "protection", "per unit", "symmetrical components", "MATLAB", "Python", "switchgear", "circuit breaker"],
        summary: "Calculate fault currents for three-phase and line-to-ground faults, the numbers that decide breaker ratings and relay settings.",
        steps: [
            "Pick a 5-bus network with generators, transformers and lines; convert to per unit and build the positive, negative and zero sequence networks.",
            "Compute the Zbus and the three-phase fault current at each bus.",
            "Add line-to-ground, line-to-line and double line-to-ground faults using symmetrical components.",
            "Compare the highest fault current at each bus with an example breaker rating and say whether it is enough.",
            "Verify one case against pandapower's short-circuit calculation or hand calculation.",
        ],
        deliver: ["Code and a table of fault currents per bus and fault type", "A short note on how the results would be used to select breakers"],
        bullets: [
            "Computed symmetrical and unsymmetrical fault currents for a [N]-bus network using symmetrical components and Zbus in [MATLAB/Python].",
            "Compared results with [pandapower/hand calculation] within [X]% and checked breaker ratings against the maximum fault level of [Y] kA.",
        ],
        questions: [
            "Why do we use per unit in fault calculations?",
            "Which fault is usually the most severe, and when is it not the three-phase fault?",
            "What do the zero, positive and negative sequence networks represent?",
        ],
        references: [
            { repo: "e2nIEE/pandapower", why: "Includes a short-circuit calculation module following IEC 60909, a good cross-check." },
            { repo: "manuvarkey/GElectrical", why: "Open-source electrical design software for LV and MV systems; shows how fault levels feed into protection design." },
        ],
    },
    {
        id: "overcurrent-relay", track: "core", level: "Intermediate", time: "1-2 weeks",
        title: "Overcurrent relay model and coordination on a radial feeder",
        proves: ["protection", "relay", "relays", "circuit breaker", "breakers", "switchgear", "fault analysis", "MATLAB", "Simulink", "Python", "earthing"],
        summary: "Model inverse-time overcurrent relays and choose settings so the relay nearest the fault trips first and the others back it up.",
        steps: [
            "Choose a radial feeder with 3 sections and calculate the maximum and minimum fault current at each point.",
            "Implement the standard inverse-time characteristic (IEC 60255) in code and plot the curves.",
            "Select pickup current and time multiplier settings so each relay is slower than the one downstream by a fixed margin (for example 0.3 s).",
            "Simulate faults at different locations and show which relay trips and when.",
            "Check what happens at minimum fault current: does every relay still pick up?",
        ],
        deliver: ["Plots of the relay curves and the coordination chart", "A table of settings with the reason for each"],
        bullets: [
            "Modelled IEC standard inverse overcurrent relays in [MATLAB/Python] and coordinated [N] relays on a radial feeder with a [0.3] s grading margin.",
            "Verified selectivity for faults at [N] locations, with the primary relay operating in [X] s and backup in [Y] s.",
        ],
        questions: [
            "What is the grading (coordination) margin and what does it allow for?",
            "Why can an overcurrent relay struggle on a ring main or a network with generation inside it?",
            "What are the pickup setting and the time multiplier setting?",
        ],
        references: [],
        refNote: "No well-maintained open-source reference was good enough to recommend. Work from the IEC 60255-151 curve equations (they are short) and your own fault currents.",
    },
    {
        id: "transformer-diff-protection", track: "core", level: "Advanced", time: "2-3 weeks",
        title: "Transformer differential protection in Simulink",
        proves: ["transformer", "transformers", "protection", "relay", "differential", "Simulink", "MATLAB", "switchgear", "fault analysis", "electrical machines"],
        summary: "Build a differential relay for a three-phase transformer that trips for internal faults but not for inrush or external faults.",
        steps: [
            "Model a three-phase transformer with a source and a load in Simulink, with current transformers on both sides.",
            "Correct for the winding connection (for example Dyn11) and the CT ratios, then compute the differential and restraint currents.",
            "Implement a percentage-differential characteristic with a slope and a minimum pickup.",
            "Simulate an internal fault, an external fault and energisation (inrush); record whether the relay trips.",
            "Add second-harmonic restraint so inrush does not cause a false trip, and show the before and after.",
        ],
        deliver: ["The Simulink model and a results table of fault cases", "Plots of differential versus restraint current for each case"],
        bullets: [
            "Designed a percentage-differential relay for a [kVA] [Dyn11] transformer in Simulink, tripping for internal faults within [X] ms.",
            "Prevented false trips on inrush using second-harmonic restraint, verified across [N] energisation cases.",
        ],
        questions: [
            "Why does inrush look like an internal fault to a differential relay?",
            "Why do the CT connections have to compensate for the transformer's vector group?",
            "What does the restraint (bias) do?",
        ],
        references: [
            { repo: "Ahmad-M-Salameh/Transformer-Differential-Relay-Protection", why: "A small student MATLAB/Simulink project on the same topic. Read it to see one approach; it is not a polished reference." },
        ],
    },
    {
        id: "plc-scada-mini", track: "core", level: "Beginner", time: "1-2 weeks",
        title: "PLC ladder logic with a SCADA-style monitoring screen",
        proves: ["PLC", "SCADA", "automation", "control systems", "control system", "dcs", "ladder logic", "Modbus", "HMI"],
        summary: "Automate a small process (a water tank or a conveyor) in ladder logic and watch it on an HMI screen, the way a plant is run.",
        steps: [
            "Choose a process such as tank level control with a pump, level sensors and an emergency stop.",
            "Write the control in ladder logic: start and stop with latching, level-based pump control, alarms and interlocks.",
            "Simulate it with the free OpenPLC editor and runtime.",
            "Connect a simple HMI or SCADA view (for example PyScada) that shows the level and pump status and lets you start and stop.",
            "Test the faults: a stuck sensor, a pump trip, and a power loss, and show how the logic responds.",
        ],
        deliver: ["The ladder program with comments on each rung", "Screenshots or a short screen recording of the HMI", "A table of inputs, outputs and alarms"],
        bullets: [
            "Programmed a [tank level / conveyor] control in ladder logic on OpenPLC with [N] inputs, [N] outputs, interlocks and alarms.",
            "Built a SCADA/HMI view over Modbus to monitor and control the process, and tested [N] fault scenarios.",
        ],
        questions: [
            "What is the difference between a PLC, an RTU and a DCS?",
            "How does the PLC scan cycle work, and why does it matter for timing?",
            "How does SCADA talk to a PLC (for example over Modbus)?",
        ],
        references: [
            { repo: "Autonomy-Logic/openplc-runtime", why: "The current OpenPLC runtime that runs your ladder program." },
            { repo: "Autonomy-Logic/openplc-editor", why: "The editor used to write and simulate IEC 61131-3 programs." },
            { repo: "pyscada/PyScada", why: "An open-source SCADA system (Django) with Modbus support, to build the monitoring screen." },
        ],
    },
    {
        id: "induction-motor-vf", track: "core", level: "Intermediate", time: "2 weeks",
        title: "V/f speed control of an induction motor drive",
        proves: ["motor", "motors", "induction motor", "electrical machines", "slip", "torque", "drives", "vfd", "inverter", "power electronics", "Simulink", "MATLAB", "control systems"],
        summary: "Run a three-phase induction motor from an inverter and control its speed by keeping the voltage-to-frequency ratio constant.",
        steps: [
            "Model a three-phase induction motor and a PWM inverter in Simulink (SimPowerSystems / Simscape Electrical).",
            "Implement V/f control: the reference speed sets the frequency and the voltage follows in proportion, with a boost at low speed.",
            "Run speed steps and load torque steps; record speed, torque and stator current.",
            "Plot the torque-speed curves at different frequencies and explain why the curve shifts.",
            "Compare with direct-on-line starting: inrush current and starting torque.",
        ],
        deliver: ["The Simulink model and results plots", "A short explanation of slip, torque and why V/f works"],
        bullets: [
            "Simulated V/f speed control of a [kW] induction motor with a PWM inverter in Simulink, tracking speed steps with [X]% overshoot.",
            "Compared drive starting with direct-on-line, reducing starting current from [A] to [B] A.",
        ],
        questions: [
            "Why do we keep V/f constant, and what goes wrong at low frequency?",
            "What is slip and how does torque change with it?",
            "How is a VFD different from a soft starter?",
        ],
        references: [
            { repo: "agbfgakjl/induction-motor-vf-control-simulation", why: "A small MIT-licensed MATLAB/Simulink V/f control project, useful to compare your structure with." },
        ],
    },
    {
        id: "mppt-solar", track: "core", level: "Intermediate", time: "2 weeks",
        title: "Solar PV with boost converter and MPPT (perturb and observe)",
        proves: ["solar", "pv", "photovoltaic", "mppt", "dc-dc", "converter", "converters", "battery", "renewable", "renewables", "power electronics", "Simulink", "MATLAB", "microgrid"],
        summary: "Track the maximum power point of a solar panel with a boost converter as sunlight and temperature change.",
        steps: [
            "Model a PV panel (I-V and P-V curves) with irradiance and temperature as inputs.",
            "Design a boost converter: choose the inductor and capacitor from the ripple you allow, and show the equations.",
            "Implement perturb and observe MPPT that adjusts the duty cycle, and run it under changing irradiance.",
            "Measure tracking efficiency (power delivered versus the true maximum) and the steady-state ripple around the peak.",
            "Optionally try incremental conductance and compare it with perturb and observe.",
        ],
        deliver: ["The model with plots of power, voltage and duty cycle", "A table of tracking efficiency at several irradiance levels"],
        bullets: [
            "Modelled a [W] PV system with a boost converter and perturb and observe MPPT in [Simulink], reaching [X]% tracking efficiency.",
            "Designed the converter for [Y]% current ripple and tested response to irradiance steps from [G1] to [G2] W/m2.",
        ],
        questions: [
            "Why does a solar panel need MPPT? What does the P-V curve look like?",
            "How do you choose the boost inductor and capacitor?",
            "What are the weaknesses of perturb and observe, and how does incremental conductance help?",
        ],
        references: [
            { repo: "marwa-abdelkareem/4kW_PV_MPPT_Boost_Converter_MATLAB_Simulink", why: "A small public Simulink project of this exact design. It has no licence, so read it to learn and build your own." },
        ],
    },
    {
        id: "battery-soc", track: "core", level: "Advanced", time: "2-3 weeks",
        title: "Battery state-of-charge estimator (coulomb counting and Kalman filter)",
        proves: ["battery", "energy storage", "bess", "ev charging", "renewable", "microgrid", "Kalman", "MATLAB", "Python", "embedded", "measurement", "sensor"],
        summary: "Estimate how full a battery is from voltage and current, the core of a battery management system.",
        steps: [
            "Get a battery model or a public discharge dataset, and build an equivalent-circuit model (open-circuit voltage plus resistance and an RC pair).",
            "Implement coulomb counting and show how its error drifts over time.",
            "Implement an extended Kalman filter that corrects the estimate from the measured voltage.",
            "Test with noisy measurements and a wrong initial state; plot the error of both methods.",
            "State the limits: temperature, ageing and sensor accuracy.",
        ],
        deliver: ["Code with plots comparing both methods", "A short explanation of the model and the filter"],
        bullets: [
            "Estimated battery state of charge using coulomb counting and an extended Kalman filter in [MATLAB/Python], cutting the error from [A]% to [B]%.",
            "Tested robustness to sensor noise and a wrong initial state of charge across [N] discharge profiles.",
        ],
        questions: [
            "Why does coulomb counting drift, and how does the Kalman filter fix that?",
            "What is the open-circuit voltage curve and why is it used?",
            "What does a battery management system do besides estimating state of charge?",
        ],
        references: [
            { repo: "AlterWL/Battery_SOC_Estimation", why: "A widely starred MATLAB project on state of charge with a Kalman filter, a good way to check your approach." },
        ],
    },
    {
        id: "smart-energy-meter", track: "core", level: "Intermediate", time: "2 weeks",
        title: "ESP32 smart energy meter with a web dashboard",
        proves: ["ESP32", "embedded", "microcontroller", "sensor", "sensors", "measurement", "instrumentation", "energy meter", "metering", "power factor", "Arduino", "C++", "adc", "calibration", "wireless", "IoT"],
        summary: "Measure voltage, current, power and energy with an ESP32 and show it live, including a calibration against a known meter.",
        steps: [
            "Choose sensors: a voltage transformer or divider module and a current transformer or Hall sensor. Build only with safe low-voltage loads unless supervised.",
            "Read the ADC at a fixed sampling rate and compute RMS voltage and current, real and apparent power, and power factor.",
            "Calibrate against a reference meter and report the error.",
            "Accumulate energy (kWh) and store it so it survives a restart.",
            "Send the readings over Wi-Fi (for example MQTT or a small web page) and plot them live.",
        ],
        deliver: ["Firmware, a wiring diagram and the dashboard", "A calibration table that shows measured versus reference values and the error"],
        bullets: [
            "Built an ESP32 energy meter measuring [V], [I], power factor and energy, with RMS computed from [N] samples per cycle.",
            "Calibrated against a reference meter to within [X]% error and streamed live data to a web dashboard over [Wi-Fi/MQTT].",
        ],
        questions: [
            "How do you get RMS values from sampled signals, and why does the sampling rate matter?",
            "What is the difference between real, reactive and apparent power?",
            "How did you calibrate the sensors and what limits the accuracy?",
        ],
        references: [
            { repo: "openenergymonitor/EmonLib", why: "A well-known Arduino/ESP library for energy monitoring; read how it computes RMS and power." },
        ],
    },
    {
        id: "pid-dc-motor", track: "core", level: "Beginner", time: "1-2 weeks",
        title: "PID speed control of a DC motor",
        proves: ["pid", "control systems", "control system", "controller", "feedback", "Arduino", "embedded", "microcontroller", "MATLAB", "motor", "automation", "ESP32", "pwm"],
        summary: "Control the speed of a small DC motor with a PID controller and tune it using a model of the motor.",
        steps: [
            "Build the setup: a DC motor with an encoder, a motor driver and an Arduino or ESP32 that reads speed and outputs PWM.",
            "Identify the motor: apply a step and fit a first-order model (gain and time constant).",
            "Tune a PID controller on the model in MATLAB, then try it on the real motor.",
            "Record the step response: rise time, overshoot and steady-state error, before and after tuning.",
            "Add anti-windup and test a load disturbance.",
        ],
        deliver: ["Firmware and the MATLAB tuning script", "Step-response plots for several gain choices"],
        bullets: [
            "Implemented PID speed control of a DC motor on an [Arduino/ESP32], reducing overshoot to [X]% and settling time to [Y] s.",
            "Identified a first-order motor model and tuned the controller in MATLAB before testing on hardware.",
        ],
        questions: [
            "What do the P, I and D terms each do?",
            "What is integral windup and how did you handle it?",
            "How did you choose your gains?",
        ],
        references: [
            { repo: "br3ttb/Arduino-PID-Library", why: "The most used Arduino PID library; reading its code shows a practical, anti-windup-aware implementation." },
        ],
    },
    {
        id: "uart-verilog", track: "tech", level: "Beginner", time: "1 week",
        title: "UART transmitter and receiver in Verilog with a testbench",
        proves: ["Verilog", "digital", "RTL", "uart", "FPGA", "logic design", "verification", "VLSI", "SystemVerilog", "synthesis", "flip-flop"],
        summary: "Design a UART in hardware description language and prove it works with a self-checking testbench.",
        steps: [
            "Write the specification: baud rate, 8N1 frame, clock frequency, and the baud-rate divider.",
            "Design the transmitter as a small state machine (idle, start, data bits, stop).",
            "Design the receiver with oversampling and a state machine that finds the start bit and samples the middle of each bit.",
            "Write a testbench that sends random bytes through both modules in a loop and checks them automatically.",
            "Synthesise it for an FPGA board, or at least with the open-source Yosys tool, and report the resource use.",
        ],
        deliver: ["RTL and testbench with simulation waveforms", "A README with the state diagrams and the synthesis report"],
        bullets: [
            "Designed a UART transmitter and receiver in Verilog (8N1, [baud]) with a self-checking testbench passing [N] random frames.",
            "Synthesised the design for [FPGA/Yosys], using [N] LUTs at [X] MHz.",
        ],
        questions: [
            "How does the receiver find the middle of each bit and why does it oversample?",
            "How would you test it so you trust it?",
            "What happens if the two sides have slightly different baud rates?",
        ],
        references: [
            { repo: "ben-marshall/uart", why: "A small MIT-licensed UART in Verilog; compare its structure with yours." },
            { repo: "WangXuan95/FPGA-UART", why: "UART receiver, transmitter and a UART-to-AXI-stream bridge with clear documentation." },
        ],
    },
    {
        id: "async-fifo", track: "tech", level: "Intermediate", time: "1-2 weeks",
        title: "Asynchronous FIFO with clock-domain crossing",
        proves: ["Verilog", "SystemVerilog", "RTL", "digital", "flip-flop", "timing", "static timing", "VLSI", "ASIC", "FPGA", "verification", "logic design", "synthesis", "cmos"],
        summary: "Pass data safely between two clocks, a classic interview topic for VLSI and chip design roles.",
        steps: [
            "Understand metastability and why a signal crossing clock domains needs a synchroniser.",
            "Design the FIFO memory with write and read pointers in Gray code, so only one bit changes at a time.",
            "Add two-flop synchronisers for the pointers and derive the full and empty flags.",
            "Write a testbench with two unrelated clock speeds (fast write, slow read and the reverse) and a scoreboard that checks data order.",
            "Test the corner cases: full, empty, and simultaneous read and write.",
        ],
        deliver: ["RTL, testbench and waveforms", "A note explaining why Gray code and synchronisers are used"],
        bullets: [
            "Designed a [depth]x[width] asynchronous FIFO in Verilog with Gray-coded pointers and two-flop synchronisers.",
            "Verified with a scoreboard across [N] clock-ratio combinations including full, empty and simultaneous access.",
        ],
        questions: [
            "What is metastability and how does a synchroniser reduce the risk?",
            "Why Gray code for the pointers?",
            "How do you decide the FIFO depth for a given write and read rate?",
        ],
        references: [
            { repo: "dpretet/async_fifo", why: "A well-tested dual-clock asynchronous FIFO in Verilog, with a testbench you can read after writing your own." },
        ],
    },
    {
        id: "riscv-core", track: "tech", level: "Advanced", time: "3-4 weeks",
        title: "A small RISC-V (RV32I) processor in Verilog",
        proves: ["Verilog", "RTL", "digital", "SoC", "VLSI", "ASIC", "FPGA", "verification", "logic design", "SystemVerilog", "synthesis", "timing", "computer architecture", "cmos"],
        summary: "Build a working processor that runs real instructions, the project that impresses chip companies most.",
        steps: [
            "Read the RV32I base instruction set and list the instruction formats.",
            "Build a single-cycle core: program counter, register file, ALU, immediate generator, control and data memory.",
            "Test every instruction with small assembly programs, then run a loop and a factorial program.",
            "Turn it into a 5-stage pipeline with forwarding and a stall for load-use hazards.",
            "Compare cycles per instruction and the longest path between the single-cycle and pipelined versions.",
        ],
        deliver: ["RTL, testbench and test programs", "A block diagram and a hazard table"],
        bullets: [
            "Designed an RV32I processor in Verilog, first single-cycle and then a 5-stage pipeline with forwarding and hazard stalls.",
            "Verified against [N] instruction tests and programs, improving throughput from [A] to [B] instructions per cycle.",
        ],
        questions: [
            "What are data hazards and how do forwarding and stalls solve them?",
            "Why is a pipelined processor faster if each instruction still takes several cycles?",
            "How did you verify that every instruction works?",
        ],
        references: [
            { repo: "kagandikmen/V-FRONT", why: "A small MIT-licensed educational RV32I core, easier to read than larger projects." },
        ],
    },
    {
        id: "rtos-sensor-logger", track: "tech", level: "Intermediate", time: "2 weeks",
        title: "Multi-task sensor logger with FreeRTOS (I2C, SPI, UART)",
        proves: ["RTOS", "FreeRTOS", "I2C", "SPI", "UART", "firmware", "embedded", "embedded c", "microcontroller", "microcontrollers", "ESP32", "STM32", "device driver", "C", "Linux"],
        summary: "Read sensors over I2C and SPI in separate tasks, share data safely, and log it over UART, the pattern used in real firmware.",
        steps: [
            "Pick a board (ESP32 or STM32) and two sensors, one on I2C and one on SPI, plus a UART console.",
            "Create one FreeRTOS task per job: read sensor A, read sensor B, and log.",
            "Pass readings between tasks with a queue, and protect any shared resource with a mutex.",
            "Add a watchdog and handle a sensor that stops answering, without freezing the others.",
            "Measure task timing and stack use, and report how much headroom you have.",
        ],
        deliver: ["Firmware with a README and a wiring diagram", "A table of task priorities and periods with the reason for each"],
        bullets: [
            "Developed multi-task firmware on [ESP32/STM32] with FreeRTOS reading [I2C] and [SPI] sensors and logging over UART, using queues and a mutex.",
            "Added a watchdog and fault handling, keeping [N] tasks running when a sensor failed, with [X]% stack headroom.",
        ],
        questions: [
            "Why use queues instead of global variables between tasks?",
            "What is priority inversion and how does a mutex with priority inheritance help?",
            "How do I2C and SPI differ, and when would you choose each?",
        ],
        references: [
            { repo: "FreeRTOS/FreeRTOS-Kernel", why: "The official FreeRTOS kernel (MIT licensed), the source of truth for task, queue and mutex behaviour." },
            { repo: "espressif/esp-idf", why: "Espressif's official ESP32 framework, with examples for FreeRTOS, I2C, SPI and UART." },
        ],
    },
    {
        id: "rest-api-docker", track: "tech", level: "Intermediate", time: "2 weeks",
        title: "Authenticated REST API with tests, Docker and CI",
        proves: ["Node.js", "Express", "REST APIs", "MongoDB", "SQL", "Docker", "Git", "AWS", "Linux", "testing", "Python", "Django"],
        summary: "Show you can ship a backend the way teams do: secure login, tests, a container and an automatic check on every push.",
        steps: [
            "Design a small API (for example a task or expense tracker) with users, login by token and role checks.",
            "Add input validation, error handling and rate limiting.",
            "Write automated tests for the main routes, including failure cases such as a wrong password and another user's data.",
            "Package it with a Dockerfile and a compose file that starts the API and its database together.",
            "Add a GitHub Actions workflow that runs the tests on every push, and deploy it to a free host.",
        ],
        deliver: ["A GitHub repository with a clear README and API docs", "A live link and a passing test badge"],
        bullets: [
            "Built a REST API in [Node.js/Express] with JWT authentication, role-based access and [N] automated tests running in CI on every push.",
            "Containerised the service and database with Docker Compose and deployed it to [host], handling [N] concurrent requests in a load test.",
        ],
        questions: [
            "How does token authentication work and where would you store the token?",
            "How do you test that one user cannot read another user's data?",
            "What does a Dockerfile do and why use it?",
        ],
        references: [
            { repo: "realworld-apps/realworld", why: "A shared specification for a full backend and frontend app, with many implementations to compare." },
            { repo: "goldbergyoni/nodebestpractices", why: "A large, maintained checklist of Node.js practices on structure, errors, security and testing." },
            { repo: "docker/awesome-compose", why: "Docker's official Compose examples for common stacks." },
        ],
    },
    {
        id: "linux-shell-c", track: "tech", level: "Intermediate", time: "2 weeks",
        title: "A small Unix shell in C",
        proves: ["C", "Linux", "operating systems", "operating system", "threads", "multithreading", "concurrency", "kernel", "Embedded C", "Git", "OOP"],
        summary: "Write a shell that runs programs, handles pipes and redirection and manages jobs, to learn how an operating system really works.",
        steps: [
            "Read a line, split it into words and run a command with fork and exec, then wait for it.",
            "Add built-in commands such as cd and exit, which have to run in the shell itself.",
            "Add input and output redirection and pipes between two or more commands.",
            "Add background jobs and handle Ctrl-C correctly with signals.",
            "Check for memory leaks and errors with Valgrind and write tests with a shell script.",
        ],
        deliver: ["Source code with a Makefile and README", "A test script that runs the main cases"],
        bullets: [
            "Implemented a Unix shell in C supporting pipes, redirection, background jobs and signal handling using fork, exec and pipe.",
            "Verified with [N] scripted tests and Valgrind showing no memory leaks.",
        ],
        questions: [
            "Why must cd be a built-in rather than an external program?",
            "What happens, step by step, when you run ls | wc?",
            "What is a zombie process and how do you avoid it?",
        ],
        references: [
            { repo: "codecrafters-io/build-your-own-x", why: "A famous collection of tutorials for rebuilding tools from scratch, including shells, databases and more." },
        ],
    },
];

const { ELECTRICAL_IDEAS } = require("./projectIdeasElectrical");
const { DATA_IDEAS } = require("./projectIdeasData");

module.exports = { IDEAS: [...IDEAS, ...ELECTRICAL_IDEAS, ...DATA_IDEAS] };
