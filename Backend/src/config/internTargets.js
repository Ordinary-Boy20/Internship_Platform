// Internship targets for embedded and electrical students, Hyderabad first. Researched on 2026-12-22 from public listings,
// official notices and anonymous interview reports. Listing sites repeat each other and go stale, so every target says what
// the evidence is, and the page tells students to confirm dates and eligibility on the company's own site.
//
// `pack` lists modules of the app's tracks ({ track, module, why }), so a student can see what to study and how ready they are.
// `evidence` says how much is known about the interview: "reports" (interview reports found), "listing" (only the job
// description), or "none".
const RESEARCHED = "2026-12-22";

const pack = (track, module, why) => ({ track, module, why });
const src = (title, url) => ({ title, url });

const TARGETS = [
    {
        id: "qualcomm-hyderabad", priority: 1, group: "Companies hiring now", name: "Qualcomm", city: "Hyderabad", kind: "company",
        roles: ["Interim Engineering Intern (software)", "Interim Engineering Intern (hardware)", "IoT intern"],
        eligibility: "Listings point to 2027 graduates in CS, ECE or related fields. They disagree on details, so check the official page.",
        timing: "Reported as posted in September 2026, with no closing date named. Apply early.",
        apply: { url: "https://www.qualcomm.com/company/careers", note: "Search for the intern roles in Hyderabad on Qualcomm's own careers site." },
        evidence: "reports",
        rounds: ["Reports mention a phone screen, then several technical rounds, then HR", "Technical rounds dig into C, OS concepts, some RTOS and your projects"],
        asked: [
            "C pointers, function pointers and how a pointer looks in memory",
            "Bitwise operations and bit manipulation",
            "RTOS: how it differs from an ordinary OS, tasks, scheduling, queues, interrupts",
            "Processes, threads and multithreading",
            "Linux basics and the STM32 on ARM Cortex",
            "UART, SPI and I2C",
            "Explaining the projects on your resume",
        ],
        pack: [
            pack("embedded", "qualcomm", "Start here: questions on the topics reported in Qualcomm interviews, with model answers"),
            pack("embedded", "c", "Pointers, function pointers and bit work are the most repeated questions"),
            pack("embedded", "rtos", "Tasks, scheduling and queues come up in the technical rounds"),
            pack("embedded", "protocols", "UART, SPI and I2C were named in a 2026 Hyderabad report"),
            pack("embedded", "microcontrollers", "ARM Cortex and STM32 were asked about"),
            pack("embedded", "linux", "Basic Linux commands and concepts"),
            pack("embedded", "stm32", "Hands-on STM32 to talk about with confidence"),
            pack("electrical", "digital", "Qualcomm leans towards digital electronics and timing"),
        ],
        extras: [
            { label: "Explain your project clearly", to: "/student/stories" },
            { label: "Practise a mock interview", to: "/student/mock" },
        ],
        sources: [
            src("Qualcomm internship 2027 listing", "https://freshershunt.in/qualcomm-internship-2027/"),
            src("Embedded software intern listing", "https://myinternships.in/job/qualcomm-is-hiring-embedded-software-intern-hyderabad-1bz6p"),
            src("Interview report: RTOS, C, pointers, bitwise", "https://www.glassdoor.ca/Interview/RTOS-C-programming-pointers-bitwise-embedded-concepts-multithreading-processes-threads-QTN_3419121.htm"),
            src("Hyderabad interview report, 2026", "https://www.glassdoor.com/Interview/Qualcomm-Technologies-Interview-E4454797-RVW103728182.htm"),
        ],
    },
    {
        id: "honeywell-hyderabad", priority: 2, group: "Companies hiring now", name: "Honeywell", city: "Hyderabad", kind: "company",
        roles: ["Intern, bachelor's, embedded engineering (with possible conversion to full-time)"],
        eligibility: "A listing says the 2027 batch, electrical or computer engineering, with embedded or microcontroller experience.",
        timing: "Listing updated in October 2026. No closing date found.",
        apply: { url: "https://careers.honeywell.com", note: "Search for the intern roles in Hyderabad on Honeywell's careers site." },
        evidence: "reports",
        rounds: ["Reports describe one round of about 40 to 45 minutes that mixes technical and HR questions, then a direct decision"],
        asked: [
            "Self-introduction and your favourite subject, with follow-ups on it",
            "C basics: the volatile keyword, arrays, string functions, storage classes",
            "A pointers coding question",
            "C++ basics, such as what operator overloading is",
            "Microcontroller types and embedded design scenarios",
            "A basic frequency-domain question",
            "Why do you want to intern here",
        ],
        pack: [
            pack("embedded", "honeywell", "Start here: the topics reported in Honeywell interviews, from your introduction to C, C++, microcontrollers and a frequency-domain question"),
            pack("embedded", "c", "volatile, storage classes, arrays and pointers"),
            pack("embedded", "microcontrollers", "Microcontroller types and how memory is laid out"),
            pack("embedded", "electronics", "An electrical candidate gets electrical questions too"),
            pack("electrical", "signals-systems", "A frequency-domain question was reported"),
        ],
        extras: [
            { label: "Practise your introduction and 'why this internship'", to: "/student/communication" },
            { label: "Practise a mock interview", to: "/student/mock" },
        ],
        sources: [
            src("Honeywell intern listing", "https://thejobcompany.co.in/job/honeywell-intern-bachelors-embedded-eng-6503"),
            src("Embedded internship interview reports", "https://clear.glassdoor.nl/Interview/Honeywell-Embedded-Internship-Interview-Questions-EI_IE28.0,9_KO10,29.htm"),
        ],
    },
    {
        id: "nxp-hyderabad", priority: 3, group: "Companies hiring now", name: "NXP Semiconductors", city: "Hyderabad", kind: "company",
        roles: ["Embedded systems intern: embedded C/C++ firmware, microcontrollers, hardware testing and debugging"],
        eligibility: "Not stated clearly in the listing. Check NXP's careers page.",
        timing: "A listing site shows it as rolling. Confirm on NXP's site.",
        apply: { url: "https://www.nxp.com/company/about-nxp/careers:CAREERS", note: "Look for intern roles in Hyderabad." },
        evidence: "listing",
        rounds: ["I found no interview reports for this role, so prepare from the job description"],
        asked: [
            "Writing embedded C and C++ firmware",
            "Working with microcontrollers",
            "Testing on hardware and debugging embedded systems",
        ],
        pack: [
            pack("embedded", "c", "Firmware is written in C"),
            pack("embedded", "microcontrollers", "Core of the role"),
            pack("embedded", "peripherals", "GPIO, timers, ADC and interrupts"),
            pack("embedded", "protocols", "Talking to sensors and other chips"),
            pack("embedded", "debugging", "The listing names debugging and hardware testing"),
        ],
        extras: [{ label: "Practise a mock interview", to: "/student/mock" }],
        sources: [src("Embedded systems intern listing", "https://myinternships.in/job/nxp-semiconductors-embedded-systems-intern-hyderabad-29bb0a")],
    },
    {
        id: "bosch-hyderabad", priority: 4, group: "Companies hiring now", name: "Bosch", city: "Hyderabad", kind: "company",
        roles: ["Power electronics intern"],
        eligibility: "Final-year students and recent graduates in electronics, electrical, E&TC or instrumentation. A pre-placement offer is possible.",
        timing: "No closing date found.",
        apply: { url: "", note: "Search Bosch's careers site for the power electronics intern role in Hyderabad." },
        evidence: "none",
        rounds: ["I found no interview reports for this role. Expect core power electronics and electrical questions."],
        asked: [
            "Power electronics: converters, switching devices and control (from the role)",
            "Electrical and analog basics (from the role)",
        ],
        pack: [
            pack("electrical", "power-electronics", "The role is power electronics"),
            pack("electrical", "analog", "Op-amps, transistors and amplifiers"),
            pack("electrical", "control", "Converter control and feedback"),
            pack("electrical", "machines", "Motor drives are common in this area"),
            pack("embedded", "electronics", "Practical electronics"),
        ],
        extras: [{ label: "Practise a mock interview", to: "/student/mock" }],
        sources: [src("Power electronics intern listing", "https://myinternships.in/internships/6a8aa72687d3c010721e93c4")],
    },
    {
        id: "synopsys-hyderabad", priority: 5, group: "Companies hiring now", name: "Synopsys", city: "Hyderabad", kind: "company",
        roles: ["Intern (technical engineering)", "Software engineering intern"],
        eligibility: "BS or MS students in electrical engineering, computer science or equivalent, with a clear idea of the ASIC design flow.",
        timing: "Several postings with different dates. Check which are still open.",
        apply: { url: "https://careers.synopsys.com", note: "Filter for Hyderabad and intern." },
        evidence: "listing",
        rounds: ["I found no interview reports. The roles are closer to chip design than embedded firmware."],
        asked: ["Digital design and the ASIC flow (from the role)", "Programming and problem solving"],
        pack: [
            pack("electrical", "digital", "Logic, timing and the digital design basics"),
            pack("electrical", "microprocessors", "Processor architecture"),
            pack("embedded", "c", "Programming fundamentals"),
        ],
        extras: [{ label: "Practise a mock interview", to: "/student/mock" }],
        sources: [src("Synopsys Hyderabad intern posting", "https://careers.synopsys.com/job/hyderabad/intern-technical-engineering/44408/73283776688")],
    },
    {
        id: "constelli-hyderabad", priority: 6, group: "Companies hiring now", name: "Constelli", city: "Hyderabad (Madhapur)", kind: "company",
        roles: ["Embedded intern"], eligibility: "See the listing.",
        timing: "Posted in December 2026. A listing site shows a closing date of 16 February 2027, so confirm.",
        deadline: "2027-02-16",
        apply: { url: "https://jobs.generalcatalyst.com/companies/constelli/jobs/102875527-embedded-intern", note: "The listing has the application link." },
        evidence: "none",
        rounds: ["No interview reports found. Prepare the embedded basics."],
        asked: ["Embedded basics (from the role)"],
        pack: [
            pack("embedded", "c", "The basics are always asked"),
            pack("embedded", "microcontrollers", "Know your board"),
            pack("embedded", "protocols", "Sensors and communication"),
        ],
        extras: [],
        sources: [
            src("Constelli embedded intern", "https://jobs.generalcatalyst.com/companies/constelli/jobs/102875527-embedded-intern"),
            src("Same role on an aggregator", "https://www.jobaaj.com/job/constelli-embedded-intern-madhapur-hyderabad-india-0-to-1-years-2329385"),
        ],
    },
    ...[
        ["kpit-hyderabad", 7, "KPIT Technologies", "https://myinternships.in/job/kpit-technologies-embedded-systems-intern-hyderabad-6f5a00"],
        ["cyient-hyderabad", 8, "Cyient", "https://myinternships.in/internships/cyient-is-hiring-embedded-systems-intern-hyderabad-60da75"],
        ["appstek-hyderabad", 9, "AppsTek Corp", "https://myinternships.in/job/appstek-corp-embedded-systems-intern-hyderabad-e56140"],
        ["detect-hyderabad", 10, "Detect Technologies", "https://myinternships.in/job/detect-technologies-embedded-systems-intern-hyderabad-3fa3db"],
        ["unistring-hyderabad", 11, "Unistring Tech Solutions", "https://myinternships.in/internships/unistring-tech-solutions-is-hiring-electronics-and-embedded-systems-intern-hyderabad-b1e5bb"],
    ].map(([id, priority, name, url]) => ({
        id, priority, group: "More Hyderabad listings", name, city: "Hyderabad", kind: "company",
        roles: [id === "unistring-hyderabad" ? "Electronics and embedded systems intern (reported as six months, defence electronics)" : "Embedded systems intern"],
        eligibility: "Often final-year or 2026 graduates. Timing for a 2027 summer is unclear, and some are rolling.",
        timing: "Found only on a listing site. Check the company's own page.",
        apply: { url, note: "This is a listing-site page. Look for the company's own careers page too." },
        evidence: "none",
        rounds: ["No interview reports found. Small companies usually ask C, microcontroller basics and your projects."],
        asked: ["C and embedded basics", "Your projects"],
        pack: [
            pack("embedded", "c", "Always asked"),
            pack("embedded", "microcontrollers", "Know the board you used"),
            pack("embedded", "protocols", "UART, SPI and I2C"),
            pack("embedded", "electronics", "Basic electronics"),
        ],
        extras: [{ label: "Explain your project clearly", to: "/student/stories" }],
        sources: [src(`${name} listing`, url)],
    })),
    {
        id: "drdo-dlrl-hyderabad", priority: 12, group: "Government labs in Hyderabad", name: "DRDO DLRL", city: "Hyderabad", kind: "government",
        roles: ["Paid internship scheme (B.E. or B.Tech, about six months)"],
        eligibility: "The 2026 notice was for students going into the final year in 2026-27, with no active backlogs. ECE was a listed branch. Rules vary by laboratory.",
        timing: "The last window reported was 16 April to 15 May 2026. I could not confirm the 2027 dates. Watch drdo.gov.in from about April.",
        apply: { url: "https://www.drdo.gov.in/drdo/en/offerings/vacancies/dlrl-hyderabad-invites-applications-paid-internship-scheme-drdo", note: "The notice and application form are on DRDO's site. The form needs a college letter releasing you for the internship." },
        evidence: "none",
        rounds: ["Selection is by a committee, and I found no interview reports."],
        asked: ["Electronics, communication and signals basics for an ECE student", "Your academic projects"],
        pack: [
            pack("electrical", "signals-systems", "Core for communication and radar work"),
            pack("electrical", "digital", "Digital electronics"),
            pack("electrical", "analog", "Analog electronics"),
            pack("embedded", "electronics", "Practical electronics"),
        ],
        extras: [{ label: "Explain your project clearly", to: "/student/stories" }],
        sources: [
            src("DLRL internship notice (April 2026)", "https://www.drdo.gov.in/drdo/sites/default/files/vacancy/advtDLRL16042026.pdf"),
            src("DLRL paid internship page", "https://www.drdo.gov.in/drdo/en/offerings/vacancies/dlrl-hyderabad-invites-applications-paid-internship-scheme-drdo"),
            src("Article on the 2026 window", "https://www.foundit.in/career-advice/drdo-dlrl-summer-internship-apply/"),
        ],
    },
    {
        id: "isro-nrsc-hyderabad", priority: 13, group: "Government labs in Hyderabad", name: "ISRO NRSC", city: "Hyderabad", kind: "government",
        roles: ["Summer, winter and long-term internships"],
        eligibility: "An older notice asked for a completed 6th semester, about 60% or a 6.32 CGPA, and at least 90 days. That notice is from 2024, so confirm the current terms.",
        timing: "The notice said to apply at least 30 days before you want to start, by email to student@nrsc.gov.in.",
        apply: { url: "https://www.isro.gov.in/Internship.html", note: "ISRO's internship page lists the centres and how to apply." },
        evidence: "none",
        rounds: ["Mostly a project-based internship, and I found no interview reports."],
        asked: ["Your academic background and why you want to work at NRSC"],
        pack: [
            pack("electrical", "signals-systems", "Remote sensing is signal processing"),
            pack("electrical", "electromagnetics", "Antennas and propagation"),
            pack("embedded", "electronics", "Practical electronics"),
        ],
        extras: [{ label: "Practise writing to a lab professionally", to: "/student/communication" }],
        sources: [
            src("ISRO internships page", "https://www.isro.gov.in/Internship.html"),
            src("NRSC internship notice (2024)", "https://ggnindia.dronacharya.info/Downloads/Summer-Training/Internship-NRSC-ISRO-21032024.pdf"),
        ],
    },
    {
        id: "ecil-hyderabad", priority: 14, group: "Government labs in Hyderabad", name: "ECIL", city: "Hyderabad", kind: "government",
        roles: ["One-year graduate engineer apprenticeship (not a summer internship)"],
        eligibility: "Selection is by marks in the qualifying exam. It gives no right to a job at ECIL.",
        timing: "The 2026 notice started on 9 February 2026. A later notice may appear.",
        apply: { url: "https://www.ecil.co.in", note: "Notices and the application portal are on ECIL's site." },
        evidence: "none",
        rounds: ["Merit-based on marks, so there is usually no interview to prepare for."],
        asked: ["Marks and branch eligibility"],
        pack: [pack("electrical", "digital", "Core electronics"), pack("electrical", "microprocessors", "Processors and interfacing")],
        extras: [],
        sources: [src("ECIL apprentices 2026 notification", "https://www.adda247.com/jobs/wp-content/uploads/sites/12/2026/01/08142655/ECIL-Apprentices-2026-Notification-PDF.pdf")],
    },
];

const STATUSES = [
    { key: "interested", label: "Interested" },
    { key: "applied", label: "Applied" },
    { key: "test", label: "Online test" },
    { key: "interview", label: "Interview" },
    { key: "offer", label: "Offer" },
    { key: "rejected", label: "Not selected" },
];

const findTarget = (id) => TARGETS.find((t) => t.id === id) || null;

module.exports = { RESEARCHED, TARGETS, STATUSES, findTarget };
