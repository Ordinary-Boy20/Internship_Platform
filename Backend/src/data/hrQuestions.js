// HR and behavioural questions. The scoring checks structure (for example the four STAR parts),
// not facts, because every student's answer is about their own life. Model answers are templates:
// replace the [brackets] with your own details.

// Shared STAR check for behavioural questions: Situation, Task, Action, Result, plus what you learned
const STAR_POINTS = [
    { label: "Situation: set the scene (when, where, what was happening)", keywords: ["when i was", "during", "in my", "in our", "last year", "semester", "internship", "project", "college", "situation", "at the time"] },
    { label: "Task: your role or the goal you had to meet", keywords: ["my role", "i was responsible", "my task", "i had to", "my job was", "the goal", "we needed to", "i needed to", "we had to", "target"] },
    { label: "Action: what you did, in your own words (use I, not only we)", keywords: ["i decided", "i built", "i spoke", "i talked", "i organised", "i organized", "i created", "i started", "i suggested", "i divided", "i asked", "i took", "i worked", "i wrote", "i made", "so i"] },
    { label: "Result: the outcome, ideally with a number or clear change", keywords: ["as a result", "in the end", "finally", "result", "we achieved", "we finished", "we won", "improved", "reduced", "increased", "outcome", "which led", "%", "percent", "on time"] },
    { label: "Learning: what you took away from it", keywords: ["i learned", "i learnt", "i realised", "i realized", "taught me", "lesson", "next time", "now i", "since then"] },
];

