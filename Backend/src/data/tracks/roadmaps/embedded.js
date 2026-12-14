// The mentor path for the embedded track. Follows a career roadmap for firmware roles:
// eight stages in order, each with what to learn and the evidence that shows you have learnt it.
// `module` links a topic to a section of the track; topics without one have no lesson yet.
// Week counts are estimates for about 10 hours of study a week.

const topic = (id, text, module) => ({ id, text, module });
const proof = (id, text) => ({ id, text });

module.exports = {
    method: [
        "Find your level first: take the Embedded test and note the sections you lose marks in.",
        "Read the lesson or datasheet section, then close it and explain it aloud.",
        "Predict what code or a signal will do before you run or measure it. A wrong guess shows the gap.",
        "Build it yourself from an empty file. Copying a working example teaches very little.",
        "Break it on purpose, then find the fault with the debugger instead of guessing.",
        "Move on only when you can tick the proof for the stage. Write what you learnt in a Git README.",
    ],
    weekly: [
        "Two sessions on concepts (lessons, video, datasheet)",
        "Three sessions on the board or writing code",
        "One session on practice questions and saying answers aloud",
        "Commit to Git every day you work, starting in week 1",
    ],
    hardware: [
        "An STM32 development board with an on-board debugger, such as a Nucleo board",
        "A USB logic analyser and a multimeter",
        "A breadboard, jumper wires and a few I2C and SPI sensor modules",
        "No board yet? Stage 1 needs only a PC with GCC, and the Wokwi simulator covers some boards",
    ],
    stages: [
        {
            id: "s1",
            title: "Embedded C",
            priority: "Critical",
            weeks: "3 to 4",
            why: "Every interview starts here, and every later stage is written in it.",
            topics: [
                topic("s1-pointers", "Pointers, arrays and strings", "c"),
                topic("s1-structs", "Structures, unions and padding", "c"),
                topic("s1-bits", "Bit manipulation", "c"),
                topic("s1-qualifiers", "volatile, const and static", "c"),
                topic("s1-funcptr", "Function pointers and state machines", "c"),
                topic("s1-memory", "Memory layout, linker and startup basics", "c"),
            ],
            build: "A ring buffer and a command parser in C, with tests you run on a PC.",
            proof: [
                proof("s1-p1", "I can write register-style C modules split into .c and .h files"),
                proof("s1-p2", "I can explain where each variable lives in memory"),
                proof("s1-p3", "I can say which code is safe to share with an interrupt, and why"),
            ],
        },
        {
            id: "s2",
            title: "ARM Cortex-M and STM32",
            priority: "Critical",
            weeks: "4 to 5",
            why: "This is the move from using libraries to controlling the chip.",
            topics: [
                topic("s2-arch", "Cortex-M basics and the memory map", "stm32"),
                topic("s2-gpio", "Registers and GPIO", "stm32"),
                topic("s2-clocks", "Clock tree", "stm32"),
                topic("s2-nvic", "Interrupts and the NVIC", "stm32"),
                topic("s2-timers", "Timers and PWM", "stm32"),
                topic("s2-adc", "ADC", "stm32"),
            ],
            build: "Blink, button interrupt, timer PWM and ADC reading, written from the reference manual's registers.",
            proof: [
                proof("s2-p1", "I brought up an STM32 board myself"),
                proof("s2-p2", "I drove peripherals without relying only on high-level libraries"),
            ],
        },
        {
            id: "s3",
            title: "UART, I2C, SPI, then CAN",
            priority: "Critical",
            weeks: "3 to 4",
            why: "Firmware spends its life talking to other chips, and interviewers ask you to compare these.",
            topics: [
                topic("s3-uart", "UART framing and baud rate", "stm32"),
                topic("s3-i2c", "I2C addressing, acknowledge and pull-ups", "stm32"),
                topic("s3-spi", "SPI modes and chip select", "stm32"),
                topic("s3-can", "CAN identifiers and arbitration", "stm32"),
                topic("s3-datasheet", "Reading timing diagrams and datasheets", "electronics"),
            ],
            build: "Read a real sensor over I2C and another over SPI, and send the values over UART.",
            proof: [
                proof("s3-p1", "I connected real devices and captured their traffic with a logic analyser"),
                proof("s3-p2", "I can explain every bit in a capture"),
            ],
        },
        {
            id: "s4",
            title: "DMA and driver design",
            priority: "High",
            weeks: "3",
            why: "Good drivers do not block the processor and do not hide errors.",
            topics: [
                topic("s4-dma", "DMA transfers and buffers", "stm32"),
                topic("s4-driver", "Driver interface and hardware abstraction", "stm32"),
                topic("s4-errors", "Error handling and timeouts", "stm32"),
            ],
            build: "Sample with ADC, timer and DMA, and stream the data to a PC without blocking.",
            proof: [
                proof("s4-p1", "I built drivers I could reuse in another project"),
                proof("s4-p2", "My data acquisition keeps running without blocking waits"),
            ],
        },
        {
            id: "s5",
            title: "FreeRTOS",
            priority: "High",
            weeks: "3 to 4",
            why: "Most larger firmware is several tasks, and the bugs between them are what gets asked.",
            topics: [
                topic("s5-tasks", "Tasks, priorities and scheduling", "stm32"),
                topic("s5-queues", "Queues and notifications", "stm32"),
                topic("s5-locks", "Semaphores and mutexes", "stm32"),
                topic("s5-races", "Race conditions and priority inversion", "stm32"),
            ],
            build: "Separate tasks for sensing, filtering, communication and fault handling, joined by queues.",
            proof: [
                proof("s5-p1", "I built a multi-task application"),
                proof("s5-p2", "I can defend each task's priority and synchronisation choice"),
            ],
        },
        {
            id: "s6",
            title: "Debugging and workflow",
            priority: "High",
            weeks: "2, and practise all along",
            why: "Start this in week 1. It is how you get unstuck in every other stage.",
            topics: [
                topic("s6-gdb", "GDB with SWD or JTAG: breakpoints and watchpoints", "debugging"),
                topic("s6-faults", "Finding the cause of a hard fault", "debugging"),
                topic("s6-build", "GCC, Make or CMake from the command line", "c"),
                topic("s6-git", "Git with a clean history"),
                topic("s6-test", "Unit tests for firmware logic"),
            ],
            build: "Move one project to a command-line build with tests, then plant a bug and hunt it down.",
            proof: [
                proof("s6-p1", "I debugged a real fault and can tell the story"),
                proof("s6-p2", "My project builds from the command line, with Git history and test results"),
            ],
        },
        {
            id: "s7",
            title: "Embedded Linux",
            priority: "Specialise",
            weeks: "4 to 6",
            why: "Only if you target Linux or platform roles. Finish stages 1 to 6 first.",
            topics: [
                topic("s7-basics", "Boot process, processes and the shell", "linux"),
                topic("s7-drivers", "A simple character driver", "linux"),
            ],
            build: "A small Linux application, later a character driver with a test program.",
            proof: [
                proof("s7-p1", "I built and ran an application on a Linux board"),
                proof("s7-p2", "I wrote a simple character driver"),
            ],
        },
        {
            id: "s8",
            title: "One specialisation",
            priority: "Specialise",
            weeks: "open",
            why: "Pick one that your target company asks for. Do not try them all.",
            topics: [
                topic("s8-zephyr", "Zephyr"),
                topic("s8-autosar", "AUTOSAR concepts"),
                topic("s8-network", "Wi-Fi or Bluetooth networking"),
                topic("s8-boot", "Bootloaders"),
            ],
            build: "One focused demonstration in the area you chose.",
            proof: [proof("s8-p1", "I can show and explain one specialisation project")],
        },
    ],
    projects: [
        {
            id: "p1",
            title: "STM32 data acquisition and signal monitor",
            after: "stages 1 to 4",
            build: "Sample analogue inputs with ADC, timer and DMA, stream to a PC dashboard, add trigger detection and calibration.",
            deliver: [
                proof("p1-d1", "Block diagram and firmware architecture"),
                proof("p1-d2", "Sampling rate and resolution calculations"),
                proof("p1-d3", "Oscilloscope or logic analyser captures and repeatable tests"),
                proof("p1-d4", "README and a short demo video"),
            ],
        },
        {
            id: "p2",
            title: "FreeRTOS monitoring node",
            after: "stages 5 and 6",
            build: "Tasks for acquisition, filtering, communication, logging and faults, using queues, mutexes and a watchdog.",
            deliver: [
                proof("p2-d1", "Task diagram with priority and queue reasons"),
                proof("p2-d2", "Timing, latency, memory and stack measurements"),
                proof("p2-d3", "Fault-injection tests"),
                proof("p2-d4", "A clean Git repository"),
            ],
        },
        {
            id: "p3",
            title: "Your own STM32 board and drivers",
            after: "project 2",
            build: "A two-layer KiCad board with regulator, SWD, USB-UART and sensor headers, then drivers and bring-up.",
            deliver: [
                proof("p3-d1", "Schematic, layout, bill of materials and fabrication files"),
                proof("p3-d2", "Bring-up checklist and test logs"),
                proof("p3-d3", "Driver API notes"),
                proof("p3-d4", "Photos and measured waveforms"),
            ],
        },
    ],
    companies: [
        ["Qualcomm", "C/C++, memory, data structures, ARM and SoC basics, RTOS, Linux, drivers", "JTAG, scripting, performance and power debugging"],
        ["Texas Instruments", "Embedded C, bare metal and RTOS, UART, I2C, SPI, CAN, drivers, datasheets", "Board bring-up, logic analyser, Python test automation"],
        ["NXP", "C, ARM or RISC-V basics, low-level drivers, memory and boot flow", "DMA, GDB, CMake, Git, Zephyr, CI"],
        ["Infineon", "C/C++, MCU architecture, interrupts, timers, ADC and PWM, RTOS", "CAN, AUTOSAR and functional safety awareness"],
        ["Bosch, Aptiv", "Embedded C, microcontrollers, CAN and LIN, RTOS, state machines, testing", "AUTOSAR, diagnostics, MATLAB/Simulink"],
        ["Intel, NVIDIA, AMD", "C/C++, computer architecture, OS, memory and concurrency, Linux", "Boot process, drivers, scripting, performance"],
        ["Honeywell, Siemens", "C/C++, RTOS, interfaces, testing, version control, system debugging", "MATLAB/Simulink, safety and industrial communication"],
    ],
};
