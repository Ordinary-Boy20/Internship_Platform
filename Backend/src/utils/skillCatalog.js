// Skills the resume parser can recognise, grouped by discipline.
// Each entry: canonical name plus the spellings people actually write in a resume.
// Matching is whole-word and case-insensitive, so "C" alone is not counted (too common).
const SKILL_CATALOG = [
    // Programming languages
    { name: "Python", aliases: ["python"] },
    { name: "Java", aliases: ["java"] },
    { name: "JavaScript", aliases: ["javascript", "js"] },
    { name: "TypeScript", aliases: ["typescript", "ts"] },
    { name: "C++", aliases: ["c++", "cpp"] },
    { name: "C", aliases: ["c language", "c programming"] },
    { name: "C#", aliases: ["c#"] },
    { name: "SQL", aliases: ["sql", "mysql", "postgresql", "postgres"] },
    { name: "MATLAB", aliases: ["matlab"] },
    { name: "Embedded C", aliases: ["embedded c"] },
    { name: "Verilog", aliases: ["verilog"] },
    { name: "VHDL", aliases: ["vhdl"] },

    // Web and backend
    { name: "React", aliases: ["react", "react.js", "reactjs"] },
    { name: "Node.js", aliases: ["node.js", "nodejs", "node"] },
    { name: "Express", aliases: ["express", "express.js"] },
    { name: "MongoDB", aliases: ["mongodb", "mongo db"] },
    { name: "HTML", aliases: ["html", "html5"] },
    { name: "CSS", aliases: ["css", "css3"] },
    { name: "Next.js", aliases: ["next.js", "nextjs"] },
    { name: "Django", aliases: ["django"] },
    { name: "Spring", aliases: ["spring", "spring boot"] },
    { name: "REST APIs", aliases: ["rest api", "rest apis", "restful"] },

    // Data and AI
    { name: "Machine Learning", aliases: ["machine learning"] },
    { name: "Deep Learning", aliases: ["deep learning"] },
    { name: "TensorFlow", aliases: ["tensorflow"] },
    { name: "PyTorch", aliases: ["pytorch"] },
    { name: "Scikit-learn", aliases: ["scikit-learn", "sklearn"] },
    { name: "Pandas", aliases: ["pandas"] },
    { name: "NumPy", aliases: ["numpy"] },
    { name: "Power BI", aliases: ["power bi", "powerbi"] },
    { name: "Excel", aliases: ["excel", "ms excel", "microsoft excel"] },
    { name: "Statistics", aliases: ["statistics", "statistical analysis"] },
    { name: "Tableau", aliases: ["tableau"] },
    { name: "Data Visualization", aliases: ["data visualization", "data visualisation", "data viz", "dashboards", "dashboard", "matplotlib", "seaborn", "plotly"] },
    { name: "Data Cleaning", aliases: ["data cleaning", "data cleansing", "data wrangling", "data preparation", "data preprocessing"] },
    { name: "EDA", aliases: ["eda", "exploratory data analysis"] },
    { name: "ETL", aliases: ["etl", "elt", "data pipeline", "data pipelines"] },
    { name: "Data Warehousing", aliases: ["data warehouse", "data warehousing", "star schema", "bigquery", "snowflake", "redshift", "dbt"] },
    { name: "A/B Testing", aliases: ["a/b testing", "a/b test", "ab testing", "experimentation", "hypothesis testing"] },
    { name: "Forecasting", aliases: ["forecasting", "time series", "demand forecasting", "arima", "prophet"] },
    { name: "NLP", aliases: ["nlp", "natural language processing", "text mining", "sentiment analysis"] },
    { name: "Apache Spark", aliases: ["spark", "pyspark", "apache spark"] },
    { name: "Power Query", aliases: ["power query", "dax", "pivot table", "pivot tables", "vlookup", "xlookup"] },
    { name: "Google Sheets", aliases: ["google sheets", "looker studio", "google data studio", "google analytics"] },
    { name: "Streamlit", aliases: ["streamlit", "jupyter", "jupyter notebook"] },
    { name: "Regression", aliases: ["regression", "linear regression", "logistic regression", "classification", "clustering"] },
    { name: "Web Scraping", aliases: ["web scraping", "scraping", "beautifulsoup", "scrapy", "selenium"] },
    { name: "Airflow", aliases: ["airflow", "apache airflow"] },
    { name: "KPI Reporting", aliases: ["kpi", "kpis", "business intelligence", "reporting", "mis reporting"] },

    // Tools and cloud
    { name: "Git", aliases: ["git", "github"] },
    { name: "Docker", aliases: ["docker"] },
    { name: "Linux", aliases: ["linux", "unix"] },
    { name: "AWS", aliases: ["aws", "amazon web services"] },
    { name: "Figma", aliases: ["figma"] },
    { name: "Jira", aliases: ["jira"] },

    // Electrical and electronics
    { name: "PLC", aliases: ["plc", "plc programming", "ladder logic"] },
    { name: "SCADA", aliases: ["scada"] },
    { name: "Power Systems", aliases: ["power systems", "power system"] },
    { name: "Arduino", aliases: ["arduino"] },
    { name: "Raspberry Pi", aliases: ["raspberry pi"] },
    { name: "PCB Design", aliases: ["pcb design", "pcb layout"] },
    { name: "Altium", aliases: ["altium"] },
    { name: "Simulink", aliases: ["simulink"] },
    { name: "LabVIEW", aliases: ["labview"] },
    { name: "Circuit Design", aliases: ["circuit design", "analog circuits", "digital circuits"] },
    { name: "Embedded Systems", aliases: ["embedded systems"] },
    { name: "Control Systems", aliases: ["control systems"] },
    { name: "ETAP", aliases: ["etap"] },
    { name: "PowerFactory", aliases: ["digsilent", "powerfactory", "pscad", "pss/e", "pss®e", "opendss"] },
    { name: "Power Quality", aliases: ["power quality", "harmonics", "harmonic analysis", "thd", "voltage sag", "flicker"] },
    { name: "HVDC", aliases: ["hvdc", "facts", "statcom", "svc", "reactive power compensation"] },
    { name: "IEC 61850", aliases: ["iec 61850", "iec61850", "modbus", "dnp3", "iec 60870"] },
    { name: "Energy Audit", aliases: ["energy audit", "energy auditing", "energy efficiency", "energy management", "power factor correction"] },
    { name: "Load Forecasting", aliases: ["load forecasting", "economic dispatch", "unit commitment", "demand response", "power system optimization"] },
    { name: "Motor Control", aliases: ["bldc", "foc", "field oriented control", "motor control", "pmsm", "servo drive", "vector control"] },
    { name: "MPPT", aliases: ["mppt", "solar inverter", "grid-tied inverter", "grid tied inverter", "pll"] },
    { name: "Battery Management System", aliases: ["bms", "battery management system", "battery management", "state of charge", "soc estimation"] },
    { name: "LTspice", aliases: ["ltspice", "spice", "pspice", "proteus", "multisim", "kicad", "eagle"] },
    { name: "Smart Metering", aliases: ["smart meter", "smart meters", "smart metering", "ami", "iot energy", "energy monitoring"] },
    { name: "Wind Energy", aliases: ["wind turbine", "dfig", "pmsg", "wind energy", "wind power"] },
    { name: "Earthing Design", aliases: ["earthing design", "earth grid", "ieee 80", "lightning protection", "surge protection", "cable sizing", "load calculation"] },
    { name: "Wireless Power", aliases: ["wireless power transfer", "wireless charging", "inductive charging"] },

    // Mechanical and civil
    { name: "AutoCAD", aliases: ["autocad"] },
    { name: "SolidWorks", aliases: ["solidworks", "solid works"] },
    { name: "ANSYS", aliases: ["ansys"] },
    { name: "CATIA", aliases: ["catia"] },
    { name: "STAAD Pro", aliases: ["staad pro", "staad.pro", "staad"] },
    { name: "Revit", aliases: ["revit"] },
    { name: "ETABS", aliases: ["etabs"] },
    { name: "Surveying", aliases: ["surveying", "total station"] },
    { name: "CAD", aliases: ["cad"] },

    // Chemical and process
    { name: "Aspen Plus", aliases: ["aspen plus", "aspen hysys", "hysys"] },
    { name: "Process Design", aliases: ["process design"] },
];

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Build one matcher per skill. Boundaries stop "java" matching inside "javascript", and
// "node" matching inside "nodemon".
const MATCHERS = SKILL_CATALOG.map((skill) => ({
    name: skill.name,
    patterns: skill.aliases.map((alias) => new RegExp(`(?<![a-z0-9+#])${escapeRegex(alias)}(?![a-z0-9+#])`, "i")),
}));

// Returns the canonical skill names found in the text, in catalogue order (no duplicates).
function findSkills(text) {
    const haystack = String(text || "");
    return MATCHERS.filter((m) => m.patterns.some((p) => p.test(haystack))).map((m) => m.name);
}

module.exports = { SKILL_CATALOG, findSkills };
