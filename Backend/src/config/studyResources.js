// Where to study each topic. Every link was checked to load (December 2026); books are listed by
// title so they cannot break. Kinds: course, article, book, practice.
const STUDY_RESOURCES = {
    // ---------- Core (electrical) ----------
    "Power systems": [
        { kind: "article", title: "Electrical4U: power system articles", url: "https://www.electrical4u.com/power-system/" },
        { kind: "article", title: "Per-unit system (Wikipedia)", url: "https://en.wikipedia.org/wiki/Per-unit_system" },
        { kind: "course", title: "NPTEL: search for \"Power System Analysis\"", url: "https://nptel.ac.in/courses" },
        { kind: "book", title: "Modern Power System Analysis, D. P. Kothari and I. J. Nagrath" },
    ],
    "Electrical machines": [
        { kind: "article", title: "Electrical4U: transformers", url: "https://www.electrical4u.com/electrical-engineering-articles/transformer/" },
        { kind: "article", title: "Electrical4U: induction motors", url: "https://www.electrical4u.com/induction-motor-types-of-induction-motor/" },
        { kind: "course", title: "NPTEL: search for \"Electrical Machines\"", url: "https://nptel.ac.in/courses" },
        { kind: "book", title: "Electric Machines, D. P. Kothari and I. J. Nagrath" },
    ],
    "Protection": [
        { kind: "article", title: "Electrical4U: protection system in power system", url: "https://www.electrical4u.com/protection-system-in-power-system/" },
        { kind: "article", title: "Electrical4U: differential protection of transformers", url: "https://www.electrical4u.com/differential-protection-of-transformer-differential-relays/" },
        { kind: "book", title: "Power System Protection and Switchgear, Badri Ram and D. N. Vishwakarma" },
    ],
    "Control systems": [
        { kind: "course", title: "MIT OCW 6.302: Feedback Systems", url: "https://ocw.mit.edu/courses/6-302-feedback-systems-spring-2007/" },
        { kind: "article", title: "Electrical4U: open-loop and closed-loop control", url: "https://www.electrical4u.com/control-system-closed-loop-open-loop-control-system/" },
        { kind: "book", title: "Control Systems Engineering, I. J. Nagrath and M. Gopal" },
        { kind: "book", title: "Modern Control Engineering, Katsuhiko Ogata" },
    ],
    "Power electronics": [
        { kind: "course", title: "MIT OCW 6.334: Power Electronics", url: "https://ocw.mit.edu/courses/6-334-power-electronics-spring-2007/" },
        { kind: "article", title: "Electrical4U: power electronics articles", url: "https://www.electrical4u.com/electrical-engineering-articles/power-electronics/" },
        { kind: "book", title: "Power Electronics: Circuits, Devices and Applications, M. H. Rashid" },
    ],
    "Analog electronics": [
        { kind: "course", title: "MIT OCW 6.002: Circuits and Electronics", url: "https://ocw.mit.edu/courses/6-002-circuits-and-electronics-spring-2007/" },
        { kind: "book", title: "Lessons in Electric Circuits (free online textbook)", url: "https://www.ibiblio.org/kuphaldt/electricCircuits/" },
        { kind: "book", title: "Microelectronic Circuits, Sedra and Smith" },
    ],
    "Digital electronics": [
        { kind: "article", title: "GeeksforGeeks: digital logic tutorials", url: "https://www.geeksforgeeks.org/digital-logic/digital-electronics-logic-design-tutorials/" },
        { kind: "course", title: "MIT OCW 6.004: Computation Structures", url: "https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/" },
        { kind: "practice", title: "ChipVerify: Verilog tutorial", url: "https://chipverify.com/verilog/verilog-tutorial" },
        { kind: "practice", title: "Nand2Tetris: build a computer from logic gates", url: "https://www.nand2tetris.org/" },
        { kind: "book", title: "Digital Design, M. Morris Mano" },
    ],
    "Measurement": [
        { kind: "article", title: "Electrical4U: measuring instruments, accuracy and precision", url: "https://www.electrical4u.com/electrical-measuring-instruments-types-accuracy-precision-resolution-speed/" },
        { kind: "book", title: "Electrical and Electronic Measurements and Instrumentation, A. K. Sawhney" },
    ],
    "Renewables and grid": [
        { kind: "article", title: "Electrical4U: load factor", url: "https://www.electrical4u.com/load-factor/" },
        { kind: "course", title: "NPTEL: search for \"Solar Energy\" or \"Grid Integration\"", url: "https://nptel.ac.in/courses" },
        { kind: "book", title: "Wind and Solar Power Systems, Mukund R. Patel" },
    ],

    // ---------- Tech (software) ----------
    "Data structures": [
        { kind: "practice", title: "NeetCode roadmap: problems in a sensible order", url: "https://neetcode.io/roadmap" },
        { kind: "article", title: "GeeksforGeeks: DSA tutorial", url: "https://www.geeksforgeeks.org/dsa/dsa-tutorial-learn-data-structures-and-algorithms/" },
        { kind: "course", title: "MIT OCW 6.006: Introduction to Algorithms", url: "https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/" },
    ],
    "Algorithms": [
        { kind: "practice", title: "NeetCode roadmap", url: "https://neetcode.io/roadmap" },
        { kind: "course", title: "MIT OCW 6.006: Introduction to Algorithms", url: "https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/" },
        { kind: "book", title: "Introduction to Algorithms, Cormen, Leiserson, Rivest and Stein" },
    ],
    "DBMS": [
        { kind: "course", title: "CMU 15-445: Database Systems", url: "https://15445.courses.cs.cmu.edu/" },
        { kind: "article", title: "GeeksforGeeks: DBMS tutorial", url: "https://www.geeksforgeeks.org/dbms/dbms/" },
        { kind: "book", title: "Database System Concepts, Silberschatz, Korth and Sudarshan" },
    ],
    "Operating systems": [
        { kind: "book", title: "Operating Systems: Three Easy Pieces (free online)", url: "https://pages.cs.wisc.edu/~remzi/OSTEP/" },
        { kind: "article", title: "GeeksforGeeks: operating systems tutorial", url: "https://www.geeksforgeeks.org/operating-systems/operating-systems/" },
    ],
    "Computer networks": [
        { kind: "book", title: "Computer Networks: A Systems Approach (free online)", url: "https://book.systemsapproach.org/" },
        { kind: "article", title: "GeeksforGeeks: computer network tutorials", url: "https://www.geeksforgeeks.org/computer-networks/computer-network-tutorials/" },
        { kind: "practice", title: "Beej's Guide to Network Programming", url: "https://beej.us/guide/bgnet/" },
        { kind: "book", title: "Computer Networking: A Top-Down Approach, Kurose and Ross" },
    ],
    "Object-oriented programming": [
        { kind: "article", title: "Oracle Java tutorial: object-oriented concepts", url: "https://docs.oracle.com/javase/tutorial/java/concepts/" },
        { kind: "book", title: "Head First Java, Kathy Sierra and Bert Bates" },
    ],
    "Embedded systems": [
        { kind: "article", title: "SparkFun: serial communication (UART)", url: "https://learn.sparkfun.com/tutorials/serial-communication/all" },
        { kind: "article", title: "SparkFun: Serial Peripheral Interface (SPI)", url: "https://learn.sparkfun.com/tutorials/serial-peripheral-interface-spi/all" },
        { kind: "book", title: "Making Embedded Systems, Elecia White" },
    ],
    "SQL": [
        { kind: "practice", title: "SQLBolt: interactive SQL lessons", url: "https://sqlbolt.com/" },
        { kind: "practice", title: "SQLZoo: SQL tutorial with exercises", url: "https://sqlzoo.net/wiki/SQL_Tutorial" },
        { kind: "course", title: "Mode: SQL tutorial for data analysis", url: "https://mode.com/sql-tutorial" },
    ],
    "Statistics": [
        { kind: "course", title: "Khan Academy: statistics and probability", url: "https://www.khanacademy.org/math/statistics-probability" },
        { kind: "article", title: "Seeing Theory: statistics shown visually", url: "https://seeing-theory.brown.edu/" },
    ],
    "Data analysis": [
        { kind: "article", title: "pandas: 10 minutes to pandas", url: "https://pandas.pydata.org/docs/user_guide/10min.html" },
        { kind: "course", title: "Kaggle Learn: Python, pandas and data cleaning", url: "https://www.kaggle.com/learn" },
    ],
    "Excel and BI": [
        { kind: "article", title: "Exceljet: Excel formulas and pivot tables", url: "https://exceljet.net/" },
        { kind: "course", title: "Microsoft Learn: Power BI training", url: "https://learn.microsoft.com/en-us/training/powerplatform/power-bi" },
        { kind: "course", title: "Kaggle Learn: data visualization", url: "https://www.kaggle.com/learn/data-visualization" },
    ],

    // ---------- HR and behavioural ----------
    "Introduction": [
        { kind: "article", title: "Harvard career services: interviewing guide", url: "https://careerservices.fas.harvard.edu/resources/interviewing/" },
        { kind: "practice", title: "Record yourself answering, then compare with the model answer" },
    ],
    "Motivation": [
        { kind: "article", title: "Tata Power official website", url: "https://www.tatapower.com/" },
        { kind: "article", title: "Qualcomm: company overview", url: "https://www.qualcomm.com/company" },
        { kind: "article", title: "Qualcomm careers", url: "https://www.qualcomm.com/company/careers" },
        { kind: "practice", title: "Before each interview, read the company's latest news and pick one point to mention" },
    ],
    "Behavioural": [
        { kind: "article", title: "MIT CAPD: the STAR method for behavioral interviews", url: "https://capd.mit.edu/resources/the-star-method-for-behavioral-interviews/" },
        { kind: "article", title: "The Muse: STAR interview method", url: "https://www.themuse.com/advice/star-interview-method" },
        { kind: "article", title: "STAR method (Wikipedia)", url: "https://en.wikipedia.org/wiki/Situation,_task,_action,_result" },
    ],
    "Strengths and weaknesses": [
        { kind: "article", title: "Harvard career services: interviewing guide", url: "https://careerservices.fas.harvard.edu/resources/interviewing/" },
        { kind: "practice", title: "Pick a real weakness you are already fixing, and say what you changed" },
    ],
    "Career goals": [
        { kind: "article", title: "Harvard career services: interviewing guide", url: "https://careerservices.fas.harvard.edu/resources/interviewing/" },
        { kind: "practice", title: "Prepare two questions to ask the interviewer about the role and training" },
    ],
};

module.exports = { STUDY_RESOURCES };
