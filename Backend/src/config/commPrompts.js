// Daily communication prompts for EE students. Six kinds rotate day by day; each has twenty prompts.
// `minWords` is the shortest answer that can be scored fairly.
const KINDS = {
    intro: { label: "Introduce yourself", minWords: 40, tip: "Aim for about 60 to 90 words: who you are, what you study, one strength, one goal." },
    project: { label: "Explain a project", minWords: 50, tip: "Say the problem, what you personally did, the tools you used and one result." },
    concept: { label: "Explain a concept simply", minWords: 50, tip: "Pretend the listener is a first-year student. Define it, give an example, say why it matters." },
    behavioural: { label: "Behavioural question", minWords: 60, tip: "Use Situation, Task, Action, Result. Spend most words on what you did." },
    opinion: { label: "Opinion or group discussion", minWords: 50, tip: "State your view, give a reason and an example, then end with a one-line conclusion." },
    call: { label: "Professional phone call", minWords: 40, tip: "Greet, say why you are calling in the first sentence, say what you need, close politely." },
};

const P = (kind, text) => ({ kind, text });

const LIST = [
    // intro
    P("intro", "Introduce yourself as you would in the first minute of a campus interview."),
    P("intro", "Tell me about yourself for a Graduate Engineer Trainee role at a power company."),
    P("intro", "Introduce yourself for an embedded systems internship."),
    P("intro", "Introduce yourself to a new team on your first day, in a friendly way."),
    P("intro", "Describe yourself in a way that is not just your marks and your branch."),
    P("intro", "Introduce yourself for a data analyst role, keeping it relevant to the job."),
    P("intro", "Give a short introduction for a placement group discussion."),
    P("intro", "You meet a senior engineer at a seminar. Introduce yourself and say what you want to learn."),
    P("intro", "Introduce yourself to a professor you want as a project guide."),
    P("intro", "Tell me about your strengths and one area you are working to improve."),
    // project
    P("project", "Explain your best academic or personal project to an interviewer."),
    P("project", "Explain a project to someone who is not from engineering."),
    P("project", "Describe the hardest technical problem you faced in a lab or project and how you solved it."),
    P("project", "Explain a circuit or system you built and how you tested that it worked."),
    P("project", "Explain a project where something went wrong and what you changed."),
    P("project", "Describe a team project and your exact part in it."),
    P("project", "If you could redo one project, what would you do differently and why?"),
    P("project", "Explain what you learned from your mini project or final-year project."),
    P("project", "Describe a piece of code or a simulation you wrote and what it does."),
    P("project", "Explain an idea for a project you would like to build next, and how you would start."),
    // concept
    P("concept", "Explain how a transformer works to a first-year student."),
    P("concept", "Explain the difference between AC and DC and where each is used."),
    P("concept", "Explain what a PID controller does, using an everyday example."),
    P("concept", "Explain how an induction motor starts and runs."),
    P("concept", "Explain what a microcontroller is and how it differs from a microprocessor."),
    P("concept", "Explain what feedback is in a control system."),
    P("concept", "Explain why power factor matters to a factory owner."),
    P("concept", "Explain what an op-amp does and one place it is used."),
    P("concept", "Explain the idea of per unit values in power systems."),
    P("concept", "Explain what a relay or circuit breaker does and why a grid needs it."),
    // behavioural
    P("behavioural", "Tell me about a time you worked in a team and faced a disagreement."),
    P("behavioural", "Tell me about a time you missed a deadline or nearly did, and what you did."),
    P("behavioural", "Tell me about a time you learned something difficult quickly."),
    P("behavioural", "Tell me about a time you took the lead without being asked."),
    P("behavioural", "Tell me about a time you made a mistake and how you handled it."),
    P("behavioural", "Tell me about a time you helped a classmate or teammate."),
    P("behavioural", "Tell me about a time you had to work under pressure."),
    P("behavioural", "Tell me about your biggest failure and what it taught you."),
    P("behavioural", "Tell me about a time you convinced others to follow your idea."),
    P("behavioural", "Tell me about a goal you set for yourself and how you reached it."),
    // opinion
    P("opinion", "Should engineering colleges make internships compulsory? Give your view."),
    P("opinion", "Is solar power the future of India's electricity? Give your view."),
    P("opinion", "Will AI take over jobs that engineers do today? Give your view."),
    P("opinion", "Are electric vehicles really good for the environment? Give your view."),
    P("opinion", "Is it better to join a big company or a startup as a fresher? Give your view."),
    P("opinion", "Should students rely on online courses more than classroom teaching? Give your view."),
    P("opinion", "Is work from home good for engineers early in their career? Give your view."),
    P("opinion", "Should India invest more in nuclear power? Give your view."),
    P("opinion", "Do marks matter more than skills when you apply for a job? Give your view."),
    P("opinion", "Is it right to change jobs often in the first five years? Give your view."),
    // call
    P("call", "You phone a recruiter to confirm your interview slot. Say what you would say on the call."),
    P("call", "You call your team lead to say you will miss a deadline. Explain why and what you propose."),
    P("call", "You phone a vendor to report that a component they delivered is faulty."),
    P("call", "You call the placement cell to ask about an upcoming company visit."),
    P("call", "You call your professor to ask for a recommendation letter."),
    P("call", "You call the lab in-charge to request access to equipment after hours."),
    P("call", "You call a senior to ask for guidance on preparing for GATE."),
    P("call", "You call a company to ask about the status of your internship application."),
    P("call", "You call to accept an internship offer and ask about the joining date."),
    P("call", "You call to politely decline an offer because you have accepted another."),
    // more intro
    P("intro", "Introduce yourself for a core electrical company interview, and mention one practical thing you have done."),
    P("intro", "Introduce yourself at an interview for higher studies, such as an M.Tech or GATE counselling round."),
    P("intro", "Introduce yourself to an interviewer who has only your resume and two minutes."),
    P("intro", "Tell me about your background, including where you grew up and how it shaped you."),
    P("intro", "Introduce yourself for a role that needs field work and travel."),
    P("intro", "Describe yourself in one minute to a team that does not know you."),
    P("intro", "Introduce yourself at a hackathon, while teams are being formed."),
    P("intro", "Tell me about yourself as you would to the HR manager in a final round."),
    P("intro", "Introduce yourself for a research internship with a professor."),
    P("intro", "Introduce yourself in a video interview, as if the interviewer cannot see your resume."),
    // more project
    P("project", "Explain a project where you used a microcontroller, and why you chose it."),
    P("project", "Explain how you would test a power supply that you have just built."),
    P("project", "Describe a time your simulation results did not match the real circuit."),
    P("project", "Explain a lab experiment where you had to find and fix a fault."),
    P("project", "Describe the most useful thing you have built, and who used it."),
    P("project", "Explain a technical decision you made in a project and the alternatives you rejected."),
    P("project", "Describe how you divided the work in a group project and kept track of it."),
    P("project", "Explain a project to a recruiter in sixty seconds, then say what you would add with more time."),
    P("project", "Describe how you documented or presented a project to your guide."),
    P("project", "Describe a problem in your college or hostel that an engineering project could solve, and how you would start."),
    // more concept
    P("concept", "Explain what a three-phase supply is and why power is transmitted that way."),
    P("concept", "Explain how the speed of a DC motor is controlled."),
    P("concept", "Explain what a diode does and give one real use."),
    P("concept", "Explain what a PLC is and where it is used."),
    P("concept", "Explain what earthing is and why it matters for safety."),
    P("concept", "Explain the difference between a fuse and a circuit breaker."),
    P("concept", "Explain what a transistor does, both as a switch and as an amplifier."),
    P("concept", "Explain what SCADA is and how it is used in a power plant."),
    P("concept", "Explain how a solar panel system gives you usable AC power at home."),
    P("concept", "Explain what a Fourier transform tells you about a signal."),
    // more behavioural
    P("behavioural", "Tell me about a time you disagreed with a teacher or a senior, and how you handled it."),
    P("behavioural", "Tell me about a time you had too many tasks and had to choose what to do first."),
    P("behavioural", "Tell me about a time you received criticism and what you did with it."),
    P("behavioural", "Tell me about a time you had to explain something technical to someone who did not understand it."),
    P("behavioural", "Tell me about a time you worked with someone difficult."),
    P("behavioural", "Tell me about a time you stepped out of your comfort zone."),
    P("behavioural", "Tell me about a time you noticed a problem that nobody else had noticed."),
    P("behavioural", "Tell me about a time a plan changed suddenly and you had to adapt."),
    P("behavioural", "Tell me about something you are proud of that is not about marks."),
    P("behavioural", "Tell me about a time you kept going when you wanted to give up."),
    // more opinion
    P("opinion", "Should India focus more on renewable energy or on making coal plants cleaner? Give your view."),
    P("opinion", "Should engineers learn to code even if their branch is not computer science? Give your view."),
    P("opinion", "Is it better to specialise early or to learn a little of everything? Give your view."),
    P("opinion", "Should colleges allow phones in classrooms? Give your view."),
    P("opinion", "Are smart meters a good idea for ordinary households? Give your view."),
    P("opinion", "Is a master's degree necessary to build a good engineering career? Give your view."),
    P("opinion", "Should companies hire using skill tests instead of interviews? Give your view."),
    P("opinion", "Is social media more useful or more harmful for students preparing for placements? Give your view."),
    P("opinion", "Should an engineer be responsible for the safety of a design even when the company wants speed? Give your view."),
    P("opinion", "Will electric vehicles replace petrol vehicles in India within ten years? Give your view."),
    // more call
    P("call", "You call a customer to say their repair will take two days longer than promised."),
    P("call", "You call the college office to report a power or equipment fault in your lab."),
    P("call", "You call an HR manager to ask whether your interview can be rescheduled."),
    P("call", "You call your guide to say your experiment failed and to ask for advice."),
    P("call", "You call a senior engineer you met at an event to ask about their work."),
    P("call", "You call a supplier to ask for a quotation for electronic components."),
    P("call", "You call a company to follow up politely after sending your resume two weeks ago."),
    P("call", "You call your manager to report a safety issue you noticed on site."),
    P("call", "You call a classmate to organise a group meeting for tomorrow."),
    P("call", "You call a recruiter to ask for feedback after a rejection."),
];

const ORDER = ["intro", "project", "concept", "behavioural", "opinion", "call"];
// Ids count within each kind in list order, so the first ten of a kind keep intro-1 to intro-10 and new ones continue from 11
const seen = {};
const PROMPTS = LIST.map((p) => { seen[p.kind] = (seen[p.kind] || 0) + 1; return { id: `${p.kind}-${seen[p.kind]}`, ...p }; });

const dayNumber = (day) => Math.floor(Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10)) / 86400000);

// Prompt for a day (YYYY-MM-DD). `skip` moves to the next prompt of the day when the student wants another.
function promptFor(day, skip = 0) {
    const n = dayNumber(day) + Math.max(0, Math.floor(skip) || 0);
    const kind = ORDER[((n % 6) + 6) % 6];
    const ofKind = PROMPTS.filter((p) => p.kind === kind);
    const prompt = ofKind[Math.floor(n / 6) % ofKind.length];
    return { ...prompt, label: KINDS[kind].label, hint: KINDS[kind].tip, minWords: KINDS[kind].minWords };
}

const findPrompt = (id) => PROMPTS.find((p) => p.id === id) || null;

module.exports = { KINDS, PROMPTS, promptFor, findPrompt, dayNumber };
