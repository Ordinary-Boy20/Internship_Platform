// Model answers, keyed by exact question text. Shown to a student only after they answer,
// so practice stays honest. Written as a clear spoken interview answer, not a textbook page.
const MODEL_ANSWERS = {
    // ---------- Core: power systems ----------
    "Why is high voltage used for power transmission?":
        "For a given power, P = VI, so raising the voltage lowers the current. Line loss is I²R, so halving the current cuts the loss to a quarter. Lower current also means less voltage drop along the line and thinner, cheaper conductors. The trade-off is that higher voltage needs more insulation, taller towers and bigger clearances, so the voltage level is chosen by balancing loss savings against insulation cost.",
    "What is the difference between active, reactive and apparent power?":
        "Active power, P in kW, does useful work such as turning a motor shaft or heating. Reactive power, Q in kVAR, flows back and forth to build the magnetic and electric fields in inductors and capacitors; it does no net work but still loads the lines. Apparent power, S in kVA, is their vector sum, S² = P² + Q². Power factor is P divided by S. A low power factor means more current for the same useful power, so plants add capacitors to correct it.",
    "What is per-unit system and why do power engineers use it?":
        "In the per-unit system each quantity is divided by a chosen base value, so 1.05 per unit voltage means 5% above base. You pick one base power for the whole system and a base voltage for each zone, which makes a transformer's impedance the same on both sides and removes turns ratios from the calculation. Machine impedances also fall in narrow ranges in per unit, so it is easy to compare equipment of different sizes and spot wrong data.",
    "Explain the difference between a fuse and a circuit breaker.":
        "A fuse is a metal link that melts when the current exceeds its rating, which breaks the circuit; it works once and must be replaced. A circuit breaker opens its contacts through a trip mechanism or a relay and can be reset and reused. Breakers can be operated remotely, coordinated with relays and used for normal switching as well as protection. Fuses are cheap and very fast for small circuits, while breakers suit higher ratings and systems that need control.",
    "How does a circuit breaker interrupt a high current, and why is the arc a problem?":
        "When the contacts separate under load, the gap ionises and an arc forms, so current keeps flowing through hot plasma and can damage the contacts. To interrupt, the breaker must cool the arc and rebuild the dielectric strength of the gap faster than the system voltage rises across it. In AC the current passes through zero twice a cycle, and the breaker extinguishes the arc at a current zero using a medium such as SF6 gas, vacuum, oil or an air blast. If recovery is too slow, the arc restrikes.",

    // ---------- Core: electrical machines ----------
    "Why is the core of a transformer laminated?":
        "A changing flux induces eddy currents in the core itself, and these waste energy as heat. Building the core from thin silicon steel sheets insulated from each other breaks up the current paths, and eddy current loss falls roughly with the square of the sheet thickness. Silicon steel is used because it has high permeability and low hysteresis loss, so the flux has an easy path and core loss stays low.",
    "Why are transformers rated in kVA and not in kW?":
        "A transformer's rating is set by its losses and heating. Copper loss depends on current and iron loss depends on voltage and frequency, and neither depends on the power factor of the load. The manufacturer cannot know what power factor the connected load will have, so the rating is given in volt-amperes, which fixes the voltage and current the transformer can carry safely.",
    "Explain slip in an induction motor.":
        "Slip is the difference between the synchronous speed of the rotating field and the rotor speed, expressed as a fraction of synchronous speed: s = (Ns − Nr) / Ns. The rotor must turn slower than the field so that the field cuts the rotor conductors and induces current. At synchronous speed there would be no induced current and so no torque. At full load slip is usually a few percent, and in the normal running range torque rises with slip.",
    "Why does a three-phase induction motor need a starter?":
        "At standstill the slip is 1, so the rotor behaves like a short-circuited transformer secondary and a motor started directly on line draws roughly five to eight times its full-load current. That inrush causes a voltage dip that disturbs other loads and stresses the windings. A starter limits it: a star-delta starter cuts the phase voltage to 1/√3 at start, and soft starters or drives ramp the voltage up. Starters also include overload protection.",

    // ---------- Core: protection ----------
    "What is differential protection and how does it protect a transformer?":
        "Differential protection compares the current entering and leaving the protected zone using current transformers on both sides. For a transformer, the CT ratios and connections are chosen so that under normal load or an external fault the secondary currents balance and no current flows through the relay. An internal fault upsets the balance, the difference flows through the relay, and it trips the breakers on both sides. Percentage bias and harmonic restraint prevent false trips from CT mismatch and magnetising inrush.",
    "What is earthing and why is it done?":
        "Earthing connects the metal bodies of equipment, and the system neutral, to the ground through electrodes. If insulation fails, fault current flows to earth through a low-resistance path instead of through a person, which prevents electric shock. The large fault current also makes fuses, breakers or earth-leakage devices operate quickly. Earthing keeps voltages at a stable, safe level and helps protect against lightning surges.",

    // ---------- Core: control systems ----------
    "What is a PID controller and what does each term do?":
        "A PID controller acts on the error between the setpoint and the measured output. The proportional term responds to the present error and reacts quickly, but leaves a steady-state offset. The integral term adds up past error and removes that offset, but too much of it causes overshoot and oscillation. The derivative term responds to how fast the error is changing, which damps the response and reduces overshoot, though it amplifies noise. Tuning balances speed, overshoot and stability.",
    "What is the difference between open-loop and closed-loop control?":
        "An open-loop system applies an input without measuring the result, like a toaster on a timer, so it cannot correct for disturbances or changes in the system. A closed-loop system measures the output with a sensor and feeds it back to compare with the setpoint, then adjusts the input to reduce the error, like a thermostat. Closed loop is more accurate and handles disturbances better, but it is more complex and can become unstable if badly designed.",
    "How do you decide whether a closed-loop system is stable?":
        "A linear closed-loop system is stable if every pole of the closed-loop transfer function, that is every root of the characteristic equation, lies in the left half of the s-plane. A pole in the right half gives a response that grows without limit. The Routh-Hurwitz criterion checks this from the equation's coefficients without solving it. Nyquist and Bode plots also give gain and phase margins, which show how close the system is to instability.",

    // ---------- Core: power electronics and analog ----------
    "What is the difference between a MOSFET and an IGBT?":
        "Both are voltage-controlled switches driven through an insulated gate. A MOSFET switches very fast with low switching loss, so it suits high-frequency, lower-voltage designs such as switch-mode power supplies and DC-DC converters. An IGBT combines a MOSFET gate with a bipolar output stage, giving lower conduction loss at high voltage and current, so it is used in motor drives, inverters and traction. It switches more slowly and has a tail current, which raises switching loss.",
    "What is the gain of an inverting op-amp amplifier?":
        "The gain is minus Rf divided by Rin. Negative feedback forces both inputs to the same voltage, and since the non-inverting input is grounded, the inverting input sits at a virtual ground. The input current Vin over Rin therefore flows through Rf, because the op-amp draws almost no input current, which gives Vout = −(Rf/Rin) × Vin. The minus sign means the output is 180 degrees out of phase with the input.",
    "Compare half-wave and full-wave rectifiers.":
        "A half-wave rectifier passes only one half of each AC cycle, so the output pulses with an average of about 0.318 times the peak and a large ripple at the supply frequency. A full-wave rectifier uses both halves, with either a centre-tapped transformer and two diodes or a four-diode bridge. Its average output is about 0.636 times the peak, the ripple frequency doubles and the ripple is smaller, so it is easier to filter and uses the transformer better.",

    // ---------- Core: digital electronics ----------
    "What are setup time and hold time in a flip-flop?":
        "Setup time is the minimum time the data input must be stable before the active clock edge, and hold time is the minimum time it must stay stable after the edge, for the flip-flop to capture it correctly. A setup violation usually means the logic path is too slow for the clock frequency. A hold violation means the data changed too soon after the edge, often because of a very short path or clock skew. Either can capture a wrong value or make the flip-flop go metastable.",
    "Explain how a CMOS inverter works.":
        "A CMOS inverter has a PMOS transistor connected to the supply and an NMOS transistor connected to ground, with their gates joined as the input. When the input is high, the NMOS turns on and pulls the output low while the PMOS is off. When the input is low, the PMOS turns on and pulls the output high while the NMOS is off. In either steady state one transistor is off, so almost no static current flows, and power is mainly used while switching.",
    "What is the difference between blocking and non-blocking assignments in Verilog?":
        "A blocking assignment, written with =, executes immediately and in order, so later statements in the block see the new value. A non-blocking assignment, written with <=, evaluates the right-hand side at once but updates the left-hand side at the end of the time step, so all updates happen together. Use non-blocking assignments in clocked always blocks for sequential logic, which models flip-flops correctly and avoids race conditions, and blocking assignments for combinational logic.",
    "What is pipelining and what does it trade off?":
        "Pipelining splits instruction execution into stages, such as fetch, decode, execute, memory and write-back, so a new instruction can start every cycle while earlier ones are in later stages. This raises throughput towards one instruction per cycle, although each instruction still takes several cycles. The trade-offs are hazards: data dependencies, branches and resource conflicts can force stalls or flushes, and the extra pipeline registers add area and some latency.",
    "What is the difference between SRAM and DRAM?":
        "DRAM stores each bit as charge on a small capacitor with one transistor, so it is dense and cheap, but the charge leaks and must be refreshed regularly. SRAM stores each bit in a latch of about six transistors, so it keeps data without refresh while powered and is much faster, but it takes more area and costs more per bit. That is why SRAM is used for caches and registers and DRAM for main memory.",

    // ---------- Core: measurement and grid ----------
    "What is the difference between accuracy and precision?":
        "Accuracy is how close a measurement is to the true value. Precision is how close repeated measurements are to each other. A meter with a calibration offset can give very consistent readings that are all wrong, which is precise but not accurate. Calibration improves accuracy, while reducing noise and random error improves precision.",
    "How does a large solar plant affect grid operation?":
        "Solar output depends on sunlight, so it varies with clouds and falls to zero at night. That makes supply intermittent, and the grid must balance it with forecasting, flexible generation, storage or demand response to keep frequency stable. Solar inverters have no rotating inertia, so frequency can change faster after a disturbance. Grid codes therefore require plants to ride through faults and to support voltage by supplying or absorbing reactive power.",
    "Why does a distribution utility care about load factor?":
        "Load factor is average demand divided by peak demand over a period. A utility has to build its network for the peak, so with a low load factor much of that capacity sits idle and the fixed cost per unit sold rises. A higher load factor means the assets are used better and supply is cheaper per unit. That is why utilities use time-of-day tariffs and demand charges to flatten the load curve, and why load factor guides capacity planning.",

    // ---------- Tech: data structures ----------
    "What is the difference between an array and a linked list?":
        "An array stores elements in contiguous memory, so any element can be reached by index in O(1) time and it is cache friendly. Inserting or deleting in the middle means shifting elements, which is O(n). A linked list stores nodes joined by pointers, so inserting or deleting at a known node is O(1) and it grows easily, but reaching a position is O(n), each node uses extra memory for its pointer, and scattered nodes give poor cache locality.",
    "When would you use a hash map, and what does a lookup cost?":
        "A hash map stores key-value pairs and uses a hash function to turn a key into a bucket index, so lookups, inserts and deletes take O(1) time on average. Collisions, when two keys land in the same bucket, are handled by chaining or by open addressing with probing, and the table is resized when it gets too full. The worst case is O(n) if many keys collide. Use it whenever you need fast lookup by key, such as counting frequencies or caching results.",
    "Explain how binary search works and its complexity.":
        "Binary search works on sorted data. Compare the target with the middle element. If it matches, you are done; if the target is smaller, search the left half, otherwise the right half. Each step halves the range, so it takes O(log n) time and O(1) extra space when written as a loop. The common mistakes are off-by-one errors in the bounds and overflow when computing the middle index.",
    "What is a stack and where is it used?":
        "A stack is last in, first out: push adds an item on top and pop removes the top item, both in O(1) time. It is used for the function call stack and recursion, undo features, checking balanced brackets, evaluating expressions and depth-first search. It can be built on an array or a linked list.",

    // ---------- Tech: algorithms ----------
    "What is the time complexity of quicksort, and when does it get worse?":
        "Quicksort picks a pivot, partitions the array so smaller elements go left and larger go right, then sorts each side recursively. When the partitions are reasonably balanced it runs in O(n log n) time, and it sorts in place with good cache behaviour. With a bad pivot, such as always taking the first element of an already sorted array, the partitions are lopsided and it degrades to O(n²). Random or median-of-three pivots avoid this in practice.",
    "What is dynamic programming? Give the core idea.":
        "Dynamic programming solves problems that have overlapping subproblems and optimal substructure, meaning the best answer is built from best answers to smaller subproblems. Instead of solving the same subproblem again and again, it stores each result, either top-down with memoisation or bottom-up in a table. For example, naive recursive Fibonacci is exponential, but storing each value makes it O(n). The work is in defining the state, the recurrence and the base cases.",
    "How does breadth-first search differ from depth-first search?":
        "Breadth-first search explores a graph level by level using a queue, visiting all neighbours before going deeper, so it finds the shortest path in an unweighted graph. Depth-first search goes as deep as possible along one path before backtracking, using a stack or recursion, and suits cycle detection, topological sorting and finding connected components. Both take O(V + E) time; BFS usually needs more memory on wide graphs.",

    // ---------- Tech: DBMS ----------
    "What are the ACID properties of a transaction?":
        "Atomicity means a transaction completes fully or not at all. Consistency means it takes the database from one valid state to another, keeping every constraint. Isolation means concurrent transactions do not see each other's partial work, as if they ran one after another. Durability means that once a transaction commits, its changes survive a crash, usually thanks to a log. A bank transfer is the classic example: the debit and the credit happen together or not at all.",
    "What is normalisation and why do it?":
        "Normalisation organises tables to remove redundant data and the insert, update and delete anomalies that redundancy causes. First normal form needs atomic values; second normal form removes columns that depend on only part of a composite key; third normal form removes columns that depend on other non-key columns. The result is smaller, consistent tables joined by keys. In read-heavy systems some denormalisation is done on purpose for speed.",
    "What is the difference between a primary key and a foreign key?":
        "A primary key uniquely identifies each row in a table and cannot be null, and a table has only one. A foreign key is a column that refers to the primary key of another table, linking the two, for example an orders table whose customer_id points to the customers table. Foreign keys enforce referential integrity, so you cannot add an order for a customer who does not exist.",

    // ---------- Tech: operating systems ----------
    "What is a deadlock and what are its four necessary conditions?":
        "A deadlock is when a set of processes each wait for a resource held by another, so none of them can continue. All four conditions must hold: mutual exclusion, where a resource can be held by only one process; hold and wait, where a process holds one resource while waiting for another; no preemption, where resources cannot be taken away; and circular wait, where the processes wait on each other in a cycle. Breaking any one of them, for example by always requesting resources in a fixed order, prevents deadlock.",
    "What is the difference between a process and a thread?":
        "A process is a running program with its own address space, files and resources, isolated from other processes. A thread is a unit of execution inside a process; threads of the same process share its memory but each has its own stack and registers. Threads are cheaper to create and switch, and they communicate easily through shared memory, but that sharing needs locks to avoid race conditions, and one crashing thread can bring down the whole process.",
    "What is virtual memory?":
        "Virtual memory gives each process its own large address space, which can be bigger than physical RAM, by using disk as backing store. Memory is split into pages, and a page table maps virtual pages to physical frames, with the TLB caching recent translations. Pages are loaded on demand: touching a page that is not in RAM causes a page fault, and the operating system loads it, evicting another page if needed. It also isolates processes from each other. Too much paging leads to thrashing.",

    // ---------- Tech: computer networks ----------
    "Explain the TCP three-way handshake.":
        "TCP opens a connection with a three-way handshake. The client sends a SYN with its initial sequence number. The server replies with a SYN-ACK, which acknowledges the client's number and carries the server's own. The client then sends an ACK, and the connection is established. This synchronises the sequence numbers on both sides so data can be delivered reliably and in order.",
    "What is the difference between TCP and UDP?":
        "TCP is connection-oriented and reliable: it uses a handshake, sequence numbers, acknowledgements and retransmission so data arrives complete and in order, plus flow and congestion control. UDP is connectionless and sends independent datagrams with no delivery guarantee, so it has less overhead and lower latency. TCP suits web pages, email and file transfer; UDP suits live video, voice calls, games and DNS, where speed matters more than perfect delivery.",
    "What does DNS do?":
        "DNS translates human-readable domain names into IP addresses. A resolver first checks its cache. If the answer is not there, it asks a root server, which points to the top-level domain server, such as the one for .com, which in turn points to the domain's authoritative name server that returns the address. The answer is cached for its time-to-live. DNS mostly runs over UDP port 53, switching to TCP for large responses and zone transfers.",

    // ---------- Tech: object-oriented programming ----------
    "What are the four pillars of object-oriented programming?":
        "Encapsulation bundles data with the methods that work on it and hides the internal details behind a public interface. Abstraction exposes only what the user needs, such as a draw method without showing how drawing works. Inheritance lets a class reuse and extend the behaviour of a parent class. Polymorphism lets one interface behave differently for different types, through method overriding at runtime or overloading at compile time.",
    "What is the difference between an abstract class and an interface?":
        "An abstract class can have fields, constructors, and both abstract and fully implemented methods, and a class can extend only one. An interface defines a contract of method signatures that implementing classes must provide, and a class can implement many interfaces. Use an abstract class to share common code among closely related classes, and an interface to describe a capability that unrelated classes can share. In modern Java, interfaces can also have default methods.",

    // ---------- Tech: embedded systems ----------
    "What is the difference between polling and interrupts?":
        "With polling, the CPU checks a device's status again and again in a loop, which is simple but wastes CPU time and can miss short events. With interrupts, the device signals the CPU when an event happens; the CPU pauses its current work, runs an interrupt service routine and then carries on. Interrupts give faster response and let the CPU sleep to save power, but the service routine must be short and shared data needs care. Polling can still suit very frequent or very simple events.",
    "What is a watchdog timer for?":
        "A watchdog timer is a hardware counter that resets the microcontroller if the software does not refresh it, or kick it, within a set time. When the program runs normally, the main loop kicks it regularly. If the program hangs in an endless loop or crashes, the kicks stop, the timer runs out and the system resets itself. This lets unattended devices recover from faults without anyone stepping in, which improves reliability.",
    "How does UART differ from SPI?":
        "UART is asynchronous: there is no shared clock, so both sides agree on a baud rate, and each byte is framed with start and stop bits on separate transmit and receive lines between two devices. SPI is synchronous: the master drives a clock line, with MOSI, MISO and a chip-select line per slave, so it is full duplex and much faster, but it needs more wires and has no built-in acknowledgement. UART suits debugging and modules like GPS; SPI suits sensors, displays and flash memory.",
};

module.exports = { MODEL_ANSWERS };
