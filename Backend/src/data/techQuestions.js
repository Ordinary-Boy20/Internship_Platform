// Tech practice questions for electrical students moving into software, IT and embedded roles.
// keyPoints are the expected ideas in a good answer. These are common textbook-level interview topics.
const TECH_QUESTIONS = [
    // Data structures
    { topic: "Data structures", difficulty: "easy", text: "What is the difference between an array and a linked list?",
      keyPoints: [
        { label: "Array elements sit in contiguous memory and support O(1) access by index", keywords: ["contiguous", "random access", "by index", "o(1)"] },
        { label: "Linked list insertion and deletion are cheap once you have the node", keywords: ["insert", "delete", "node", "pointer"] },
        { label: "Linked lists use extra memory for pointers and have poor cache locality", keywords: ["extra memory", "pointer", "cache", "locality"] } ] },
    { topic: "Data structures", difficulty: "medium", text: "When would you use a hash map, and what does a lookup cost?",
      keyPoints: [
        { label: "It stores key-value pairs for fast lookup by key", keywords: ["key", "value"] },
        { label: "Average lookup, insert and delete take O(1) time", keywords: ["o(1)", "constant", "average"] },
        { label: "Collisions are handled by chaining or open addressing", keywords: ["collision", "chaining", "open addressing", "probing"] } ] },
    { topic: "Data structures", difficulty: "easy", text: "Explain how binary search works and its complexity.",
      keyPoints: [
        { label: "It needs sorted input", keywords: ["sorted"] },
        { label: "It halves the search range at each step by comparing with the middle", keywords: ["half", "middle", "midpoint", "divide"] },
        { label: "Time complexity is O(log n)", keywords: ["log n", "o(log", "logarithm"] } ] },
    { topic: "Data structures", difficulty: "easy", text: "What is a stack and where is it used?",
      keyPoints: [
        { label: "A stack is last in, first out", keywords: ["lifo", "last in", "first out"] },
        { label: "Operations are push and pop", keywords: ["push", "pop"] },
        { label: "Used for function calls, undo, recursion or expression evaluation", keywords: ["function call", "undo", "recursion", "recursive", "expression"] } ] },

    // Algorithms
    { topic: "Algorithms", difficulty: "medium", text: "What is the time complexity of quicksort, and when does it get worse?",
      keyPoints: [
        { label: "Average case is O(n log n)", keywords: ["n log n", "nlogn", "n log(n)"] },
        { label: "Worst case is O(n^2), which is quadratic", keywords: ["n^2", "n2", "quadratic", "n²"] },
        { label: "A bad pivot choice, such as on already sorted input, causes the worst case", keywords: ["pivot", "sorted"] } ] },
    { topic: "Algorithms", difficulty: "hard", text: "What is dynamic programming? Give the core idea.",
      keyPoints: [
        { label: "The problem has overlapping subproblems", keywords: ["overlapping", "subproblem", "sub-problem"] },
        { label: "The optimal solution is built from optimal solutions of subproblems", keywords: ["optimal substructure", "optimal solution", "optimal"] },
        { label: "Results are stored with memoisation or tabulation so they are not recomputed", keywords: ["memo", "tabulat", "table", "store", "cache"] } ] },
    { topic: "Algorithms", difficulty: "medium", text: "How does breadth-first search differ from depth-first search?",
      keyPoints: [
        { label: "BFS explores level by level using a queue", keywords: ["queue", "level"] },
        { label: "DFS goes deep first using a stack or recursion", keywords: ["stack", "recursion", "recursive", "deep"] },
        { label: "BFS finds the shortest path in an unweighted graph", keywords: ["shortest", "unweighted"] } ] },

    // DBMS
    { topic: "DBMS", difficulty: "easy", text: "What are the ACID properties of a transaction?",
      keyPoints: [
        { label: "Atomicity: a transaction completes fully or not at all", keywords: ["atomic"] },
        { label: "Consistency: the database moves from one valid state to another", keywords: ["consisten"] },
        { label: "Isolation: concurrent transactions do not interfere", keywords: ["isolat"] },
        { label: "Durability: committed changes survive a failure", keywords: ["durab", "persist", "survive"] } ] },
    { topic: "DBMS", difficulty: "medium", text: "What is normalisation and why do it?",
      keyPoints: [
        { label: "It removes redundant data", keywords: ["redundan", "duplicate", "repeat"] },
        { label: "It prevents insert, update and delete anomalies", keywords: ["anomal"] },
        { label: "It is done through normal forms such as 1NF, 2NF and 3NF", keywords: ["1nf", "2nf", "3nf", "normal form"] } ] },
    { topic: "DBMS", difficulty: "easy", text: "What is the difference between a primary key and a foreign key?",
      keyPoints: [
        { label: "A primary key uniquely identifies each row", keywords: ["unique", "identif"] },
        { label: "A foreign key refers to a primary key in another table", keywords: ["another table", "other table", "reference", "parent"] },
        { label: "Foreign keys enforce referential integrity", keywords: ["integrity"] } ] },

    // Operating systems
    { topic: "Operating systems", difficulty: "medium", text: "What is a deadlock and what are its four necessary conditions?",
      keyPoints: [
        { label: "Mutual exclusion: a resource can be held by one process at a time", keywords: ["mutual exclusion"] },
        { label: "Hold and wait: a process holds one resource while waiting for another", keywords: ["hold and wait", "holding", "hold"] },
        { label: "No preemption: resources cannot be forcibly taken away", keywords: ["preempt"] },
        { label: "Circular wait: processes wait on each other in a cycle", keywords: ["circular wait", "circular", "cycle", "circle", "wait on each other", "waiting on each other", "waiting for each other"] } ] },
    { topic: "Operating systems", difficulty: "easy", text: "What is the difference between a process and a thread?",
      keyPoints: [
        { label: "A process has its own address space", keywords: ["own memory", "separate memory", "address space"] },
        { label: "Threads in a process share its memory", keywords: ["share", "shared"] },
        { label: "Threads are lighter to create and switch", keywords: ["lighter", "lightweight", "cheaper", "faster"] } ] },
    { topic: "Operating systems", difficulty: "hard", text: "What is virtual memory?",
      keyPoints: [
        { label: "It uses disk space as an extension of RAM", keywords: ["disk", "secondary storage", "backing store"] },
        { label: "Memory is mapped in pages through a page table", keywords: ["page table", "page"] },
        { label: "Pages are loaded on demand, and a page fault brings in a missing page", keywords: ["page fault", "demand paging", "on demand"] } ], companies: ["qualcomm"] },

    // Computer networks
    { topic: "Computer networks", difficulty: "medium", text: "Explain the TCP three-way handshake.",
      keyPoints: [
        { label: "The client sends SYN", keywords: ["syn"] },
        { label: "The server replies with SYN-ACK", keywords: ["syn-ack", "syn ack", "synack"] },
        { label: "The client completes it with ACK", keywords: ["ack"] } ] },
    { topic: "Computer networks", difficulty: "easy", text: "What is the difference between TCP and UDP?",
      keyPoints: [
        { label: "TCP is reliable and ordered, with retransmission", keywords: ["reliab", "ordered", "retransmi"] },
        { label: "UDP is connectionless and has less overhead", keywords: ["connectionless", "no handshake", "lower overhead", "faster"] },
        { label: "UDP suits streaming, voice or DNS, and TCP suits web and file transfer", keywords: ["streaming", "voice", "dns", "video", "web", "file transfer"] } ] },
    { topic: "Computer networks", difficulty: "easy", text: "What does DNS do?",
      keyPoints: [
        { label: "It translates domain names into IP addresses", keywords: ["ip address", "translat", "resolve", "name to"] },
        { label: "It works as a hierarchy of name servers", keywords: ["hierarch", "root", "nameserver", "name server"] },
        { label: "It usually runs over UDP port 53", keywords: ["53", "udp"] } ] },

    // Object-oriented programming
    { topic: "Object-oriented programming", difficulty: "easy", text: "What are the four pillars of object-oriented programming?",
      keyPoints: [
        { label: "Encapsulation hides data inside objects", keywords: ["encapsul"] },
        { label: "Inheritance reuses code from a parent class", keywords: ["inherit"] },
        { label: "Polymorphism lets one interface behave in different ways", keywords: ["polymorph"] },
        { label: "Abstraction shows only what is needed", keywords: ["abstract"] } ] },
    { topic: "Object-oriented programming", difficulty: "medium", text: "What is the difference between an abstract class and an interface?",
      keyPoints: [
        { label: "An abstract class can hold state and concrete methods", keywords: ["state", "concrete", "fields", "implementation"] },
        { label: "An interface defines a contract of method signatures", keywords: ["contract", "method signature", "signatures"] },
        { label: "A class can implement many interfaces but extend only one class", keywords: ["multiple", "many interfaces", "one class", "only one"] } ] },

    // Embedded systems (bridge from electrical)
    { topic: "Embedded systems", difficulty: "medium", text: "What is the difference between polling and interrupts?",
      keyPoints: [
        { label: "Polling checks the device again and again in a loop", keywords: ["repeatedly", "constantly", "loop", "check"] },
        { label: "An interrupt signals the CPU when an event happens", keywords: ["interrupt", "event", "signal"] },
        { label: "Interrupts save CPU time and reduce response latency", keywords: ["cpu time", "latency", "efficient", "response"] } ], companies: ["qualcomm"] },
    { topic: "Embedded systems", difficulty: "medium", text: "What is a watchdog timer for?",
      keyPoints: [
        { label: "It resets the system if the software hangs", keywords: ["reset", "hang", "stuck", "freeze"] },
        { label: "Software must kick or feed it regularly", keywords: ["kick", "feed", "refresh", "service"] },
        { label: "It improves reliability by recovering from faults", keywords: ["reliab", "recover"] } ], companies: ["qualcomm"] },
    { topic: "Embedded systems", difficulty: "medium", text: "How does UART differ from SPI?",
      keyPoints: [
        { label: "UART is asynchronous and has no shared clock line", keywords: ["asynchronous", "no clock", "without clock"] },
        { label: "SPI is synchronous and uses a clock line", keywords: ["synchronous", "clock", "sck"] },
        { label: "SPI is full duplex and faster, with a master and slave arrangement", keywords: ["full duplex", "faster", "master", "slave"] } ], companies: ["qualcomm"] },
];

module.exports = { TECH_QUESTIONS };