const HR_QUESTIONS = [
    // ---------- Introduction ----------
    { topic: "Introduction", difficulty: "easy", text: "Tell me about yourself.",
      keyPoints: [
        { label: "Present: who you are now (course, college, year)", keywords: ["student", "studying", "currently", "year", "nit", "engineering", "i am"] },
        { label: "Past: a project, internship or experience that shaped you", keywords: ["project", "internship", "worked on", "built", "experience", "competition", "club"] },
        { label: "Skills: what you are good at, with evidence", keywords: ["skill", "good at", "comfortable with", "strength", "learned", "know", "tools"] },
        { label: "Future: why this role fits what you want next", keywords: ["looking for", "want to", "interested in", "this role", "goal", "excited", "career"] } ],
      modelAnswer: "I'm [name], a [year] Electrical Engineering student at NIT Agartala. I've always liked seeing how theory turns into working systems, which is why my strongest work so far is [project], where I [what you built or did] and [result]. Along the way I got comfortable with [two or three tools or subjects, such as MATLAB, PLC or power systems]. Outside class I [club, competition or responsibility], which taught me [one quality]. Now I'm looking for a role where I can [what this role offers], and that's why I'm excited about this opportunity." },
    { topic: "Introduction", difficulty: "medium", text: "Explain your best project in two minutes.",
      keyPoints: [
        { label: "Problem: what it solves and why it matters", keywords: ["problem", "aim", "goal", "purpose", "needed", "to solve", "objective"] },
        { label: "Your role: what you personally did", keywords: ["my role", "i built", "i designed", "i wrote", "i was responsible", "i handled", "i made"] },
        { label: "Approach: the main technical idea or tools", keywords: ["using", "used", "approach", "design", "algorithm", "circuit", "model", "simulation", "code", "sensor"] },
        { label: "Result: what it achieved or what you learned", keywords: ["result", "achieved", "works", "improved", "reduced", "accuracy", "learned", "outcome", "%"] } ],
      modelAnswer: "My best project is [project name]. The problem was [problem, in one line], which matters because [why]. I [your role, such as designed the circuit or wrote the control code] using [main tools or method]. The hardest part was [one challenge], and I solved it by [what you did]. In the end [result, ideally a number such as accuracy, time saved or efficiency]. If I did it again I would [one improvement], and the biggest thing I learned was [lesson]." },

    // ---------- Motivation ----------
    { topic: "Motivation", difficulty: "medium", text: "Why do you want to join Tata Power?", companies: ["tata-power"],
      keyPoints: [
        { label: "Company knowledge: what Tata Power does", keywords: ["generation", "transmission", "distribution", "renewable", "solar", "utility", "grid", "power company", "ev charging", "tata"] },
        { label: "Link to you: your subjects, project or interest", keywords: ["my project", "power systems", "i studied", "my interest", "i enjoyed", "my background", "electrical"] },
        { label: "What you want to learn or contribute", keywords: ["learn", "contribute", "grow", "work on", "be part of", "career", "experience"] } ],
      modelAnswer: "Tata Power works across the whole power chain, from generation to transmission and distribution, and it is growing fast in renewables such as solar. That breadth is exactly what I want early in my career. Power systems is my strongest subject, and in [project or course] I worked on [related topic]. I'd like to see how [protection, grid operation or renewable integration] works at real scale, and contribute to [area]. I also respect the Tata group's reputation for values and long-term thinking. Before the interview, check Tata Power's website for its latest projects and mention one." },
    { topic: "Motivation", difficulty: "medium", text: "Why do you want to join Qualcomm?", companies: ["qualcomm"],
      keyPoints: [
        { label: "Company knowledge: what Qualcomm does", keywords: ["snapdragon", "chip", "semiconductor", "wireless", "5g", "modem", "processor", "soc", "mobile"] },
        { label: "Link to you: digital electronics, VLSI or embedded work", keywords: ["digital", "vlsi", "verilog", "embedded", "my project", "i studied", "microcontroller", "circuit"] },
        { label: "What you want to learn or contribute", keywords: ["learn", "contribute", "grow", "work on", "be part of", "career", "experience"] } ],
      modelAnswer: "Qualcomm designs the chips inside a huge share of the world's phones, including Snapdragon processors and 5G modems, and it also works in automotive and IoT. I enjoy digital electronics most, and in [project or course] I worked on [Verilog, embedded system or related work]. Working at Qualcomm would let me see how [verification, design or embedded software] is done at industry scale with strict timing and power limits, and I'd like to contribute to [area]. Its large engineering teams in India also mean strong mentoring. Before the interview, read one recent Qualcomm product announcement and mention it." },
    { topic: "Motivation", difficulty: "medium", text: "Why should we hire you?",
      keyPoints: [
        { label: "Match: skills that fit this role", keywords: ["skill", "fit", "match", "this role", "requirement", "i can", "i have"] },
        { label: "Evidence: a project or result that proves it", keywords: ["project", "built", "achieved", "result", "for example", "internship", "%"] },
        { label: "Attitude: how you learn and work with others", keywords: ["learn", "quickly", "team", "hard work", "curious", "reliable", "ownership", "adapt"] } ],
      modelAnswer: "This role needs [two key requirements from the job description], and those are exactly what I've worked on. For example, in [project] I [action] and [result]. I'm also a quick learner: when I needed [new skill] for [situation], I learned it in [time] and used it straight away. And I work well in teams; in [example] I [contribution]. So you'd get someone who can contribute early and keeps improving." },
    { topic: "Motivation", difficulty: "medium", text: "Why a core electrical job and not a software job?",
      keyPoints: [
        { label: "Genuine interest in core electrical work", keywords: ["interest", "enjoy", "passion", "like", "fascinat", "core", "electrical", "power", "machines", "hardware"] },
        { label: "Evidence: subjects, projects or labs you enjoyed", keywords: ["project", "lab", "subject", "course", "internship", "worked on", "built"] },
        { label: "Long-term view of the career", keywords: ["long term", "future", "career", "grow", "energy transition", "renewable", "demand", "impact"] } ],
      modelAnswer: "I chose electrical engineering because I like working with real physical systems, and the subjects I enjoyed most were [power systems, machines or control]. In [lab, project or internship] I [what you did], and seeing [the result] work in hardware was far more satisfying to me than code alone. I also think core power is a strong long-term field: the energy transition, renewables and grid modernisation need engineers who understand the fundamentals. I'm comfortable with software as a tool, such as [MATLAB or Python], but I want my career built on core electrical work." },

    // ---------- Behavioural (STAR) ----------
    { topic: "Behavioural", difficulty: "medium", text: "Tell me about a time you failed. What did you learn?", storyTags: ["failure", "learning"], keyPoints: STAR_POINTS,
      modelAnswer: "In my [semester or year], I was [situation, such as leading the circuit design for a project]. My task was [goal]. I [the mistake, such as did not test the power supply section early], and two days before the demo [what went wrong]. I owned it with the team, I [action, such as rebuilt and tested it module by module overnight], and we [result, such as demoed a working but reduced version]. I learned to test early and in small parts, and since then I [habit you now follow], which helped in [later example]." },
    { topic: "Behavioural", difficulty: "medium", text: "Describe a time you worked in a team to finish something difficult.", storyTags: ["teamwork", "project"], keyPoints: STAR_POINTS,
      modelAnswer: "During [event or project], our team of [number] had to [difficult goal] in [time]. My role was [your part]. We were stuck on [problem], so I [action, such as split the work by strengths and set short daily check-ins], and I personally [your technical contribution]. As a result, we [result, such as finished a day early or placed second out of 30 teams]. I learned that a team moves faster when everyone knows exactly what they own." },
    { topic: "Behavioural", difficulty: "hard", text: "Tell me about a conflict with a teammate and how you handled it.", storyTags: ["conflict", "teamwork"], keyPoints: STAR_POINTS,
      modelAnswer: "In [project], a teammate and I disagreed about [the issue, such as which controller design to use]. The task was to [goal] by [deadline], and the disagreement was slowing us down. I asked to talk one to one, listened to their reasons first, and then I suggested we [action, such as simulate both options for an hour and compare results]. The data favoured [option], we agreed on it, and we [result]. I learned to move disagreements from opinions to evidence, and to keep them respectful." },
    { topic: "Behavioural", difficulty: "medium", text: "Describe a time you showed leadership.", storyTags: ["leadership", "initiative"], keyPoints: STAR_POINTS,
      modelAnswer: "When I was [role, such as coordinator of a technical event or club], we had to [goal] with [constraint, such as a small budget or two weeks]. I was responsible for [your responsibility]. I [action, such as divided the team into three groups, set clear deadlines and checked in every two days], and when [problem] came up, I [how you handled it]. In the end [result, such as 200 students attended and the event ran on schedule]. I learned that leading means making the plan clear and removing obstacles for others." },
    { topic: "Behavioural", difficulty: "medium", text: "Tell me about a time you worked under pressure or a tight deadline.", storyTags: ["pressure"], keyPoints: STAR_POINTS,
      modelAnswer: "During [period, such as end-semester exams], I also had [competing task, such as a project submission] due in [time]. I had to [goal] without dropping either. I made a plan, broke the work into daily targets, and I [action, such as finished the hardest module first and asked my guide for an early review]. As a result I [result, such as submitted on time and scored well in both]. I learned that pressure is easier when you plan early and tackle the riskiest part first." },
    { topic: "Behavioural", difficulty: "medium", text: "Describe a time you learned something new quickly.", storyTags: ["learning", "initiative"], keyPoints: STAR_POINTS,
      modelAnswer: "For [project or internship], I needed to use [new tool or topic, such as a PLC or Verilog], which I had never used. The task was to [goal] within [time]. I [action, such as followed one structured course, built a small example every day and asked a senior to review my work]. Within [time] I [result, such as had the working program running on the trainer kit]. I learned that I learn fastest by building small things early instead of only reading." },

    // ---------- Strengths and weaknesses ----------
    { topic: "Strengths and weaknesses", difficulty: "easy", text: "What are your strengths?",
      keyPoints: [
        { label: "Name one or two clear strengths", keywords: ["strength", "i am good at", "i'm good at", "i am", "my ability", "i can"] },
        { label: "Evidence: an example that proves it", keywords: ["for example", "for instance", "when i", "in my", "project", "once"] },
        { label: "Relevance to this role", keywords: ["this role", "useful", "help", "job", "team", "work"] } ],
      modelAnswer: "My main strength is [strength, such as breaking a hard problem into small parts]. For example, in [project], [problem] looked overwhelming, so I [what you did], and we [result]. I'm also [second strength, such as consistent], which shows in [evidence]. In this role, where [what the role needs], I think both would help me contribute quickly." },
    { topic: "Strengths and weaknesses", difficulty: "medium", text: "What is your biggest weakness?",
      keyPoints: [
        { label: "A genuine weakness, not a disguised strength", keywords: ["weakness", "i tend to", "i struggle", "i used to", "not good at", "i find it hard"] },
        { label: "Impact: how it affected your work", keywords: ["affected", "because of this", "led to", "caused", "meant that", "slowed"] },
        { label: "What you are doing to improve, with progress", keywords: ["working on", "improve", "now i", "i started", "practising", "practicing", "since then", "better"] } ],
      modelAnswer: "My weakness is [real weakness, such as speaking confidently in front of groups]. It affected me when [example, such as I knew my project well but my viva presentation was rushed]. Since then I've been working on it by [actions, such as practising answers out loud and recording myself]. I'm already [progress, such as more comfortable in presentations], and I keep practising because I know it matters in this role." },

    // ---------- Career goals ----------
    { topic: "Career goals", difficulty: "easy", text: "Where do you see yourself in five years?",
      keyPoints: [
        { label: "Realistic growth in skills and responsibility", keywords: ["grow", "skills", "expert", "responsibility", "lead", "senior", "deeper"] },
        { label: "Connection to this company or field", keywords: ["this company", "here", "this field", "industry", "your", "with you"] },
        { label: "Commitment and learning", keywords: ["learn", "contribute", "commit", "long term", "continue", "certification", "develop"] } ],
      modelAnswer: "In five years I see myself as a strong engineer in [area, such as protection systems or chip verification], trusted to handle [type of work] on my own and starting to guide newer team members. I'd like to grow that expertise here, because [reason linked to the company]. I also plan to keep learning, for example [certification, higher study or skill]. Mainly I want to be known as someone who does reliable work and keeps improving." },
    { topic: "Career goals", difficulty: "easy", text: "Do you have any questions for us?",
      keyPoints: [
        { label: "Ask about the work or the team", keywords: ["team", "project", "day", "role", "work", "responsibilit"] },
        { label: "Ask about learning and growth", keywords: ["learn", "training", "grow", "mentor", "develop", "first six months", "first year"] },
        { label: "Show you researched the company", keywords: ["i read", "i saw", "recent", "your", "plans", "expansion", "new"] } ],
      modelAnswer: "Yes, I have a couple. First, what would a typical first six months look like for someone in this role, and what would success look like by then? Second, I read that [recent company news, such as a new solar project or product launch]; how would the team I join be involved in that? And finally, what kind of training or mentoring do new engineers get? Avoid asking first about salary or leave; save that for the HR discussion after an offer." },
];

module.exports = { HR_QUESTIONS, STAR_POINTS };
