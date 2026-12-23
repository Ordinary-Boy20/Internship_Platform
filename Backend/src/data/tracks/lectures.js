// Lectures from the IIT Madras BS (Electronic Systems) "Embedded C Programming" playlist, attached to the embedded
// lessons they support. Videos belong to the channel and are only embedded from YouTube.
// `core` lectures are worth everyone's time; the rest are shown folded. `at` lists the lessons, as module/lesson.
// Each has one question to answer from memory afterwards. The questions are ours, not from the lecture.
// Playlist: https://www.youtube.com/playlist?list=PLUQpHm_JtukII_8U9pucV61MX2YE2CSUt
const BOARD = "The lecture uses a Nucleo-C031C6 board. On your F446RE the LED is also PA5, but the port clock is switched on in a different register (AHB1ENR, not IOPENR) and the base addresses differ. Follow the method and take the register names from this app's STM32 lessons.";

const lecture = (number, id, title, minutes, core, at, question, answer, note) => ({ number, id, title, minutes, core, at, question, answer, note });

const LECTURES = [
    lecture(1, "3cqu_xnuPnw", "Introduction to embedded systems and embedded C", 35, false, ["stm32/setup", "microcontrollers/mcu-mpu"],
        "What makes a system embedded, and which limits does that put on your code?",
        "It is a computer built into a product to do a fixed job. Expect little RAM and flash, a limited power budget, timing deadlines, and no person nearby to restart it."),
    lecture(5, "6KVgKWnGqJA", "Basics of embedded C", 28, false, ["c/integers"],
        "Why declare a lookup table const in firmware?",
        "The linker can then keep it in flash instead of using RAM, and the compiler rejects code that tries to change it."),
    lecture(7, "_KwtU1EzPS0", "Memory management", 33, true, ["c/memory"],
        "Why do many firmware projects avoid malloc after start-up?",
        "Repeated allocation can fragment the heap, the time it takes varies, and there is often no good way to recover when it fails. Static buffers or fixed-size pools are predictable."),
    lecture(8, "WhGOuV5VsV4", "Bit manipulation", 38, true, ["c/bits"],
        "Write one line that sets bits 5 and 4 of reg to 01 and leaves the other bits alone.",
        "reg = (reg & ~(3u << 4)) | (1u << 4); Clear the two-bit field first, then OR in the new value."),
    lecture(9, "D8-wnzT6MQQ", "Three ways to blink an LED", 46, true, ["stm32/registers", "peripherals/gpio"],
        "On your F446RE, what must be switched on before PA5 will work, and what do you see if you forget?",
        "The GPIOA clock: bit 0 (GPIOAEN) of RCC->AHB1ENR. Without it, writes to the GPIOA registers have no effect. The LED stays off and no error is reported.", BOARD),
    lecture(10, "A4a18iJ48oE", "GPIO in a microcontroller", 33, true, ["stm32/gpio-out", "peripherals/gpio"],
        "A button connects a pin to ground. Which pull resistor do you enable, and what does the pin read when pressed?",
        "A pull-up, so the pin reads 1 when the button is open. Pressed, it reads 0."),
    lecture(11, "SE3_88-sN7A", "GPIO usage", 23, false, ["stm32/gpio-in", "peripherals/gpio"],
        "Why can one button press count as several, and how do you fix it in software?",
        "The contacts bounce for a few milliseconds. Sample the pin regularly and accept a new state only after it has been stable for about 20 ms."),
    lecture(12, "RbrNDDwNhPk", "Serial communication with UART", 24, true, ["stm32/uart", "protocols/uart"],
        "At 115200 baud with 8 data bits, no parity and 1 stop bit, how long does one byte take?",
        "10 bits are sent, counting the start and stop bits. 10 / 115200 is about 87 microseconds."),
    lecture(13, "JeioUM7OGXQ", "Reading datasheets", 22, false, ["electronics/datasheet"],
        "Do you design to the absolute maximum ratings or the recommended operating conditions?",
        "The recommended operating conditions. The absolute maximum ratings are limits beyond which the part may be damaged; it is not promised to work there."),
    lecture(14, "76fR60p294g", "Analog to digital conversion", 37, true, ["stm32/adc", "peripherals/adc"],
        "A 12-bit ADC with a 3.3 V reference reads 2048. What is the voltage, and how big is one step?",
        "2048 x 3.3 / 4096 = 1.65 V. One step is 3.3 / 4096, about 0.8 mV."),
    lecture(15, "dTwtdY0tocE", "Pulse width modulation", 23, true, ["stm32/pwm", "peripherals/timers-pwm"],
        "A timer counts at 1 MHz. Which ARR and CCR values give 1 kHz PWM at 25% duty?",
        "1 kHz needs 1000 counts, so ARR = 999. 25% of 1000 is CCR = 250."),
    lecture(16, "yjVw0hwQsBc", "Clocking and frequency control", 46, true, ["stm32/clocks", "microcontrollers/clocks-wdt"],
        "Why not always run the processor at its highest clock speed?",
        "Power use rises with frequency, and flash needs more wait states, so the gain is smaller than it looks. Choose the lowest speed that meets the deadlines, or run fast and then sleep."),
    lecture(17, "rox5q8nYz4E", "Timers", 16, true, ["stm32/timers", "peripherals/timers-pwm"],
        "The timer clock is 84 MHz. Give PSC and ARR values for an interrupt every 10 ms.",
        "PSC = 8399 divides by 8400 and gives 10 kHz. ARR = 99 counts 100 ticks, which is 10 ms. Other pairs work too."),
    lecture(20, "njpQ5BNDl4c", "Serial communication: UART, I2C and SPI", 38, true, ["stm32/i2c", "protocols/choose-proto"],
        "You have six slow sensors and few free pins. I2C or SPI, and why?",
        "I2C, if the sensors have different addresses: all six share two wires with pull-ups. SPI is faster but needs three shared wires plus a chip select each, so nine pins."),
    lecture(24, "flQAM6jxLJE", "Compilation and cross compilation", 60, false, ["c/linker"],
        "Name the four steps from a C file to a program, and what each one produces.",
        "The preprocessor gives expanded C, the compiler gives assembly, the assembler gives an object file, and the linker joins object files into the final ELF file."),
    lecture(25, "YzP-RHp3B4k", "Linking", 33, false, ["c/linker"],
        "Where does the start value of an initialised global variable live, and how does it reach RAM?",
        "It is stored in flash. The startup code copies the .data section from flash to RAM and fills .bss with zeros before main runs."),
    lecture(27, "Behxy9LRrjI", "Interrupts and exceptions", 13, true, ["stm32/exti", "peripherals/interrupts"],
        "Why keep an interrupt handler short, and where does the rest of the work go?",
        "While it runs, interrupts of the same or lower priority wait. Clear the flag, save the data and set a flag or queue an item; the main loop or a task does the rest."),
    lecture(33, "o8SAeVTCE18", "Real time operating system basics", 19, false, ["rtos/why-rtos"],
        "What is the difference between hard and soft real time?",
        "In hard real time a missed deadline is a failure, as in an airbag. In soft real time a late result only lowers quality, as in audio or video playback."),
    lecture(35, "qxy3ZqZgj6U", "Tasks in an RTOS", 25, true, ["stm32/rtos-tasks", "rtos/tasks"],
        "What must the kernel keep for each task so that it can pause and resume it?",
        "The task's registers and stack pointer. The registers are saved on the task's own stack, and a task control block holds the stack pointer, state and priority."),
    lecture(36, "Yx59nJOqcTg", "Scheduling in an RTOS", 19, true, ["stm32/rtos-tasks", "rtos/tasks"],
        "A low priority task is running when a high priority task becomes ready. What happens with preemptive scheduling?",
        "The high priority task runs at once. The low priority task continues only when the other one blocks or finishes."),
    lecture(37, "fFmcyIX5YZc", "Communication and synchronisation", 31, true, ["stm32/rtos-ipc", "rtos/sync"],
        "When do you use a mutex, and when a binary semaphore?",
        "A mutex protects a shared resource: the task that takes it gives it back, and FreeRTOS adds priority inheritance. A binary semaphore signals an event, for example from an interrupt to a task."),
    lecture(38, "70sN4ZE2BSc", "Interrupts in an RTOS", 19, false, ["stm32/rtos-ipc", "rtos/queues"],
        "Why does FreeRTOS have separate functions ending in FromISR?",
        "An interrupt handler must never block. These versions return at once and report whether a higher priority task was woken, so the handler can ask for a context switch as it ends."),
    lecture(40, "N2rTOGrM7zM", "Direct memory access (DMA)", 18, false, ["stm32/dma", "microcontrollers/power-dma"],
        "DMA fills a circular buffer from the ADC without stopping. How do you process the data safely?",
        "Use the half-transfer and transfer-complete interrupts, and always process the half that DMA is not writing to."),
    lecture(45, "08zu6ZX4XMU", "Debugging and testing tools", 33, false, ["stm32/debug", "debugging/testing"],
        "A variable is being overwritten and you do not know by what. Which debugger feature finds it?",
        "A data watchpoint on its address. The processor stops when that address is written, and the call stack shows where."),
];

const withLectures = (track, module, lessons) => (track !== "embedded" ? lessons : lessons.map((lesson) => {
    const lectures = LECTURES.filter((l) => l.at.includes(`${module}/${lesson.id}`)).map(({ at, ...shown }) => shown);
    return lectures.length ? { ...lesson, lectures } : lesson;
}));

module.exports = { LECTURES, withLectures };
